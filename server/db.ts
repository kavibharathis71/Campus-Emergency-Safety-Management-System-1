import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';

const DB_PATH = path.resolve(process.cwd(), 'campus_safety.db');

export const db = new DatabaseSync(DB_PATH);

export function initDatabase(): void {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL CHECK (role IN ('ADMIN', 'STUDENT', 'SECURITY_OFFICER')),
      person_type TEXT NOT NULL DEFAULT 'Student' CHECK (person_type IN ('Administrator', 'Student', 'Staff', 'Security Officer')),
      phone TEXT NOT NULL DEFAULT '',
      department TEXT NOT NULL DEFAULT '',
      academic_id TEXT NOT NULL DEFAULT '',
      year_of_study TEXT NOT NULL DEFAULT '',
      designation TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS security_officers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      badge_number TEXT NOT NULL UNIQUE,
      shift TEXT NOT NULL DEFAULT 'Day Shift',
      assigned_zone TEXT NOT NULL DEFAULT 'Central Campus',
      availability_status TEXT NOT NULL DEFAULT 'Available' CHECK (availability_status IN ('Available', 'On Duty', 'Off Shift')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS emergencies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      emergency_code TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      campus_location TEXT NOT NULL,
      building_name TEXT NOT NULL,
      floor_number TEXT NOT NULL,
      reporter_user_id INTEGER NOT NULL,
      reporter_name TEXT NOT NULL,
      reporter_id_code TEXT NOT NULL,
      reporter_contact TEXT NOT NULL,
      severity TEXT NOT NULL CHECK (severity IN ('Low', 'Medium', 'High', 'Critical')),
      status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Acknowledged', 'Assigned', 'In Progress', 'Resolved')),
      attachment_data TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      resolved_at TEXT,
      FOREIGN KEY (reporter_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS emergency_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      emergency_id INTEGER NOT NULL,
      officer_id INTEGER NOT NULL,
      assigned_by_user_id INTEGER NOT NULL,
      accepted_at TEXT,
      started_at TEXT,
      completed_at TEXT,
      assignment_status TEXT NOT NULL DEFAULT 'Assigned' CHECK (assignment_status IN ('Assigned', 'Accepted', 'In Progress', 'Completed')),
      created_at TEXT NOT NULL,
      FOREIGN KEY (emergency_id) REFERENCES emergencies(id) ON DELETE CASCADE,
      FOREIGN KEY (officer_id) REFERENCES security_officers(id) ON DELETE CASCADE,
      FOREIGN KEY (assigned_by_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipient_user_id INTEGER NOT NULL,
      emergency_id INTEGER,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      notification_type TEXT NOT NULL DEFAULT 'ALERT',
      processing_status TEXT NOT NULL DEFAULT 'Queued' CHECK (processing_status IN ('Queued', 'Processing', 'Delivered')),
      is_read INTEGER NOT NULL DEFAULT 0,
      processed_at TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (emergency_id) REFERENCES emergencies(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS response_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      emergency_id INTEGER NOT NULL,
      author_user_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      note_text TEXT NOT NULL,
      status_at_time TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (emergency_id) REFERENCES emergencies(id) ON DELETE CASCADE,
      FOREIGN KEY (author_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      announcement_type TEXT NOT NULL DEFAULT 'Safety Instruction' CHECK (announcement_type IN ('Safety Instruction', 'Emergency Alert', 'Campus Advisory')),
      priority TEXT NOT NULL DEFAULT 'Normal' CHECK (priority IN ('Normal', 'Important', 'Urgent')),
      author_user_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (author_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_user_id INTEGER,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      details TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_emergencies_status ON emergencies(status);
    CREATE INDEX IF NOT EXISTS idx_emergencies_severity ON emergencies(severity);
    CREATE INDEX IF NOT EXISTS idx_emergencies_category ON emergencies(category);
    CREATE INDEX IF NOT EXISTS idx_emergencies_created ON emergencies(created_at);
    CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient_user_id, is_read);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);
  `);
}

export function runInTransaction<T>(fn: () => T): T {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function recordAuditLog(params: {
  actorUserId: number | null;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
}): void {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO audit_logs (actor_user_id, actor_name, actor_role, action, entity_type, entity_id, details, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    params.actorUserId,
    params.actorName,
    params.actorRole,
    params.action,
    params.entityType,
    params.entityId,
    params.details,
    now,
  );
}
