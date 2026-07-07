import { KeywordsService } from './keywords.service';
import { CreateKeywordDto } from './dto/create-keyword.dto';
import { UpdateKeywordDto } from './dto/update-keyword.dto';
import { Types } from 'mongoose';
import { NotFoundException, ConflictException } from '@nestjs/common';

describe('KeywordsService', () => {
  let service: KeywordsService;

  const mockSave = jest.fn();
  const mockFind = jest.fn();
  const mockFindById = jest.fn();
  const mockFindByIdAndUpdate = jest.fn();
  const mockFindByIdAndDelete = jest.fn();

  // Mongoose Model is instantiated with new model(dto)
  // To mock the model constructor and save, we define a class mock or function mock.
  class MockKeywordModel {
    constructor(public dto: any) {
      Object.assign(this, dto);
    }
    save = mockSave;
    static find = mockFind;
    static findById = mockFindById;
    static findByIdAndUpdate = mockFindByIdAndUpdate;
    static findByIdAndDelete = mockFindByIdAndDelete;
  }

  beforeEach(() => {
    jest.clearAllMocks();
    service = new KeywordsService(MockKeywordModel as any);
  });

  const createDto: CreateKeywordDto = {
    keyword: 'may massage dau goi',
    category: 'health',
    platform: 'shopee',
    enabled: true,
    priority: 1,
    crawl_limit: 100,
  };

  describe('create', () => {
    it('successfully creates a keyword', async () => {
      const mockResult = { ...createDto, _id: new Types.ObjectId() };
      mockSave.mockResolvedValue(mockResult);

      const result = await service.create(createDto);
      expect(result).toEqual(mockResult);
      expect(mockSave).toHaveBeenCalled();
    });

    it('throws ConflictException on duplicate key error (code 11000)', async () => {
      const error: any = new Error('Duplicate key error');
      error.code = 11000;
      mockSave.mockRejectedValue(error);

      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('queries all keywords when no filter is provided', async () => {
      mockFind.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([]),
        }),
      });

      await service.findAll({});
      expect(mockFind).toHaveBeenCalledWith({});
    });

    it('queries keywords with active filter options', async () => {
      mockFind.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([]),
        }),
      });

      await service.findAll({ enabled: true, platform: 'shopee', category: 'health' });
      expect(mockFind).toHaveBeenCalledWith({
        enabled: true,
        platform: 'shopee',
        category: 'health',
      });
    });
  });

  describe('findOne', () => {
    it('returns a keyword if found', async () => {
      const id = new Types.ObjectId().toString();
      const mockResult = { _id: id, keyword: 'test' };
      mockFindById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockResult),
      });

      const result = await service.findOne(id);
      expect(result).toEqual(mockResult);
      expect(mockFindById).toHaveBeenCalledWith(id);
    });

    it('throws NotFoundException if ID is invalid', async () => {
      await expect(service.findOne('invalid-id')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws NotFoundException if keyword not found', async () => {
      const id = new Types.ObjectId().toString();
      mockFindById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.findOne(id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    const updateDto: UpdateKeywordDto = { enabled: false };

    it('successfully updates a keyword', async () => {
      const id = new Types.ObjectId().toString();
      const mockResult = { _id: id, keyword: 'test', enabled: false };
      mockFindByIdAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockResult),
      });

      const result = await service.update(id, updateDto);
      expect(result).toEqual(mockResult);
      expect(mockFindByIdAndUpdate).toHaveBeenCalledWith(
        id,
        { $set: updateDto },
        { new: true, runValidators: true },
      );
    });

    it('throws NotFoundException if keyword not found', async () => {
      const id = new Types.ObjectId().toString();
      mockFindByIdAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.update(id, updateDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('successfully deletes a keyword', async () => {
      const id = new Types.ObjectId().toString();
      const mockResult = { _id: id, keyword: 'test' };
      mockFindByIdAndDelete.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockResult),
      });

      const result = await service.remove(id);
      expect(result).toEqual(mockResult);
      expect(mockFindByIdAndDelete).toHaveBeenCalledWith(id);
    });

    it('throws NotFoundException if keyword not found', async () => {
      const id = new Types.ObjectId().toString();
      mockFindByIdAndDelete.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.remove(id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
