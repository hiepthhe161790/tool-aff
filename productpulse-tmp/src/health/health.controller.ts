import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { RedisService } from '../redis/redis.service';

interface HealthData {
  status: string;
  service: string;
  mongo: string;
  redis: string;
  uptime_seconds: number;
}

@Controller('health')
export class HealthController {
  private readonly startTime = Date.now();

  constructor(
    @InjectConnection() private readonly mongoConnection: Connection,
    private readonly redisService: RedisService,
  ) {}

  @Get()
  async check(): Promise<{ ok: boolean; data: HealthData }> {
    const mongoStatus = this.getMongoStatus();
    const redisStatus = await this.getRedisStatus();
    const uptimeSeconds = Math.floor((Date.now() - this.startTime) / 1000);

    const allOk = mongoStatus === 'ok' && redisStatus === 'ok';

    return {
      ok: allOk,
      data: {
        status: allOk ? 'ok' : 'degraded',
        service: 'productpulse-api',
        mongo: mongoStatus,
        redis: redisStatus,
        uptime_seconds: uptimeSeconds,
      },
    };
  }

  private getMongoStatus(): string {
    // Mongoose readyState: 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
    const stateMap: Record<number, string> = {
      0: 'disconnected',
      1: 'ok',
      2: 'connecting',
      3: 'disconnecting',
    };
    return stateMap[this.mongoConnection.readyState] ?? 'unknown';
  }

  private async getRedisStatus(): Promise<string> {
    const alive = await this.redisService.ping();
    return alive ? 'ok' : 'error';
  }
}
