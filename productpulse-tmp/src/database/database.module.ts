import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('database.mongoUri'),
        connectionFactory: (connection: any) => {
          connection.on('connected', () => {
            console.log('[MongoDB] Connected successfully');
          });
          connection.on('error', (err: Error) => {
            console.error('[MongoDB] Connection error:', err.message);
          });
          connection.on('disconnected', () => {
            console.warn('[MongoDB] Disconnected');
          });
          return connection;
        },
      }),
    }),
  ],
  exports: [MongooseModule],
})
export class DatabaseModule {}
