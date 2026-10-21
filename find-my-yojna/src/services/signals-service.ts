/**
 * Find My Yojna — Signals Notification Service (signals-service.ts)
 * Feature: "Signals" (Notifications and important alerts)
 *
 * Implements ISignalsService contract with distinct HTTP production service
 * and offline/development mock adapter.
 */

import type { SignalNotification } from '../types/scheme-notification';
import type { ApiResponse } from '../types/api-response';
import type { NotificationId, UserId } from '../types/common';
import { apiClient, FmyApiClient } from './api-client';
import { MOCK_SIGNALS } from '../data/mock-signals';

export interface ISignalsService {
  listNotifications(userId: UserId, unreadOnly?: boolean): Promise<ApiResponse<SignalNotification[]>>;
  markAsRead(notificationId: NotificationId): Promise<ApiResponse<SignalNotification>>;
  markAllAsRead(userId: UserId): Promise<ApiResponse<boolean>>;
}

/**
 * Production implementation communicating with FastAPI /signals endpoints
 */
export class HttpSignalsService implements ISignalsService {
  constructor(private readonly client: FmyApiClient = apiClient) {}

  public async listNotifications(
    userId: UserId,
    unreadOnly: boolean = false
  ): Promise<ApiResponse<SignalNotification[]>> {
    return this.client.get<SignalNotification[]>('/signals', {
      user_id: userId,
      unread_only: unreadOnly,
    });
  }

  public async markAsRead(notificationId: NotificationId): Promise<ApiResponse<SignalNotification>> {
    return this.client.patch<SignalNotification>(`/signals/${notificationId}/read`);
  }

  public async markAllAsRead(userId: UserId): Promise<ApiResponse<boolean>> {
    return this.client.post<boolean>('/signals/read-all', { user_id: userId });
  }
}

/**
 * Mock adapter for offline testing and alert prototyping
 */
export class MockSignalsService implements ISignalsService {
  private notifications: SignalNotification[];

  constructor(initialData: SignalNotification[] = MOCK_SIGNALS) {
    this.notifications = initialData.map((s) => ({ ...s }));
  }

  public async listNotifications(
    userId: UserId,
    unreadOnly: boolean = false
  ): Promise<ApiResponse<SignalNotification[]>> {
    await this.delay(80);
    let userNotifs = this.notifications.filter((n) => n.userId === userId);
    if (unreadOnly) {
      userNotifs = userNotifs.filter((n) => !n.isRead);
    }
    return { success: true, data: userNotifs, error: null };
  }

  public async markAsRead(notificationId: NotificationId): Promise<ApiResponse<SignalNotification>> {
    await this.delay(60);
    const notif = this.notifications.find((n) => n.id === notificationId);
    if (!notif) {
      return {
        success: false,
        data: null,
        error: {
          code: 'NOTIFICATION_NOT_FOUND',
          message: `Notification with ID '${notificationId}' not found.`,
          timestamp: new Date().toISOString(),
          status: 404,
        },
      };
    }
    notif.isRead = true;
    notif.readAt = new Date().toISOString();
    notif.deliveryStatus = 'read';
    return { success: true, data: { ...notif }, error: null };
  }

  public async markAllAsRead(userId: UserId): Promise<ApiResponse<boolean>> {
    await this.delay(80);
    const now = new Date().toISOString();
    for (const notif of this.notifications) {
      if (notif.userId === userId && !notif.isRead) {
        notif.isRead = true;
        notif.readAt = now;
        notif.deliveryStatus = 'read';
      }
    }
    return { success: true, data: true, error: null };
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
