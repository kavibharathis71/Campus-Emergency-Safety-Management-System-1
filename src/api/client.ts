import type {
  Announcement,
  AuditLog,
  DashboardAnalytics,
  Emergency,
  EmergencyInput,
  NotificationItem,
  ResponseNote,
  SecurityOfficer,
  TimelineStage,
  UserProfile,
} from '../shared/types';

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(init.headers as Record<string, string> | undefined),
  };

  if (init.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(path, { ...init, headers });
  const text = await response.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = { error: text };
    }
  }

  if (!response.ok) {
    throw new ApiError(
      String(data.error ?? `Request failed (${response.status})`),
      response.status,
      data.fieldErrors as Record<string, string> | undefined,
    );
  }

  return data as T;
}

export const api = {
  getSetupStatus: () => apiFetch<{ setupRequired: boolean }>('/api/auth/setup-status'),

  completeInitialSetup: (password: string, applyToDemoAccounts: boolean) =>
    apiFetch<{ ok: boolean; message: string }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ password, applyToDemoAccounts }),
    }),

  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    role: string;
    personType: string;
    phone: string;
    department: string;
    academicId: string;
    yearOfStudy: string;
    designation: string;
  }) =>
    apiFetch<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => apiFetch<{ user: UserProfile }>('/api/auth/me'),

  updateProfile: (payload: {
    fullName: string;
    phone: string;
    department: string;
    yearOfStudy: string;
  }) =>
    apiFetch<{ user: UserProfile }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiFetch<{ ok: boolean; message: string }>('/api/profile/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  getEmergencies: (params?: {
    scope?: string;
    search?: string;
    category?: string;
    severity?: string;
    status?: string;
    sort?: string;
    fromDate?: string;
    toDate?: string;
  }) => {
    const query = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v) query.set(k, v);
      }
    }
    const qs = query.toString();
    return apiFetch<{ emergencies: Emergency[] }>(`/api/emergencies${qs ? `?${qs}` : ''}`);
  },

  getEmergencyDetails: (id: number) =>
    apiFetch<{ emergency: Emergency; notes: ResponseNote[]; timeline: TimelineStage[] }>(
      `/api/emergencies/${id}`,
    ),

  createEmergency: (payload: EmergencyInput) =>
    apiFetch<{ emergency: Emergency }>('/api/emergencies', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  assignOfficer: (emergencyId: number, officerId: number) =>
    apiFetch<{ emergency: Emergency }>(`/api/emergencies/${emergencyId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ officerId }),
    }),

  updateEmergencyStatus: (emergencyId: number, status: string, noteText?: string) =>
    apiFetch<{ emergency: Emergency }>(`/api/emergencies/${emergencyId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, noteText }),
    }),

  addResponseNote: (emergencyId: number, noteText: string) =>
    apiFetch<{ note: ResponseNote }>(`/api/emergencies/${emergencyId}/notes`, {
      method: 'POST',
      body: JSON.stringify({ noteText }),
    }),

  deleteEmergency: (emergencyId: number) =>
    apiFetch<{ ok: boolean }>(`/api/emergencies/${emergencyId}`, {
      method: 'DELETE',
    }),

  downloadCsv: async (params?: {
    search?: string;
    category?: string;
    severity?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
  }) => {
    const query = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v) query.set(k, v);
      }
    }
    const qs = query.toString();
    const res = await fetch(`/api/emergencies/export/csv${qs ? `?${qs}` : ''}`, {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
    });
    if (!res.ok) {
      throw new ApiError('Unable to export CSV report.', res.status);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'campus-emergencies-report.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  getOfficers: () => apiFetch<{ officers: SecurityOfficer[] }>('/api/officers'),

  createOfficer: (payload: {
    fullName: string;
    email: string;
    phone: string;
    badgeNumber: string;
    shift: string;
    assignedZone: string;
    availabilityStatus: string;
    password: string;
  }) =>
    apiFetch<{ officers: SecurityOfficer[] }>('/api/officers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateOfficerStatus: (
    officerId: number,
    payload: { availabilityStatus: string; shift?: string; assignedZone?: string },
  ) =>
    apiFetch<{ officers: SecurityOfficer[] }>(`/api/officers/${officerId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getNotifications: () =>
    apiFetch<{ notifications: NotificationItem[]; unreadCount: number }>('/api/notifications'),

  markNotificationRead: (id: number) =>
    apiFetch<{ ok: boolean }>(`/api/notifications/${id}/read`, { method: 'PUT' }),

  markAllNotificationsRead: () =>
    apiFetch<{ ok: boolean }>('/api/notifications/read-all', { method: 'PUT' }),

  getAnnouncements: () => apiFetch<{ announcements: Announcement[] }>('/api/announcements'),

  createAnnouncement: (payload: {
    title: string;
    content: string;
    announcementType: string;
    priority: string;
  }) =>
    apiFetch<{ announcement: Announcement }>('/api/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateAnnouncement: (
    id: number,
    payload: {
      title: string;
      content: string;
      announcementType: string;
      priority: string;
    },
  ) =>
    apiFetch<{ ok: boolean }>(`/api/announcements/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteAnnouncement: (id: number) =>
    apiFetch<{ ok: boolean }>(`/api/announcements/${id}`, { method: 'DELETE' }),

  getAnalytics: (params?: { category?: string; fromDate?: string; toDate?: string }) => {
    const query = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v) query.set(k, v);
      }
    }
    const qs = query.toString();
    return apiFetch<{ analytics: DashboardAnalytics }>(`/api/analytics${qs ? `?${qs}` : ''}`);
  },

  getUsers: () => apiFetch<{ users: UserProfile[] }>('/api/users'),

  getAuditLogs: () => apiFetch<{ logs: AuditLog[] }>('/api/audit-logs'),
};
