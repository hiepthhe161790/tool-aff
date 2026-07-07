import { Module } from '@nestjs/common';
import { ImportsService } from './imports.service';
import { ImportsController } from './imports.controller';
import { RawRecordsModule } from '../raw-records/raw-records.module';
import { KeywordsModule } from '../keywords/keywords.module';
import { ProductsModule } from '../products/products.module';
import { RankSnapshotsModule } from '../rank-snapshots/rank-snapshots.module';

@Module({
  imports: [
    RawRecordsModule,
    KeywordsModule,
    ProductsModule,
    RankSnapshotsModule,
  ],
  controllers: [ImportsController],
  providers: [ImportsService],
  exports: [ImportsService],
})
export class ImportsModule {}
