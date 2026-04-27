import type { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  let userId: string | null | undefined;
  try {
    const auth = getAuth(req);
    userId = (auth?.sessionClaims as { userId?: string } | undefined)?.userId ?? auth?.userId;
  } catch {
    // Clerk middleware tidak ter-mount (kunci belum dikonfigurasi).
    userId = null;
  }
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.userId = userId;
  next();
}
