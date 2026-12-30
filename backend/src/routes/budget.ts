import { Router } from 'express';
import {
  getBudgetSummary,
  getBudgetAllocations,
  setBudgetAllocation,
  getBudgetLedger,
  recordPayment
} from '../controllers/budgetController.js';
import { authenticate } from '../middleware/auth.js';
import { requireEventAccess } from '../middleware/rbac.js';

const router = Router();

router.use(authenticate);

router.get('/event/:eventId/summary', requireEventAccess('view'), getBudgetSummary);
router.get('/event/:eventId/allocations', requireEventAccess('view'), getBudgetAllocations);
router.post('/allocations', requireEventAccess('edit'), setBudgetAllocation);
router.get('/event/:eventId/ledger', requireEventAccess('view'), getBudgetLedger);
router.post('/payment', requireEventAccess('edit'), recordPayment);

export default router;
