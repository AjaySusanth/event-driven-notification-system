import { Controller, Inject, Post, OnModuleInit } from "@nestjs/common";
import { ClientKafka } from "@nestjs/microservices";
import { ORDER_TOPIC, OrderCreatedEvent } from "@app/shared/kafka-utils/events";
import { v4 as uuidv4 } from "uuid";

@Controller("orders")
export class ProducerServiceController implements OnModuleInit {
  constructor(@Inject("KAFKA_SERVICE") private readonly client: ClientKafka) {}

  @Post("create")
  async createOrder() {
    const payload: OrderCreatedEvent = {
      userId: uuidv4(),
      orderId: uuidv4(),
      timestamp: new Date().toISOString(),
      productName: "Premium Widget Package",
    };
    // 2. Publish the event to the Kafka topic.
    // .emit() is fire-and-forget: we send the message and don't wait for a response.
    // This is standard for event publishing.
    this.client.emit<OrderCreatedEvent>(ORDER_TOPIC, payload);

    console.log(
      `[PRODUCER] Sent OrderCreatedEvent for user: ${payload.userId}`
    );

    return { message: "Order event published successfully", data: payload };
  }

  // Ensure the client connects when the module is initialized
  async onModuleInit() {
    this.client.connect();
  }
}
