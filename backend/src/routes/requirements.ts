import { Router } from 'express';
import {
  createRequirement,
  getEventRequirements,
  updateRequirement,
  deleteRequirement
} from '../controllers/requirementController.js';
import { authenticate } from '../middleware/auth.js';
import { requireEventAccess } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { requirementSchema } from '@hini/shared';

const router = Router();

router.use(authenticate);

router.post('/', requireEventAccess('edit'), validateBody(requirementSchema), createRequirement);
router.get('/event/:eventId', requireEventAccess('view'), getEventRequirements);
router.put('/:id', updateRequirement);
router.delete('/:id', deleteRequirement);

export default router;
