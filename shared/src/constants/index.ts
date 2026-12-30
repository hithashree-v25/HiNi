import { BookingStatus, ServiceCategory, RequirementPriority } from '../types/index.js';

export const MINOR_UNIT_MULTIPLIER = 100; // 1 INR = 100 Paise

export const DEFAULT_CURRENCY = 'INR';

export const DEFAULT_TEMPORARY_HOLD_HOURS = 48;

export const SERVICE_CATEGORIES: { id: ServiceCategory; label: string; icon: string }[] = [
  { id: 'venue', label: 'Venue & Banquet', icon: 'building' },
  { id: 'catering', label: 'Catering & Beverages', icon: 'utensils' },
  { id: 'photography', label: 'Photography', icon: 'camera' },
  { id: 'videography', label: 'Videography & Cinematography', icon: 'video' },
  { id: 'decoration', label: 'Floral & Event Decoration', icon: 'sparkles' },
  { id: 'dj_music', label: 'DJ, Live Band & Sound', icon: 'music' },
  { id: 'makeup_styling', label: 'Bridal & Groom Makeup', icon: 'heart' },
  { id: 'transportation', label: 'Luxury Cars & Guest Shuttles', icon: 'car' },
  { id: 'lighting', label: 'Architectural & Stage Lighting', icon: 'sun' },
  { id: 'invitations', label: 'Invitations & Stationery', icon: 'mail' },
  { id: 'security', label: 'Security & Bouncers', icon: 'shield' },
  { id: 'equipment_rental', label: 'Stages & Audio/Visual Rental', icon: 'tool' },
  { id: 'other', label: 'Specialty Services', icon: 'star' }
];

export const REQUIREMENT_PRIORITIES: { id: RequirementPriority; label: string; rank: number }[] = [
  { id: 'must_have', label: 'Must Have (Essential)', rank: 5 },
  { id: 'high', label: 'High Priority', rank: 4 },
  { id: 'medium', label: 'Medium Priority', rank: 3 },
  { id: 'low', label: 'Low Priority', rank: 2 },
  { id: 'optional', label: 'Optional / Nice to Have', rank: 1 }
];

export const DEFAULT_MATCHING_WEIGHTS = {
  quality: 0.25,
  priceFit: 0.25,
  relevance: 0.20,
  reliability: 0.15,
  logistics: 0.10,
  inclusions: 0.05
};

/**
 * Explicit state machine transitions for Bookings
 */
export const LEGAL_BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  draft: ['request_submitted', 'cancelled'],
  request_submitted: ['vendor_reviewing', 'quotation_received', 'declined', 'expired', 'cancelled'],
  vendor_reviewing: ['quotation_received', 'declined', 'negotiation', 'cancelled'],
  quotation_received: ['negotiation', 'accepted_awaiting_conditions', 'declined', 'expired', 'cancelled'],
  negotiation: ['quotation_received', 'accepted_awaiting_conditions', 'declined', 'cancelled'],
  accepted_awaiting_conditions: ['temporarily_held', 'confirmed', 'declined', 'cancelled'],
  temporarily_held: ['confirmed', 'expired', 'cancelled'],
  confirmed: ['in_progress', 'cancellation_requested', 'cancelled', 'completed'],
  in_progress: ['completed', 'disputed'],
  completed: ['disputed'],
  declined: [],
  expired: ['request_submitted'], // may be re-initiated
  cancellation_requested: ['cancelled', 'disputed', 'confirmed'],
  cancelled: ['refund_pending', 'refunded'],
  disputed: ['refund_pending', 'refunded', 'completed'],
  refund_pending: ['refunded'],
  refunded: []
};

/**
 * Roles permitted to trigger specific transitions
 */
export const TRANSITION_ACTOR_ROLES: Record<string, string[]> = {
  'draft->request_submitted': ['individual_organizer', 'professional_planner'],
  'request_submitted->vendor_reviewing': ['vendor'],
  'request_submitted->quotation_received': ['vendor'],
  'request_submitted->declined': ['vendor'],
  'vendor_reviewing->quotation_received': ['vendor'],
  'vendor_reviewing->declined': ['vendor'],
  'quotation_received->accepted_awaiting_conditions': ['individual_organizer', 'professional_planner'],
  'quotation_received->negotiation': ['individual_organizer', 'professional_planner', 'vendor'],
  'quotation_received->declined': ['individual_organizer', 'professional_planner', 'vendor'],
  'negotiation->quotation_received': ['vendor'],
  'negotiation->accepted_awaiting_conditions': ['individual_organizer', 'professional_planner'],
  'negotiation->declined': ['individual_organizer', 'professional_planner', 'vendor'],
  'accepted_awaiting_conditions->temporarily_held': ['vendor', 'system'],
  'accepted_awaiting_conditions->confirmed': ['individual_organizer', 'professional_planner', 'system'],
  'temporarily_held->confirmed': ['individual_organizer', 'professional_planner'],
  'confirmed->cancellation_requested': ['individual_organizer', 'professional_planner'],
  'confirmed->cancelled': ['individual_organizer', 'professional_planner', 'vendor', 'admin'],
  'cancellation_requested->cancelled': ['vendor', 'admin'],
  'confirmed->in_progress': ['system', 'vendor', 'individual_organizer', 'professional_planner'],
  'confirmed->completed': ['vendor', 'individual_organizer', 'professional_planner'],
  'in_progress->completed': ['vendor', 'individual_organizer', 'professional_planner']
};
