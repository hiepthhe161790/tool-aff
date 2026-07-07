import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RankSnapshot, RankSnapshotSchema } from './schemas/rank-snapshot.schema';
import { RankSnapshotsService } from './rank-snapshots.service';
import { RankSnapshotsController } from './rank-snapshots.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: RankSnapshot.name, schema: RankSnapshotSchema },
    ]),
  ],
  controllers: [RankSnapshotsController],
  providers: [RankSnapshotsService],
  exports: [RankSnapshotsService, MongooseModule],
})
export class RankSnapshotsModule {}
