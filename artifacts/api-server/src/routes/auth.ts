import { Router, type IRouter } from "express";
import { z } from "zod";
import {
  clearAdminCookie,
  getAdminUserId,
  hashPassword,
  setAdminCookie,
  verifyPassword,
} from "../lib/auth";
import { getSettings, saveSettings } from "../lib/settings";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

const PasswordBody = z.object({
  password: z.string().min(8, "Password minimal 8 karakter").max(200),
});

const ChangePasswordBody = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "Password minimal 8 karakter").max(200),
});

router.get("/auth/status", async (req, res) => {
  const settings = await getSettings();
  const hasAdmin = Boolean(settings.auth.adminPasswordHash);
  const userId = getAdminUserId(req);
  res.json({
    hasAdmin,
    signedIn: Boolean(userId),
  });
});

router.post("/auth/setup", async (req, res) => {
  const settings = await getSettings();
  if (settings.auth.adminPasswordHash) {
    res.status(409).json({ error: "Admin sudah dikonfigurasi. Gunakan /api/auth/login." });
    return;
  }
  const body = PasswordBody.parse(req.body);
  await saveSettings({
    auth: { adminPasswordHash: hashPassword(body.password) },
  });
  setAdminCookie(res);
  res.json({ ok: true });
});

router.post("/auth/login", async (req, res) => {
  const settings = await getSettings();
  if (!settings.auth.adminPasswordHash) {
    res.status(409).json({ error: "Admin belum dikonfigurasi. Buka halaman setup terlebih dahulu." });
    return;
  }
  const body = PasswordBody.parse(req.body);
  if (!verifyPassword(body.password, settings.auth.adminPasswordHash)) {
    res.status(401).json({ error: "Password salah" });
    return;
  }
  setAdminCookie(res);
  res.json({ ok: true });
});

router.post("/auth/logout", (_req, res) => {
  clearAdminCookie(res);
  res.json({ ok: true });
});

router.post("/auth/change-password", requireAuth, async (req, res) => {
  const settings = await getSettings();
  const body = ChangePasswordBody.parse(req.body);
  if (!verifyPassword(body.currentPassword, settings.auth.adminPasswordHash)) {
    res.status(401).json({ error: "Password lama salah" });
    return;
  }
  await saveSettings({
    auth: { adminPasswordHash: hashPassword(body.newPassword) },
  });
  res.json({ ok: true });
});

export default router;
