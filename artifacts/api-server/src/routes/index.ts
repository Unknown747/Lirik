import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import songsRouter from "./songs";
import artistsRouter from "./artists";
import statsRouter from "./stats";
import taxonomyRouter from "./taxonomy";
import sitemapRouter from "./sitemap";
import rssRouter from "./rss";
import settingsRouter from "./settings";
import aiRouter from "./ai";
import storageRouter from "./storage";
import communityRouter from "./community";
import lyricsRouter from "./lyrics";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(songsRouter);
router.use(artistsRouter);
router.use(statsRouter);
router.use(taxonomyRouter);
router.use(sitemapRouter);
router.use(rssRouter);
router.use(settingsRouter);
router.use(aiRouter);
router.use(storageRouter);
router.use(communityRouter);
router.use(lyricsRouter);

export default router;
