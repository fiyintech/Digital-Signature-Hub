import { Router, Request, Response, NextFunction } from "express";
import { createHmac } from "crypto";
import { db, usersTable, signaturesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router = Router();

function makeToken(adminSecret: string): string {
  const sessionSecret = process.env.SESSION_SECRET ?? "dev-fallback";
  return createHmac("sha256", sessionSecret).update(adminSecret).digest("hex");
}

function adminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = req.headers.authorization?.replace(/^Bearer\s+/, "");
  const adminSecret = process.env.ADMIN_SECRET;
  if (!token || !adminSecret || token !== makeToken(adminSecret)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

router.post("/admin/login", (req, res) => {
  const { password } = req.body as { password?: string };
  const adminSecret = process.env.ADMIN_SECRET;

  if (!adminSecret) {
    res.status(503).json({ error: "Admin access not configured" });
    return;
  }
  if (!password || password !== adminSecret) {
    res.status(401).json({ error: "Invalid password" });
    return;
  }

  res.json({ token: makeToken(adminSecret) });
});

router.get("/admin/verify", (req, res) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/, "");
  const adminSecret = process.env.ADMIN_SECRET;

  if (!token || !adminSecret) {
    res.json({ valid: false });
    return;
  }

  res.json({ valid: token === makeToken(adminSecret) });
});

router.get("/admin/profiles", adminAuth, async (_req, res) => {
  const users = await db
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
    .leftJoin(signaturesTable, eq(signaturesTable.userId, usersTable.id))
    .groupBy(usersTable.id)
    .orderBy(usersTable.createdAt);

  res.json(
    users.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      username: u.username,
      school: u.school ?? null,
      country: u.country ?? null,
      bio: u.bio ?? null,
      graduationYear: u.graduationYear ?? null,
      photoUrl: u.photoUrl ?? null,
      plan: u.plan ?? "standard",
      theme: u.theme ?? null,
      createdAt: u.createdAt.toISOString(),
      signatureCount: u.signatureCount,
    }))
  );
});

router.delete("/admin/profiles/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid profile ID" });
    return;
  }

  await db.delete(signaturesTable).where(eq(signaturesTable.userId, id));
  const deleted = await db.delete(usersTable).where(eq(usersTable.id, id)).returning();

  if (deleted.length === 0) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }

  res.json({ success: true });
});

router.put("/admin/profiles/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid profile ID" });
    return;
  }

  const { fullName, school, country, bio, graduationYear, photoUrl, plan, theme } =
    req.body as Record<string, string | undefined>;

  const updateData: Record<string, unknown> = {};
  if (fullName !== undefined) updateData.fullName = fullName;
  if (school !== undefined) updateData.school = school || null;
  if (country !== undefined) updateData.country = country || null;
  if (bio !== undefined) updateData.bio = bio || null;
  if (graduationYear !== undefined)
    updateData.graduationYear = graduationYear ? Number(graduationYear) : null;
  if (photoUrl !== undefined) updateData.photoUrl = photoUrl || null;
  if (plan !== undefined) updateData.plan = plan === "premium" ? "premium" : "standard";
  if (theme !== undefined) updateData.theme = theme || null;

  const updated = await db
    .update(usersTable)
    .set(updateData)
    .where(eq(usersTable.id, id))
    .returning();

  if (updated.length === 0) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }

  const u = updated[0];
  res.json({
    id: u.id,
    fullName: u.fullName,
    username: u.username,
    school: u.school ?? null,
    country: u.country ?? null,
    bio: u.bio ?? null,
    graduationYear: u.graduationYear ?? null,
    photoUrl: u.photoUrl ?? null,
    plan: u.plan ?? "standard",
    theme: u.theme ?? null,
    createdAt: u.createdAt.toISOString(),
  });
});

export default router;
