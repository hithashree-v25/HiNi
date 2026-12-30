import { api } from './client';
import type {
  AuthUser,
  BookingRecord,
  BudgetSummary,
  ClientRecord,
  EventRecord,
  GuestMetrics,
  GuestRecord,
  LedgerEntryRecord,
  MediaAssetRecord,
  NotificationRecord,
  ProposalRecord,
  RequirementRecord,
  TaskRecord,
  VendorAvailabilityRecord,
  VendorMatchScore,
  VendorPackageRecord,
  VendorRecord
} from '../types/api';

export const authApi = {
  register: (data: Record<string, unknown>) => api.post<{ token: string; user: AuthUser }>('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post<{ token: string; user: AuthUser }>('/auth/login', data),
  me: () => api.get<{ user: AuthUser }>('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

export const eventsApi = {
  list: (params?: { isTemplate?: boolean }) => api.get<EventRecord[]>('/events', { params }),
  get: (id: string) => api.get<{ event: EventRecord; budgetSummary: BudgetSummary }>(`/events/${id}`),
  create: (data: Record<string, unknown>) => api.post<EventRecord>('/events', data),
  update: (id: string, data: Record<string, unknown>) => api.put<EventRecord>(`/events/${id}`, data),
  cancel: (id: string, reason?: string) => api.post(`/events/${id}/cancel`, { reason }),
  cloneTemplate: (id: string, data: Record<string, unknown>) => api.post<EventRecord>(`/events/${id}/clone`, data),
  archive: (id: string) => api.delete(`/events/${id}`),
};

export const requirementsApi = {
  listForEvent: (eventId: string) => api.get<RequirementRecord[]>(`/requirements/event/${eventId}`),
  create: (data: Record<string, unknown>) => api.post<RequirementRecord>('/requirements', data),
  update: (id: string, data: Record<string, unknown>) => api.put<RequirementRecord>(`/requirements/${id}`, data),
  remove: (id: string) => api.delete(`/requirements/${id}`),
};

export const vendorsApi = {
  list: (params?: { category?: string; city?: string; minRating?: number }) =>
    api.get<VendorRecord[]>('/vendors', { params }),
  get: (id: string) =>
    api.get<{ vendor: VendorRecord; packages: VendorPackageRecord[]; reviews: unknown[] }>(`/vendors/${id}`),
  getMyProfile: () =>
    api.get<{ vendor: VendorRecord; packages: VendorPackageRecord[]; availability: VendorAvailabilityRecord[] }>(
      '/vendors/profile/me'
    ),
  updateProfile: (data: Record<string, unknown>) => api.put<VendorRecord>('/vendors/profile', data),
  addPackage: (data: Record<string, unknown>) => api.post<VendorPackageRecord>('/vendors/packages', data),
  updatePackage: (packageId: string, data: Record<string, unknown>) =>
    api.put<VendorPackageRecord>(`/vendors/packages/${packageId}`, data),
  deletePackage: (packageId: string) => api.delete(`/vendors/packages/${packageId}`),
  getAvailability: (vendorId: string) => api.get<VendorAvailabilityRecord[]>(`/vendors/${vendorId}/availability`),
  setAvailability: (data: { date: string; slot?: string; status: string; notes?: string }) =>
    api.post<VendorAvailabilityRecord>('/vendors/availability', data),
};

export const matchingApi = {
  match: (requirementId: string, eventId: string) =>
    api.post<{ matches: VendorMatchScore[]; eventCity: string; eventDate: string }>('/matching', {
      requirementId,
      eventId,
    }),
};

export const bookingsApi = {
  request: (data: Record<string, unknown>) => api.post<BookingRecord>('/bookings/request', data),
  listForEvent: (eventId: string) => api.get<BookingRecord[]>(`/bookings/event/${eventId}`),
  listForVendor: () => api.get<BookingRecord[]>('/bookings/vendor/mine'),
  get: (id: string) => api.get<{ booking: BookingRecord; history: unknown[] }>(`/bookings/${id}`),
  submitQuote: (id: string, data: Record<string, unknown>) => api.post<BookingRecord>(`/bookings/${id}/quote`, data),
  acceptTerms: (id: string) => api.post<BookingRecord>(`/bookings/${id}/accept-terms`),
  confirm: (id: string) => api.post<BookingRecord>(`/bookings/${id}/confirm`),
  transition: (id: string, targetStatus: string, reason?: string) =>
    api.post<BookingRecord>(`/bookings/${id}/transition`, { targetStatus, reason }),
  cancel: (id: string, reason?: string, cancellationFeeMinor?: number) =>
    api.post<BookingRecord>(`/bookings/${id}/cancel`, { reason, cancellationFeeMinor }),
};

export const budgetApi = {
  summary: (eventId: string) => api.get<BudgetSummary>(`/budget/event/${eventId}/summary`),
  allocations: (eventId: string) => api.get<any[]>(`/budget/event/${eventId}/allocations`),
  setAllocation: (data: { eventId: string; category: string; allocatedAmountMinor: number; notes?: string }) =>
    api.post('/budget/allocations', data),
  ledger: (eventId: string) => api.get<LedgerEntryRecord[]>(`/budget/event/${eventId}/ledger`),
  recordPayment: (data: { eventId: string; bookingId: string; amountMinor: number; method?: string }) =>
    api.post('/budget/payment', data),
};

export const tasksApi = {
  listForEvent: (eventId: string) => api.get<TaskRecord[]>(`/tasks/event/${eventId}`),
  alerts: (eventId: string) => api.get<{ overdue: TaskRecord[]; blocked: TaskRecord[] }>(`/tasks/event/${eventId}/alerts`),
  create: (data: Record<string, unknown>) => api.post<TaskRecord>('/tasks', data),
  update: (id: string, data: Record<string, unknown>) => api.put<TaskRecord>(`/tasks/${id}`, data),
  remove: (id: string) => api.delete(`/tasks/${id}`),
};

export const guestsApi = {
  listForEvent: (eventId: string) => api.get<GuestRecord[]>(`/guests/event/${eventId}`),
  metrics: (eventId: string) => api.get<GuestMetrics>(`/guests/event/${eventId}/metrics`),
  create: (data: Record<string, unknown>) => api.post<{ guest: GuestRecord; qrCode: string }>('/guests', data),
  update: (id: string, data: Record<string, unknown>) => api.put<GuestRecord>(`/guests/${id}`, data),
  remove: (id: string) => api.delete(`/guests/${id}`),
  checkIn: (data: { eventId: string; guestId?: string; token?: string; method?: 'qr_scan' | 'manual' }) =>
    api.post<{ success: boolean; alreadyCheckedIn: boolean; guest: GuestRecord; message: string }>('/guests/check-in', data),
  qrCode: (id: string) => api.get<{ qrCode: string; guest: GuestRecord }>(`/guests/${id}/qr`),
  getPublicInvitation: (token: string) =>
    api.get<{ guest: GuestRecord; event: EventRecord; qrCode: string }>(`/guests/public/invitation/${token}`),
  submitPublicRsvp: (data: {
    token: string;
    rsvpStatus: string;
    attendeeCount: number;
    dietaryRequirements?: string;
    accessibilityNeeds?: string;
    notes?: string;
  }) => api.post<{ message: string; guest: GuestRecord }>('/guests/public/rsvp', data),
};

export const organizationsApi = {
  list: () => api.get('/organizations'),
  clients: (organizationId?: string) =>
    api.get<ClientRecord[]>('/organizations/clients', { params: { organizationId } }),
  createClient: (data: Record<string, unknown>) => api.post<ClientRecord>('/organizations/clients', data),
  savedVendors: () => api.get<VendorRecord[]>('/organizations/saved-vendors'),
  toggleSavedVendor: (vendorId: string) =>
    api.post<{ savedVendors: VendorRecord[] }>('/organizations/saved-vendors/toggle', { vendorId }),
};

export const proposalsApi = {
  list: (eventId?: string) => api.get<ProposalRecord[]>('/proposals', { params: eventId ? { eventId } : undefined }),
  get: (id: string) => api.get(`/proposals/${id}`),
  create: (data: Record<string, unknown>) => api.post('/proposals', data),
  newVersion: (id: string, data: Record<string, unknown>) => api.post(`/proposals/${id}/version`, data),
  submitClientApproval: (data: {
    proposalId: string;
    proposalVersionId?: string;
    clientId?: string;
    status: 'approved' | 'rejected' | 'revision_requested';
    feedback?: string;
  }) => api.post('/proposals/client-approval', data),
};

export const mediaApi = {
  listForEvent: (eventId: string) => api.get<MediaAssetRecord[]>(`/media/event/${eventId}`),
  upload: (formData: FormData) =>
    api.post<MediaAssetRecord>('/media/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  remove: (id: string) => api.delete(`/media/${id}`),
};

export const notificationsApi = {
  list: () => api.get<{ notifications: NotificationRecord[]; unreadCount: number }>('/notifications'),
  markRead: (id: string) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
};

export const aiApi = {
  chat: (messages: { role: 'user' | 'assistant'; content: string }[], eventId?: string) =>
    api.post<{ content: string; isSimulated: boolean }>('/ai/chat', { messages, eventId }),
  suggestBudget: (data: { eventId?: string; category?: string; totalBudgetMinor?: number; guestCount?: number }) =>
    api.post<{
      isSimulated: boolean;
      suggestions: { category: string; label: string; percentage: number; suggestedMinor: number }[];
      narrative: string;
      perGuestMinor: number;
    }>('/ai/suggest-budget', data),
  suggestVendors: (data: { eventId: string; requirementId?: string }) =>
    api.post<{ isSimulated: boolean; advisoryOnly: boolean; summary: string; matches?: VendorMatchScore[]; vendors?: VendorRecord[] }>(
      '/ai/suggest-vendors',
      data
    ),
  generateTasks: (data: { eventId?: string; category?: string }) =>
    api.post<{
      isSimulated: boolean;
      tasks: { title: string; description: string; priority: string; dueDate: string }[];
    }>('/ai/generate-tasks', data),
  generateInvitation: (data: { eventId: string; tone?: 'warm' | 'formal'; guestName?: string }) =>
    api.post<{ isSimulated: boolean; subject: string; content: string }>('/ai/generate-invitation', data),
  eventSummary: (eventId: string) =>
    api.post<{
      isSimulated: boolean;
      metrics: Record<string, unknown>;
      risks: string[];
      summary: string;
    }>('/ai/event-summary', { eventId }),
};
