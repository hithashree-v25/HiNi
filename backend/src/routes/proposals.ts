import { Router } from 'express';
import {
  getProposals,
  createProposal,
  getProposalById,
  createNewVersion,
  submitClientApproval
} from '../controllers/proposalController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// Protected planner list route (must be declared before /:id)
router.get('/', authenticate, getProposals);

// Public / client-facing portal route for viewing proposal and approving
router.get('/:id', getProposalById);
router.post('/client-approval', submitClientApproval);

// Protected planner routes
router.use(authenticate);
router.post('/', createProposal);
router.post('/:id/version', createNewVersion);

export default router;
