import Razorpay from 'razorpay';
import logger from './logger';

export const isRazorpayEnabled = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export const razorpay = isRazorpayEnabled
  ? new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    })
  : null;

if (!isRazorpayEnabled) {
  logger.warn('Razorpay is not configured (RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET missing). Online payments will be disabled/mocked.');
}
