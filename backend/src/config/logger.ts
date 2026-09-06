import pino from 'pino';
import { IS_PROD } from './env';

const pinoLogger = pino({
  level: IS_PROD ? 'info' : 'debug',
  transport: IS_PROD
    ? undefined
    : {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
        },
      },
  formatters: {
    level: (label) => {
      return { level: label.toUpperCase() };
    },
  }
});

export const rawLogger = pinoLogger;

export const logger = {
  info(message: string, meta?: Record<string, unknown>) {
    if (meta) pinoLogger.info(meta, message);
    else pinoLogger.info(message);
  },
  warn(message: string, meta?: Record<string, unknown>) {
    if (meta) pinoLogger.warn(meta, message);
    else pinoLogger.warn(message);
  },
  error(message: string, meta?: Record<string, unknown>) {
    if (meta) pinoLogger.error(meta, message);
    else pinoLogger.error(message);
  },
  debug(message: string, meta?: Record<string, unknown>) {
    if (meta) pinoLogger.debug(meta, message);
    else pinoLogger.debug(message);
  },
};

export default logger;
