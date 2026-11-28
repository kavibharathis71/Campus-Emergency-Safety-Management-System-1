import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  enqueueEmergencyNotification,
  notifyAdminsOfEmergency,
} from './server/asyncQueue';
import {
  hashPassword,
  loadUserProfileById,
  requireAuth,
  requireRole,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth';
import { db, initDatabase, recordAuditLog, runInTransaction } from './server/db';
import { logEvent } from './server/logger';
import { isInitialSetupRequired, seedDatabaseIfEmpty } from './server/seed';
import {
  buildEmergenciesCsv,
  buildResponseTimeline,
  computeAnalytics,
  filterAndSortEmergencies,
  generateEmergencyCode,
  validateEmergencyInput,
} from './src/shared/safetyLogic';
import {
  EMERGENCY_STATUSES,
  type Announcement,
  type AuditLog,
  type Emergency,
  type EmergencyStatus,
  type NotificationItem,
  type ResponseNote,
  type Role,
  type SecurityOfficer,
} from './src/shared/types';

initDatabase();
seedDatabaseIfEmpty();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '4mb' }));

function parsePositiveId(raw: string | string[] | undefined): number | null {
  if (typeof raw !== 'string') return null;
  const num = Number.parseInt(raw, 10);
  if (!Number.isFinite(num) || num <= 0 || String(num) !== raw.trim()) {
    return null;
  }
  return num;
}

function mapEmergencyRow(row: Record<string, unknown>): Emergency {
  return {
    id: Number(row.id),
    emergencyCode: String(row.emergency_code),
    category: row.category as Emergency['category'],
    title: String(row.title),
    description: String(row.description),
    campusLocation: String(row.campus_location),
    buildingName: String(row.building_name),
    floorNumber: String(row.floor_number),
    reporterUserId: Number(row.reporter_user_id),
    reporterName: String(row.reporter_name),
    reporterIdCode: String(row.reporter_id_code),
    reporterContact: String(row.reporter_contact),
    severity: row.severity as Emergency['severity'],
    status: row.status as Emergency['status'],
    attachmentData: row.attachment_data ? String(row.attachment_data) : null,
    assignedOfficerId: row.assigned_officer_id ? Number(row.assigned_officer_id) : null,
    assignedOfficerName: row.assigned_officer_name ? String(row.assigned_officer_name) : null,
    assignedOfficerBadge: row.assigned_officer_badge ? String(row.assigned_officer_badge) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    resolvedAt: row.resolved_at ? String(row.resolved_at) : null,
  };
}

function fetchAllEmergencies(): Emergency[] {
  const rows = db
    .prepare(
      `SELECT e.*,
              ea.officer_id AS assigned_officer_id,
              u.full_name AS assigned_officer_name,
              so.badge_number AS assigned_officer_badge
       FROM emergencies e
       LEFT JOIN emergency_assignments ea ON ea.id = (
         SELECT id FROM emergency_assignments
         WHERE emergency_id = e.id
         ORDER BY id DESC LIMIT 1
       )
       LEFT JOIN security_officers so ON so.id = ea.officer_id
       LEFT JOIN users u ON u.id = so.user_id
       ORDER BY e.created_at DESC`,
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map(mapEmergencyRow);
}

function fetchEmergencyById(id: number): Emergency | null {
  const row = db
    .prepare(
      `SELECT e.*,
              ea.officer_id AS assigned_officer_id,
              u.full_name AS assigned_officer_name,
              so.badge_number AS assigned_officer_badge
       FROM emergencies e
       LEFT JOIN emergency_assignments ea ON ea.id = (
         SELECT id FROM emergency_assignments
         WHERE emergency_id = e.id
         ORDER BY id DESC LIMIT 1
       )
       LEFT JOIN security_officers so ON so.id = ea.officer_id
       LEFT JOIN users u ON u.id = so.user_id
       WHERE e.id = ?`,
    )
    .get(id) as Record<string, unknown> | undefined;

  return row ? mapEmergencyRow(row) : null;
}

function fetchAllOfficers(): SecurityOfficer[] {
  const rows = db
    .prepare(
      `SELECT so.*, u.full_name, u.email, u.phone, u.department,
        (SELECT COUNT(*) FROM emergency_assignments ea
         JOIN emergencies e ON e.id = ea.emergency_id
         WHERE ea.officer_id = so.id AND e.status != 'Resolved'
           AND ea.id = (SELECT id FROM emergency_assignments WHERE emergency_id = e.id ORDER BY id DESC LIMIT 1)) AS active_cases,
        (SELECT COUNT(*) FROM emergency_assignments ea
         JOIN emergencies e ON e.id = ea.emergency_id
         WHERE ea.officer_id = so.id AND e.status = 'Resolved'
           AND ea.id = (SELECT id FROM emergency_assignments WHERE emergency_id = e.id ORDER BY id DESC LIMIT 1)) AS resolved_cases
       FROM security_officers so
       JOIN users u ON u.id = so.user_id
       WHERE u.is_active = 1
       ORDER BY so.badge_number ASC`,
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    id: Number(row.id),
    userId: Number(row.user_id),
    fullName: String(row.full_name),
    email: String(row.email),
    phone: String(row.phone),
    department: String(row.department),
    badgeNumber: String(row.badge_number),
    shift: String(row.shift),
    assignedZone: String(row.assigned_zone),
    availabilityStatus: row.availability_status as SecurityOfficer['availabilityStatus'],
    activeCases: Number(row.active_cases ?? 0),
    resolvedCases: Number(row.resolved_cases ?? 0),
  }));
}

