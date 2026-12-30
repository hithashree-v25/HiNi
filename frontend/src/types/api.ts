import {
  BookingStatus,
  BudgetSummary,
  EventCategory,
  EventStatus,
  LocationInfo,
  PaymentStatus,
  ProposalStatus,
  RequirementPriority,
  RequirementStatus,
  RsvpStatus,
  ServiceCategory,
  TaskPriority,
  TaskStatus,
  UserRole,
  VendorMatchScore
} from '@nihi/shared';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  avatar?: string;
  activeOrganizationId?: string;
}

export interface EventRecord {
  _id: string;
  title: string;
  category: EventCategory;
  description: string;
  date: string;
  endDate?: string;
  timezone: string;
  location: LocationInfo;
  budgetMinor: number;
  currency: string;
  guestCount: number;
  status: EventStatus;
  ownerId: string | { _id: string; name: string; email: string };
  organizationId?: string;
  clientId?: string | { _id: string; name: string; email: string; phone?: string };
  isTemplate?: boolean;
  templateName?: string;
  createdAt: string;
}

export interface RequirementRecord {
  _id: string;
  eventId: string;
  serviceCategory: ServiceCategory;
  title: string;
  description: string;
  priority: RequirementPriority;
  isEssential: boolean;
  minBudgetMinor: number;
  maxBudgetMinor: number;
  estimatedCostMinor: number;
  requiredCapacity?: number;
  status: RequirementStatus;
  assignedBookingId?: BookingRecord | string;
  notes?: string;
}

export interface VendorRecord {
  _id: string;
  userId: string;
  businessName: string;
  slug: string;
  contactName: string;
  phone: string;
  email: string;
  description: string;
  serviceCategories: ServiceCategory[];
  cities: string[];
  serviceRadiusKm: number;
  rating: number;
  reviewCount: number;
  isVerified: boolean;
  minPriceMinor: number;
  status: 'pending' | 'active' | 'suspended';
}

export interface VendorPackageRecord {
  _id: string;
  vendorId: string;
  name: string;
  serviceCategory: ServiceCategory;
  description: string;
  priceMinor: number;
  taxRateBps: number;
  inclusions: string[];
  exclusions: string[];
  maxCapacity?: number;
  travelChargesMinor: number;
  terms: string;
  cancellationPolicy: string;
  isActive: boolean;
}

export interface VendorAvailabilityRecord {
  _id: string;
  vendorId: string;
  date: string;
  slot: 'full_day' | 'morning' | 'evening';
  status: 'unknown' | 'available' | 'temporarily_held' | 'confirmed_unavailable';
  notes?: string;
}

export interface BookingRecord {
  _id: string;
  eventId: string | { _id: string; title: string; date: string; location: LocationInfo; guestCount: number; status?: EventStatus };
  requirementId: string | { _id: string; title: string; serviceCategory?: ServiceCategory; maxBudgetMinor?: number; notes?: string };
  vendorId: string | VendorRecord;
  packageId: string | VendorPackageRecord;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  totalAmountMinor: number;
  depositAmountMinor: number;
  paidAmountMinor: number;
  balanceAmountMinor: number;
  currency: string;
  eventDate: string;
  slot: 'full_day' | 'morning' | 'evening';
  cancellationTerms: string;
  clientNotes?: string;
  quotationDetails?: {
    totalAmountMinor: number;
    depositAmountMinor: number;
    taxRateBps: number;
    breakdown: { label: string; amountMinor: number }[];
    validUntil: string;
    vendorNotes?: string;
  };
  createdAt: string;
}

export interface TaskRecord {
  _id: string;
  eventId: string;
  title: string;
  description?: string;
  dueDate?: string;
  priority: TaskPriority;
  status: TaskStatus;
  dependencies: string[];
  assignedToUserId?: string;
  linkedRequirementId?: string;
  linkedBookingId?: string;
}

export interface GuestRecord {
  _id: string;
  eventId: string;
  name: string;
  email?: string;
  phone?: string;
  invitationToken: string;
  rsvpStatus: RsvpStatus;
  attendeeCount: number;
  dietaryRequirements?: string;
  accessibilityNeeds?: string;
  tableNumber?: string;
  checkedIn: boolean;
  checkedInAt?: string;
  notes?: string;
}

export interface GuestMetrics {
  totalInvited: number;
  attendingCount: number;
  declinedCount: number;
  pendingCount: number;
  checkedInCount: number;
  checkInRate: number;
}

export interface ClientRecord {
  _id: string;
  organizationId: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  notes?: string;
}

export interface ProposalRecord {
  _id: string;
  organizationId: string;
  eventId: string | { _id: string; title: string; date: string; budgetMinor: number; location: LocationInfo; guestCount: number };
  clientId: string | ClientRecord;
  title: string;
  currentVersion: number;
  status: ProposalStatus;
  updatedAt: string;
}

export interface NotificationRecord {
  _id: string;
  title: string;
  message: string;
  type: string;
  channel: string;
  link?: string;
  readAt?: string | null;
  createdAt: string;
}

export interface MediaAssetRecord {
  _id: string;
  eventId: string;
  fileUrl: string;
  mimeType: string;
  sizeBytes: number;
  caption?: string;
  createdAt: string;
}

export interface LedgerEntryRecord {
  _id: string;
  entryType: string;
  amountMinor: number;
  category: string;
  description: string;
  createdAt: string;
  actorId?: { name: string; email: string };
}

export type { BudgetSummary, VendorMatchScore };
