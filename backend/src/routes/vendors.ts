import { Router } from 'express';
import {
  listVendors,
  getVendorById,
  getMyVendorProfile,
  updateVendorProfile,
  addPackage,
  updatePackage,
  deletePackage,
  getAvailability,
  setAvailability
} from '../controllers/vendorController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { vendorPackageSchema } from '@nihi/shared';

const router = Router();

// Public routes
router.get('/', listVendors);
router.get('/profile/me', authenticate, requireRole('vendor'), getMyVendorProfile);
router.get('/:id', getVendorById);
router.get('/:id/availability', getAvailability);

// Authenticated vendor routes
router.put('/profile', authenticate, requireRole('vendor'), updateVendorProfile);
router.post('/packages', authenticate, requireRole('vendor'), validateBody(vendorPackageSchema), addPackage);
router.put('/packages/:packageId', authenticate, requireRole('vendor'), updatePackage);
router.delete('/packages/:packageId', authenticate, requireRole('vendor'), deletePackage);
router.post('/availability', authenticate, requireRole('vendor'), setAvailability);

export default router;