// ---------- AUTH & SETUP ROUTES ----------

app.get('/api/auth/setup-status', (_req: Request, res: Response) => {
  res.json({ setupRequired: isInitialSetupRequired() });
});

app.post('/api/auth/setup', (req: Request, res: Response) => {
  if (!isInitialSetupRequired()) {
    res.status(403).json({ error: 'Initial administrator setup has already been completed.' });
    return;
  }

  const password = String(req.body?.password ?? '');
  const applyToDemoAccounts = req.body?.applyToDemoAccounts !== false;

  if (password.length < 6) {
    res.status(400).json({ error: 'Administrator password must be at least 6 characters.' });
    return;
  }

  const hashed = hashPassword(password);
  const now = new Date().toISOString();

  runInTransaction(() => {
    if (!isInitialSetupRequired()) {
      throw new Error('ALREADY_CONFIGURED');
    }

    const adminRow = db
      .prepare(`SELECT id FROM users WHERE role = 'ADMIN' LIMIT 1`)
      .get() as { id?: number } | undefined;

    if (!adminRow?.id) {
      throw new Error('NO_ADMIN_SEEDED');
    }

    db.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
      hashed,
      now,
      adminRow.id,
    );

    if (applyToDemoAccounts) {
      db.prepare(
        `UPDATE users SET password_hash = ?, updated_at = ? WHERE password_hash = '' OR password_hash IS NULL`,
      ).run(hashed, now);
    }

    recordAuditLog({
      actorUserId: adminRow.id,
      actorName: 'Dr. Rajeshwari Menon',
      actorRole: 'ADMIN',
      action: 'ADMIN_PASSWORD_CLAIMED',
      entityType: 'USER',
      entityId: String(adminRow.id),
      details: applyToDemoAccounts
        ? 'Initial admin password claimed and applied to local sample accounts.'
        : 'Initial admin password claimed.',
    });
  });

  logEvent('INFO', 'AUTH', 'Initial administrator setup completed securely.');
  res.json({ ok: true, message: 'Administrator password configured. You may now sign in.' });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const row = db
    .prepare(
      `SELECT id, email, password_hash, role, full_name, is_active FROM users WHERE LOWER(email) = ?`,
    )
    .get(email) as
    | {
        id: number;
        email: string;
        password_hash: string;
        role: Role;
        full_name: string;
        is_active: number;
      }
    | undefined;

  if (!row || row.is_active !== 1 || !row.password_hash || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid campus email or password.' });
    return;
  }

  const profile = loadUserProfileById(row.id);
  if (!profile) {
    res.status(401).json({ error: 'Unable to load account profile.' });
    return;
  }

  const token = signSessionToken({ userId: row.id, email: row.email, role: row.role });

  recordAuditLog({
    actorUserId: row.id,
    actorName: row.full_name,
    actorRole: row.role,
    action: 'USER_LOGIN',
    entityType: 'SESSION',
    entityId: row.email,
    details: `${row.role} signed into Campus Safety portal.`,
  });
  logEvent('INFO', 'AUTH', `User ${row.email} (${row.role}) authenticated.`);

  res.json({ token, user: profile });
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const fullName = String(req.body?.fullName ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const requestedRole = String(req.body?.role ?? 'STUDENT').trim().toUpperCase();
  const personTypeInput = String(req.body?.personType ?? 'Student').trim();
  const phone = String(req.body?.phone ?? '').trim();
  const department = String(req.body?.department ?? '').trim();
  const academicId = String(req.body?.academicId ?? '').trim();
  const yearOfStudy = String(req.body?.yearOfStudy ?? '').trim();
  const designation = String(req.body?.designation ?? '').trim();

  if (fullName.length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid campus email address.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }
  if (phone.length < 6) {
    res.status(400).json({ error: 'Phone number is required.' });
    return;
  }
  if (!department) {
    res.status(400).json({ error: 'Department is required.' });
    return;
  }

  // Self-registration only permits STUDENT or SECURITY_OFFICER (never ADMIN elevation)
  const role: Role = requestedRole === 'SECURITY_OFFICER' ? 'SECURITY_OFFICER' : 'STUDENT';
  const personType =
    role === 'SECURITY_OFFICER'
      ? 'Security Officer'
      : personTypeInput === 'Staff'
        ? 'Staff'
        : 'Student';

  const existing = db.prepare(`SELECT id FROM users WHERE LOWER(email) = ?`).get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const now = new Date().toISOString();
  const hashed = hashPassword(password);

  let newUserId = 0;
  runInTransaction(() => {
    const resUser = db
      .prepare(
        `INSERT INTO users (full_name, email, password_hash, role, person_type, phone, department, academic_id, year_of_study, designation, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      )
      .run(
        fullName,
        email,
        hashed,
        role,
        personType,
        phone,
        department,
        academicId || `ID-${Date.now().toString().slice(-5)}`,
        yearOfStudy,
        designation || (personType === 'Staff' ? 'Campus Staff' : 'Student'),
        now,
        now,
      );
    newUserId = Number(resUser.lastInsertRowid);

    if (role === 'SECURITY_OFFICER') {
      const badge = `SEC-${String(100 + newUserId)}`;
      db.prepare(
        `INSERT INTO security_officers (user_id, badge_number, shift, assigned_zone, availability_status, created_at, updated_at)
         VALUES (?, ?, 'Day Shift (06:00 - 14:00)', 'Central Campus', 'Available', ?, ?)`,
      ).run(newUserId, badge, now, now);
    }

    recordAuditLog({
      actorUserId: newUserId,
      actorName: fullName,
      actorRole: role,
      action: 'USER_REGISTERED',
      entityType: 'USER',
      entityId: email,
      details: `Registered new ${personType} account (${email}).`,
    });
  });

  const profile = loadUserProfileById(newUserId);
  if (!profile) {
    res.status(500).json({ error: 'Registration succeeded but profile could not be loaded.' });
    return;
  }
  const token = signSessionToken({ userId: newUserId, email, role });
  res.status(201).json({ token, user: profile });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.user });
});

app.put('/api/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const fullName = String(req.body?.fullName ?? user.fullName).trim();
  const phone = String(req.body?.phone ?? user.phone).trim();
  const department = String(req.body?.department ?? user.department).trim();
  const yearOfStudy = String(req.body?.yearOfStudy ?? user.yearOfStudy).trim();

  if (fullName.length < 2 || phone.length < 6 || !department) {
    res.status(400).json({ error: 'Name, valid phone, and department are required.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE users SET full_name = ?, phone = ?, department = ?, year_of_study = ?, updated_at = ? WHERE id = ?`,
  ).run(fullName, phone, department, yearOfStudy, now, user.id);

  recordAuditLog({
    actorUserId: user.id,
    actorName: fullName,
    actorRole: user.role,
    action: 'PROFILE_UPDATED',
    entityType: 'USER',
    entityId: String(user.id),
    details: 'Updated personal contact & department details.',
  });

  res.json({ user: loadUserProfileById(user.id) });
});

app.put('/api/profile/password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const currentPassword = String(req.body?.currentPassword ?? '');
  const newPassword = String(req.body?.newPassword ?? '');

  if (newPassword.length < 6) {
    res.status(400).json({ error: 'New password must be at least 6 characters.' });
    return;
  }

  const row = db
    .prepare(`SELECT password_hash FROM users WHERE id = ?`)
    .get(user.id) as { password_hash: string } | undefined;

  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }

  db.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
    hashPassword(newPassword),
    new Date().toISOString(),
    user.id,
  );

  recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: 'PASSWORD_CHANGED',
    entityType: 'USER',
    entityId: String(user.id),
    details: 'User changed account password.',
  });

  res.json({ ok: true, message: 'Password updated successfully.' });
});

