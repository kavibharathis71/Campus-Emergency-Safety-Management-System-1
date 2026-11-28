import { db, recordAuditLog } from './db';
import { logEvent } from './logger';

interface QueuedNotificationJob {
  notificationId: number;
  recipientUserId: number;
  emergencyId: number | null;
  title: string;
}

const pendingQueue: QueuedNotificationJob[] = [];
let workerActive = false;

function scheduleNext(): void {
  if (workerActive || pendingQueue.length === 0) {
    return;
  }
  workerActive = true;
  const job = pendingQueue.shift();
  if (!job) {
    workerActive = false;
    return;
  }

  try {
    db.prepare(`UPDATE notifications SET processing_status = 'Processing' WHERE id = ?`).run(
      job.notificationId,
    );
    logEvent(
      'INFO',
      'NOTIFICATION_WORKER',
      `Processing notification #${job.notificationId} ("${job.title}") for user #${job.recipientUserId}`,
    );
  } catch (err) {
    logEvent('ERROR', 'NOTIFICATION_WORKER', `Failed marking processing: ${String(err)}`);
  }

  setTimeout(() => {
    try {
      const now = new Date().toISOString();
      db.prepare(
        `UPDATE notifications SET processing_status = 'Delivered', processed_at = ? WHERE id = ?`,
      ).run(now, job.notificationId);

      logEvent(
        'INFO',
        'NOTIFICATION_WORKER',
        `Delivered notification #${job.notificationId} at ${now}`,
      );
    } catch (err) {
      logEvent('ERROR', 'NOTIFICATION_WORKER', `Delivery error: ${String(err)}`);
    } finally {
      workerActive = false;
      scheduleNext();
    }
  }, 180);
}

export function enqueueEmergencyNotification(params: {
  recipientUserId: number;
  emergencyId: number | null;
  title: string;
  message: string;
  notificationType: string;
}): number {
  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO notifications (recipient_user_id, emergency_id, title, message, notification_type, processing_status, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, 'Queued', 0, ?)`,
    )
    .run(
      params.recipientUserId,
      params.emergencyId,
      params.title,
      params.message,
      params.notificationType,
      now,
    );

  const notificationId = Number(result.lastInsertRowid);
  pendingQueue.push({
    notificationId,
    recipientUserId: params.recipientUserId,
    emergencyId: params.emergencyId,
    title: params.title,
  });

  logEvent(
    'INFO',
    'NOTIFICATION_QUEUE',
    `Enqueued notification #${notificationId} for recipient #${params.recipientUserId}`,
  );
  scheduleNext();
  return notificationId;
}

export function notifyAdminsOfEmergency(params: {
  emergencyId: number;
  emergencyCode: string;
  title: string;
  severity: string;
  location: string;
}): void {
  const admins = db
    .prepare(`SELECT id FROM users WHERE role = 'ADMIN' AND is_active = 1`)
    .all() as Array<{ id: number }>;

  for (const admin of admins) {
    enqueueEmergencyNotification({
      recipientUserId: admin.id,
      emergencyId: params.emergencyId,
      title: `${params.severity} Alert: ${params.emergencyCode}`,
      message: `${params.title} reported at ${params.location}.`,
      notificationType: params.severity === 'Critical' ? 'CRITICAL_ALERT' : 'EMERGENCY_CREATED',
    });
  }

  recordAuditLog({
    actorUserId: null,
    actorName: 'Async Dispatch Engine',
    actorRole: 'SYSTEM',
    action: 'NOTIFICATION_DISPATCHED',
    entityType: 'EMERGENCY',
    entityId: params.emergencyCode,
    details: `Queued ${admins.length} administrator alert(s) for ${params.emergencyCode}.`,
  });
}
