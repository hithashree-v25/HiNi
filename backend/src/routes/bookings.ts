import { Router } from 'express';
import {
  submitBookingRequest,
  submitQuotation,
  acceptTerms,
  confirmBooking,
  transitionBookingStatus,
  cancelBooking,
  getEventBookings,
  getVendorBookings,
  getBookingById
} from '../controllers/bookingController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole, requireEventAccess } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { bookingRequestSchema, quotationSubmitSchema } from '@nihi/shared';

const router = Router();

router.use(authenticate);

router.post('/request', validateBody(bookingRequestSchema), submitBookingRequest);
router.post('/:id/quote', requireRole('vendor'), validateBody(quotationSubmitSchema), submitQuotation);
router.post('/:id/accept-terms', acceptTerms);
router.post('/:id/confirm', confirmBooking);
router.post('/:id/transition', transitionBookingStatus);
router.post('/:id/cancel', cancelBooking);
router.get('/event/:eventId', requireEventAccess('view'), getEventBookings);
router.get('/vendor/mine', requireRole('vendor'), getVendorBookings);
router.get('/:id', getBookingById);

export default router;