// ---------- EMERGENCIES ROUTES ----------

app.get('/api/emergencies', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  let list = fetchAllEmergencies();

  const scope = String(req.query.scope ?? '').trim();
  if (user.role === 'STUDENT' || scope === 'mine') {
    list = list.filter((e) => e.reporterUserId === user.id);
  } else if (user.role === 'SECURITY_OFFICER' && scope === 'assigned') {
    const officerRow = db
      .prepare(`SELECT id FROM security_officers WHERE user_id = ?`)
      .get(user.id) as { id: number } | undefined;
    list = officerRow ? list.filter((e) => e.assignedOfficerId === officerRow.id) : [];
  }

  const filtered = filterAndSortEmergencies(list, {
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    severity: typeof req.query.severity === 'string' ? req.query.severity : undefined,
    status: typeof req.query.status === 'string' ? req.query.status : undefined,
    sortOrder: req.query.sort === 'oldest' ? 'oldest' : 'newest',
    fromDate: typeof req.query.fromDate === 'string' ? req.query.fromDate : undefined,
    toDate: typeof req.query.toDate === 'string' ? req.query.toDate : undefined,
  });

  res.json({ emergencies: filtered });
});

app.get(
  '/api/emergencies/export/csv',
  requireAuth,
  requireRole('ADMIN', 'SECURITY_OFFICER'),
  (req: AuthenticatedRequest, res: Response) => {
    const all = fetchAllEmergencies();
    const filtered = filterAndSortEmergencies(all, {
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      severity: typeof req.query.severity === 'string' ? req.query.severity : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      fromDate: typeof req.query.fromDate === 'string' ? req.query.fromDate : undefined,
      toDate: typeof req.query.toDate === 'string' ? req.query.toDate : undefined,
    });

    const csv = buildEmergenciesCsv(filtered);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="campus-emergencies-report.csv"');
    res.send(csv);
  },
);

