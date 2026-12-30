import { BookingStatus, UserRole } from '../types/index.js';
import { LEGAL_BOOKING_TRANSITIONS, TRANSITION_ACTOR_ROLES } from '../constants/index.js';

export interface StateTransitionValidationResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Validates whether a booking state transition is legal according to the state machine
 * and whether the requesting actor is authorized to perform it.
 */
export function validateBookingTransition(
  currentStatus: BookingStatus,
  targetStatus: BookingStatus,
  actorRole: UserRole | 'admin' | 'system'
): StateTransitionValidationResult {
  // Check if identical
  if (currentStatus === targetStatus) {
    return { allowed: false, reason: `Booking is already in '${currentStatus}' state` };
  }

  // Check state machine edge
  const legalNextStates = LEGAL_BOOKING_TRANSITIONS[currentStatus] || [];
  if (!legalNextStates.includes(targetStatus)) {
    return {
      allowed: false,
      reason: `Illegal state transition from '${currentStatus}' to '${targetStatus}'. Allowed next states: ${legalNextStates.join(', ') || 'none'}`
    };
  }

  // Check role authorization for the edge
  const transitionKey = `${currentStatus}->${targetStatus}`;
  const allowedRoles = TRANSITION_ACTOR_ROLES[transitionKey];

  if (allowedRoles && !allowedRoles.includes(actorRole) && actorRole !== 'admin' && actorRole !== 'system') {
    return {
      allowed: false,
      reason: `Actor role '${actorRole}' is not permitted to perform transition '${transitionKey}'`
    };
  }

  return { allowed: true };
}
