export type UserRole = 'individual_organizer' | 'professional_planner' | 'vendor' | 'guest';

export type OrgMemberRole = 'owner' | 'admin' | 'planner' | 'assistant';

export type CollaboratorRole = 'co_organizer' | 'coordinator' | 'viewer';

export type EventCategory =
  | 'wedding'
  | 'birthday'
  | 'corporate'
  | 'anniversary'
  | 'festival'
  | 'engagement'
  | 'baby_shower'
  | 'workshop'
  | 'other';

export type EventStatus =
  | 'planning'
  | 'active'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'archived';

export type ServiceCategory =
  | 'venue'
  | 'catering'
  | 'photography'
  | 'videography'
  | 'decoration'
  | 'dj_music'
  | 'makeup_styling'
  | 'transportation'
  | 'lighting'
  | 'invitations'
  | 'security'
  | 'equipment_rental'
  | 'other';

export type RequirementPriority = 'must_have' | 'high' | 'medium' | 'low' | 'optional';

export type RequirementStatus =
  | 'draft'
  | 'open'
  | 'matched'
  | 'shortlisted'
  | 'quoted'
  | 'booked'
  | 'cancelled';

export type VendorStatus = 'pending' | 'active' | 'suspended';

export type AvailabilitySlot = 'full_day' | 'morning' | 'evening';

export type AvailabilityStatus =
  | 'unknown'
  | 'available'
  | 'temporarily_held'
  | 'confirmed_unavailable';

export type BookingStatus =
  | 'draft'
  | 'request_submitted'
  | 'vendor_reviewing'
  | 'quotation_received'
  | 'negotiation'
  | 'accepted_awaiting_conditions'
  | 'temporarily_held'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'declined'
  | 'expired'
  | 'cancellation_requested'
  | 'cancelled'
  | 'disputed'
  | 'refund_pending'
  | 'refunded';

export type PaymentStatus =
  | 'unpaid'
  | 'partially_paid'
  | 'paid'
  | 'refunded'
  | 'partially_refunded';

export type LedgerEntryType =
  | 'commitment_created'
  | 'commitment_adjusted'
  | 'payment_recorded'
  | 'refund_recorded'
  | 'cancellation_fee_recorded'
  | 'booking_cancelled'
  | 'budget_allocation_changed';

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'blocked' | 'overdue';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type RsvpStatus = 'pending' | 'attending' | 'declined' | 'tentative';

export type ProposalStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'revision_requested'
  | 'rejected';

export type ClientApprovalStatus = 'approved' | 'rejected' | 'revision_requested';

export type NotificationChannel = 'in_app' | 'email' | 'sms' | 'whatsapp';

export type NotificationStatus = 'pending' | 'sent' | 'delivered' | 'failed';

export interface LocationInfo {
  venue?: string;
  address?: string;
  city: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface BudgetSummary {
  totalBudgetMinor: number;
  plannedAllocationsMinor: number;
  confirmedCommitmentsMinor: number;
  pendingExposureMinor: number;
  amountPaidMinor: number;
  outstandingCommittedBalanceMinor: number;
  refundsMinor: number;
  cancellationFeesMinor: number;
  contingencyReserveMinor: number;
  availableBudgetMinor: number;
  isOverBudget: boolean;
  currency: string;
}

export interface VendorMatchScore {
  vendorId: string;
  vendorName: string;
  serviceCategory: ServiceCategory;
  packageId?: string;
  packageName?: string;
  priceMinor: number;
  totalScore: number; // 0 to 100
  subScores: {
    quality: number;
    priceFit: number;
    relevance: number;
    reliability: number;
    logistics: number;
    inclusions: number;
  };
  reasons: string[];
  eligibilityPassed: boolean;
  disqualificationReason?: string;
  availabilityStatus: AvailabilityStatus;
}
