import { registerAs } from '@nestjs/config';

export const queueConfig = registerAs('queue', () => ({
  collectorDailyCron: process.env.COLLECTOR_DAILY_CRON || '0 6 * * *',
  scoringDailyCron: process.env.SCORING_DAILY_CRON || '30 6 * * *',
  alertDailyCron: process.env.ALERT_DAILY_CRON || '0 7 * * *',
  maxConcurrency: parseInt(process.env.COLLECTOR_MAX_CONCURRENCY || '2', 10),
  requestDelayMs: parseInt(process.env.COLLECTOR_REQUEST_DELAY_MS || '1500', 10),
  timeoutMs: parseInt(process.env.COLLECTOR_TIMEOUT_MS || '20000', 10),
}));