app.get('/api/emergencies/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid emergency ID format.' });
    return;
  }

  const emergency = fetchEmergencyById(id);
  if (!emergency) {
    res.status(404).json({ error: `Emergency #${id} not found.` });
    return;
  }

  const user = req.user!;
  if (user.role === 'STUDENT' && emergency.reporterUserId !== user.id) {
    res.status(403).json({ error: 'You may only view your own submitted emergency reports.' });
    return;
  }

  const noteRows = db
    .prepare(
      `SELECT id, emergency_id, author_user_id, author_name, author_role, note_text, status_at_time, created_at
       FROM response_notes WHERE emergency_id = ? ORDER BY created_at ASC`,
    )
    .all(id) as Array<Record<string, unknown>>;

  const notes: ResponseNote[] = noteRows.map((n) => ({
    id: Number(n.id),
    emergencyId: Number(n.emergency_id),
    authorUserId: Number(n.author_user_id),
    authorName: String(n.author_name),
    authorRole: n.author_role as Role,
    noteText: String(n.note_text),
    statusAtTime: n.status_at_time as EmergencyStatus,
    createdAt: String(n.created_at),
  }));

  const assignmentRow = db
    .prepare(
      `SELECT created_at, accepted_at, started_at, completed_at
       FROM emergency_assignments WHERE emergency_id = ? ORDER BY id DESC LIMIT 1`,
    )
    .get(id) as Record<string, unknown> | undefined;

  const timeline = buildResponseTimeline(emergency, {
    alertAt: emergency.createdAt,
    assignedAt: assignmentRow?.created_at ? String(assignmentRow.created_at) : null,
    startedAt: assignmentRow?.started_at ? String(assignmentRow.started_at) : null,
  });

  res.json({ emergency, notes, timeline });
});

app.post('/api/emergencies', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const validation = validateEmergencyInput(req.body ?? {});

  if (!validation.valid || !validation.sanitized) {
    res.status(400).json({ error: 'Validation failed.', fieldErrors: validation.errors });
    return;
  }

  const data = validation.sanitized;
  const now = new Date().toISOString();

  const maxRow = db.prepare(`SELECT COALESCE(MAX(id), 0) AS max_id FROM emergencies`).get() as {
    max_id: number;
  };
  const code = generateEmergencyCode(Number(maxRow.max_id) + 1);

  const insertResult = db
    .prepare(
      `INSERT INTO emergencies (emergency_code, category, title, description, campus_location, building_name, floor_number, reporter_user_id, reporter_name, reporter_id_code, reporter_contact, severity, status, attachment_data, created_at, updated_at, resolved_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?, ?, NULL)`,
    )
    .run(
      code,
      data.category,
      data.title,
      data.description,
      data.campusLocation,
      data.buildingName,
      data.floorNumber,
      user.id,
      data.reporterName,
      data.reporterIdCode,
      data.reporterContact,
      data.severity,
      data.attachmentData,
      now,
      now,
    );

  const emergencyId = Number(insertResult.lastInsertRowid);

  recordAuditLog({
    actorUserId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: 'EMERGENCY_CREATED',
    entityType: 'EMERGENCY',
    entityId: code,
    details: `Reported ${data.severity} ${data.category} at ${data.buildingName} (${data.campusLocation}).`,
  });
  logEvent('INFO', 'EMERGENCY', `Emergency ${code} created by ${user.email} (${data.severity}).`);

  // Trigger asynchronous notification processing (non-blocking)
  notifyAdminsOfEmergency({
    emergencyId,
    emergencyCode: code,
    title: data.title,
    severity: data.severity,
    location: `${data.buildingName}, ${data.campusLocation}`,
  });

  const created = fetchEmergencyById(emergencyId);
  res.status(201).json({ emergency: created });
});

