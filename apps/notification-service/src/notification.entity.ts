import { Entity, Column, PrimaryGeneratedColumn, Index } from "typeorm";

@Entity("notifications")
@Index(["userId", "createdAt"])
export class Notification {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  // The user ID associated with the notification (indexed)
  @Column()
  userId!: string;

  // Type of the event (e.g., 'ORDER_CREATED')
  @Column()
  type!: string;

  // The content/message shown to the user
  @Column("text")
  message!: string;

  // Flag to track if the user has read it
  @Column({ default: false })
  isRead!: boolean;

  // Stores the original Kafka payload JSON for audit
  @Column("jsonb")
  originalPayload!: object;

  @Column({
    type: "timestamp with time zone",
    default: () => "CURRENT_TIMESTAMP",
  })
  createdAt!: Date;
}
