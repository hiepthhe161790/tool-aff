import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TrendSignalsService } from './trend-signals.service';
import { TrendSignal, TrendSignalSchema } from './schemas/trend-signal.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: TrendSignal.name, schema: TrendSignalSchema }]),
  ],
  providers: [TrendSignalsService],
  exports: [TrendSignalsService],
})
export class TrendSignalsModule {}
