import { Router, type IRouter } from "express";
import { z } from "zod";
import { requireAuth } from "../middlewares/requireAuth";
import { getSettings } from "../lib/settings";
import { fetchLyrics } from "../lib/lyrics-fetcher";

const router: IRouter = Router();

const FetchLyricsBody = z.object({
  title: z.string().min(1),
  artist: z.string().min(1),
});

router.post("/lyrics/fetch", requireAuth, async (req, res) => {
  const body = FetchLyricsBody.parse(req.body);
  const settings = await getSettings();

  const result = await fetchLyrics(body.title, body.artist, {
    geniusApiKey: settings.integrations.geniusApiKey || undefined,
    musixmatchApiKey: settings.integrations.musixmatchApiKey || undefined,
  });

  res.json(result);
});

export default router;
