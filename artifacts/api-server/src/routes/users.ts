import { Router } from "express";
import { db, usersTable, signaturesTable } from "@workspace/db";
import { eq, ilike, or, sql } from "drizzle-orm";
import { SearchUsersQueryParams, CreateUserBody, GetUserByUsernameParams } from "@workspace/api-zod";

const router = Router();

router.get("/users/search", async (req, res) => {
  const parse = SearchUsersQueryParams.safeParse(req.query);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { q } = parse.data;

  const usersWithCounts = await db
    .select({
      id: usersTable.id,
      fullName: usersTable.fullName,
      username: usersTable.username,
      school: usersTable.school,
      country: usersTable.country,
      createdAt: usersTable.createdAt,
      signatureCount: sql<number>`cast(count(${signaturesTable.id}) as int)`,
    })
    .from(usersTable)
    .leftJoin(signaturesTable, eq(signaturesTable.userId, usersTable.id))
    .where(
      q
        ? or(
            ilike(usersTable.fullName, `%${q}%`),
            ilike(usersTable.username, `%${q}%`),
            ilike(usersTable.school, `%${q}%`)
          )
        : undefined
    )
    .groupBy(usersTable.id)
    .limit(20);

  res.json(
    usersWithCounts.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      username: u.username,
      school: u.school ?? null,
      country: u.country ?? null,
      createdAt: u.createdAt.toISOString(),
    }))
  );
});

router.post("/users", async (req, res) => {
  const parse = CreateUserBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { fullName, username, school, country } = parse.data;

  const existing = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username.toLowerCase()))
    .limit(1);

  if (existing.length > 0) {
    res.status(409).json({ error: "Username already taken" });
    return;
  }

  const [user] = await db
    .insert(usersTable)
    .values({ fullName, username: username.toLowerCase(), school: school ?? null, country: country ?? null })
    .returning();

  res.status(201).json({
    id: user.id,
    fullName: user.fullName,
    username: user.username,
    school: user.school ?? null,
    country: user.country ?? null,
    createdAt: user.createdAt.toISOString(),
  });
});

router.get("/users/:username", async (req, res) => {
  const parse = GetUserByUsernameParams.safeParse(req.params);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }

  const { username } = parse.data;

  const [row] = await db
    .select({
      id: usersTable.id,
      fullName: usersTable.fullName,
      username: usersTable.username,
      school: usersTable.school,
      country: usersTable.country,
      createdAt: usersTable.createdAt,
      signatureCount: sql<number>`cast(count(${signaturesTable.id}) as int)`,
    })
    .from(usersTable)
    .leftJoin(signaturesTable, eq(signaturesTable.userId, usersTable.id))
    .where(eq(usersTable.username, username.toLowerCase()))
    .groupBy(usersTable.id)
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    id: row.id,
    fullName: row.fullName,
    username: row.username,
    school: row.school ?? null,
    country: row.country ?? null,
    createdAt: row.createdAt.toISOString(),
    signatureCount: row.signatureCount,
  });
});

export default router;
