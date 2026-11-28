import {
  EMERGENCY_CATEGORIES,
  EMERGENCY_STATUSES,
  SEVERITIES,
  type DashboardAnalytics,
  type Emergency,
  type EmergencyCategory,
  type EmergencyInput,
  type EmergencyStatus,
  type SecurityOfficer,
  type Severity,
  type TimelineStage,
} from './types';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  sanitized?: {
    category: EmergencyCategory;
    title: string;
    description: string;
    campusLocation: string;
    buildingName: string;
    floorNumber: string;
    reporterName: string;
    reporterIdCode: string;
    reporterContact: string;
    severity: Severity;
    attachmentData: string | null;
  };
}

export function generateEmergencyCode(sequenceNumber: number, date = new Date()): string {
  const year = date.getFullYear();
  const padded = String(Math.max(1, sequenceNumber)).padStart(4, '0');
  return `EMG-${year}-${padded}`;
}

export function validateEmergencyInput(input: EmergencyInput): ValidationResult {
  const errors: Record<string, string> = {};

  const category = (input.category ?? '').trim();
  const title = (input.title ?? '').trim();
  const description = (input.description ?? '').trim();
  const campusLocation = (input.campusLocation ?? '').trim();
  const buildingName = (input.buildingName ?? '').trim();
  const floorNumber = (input.floorNumber ?? '').trim();
  const reporterName = (input.reporterName ?? '').trim();
  const reporterIdCode = (input.reporterIdCode ?? '').trim();
  const reporterContact = (input.reporterContact ?? '').trim();
  const severity = (input.severity ?? '').trim();

  if (!EMERGENCY_CATEGORIES.includes(category as EmergencyCategory)) {
    errors.category = 'Please select a valid emergency category.';
  }
  if (title.length < 4) {
    errors.title = 'Emergency title must be at least 4 characters.';
  } else if (title.length > 140) {
    errors.title = 'Emergency title must be 140 characters or fewer.';
  }
  if (description.length < 10) {
    errors.description = 'Detailed description must be at least 10 characters.';
  }
  if (!campusLocation) {
    errors.campusLocation = 'Campus location is required.';
  }
  if (!buildingName) {
    errors.buildingName = 'Building name is required.';
  }
  if (!floorNumber) {
    errors.floorNumber = 'Floor number or area is required.';
  }
  if (!reporterName) {
    errors.reporterName = 'Reporter name is required.';
  }
  if (!reporterIdCode) {
    errors.reporterIdCode = 'Reporter ID is required.';
  }
  if (!reporterContact || reporterContact.length < 6) {
    errors.reporterContact = 'Valid reporter contact (phone or email) is required.';
  }
  if (!SEVERITIES.includes(severity as Severity)) {
    errors.severity = 'Please select a valid severity level.';
  }

  let attachmentData: string | null = null;
  if (input.attachmentData && typeof input.attachmentData === 'string') {
    const trimmed = input.attachmentData.trim();
    if (trimmed.length > 0) {
      if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
        errors.attachmentData = 'Attachment must be a valid PNG, JPEG, WEBP, or GIF image.';
      } else if (trimmed.length > 2_800_000) {
        errors.attachmentData = 'Attachment image exceeds 2MB size limit.';
      } else {
        attachmentData = trimmed;
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    sanitized: {
      category: category as EmergencyCategory,
      title,
      description,
      campusLocation,
      buildingName,
      floorNumber,
      reporterName,
      reporterIdCode,
      reporterContact,
      severity: severity as Severity,
      attachmentData,
    },
  };
}

export interface EmergencyFilterOptions {
  search?: string;
  category?: string;
  severity?: string;
  status?: string;
  sortOrder?: 'newest' | 'oldest';
  fromDate?: string;
  toDate?: string;
}

export function filterAndSortEmergencies(
  list: Emergency[],
  options: EmergencyFilterOptions,
): Emergency[] {
  const keyword = (options.search ?? '').trim().toLowerCase();
  const categoryFilter = (options.category ?? '').trim();
  const severityFilter = (options.severity ?? '').trim();
  const statusFilter = (options.status ?? '').trim();
  const fromMs = options.fromDate ? Date.parse(options.fromDate) : NaN;
  const toMs = options.toDate ? Date.parse(`${options.toDate}T23:59:59.999Z`) : NaN;

  const filtered = list.filter((item) => {
    if (categoryFilter && categoryFilter !== 'ALL' && item.category !== categoryFilter) {
      return false;
    }
    if (severityFilter && severityFilter !== 'ALL' && item.severity !== severityFilter) {
      return false;
    }
    if (statusFilter && statusFilter !== 'ALL' && item.status !== statusFilter) {
      return false;
    }
    const createdMs = Date.parse(item.createdAt);
    if (!Number.isNaN(fromMs) && !Number.isNaN(createdMs) && createdMs < fromMs) {
      return false;
    }
    if (!Number.isNaN(toMs) && !Number.isNaN(createdMs) && createdMs > toMs) {
      return false;
    }
    if (keyword) {
      const haystack = [
        item.emergencyCode,
        item.title,
        item.description,
        item.category,
        item.campusLocation,
        item.buildingName,
        item.floorNumber,
        item.reporterName,
        item.reporterIdCode,
        item.assignedOfficerName ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(keyword)) {
        return false;
      }
    }
    return true;
  });

  const order = options.sortOrder === 'oldest' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    const diff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
    return diff * order;
  });
}

