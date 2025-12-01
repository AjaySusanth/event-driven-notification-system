import { Module } from '@nestjs/common';
import { Shared/kafkaUtilsService } from './shared/kafka-utils.service';

@Module({
  providers: [Shared/kafkaUtilsService],
  exports: [Shared/kafkaUtilsService],
})
export class Shared/kafkaUtilsModule {}
