import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(60),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['individual_organizer', 'professional_planner', 'vendor']).default('individual_organizer'),
  phone: z.string().optional()
});

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required')
});

export const eventSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(100),
  category: z.enum([
    'wedding',
    'birthday',
    'corporate',
    'anniversary',
    'festival',
    'engagement',
    'baby_shower',
    'workshop',
    'other'
  ]),
  description: z.string().max(1000).optional().default(''),
  date: z.string().or(z.date()),
  endDate: z.string().or(z.date()).optional(),
  timezone: z.string().default('Asia/Kolkata'),
  location: z.object({
    venue: z.string().optional().default(''),
    address: z.string().optional().default(''),
    city: z.string().min(2, 'City is required'),
    state: z.string().optional().default(''),
    postalCode: z.string().optional().default(''),
    country: z.string().optional().default('India')
  }),
  budgetMinor: z.number().int().nonnegative('Budget must be a non-negative integer in minor units'),
  currency: z.string().default('INR'),
  guestCount: z.number().int().min(1, 'Guest count must be at least 1').max(100000).default(50),
  clientId: z.string().optional(),
  isTemplate: z.boolean().optional().default(false),
  templateName: z.string().max(100).optional()
}).refine(
  data => {
    if (!data.endDate) return true;
    return new Date(data.endDate).getTime() >= new Date(data.date).getTime();
  },
  { message: 'End date must be on or after the event start date', path: ['endDate'] }
);

export const requirementSchema = z.object({
  eventId: z.string().min(1, 'Event ID is required'),
  serviceCategory: z.enum([
    'venue',
    'catering',
    'photography',
    'videography',
    'decoration',
    'dj_music',
    'makeup_styling',
    'transportation',
    'lighting',
    'invitations',
    'security',
    'equipment_rental',
    'other'
  ]),
  title: z.string().min(3).max(100),
  description: z.string().max(1000).optional().default(''),
  priority: z.enum(['must_have', 'high', 'medium', 'low', 'optional']).default('high'),
  isEssential: z.boolean().default(true),
  minBudgetMinor: z.number().int().nonnegative().default(0),
  maxBudgetMinor: z.number().int().positive('Max budget must be greater than zero'),
  estimatedCostMinor: z.number().int().nonnegative().default(0),
  requiredCapacity: z.number().int().nonnegative().optional(),
  requiredDate: z.string().or(z.date()).optional(),
  deadline: z.string().or(z.date()).optional(),
  notes: z.string().max(500).optional().default('')
});

export const vendorPackageSchema = z.object({
  name: z.string().min(3).max(100),
  serviceCategory: z.string(),
  description: z.string().max(1000).default(''),
  priceMinor: z.number().int().positive('Price must be greater than zero'),
  taxRateBps: z.number().int().nonnegative().default(1800), // 18% GST = 1800 bps
  inclusions: z.array(z.string()).default([]),
  exclusions: z.array(z.string()).default([]),
  maxCapacity: z.number().int().nonnegative().optional(),
  travelChargesMinor: z.number().int().nonnegative().default(0),
  terms: z.string().default(''),
  cancellationPolicy: z.string().default('Standard 7-day cancellation with 80% refund')
});

export const bookingRequestSchema = z.object({
  eventId: z.string().min(1, 'Event ID is required'),
  requirementId: z.string().min(1, 'Requirement ID is required'),
  vendorId: z.string().min(1, 'Vendor ID is required'),
  packageId: z.string().min(1, 'Package ID is required'),
  eventDate: z.string().or(z.date()),
  clientNotes: z.string().max(1000).optional().default('')
});

export const quotationSubmitSchema = z.object({
  totalAmountMinor: z.number().int().positive(),
  depositAmountMinor: z.number().int().nonnegative(),
  taxRateBps: z.number().int().nonnegative().default(1800),
  breakdown: z.array(
    z.object({
      label: z.string(),
      amountMinor: z.number().int().nonnegative()
    })
  ).default([]),
  validUntil: z.string().or(z.date()),
  vendorNotes: z.string().optional().default('')
});

export const taskSchema = z.object({
  eventId: z.string().min(1, 'Event ID is required'),
  title: z.string().min(3).max(150),
  description: z.string().max(1000).optional().default(''),
  dueDate: z.string().or(z.date()).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  dependencies: z.array(z.string()).default([]),
  linkedRequirementId: z.string().optional(),
  linkedBookingId: z.string().optional(),
  assignedToUserId: z.string().optional()
});

export const guestRsvpSchema = z.object({
  rsvpStatus: z.enum(['attending', 'declined', 'tentative']),
  attendeeCount: z.number().int().min(1).max(20).default(1),
  dietaryRequirements: z.string().max(200).optional().default(''),
  accessibilityNeeds: z.string().max(200).optional().default(''),
  notes: z.string().max(500).optional().default('')
});
