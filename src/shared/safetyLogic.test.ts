import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEmergenciesCsv,
  buildResponseTimeline,
  computeAnalytics,
  filterAndSortEmergencies,
  generateEmergencyCode,
  validateEmergencyInput,
} from './safetyLogic';
import type { Emergency, SecurityOfficer } from './types';

const sampleEmergencies: Emergency[] = [
  {
    id: 1,
    emergencyCode: 'EMG-2026-0001',
    category: 'Fire Accident',
    title: 'Smoke detected in Chemistry Lab 2',
    description: 'Fume hood electrical spark caused smoke near bench 4.',
    campusLocation: 'North Academic Wing',
    buildingName: 'Science Block B',
    floorNumber: '2nd Floor',
    reporterUserId: 2,
    reporterName: 'Aarav Sharma',
    reporterIdCode: 'BTIT2401',
    reporterContact: '9876543210',
    severity: 'Critical',
    status: 'In Progress',
    attachmentData: null,
    assignedOfficerId: 1,
    assignedOfficerName: 'Vikram Rathore',
    assignedOfficerBadge: 'SEC-101',
    createdAt: '2026-10-12T09:15:00.000Z',
    updatedAt: '2026-10-12T09:20:00.000Z',
    resolvedAt: null,
  },
  {
    id: 2,
    emergencyCode: 'EMG-2026-0002',
    category: 'Medical Emergency',
    title: 'Student fainted near Main Auditorium',
    description: 'First-year student collapsed outside auditorium lobby.',
    campusLocation: 'Central Quad',
    buildingName: 'Convocation Hall',
    floorNumber: 'Ground Floor',
    reporterUserId: 3,
    reporterName: 'Diya Nair',
    reporterIdCode: 'BTIT2402',
    reporterContact: '9876543211',
    severity: 'High',
    status: 'Resolved',
    attachmentData: null,
    assignedOfficerId: 2,
    assignedOfficerName: 'Meera Krishnan',
    assignedOfficerBadge: 'SEC-102',
    createdAt: '2026-11-05T14:00:00.000Z',
    updatedAt: '2026-11-05T14:40:00.000Z',
    resolvedAt: '2026-11-05T14:40:00.000Z',
  },
  {
    id: 3,
    emergencyCode: 'EMG-2026-0003',
    category: 'Electrical Problem',
    title: 'Exposed breaker panel in Hostel C',
    description: 'Sparking junction box on west stairwell landing.',
    campusLocation: 'Residential Zone',
    buildingName: 'Hostel C',
    floorNumber: '3rd Floor',
    reporterUserId: 4,
    reporterName: 'Rohan Verma',
    reporterIdCode: 'BTIT2403',
    reporterContact: '9876543212',
    severity: 'Medium',
    status: 'Pending',
    attachmentData: null,
    assignedOfficerId: null,
    assignedOfficerName: null,
    assignedOfficerBadge: null,
    createdAt: '2026-11-20T11:30:00.000Z',
    updatedAt: '2026-11-20T11:30:00.000Z',
    resolvedAt: null,
  },
];

const sampleOfficers: SecurityOfficer[] = [
  {
    id: 1,
    userId: 17,
    fullName: 'Vikram Rathore',
    email: 'officer.vikram@campus.edu',
    phone: '9000010001',
    department: 'Campus Security',
    badgeNumber: 'SEC-101',
    shift: 'Day Shift',
    assignedZone: 'North Academic Wing',
    availabilityStatus: 'On Duty',
    activeCases: 1,
    resolvedCases: 3,
  },
  {
    id: 2,
    userId: 18,
    fullName: 'Meera Krishnan',
    email: 'officer.meera@campus.edu',
    phone: '9000010002',
    department: 'Campus Security',
    badgeNumber: 'SEC-102',
    shift: 'Day Shift',
    assignedZone: 'Central Quad',
    availabilityStatus: 'Available',
    activeCases: 0,
    resolvedCases: 4,
  },
];

test('generateEmergencyCode formats sequence with year padding', () => {
  const code = generateEmergencyCode(17, new Date('2026-11-27T00:00:00Z'));
  assert.equal(code, 'EMG-2026-0017');
});

test('validateEmergencyInput rejects empty mandatory fields and accepts trimmed valid data', () => {
  const invalid = validateEmergencyInput({
    category: '',
    title: 'ab',
    description: 'short',
    campusLocation: ' ',
    buildingName: '',
    floorNumber: '',
    reporterName: '',
    reporterIdCode: '',
    reporterContact: '123',
    severity: 'Unknown',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.category);
  assert.ok(invalid.errors.title);
  assert.ok(invalid.errors.description);
  assert.ok(invalid.errors.campusLocation);

  const valid = validateEmergencyInput({
    category: 'Fire Accident',
    title: '  Kitchen exhaust fire  ',
    description: '  Grease ignition inside main canteen exhaust hood.  ',
    campusLocation: '  South Campus  ',
    buildingName: '  Student Center  ',
    floorNumber: '  1st Floor  ',
    reporterName: '  Kavya Iyer  ',
    reporterIdCode: '  BTIT2405  ',
    reporterContact: '  9876543219  ',
    severity: 'Critical',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.sanitized?.title, 'Kitchen exhaust fire');
  assert.equal(valid.sanitized?.buildingName, 'Student Center');
});

test('filterAndSortEmergencies performs case-insensitive search and filters', () => {
  const bySearch = filterAndSortEmergencies(sampleEmergencies, { search: 'chemistry' });
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].emergencyCode, 'EMG-2026-0001');

  const byStatus = filterAndSortEmergencies(sampleEmergencies, { status: 'Resolved' });
  assert.equal(byStatus.length, 1);
  assert.equal(byStatus[0].id, 2);

  const oldestFirst = filterAndSortEmergencies(sampleEmergencies, { sortOrder: 'oldest' });
  assert.equal(oldestFirst[0].id, 1);
  assert.equal(oldestFirst[2].id, 3);
});

test('computeAnalytics aggregates counts, monthly trends, and officer workload accurately', () => {
  const analytics = computeAnalytics(sampleEmergencies, sampleOfficers);
  assert.equal(analytics.summary.total, 3);
  assert.equal(analytics.summary.pending, 1);
  assert.equal(analytics.summary.inProgress, 1);
  assert.equal(analytics.summary.resolved, 1);
  assert.equal(analytics.summary.critical, 1);
  assert.equal(analytics.monthlyTrend.length, 2);
  assert.equal(analytics.officerWorkload[0].officerName, 'Vikram Rathore');
});

test('buildResponseTimeline marks completed stages correctly', () => {
  const resolvedTimeline = buildResponseTimeline(sampleEmergencies[1]);
  assert.equal(resolvedTimeline.length, 5);
  assert.equal(resolvedTimeline.every((stage) => stage.completed), true);

  const pendingTimeline = buildResponseTimeline(sampleEmergencies[2]);
  assert.equal(pendingTimeline[0].completed, true);
  assert.equal(pendingTimeline[1].completed, true);
  assert.equal(pendingTimeline[2].completed, false);
  assert.equal(pendingTimeline[4].completed, false);
});

test('buildEmergenciesCsv escapes formulas and quotes safely', () => {
  const csv = buildEmergenciesCsv([
    {
      ...sampleEmergencies[0],
      title: '=SUM(A1:A2) "Hazard"',
    },
  ]);
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[1].includes('"\'=SUM(A1:A2) ""Hazard"""'));
});
