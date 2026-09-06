import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, AccessTokenPayload } from '../utils/jwt';
import prisma from '../config/prisma';

// Extend Express Request with user info
declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
    }
  }
}

/**
 * Verify JWT access token from Authorization header.
 * Populates req.user on success.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = verifyAccessToken(token);

    // Stateful session check (Phase 11)
    const session = await prisma.session.findUnique({
      where: { sessionToken: payload.sessionId },
      select: { expires: true }
    });

    if (!session || session.expires < new Date()) {
      res.status(401).json({ error: 'Session expired or revoked' });
      return;
    }

    req.user = payload;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/**
 * Require specific role(s). Must be used after requireAuth.
 */
export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }
    next();
  };
}

/**
 * Require specific permission. Must be used after requireAuth.
 * Empty permissions array = unrestricted/full access (Phase 12).
 */
export function requirePermission(permission: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    // ADMIN always has full access
    if (req.user.role === 'ADMIN') {
      next();
      return;
    }
    // Empty permissions = full access (legacy behavior)
    if (!req.user.permissions || req.user.permissions.length === 0) {
      next();
      return;
    }
    // Check specific permission
    if (!req.user.permissions.includes(permission)) {
      res.status(403).json({ error: `Access restricted: ${permission} permission required` });
      return;
    }
    next();
  };
}

/**
 * Optional auth — populates req.user if a valid token is present, but doesn't block.
 */
export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const payload = verifyAccessToken(token);
      
      const session = await prisma.session.findUnique({
        where: { sessionToken: payload.sessionId },
        select: { expires: true }
      });

      if (session && session.expires >= new Date()) {
        req.user = payload;
      }
    } catch {
      // Token invalid/expired — continue as unauthenticated
    }
  }
  next();
}
