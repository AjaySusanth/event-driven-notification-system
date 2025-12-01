// Define the specific topics and event structures.
export const ORDER_TOPIC = 'order_events';

export interface OrderCreatedEvent {
  // We use string IDs for consistency in distributed systems
  userId: string;
  orderId: string;
  timestamp: string;
  productName: string;
}

// Union type for all possible event types in this topic.
export type OrderEvent = OrderCreatedEvent;