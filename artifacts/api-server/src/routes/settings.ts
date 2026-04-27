import { Router, type IRouter } from "express";
import { UpdateSettingsBody } from "@workspace/api-zod";
import { getSettings, saveSettings } from "../lib/settings";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/settings", async (_req, res) => {
  const s = await getSettings();
  res.json(s);
});

router.put("/settings", requireAuth, async (req, res) => {
  const body = UpdateSettingsBody.parse(req.body);
  const next = await saveSettings(body);
  res.json(next);
});

export default router;
