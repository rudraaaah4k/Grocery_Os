import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import prisma from '../config/prisma';
import { hashPassword, comparePassword } from '../utils/password';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { createError } from '../middleware/errorHandler';
import { FRONTEND_URL } from '../config/env';
import { sendEmail, passwordResetEmail } from '../utils/email';
import logger from '../config/logger';

const REFRESH_COOKIE = 'refreshToken';
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days in ms

function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: REFRESH_MAX_AGE,
    path: '/',
  });
}

/**
 * POST /auth/signup
 */
export async function signup(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      throw createError('Name, email, and password are required', 400);
    }

    if (password.length < 8) {
      throw createError('Password must be at least 8 characters', 400);
    }

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) {
      throw createError('An account with this email already exists', 409);
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        passwordHash,
        phone: phone || null,
        role: 'CUSTOMER',
      },
    });

    // Email Verification (Phase 11)
    const tokenValue = crypto.randomBytes(32).toString('hex');
    await prisma.verificationToken.create({
      data: {
        identifier: user.email,
        token: tokenValue,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        userId: user.id
      }
    });

    const verifyUrl = `${FRONTEND_URL}/verify-email?token=${tokenValue}`;
    await sendEmail({
      to: user.email,
      subject: 'Verify your GroceryOS account',
      html: `
        <h2>Welcome to GroceryOS!</h2>
        <p>Please click the link below to verify your email address:</p>
        <a href="${verifyUrl}" style="padding: 12px 24px; background: #2D6A4F; color: white; text-decoration: none; border-radius: 8px;">Verify Email</a>
      `
    });

    res.status(201).json({
      message: 'Account created successfully. Please check your email to verify your account before logging in.'
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/login
 */
export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw createError('Email and password are required', 400);
    }

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user || !user.passwordHash) {
      throw createError('Invalid email or password', 401);
    }

    if (!user.isActive) {
      throw createError('Your account has been deactivated. Contact support.', 403);
    }

    if (!user.emailVerified) {
      throw createError('Please verify your email address to log in', 403);
    }

    const valid = await comparePassword(password, user.passwordHash);
    if (!valid) {
      throw createError('Invalid email or password', 401);
    }

    // 2FA check (Phase 11) — if enabled, return a challenge token instead of a session
    if (user.twoFactorEnabled) {
      const { generate2FAToken } = await import('../utils/jwt');
      const challengeToken = generate2FAToken(user.id);
      res.json({ requiresTwoFactor: true, challenge: challengeToken });
      return;
    }

    // Generate tokens
    const { token: refreshToken, jti } = generateRefreshToken(user.id);
    const accessToken = generateAccessToken({
      userId: user.id,
      role: user.role,
      permissions: user.permissions,
      storeId: user.storeId || undefined,
      sessionId: jti,
    });

    await prisma.session.create({
      data: {
        sessionToken: jti,
        userId: user.id,
        expires: new Date(Date.now() + REFRESH_MAX_AGE),
        userAgent: req.headers['user-agent'] || null,
        ipAddress: req.ip || null,
      },
    });

    setRefreshCookie(res, refreshToken);

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        permissions: user.permissions,
      },
      accessToken,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/refresh
 */
export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) {
      throw createError('No refresh token', 401);
    }

    const payload = verifyRefreshToken(token);

    // Check session still exists (revocable sessions)
    const session = await prisma.session.findUnique({
      where: { sessionToken: payload.jti },
    });
    if (!session || session.expires < new Date()) {
      throw createError('Session expired or revoked', 401);
    }

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || !user.isActive) {
      throw createError('User not found or inactive', 401);
    }

    // Update session lastUsedAt
    await prisma.session.update({
      where: { sessionToken: payload.jti },
      data: { lastUsedAt: new Date() },
    });

    // Issue new access token
    const accessToken = generateAccessToken({
      userId: user.id,
      role: user.role,
      permissions: user.permissions,
      storeId: user.storeId || undefined,
      sessionId: payload.jti,
    });

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        permissions: user.permissions,
      },
      accessToken,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/logout
 */
export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (token) {
      try {
        const payload = verifyRefreshToken(token);
        // Revoke the session
        await prisma.session.delete({ where: { sessionToken: payload.jti } }).catch(() => {});
      } catch {
        // Invalid token — clear cookie anyway
      }
    }

    res.clearCookie(REFRESH_COOKIE, { path: '/' });
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/forgot-password
 */
