import express, { type Express, type RequestHandler } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import router from "./routes";
import { logger } from "./lib/logger";
import { CLERK_PROXY_PATH, clerkProxyMiddleware } from "./middlewares/clerkProxyMiddleware";
import { applyIntegrationsToEnv, getSettings } from "./lib/settings";

export async function createApp(): Promise<Express> {
  // Seed env vars from DB-backed settings BEFORE mounting Clerk middleware,
  // so admin-configured keys (Settings → Integrations) take effect.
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

  app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());

  app.use(cors({ credentials: true, origin: true }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  const hasClerk =
    Boolean(process.env.CLERK_PUBLISHABLE_KEY) && Boolean(process.env.CLERK_SECRET_KEY);

  if (hasClerk) {
    app.use(clerkMiddleware());
  } else {
    logger.warn(
      "Clerk env vars missing (CLERK_PUBLISHABLE_KEY/CLERK_SECRET_KEY). Auth-protected routes will return 401. Configure them in admin Settings → Integrations or as environment variables.",
    );
    const noopAuth: RequestHandler = (req, _res, next) => {
      (req as unknown as { auth?: unknown }).auth = { userId: null, sessionClaims: null };
      next();
    };
    app.use(noopAuth);
  }

  app.use("/api", router);

  return app;
}

export default createApp;
