import { Router } from "express";
import { db, usersTable, signaturesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { GetSignaturesParams, CreateSignatureParams, CreateSignatureBody } from "@workspace/api-zod";

const router = Router();

const rateLimitMap = new Map<string, number>();
const RATE_LIMIT_MS = 5 * 60 * 1000;
const MAX_MESSAGE_LENGTH = 500;
const MAX_SIGNER_NAME_LENGTH = 100;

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
    .where(eq(signaturesTable.profileUsername, user.username))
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

  if (!signerName || signerName.trim().length === 0) {
    res.status(400).json({ error: "Signer name cannot be empty." });
    return;
  }
  if (signerName.length > MAX_SIGNER_NAME_LENGTH) {
    res.status(400).json({ error: `Name must be ${MAX_SIGNER_NAME_LENGTH} characters or less.` });
    return;
  }
  if (message && message.length > MAX_MESSAGE_LENGTH) {
    res.status(400).json({ error: `Message must be ${MAX_MESSAGE_LENGTH} characters or less.` });
    return;
  }
  if (!signatureDataUrl || signatureDataUrl.trim().length < 100) {
    res.status(400).json({ error: "Signature cannot be empty. Please draw something." });
    return;
  }

  const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip || "unknown";
  const rateLimitKey = `${ip}:${username.toLowerCase()}`;
  const lastSubmission = rateLimitMap.get(rateLimitKey);
  const now = Date.now();

  if (lastSubmission && now - lastSubmission < RATE_LIMIT_MS) {
    const waitSecs = Math.ceil((RATE_LIMIT_MS - (now - lastSubmission)) / 1000);
    const waitMins = Math.ceil(waitSecs / 60);
    res.status(429).json({
      error: `You've already signed recently. Please wait ${waitMins} minute${waitMins !== 1 ? "s" : ""} before signing again.`,
    });
    return;
  }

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
      profileUsername: user.username,
      signerName,
      message: message ?? null,
      signatureDataUrl,
    })
    .returning();

  rateLimitMap.set(rateLimitKey, now);

  res.status(201).json({
    id: signature.id,
    signerName: signature.signerName,
    message: signature.message ?? null,
    signatureDataUrl: signature.signatureDataUrl,
    createdAt: signature.createdAt.toISOString(),
  });
});

export default router;