export async function forgotPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { email } = req.body;
    if (!email) {
      throw createError('Email is required', 400);
    }

    // Always respond success to prevent email enumeration
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });

    if (user) {
      const tokenValue = crypto.randomBytes(32).toString('hex');
      const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await prisma.passwordResetToken.create({
        data: {
          token: tokenValue,
          userId: user.id,
          expires,
        },
      });

      const resetUrl = `${FRONTEND_URL}/reset-password?token=${tokenValue}`;
      const emailContent = passwordResetEmail(user.name, resetUrl);
      await sendEmail({ ...emailContent, to: user.email });

      logger.info('Password reset requested', { userId: user.id });
    }

    res.json({ message: 'If an account exists with that email, a reset link has been sent.' });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/reset-password
 */
export async function resetPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      throw createError('Token and new password are required', 400);
    }

    if (password.length < 8) {
      throw createError('Password must be at least 8 characters', 400);
    }

    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!resetToken || resetToken.expires < new Date() || resetToken.usedAt) {
      throw createError('Invalid or expired reset token', 400);
    }

    const passwordHash = await hashPassword(password);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { usedAt: new Date() },
      }),
      // Revoke all sessions on password reset (Phase 11 security)
      prisma.session.deleteMany({ where: { userId: resetToken.userId } }),
    ]);

    logger.info('Password reset completed', { userId: resetToken.userId });

    res.json({ message: 'Password has been reset successfully. Please log in again.' });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /auth/me — get current user profile
 */
