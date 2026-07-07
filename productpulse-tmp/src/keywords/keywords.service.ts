import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Keyword, KeywordDocument } from './schemas/keyword.schema';
import { CreateKeywordDto } from './dto/create-keyword.dto';
import { UpdateKeywordDto } from './dto/update-keyword.dto';

@Injectable()
export class KeywordsService {
  private readonly logger = new Logger(KeywordsService.name);

  constructor(
    @InjectModel(Keyword.name)
    private readonly keywordModel: Model<KeywordDocument>,
  ) {}

  async create(dto: CreateKeywordDto): Promise<KeywordDocument> {
    try {
      const createdKeyword = new this.keywordModel(dto);
      const saved = await createdKeyword.save();
      this.logger.log(
        `[Keyword] Created keyword="${saved.keyword}" category="${saved.category}" platform="${saved.platform}"`,
      );
      return saved;
    } catch (error: any) {
      if (error.code === 11000) {
        throw new ConflictException(
          `Keyword "${dto.keyword}" already exists on platform "${dto.platform ?? 'shopee'}"`,
        );
      }
      throw error;
    }
  }

  async findAll(query: {
    enabled?: boolean;
    platform?: string;
    category?: string;
  }): Promise<KeywordDocument[]> {
    const filter: Record<string, any> = {};

    if (query.enabled !== undefined) {
      filter.enabled = query.enabled;
    }
    if (query.platform) {
      filter.platform = query.platform;
    }
    if (query.category) {
      filter.category = query.category;
    }

    return this.keywordModel
      .find(filter)
      .sort({ priority: -1, createdAt: -1 })
      .exec();
  }

  async findOne(id: string): Promise<KeywordDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException(`Keyword with ID ${id} not found`);
    }

    const keyword = await this.keywordModel.findById(id).exec();
    if (!keyword) {
      throw new NotFoundException(`Keyword with ID ${id} not found`);
    }
    return keyword;
  }

  async update(id: string, dto: UpdateKeywordDto): Promise<KeywordDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException(`Keyword with ID ${id} not found`);
    }

    try {
      const updated = await this.keywordModel
        .findByIdAndUpdate(id, { $set: dto }, { new: true, runValidators: true })
        .exec();

      if (!updated) {
        throw new NotFoundException(`Keyword with ID ${id} not found`);
      }

      this.logger.log(`[Keyword] Updated keyword ID=${id}`);
      return updated;
    } catch (error: any) {
      if (error.code === 11000) {
        throw new ConflictException(
          `Keyword already exists on this platform`,
        );
      }
      throw error;
    }
  }

  async remove(id: string): Promise<KeywordDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException(`Keyword with ID ${id} not found`);
    }

    const deleted = await this.keywordModel.findByIdAndDelete(id).exec();
    if (!deleted) {
      throw new NotFoundException(`Keyword with ID ${id} not found`);
    }

    this.logger.log(`[Keyword] Deleted keyword ID=${id} keyword="${deleted.keyword}"`);
    return deleted;
  }

  async findOneByPlatformAndKeyword(
    platform: string,
    keyword: string,
  ): Promise<KeywordDocument | null> {
    return this.keywordModel
      .findOne({
        platform: platform.toLowerCase(),
        keyword: keyword.toLowerCase().trim(),
      })
      .exec();
  }

  async findOrCreate(
    platform: string,
    keyword: string,
    category = 'imported',
  ): Promise<KeywordDocument> {
    const existing = await this.findOneByPlatformAndKeyword(platform, keyword);
    if (existing) {
      return existing;
    }
    return this.create({
      platform: platform.toLowerCase(),
      keyword: keyword.toLowerCase().trim(),
      category,
      enabled: true,
      priority: 1,
    });
  }
}
