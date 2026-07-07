import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { appConfig } from './app.config';
import { databaseConfig } from './database.config';
import { redisConfig } from './redis.config';
import { queueConfig } from './queue.config';
import { telegramConfig } from './telegram.config';
import { aiConfig } from './ai.config';
import { validate } from './env.validation';

@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      validate,
      load: [
        appConfig,
        databaseConfig,
        redisConfig,
        queueConfig,
        telegramConfig,
        aiConfig,
      ],
      envFilePath: '.env',
    }),
  ],
})
export class ConfigModule {}