export async function getMe(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw createError('Authentication required', 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        avatarUrl: true,
        permissions: true,
        emailVerified: true,
        twoFactorEnabled: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw createError('User not found', 404);
    }

    res.json({ user });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/verify-email
 */
export async function verifyEmail(req: Request, res: Response, next: NextFunction) {
  try {
    const { token } = req.body;
    if (!token) throw createError('Token is required', 400);

    const verificationToken = await prisma.verificationToken.findFirst({
      where: { token },
      include: { user: true }
    });

    if (!verificationToken || verificationToken.expires < new Date()) {
      throw createError('Invalid or expired verification token', 400);
    }

    if (verificationToken.user) {
      await prisma.user.update({
        where: { id: verificationToken.userId! },
        data: { emailVerified: new Date() }
      });
    }

    await prisma.verificationToken.delete({ where: { id: verificationToken.id } });

    res.json({ message: 'Email verified successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/resend-verification
 */
export async function resendVerification(req: Request, res: Response, next: NextFunction) {
  try {
    const { email } = req.body;
    if (!email) throw createError('Email is required', 400);

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user || user.emailVerified) {
      // Return generic success for security
      res.json({ message: 'If the email is unverified, a link has been sent.' });
      return;
    }

    await prisma.verificationToken.deleteMany({ where: { userId: user.id } });

    const tokenValue = crypto.randomBytes(32).toString('hex');
    await prisma.verificationToken.create({
      data: {
        identifier: user.email,
        token: tokenValue,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        userId: user.id
      }
    });

    const verifyUrl = `${FRONTEND_URL}/verify-email?token=${tokenValue}`;
    await sendEmail({
      to: user.email,
      subject: 'Verify your GroceryOS account',
      html: `
        <h2>Welcome to GroceryOS!</h2>
        <p>Please click the link below to verify your email address:</p>
        <a href="${verifyUrl}" style="padding: 12px 24px; background: #2D6A4F; color: white; text-decoration: none; border-radius: 8px;">Verify Email</a>
      `
    });

    res.json({ message: 'Verification email sent' });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/2fa/generate
 */
export async function generate2FA(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw createError('Authentication required', 401);
    
    // Dynamic import to avoid issues if optional dependencies are missing
    const { authenticator } = await import('otplib');
    const qrcode = await import('qrcode');

    const secret = authenticator.generateSecret();
    const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
    if (!user) throw createError('User not found', 404);

    const otpauth = authenticator.keyuri(user.email, 'GroceryOS', secret);
    const qrCodeUrl = await qrcode.toDataURL(otpauth);

    // Save secret temporarily (not enabling yet)
    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorSecret: secret }
    });

    res.json({ secret, qrCodeUrl });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/2fa/enable
 */
export async function enable2FA(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw createError('Authentication required', 401);
    const { code } = req.body;
    if (!code) throw createError('Code is required', 400);

    const { authenticator } = await import('otplib');
    const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
    if (!user || !user.twoFactorSecret) throw createError('2FA not initialized', 400);

    const isValid = authenticator.verify({ token: code, secret: user.twoFactorSecret });
    if (!isValid) throw createError('Invalid verification code', 400);

    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorEnabled: true }
    });

    res.json({ message: '2FA enabled successfully' });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/2fa/verify
 */
export async function verify2FAChallenge(req: Request, res: Response, next: NextFunction) {
  try {
    const { challengeToken, code } = req.body;
    if (!challengeToken || !code) throw createError('Challenge token and code are required', 400);

    const { verify2FAToken, generateAccessToken, generateRefreshToken } = await import('../utils/jwt');
    const payload = verify2FAToken(challengeToken);

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || !user.twoFactorSecret || !user.twoFactorEnabled) {
      throw createError('Invalid 2FA state', 400);
    }

    const { authenticator } = await import('otplib');
    const isValid = authenticator.verify({ token: code, secret: user.twoFactorSecret });
    if (!isValid) throw createError('Invalid 2FA code', 401);

    // Generate real tokens
    const { token: refreshToken, jti } = generateRefreshToken(user.id);
    const accessToken = generateAccessToken({
      userId: user.id,
      role: user.role,
      permissions: user.permissions,
      storeId: user.storeId || undefined,
      sessionId: jti,
    });

    await prisma.session.create({
      data: {
        sessionToken: jti,
        userId: user.id,
        expires: new Date(Date.now() + REFRESH_MAX_AGE),
        userAgent: req.headers['user-agent'] || null,
        ipAddress: req.ip || null,
      },
    });

    setRefreshCookie(res, refreshToken);

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        permissions: user.permissions,
      },
      accessToken,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/google
 */
export async function googleSignIn(req: Request, res: Response, next: NextFunction) {
  try {
    const { idToken } = req.body;
    if (!idToken) throw createError('idToken is required', 400);

    const { OAuth2Client } = await import('google-auth-library');
    const clientId = process.env.GOOGLE_CLIENT_ID || 'dummy_client_id';
    
    // During dev, if GOOGLE_CLIENT_ID isn't set, allow dummy testing (not for production)
    let payload: any;
    if (clientId === 'dummy_client_id' && process.env.NODE_ENV !== 'production') {
      logger.warn('GOOGLE_CLIENT_ID not set. Using dummy payload for testing.');
      // Only for local testing if requested
      payload = { email: 'dummy@google.com', name: 'Google User', sub: '12345' };
    } else {
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({
        idToken,
        audience: clientId,
      });
      payload = ticket.getPayload();
    }

    if (!payload || !payload.email) throw createError('Invalid Google token', 401);

    const email = payload.email.toLowerCase();
    
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Auto-signup with Google
      user = await prisma.user.create({
        data: {
          name: payload.name || 'Google User',
          email,
          emailVerified: new Date(), // verified by Google
          avatarUrl: payload.picture || null,
          role: 'CUSTOMER',
        }
      });
    } else if (!user.emailVerified) {
      // If user existed but wasn't verified, Google OAuth verified them!
      user = await prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: new Date() }
      });
    }

    if (!user.isActive) throw createError('Account deactivated', 403);

    // Link account if not linked
    const existingAccount = await prisma.account.findUnique({
      where: { provider_providerAccountId: { provider: 'google', providerAccountId: payload.sub } }
    });
    
    if (!existingAccount) {
      await prisma.account.create({
        data: {
          userId: user.id,
          type: 'oauth',
          provider: 'google',
          providerAccountId: payload.sub,
        }
      });
    }

    // Generate tokens
    const { token: refreshToken, jti } = generateRefreshToken(user.id);
    const accessToken = generateAccessToken({
      userId: user.id,
      role: user.role,
      permissions: user.permissions,
      storeId: user.storeId || undefined,
      sessionId: jti,
    });

    await prisma.session.create({
      data: {
        sessionToken: jti,
        userId: user.id,
        expires: new Date(Date.now() + REFRESH_MAX_AGE),
        userAgent: req.headers['user-agent'] || null,
        ipAddress: req.ip || null,
      },
    });

    setRefreshCookie(res, refreshToken);

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        permissions: user.permissions,
      },
      accessToken,
    });
  } catch (err) {
    next(err);
  }
}
