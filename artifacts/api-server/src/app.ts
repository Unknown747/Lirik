import express, { type Express } from "express";
import cors from "cors";
import compression from "compression";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { applyIntegrationsToEnv, getSettings } from "./lib/settings";

export async function createApp(): Promise<Express> {
  // Seed env vars from DB-backed settings BEFORE any AI/OpenAI calls,
  // so admin-configured keys (Settings → API Keys) take effect on boot.
  try {
    const settings = await getSettings();
    applyIntegrationsToEnv(settings.integrations, false);
  } catch (err) {
    logger.warn({ err }, "Could not load settings at startup — using env vars only");
  }

  const app: Express = express();

  app.use(
    pinoHttp({
      logger,
      serializers: {
        req(req) {
          return {
            id: req.id,
            method: req.method,
            url: req.url?.split("?")[0],
          };
        },
        res(res) {
          return {
            statusCode: res.statusCode,
          };
        },
      },
    }),
  );

  app.use(
    compression({
      threshold: 512,
      filter: (req, res) => {
        if (req.headers["x-no-compression"]) return false;
        return compression.filter(req, res);
      },
    }),
  );
  app.use(cors({ credentials: true, origin: true }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use("/api", router);

  return app;
}

export default createApp;
