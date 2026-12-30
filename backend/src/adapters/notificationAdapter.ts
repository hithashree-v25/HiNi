import { NotificationChannel, NotificationStatus } from '@nihi/shared';
import { Notification } from '../models/Notification.js';
import mongoose from 'mongoose';
import { config } from '../config/env.js';

export interface SendNotificationPayload {
  recipientUserId: string | mongoose.Types.ObjectId;
  title: string;
  message: string;
  type?: string;
  channel?: NotificationChannel;
  link?: string;
  metadata?: Record<string, any>;
}

export interface NotificationDeliveryResult {
  notificationId: string;
  status: NotificationStatus;
  provider: string;
  isSimulated: boolean;
}

export class NotificationAdapter {
  public async send(payload: SendNotificationPayload): Promise<NotificationDeliveryResult> {
    const channel = payload.channel || 'in_app';
    let status: NotificationStatus = 'delivered';
    let isSimulated = false;

    // Check external channels
    if (channel === 'email' && config.emailProvider === 'development') {
      isSimulated = true;
      console.log(`📧 [Simulated Email to User ${payload.recipientUserId}] "${payload.title}": ${payload.message}`);
    } else if (channel === 'sms' && config.smsProvider === 'development') {
      isSimulated = true;
      console.log(`📱 [Simulated SMS to User ${payload.recipientUserId}] "${payload.title}": ${payload.message}`);
    } else if (channel === 'whatsapp' && config.whatsappProvider === 'development') {
      isSimulated = true;
      console.log(`💬 [Simulated WhatsApp to User ${payload.recipientUserId}] "${payload.title}": ${payload.message}`);
    }

    const notification = new Notification({
      recipientUserId: payload.recipientUserId,
      title: payload.title,
      message: payload.message,
      type: payload.type || 'general',
      channel,
      status,
      link: payload.link || '',
      metadata: payload.metadata || {}
    });

    await notification.save();

    return {
      notificationId: notification._id.toString(),
      status,
      provider: isSimulated ? 'development_simulator' : 'in_app_system',
      isSimulated
    };
  }
}

export const notificationAdapter = new NotificationAdapter();
