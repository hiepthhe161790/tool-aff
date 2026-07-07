import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RawRecord, RawRecordSchema } from './schemas/raw-record.schema';
import { RawRecordsService } from './raw-records.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: RawRecord.name, schema: RawRecordSchema },
    ]),
  ],
  providers: [RawRecordsService],
  exports: [RawRecordsService, MongooseModule],
})
export class RawRecordsModule {}
