import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ProductSnapshot,
  ProductSnapshotSchema,
} from './schemas/product-snapshot.schema';
import { SnapshotsService } from './snapshots.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ProductSnapshot.name, schema: ProductSnapshotSchema },
    ]),
  ],
  providers: [SnapshotsService],
  exports: [SnapshotsService, MongooseModule],
})
export class SnapshotsModule {}
