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
      bio: usersTable.bio,
      graduationYear: usersTable.graduationYear,
      photoUrl: usersTable.photoUrl,
      plan: usersTable.plan,
      createdAt: usersTable.createdAt,
      signatureCount: sql<number>`cast(count(${signaturesTable.id}) as int)`,
    })
    .from(usersTable)
    .leftJoin(signaturesTable, eq(signaturesTable.profileUsername, usersTable.username))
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
    .orderBy(usersTable.createdAt)
    .limit(20);

  res.json(
    usersWithCounts.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      username: u.username,
      school: u.school ?? null,
      country: u.country ?? null,
      bio: u.bio ?? null,
      graduationYear: u.graduationYear ?? null,
      photoUrl: u.photoUrl ?? null,
      plan: u.plan ?? "standard",
      signatureCount: u.signatureCount,
      createdAt: u.createdAt.toISOString(),
    }))
  );
});

router.post("/users", async (req, res) => {
  const parse = CreateUserBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid request body", details: parse.error.issues });
    return;
  }

  const { fullName, username, school, country, bio, graduationYear, photoUrl } = parse.data;
  const plan = (req.body.plan === "premium" ? "premium" : "standard") as string;
  const theme = typeof req.body.theme === "string" ? req.body.theme : null;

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
    .values({
      fullName,
      username: username.toLowerCase(),
      school: school ?? null,
      country: country ?? null,
      bio: bio ?? null,
      graduationYear: graduationYear ?? null,
      photoUrl: photoUrl ?? null,
      plan,
      theme,
    })
    .returning();

  res.status(201).json({
    id: user.id,
    fullName: user.fullName,
    username: user.username,
    school: user.school ?? null,
    country: user.country ?? null,
    bio: user.bio ?? null,
    graduationYear: user.graduationYear ?? null,
    photoUrl: user.photoUrl ?? null,
    plan: user.plan ?? "standard",
    theme: user.theme ?? null,
    createdAt: user.createdAt.toISOString(),
    signatureCount: 0,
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
      bio: usersTable.bio,
      graduationYear: usersTable.graduationYear,
      photoUrl: usersTable.photoUrl,
      plan: usersTable.plan,
      theme: usersTable.theme,
      createdAt: usersTable.createdAt,
      signatureCount: sql<number>`cast(count(${signaturesTable.id}) as int)`,
    })
    .from(usersTable)
    .leftJoin(signaturesTable, eq(signaturesTable.profileUsername, usersTable.username))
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
    bio: row.bio ?? null,
    graduationYear: row.graduationYear ?? null,
    photoUrl: row.photoUrl ?? null,
    plan: row.plan ?? "standard",
    theme: row.theme ?? null,
    createdAt: row.createdAt.toISOString(),
    signatureCount: row.signatureCount,
  });
});

export default router;
