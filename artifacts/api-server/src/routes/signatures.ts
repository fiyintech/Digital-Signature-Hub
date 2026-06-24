import { Router } from "express";
import { db, usersTable, signaturesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { GetSignaturesParams, CreateSignatureParams, CreateSignatureBody } from "@workspace/api-zod";

const router = Router();

router.get("/users/:username/signatures", async (req, res) => {
  const parse = GetSignaturesParams.safeParse(req.params);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }

  const { username } = parse.data;

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username.toLowerCase()))
    .limit(1);

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const signatures = await db
    .select()
    .from(signaturesTable)
    .where(eq(signaturesTable.userId, user.id))
    .orderBy(desc(signaturesTable.createdAt));

  res.json(
    signatures.map((s) => ({
      id: s.id,
      signerName: s.signerName,
      message: s.message ?? null,
      signatureDataUrl: s.signatureDataUrl,
      createdAt: s.createdAt.toISOString(),
    }))
  );
});

router.post("/users/:username/signatures", async (req, res) => {
  const paramParse = CreateSignatureParams.safeParse(req.params);
  if (!paramParse.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }

  const bodyParse = CreateSignatureBody.safeParse(req.body);
  if (!bodyParse.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { username } = paramParse.data;
  const { signerName, message, signatureDataUrl } = bodyParse.data;

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username.toLowerCase()))
    .limit(1);

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [signature] = await db
    .insert(signaturesTable)
    .values({
      userId: user.id,
      signerName,
      message: message ?? null,
      signatureDataUrl,
    })
    .returning();

  res.status(201).json({
    id: signature.id,
    signerName: signature.signerName,
    message: signature.message ?? null,
    signatureDataUrl: signature.signatureDataUrl,
    createdAt: signature.createdAt.toISOString(),
  });
});

export default router;
