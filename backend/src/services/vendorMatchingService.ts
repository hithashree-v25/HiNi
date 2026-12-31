import mongoose from 'mongoose';
import { Vendor } from '../models/Vendor.js';
import { VendorPackage } from '../models/VendorPackage.js';
import { VendorAvailability } from '../models/VendorAvailability.js';
import { Booking } from '../models/Booking.js';
import { EventRequirement } from '../models/EventRequirement.js';
import {
  evaluateVendorCandidate,
  VendorCandidate,
  VendorMatchScore,
  ServiceCategory,
  AvailabilityStatus
} from '@hini/shared';

export class VendorMatchingService {
  /**
   * Discovers and ranks eligible vendors for an event requirement
   */
  public async matchVendorsForRequirement(
    requirementId: string | mongoose.Types.ObjectId,
    city: string,
    eventDate: Date
  ): Promise<VendorMatchScore[]> {
    const requirement = await EventRequirement.findById(requirementId);
    if (!requirement) {
      throw new Error('Requirement not found');
    }

    // Find active vendors matching service category
    const vendors = await Vendor.find({
      status: 'active',
      serviceCategories: requirement.serviceCategory
    });

    const results: VendorMatchScore[] = [];

    for (const vendor of vendors) {
      // Find suitable active package within this category
      const packages = await VendorPackage.find({
        vendorId: vendor._id,
        serviceCategory: requirement.serviceCategory,
        isActive: true
      }).sort({ priceMinor: 1 });

      if (packages.length === 0) continue;

      // Select the package closest to requirement budget cap without exceeding, or the most affordable
      let bestPkg = packages[0];
      for (const pkg of packages) {
        if (pkg.priceMinor <= requirement.maxBudgetMinor) {
          bestPkg = pkg;
        }
      }

      // Check explicit vendor availability on eventDate AND active overlapping bookings
      const dateStart = new Date(eventDate);
      dateStart.setHours(0, 0, 0, 0);
      const dateEnd = new Date(dateStart);
      dateEnd.setDate(dateEnd.getDate() + 1);

      const [availability, activeBooking] = await Promise.all([
        VendorAvailability.findOne({
          vendorId: vendor._id,
          date: dateStart
        }),
        Booking.findOne({
          vendorId: vendor._id,
          eventDate: { $gte: dateStart, $lt: dateEnd },
          status: { $in: ['confirmed', 'in_progress', 'temporarily_held'] }
        })
      ]);

      let availabilityStatus: AvailabilityStatus = 'unknown';
      if (activeBooking) {
        availabilityStatus = activeBooking.status === 'temporarily_held'
          ? 'temporarily_held'
          : 'confirmed_unavailable';
      } else if (availability) {
        availabilityStatus = availability.status;
      }

      const candidate: VendorCandidate = {
        vendorId: vendor._id.toString(),
        vendorName: vendor.businessName,
        serviceCategories: vendor.serviceCategories as ServiceCategory[],
        cities: vendor.cities,
        serviceRadiusKm: vendor.serviceRadiusKm,
        rating: vendor.rating,
        reviewCount: vendor.reviewCount,
        isVerified: vendor.isVerified,
        status: vendor.status,
        package: {
          packageId: bestPkg._id.toString(),
          packageName: bestPkg.name,
          serviceCategory: bestPkg.serviceCategory as ServiceCategory,
          priceMinor: bestPkg.priceMinor,
          maxCapacity: bestPkg.maxCapacity,
          inclusions: bestPkg.inclusions
        },
        availabilityStatus
      };

      const score = evaluateVendorCandidate(candidate, {
        serviceCategory: requirement.serviceCategory,
        city,
        maxBudgetMinor: requirement.maxBudgetMinor,
        requiredCapacity: requirement.requiredCapacity,
        eventDate
      });

      // Include all candidates with their pass/fail status so UI can explain disqualifications if none pass
      results.push(score);
    }

    // Sort by: Passed eligibility first, then by total score descending
    results.sort((a, b) => {
      if (a.eligibilityPassed && !b.eligibilityPassed) return -1;
      if (!a.eligibilityPassed && b.eligibilityPassed) return 1;
      return b.totalScore - a.totalScore;
    });

    return results;
  }
}

export const vendorMatchingService = new VendorMatchingService();
