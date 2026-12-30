import { Router } from 'express';
import {
  getEventTasks,
  createTask,
  updateTask,
  deleteTask,
  getTaskAlerts
} from '../controllers/taskController.js';
import { authenticate } from '../middleware/auth.js';
import { requireEventAccess } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { taskSchema } from '@nihi/shared';

const router = Router();

router.use(authenticate);

router.get('/event/:eventId', requireEventAccess('view'), getEventTasks);
router.get('/event/:eventId/alerts', requireEventAccess('view'), getTaskAlerts);
router.post('/', requireEventAccess('edit'), validateBody(taskSchema), createTask);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);

export default router;