app.post(
  '/api/emergencies/:id/assign',
  requireAuth,
  requireRole('ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const emergencyId = parsePositiveId(req.params.id);
    const officerId = parsePositiveId(String(req.body?.officerId ?? ''));
    if (!emergencyId || !officerId) {
      res.status(400).json({ error: 'Valid emergency ID and officer ID are required.' });
      return;
    }

    const emergency = fetchEmergencyById(emergencyId);
    if (!emergency) {
      res.status(404).json({ error: 'Emergency record not found.' });
      return;
    }

    const officer = db
      .prepare(
        `SELECT so.id, so.user_id, so.badge_number, u.full_name
         FROM security_officers so JOIN users u ON u.id = so.user_id
         WHERE so.id = ? AND u.is_active = 1`,
      )
      .get(officerId) as
      | { id: number; user_id: number; badge_number: string; full_name: string }
      | undefined;

    if (!officer) {
      res.status(404).json({ error: 'Security officer not found.' });
      return;
    }

    const now = new Date().toISOString();
    const user = req.user!;

    runInTransaction(() => {
      db.prepare(
        `INSERT INTO emergency_assignments (emergency_id, officer_id, assigned_by_user_id, assignment_status, created_at)
         VALUES (?, ?, ?, 'Assigned', ?)`,
      ).run(emergencyId, officer.id, user.id, now);

      db.prepare(`UPDATE emergencies SET status = 'Assigned', updated_at = ? WHERE id = ?`).run(
        now,
        emergencyId,
      );

      db.prepare(
        `UPDATE security_officers SET availability_status = 'On Duty', updated_at = ? WHERE id = ?`,
      ).run(now, officer.id);

      db.prepare(
        `INSERT INTO response_notes (emergency_id, author_user_id, author_name, author_role, note_text, status_at_time, created_at)
         VALUES (?, ?, ?, ?, ?, 'Assigned', ?)`,
      ).run(
        emergencyId,
        user.id,
        user.fullName,
        user.role,
        `Assigned Security Officer ${officer.full_name} (${officer.badge_number}) to incident.`,
        now,
      );

      recordAuditLog({
        actorUserId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        action: 'OFFICER_ASSIGNED',
        entityType: 'EMERGENCY',
        entityId: emergency.emergencyCode,
        details: `Assigned ${officer.full_name} (${officer.badge_number}) to ${emergency.emergencyCode}.`,
      });
    });

    enqueueEmergencyNotification({
      recipientUserId: officer.user_id,
      emergencyId,
      title: `New Assignment: ${emergency.emergencyCode}`,
      message: `Assigned to "${emergency.title}" at ${emergency.buildingName}, ${emergency.campusLocation}.`,
      notificationType: 'ASSIGNMENT',
    });

    enqueueEmergencyNotification({
      recipientUserId: emergency.reporterUserId,
      emergencyId,
      title: `Officer Assigned: ${emergency.emergencyCode}`,
      message: `Security Officer ${officer.full_name} has been dispatched to your report.`,
      notificationType: 'STATUS_UPDATE',
    });

    logEvent(
      'INFO',
      'DISPATCH',
      `Assigned ${officer.badge_number} to ${emergency.emergencyCode} by ${user.email}.`,
    );

    res.json({ emergency: fetchEmergencyById(emergencyId) });
  },
);

