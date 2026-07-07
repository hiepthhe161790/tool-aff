import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AdSignal, AdSignalDocument } from './schemas/ad-signal.schema';

@Injectable()
export class AdSignalsService {
  constructor(
    @InjectModel(AdSignal.name)
    private readonly adSignalModel: Model<AdSignalDocument>,
  ) {}

  async upsert(data: Partial<AdSignal>): Promise<AdSignal> {
    const { source, ad_id, product_id } = data;
    if (!source || !ad_id || !product_id) {
      throw new Error('source, ad_id, and product_id are required for AdSignal upsert');
    }

    const prodId = new Types.ObjectId(product_id);

    return this.adSignalModel
      .findOneAndUpdate(
        { source, ad_id, product_id: prodId },
        { ...data, product_id: prodId },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )
      .exec();
  }

  async findByProduct(productId: Types.ObjectId | string): Promise<AdSignal[]> {
    return this.adSignalModel
      .find({ product_id: new Types.ObjectId(productId) })
      .exec();
  }
}