export function computeAnalytics(
  emergencies: Emergency[],
  officers: SecurityOfficer[],
): DashboardAnalytics {
  const categoryMap = new Map<string, number>();
  for (const cat of EMERGENCY_CATEGORIES) {
    categoryMap.set(cat, 0);
  }
  const severityMap = new Map<string, number>();
  for (const sev of SEVERITIES) {
    severityMap.set(sev, 0);
  }
  const statusMap = new Map<string, number>();
  for (const st of EMERGENCY_STATUSES) {
    statusMap.set(st, 0);
  }
  const monthMap = new Map<string, { count: number; resolvedCount: number }>();

  let pending = 0;
  let critical = 0;
  let resolved = 0;
  let inProgress = 0;

  for (const em of emergencies) {
    categoryMap.set(em.category, (categoryMap.get(em.category) ?? 0) + 1);
    severityMap.set(em.severity, (severityMap.get(em.severity) ?? 0) + 1);
    statusMap.set(em.status, (statusMap.get(em.status) ?? 0) + 1);

    if (em.status === 'Pending' || em.status === 'Acknowledged') {
      pending += 1;
    }
    if (em.status === 'Assigned' || em.status === 'In Progress') {
      inProgress += 1;
    }
    if (em.status === 'Resolved') {
      resolved += 1;
    }
    if (em.severity === 'Critical' && em.status !== 'Resolved') {
      critical += 1;
    }

    const monthKey = em.createdAt.slice(0, 7);
    const existing = monthMap.get(monthKey) ?? { count: 0, resolvedCount: 0 };
    existing.count += 1;
    if (em.status === 'Resolved') {
      existing.resolvedCount += 1;
    }
    monthMap.set(monthKey, existing);
  }

  const monthlyTrend = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, counts]) => ({
      month,
      count: counts.count,
      resolvedCount: counts.resolvedCount,
    }));

  const officerWorkload = officers.map((o) => ({
    officerName: o.fullName,
    activeCount: o.activeCases,
    resolvedCount: o.resolvedCases,
  }));

  return {
    summary: {
      total: emergencies.length,
      pending,
      critical,
      resolved,
      inProgress,
    },
    byCategory: Array.from(categoryMap.entries()).map(([category, count]) => ({
      category,
      count,
    })),
    bySeverity: Array.from(severityMap.entries()).map(([severity, count]) => ({
      severity,
      count,
    })),
    byStatus: Array.from(statusMap.entries()).map(([status, count]) => ({
      status,
      count,
    })),
    monthlyTrend,
    officerWorkload,
  };
}

export function buildResponseTimeline(
  emergency: Emergency,
  assignmentTimestamps?: {
    alertAt?: string | null;
    assignedAt?: string | null;
    startedAt?: string | null;
  },
): TimelineStage[] {
  const statusRank: Record<EmergencyStatus, number> = {
    Pending: 1,
    Acknowledged: 2,
    Assigned: 3,
    'In Progress': 4,
    Resolved: 5,
  };
  const rank = statusRank[emergency.status];

  return [
    {
      key: 'reported',
      label: 'Emergency Reported',
      completed: true,
      timestamp: emergency.createdAt,
      detail: `Submitted by ${emergency.reporterName} (${emergency.reporterIdCode})`,
    },
    {
      key: 'alert',
      label: 'Alert Generated',
      completed: rank >= 1,
      timestamp: assignmentTimestamps?.alertAt ?? emergency.createdAt,
      detail: 'Async notification dispatched to Campus Safety Command',
    },
    {
      key: 'assigned',
      label: 'Officer Assigned',
      completed: Boolean(emergency.assignedOfficerId) || rank >= 3,
      timestamp: assignmentTimestamps?.assignedAt ?? (rank >= 3 ? emergency.updatedAt : null),
      detail: emergency.assignedOfficerName
        ? `Assigned to ${emergency.assignedOfficerName} (${emergency.assignedOfficerBadge ?? 'Unit'})`
        : 'Awaiting security officer assignment',
    },
    {
      key: 'started',
      label: 'Response Started',
      completed: rank >= 4,
      timestamp: assignmentTimestamps?.startedAt ?? (rank >= 4 ? emergency.updatedAt : null),
      detail: rank >= 4 ? 'Security team on-site / active intervention' : 'Response not yet started',
    },
    {
      key: 'resolved',
      label: 'Emergency Resolved',
      completed: rank >= 5,
      timestamp: emergency.resolvedAt,
      detail: rank >= 5 ? 'Incident closed and verified safe' : 'Pending final resolution',
    },
  ];
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildEmergenciesCsv(emergencies: Emergency[]): string {
  const headers = [
    'Emergency ID',
    'Category',
    'Title',
    'Description',
    'Campus Location',
    'Building',
    'Floor',
    'Severity',
    'Status',
    'Reporter Name',
    'Reporter ID',
    'Reporter Contact',
    'Assigned Officer',
    'Created At',
    'Resolved At',
  ];

  const lines: string[] = [headers.map(escapeCsvCell).join(',')];

  for (const item of emergencies) {
    lines.push(
      [
        item.emergencyCode,
        item.category,
        item.title,
        item.description,
        item.campusLocation,
        item.buildingName,
        item.floorNumber,
        item.severity,
        item.status,
        item.reporterName,
        item.reporterIdCode,
        item.reporterContact,
        item.assignedOfficerName ?? 'Unassigned',
        item.createdAt,
        item.resolvedAt ?? '',
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }

  return lines.join('\n');
}
