import { Router, type IRouter } from "express";
import { UpdateSettingsBody } from "@workspace/api-zod";
import { getSettings, saveSettings, withMaskedIntegrations } from "../lib/settings";
import { requireAuth } from "../middlewares/requireAuth";
import { publicCache } from "../middlewares/cache";

const router: IRouter = Router();

router.get("/settings", publicCache(60, 300), async (_req, res) => {
  const s = await getSettings();
  res.json(withMaskedIntegrations(s));
});

router.put("/settings", requireAuth, async (req, res) => {
  const body = UpdateSettingsBody.parse(req.body);
  const next = await saveSettings(body);
  res.json(withMaskedIntegrations(next));
});

export default router;
