import { Router } from 'express';
import { matchVendors } from '../controllers/matchingController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.post('/', matchVendors);

export default router;
