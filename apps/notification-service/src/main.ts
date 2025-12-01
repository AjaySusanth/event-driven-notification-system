import { NestFactory } from '@nestjs/core';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { NotificationServiceModule } from './notification-service.module';

async function bootstrap() {
  // 1. Start the Kafka Microservice Listener (Consumer)
  const microservice = await NestFactory.createMicroservice<MicroserviceOptions>(
    NotificationServiceModule,
    {
      transport: Transport.KAFKA,
      options: {
        client: {
          // CRITICAL: MUST be the internal Kafka address
          brokers: ['kafka:29092'], 
          clientId: 'notification-consumer-client',
        },
        consumer: {
          groupId: 'notification-consumer-group', // Must match the group in your app.module.ts if you defined it there
        },
      },
    },
  );
  await microservice.listen();
  console.log('Kafka Consumer microservice is now listening on ORDER_TOPIC.');

  // 2. Start the HTTP/WebSocket Gateway
  const app = await NestFactory.create(NotificationServiceModule);
  // Optional: Listen on the HTTP port 3001 for WebSocket connections
  await app.listen(process.env.PORT || 3001); 
  console.log('WebSocket Gateway is listening on port 3001.');
}

bootstrap();