app.put(
  '/api/emergencies/:id/status',
  requireAuth,
  requireRole('ADMIN', 'SECURITY_OFFICER'),
  (req: AuthenticatedRequest, res: Response) => {
    const emergencyId = parsePositiveId(req.params.id);
    if (!emergencyId) {
      res.status(400).json({ error: 'Invalid emergency ID.' });
      return;
    }

    const emergency = fetchEmergencyById(emergencyId);
    if (!emergency) {
      res.status(404).json({ error: 'Emergency record not found.' });
      return;
    }

    const status = String(req.body?.status ?? '').trim() as EmergencyStatus;
    const noteText = String(req.body?.noteText ?? '').trim();

    if (!EMERGENCY_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid emergency status.' });
      return;
    }

    const user = req.user!;
    if (user.role === 'SECURITY_OFFICER') {
      const officerRow = db
        .prepare(`SELECT id FROM security_officers WHERE user_id = ?`)
        .get(user.id) as { id: number } | undefined;
      if (!officerRow || emergency.assignedOfficerId !== officerRow.id) {
        res.status(403).json({ error: 'You may only update emergencies assigned to you.' });
        return;
      }
    }

    const now = new Date().toISOString();
    const resolvedAt = status === 'Resolved' ? now : null;

    runInTransaction(() => {
      db.prepare(
        `UPDATE emergencies SET status = ?, updated_at = ?, resolved_at = COALESCE(?, resolved_at) WHERE id = ?`,
      ).run(status, now, resolvedAt, emergencyId);

      if (status === 'Acknowledged') {
        db.prepare(
          `UPDATE emergency_assignments SET accepted_at = COALESCE(accepted_at, ?), assignment_status = 'Accepted'
           WHERE emergency_id = ?`,
        ).run(now, emergencyId);
      } else if (status === 'In Progress') {
        db.prepare(
          `UPDATE emergency_assignments SET accepted_at = COALESCE(accepted_at, ?), started_at = COALESCE(started_at, ?), assignment_status = 'In Progress'
           WHERE emergency_id = ?`,
        ).run(now, now, emergencyId);
      } else if (status === 'Resolved') {
        db.prepare(
          `UPDATE emergency_assignments SET accepted_at = COALESCE(accepted_at, ?), started_at = COALESCE(started_at, ?), completed_at = ?, assignment_status = 'Completed'
           WHERE emergency_id = ?`,
        ).run(now, now, now, emergencyId);
      }

      if (noteText) {
        db.prepare(
          `INSERT INTO response_notes (emergency_id, author_user_id, author_name, author_role, note_text, status_at_time, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        ).run(emergencyId, user.id, user.fullName, user.role, noteText, status, now);
      }

      recordAuditLog({
        actorUserId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        action: 'STATUS_UPDATED',
        entityType: 'EMERGENCY',
        entityId: emergency.emergencyCode,
        details: `Changed status from ${emergency.status} to ${status}${noteText ? ` — Note: ${noteText}` : ''}.`,
      });
    });

    enqueueEmergencyNotification({
      recipientUserId: emergency.reporterUserId,
      emergencyId,
      title: `Status Update: ${emergency.emergencyCode}`,
      message: `Your emergency report "${emergency.title}" is now ${status}.`,
      notificationType: 'STATUS_UPDATE',
    });

    logEvent('INFO', 'EMERGENCY', `${emergency.emergencyCode} updated to ${status} by ${user.email}.`);

    res.json({ emergency: fetchEmergencyById(emergencyId) });
  },
);

app.post(
  '/api/emergencies/:id/notes',
  requireAuth,
  requireRole('ADMIN', 'SECURITY_OFFICER'),
  (req: AuthenticatedRequest, res: Response) => {
    const emergencyId = parsePositiveId(req.params.id);
    const noteText = String(req.body?.noteText ?? '').trim();

    if (!emergencyId) {
      res.status(400).json({ error: 'Invalid emergency ID.' });
      return;
    }
    if (noteText.length < 3) {
      res.status(400).json({ error: 'Response note must be at least 3 characters.' });
      return;
    }

    const emergency = fetchEmergencyById(emergencyId);
    if (!emergency) {
      res.status(404).json({ error: 'Emergency not found.' });
      return;
    }

    const user = req.user!;
    const now = new Date().toISOString();

    const insertRes = db
      .prepare(
        `INSERT INTO response_notes (emergency_id, author_user_id, author_name, author_role, note_text, status_at_time, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(emergencyId, user.id, user.fullName, user.role, noteText, emergency.status, now);

    recordAuditLog({
      actorUserId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'RESPONSE_NOTE_ADDED',
      entityType: 'EMERGENCY',
      entityId: emergency.emergencyCode,
      details: noteText,
    });

    res.status(201).json({
      note: {
        id: Number(insertRes.lastInsertRowid),
        emergencyId,
        authorUserId: user.id,
        authorName: user.fullName,
        authorRole: user.role,
        noteText,
        statusAtTime: emergency.status,
        createdAt: now,
      },
    });
  },
);

app.delete(
  '/api/emergencies/:id',
  requireAuth,
  requireRole('ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const emergencyId = parsePositiveId(req.params.id);
    if (!emergencyId) {
      res.status(400).json({ error: 'Invalid emergency ID.' });
      return;
    }

    const emergency = fetchEmergencyById(emergencyId);
    if (!emergency) {
      res.status(404).json({ error: 'Emergency record not found.' });
      return;
    }

    db.prepare(`DELETE FROM emergencies WHERE id = ?`).run(emergencyId);

    const user = req.user!;
    recordAuditLog({
      actorUserId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'EMERGENCY_DELETED',
      entityType: 'EMERGENCY',
      entityId: emergency.emergencyCode,
      details: `Deleted emergency record "${emergency.title}".`,
    });
    logEvent('WARN', 'EMERGENCY', `Emergency ${emergency.emergencyCode} deleted by ${user.email}.`);

    res.json({ ok: true });
  },
);

// ---------- SECURITY TEAM ROUTES ----------

app.get('/api/officers', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ officers: fetchAllOfficers() });
});

app.post(
  '/api/officers',
  requireAuth,
  requireRole('ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const phone = String(req.body?.phone ?? '').trim();
    const badgeNumber = String(req.body?.badgeNumber ?? '').trim().toUpperCase();
    const shift = String(req.body?.shift ?? '').trim();
    const assignedZone = String(req.body?.assignedZone ?? '').trim();
    const availabilityStatus = String(req.body?.availabilityStatus ?? 'Available').trim();
    const password = String(req.body?.password ?? '');

    if (fullName.length < 2 || !email || phone.length < 6 || !badgeNumber || !shift || !assignedZone) {
      res.status(400).json({ error: 'All officer profile fields are required.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Initial officer password must be at least 6 characters.' });
      return;
    }

    const dupEmail = db.prepare(`SELECT id FROM users WHERE LOWER(email) = ?`).get(email);
    if (dupEmail) {
      res.status(409).json({ error: 'Email address already registered.' });
      return;
    }
    const dupBadge = db
      .prepare(`SELECT id FROM security_officers WHERE badge_number = ?`)
      .get(badgeNumber);
    if (dupBadge) {
      res.status(409).json({ error: 'Badge number already exists.' });
      return;
    }

    const validAvailability = ['Available', 'On Duty', 'Off Shift'].includes(availabilityStatus)
      ? availabilityStatus
      : 'Available';
    const now = new Date().toISOString();
    const admin = req.user!;

    runInTransaction(() => {
      const uRes = db
        .prepare(
          `INSERT INTO users (full_name, email, password_hash, role, person_type, phone, department, academic_id, year_of_study, designation, is_active, created_at, updated_at)
           VALUES (?, ?, ?, 'SECURITY_OFFICER', 'Security Officer', ?, 'Campus Security Directorate', ?, '', 'Campus Security Officer', 1, ?, ?)`,
        )
        .run(fullName, email, hashPassword(password), phone, badgeNumber, now, now);

      const newUserId = Number(uRes.lastInsertRowid);
      db.prepare(
        `INSERT INTO security_officers (user_id, badge_number, shift, assigned_zone, availability_status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(newUserId, badgeNumber, shift, assignedZone, validAvailability, now, now);

      recordAuditLog({
        actorUserId: admin.id,
        actorName: admin.fullName,
        actorRole: admin.role,
        action: 'OFFICER_CREATED',
        entityType: 'SECURITY_OFFICER',
        entityId: badgeNumber,
        details: `Added Security Officer ${fullName} (${badgeNumber}, ${assignedZone}).`,
      });
    });

    res.status(201).json({ officers: fetchAllOfficers() });
  },
);

app.put(
  '/api/officers/:id',
  requireAuth,
  requireRole('ADMIN', 'SECURITY_OFFICER'),
  (req: AuthenticatedRequest, res: Response) => {
    const officerId = parsePositiveId(req.params.id);
    if (!officerId) {
      res.status(400).json({ error: 'Invalid officer ID.' });
      return;
    }

    const row = db
      .prepare(`SELECT id, user_id FROM security_officers WHERE id = ?`)
      .get(officerId) as { id: number; user_id: number } | undefined;
    if (!row) {
      res.status(404).json({ error: 'Security officer not found.' });
      return;
    }

    const user = req.user!;
    if (user.role === 'SECURITY_OFFICER' && row.user_id !== user.id) {
      res.status(403).json({ error: 'You may only update your own availability status.' });
      return;
    }

    const availability = String(req.body?.availabilityStatus ?? '').trim();
    const shift = req.body?.shift ? String(req.body.shift).trim() : null;
    const zone = req.body?.assignedZone ? String(req.body.assignedZone).trim() : null;

    if (!['Available', 'On Duty', 'Off Shift'].includes(availability)) {
      res.status(400).json({ error: 'Invalid availability status.' });
      return;
    }

    db.prepare(
      `UPDATE security_officers
       SET availability_status = ?,
           shift = COALESCE(?, shift),
           assigned_zone = COALESCE(?, assigned_zone),
           updated_at = ?
       WHERE id = ?`,
    ).run(availability, shift, zone, new Date().toISOString(), officerId);

    res.json({ officers: fetchAllOfficers() });
  },
);

// ---------- NOTIFICATIONS ROUTES ----------

app.get('/api/notifications', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const rows = db
    .prepare(
      `SELECT n.*, e.emergency_code
       FROM notifications n
       LEFT JOIN emergencies e ON e.id = n.emergency_id
       WHERE n.recipient_user_id = ?
       ORDER BY n.created_at DESC
       LIMIT 100`,
    )
    .all(user.id) as Array<Record<string, unknown>>;

  const notifications: NotificationItem[] = rows.map((r) => ({
    id: Number(r.id),
    recipientUserId: Number(r.recipient_user_id),
    emergencyId: r.emergency_id ? Number(r.emergency_id) : null,
    emergencyCode: r.emergency_code ? String(r.emergency_code) : null,
    title: String(r.title),
    message: String(r.message),
    notificationType: String(r.notification_type),
    processingStatus: r.processing_status as NotificationItem['processingStatus'],
    isRead: Number(r.is_read) === 1,
    processedAt: r.processed_at ? String(r.processed_at) : null,
    createdAt: String(r.created_at),
  }));

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  res.json({ notifications, unreadCount });
});

app.put('/api/notifications/:id/read', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid notification ID.' });
    return;
  }

  const user = req.user!;
  db.prepare(`UPDATE notifications SET is_read = 1 WHERE id = ? AND recipient_user_id = ?`).run(
    id,
    user.id,
  );
  res.json({ ok: true });
});

app.put('/api/notifications/read-all', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  db.prepare(`UPDATE notifications SET is_read = 1 WHERE recipient_user_id = ?`).run(user.id);
  res.json({ ok: true });
});

// ---------- ANNOUNCEMENTS ROUTES ----------

app.get('/api/announcements', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare(`SELECT * FROM announcements ORDER BY created_at DESC`)
    .all() as Array<Record<string, unknown>>;

  const announcements: Announcement[] = rows.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    content: String(r.content),
    announcementType: r.announcement_type as Announcement['announcementType'],
    priority: r.priority as Announcement['priority'],
    authorUserId: Number(r.author_user_id),
    authorName: String(r.author_name),
    isPublished: Number(r.is_published) === 1,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));

  res.json({ announcements });
});

app.post(
  '/api/announcements',
  requireAuth,
  requireRole('ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const title = String(req.body?.title ?? '').trim();
    const content = String(req.body?.content ?? '').trim();
    const announcementType = String(req.body?.announcementType ?? 'Safety Instruction').trim();
    const priority = String(req.body?.priority ?? 'Normal').trim();

    if (title.length < 4 || content.length < 10) {
      res.status(400).json({ error: 'Title (4+ chars) and content (10+ chars) are required.' });
      return;
    }

    const validType = ['Safety Instruction', 'Emergency Alert', 'Campus Advisory'].includes(
      announcementType,
    )
      ? announcementType
      : 'Safety Instruction';
    const validPriority = ['Normal', 'Important', 'Urgent'].includes(priority) ? priority : 'Normal';

    const user = req.user!;
    const now = new Date().toISOString();

    const insertRes = db
      .prepare(
        `INSERT INTO announcements (title, content, announcement_type, priority, author_user_id, author_name, is_published, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      )
      .run(title, content, validType, validPriority, user.id, user.fullName, now, now);

    recordAuditLog({
      actorUserId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'ANNOUNCEMENT_CREATED',
      entityType: 'ANNOUNCEMENT',
      entityId: String(insertRes.lastInsertRowid),
      details: `Published ${validPriority} ${validType}: "${title}".`,
    });

    res.status(201).json({
      announcement: {
        id: Number(insertRes.lastInsertRowid),
        title,
        content,
        announcementType: validType,
        priority: validPriority,
        authorUserId: user.id,
        authorName: user.fullName,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
    });
  },
);

app.put(
  '/api/announcements/:id',
  requireAuth,
  requireRole('ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid announcement ID.' });
      return;
    }

    const title = String(req.body?.title ?? '').trim();
    const content = String(req.body?.content ?? '').trim();
    const announcementType = String(req.body?.announcementType ?? 'Safety Instruction').trim();
    const priority = String(req.body?.priority ?? 'Normal').trim();

    if (title.length < 4 || content.length < 10) {
      res.status(400).json({ error: 'Title and content are required.' });
      return;
    }

    const now = new Date().toISOString();
    const result = db
      .prepare(
        `UPDATE announcements SET title = ?, content = ?, announcement_type = ?, priority = ?, updated_at = ? WHERE id = ?`,
      )
      .run(title, content, announcementType, priority, now, id);

    if (result.changes === 0) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }

    const user = req.user!;
    recordAuditLog({
      actorUserId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'ANNOUNCEMENT_UPDATED',
      entityType: 'ANNOUNCEMENT',
      entityId: String(id),
      details: `Updated announcement "${title}".`,
    });

    res.json({ ok: true });
  },
);

app.delete(
  '/api/announcements/:id',
  requireAuth,
  requireRole('ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid announcement ID.' });
      return;
    }

    const result = db.prepare(`DELETE FROM announcements WHERE id = ?`).run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }

    const user = req.user!;
    recordAuditLog({
      actorUserId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'ANNOUNCEMENT_DELETED',
      entityType: 'ANNOUNCEMENT',
      entityId: String(id),
      details: `Removed announcement #${id}.`,
    });

    res.json({ ok: true });
  },
);

