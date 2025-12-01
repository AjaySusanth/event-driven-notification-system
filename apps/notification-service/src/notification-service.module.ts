import { Module } from '@nestjs/common';
import { NotificationServiceController } from './notification-service.controller';
import { NotificationServiceService } from './notification-service.service';
import { NotificationGateway } from './notification.gateway';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from './notification.entity';
@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'postgres', // Service name from docker-compose.yml
      port: 5432,
      username: 'notification_user',
      password: 'supersecretpassword',
      database: 'notification_db',
      entities: [Notification], // Register the entity
      synchronize: true, // DEV ONLY! Creates tables automatically.
    }),
    TypeOrmModule.forFeature([Notification]), // Make the entity injectable
  ],
  controllers: [NotificationServiceController],
  providers: [NotificationServiceService,NotificationGateway],
})
export class NotificationServiceModule {}
