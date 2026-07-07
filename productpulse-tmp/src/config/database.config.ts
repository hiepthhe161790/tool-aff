import { registerAs } from '@nestjs/config';

export const databaseConfig = registerAs('database', () => ({
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/productpulse',
}));
