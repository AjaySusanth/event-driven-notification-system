import { Module } from '@nestjs/common';
import { ProducerServiceController } from './producer-service.controller';
import { ProducerServiceService } from './producer-service.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'KAFKA_SERVICE', // The injection token used across the app
        transport: Transport.KAFKA,
        options: {
          client: {
            // This URL will be exposed by our Docker Compose setup later
            brokers: ['kafka:29092'],
          },
          producer: {
            allowAutoTopicCreation: true,
          },
        },
      },
    ]),
  ],
  controllers: [ProducerServiceController],
  providers: [ProducerServiceService],
})
export class ProducerServiceModule {}