// ---------- ANALYTICS, USERS & AUDIT LOGS ROUTES ----------

app.get('/api/analytics', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  let emergencies = fetchAllEmergencies();

  if (user.role === 'STUDENT') {
    emergencies = emergencies.filter((e) => e.reporterUserId === user.id);
  }

  emergencies = filterAndSortEmergencies(emergencies, {
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    fromDate: typeof req.query.fromDate === 'string' ? req.query.fromDate : undefined,
    toDate: typeof req.query.toDate === 'string' ? req.query.toDate : undefined,
  });

  const officers = fetchAllOfficers();
  res.json({ analytics: computeAnalytics(emergencies, officers) });
});

app.get(
  '/api/users',
  requireAuth,
  requireRole('ADMIN'),
  (_req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT id, full_name, email, role, person_type, phone, department, academic_id, year_of_study, designation, created_at
         FROM users WHERE is_active = 1 ORDER BY role ASC, full_name ASC`,
      )
      .all() as Array<Record<string, unknown>>;

    res.json({
      users: rows.map((row) => ({
        id: Number(row.id),
        fullName: String(row.full_name),
        email: String(row.email),
        role: row.role,
        personType: row.person_type,
        phone: String(row.phone),
        department: String(row.department),
        academicId: String(row.academic_id),
        yearOfStudy: String(row.year_of_study),
        designation: String(row.designation),
        createdAt: String(row.created_at),
      })),
    });
  },
);

app.get(
  '/api/audit-logs',
  requireAuth,
  requireRole('ADMIN'),
  (_req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC, id DESC LIMIT 150`)
      .all() as Array<Record<string, unknown>>;

    const logs: AuditLog[] = rows.map((r) => ({
      id: Number(r.id),
      actorUserId: r.actor_user_id ? Number(r.actor_user_id) : null,
      actorName: String(r.actor_name),
      actorRole: String(r.actor_role),
      action: String(r.action),
      entityType: String(r.entity_type),
      entityId: String(r.entity_id),
      details: String(r.details),
      createdAt: String(r.created_at),
    }));

    res.json({ logs });
  },
);

// Global error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  logEvent('ERROR', 'SERVER', err instanceof Error ? err.message : String(err));
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    logEvent('INFO', 'SERVER', `Campus Safety server listening on http://localhost:${PORT}`);
  });
}

startServer();
