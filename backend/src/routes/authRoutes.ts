import { Router } from 'express';
import { signup, login, refresh, logout, forgotPassword, resetPassword, getMe, verifyEmail, resendVerification, generate2FA, enable2FA, verify2FAChallenge, googleSignIn } from '../controllers/authController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.post('/signup', signup);
router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', requireAuth, getMe);

// Phase 11
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerification);
router.post('/2fa/generate', requireAuth, generate2FA);
router.post('/2fa/enable', requireAuth, enable2FA);
router.post('/2fa/verify', verify2FAChallenge);
router.post('/google', googleSignIn);

export default router;
