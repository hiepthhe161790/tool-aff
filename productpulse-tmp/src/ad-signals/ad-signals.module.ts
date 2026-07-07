import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdSignalsService } from './ad-signals.service';
import { AdSignal, AdSignalSchema } from './schemas/ad-signal.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: AdSignal.name, schema: AdSignalSchema }]),
  ],
  providers: [AdSignalsService],
  exports: [AdSignalsService],
})
export class AdSignalsModule {}
