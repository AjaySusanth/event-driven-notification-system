import { Logger } from "@nestjs/common";
import {
  WebSocketGateway,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import Redis from "ioredis"; // The Redis client

// Define the Redis channel used for cross-instance communication
export const REDIS_PUBSUB_CHANNEL = "notifications:general";

// Define the port for the WS server.
// Note: This is NOT the HTTP port, but the WS listener port (often the same as the HTTP port in NestJS).
@WebSocketGateway({
  cors: {
    origin: "*", // Allow all origins for local testing
  },
})
export class NotificationGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server; // The underlying Socket.IO server instance

  private readonly logger = new Logger(NotificationGateway.name);
  private readonly redisClient: Redis; // For SET/GET socket mappings
  private readonly redisSubscriber: Redis; // For subscribing to the Pub/Sub channel

  // Key structure in Redis: 'socket-map:userId' -> 'socketId'
  private readonly USER_SOCKET_KEY_PREFIX = "socket-map:";

  // Senior Intuition: Use ioredis for high-performance Redis client.
  // We initialize it here, pointing to the Docker Compose service name (redis).
  constructor() {
    this.redisClient = new Redis({
      host: "redis", // This name will resolve inside Docker Compose/Kubernetes
      port: 6379,
    });

    this.redisSubscriber = new Redis({ host: "redis", port: 6379 });

    // 3. Start listening to the Pub/Sub channel
    this.redisSubscriber.subscribe(REDIS_PUBSUB_CHANNEL, (err, count) => {
      if (err) {
        this.logger.error(`Failed to subscribe: ${err.message}`);
      } else {
        this.logger.log(
          `Subscribed to ${count} channel(s). Ready for inter-instance events.`
        );
      }
    });

    // 4. Handle messages received on the channel
    this.redisSubscriber.on("message", this.handlePubSubMessage.bind(this));
  }

  // Method to process messages from other instances
  async handlePubSubMessage(channel: string, message: string) {
    if (channel !== REDIS_PUBSUB_CHANNEL) return;

    try {
      // The message is a JSON stringified payload from the Kafka consumer
      const { userId, notificationData } = JSON.parse(message);

      // Attempt to send the notification using this instance's connection
      await this.sendNotificationToSocket(userId, notificationData);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Error processing Pub/Sub message: ${msg}`);
    }
  }

  // Refactor core logic to be callable by the Pub/Sub handler
  private async sendNotificationToSocket(
    userId: string,
    data: any
  ): Promise<boolean> {
    const socketId = await this.redisClient.get(
      `${this.USER_SOCKET_KEY_PREFIX}${userId}`
    );

    if (socketId) {
      this.logger.log(
        `[WS] Sending notification to socket: ${socketId} for User ${userId}`
      );
      this.server.to(socketId).emit("notification", data);
      return true;
    }

    // Returning false means this instance didn't have the user connection
    return false;
  }
  // --- CONNECTION HANDLING ---

  handleConnection(client: Socket, ...args: any[]) {
    // ... (Connection logging and userId extraction remains the same) ...
    const userId = client.handshake.query.userId as string;

    if (userId) {
      this.redisClient.set(
        `${this.USER_SOCKET_KEY_PREFIX}${userId}`,
        client.id
      );
      this.logger.log(`Mapped User ${userId} to Socket ${client.id}`);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);

    // INTUITION: Clean up the Redis map when the socket disconnects.
    // Finding the userId for the socketId is complex. The simplest approach
    // is to check which userId keys point to this socketId and remove them.
    // For this simple demo, we'll just log the disconnect.
    // We'll refine cleanup when we use the proper Redis structure (Stage 4).
  }

  // --- NOTIFICATION SENDING METHOD ---

  // This public method is called by the Kafka Consumer (AppController)
  async sendNotification(userId: string, data: any) {
    // 1. Look up the socket ID for the target user in Redis
    const socketId = await this.redisClient.get(
      `${this.USER_SOCKET_KEY_PREFIX}${userId}`
    );

    if (socketId) {
      this.logger.log(
        `[WS] Sending notification to socket: ${socketId} for User ${userId}`
      );
      // 2. Use the Socket.IO server instance to send the event to the specific socket
      // The 'notification' event is the contract for the client-side listener.
      this.server.to(socketId).emit("notification", data);
      return true;
    }

    this.logger.warn(
      `[WS] User ${userId} is offline (no socket map found in Redis).`
    );
    return false;
  }
}
