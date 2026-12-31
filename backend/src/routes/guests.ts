import { Router } from 'express';
import { z } from 'zod';
import {
  getEventGuests,
  createGuest,
  updateGuest,
  deleteGuest,
  checkInGuest,
  getGuestMetrics,
  getGuestQrCode,
  getPublicInvitation,
  submitPublicRsvp
} from '../controllers/guestController.js';
import { authenticate } from '../middleware/auth.js';
import { requireEventAccess } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { guestRsvpSchema } from '@hini/shared';

const router = Router();

// Public invitation routes (no account required)
router.get('/public/invitation/:token', getPublicInvitation);
router.post(
  '/public/rsvp',
  validateBody(guestRsvpSchema.extend({ token: z.string().min(1, 'Invitation token is required') })),
  submitPublicRsvp
);

// Organizer routes (protected)
router.use(authenticate);
router.get('/event/:eventId', requireEventAccess('view'), getEventGuests);
router.get('/event/:eventId/metrics', requireEventAccess('view'), getGuestMetrics);
router.post('/', requireEventAccess('edit'), createGuest);
router.put('/:id', updateGuest);
router.delete('/:id', deleteGuest);
router.post('/check-in', requireEventAccess('edit'), checkInGuest);
router.get('/:id/qr', getGuestQrCode);

export default router;
