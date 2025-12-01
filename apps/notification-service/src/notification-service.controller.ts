import { Controller, Logger } from "@nestjs/common";
import {
  MessagePattern,
  Payload,
  Ctx,
  KafkaContext,
} from "@nestjs/microservices";
import { REDIS_PUBSUB_CHANNEL } from "./notification.gateway";
import { ORDER_TOPIC, OrderCreatedEvent } from "@app/shared/kafka-utils/events";
import Redis from "ioredis";
import { Notification } from "./notification.entity";
import { Repository } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";

@Controller()
export class NotificationServiceController {
  private readonly logger = new Logger(NotificationServiceController.name);
  private readonly redisPublisher: Redis;

  // Inject the Gateway instance
  constructor(
    @InjectRepository(Notification)
    private notificationsRepository: Repository<Notification>
  ) {
    this.redisPublisher = new Redis({ host: "redis", port: 6379 });
  }

  @MessagePattern(ORDER_TOPIC)
  async handleOrderCreated(
    @Payload() message: OrderCreatedEvent,
    @Ctx() context: KafkaContext
  ) {
    // ... Kafka log details remain the same ...
    this.logger.log(`[CONSUMER] Received event for User ID: ${message.userId}`);

    const notificationData = {
      type: "ORDER_CREATED",
      title: "New Order Confirmed!",
      message: `Your order #${message.orderId.substring(0, 8)} for ${
        message.productName
      } has been processed.`,
      data: message,
    };

    try {
      const historyRecord = this.notificationsRepository.create({
        userId: message.userId,
        type: notificationData.type,
        message: notificationData.message,
        originalPayload: message, // Save the full Kafka payload
      });
      await this.notificationsRepository.save(historyRecord);
      this.logger.log(
        `[DB] Notification history saved for user: ${message.userId}`
      );
    } catch (dbError) {
      // Log the error but continue processing the real-time push!
      const errMsg =
        dbError instanceof Error ? dbError.message : String(dbError);
      this.logger.error(
        `[DB ERROR] Failed to save notification for ${message.userId}: ${errMsg}`
      );
    }

    // 1. Create the payload for the Redis channel
    const pubsubPayload = JSON.stringify({
      userId: message.userId,
      notificationData: notificationData,
    });

    // 2. Publish to Redis. This is fire-and-forget.
    // The Redis server will instantly forward this message to ALL subscribed NotificationGateway instances.
    this.redisPublisher.publish(REDIS_PUBSUB_CHANNEL, pubsubPayload);

    this.logger.log(
      `[CONSUMER] Published notification payload to Redis channel: ${REDIS_PUBSUB_CHANNEL}`
    );

    // If we were also handling Email/Push here, that logic would run *after* publishing to Redis.
  }
}
