import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { connectDB } from '../config/db.js';
import { config } from '../config/env.js';
import {
  User,
  Organization,
  OrganizationMembership,
  Client,
  Event,
  EventRequirement,
  Vendor,
  VendorPackage,
  VendorService,
  VendorAvailability,
  Booking,
  BookingStatusHistory,
  BudgetAllocation,
  BudgetLedgerEntry,
  Payment,
  Task,
  Guest,
  RSVP,
  Notification
} from '../models/index.js';

export async function runSeed() {
  if (config.nodeEnv === 'production' && process.env.ALLOW_PROD_SEED !== 'true') {
    throw new Error('Safety protection: Production seeding requires ALLOW_PROD_SEED=true environment override.');
  }

  await connectDB();
  console.log('🌱 Starting idempotent seed process for NiHi platform...\n');

  const salt = await bcrypt.genSalt(10);
  const commonPasswordHash = await bcrypt.hash('Password123!', salt);

  // 1. Seed Users (Deterministic Upsert)
  const organizer = await User.findOneAndUpdate(
    { email: 'organizer@nihi.com' },
    {
      $set: {
        name: 'Aditi Rao',
        passwordHash: commonPasswordHash,
        role: 'individual_organizer',
        phone: '+91 98765 43210',
        status: 'active'
      }
    },
    { upsert: true, new: true }
  );

  const planner = await User.findOneAndUpdate(
    { email: 'planner@nihi.com' },
    {
      $set: {
        name: 'Vikramaditya Oberoi',
        passwordHash: commonPasswordHash,
        role: 'professional_planner',
        phone: '+91 98450 11223',
        status: 'active'
      }
    },
    { upsert: true, new: true }
  );

  const guestUser = await User.findOneAndUpdate(
    { email: 'guest@nihi.com' },
    {
      $set: {
        name: 'Rohan Verma',
        passwordHash: commonPasswordHash,
        role: 'guest',
        phone: '+91 99001 88776',
        status: 'active'
      }
    },
    { upsert: true, new: true }
  );

  // 2. Planner Organization & Client
  const organization = await Organization.findOneAndUpdate(
    { slug: 'elite-event-artisans' },
    {
      $set: {
        name: 'Elite Event Artisans',
        ownerId: planner._id,
        plan: 'enterprise'
      }
    },
    { upsert: true, new: true }
  );

  planner.activeOrganizationId = organization._id;
  await planner.save();

  await OrganizationMembership.findOneAndUpdate(
    { organizationId: organization._id, userId: planner._id },
    { $set: { role: 'owner' } },
    { upsert: true }
  );

  const client = await Client.findOneAndUpdate(
    { organizationId: organization._id, email: 'priya.sharma@example.com' },
    {
      $set: {
        name: 'Priya Sharma',
        phone: '+91 91234 56789',
        notes: 'Corporate client managing TechVistara series.',
        address: 'Indiranagar, Bengaluru'
      }
    },
    { upsert: true, new: true }
  );

  // 3. Exactly Eight Designated Vendors & Packages
  const vendorConfigs = [
    {
      email: 'catering@saffronroyal.com',
      businessName: 'Saffron Royal Catering',
      contactName: 'Chef Sanjeev Mehra',
      categories: ['catering'],
      cities: ['Bengaluru', 'Mysuru'],
      rating: 4.9,
      reviewCount: 52,
      packages: [
        {
          name: 'Royal Heritage Feast (Buffet)',
          category: 'catering',
          priceMinor: 25000000, // ₹2,50,000
          capacity: 300,
          inclusions: ['4 Welcome Drinks', '6 Starters (3 Veg, 3 Non-Veg)', '8 Main Courses', '4 Desserts', 'Full Waitstaff']
        }
      ]
    },
    {
      email: 'studio@lumiere.com',
      businessName: 'Lumière Wedding Studios',
      contactName: 'Karan Malhotra',
      categories: ['photography'],
      cities: ['Bengaluru', 'Chennai'],
      rating: 4.8,
      reviewCount: 38,
      packages: [
        {
          name: 'Cinematic Grandeur Photography',
          category: 'photography',
          priceMinor: 12000000, // ₹1,20,000
          capacity: 500,
          inclusions: ['Traditional & Candid Coverage', 'Drone Footage', '500 Processed Photos', 'Premium Leather Album', 'Highlight Teaser Reel']
        }
      ]
    },
    {
      email: 'styling@petalsdrapes.com',
      businessName: 'Petals & Drapes Event Styling',
      contactName: 'Sunita Reddy',
      categories: ['decoration'],
      cities: ['Bengaluru'],
      rating: 4.7,
      reviewCount: 29,
      packages: [
        {
          name: 'Enchanted Floral Dreamscape',
          category: 'decoration',
          priceMinor: 18000000, // ₹1,80,000
          capacity: 400,
          inclusions: ['Exotic Fresh Flower Entrance Arch', 'Stage Floral Backdrop', 'Dining Table Centerpieces', 'Mood Lighting Integration']
        }
      ]
    },
    {
      email: 'events@grandheritage.com',
      businessName: 'The Grand Heritage Ballroom',
      contactName: 'Raghavendra Rao',
      categories: ['venue'],
      cities: ['Bengaluru'],
      rating: 4.9,
      reviewCount: 65,
      packages: [
        {
          name: 'Imperial Ballroom & Lawns',
          category: 'venue',
          priceMinor: 40000000, // ₹4,00,000
          capacity: 450,
          inclusions: ['Air-Conditioned Grand Hall', 'Manicured Lawn Access', '2 Luxury Green Rooms', 'Backup Generator 100kVA', 'Valet Parking for 150 Cars']
        }
      ]
    },
    {
      email: 'dj@soundwave.com',
      businessName: 'SoundWave Entertainment & DJs',
      contactName: 'DJ Arjun & Crew',
      categories: ['dj_music'],
      cities: ['Bengaluru'],
      rating: 4.6,
      reviewCount: 22,
      packages: [
        {
          name: 'Bespoke DJ & Live Dhol Ensemble',
          category: 'dj_music',
          priceMinor: 5500000, // ₹55,000
          capacity: 350,
          inclusions: ['Pioneer DJ Console', 'JBL Line Array Speakers', '2 Live Punjabi Dhol Artists', 'Wireless Microphones']
        }
      ]
    },
    {
      email: 'glam@ananyamakeup.com',
      businessName: 'Glamour Artistry by Ananya',
      contactName: 'Ananya Sen',
      categories: ['makeup_styling'],
      cities: ['Bengaluru'],
      rating: 4.8,
      reviewCount: 41,
      packages: [
        {
          name: 'HD Bridal & Sangeet Glow',
          category: 'makeup_styling',
          priceMinor: 3500000, // ₹35,000
          capacity: 5,
          inclusions: ['Airbrush Makeup', 'Hairstyling & Saree Draping', 'Jewelry Setting', 'Touchup Kit Included']
        }
      ]
    },
    {
      email: 'fleet@royalelite.com',
      businessName: 'Royal Elite Chauffeurs & Fleet',
      contactName: 'Gaurav Gill',
      categories: ['transportation'],
      cities: ['Bengaluru'],
      rating: 4.7,
      reviewCount: 19,
      packages: [
        {
          name: 'Luxury Vintage & VIP Escort',
          category: 'transportation',
          priceMinor: 4500000, // ₹45,000
          capacity: 25,
          inclusions: ['1 Vintage Bridal Car with Floral Decor', '2 Mercedes-Benz E-Class sedans', 'Professional Chauffeurs in Uniform']
        }
      ]
    },
    {
      email: 'rentals@stagecraft.com',
      businessName: 'StageCraft Audiovisual & Lighting',
      contactName: 'Manoj Pillai',
      categories: ['equipment_rental', 'lighting'],
      cities: ['Bengaluru'],
      rating: 4.8,
      reviewCount: 34,
      packages: [
        {
          name: 'Intelligent Concert Lighting & LED Wall',
          category: 'equipment_rental',
          priceMinor: 9500000, // ₹95,000
          capacity: 500,
          inclusions: ['16x9 ft P3 LED Video Wall', '12 Moving Head Sharpy Lights', 'Haze Smoke Machine', 'Stage Sound Technician']
        }
      ]
    }
  ];

  const seededVendors: any[] = [];
  const seededPackages: any[] = [];

  for (const vConfig of vendorConfigs) {
    const vUser = await User.findOneAndUpdate(
      { email: vConfig.email },
      {
        $set: {
          name: vConfig.contactName,
          passwordHash: commonPasswordHash,
          role: 'vendor',
          status: 'active'
        }
      },
      { upsert: true, new: true }
    );

    const vendor = await Vendor.findOneAndUpdate(
      { userId: vUser._id },
      {
        $set: {
          businessName: vConfig.businessName,
          slug: vConfig.businessName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
          contactName: vConfig.contactName,
          phone: '+91 98888 77766',
          email: vConfig.email,
          description: `Premier ${vConfig.categories.join(', ')} vendor providing exquisite event services.`,
          serviceCategories: vConfig.categories,
          cities: vConfig.cities,
          rating: vConfig.rating,
          reviewCount: vConfig.reviewCount,
          isVerified: true,
          minPriceMinor: vConfig.packages[0].priceMinor,
          status: 'active'
        }
      },
      { upsert: true, new: true }
    );
    seededVendors.push(vendor);

    for (const p of vConfig.packages) {
      const pkg = await VendorPackage.findOneAndUpdate(
        { vendorId: vendor._id, name: p.name },
        {
          $set: {
            serviceCategory: p.category,
            description: `Complete ${p.name} designed to deliver flawless experiences.`,
            priceMinor: p.priceMinor,
            taxRateBps: 1800,
            inclusions: p.inclusions,
            exclusions: ['Personal expenses', 'Gratuity'],
            maxCapacity: p.capacity,
            isActive: true
          }
        },
        { upsert: true, new: true }
      );
      seededPackages.push(pkg);
    }
  }

  // 4. Exactly Three Designated Sample Events
  const weddingDate = new Date();
  weddingDate.setDate(weddingDate.getDate() + 30);
  weddingDate.setHours(10, 0, 0, 0);

  const birthdayDate = new Date();
  birthdayDate.setDate(birthdayDate.getDate() + 14);
  birthdayDate.setHours(17, 0, 0, 0);

  const corporateDate = new Date();
  corporateDate.setDate(corporateDate.getDate() + 45);
  corporateDate.setHours(9, 0, 0, 0);

  // Event 1: Wedding
  const weddingEvent = await Event.findOneAndUpdate(
    { title: "Aarav & Meera's Royal Wedding" },
    {
      $set: {
        category: 'wedding',
        description: 'A grand traditional South Indian wedding ceremony followed by a celebratory reception.',
        date: weddingDate,
        budgetMinor: 150000000, // ₹15,00,000
        currency: 'INR',
        guestCount: 250,
        status: 'active',
        location: {
          venue: 'The Grand Heritage Ballroom',
          address: 'Outer Ring Road, Bellandur',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560103'
        },
        ownerId: organizer._id
      }
    },
    { upsert: true, new: true }
  );

  // Event 2: Birthday
  const birthdayEvent = await Event.findOneAndUpdate(
    { title: "Reyansh's 5th Superhero Birthday" },
    {
      $set: {
        category: 'birthday',
        description: 'Avengers themed birthday party with games, magic show, and custom dessert table.',
        date: birthdayDate,
        budgetMinor: 15000000, // ₹1,50,000
        currency: 'INR',
        guestCount: 40,
        status: 'planning',
        location: {
          venue: 'Clubhouse Banquet Hall',
          address: 'HSR Layout Sector 2',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560102'
        },
        ownerId: organizer._id
      }
    },
    { upsert: true, new: true }
  );

  // Event 3: Corporate Summit (Managed by Professional Planner)
  const corporateEvent = await Event.findOneAndUpdate(
    { title: 'TechVistara Annual Summit 2026' },
    {
      $set: {
        category: 'corporate',
        description: 'Flagship enterprise technology keynote, product launches, and networking gala dinner.',
        date: corporateDate,
        budgetMinor: 80000000, // ₹8,00,000
        currency: 'INR',
        guestCount: 150,
        status: 'active',
        location: {
          venue: 'Convention Center, Whitefield',
          address: 'ITPB Road, Whitefield',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560066'
        },
        ownerId: planner._id,
        organizationId: organization._id,
        clientId: client._id
      }
    },
    { upsert: true, new: true }
  );

  // 5. Seed Requirements & Budget Allocations for Wedding Event
  const venueReq = await EventRequirement.findOneAndUpdate(
    { eventId: weddingEvent._id, serviceCategory: 'venue' },
    {
      $set: {
        title: 'Heritage Ballroom & Lawn Space',
        description: 'Accommodating 250 guests with lawn access and parking.',
        priority: 'must_have',
        isEssential: true,
        minBudgetMinor: 30000000,
        maxBudgetMinor: 45000000,
        status: 'booked'
      }
    },
    { upsert: true, new: true }
  );

  const cateringReq = await EventRequirement.findOneAndUpdate(
    { eventId: weddingEvent._id, serviceCategory: 'catering' },
    {
      $set: {
        title: 'Authentic Traditional Vegetarian & Non-Veg Feast',
        description: 'Welcome drinks, live counters, and sit-down lunch.',
        priority: 'must_have',
        isEssential: true,
        minBudgetMinor: 20000000,
        maxBudgetMinor: 30000000,
        status: 'booked'
      }
    },
    { upsert: true, new: true }
  );

  const photoReq = await EventRequirement.findOneAndUpdate(
    { eventId: weddingEvent._id, serviceCategory: 'photography' },
    {
      $set: {
        title: 'Candid & Drone Wedding Photography',
        description: 'Full day coverage with teaser reel.',
        priority: 'high',
        isEssential: true,
        minBudgetMinor: 10000000,
        maxBudgetMinor: 15000000,
        status: 'open'
      }
    },
    { upsert: true, new: true }
  );

  // Allocations for Event 1
  await BudgetAllocation.findOneAndUpdate(
    { eventId: weddingEvent._id, category: 'venue' },
    { $set: { allocatedAmountMinor: 40000000, notes: 'Allocated for Heritage Venue' } },
    { upsert: true }
  );
  await BudgetAllocation.findOneAndUpdate(
    { eventId: weddingEvent._id, category: 'catering' },
    { $set: { allocatedAmountMinor: 30000000, notes: 'Allocated for Royal Catering' } },
    { upsert: true }
  );
  await BudgetAllocation.findOneAndUpdate(
    { eventId: weddingEvent._id, category: 'photography' },
    { $set: { allocatedAmountMinor: 15000000, notes: 'Allocated for Photography & Drone' } },
    { upsert: true }
  );

  // 6. Confirmed Sample Bookings & Non-conflicting Availability
  const venueVendor = seededVendors.find(v => v.businessName === 'The Grand Heritage Ballroom')!;
  const venuePkg = seededPackages.find(p => p.name === 'Imperial Ballroom & Lawns')!;
  const cateringVendor = seededVendors.find(v => v.businessName === 'Saffron Royal Catering')!;
  const cateringPkg = seededPackages.find(p => p.name === 'Royal Heritage Feast (Buffet)')!;

  const venueBooking = await Booking.findOneAndUpdate(
    { eventId: weddingEvent._id, requirementId: venueReq._id },
    {
      $set: {
        vendorId: venueVendor._id,
        packageId: venuePkg._id,
        status: 'confirmed',
        totalAmountMinor: venuePkg.priceMinor, // ₹4,00,000
        depositAmountMinor: 10000000, // ₹1,00,000
        paidAmountMinor: 10000000,
        balanceAmountMinor: 30000000,
        currency: 'INR',
        eventDate: weddingDate,
        slot: 'full_day',
        confirmedAt: new Date()
      }
    },
    { upsert: true, new: true }
  );
  venueReq.assignedBookingId = venueBooking._id;
  await venueReq.save();

  // Availability slot for venue (confirmed unavailable locked by venueBooking)
  const slotDate = new Date(weddingDate);
  slotDate.setHours(0, 0, 0, 0);

  await VendorAvailability.findOneAndUpdate(
    { vendorId: venueVendor._id, date: slotDate, slot: 'full_day' },
    {
      $set: {
        status: 'confirmed_unavailable',
        lockedByBookingId: venueBooking._id
      }
    },
    { upsert: true }
  );

  // Catering Booking
  const cateringBooking = await Booking.findOneAndUpdate(
    { eventId: weddingEvent._id, requirementId: cateringReq._id },
    {
      $set: {
        vendorId: cateringVendor._id,
        packageId: cateringPkg._id,
        status: 'confirmed',
        totalAmountMinor: cateringPkg.priceMinor, // ₹2,50,000
        depositAmountMinor: 5000000, // ₹50,000
        paidAmountMinor: 5000000,
        balanceAmountMinor: 20000000,
        currency: 'INR',
        eventDate: weddingDate,
        slot: 'full_day',
        confirmedAt: new Date()
      }
    },
    { upsert: true, new: true }
  );
  cateringReq.assignedBookingId = cateringBooking._id;
  await cateringReq.save();

  // Availability slot for catering (confirmed unavailable)
  await VendorAvailability.findOneAndUpdate(
    { vendorId: cateringVendor._id, date: slotDate, slot: 'full_day' },
    {
      $set: {
        status: 'confirmed_unavailable',
        lockedByBookingId: cateringBooking._id
      }
    },
    { upsert: true }
  );

  // Set all other vendors as explicitly available on weddingDate
  for (const v of seededVendors) {
    if (v._id.toString() !== venueVendor._id.toString() && v._id.toString() !== cateringVendor._id.toString()) {
      await VendorAvailability.findOneAndUpdate(
        { vendorId: v._id, date: slotDate, slot: 'full_day' },
        { $set: { status: 'available' } },
        { upsert: true }
      );
    }
  }

  // 7. Seed Financial Ledger Entries (Deterministic Idempotency Keys)
  await BudgetLedgerEntry.findOneAndUpdate(
    { idempotencyKey: `seed_commit_${venueBooking._id}` },
    {
      $set: {
        eventId: weddingEvent._id,
        entryType: 'commitment_created',
        amountMinor: venueBooking.totalAmountMinor,
        bookingId: venueBooking._id,
        requirementId: venueReq._id,
        category: 'Venue & Banquet',
        description: 'Confirmed booking commitment for The Grand Heritage Ballroom',
        actorId: organizer._id
      }
    },
    { upsert: true }
  );

  await BudgetLedgerEntry.findOneAndUpdate(
    { idempotencyKey: `seed_pay_${venueBooking._id}` },
    {
      $set: {
        eventId: weddingEvent._id,
        entryType: 'payment_recorded',
        amountMinor: 10000000,
        bookingId: venueBooking._id,
        category: 'Venue Deposit',
        description: 'Deposit payment for Imperial Ballroom',
        actorId: organizer._id
      }
    },
    { upsert: true }
  );

  await BudgetLedgerEntry.findOneAndUpdate(
    { idempotencyKey: `seed_commit_${cateringBooking._id}` },
    {
      $set: {
        eventId: weddingEvent._id,
        entryType: 'commitment_created',
        amountMinor: cateringBooking.totalAmountMinor,
        bookingId: cateringBooking._id,
        requirementId: cateringReq._id,
        category: 'Catering',
        description: 'Confirmed booking commitment for Saffron Royal Catering',
        actorId: organizer._id
      }
    },
    { upsert: true }
  );

  // 8. Seed Sample Tasks
  await Task.findOneAndUpdate(
    { eventId: weddingEvent._id, title: 'Finalize seating layout with The Grand Heritage Ballroom' },
    {
      $set: {
        description: 'Coordinate VIP round-table placement and guest stage clearance.',
        priority: 'high',
        status: 'pending',
        dueDate: new Date(weddingDate.getTime() - 7 * 24 * 60 * 60 * 1000),
        linkedBookingId: venueBooking._id
      }
    },
    { upsert: true }
  );

  await Task.findOneAndUpdate(
    { eventId: weddingEvent._id, title: 'Menu food tasting with Saffron Royal Catering' },
    {
      $set: {
        description: 'Confirm spice levels and welcome mocktail selections.',
        priority: 'medium',
        status: 'completed',
        dueDate: new Date(weddingDate.getTime() - 15 * 24 * 60 * 60 * 1000),
        completedAt: new Date()
      }
    },
    { upsert: true }
  );

  // 9. Seed Sample Guests & RSVP Responses
  const sampleGuests = [
    {
      name: 'Rohan Verma',
      email: 'rohan.verma@example.com',
      phone: '+91 99001 88776',
      rsvpStatus: 'attending',
      attendeeCount: 2,
      dietaryRequirements: 'Vegetarian, Jain option preferred',
      checkedIn: true
    },
    {
      name: 'Ananya Deshmukh',
      email: 'ananya.d@example.com',
      phone: '+91 98111 22334',
      rsvpStatus: 'attending',
      attendeeCount: 1,
      dietaryRequirements: 'None',
      checkedIn: false
    },
    {
      name: 'Devendra Kulkarni',
      email: 'devendra.k@example.com',
      phone: '+91 97444 55667',
      rsvpStatus: 'pending',
      attendeeCount: 2,
      checkedIn: false
    }
  ];

  for (const g of sampleGuests) {
    const token = crypto.createHash('md5').update(`${weddingEvent._id}_${g.email}`).digest('hex');
    const guest = await Guest.findOneAndUpdate(
      { eventId: weddingEvent._id, email: g.email },
      {
        $set: {
          name: g.name,
          phone: g.phone,
          invitationToken: token,
          rsvpStatus: g.rsvpStatus,
          attendeeCount: g.attendeeCount,
          dietaryRequirements: g.dietaryRequirements || '',
          checkedIn: g.checkedIn,
          checkedInAt: g.checkedIn ? new Date() : undefined
        }
      },
      { upsert: true, new: true }
    );

    if (g.rsvpStatus === 'attending') {
      await RSVP.findOneAndUpdate(
        { guestId: guest._id },
        {
          $set: {
            eventId: weddingEvent._id,
            status: 'attending',
            guestCount: g.attendeeCount,
            dietaryRequirements: g.dietaryRequirements || ''
          }
        },
        { upsert: true }
      );
    }
  }

  // 10. Seed Notifications
  await Notification.findOneAndUpdate(
    { recipientUserId: organizer._id, title: 'Welcome to NiHi' },
    {
      $set: {
        message: 'Your event "Aarav & Meera\'s Royal Wedding" has been set up with connected budgeting.',
        type: 'system_welcome',
        channel: 'in_app',
        status: 'delivered'
      }
    },
    { upsert: true }
  );

  // 11. Post-Seed Verification Report
  const designatedEventTitles = [
    "Aarav & Meera's Royal Wedding",
    "Reyansh's 5th Superhero Birthday",
    'TechVistara Annual Summit 2026'
  ];
  const designatedVendorEmails = vendorConfigs.map(v => v.email);

  const totalEvents = await Event.countDocuments({ title: { $in: designatedEventTitles } });
  const totalVendors = await Vendor.countDocuments({ email: { $in: designatedVendorEmails } });
  const totalPackages = await VendorPackage.countDocuments();
  const totalBookings = await Booking.countDocuments();
  const totalGuests = await Guest.countDocuments();
  const totalLedgerEntries = await BudgetLedgerEntry.countDocuments();

  console.log('====================================================');
  console.log('✅ NIHI DATABASE SEEDING COMPLETED SUCCESSFULLY');
  console.log('====================================================');
  console.log(`📊 Designated Sample Events:    ${totalEvents} (Required: 3)`);
  console.log(`🏢 Designated Sample Vendors:   ${totalVendors} (Required: 8)`);
  console.log(`📦 Seeded Vendor Packages:     ${totalPackages}`);
  console.log(`📝 Seeded Bookings:            ${totalBookings}`);
  console.log(`👥 Seeded Guests:              ${totalGuests}`);
  console.log(`💳 Seeded Financial Entries:   ${totalLedgerEntries}`);
  console.log('====================================================');
  console.log('🔑 Development Login Credentials:');
  console.log('   - Organizer: organizer@nihi.com / Password123!');
  console.log('   - Planner:   planner@nihi.com   / Password123!');
  console.log('   - Vendor:    catering@saffronroyal.com / Password123!');
  console.log('   - Guest:     guest@nihi.com     / Password123!');
  console.log('====================================================\n');

  if (totalEvents !== 3) {
    throw new Error(`Seed verification error: Expected 3 designated sample events, found ${totalEvents}`);
  }
  if (totalVendors !== 8) {
    throw new Error(`Seed verification error: Expected 8 designated sample vendors, found ${totalVendors}`);
  }
}

// Execute when run directly
if (process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js')) {
  runSeed()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('❌ Seeding failed:', err);
      process.exit(1);
    });
}
