import { Router, type IRouter } from "express";
import healthRouter from "./health";
import songsRouter from "./songs";
import artistsRouter from "./artists";
import statsRouter from "./stats";
import sitemapRouter from "./sitemap";
import settingsRouter from "./settings";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(songsRouter);
router.use(artistsRouter);
router.use(statsRouter);
router.use(sitemapRouter);
router.use(settingsRouter);
router.use(aiRouter);

export default router;
