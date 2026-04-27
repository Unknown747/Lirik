import type { Request, Response, NextFunction, RequestHandler } from "express";

/**
 * Adds a Cache-Control header for public GET endpoints.
 * Browsers + CDN can cache for `maxAge` seconds and serve stale content
 * while revalidating for `swr` seconds.
 */
export function publicCache(maxAge = 300, swr = 600): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method === "GET") {
      res.setHeader(
        "Cache-Control",
        `public, max-age=${maxAge}, stale-while-revalidate=${swr}`,
      );
    }
    next();
  };
}
