import {
  ServiceCategory,
  AvailabilityStatus,
  VendorMatchScore
} from '../types/index.js';
import { DEFAULT_MATCHING_WEIGHTS } from '../constants/index.js';
import { formatCurrency } from './financial.js';

export interface VendorCandidate {
  vendorId: string;
  vendorName: string;
  serviceCategories: ServiceCategory[];
  cities: string[];
  serviceRadiusKm?: number;
  rating: number; // 0 to 5
  reviewCount: number;
  isVerified: boolean;
  status: 'active' | 'pending' | 'suspended';
  package?: {
    packageId: string;
    packageName: string;
    serviceCategory: ServiceCategory;
    priceMinor: number;
    maxCapacity?: number;
    inclusions: string[];
  };
  availabilityStatus: AvailabilityStatus;
}

export interface MatchingRequirementInput {
  serviceCategory: ServiceCategory;
  city: string;
  maxBudgetMinor: number;
  requiredCapacity?: number;
  eventDate?: Date | string;
}

/**
 * Executes hard eligibility filtering followed by weighted multi-criteria ranking.
 * Unknown availability is NEVER presented as confirmed available.
 */
export function evaluateVendorCandidate(
  candidate: VendorCandidate,
  req: MatchingRequirementInput,
  weights = DEFAULT_MATCHING_WEIGHTS
): VendorMatchScore {
  const reasons: string[] = [];
  const pkg = candidate.package;

  // 1. Hard Eligibility Filters
  if (candidate.status !== 'active') {
    return createDisqualifiedScore(candidate, 'Vendor is currently inactive or under review');
  }

  if (!candidate.serviceCategories.includes(req.serviceCategory)) {
    return createDisqualifiedScore(candidate, `Vendor does not provide ${req.serviceCategory} services`);
  }

  // City match (case-insensitive)
  const servesCity = candidate.cities.some(
    c => c.toLowerCase() === req.city.toLowerCase() || c.toLowerCase() === 'all'
  );
  if (!servesCity) {
    return createDisqualifiedScore(candidate, `Vendor does not serve ${req.city}`);
  }

  // Availability check: Confirmed unavailable or held slot disqualifies
  if (candidate.availabilityStatus === 'confirmed_unavailable') {
    return createDisqualifiedScore(candidate, 'Vendor is confirmed unavailable on the requested date');
  }
  if (candidate.availabilityStatus === 'temporarily_held') {
    return createDisqualifiedScore(candidate, 'Vendor date is currently on temporary hold for another booking');
  }

  // Package check
  if (!pkg) {
    return createDisqualifiedScore(candidate, 'No packages configured for this category');
  }

  // Budget cap check: Mandatory hard limit
  if (pkg.priceMinor > req.maxBudgetMinor) {
    return createDisqualifiedScore(
      candidate,
      `Package price (${formatCurrency(pkg.priceMinor)}) exceeds your max budget of ${formatCurrency(req.maxBudgetMinor)}`
    );
  }

  // Capacity check
  if (req.requiredCapacity && pkg.maxCapacity && pkg.maxCapacity < req.requiredCapacity) {
    return createDisqualifiedScore(
      candidate,
      `Package capacity (${pkg.maxCapacity} guests) is below your requirement of ${req.requiredCapacity} guests`
    );
  }

  // 2. Scoring & Normalized Weighting
  // Quality (0 - 100)
  const quality = Math.min(100, Math.max(0, (candidate.rating / 5) * 100));
  if (candidate.rating >= 4.5) {
    reasons.push(`Top rated (${candidate.rating.toFixed(1)}★) with strong client satisfaction`);
  }

  // Price fit (0 - 100): Optimal score when price is well within budget
  const priceRatio = pkg.priceMinor / req.maxBudgetMinor;
  // If price is 50%-85% of budget, that's a sweet spot (100). If very cheap or close to max, slight taper.
  let priceFit = 100;
  if (priceRatio > 0.9) {
    priceFit = 85;
  } else if (priceRatio < 0.3) {
    priceFit = 80; // too cheap might indicate lower tier
  } else {
    priceFit = 95;
  }
  reasons.push(`Priced at ${formatCurrency(pkg.priceMinor)} — within your ${formatCurrency(req.maxBudgetMinor)} limit`);

  // Relevance (0 - 100)
  const relevance = 90;
  reasons.push(`Specialized in ${req.serviceCategory} services`);

  // Reliability (0 - 100)
  let reliability = 70;
  if (candidate.isVerified) {
    reliability += 20;
    reasons.push('Verified HiNi Pro Partner with authenticated credentials');
  }
  if (candidate.reviewCount >= 10) {
    reliability += 10;
  }

  // Logistics (0 - 100)
  const logistics = 90;
  reasons.push(`Direct local service in ${req.city}`);

  // Inclusions (0 - 100)
  const inclusionsScore = Math.min(100, (pkg.inclusions.length / 5) * 100);
  if (pkg.inclusions.length > 0) {
    reasons.push(`Includes ${pkg.inclusions.length} core service components`);
  }

  // Availability honesty:
  if (candidate.availabilityStatus === 'available') {
    reasons.push('Directly confirmed available for your date');
  } else if (candidate.availabilityStatus === 'unknown') {
    reasons.push('Availability status pending vendor confirmation');
  }

  const totalScore = Math.round(
    quality * weights.quality +
    priceFit * weights.priceFit +
    relevance * weights.relevance +
    reliability * weights.reliability +
    logistics * weights.logistics +
    inclusionsScore * weights.inclusions
  );

  return {
    vendorId: candidate.vendorId,
    vendorName: candidate.vendorName,
    serviceCategory: req.serviceCategory,
    packageId: pkg.packageId,
    packageName: pkg.packageName,
    priceMinor: pkg.priceMinor,
    totalScore,
    subScores: {
      quality: Math.round(quality),
      priceFit: Math.round(priceFit),
      relevance: Math.round(relevance),
      reliability: Math.round(reliability),
      logistics: Math.round(logistics),
      inclusions: Math.round(inclusionsScore)
    },
    reasons,
    eligibilityPassed: true,
    availabilityStatus: candidate.availabilityStatus
  };
}

function createDisqualifiedScore(candidate: VendorCandidate, reason: string): VendorMatchScore {
  return {
    vendorId: candidate.vendorId,
    vendorName: candidate.vendorName,
    serviceCategory: candidate.package?.serviceCategory || 'other',
    packageId: candidate.package?.packageId,
    packageName: candidate.package?.packageName,
    priceMinor: candidate.package?.priceMinor || 0,
    totalScore: 0,
    subScores: {
      quality: 0,
      priceFit: 0,
      relevance: 0,
      reliability: 0,
      logistics: 0,
      inclusions: 0
    },
    reasons: [],
    eligibilityPassed: false,
    disqualificationReason: reason,
    availabilityStatus: candidate.availabilityStatus
  };
}
