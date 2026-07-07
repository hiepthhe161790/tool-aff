import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    const host = this.configService.get<string>('redis.host', 'localhost');
    const port = this.configService.get<number>('redis.port', 6379);
    const password = this.configService.get<string>('redis.password');

    this.client = new Redis({
      host,
      port,
      password: password || undefined,
      lazyConnect: true,
      enableReadyCheck: true,
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        const delay = Math.min(times * 200, 2000);
        this.logger.warn(`[Redis] Reconnecting attempt #${times}, delay ${delay}ms`);
        return delay;
      },
    });

    this.client.on('connect', () => this.logger.log('[Redis] Connected'));
    this.client.on('ready', () => this.logger.log('[Redis] Ready'));
    this.client.on('error', (err) => this.logger.error(`[Redis] Error: ${err.message}`));
    this.client.on('close', () => this.logger.warn('[Redis] Connection closed'));

    this.client.connect().catch((err) => {
      this.logger.error(`[Redis] Initial connection failed: ${err.message}`);
    });
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit();
      this.logger.log('[Redis] Connection closed gracefully');
    }
  }

  getClient(): Redis {
    return this.client;
  }

  async ping(): Promise<boolean> {
    try {
      const result = await this.client.ping();
      return result === 'PONG';
    } catch {
      return false;
    }
  }
}
