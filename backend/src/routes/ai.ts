import { Router } from 'express';
import {
  handleAiChat,
  suggestBudget,
  suggestVendors,
  generateTasks,
  generateInvitation,
  getEventSummary
} from '../controllers/aiController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.post('/chat', handleAiChat);
router.post('/suggest-budget', suggestBudget);
router.post('/suggest-vendors', suggestVendors);
router.post('/generate-tasks', generateTasks);
router.post('/generate-invitation', generateInvitation);
router.post('/event-summary', getEventSummary);

export default router;
