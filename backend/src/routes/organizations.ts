import { Router } from 'express';
import {
  createOrganization,
  getMyOrganizations,
  createClient,
  getClients,
  toggleSavedVendor,
  getSavedVendors
} from '../controllers/organizationController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

const router = Router();

router.use(authenticate);

router.post('/', requireRole('professional_planner'), createOrganization);
router.get('/', getMyOrganizations);
router.post('/clients', requireRole('professional_planner'), createClient);
router.get('/clients', requireRole('professional_planner'), getClients);
router.get('/saved-vendors', requireRole('professional_planner'), getSavedVendors);
router.post('/saved-vendors/toggle', requireRole('professional_planner'), toggleSavedVendor);

export default router;
