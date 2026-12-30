import { Router } from 'express';
import multer from 'multer';
import { uploadMedia, getEventMedia, deleteMedia } from '../controllers/mediaController.js';
import { authenticate } from '../middleware/auth.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 } // 25MB
});

const router = Router();

// Public / Guest upload or viewing
router.get('/event/:eventId', getEventMedia);
router.post('/upload', upload.single('file'), uploadMedia);

// Protected deletion
router.delete('/:id', authenticate, deleteMedia);

export default router;
