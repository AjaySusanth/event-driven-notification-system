import { Test, TestingModule } from '@nestjs/testing';
import { Shared/kafkaUtilsService } from './shared/kafka-utils.service';

describe('Shared/kafkaUtilsService', () => {
  let service: Shared/kafkaUtilsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [Shared/kafkaUtilsService],
    }).compile();

    service = module.get<Shared/kafkaUtilsService>(Shared/kafkaUtilsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
