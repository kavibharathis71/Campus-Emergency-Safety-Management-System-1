import { db } from './db';
import { hashPassword } from './auth';
import { logEvent } from './logger';

export function isInitialSetupRequired(): boolean {
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length >= 6) {
    return false;
  }
  const admin = db
    .prepare(`SELECT password_hash FROM users WHERE role = 'ADMIN' LIMIT 1`)
    .get() as { password_hash?: string } | undefined;
  return !admin || !admin.password_hash;
}

export function seedDatabaseIfEmpty(): void {
  const existingUsers = db.prepare(`SELECT COUNT(*) as count FROM users`).get() as {
    count: number;
  };

  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length >= 6) {
    const adminRow = db
      .prepare(`SELECT id FROM users WHERE role = 'ADMIN' LIMIT 1`)
      .get() as { id?: number } | undefined;
    if (adminRow?.id) {
      db.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
        hashPassword(process.env.ADMIN_PASSWORD.trim()),
        new Date().toISOString(),
        adminRow.id,
      );
    }
  }

  if (existingUsers.count > 0) {
    return;
  }

  const now = new Date();
  const isoOffset = (daysAgo: number, hoursAgo = 0): string =>
    new Date(now.getTime() - (daysAgo * 24 + hoursAgo) * 3600 * 1000).toISOString();

  const initialAdminHash =
    process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length >= 6
      ? hashPassword(process.env.ADMIN_PASSWORD.trim())
      : '';

  const insertUser = db.prepare(
    `INSERT INTO users (full_name, email, password_hash, role, person_type, phone, department, academic_id, year_of_study, designation, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
  );

  // 1. Admin Account (password configured via ADMIN_PASSWORD env or First-Run Setup UI)
  const adminRes = insertUser.run(
    'Dr. Rajeshwari Menon',
    'admin@campus.edu',
    initialAdminHash,
    'ADMIN',
    'Administrator',
    '9842000100',
    'Campus Safety & Administration',
    'ADM-001',
    '',
    'Chief Safety Officer',
    isoOffset(60),
    isoOffset(60),
  );
  const adminId = Number(adminRes.lastInsertRowid);

  // 2. 10 Students
  const students = [
    ['Aarav Sharma', 'aarav.sharma@campus.edu', '9842100001', 'Information Technology', 'BTIT2401', '2nd Year'],
    ['Diya Nair', 'diya.nair@campus.edu', '9842100002', 'Computer Science', 'BTCS2402', '2nd Year'],
    ['Rohan Verma', 'rohan.verma@campus.edu', '9842100003', 'Mechanical Engineering', 'BTME2305', '3rd Year'],
    ['Ananya Iyer', 'ananya.iyer@campus.edu', '9842100004', 'Electronics & Comm', 'BTEC2408', '2nd Year'],
    ['Karthik Subramanian', 'karthik.s@campus.edu', '9842100005', 'Information Technology', 'BTIT2411', '2nd Year'],
    ['Sneha Kulkarni', 'sneha.k@campus.edu', '9842100006', 'Civil Engineering', 'BTCE2204', '4th Year'],
    ['Vikash Patel', 'vikash.patel@campus.edu', '9842100007', 'Electrical Engineering', 'BTEE2312', '3rd Year'],
    ['Meenakshi Sundaram', 'meenakshi.s@campus.edu', '9842100008', 'Biotechnology', 'BTBT2415', '2nd Year'],
    ['Aditya Deshmukh', 'aditya.d@campus.edu', '9842100009', 'Computer Science', 'BTCS2319', '3rd Year'],
    ['Pooja Reddy', 'pooja.reddy@campus.edu', '9842100010', 'Information Technology', 'BTIT2503', '1st Year'],
  ];

  const studentIds: number[] = [];
  for (const s of students) {
    const res = insertUser.run(
      s[0],
      s[1],
      initialAdminHash,
      'STUDENT',
      'Student',
      s[2],
      s[3],
      s[4],
      s[5],
      'Undergraduate Student',
      isoOffset(45),
      isoOffset(45),
    );
    studentIds.push(Number(res.lastInsertRowid));
  }

  // 3. 5 Staff Members
  const staffMembers = [
    ['Prof. Arvind Krishnan', 'arvind.krishnan@campus.edu', '9842200001', 'Chemistry Lab Operations', 'STF-101', 'Senior Lab Instructor'],
    ['Lakshmi Narayanan', 'lakshmi.n@campus.edu', '9842200002', 'Central Library', 'STF-102', 'Head Librarian'],
    ['Suresh Babu', 'suresh.babu@campus.edu', '9842200003', 'Estate & Maintenance', 'STF-103', 'Electrical Supervisor'],
    ['Dr. Priya Venkatesh', 'priya.v@campus.edu', '9842200004', 'Student Health Center', 'STF-104', 'Campus Medical Officer'],
    ['Harishankar Rao', 'harishankar.r@campus.edu', '9842200005', 'Hostel Administration', 'STF-105', 'Senior Hostel Warden'],
  ];

  const staffIds: number[] = [];
  for (const st of staffMembers) {
    const res = insertUser.run(
      st[0],
      st[1],
      initialAdminHash,
      'STUDENT',
      'Staff',
      st[2],
      st[3],
      st[4],
      '',
      st[5],
      isoOffset(50),
      isoOffset(50),
    );
    staffIds.push(Number(res.lastInsertRowid));
  }

  // 4. 5 Security Officers
  const officers = [
    ['Vikram Rathore', 'officer.vikram@campus.edu', '9842300001', 'SEC-101', 'Day Shift (06:00 - 14:00)', 'North Academic Wing', 'On Duty'],
    ['Meera Krishnan', 'officer.meera@campus.edu', '9842300002', 'SEC-102', 'Day Shift (06:00 - 14:00)', 'Central Quad & Library', 'On Duty'],
    ['Senthil Kumar', 'officer.senthil@campus.edu', '9842300003', 'SEC-103', 'Evening Shift (14:00 - 22:00)', 'Hostel & Residential Zone', 'Available'],
    ['Rameshwar Singh', 'officer.rameshwar@campus.edu', '9842300004', 'SEC-104', 'Night Shift (22:00 - 06:00)', 'Main Gate & Perimeter', 'Available'],
    ['Kavitha Rajendran', 'officer.kavitha@campus.edu', '9842300005', 'SEC-105', 'Evening Shift (14:00 - 22:00)', 'Engineering Labs & Workshops', 'On Duty'],
  ];

  const insertOfficer = db.prepare(
    `INSERT INTO security_officers (user_id, badge_number, shift, assigned_zone, availability_status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );

  const officerUserIds: number[] = [];
  const officerIds: number[] = [];
  for (const off of officers) {
    const uRes = insertUser.run(
      off[0],
      off[1],
      initialAdminHash,
      'SECURITY_OFFICER',
      'Security Officer',
      off[2],
      'Campus Security Directorate',
      off[3],
      '',
      'Campus Security Officer',
      isoOffset(55),
      isoOffset(55),
    );
    const uId = Number(uRes.lastInsertRowid);
    officerUserIds.push(uId);
    const oRes = insertOfficer.run(uId, off[3], off[4], off[5], off[6], isoOffset(55), isoOffset(55));
    officerIds.push(Number(oRes.lastInsertRowid));
  }

  // 5. 15 Emergency Reports across categories, severities, statuses, and months
  const emergenciesData = [
    {
      code: 'EMG-2026-0001',
      category: 'Fire Accident',
      title: 'Chemical fume hood smoke in Organic Lab',
      description: 'Solvent heating mantle shorted inside fume hood 3 causing dense smoke and alarm activation.',
      location: 'North Academic Wing',
      building: 'Science Block B',
      floor: '2nd Floor',
      reporterIdx: 0,
      isStaff: true,
      severity: 'Critical',
      status: 'In Progress',
      daysAgo: 0,
      hoursAgo: 2,
      officerIdx: 0,
    },
    {
      code: 'EMG-2026-0002',
      category: 'Medical Emergency',
      title: 'Student fainted during morning assembly',
      description: 'Second-year IT student experienced sudden dizziness and collapsed near eastern steps.',
      location: 'Central Quad',
      building: 'Convocation Hall',
      floor: 'Ground Floor',
      reporterIdx: 0,
      isStaff: false,
      severity: 'High',
      status: 'Assigned',
      daysAgo: 0,
      hoursAgo: 4,
      officerIdx: 1,
    },
    {
      code: 'EMG-2026-0003',
      category: 'Electrical Problem',
      title: 'Sparking main breaker panel near stairwell',
      description: 'Audible arcing and burnt insulation smell from distribution box outside Lab 204.',
      location: 'South Engineering Zone',
      building: 'IT & Computing Center',
      floor: '2nd Floor',
      reporterIdx: 1,
      isStaff: false,
      severity: 'High',
      status: 'Pending',
      daysAgo: 0,
      hoursAgo: 1,
      officerIdx: null,
    },
    {
      code: 'EMG-2026-0004',
      category: 'Security Threat',
      title: 'Unauthorized vehicle parked in restricted lab bay',
      description: 'Unregistered van bypassed Gate 2 barrier without campus pass during restricted hours.',
      location: 'Main Perimeter',
      building: 'Security Gate 2',
      floor: 'Ground Level',
      reporterIdx: 3,
      isStaff: false,
      severity: 'Critical',
      status: 'Acknowledged',
      daysAgo: 1,
      hoursAgo: 3,
      officerIdx: null,
    },
    {
      code: 'EMG-2026-0005',
      category: 'Laboratory Accident',
      title: 'Minor acid spill in Analytical Chemistry Bench 5',
      description: '500ml dilute hydrochloric acid flask tipped during titration practical; area cordoned.',
      location: 'North Academic Wing',
      building: 'Science Block A',
      floor: '1st Floor',
      reporterIdx: 4,
      isStaff: false,
      severity: 'High',
      status: 'Resolved',
      daysAgo: 3,
      hoursAgo: 0,
      officerIdx: 4,
    },
    {
      code: 'EMG-2026-0006',
      category: 'Theft',
      title: 'Missing laptop and project hardware from Robotics Lab',
      description: 'Workstation laptop and microcontroller kit missing after evening lab lockup.',
      location: 'Engineering Precinct',
      building: 'Innovation & Robotics Hub',
      floor: '3rd Floor',
      reporterIdx: 2,
      isStaff: false,
      severity: 'Medium',
      status: 'In Progress',
      daysAgo: 5,
      hoursAgo: 0,
      officerIdx: 4,
    },
    {
      code: 'EMG-2026-0007',
      category: 'Infrastructure Damage',
      title: 'Water pipe burst flooding basement server corridor',
      description: 'Chilled water line joint ruptured near east staircase threatening power conduits.',
      location: 'Central Campus',
      building: 'Admin & Server Annex',
      floor: 'Basement',
      reporterIdx: 2,
      isStaff: true,
      severity: 'Critical',
      status: 'Resolved',
      daysAgo: 8,
      hoursAgo: 0,
      officerIdx: 0,
    },
    {
      code: 'EMG-2026-0008',
      category: 'Harassment',
      title: 'Verbal intimidation reported near Hostel Pathway',
      description: 'Student reported repeated verbal harassment by an unbadged visitor near evening bus stop.',
      location: 'Residential Zone',
      building: 'Hostel B Walkway',
      floor: 'Outdoor',
      reporterIdx: 5,
      isStaff: false,
      severity: 'High',
      status: 'Assigned',
      daysAgo: 10,
      hoursAgo: 0,
      officerIdx: 2,
    },
    {
      code: 'EMG-2026-0009',
      category: 'Medical Emergency',
      title: 'Sports ankle fracture at Athletics Track',
      description: 'Player suffered severe ankle twist during inter-department football warm-up.',
      location: 'Sports Complex',
      building: 'University Stadium',
      floor: 'Field Level',
      reporterIdx: 6,
      isStaff: false,
      severity: 'Medium',
      status: 'Resolved',
      daysAgo: 14,
      hoursAgo: 0,
      officerIdx: 1,
    },
    {
      code: 'EMG-2026-0010',
      category: 'Electrical Problem',
      title: 'Streetlights outage along Girls Hostel West Road',
      description: 'Six consecutive LED lamp posts offline creating blind spots after 18:30.',
      location: 'Residential Zone',
      building: 'West Hostel Avenue',
      floor: 'Outdoor',
      reporterIdx: 4,
      isStaff: true,
      severity: 'Medium',
      status: 'Resolved',
      daysAgo: 21,
      hoursAgo: 0,
      officerIdx: 2,
    },
    {
      code: 'EMG-2026-0011',
      category: 'Fire Accident',
      title: 'Overheated transformer vent near Workshop Shed',
      description: 'Smoke observed from step-down transformer enclosure behind Mechanical Foundry.',
      location: 'Workshop Precinct',
      building: 'Mechanical Foundry',
      floor: 'Ground Floor',
      reporterIdx: 7,
      isStaff: false,
      severity: 'Critical',
      status: 'Resolved',
      daysAgo: 32,
      hoursAgo: 0,
      officerIdx: 0,
    },
    {
      code: 'EMG-2026-0012',
      category: 'Infrastructure Damage',
      title: 'Loose glass facade panel on Library Atrium',
      description: 'High winds loosened outer aluminum clamp on second-level atrium glazing.',
      location: 'Central Quad',
      building: 'Central Library',
      floor: '2nd Floor',
      reporterIdx: 1,
      isStaff: true,
      severity: 'High',
      status: 'Resolved',
      daysAgo: 40,
      hoursAgo: 0,
      officerIdx: 1,
    },
    {
      code: 'EMG-2026-0013',
      category: 'Other',
      title: 'Stray venomous snake spotted near Botanical Garden',
      description: 'Viper spotted crossing pedestrian footpath beside greenhouse entrance.',
      location: 'East Green Belt',
      building: 'Botanical Annex',
      floor: 'Ground Level',
      reporterIdx: 8,
      isStaff: false,
      severity: 'Medium',
      status: 'Resolved',
      daysAgo: 55,
      hoursAgo: 0,
      officerIdx: 3,
    },
    {
      code: 'EMG-2026-0014',
      category: 'Theft',
      title: 'Bicycle lock cut at South Parking Rack',
      description: 'Student commuter bicycle reported stolen between 10:00 and 13:00 lectures.',
      location: 'South Gate',
      building: 'Student Parking Zone A',
      floor: 'Ground Level',
      reporterIdx: 9,
      isStaff: false,
      severity: 'Low',
      status: 'Pending',
      daysAgo: 2,
      hoursAgo: 0,
      officerIdx: null,
    },
    {
      code: 'EMG-2026-0015',
      category: 'Medical Emergency',
      title: 'Allergic reaction reported in Central Canteen',
      description: 'Student developed acute hives and breathing discomfort after lunch.',
      location: 'Student Amenities',
      building: 'Central Cafeteria',
      floor: '1st Floor',
      reporterIdx: 3,
      isStaff: true,
      severity: 'Critical',
      status: 'Resolved',
      daysAgo: 70,
      hoursAgo: 0,
      officerIdx: 1,
    },
  ];

  const insertEmergency = db.prepare(
    `INSERT INTO emergencies (emergency_code, category, title, description, campus_location, building_name, floor_number, reporter_user_id, reporter_name, reporter_id_code, reporter_contact, severity, status, attachment_data, created_at, updated_at, resolved_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)`,
  );

  const insertAssignment = db.prepare(
    `INSERT INTO emergency_assignments (emergency_id, officer_id, assigned_by_user_id, accepted_at, started_at, completed_at, assignment_status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  const insertNote = db.prepare(
    `INSERT INTO response_notes (emergency_id, author_user_id, author_name, author_role, note_text, status_at_time, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );

  const insertNotif = db.prepare(
    `INSERT INTO notifications (recipient_user_id, emergency_id, title, message, notification_type, processing_status, is_read, processed_at, created_at)
     VALUES (?, ?, ?, ?, ?, 'Delivered', ?, ?, ?)`,
  );

  for (const em of emergenciesData) {
    const reporterUserId = em.isStaff ? staffIds[em.reporterIdx] : studentIds[em.reporterIdx];
    const reporterTuple = em.isStaff
      ? staffMembers[em.reporterIdx]
      : students[em.reporterIdx];
    const reporterName = reporterTuple[0];
    const reporterIdCode = em.isStaff ? reporterTuple[4] : reporterTuple[4];
    const reporterContact = reporterTuple[2];

    const createdAt = isoOffset(em.daysAgo, em.hoursAgo);
    const updatedAt = isoOffset(em.daysAgo, Math.max(0, em.hoursAgo - 1));
    const resolvedAt = em.status === 'Resolved' ? updatedAt : null;

    const eRes = insertEmergency.run(
      em.code,
      em.category,
      em.title,
      em.description,
      em.location,
      em.building,
      em.floor,
      reporterUserId,
      reporterName,
      reporterIdCode,
      reporterContact,
      em.severity,
      em.status,
      createdAt,
      updatedAt,
      resolvedAt,
    );
    const emergencyId = Number(eRes.lastInsertRowid);

    if (em.officerIdx !== null) {
      const officerId = officerIds[em.officerIdx];
      const officerUserId = officerUserIds[em.officerIdx];
      const officerName = officers[em.officerIdx][0];
      const assignmentStatus =
        em.status === 'Resolved'
          ? 'Completed'
          : em.status === 'In Progress'
            ? 'In Progress'
            : 'Assigned';

      insertAssignment.run(
        emergencyId,
        officerId,
        adminId,
        em.status === 'In Progress' || em.status === 'Resolved' ? updatedAt : null,
        em.status === 'In Progress' || em.status === 'Resolved' ? updatedAt : null,
        resolvedAt,
        assignmentStatus,
        createdAt,
      );

      insertNote.run(
        emergencyId,
        officerUserId,
        officerName,
        'SECURITY_OFFICER',
        em.status === 'Resolved'
          ? 'Site secured, hazard neutralized, and clearance verified with department lead.'
          : 'Dispatched to location with emergency response kit; assessing perimeter.',
        em.status,
        updatedAt,
      );

      insertNotif.run(
        officerUserId,
        emergencyId,
        `Assigned: ${em.code}`,
        `You have been assigned to ${em.title} at ${em.building}.`,
        'ASSIGNMENT',
        em.status === 'Resolved' ? 1 : 0,
        updatedAt,
        createdAt,
      );
    }

    insertNotif.run(
      adminId,
      emergencyId,
      `${em.severity} Alert: ${em.code}`,
      `${em.title} reported at ${em.building} (${em.location}).`,
      em.severity === 'Critical' ? 'CRITICAL_ALERT' : 'EMERGENCY_CREATED',
      em.status === 'Resolved' ? 1 : 0,
      createdAt,
      createdAt,
    );
  }

  // 6. Campus Announcements
  const insertAnnouncement = db.prepare(
    `INSERT INTO announcements (title, content, announcement_type, priority, author_user_id, author_name, is_published, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
  );

  insertAnnouncement.run(
    'Mandatory Chemical Lab Fire Drill — Science Block B',
    'All laboratory classes in Science Block A and B will participate in a scheduled evacuation and extinguisher verification drill this Friday at 11:00 AM. Follow green stairwell markers to the North Assembly Lawn.',
    'Safety Instruction',
    'Important',
    adminId,
    'Dr. Rajeshwari Menon',
    isoOffset(2),
    isoOffset(2),
  );
  insertAnnouncement.run(
    'Gate 2 Night Access Protocol Update',
    'Effective immediately, all vehicles entering Gate 2 after 20:00 must display a verified campus RFID sticker or sign the digital visitor log with Security Officer Rameshwar Singh.',
    'Campus Advisory',
    'Normal',
    adminId,
    'Dr. Rajeshwari Menon',
    isoOffset(4),
    isoOffset(4),
  );
  insertAnnouncement.run(
    'Electrical Maintenance Notice — IT & Computing Center',
    'Backup generator load testing is scheduled for Saturday 07:00–09:00. Report any sparking panels or elevator interruptions immediately via the Campus Safety portal.',
    'Emergency Alert',
    'Urgent',
    adminId,
    'Dr. Rajeshwari Menon',
    isoOffset(1),
    isoOffset(1),
  );
  insertAnnouncement.run(
    '24/7 Campus Medical & Ambulance Desk Relocation',
    'The Student Health Center rapid-response desk has relocated to Ground Floor, Admin Annex with direct ambulance bay access.',
    'Safety Instruction',
    'Normal',
    adminId,
    'Dr. Rajeshwari Menon',
    isoOffset(9),
    isoOffset(9),
  );

  // 7. Initial Audit Logs
  const insertAudit = db.prepare(
    `INSERT INTO audit_logs (actor_user_id, actor_name, actor_role, action, entity_type, entity_id, details, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  insertAudit.run(
    adminId,
    'Dr. Rajeshwari Menon',
    'ADMIN',
    'SYSTEM_INITIALIZED',
    'DATABASE',
    'campus_safety_db',
    'Seeded 10 students, 5 staff, 5 security officers, 15 emergency records, and 4 campus announcements.',
    isoOffset(0, 5),
  );

  logEvent('INFO', 'SEED', 'Seeded initial campus safety dataset successfully.');
}
