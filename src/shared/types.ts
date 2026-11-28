export type Role = 'ADMIN' | 'STUDENT' | 'SECURITY_OFFICER';

export type PersonType = 'Administrator' | 'Student' | 'Staff' | 'Security Officer';

export const EMERGENCY_CATEGORIES = [
  'Fire Accident',
  'Medical Emergency',
  'Theft',
  'Harassment',
  'Electrical Problem',
  'Laboratory Accident',
  'Infrastructure Damage',
  'Security Threat',
  'Other',
] as const;

export type EmergencyCategory = (typeof EMERGENCY_CATEGORIES)[number];

export const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'] as const;
export type Severity = (typeof SEVERITIES)[number];

export const EMERGENCY_STATUSES = [
  'Pending',
  'Acknowledged',
  'Assigned',
  'In Progress',
  'Resolved',
] as const;
export type EmergencyStatus = (typeof EMERGENCY_STATUSES)[number];

export interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  personType: PersonType;
  phone: string;
  department: string;
  academicId: string;
  yearOfStudy: string;
  designation: string;
  createdAt: string;
}

export interface SecurityOfficer {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  badgeNumber: string;
  shift: string;
  assignedZone: string;
  availabilityStatus: 'Available' | 'On Duty' | 'Off Shift';
  activeCases: number;
  resolvedCases: number;
}

export interface Emergency {
  id: number;
  emergencyCode: string;
  category: EmergencyCategory;
  title: string;
  description: string;
  campusLocation: string;
  buildingName: string;
  floorNumber: string;
  reporterUserId: number;
  reporterName: string;
  reporterIdCode: string;
  reporterContact: string;
  severity: Severity;
  status: EmergencyStatus;
  attachmentData: string | null;
  assignedOfficerId: number | null;
  assignedOfficerName: string | null;
  assignedOfficerBadge: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

export interface ResponseNote {
  id: number;
  emergencyId: number;
  authorUserId: number;
  authorName: string;
  authorRole: Role;
  noteText: string;
  statusAtTime: EmergencyStatus;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  recipientUserId: number;
  emergencyId: number | null;
  emergencyCode: string | null;
  title: string;
  message: string;
  notificationType: string;
  processingStatus: 'Queued' | 'Processing' | 'Delivered';
  isRead: boolean;
  processedAt: string | null;
  createdAt: string;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  announcementType: 'Safety Instruction' | 'Emergency Alert' | 'Campus Advisory';
  priority: 'Normal' | 'Important' | 'Urgent';
  authorUserId: number;
  authorName: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: number;
  actorUserId: number | null;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface TimelineStage {
  key: 'reported' | 'alert' | 'assigned' | 'started' | 'resolved';
  label: string;
  completed: boolean;
  timestamp: string | null;
  detail: string;
}

export interface EmergencyInput {
  category: string;
  title: string;
  description: string;
  campusLocation: string;
  buildingName: string;
  floorNumber: string;
  reporterName: string;
  reporterIdCode: string;
  reporterContact: string;
  severity: string;
  attachmentData?: string | null;
}

export interface DashboardAnalytics {
  summary: {
    total: number;
    pending: number;
    critical: number;
    resolved: number;
    inProgress: number;
  };
  byCategory: Array<{ category: string; count: number }>;
  bySeverity: Array<{ severity: string; count: number }>;
  byStatus: Array<{ status: string; count: number }>;
  monthlyTrend: Array<{ month: string; count: number; resolvedCount: number }>;
  officerWorkload: Array<{ officerName: string; activeCount: number; resolvedCount: number }>;
}
