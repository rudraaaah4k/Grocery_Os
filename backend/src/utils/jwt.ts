import jwt, { JwtPayload } from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import {
  JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET,
  JWT_2FA_SECRET,
  ACCESS_TOKEN_EXPIRY,
  REFRESH_TOKEN_EXPIRY,
} from '../config/env';

export interface AccessTokenPayload extends JwtPayload {
  userId: string;
  role: string;
  permissions: string[];
  storeId?: string;
  sessionId: string;
}

export interface RefreshTokenPayload extends JwtPayload {
  userId: string;
  jti: string; // maps to Session.sessionToken for revocation
}

export interface TwoFactorChallengePayload extends JwtPayload {
  userId: string;
  purpose: '2fa-challenge';
}

export function generateAccessToken(payload: {
  userId: string;
  role: string;
  permissions: string[];
  storeId?: string;
  sessionId: string;
}): string {
  return jwt.sign(payload, JWT_ACCESS_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRY,
  });
}

export function generateRefreshToken(userId: string): { token: string; jti: string } {
  const jti = uuidv4();
  const token = jwt.sign({ userId, jti }, JWT_REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_EXPIRY,
  });
  return { token, jti };
}

export function generate2FAToken(userId: string): string {
  return jwt.sign({ userId, purpose: '2fa-challenge' as const }, JWT_2FA_SECRET, {
    expiresIn: '5m',
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, JWT_ACCESS_SECRET) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, JWT_REFRESH_SECRET) as RefreshTokenPayload;
}

export function verify2FAToken(token: string): TwoFactorChallengePayload {
  const payload = jwt.verify(token, JWT_2FA_SECRET) as TwoFactorChallengePayload;
  if (payload.purpose !== '2fa-challenge') {
    throw new Error('Invalid 2FA challenge token');
  }
  return payload;
}
