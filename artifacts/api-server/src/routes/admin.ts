import { Router } from "express";
import { createHmac } from "crypto";

const router = Router();

function makeToken(adminSecret: string): string {
  const sessionSecret = process.env.SESSION_SECRET ?? "dev-fallback";
  return createHmac("sha256", sessionSecret).update(adminSecret).digest("hex");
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

export default router;
