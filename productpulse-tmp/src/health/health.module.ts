import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HealthController } from './health.controller';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [MongooseModule, RedisModule],
  controllers: [HealthController],
})
export class HealthModule {}
