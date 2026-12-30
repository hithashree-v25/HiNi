import { BudgetSummary } from '../types/index.js';
import { MINOR_UNIT_MULTIPLIER } from '../constants/index.js';

/**
 * Exact integer conversions to avoid floating point inaccuracies
 */
export function toMinorUnits(amount: number): number {
  return Math.round(amount * MINOR_UNIT_MULTIPLIER);
}

export function toMajorUnits(minorAmount: number): number {
  return minorAmount / MINOR_UNIT_MULTIPLIER;
}

/**
 * Format currency with Indian grouping or standard international grouping
 */
export function formatCurrency(minorAmount: number, currency = 'INR'): string {
  const major = toMajorUnits(minorAmount);
  if (currency === 'INR') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(major);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0
  }).format(major);
}

export interface FinancialCalculationParams {
  totalBudgetMinor: number;
  plannedAllocationsMinor?: number;
  confirmedCommitmentsMinor: number;
  pendingExposureMinor?: number;
  amountPaidMinor: number;
  refundsMinor?: number;
  cancellationFeesMinor?: number;
  contingencyReserveMinor?: number;
  currency?: string;
}

/**
 * Authoritative budget calculation logic:
 * Available = total budget minus active confirmed commitments, protected pending exposure, and other active committed expenses.
 * Never double-counts a deposit or subtracts a payment twice.
 */
export function calculateBudgetSummary(params: FinancialCalculationParams): BudgetSummary {
  const totalBudgetMinor = Math.max(0, Math.round(params.totalBudgetMinor));
  const plannedAllocationsMinor = Math.max(0, Math.round(params.plannedAllocationsMinor || 0));
  const confirmedCommitmentsMinor = Math.max(0, Math.round(params.confirmedCommitmentsMinor));
  const pendingExposureMinor = Math.max(0, Math.round(params.pendingExposureMinor || 0));
  const amountPaidMinor = Math.max(0, Math.round(params.amountPaidMinor));
  const refundsMinor = Math.max(0, Math.round(params.refundsMinor || 0));
  const cancellationFeesMinor = Math.max(0, Math.round(params.cancellationFeesMinor || 0));
  const contingencyReserveMinor = Math.max(0, Math.round(params.contingencyReserveMinor || 0));
  const currency = params.currency || 'INR';

  // Outstanding balance on confirmed commitments = Total confirmed commitment minus actual net amount paid towards it
  const netPaidForCommitments = Math.max(0, amountPaidMinor - refundsMinor);
  const outstandingCommittedBalanceMinor = Math.max(0, confirmedCommitmentsMinor - netPaidForCommitments);

  // Available budget = Total Budget - Confirmed Commitments - Pending Exposure - Contingency Reserve + Net Refunds - Cancellation Fees
  const availableBudgetMinor =
    totalBudgetMinor -
    confirmedCommitmentsMinor -
    pendingExposureMinor -
    contingencyReserveMinor +
    refundsMinor -
    cancellationFeesMinor;

  const isOverBudget = confirmedCommitmentsMinor + pendingExposureMinor > totalBudgetMinor;

  return {
    totalBudgetMinor,
    plannedAllocationsMinor,
    confirmedCommitmentsMinor,
    pendingExposureMinor,
    amountPaidMinor,
    outstandingCommittedBalanceMinor,
    refundsMinor,
    cancellationFeesMinor,
    contingencyReserveMinor,
    availableBudgetMinor,
    isOverBudget,
    currency
  };
}
