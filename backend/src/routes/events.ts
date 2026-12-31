import { Router } from 'express';
import {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  cancelEvent,
  cloneEventTemplate,
  deleteEvent
} from '../controllers/eventController.js';
import { authenticate } from '../middleware/auth.js';
import { requireEventAccess } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { eventSchema } from '@hini/shared';

const router = Router();

router.use(authenticate);

router.post('/', validateBody(eventSchema), createEvent);
router.get('/', getEvents);
router.get('/:id', requireEventAccess('view'), getEventById);
router.put('/:id', requireEventAccess('edit'), updateEvent);
router.post('/:id/cancel', requireEventAccess('edit'), cancelEvent);
router.post('/:id/clone', requireEventAccess('view'), cloneEventTemplate);
router.delete('/:id', requireEventAccess('edit'), deleteEvent);

export default router;
