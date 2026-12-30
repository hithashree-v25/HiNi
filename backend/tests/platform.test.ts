import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import http from 'http';
import { io as ClientIO, Socket as ClientSocket } from 'socket.io-client';
import app from '../src/app.js';
import { configureSocketIO } from '../src/server.js';
import { Booking } from '../src/models/Booking.js';

const TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/nihi_test';

describe('NiHi Platform Backend Integration Suite', () => {
  let organizerToken = '';
  let otherOrganizerToken = '';
  let plannerToken = '';
  let vendorToken = '';
  let vendorId = '';
  let vendorPackageId = '';
  let organizerEventId = '';
  let requirementId = '';
  let bookingId = '';
  let clientEventId = '';
  let clientId = '';
  let proposalId = '';
  let proposalVersionId = '';
  let guestId = '';
  let guestToken = '';
  let uploadedAssetId = '';
  let httpServer: http.Server;
  let socketPort = 0;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await mongoose.connect(TEST_MONGO_URI);
    await mongoose.connection.dropDatabase();

    httpServer = http.createServer(app);
    const io = configureSocketIO(httpServer);
    app.set('io', io);
    await new Promise<void>(resolve => {
      httpServer.listen(0, () => {
        const addr = httpServer.address();
        socketPort = typeof addr === 'object' && addr ? addr.port : 5099;
        resolve();
      });
    });
  }, 20000);

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    await new Promise<void>(resolve => httpServer.close(() => resolve()));
  }, 20000);

  describe('1. Authentication, Registration & Role Permissions', () => {
    it('registers an individual organizer, a second organizer, a planner, and a vendor', async () => {
      const orgRes = await request(app).post('/api/auth/register').send({
        name: 'Aditi Organizer',
        email: 'aditi.test@nihi.com',
        password: 'Password123!',
        role: 'individual_organizer'
      });
      expect(orgRes.status).toBe(201);
      expect(orgRes.body.token).toBeTruthy();
      organizerToken = orgRes.body.token;

      const otherRes = await request(app).post('/api/auth/register').send({
        name: 'Other Organizer',
        email: 'other.test@nihi.com',
        password: 'Password123!',
        role: 'individual_organizer'
      });
      expect(otherRes.status).toBe(201);
      otherOrganizerToken = otherRes.body.token;

      const planRes = await request(app).post('/api/auth/register').send({
        name: 'Vikram Planner',
        email: 'vikram.test@nihi.com',
        password: 'Password123!',
        role: 'professional_planner'
      });
      expect(planRes.status).toBe(201);
      expect(planRes.body.user.activeOrganizationId).toBeTruthy();
      plannerToken = planRes.body.token;

      const vendRes = await request(app).post('/api/auth/register').send({
        name: 'Saffron Catering',
        email: 'vendor.test@nihi.com',
        password: 'Password123!',
        role: 'vendor'
      });
      expect(vendRes.status).toBe(201);
      vendorToken = vendRes.body.token;
    });

    it('rejects duplicate registration and invalid login', async () => {
      const dup = await request(app).post('/api/auth/register').send({
        name: 'Dup',
        email: 'aditi.test@nihi.com',
        password: 'Password123!',
        role: 'individual_organizer'
      });
      expect(dup.status).toBe(409);

      const badLogin = await request(app).post('/api/auth/login').send({
        email: 'aditi.test@nihi.com',
        password: 'WrongPassword!'
      });
      expect(badLogin.status).toBe(401);

      const okLogin = await request(app).post('/api/auth/login').send({
        email: 'aditi.test@nihi.com',
        password: 'Password123!'
      });
      expect(okLogin.status).toBe(200);
      expect(okLogin.body.token).toBeTruthy();
    });

    it('enforces role-based access control on planner and vendor endpoints', async () => {
      const orgCreatingClient = await request(app)
        .post('/api/organizations/clients')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({ name: 'Unauthorized Client', email: 'c@example.com' });
      expect(orgCreatingClient.status).toBe(403);

      const orgCreatingPkg = await request(app)
        .post('/api/vendors/packages')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({
          name: 'Fake Pkg',
          serviceCategory: 'catering',
          priceMinor: 100000
        });
      expect(orgCreatingPkg.status).toBe(403);
    });
  });

  describe('2. Vendor Profile, Packages & Availability', () => {
    it('configures vendor profile, adds a catering package, and marks availability', async () => {
      const profileRes = await request(app)
        .put('/api/vendors/profile')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          businessName: 'Royal Saffron Catering',
          serviceCategories: ['catering'],
          cities: ['Bengaluru', 'Mysuru'],
          rating: 4.8,
          reviewCount: 25,
          isVerified: true
        });
      expect(profileRes.status).toBe(200);
      vendorId = profileRes.body._id;

      const pkgRes = await request(app)
        .post('/api/vendors/packages')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          name: 'Grand Wedding Feast',
          serviceCategory: 'catering',
          description: 'Full multi-cuisine buffet',
          priceMinor: 20000000, // ₹2,00,000
          maxCapacity: 300,
          inclusions: ['Welcome Drinks', '4 Starters', 'Main Course', 'Desserts', 'Service Staff']
        });
      expect(pkgRes.status).toBe(201);
      vendorPackageId = pkgRes.body._id;

      const eventDate = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
      eventDate.setHours(0, 0, 0, 0);
      const availRes = await request(app)
        .post('/api/vendors/availability')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          date: eventDate.toISOString(),
          slot: 'full_day',
          status: 'available'
        });
      expect(availRes.status).toBe(200);
      expect(availRes.body.status).toBe('available');
    });
  });

  describe('3. Event Lifecycle, IDOR Prevention & Socket.IO Authorization', () => {
    it('validates event dates and creates an organizer event', async () => {
      const start = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
      const badEnd = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);

      const badRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({
          title: 'Invalid Date Event',
          category: 'wedding',
          date: start.toISOString(),
          endDate: badEnd.toISOString(),
          location: { city: 'Bengaluru' },
          budgetMinor: 50000000,
          guestCount: 200
        });
      expect(badRes.status).toBe(400);

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({
          title: 'Royal Garden Reception',
          category: 'wedding',
          date: start.toISOString(),
          location: { city: 'Bengaluru', venue: 'Lotus Lawns' },
          budgetMinor: 50000000, // ₹5,00,000
          guestCount: 200
        });
      expect(createRes.status).toBe(201);
      organizerEventId = createRes.body._id;
    });

    it('prevents IDOR access by another organizer', async () => {
      const viewOther = await request(app)
        .get(`/api/events/${organizerEventId}`)
        .set('Authorization', `Bearer ${otherOrganizerToken}`);
      expect(viewOther.status).toBe(403);
    });

    it('enforces Socket.IO authentication and event room authorization', async () => {
      // Unauthenticated connection must fail
      await new Promise<void>(resolve => {
        const unauthSocket = ClientIO(`http://127.0.0.1:${socketPort}`, {
          transports: ['websocket'],
          reconnection: false
        });
        unauthSocket.on('connect_error', err => {
          expect(err.message).toMatch(/Authentication required|Invalid/i);
          unauthSocket.close();
          resolve();
        });
      });

      // Authenticated owner can join own event room; other organizer is denied
      const ownerSocket: ClientSocket = ClientIO(`http://127.0.0.1:${socketPort}`, {
        transports: ['websocket'],
        auth: { token: organizerToken },
        reconnection: false
      });

      await new Promise<void>(resolve => {
        ownerSocket.on('connect', () => {
          ownerSocket.emit('join-event', organizerEventId, (ack: { ok: boolean }) => {
            expect(ack.ok).toBe(true);
            ownerSocket.close();
            resolve();
          });
        });
      });

      const otherSocket: ClientSocket = ClientIO(`http://127.0.0.1:${socketPort}`, {
        transports: ['websocket'],
        auth: { token: otherOrganizerToken },
        reconnection: false
      });

      await new Promise<void>(resolve => {
        otherSocket.on('connect', () => {
          otherSocket.emit('join-event', organizerEventId, (ack: { ok: boolean; error?: string }) => {
            expect(ack.ok).toBe(false);
            expect(ack.error).toMatch(/Forbidden/i);
            otherSocket.close();
            resolve();
          });
        });
      });
    });
  });

  describe('4. Requirements, Vendor Matching, Booking Lifecycle & Financial Ledger', () => {
    it('creates a service requirement and runs vendor matching', async () => {
      const reqRes = await request(app)
        .post('/api/requirements')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({
          eventId: organizerEventId,
          serviceCategory: 'catering',
          title: 'Wedding Banquet Catering',
          priority: 'must_have',
          isEssential: true,
          maxBudgetMinor: 25000000, // ₹2,50,000
          requiredCapacity: 200
        });
      expect(reqRes.status).toBe(201);
      requirementId = reqRes.body._id;

      const matchRes = await request(app)
        .post('/api/matching')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({ requirementId, eventId: organizerEventId });
      expect(matchRes.status).toBe(200);
      expect(matchRes.body.matches.length).toBeGreaterThanOrEqual(1);
      expect(matchRes.body.matches[0].eligibilityPassed).toBe(true);
      expect(matchRes.body.matches[0].vendorId).toBe(vendorId);
    });

    it('runs booking request -> vendor quotation -> expiry guard -> accept terms -> confirm', async () => {
      const eventRes = await request(app)
        .get(`/api/events/${organizerEventId}`)
        .set('Authorization', `Bearer ${organizerToken}`);
      const eventDate = eventRes.body.event.date;

      const bookRes = await request(app)
        .post('/api/bookings/request')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({
          eventId: organizerEventId,
          requirementId,
          vendorId,
          packageId: vendorPackageId,
          eventDate,
          clientNotes: 'Need Jain counter too'
        });
      expect(bookRes.status).toBe(201);
      expect(bookRes.body.status).toBe('request_submitted');
      expect(bookRes.body.paymentStatus).toBe('unpaid');
      bookingId = bookRes.body._id;

      // Organizer cannot submit quotation
      const badQuote = await request(app)
        .post(`/api/bookings/${bookingId}/quote`)
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({
          totalAmountMinor: 21000000,
          depositAmountMinor: 6000000,
          validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
        });
      expect(badQuote.status).toBe(403);

      // Vendor submits quotation
      const quoteRes = await request(app)
        .post(`/api/bookings/${bookingId}/quote`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          totalAmountMinor: 21000000, // ₹2,10,000
          depositAmountMinor: 6000000, // ₹60,000
          breakdown: [
            { label: 'Buffet Package', amountMinor: 19000000 },
            { label: 'Jain Counter Setup', amountMinor: 2000000 }
          ],
          validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          vendorNotes: 'Includes Jain setup'
        });
      expect(quoteRes.status).toBe(200);
      expect(quoteRes.body.status).toBe('quotation_received');

      // Organizer accepts terms and confirms
      const acceptRes = await request(app)
        .post(`/api/bookings/${bookingId}/accept-terms`)
        .set('Authorization', `Bearer ${organizerToken}`);
      expect(acceptRes.status).toBe(200);
      expect(acceptRes.body.status).toBe('accepted_awaiting_conditions');

      const confirmRes = await request(app)
        .post(`/api/bookings/${bookingId}/confirm`)
        .set('Authorization', `Bearer ${organizerToken}`);
      expect(confirmRes.status).toBe(200);
      expect(confirmRes.body.status).toBe('confirmed');
      expect(confirmRes.body.paymentStatus).toBe('unpaid');

      // Overlapping booking on same vendor & date must be blocked
      const overlapRes = await request(app)
        .post('/api/bookings/request')
        .set('Authorization', `Bearer ${otherOrganizerToken}`)
        .send({
          eventId: organizerEventId,
          requirementId,
          vendorId,
          packageId: vendorPackageId,
          eventDate
        });
      expect(overlapRes.status).toBe(403); // otherOrganizer doesn't own organizerEventId

      // Create an event for otherOrganizer on the same date and test overlapping booking conflict (409)
      const otherEventRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${otherOrganizerToken}`)
        .send({
          title: 'Concurrent Event',
          category: 'birthday',
          date: eventDate,
          location: { city: 'Bengaluru' },
          budgetMinor: 30000000,
          guestCount: 100
        });
      const otherReqRes = await request(app)
        .post('/api/requirements')
        .set('Authorization', `Bearer ${otherOrganizerToken}`)
        .send({
          eventId: otherEventRes.body._id,
          serviceCategory: 'catering',
          title: 'Catering',
          maxBudgetMinor: 25000000
        });
      const conflictRes = await request(app)
        .post('/api/bookings/request')
        .set('Authorization', `Bearer ${otherOrganizerToken}`)
        .send({
          eventId: otherEventRes.body._id,
          requirementId: otherReqRes.body._id,
          vendorId,
          packageId: vendorPackageId,
          eventDate
        });
      expect(conflictRes.status).toBe(409);
    });

    it('rejects expired quotations on accept-terms', async () => {
      const expiredBooking = await Booking.create({
        eventId: organizerEventId,
        requirementId,
        vendorId,
        packageId: vendorPackageId,
        status: 'quotation_received',
        totalAmountMinor: 10000000,
        depositAmountMinor: 3000000,
        balanceAmountMinor: 10000000,
        eventDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
        quotationDetails: {
          totalAmountMinor: 10000000,
          depositAmountMinor: 3000000,
          taxRateBps: 1800,
          breakdown: [],
          validUntil: new Date(Date.now() - 24 * 60 * 60 * 1000) // expired yesterday
        }
      });

      const res = await request(app)
        .post(`/api/bookings/${expiredBooking._id}/accept-terms`)
        .set('Authorization', `Bearer ${organizerToken}`);
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/expired/i);
    });

    it('tracks budget commitments and payment states separately without double counting', async () => {
      const beforePay = await request(app)
        .get(`/api/budget/event/${organizerEventId}/summary`)
        .set('Authorization', `Bearer ${organizerToken}`);
      expect(beforePay.status).toBe(200);
      expect(beforePay.body.totalBudgetMinor).toBe(50000000);
      expect(beforePay.body.confirmedCommitmentsMinor).toBe(21000000);
      expect(beforePay.body.amountPaidMinor).toBe(0);
      expect(beforePay.body.availableBudgetMinor).toBe(29000000);

      // Partial payment (deposit)
      const partPay = await request(app)
        .post('/api/budget/payment')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({
          eventId: organizerEventId,
          bookingId,
          amountMinor: 6000000,
          method: 'simulated'
        });
      expect(partPay.status).toBe(200);
      expect(partPay.body.paymentResult.simulated).toBe(true);
      expect(partPay.body.booking.paymentStatus).toBe('partially_paid');

      // Available budget must NOT double-subtract the deposit from total budget
      const afterPart = await request(app)
        .get(`/api/budget/event/${organizerEventId}/summary`)
        .set('Authorization', `Bearer ${organizerToken}`);
      expect(afterPart.body.confirmedCommitmentsMinor).toBe(21000000);
      expect(afterPart.body.amountPaidMinor).toBe(6000000);
      expect(afterPart.body.outstandingCommittedBalanceMinor).toBe(15000000);
      expect(afterPart.body.availableBudgetMinor).toBe(29000000);

      // Final payment
      const fullPay = await request(app)
        .post('/api/budget/payment')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({
          eventId: organizerEventId,
          bookingId,
          amountMinor: 15000000,
          method: 'simulated'
        });
      expect(fullPay.status).toBe(200);
      expect(fullPay.body.booking.paymentStatus).toBe('paid');
      expect(fullPay.body.booking.balanceAmountMinor).toBe(0);
    });
  });

  describe('5. Planner Client Management, Proposals & Client Approval', () => {
    it('manages planner clients, creates a proposal, and requires client approval before confirming bookings', async () => {
      const clientRes = await request(app)
        .post('/api/organizations/clients')
        .set('Authorization', `Bearer ${plannerToken}`)
        .send({
          name: 'Priya Enterprise',
          email: 'priya.ent@example.com',
          phone: '+91 98000 11111'
        });
      expect(clientRes.status).toBe(201);
      clientId = clientRes.body._id;

      const futureDate = new Date(Date.now() + 35 * 24 * 60 * 60 * 1000);
      const evtRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${plannerToken}`)
        .send({
          title: 'Enterprise Summit 2026',
          category: 'corporate',
          date: futureDate.toISOString(),
          location: { city: 'Bengaluru' },
          budgetMinor: 40000000,
          guestCount: 150,
          clientId
        });
      expect(evtRes.status).toBe(201);
      clientEventId = evtRes.body._id;

      const reqRes = await request(app)
        .post('/api/requirements')
        .set('Authorization', `Bearer ${plannerToken}`)
        .send({
          eventId: clientEventId,
          serviceCategory: 'catering',
          title: 'Summit Lunch',
          maxBudgetMinor: 25000000
        });
      expect(reqRes.status).toBe(201);

      const propRes = await request(app)
        .post('/api/proposals')
        .set('Authorization', `Bearer ${plannerToken}`)
        .send({
          eventId: clientEventId,
          clientId,
          title: 'Summit Concept Proposal',
          summary: 'Full catering and venue plan',
          totalEstimatedCostMinor: 35000000,
          items: [{ serviceCategory: 'catering', title: 'Summit Catering', costMinor: 20000000 }]
        });
      expect(propRes.status).toBe(201);
      proposalId = propRes.body.proposal._id;
      proposalVersionId = propRes.body.version._id;

      // Create booking for clientEventId and advance to accepted_awaiting_conditions
      const bookRes = await request(app)
        .post('/api/bookings/request')
        .set('Authorization', `Bearer ${plannerToken}`)
        .send({
          eventId: clientEventId,
          requirementId: reqRes.body._id,
          vendorId,
          packageId: vendorPackageId,
          eventDate: futureDate.toISOString()
        });
      expect(bookRes.status).toBe(201);
      const clientBookingId = bookRes.body._id;

      await request(app)
        .post(`/api/bookings/${clientBookingId}/quote`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          totalAmountMinor: 20000000,
          depositAmountMinor: 5000000,
          validUntil: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString()
        });
      await request(app)
        .post(`/api/bookings/${clientBookingId}/accept-terms`)
        .set('Authorization', `Bearer ${plannerToken}`);

      // Confirming before client approval must fail
      const unapprovedConfirm = await request(app)
        .post(`/api/bookings/${clientBookingId}/confirm`)
        .set('Authorization', `Bearer ${plannerToken}`);
      expect(unapprovedConfirm.status).toBe(400);
      expect(unapprovedConfirm.body.message).toMatch(/Client approval/i);

      // Submit client approval (no login required on client portal)
      const approvalRes = await request(app)
        .post('/api/proposals/client-approval')
        .send({
          proposalId,
          proposalVersionId,
          clientId,
          status: 'approved',
          feedback: 'Looks great, proceed!'
        });
      expect(approvalRes.status).toBe(200);

      // Now booking confirmation succeeds
      const approvedConfirm = await request(app)
        .post(`/api/bookings/${clientBookingId}/confirm`)
        .set('Authorization', `Bearer ${plannerToken}`);
      expect(approvedConfirm.status).toBe(200);
      expect(approvedConfirm.body.status).toBe('confirmed');
    });
  });

  describe('6. Guest Portal (Account-free RSVP), Duplicate Prevention, QR Check-in & Media Uploads', () => {
    it('creates guest, retrieves public invitation, submits RSVP once, blocks duplicates, and checks in via QR', async () => {
      const gRes = await request(app)
        .post('/api/guests')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({
          eventId: organizerEventId,
          name: 'Meera Guest',
          email: 'meera.guest@example.com',
          attendeeCount: 2
        });
      expect(gRes.status).toBe(201);
      guestId = gRes.body.guest._id;
      guestToken = gRes.body.guest.invitationToken;
      expect(gRes.body.qrCode).toMatch(/^data:image\/png;base64,/);

      // Public invitation lookup (no Authorization header)
      const pubRes = await request(app).get(`/api/guests/public/invitation/${guestToken}`);
      expect(pubRes.status).toBe(200);
      expect(pubRes.body.guest.name).toBe('Meera Guest');

      // Submit public RSVP (no Authorization header)
      const rsvp1 = await request(app).post('/api/guests/public/rsvp').send({
        token: guestToken,
        rsvpStatus: 'attending',
        attendeeCount: 2,
        dietaryRequirements: 'Vegetarian'
      });
      expect(rsvp1.status).toBe(200);
      expect(rsvp1.body.guest.rsvpStatus).toBe('attending');

      // Duplicate RSVP submission must be rejected (409)
      const rsvp2 = await request(app).post('/api/guests/public/rsvp').send({
        token: guestToken,
        rsvpStatus: 'attending',
        attendeeCount: 3
      });
      expect(rsvp2.status).toBe(409);

      // QR Check-in and duplicate scan prevention
      const check1 = await request(app)
        .post('/api/guests/check-in')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({ eventId: organizerEventId, token: guestToken, method: 'qr_scan' });
      expect(check1.status).toBe(200);
      expect(check1.body.success).toBe(true);

      const check2 = await request(app)
        .post('/api/guests/check-in')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({ eventId: organizerEventId, token: guestToken, method: 'qr_scan' });
      expect(check2.status).toBe(200);
      expect(check2.body.success).toBe(false);
      expect(check2.body.alreadyCheckedIn).toBe(true);
    });

    it('uploads and deletes an event memory photo', async () => {
      const pngBuffer = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        'base64'
      );
      const upRes = await request(app)
        .post('/api/media/upload')
        .field('eventId', organizerEventId)
        .field('caption', 'Garden Decor')
        .field('uploadedByGuestId', guestId)
        .attach('file', pngBuffer, 'memory.png');
      expect(upRes.status).toBe(201);
      uploadedAssetId = upRes.body._id;

      const listRes = await request(app).get(`/api/media/event/${organizerEventId}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.some((a: any) => a._id === uploadedAssetId)).toBe(true);

      const delRes = await request(app)
        .delete(`/api/media/${uploadedAssetId}`)
        .set('Authorization', `Bearer ${organizerToken}`);
      expect(delRes.status).toBe(200);
    });
  });

  describe('7. AI Fallbacks, Event Cancellation & Error Handling', () => {
    it('provides deterministic AI planning, budget, tasks, invitation & summary fallbacks', async () => {
      const [chat, budget, tasks, invite, summary] = await Promise.all([
        request(app)
          .post('/api/ai/chat')
          .set('Authorization', `Bearer ${organizerToken}`)
          .send({ eventId: organizerEventId, messages: [{ role: 'user', content: 'Suggest budget split' }] }),
        request(app)
          .post('/api/ai/suggest-budget')
          .set('Authorization', `Bearer ${organizerToken}`)
          .send({ eventId: organizerEventId }),
        request(app)
          .post('/api/ai/generate-tasks')
          .set('Authorization', `Bearer ${organizerToken}`)
          .send({ eventId: organizerEventId }),
        request(app)
          .post('/api/ai/generate-invitation')
          .set('Authorization', `Bearer ${organizerToken}`)
          .send({ eventId: organizerEventId, tone: 'warm' }),
        request(app)
          .post('/api/ai/event-summary')
          .set('Authorization', `Bearer ${organizerToken}`)
          .send({ eventId: organizerEventId })
      ]);

      expect(chat.status).toBe(200);
      expect(chat.body.isSimulated).toBe(true);
      expect(budget.status).toBe(200);
      expect(budget.body.suggestions.length).toBeGreaterThan(0);
      expect(tasks.status).toBe(200);
      expect(tasks.body.tasks.length).toBeGreaterThan(0);
      expect(invite.status).toBe(200);
      expect(invite.body.content).toContain('[RSVP_LINK]');
      expect(summary.status).toBe(200);
      expect(summary.body.metrics.confirmedBookings).toBe(1);
    });

    it('cascades event cancellation to active bookings and blocks payments on cancelled bookings', async () => {
      const cancelRes = await request(app)
        .post(`/api/events/${organizerEventId}/cancel`)
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({ reason: 'Postponed due to weather' });
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.event.status).toBe('cancelled');
      expect(cancelRes.body.cancelledBookingsCount).toBeGreaterThanOrEqual(1);

      const bookingRes = await request(app)
        .get(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${organizerToken}`);
      expect(bookingRes.body.booking.status).toBe('cancelled');

      const blockedPay = await request(app)
        .post('/api/budget/payment')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({ eventId: organizerEventId, bookingId, amountMinor: 100000 });
      expect(blockedPay.status).toBe(400);
    });

    it('returns clean 404 and 400 API errors', async () => {
      const notFound = await request(app).get('/api/unknown-endpoint');
      expect(notFound.status).toBe(404);

      const badId = await request(app)
        .get('/api/events/not-a-valid-id')
        .set('Authorization', `Bearer ${organizerToken}`);
      expect(badId.status).toBe(400);
    });
  });
});
