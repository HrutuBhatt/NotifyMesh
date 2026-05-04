export interface NotificationPayload {
    notificationId: string;
    userId: string;
    channel: 'EMAIL' | 'SMS' | 'IN_APP';
    type: 'MARKETING' | 'TRANSACTIONAL';
    message: string;
    priority: 'LOW' | 'MEDIUM' | 'HIGH';
    retryCount?: number;
}
