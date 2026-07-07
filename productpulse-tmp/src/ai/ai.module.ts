import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AIService } from './ai.service';
import { AIReview, AIReviewSchema } from './schemas/ai-review.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: AIReview.name, schema: AIReviewSchema }]),
  ],
  providers: [AIService],
  exports: [AIService],
})
export class AIModule {}
