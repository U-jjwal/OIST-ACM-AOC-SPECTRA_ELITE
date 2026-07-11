import express from 'express';
import { getPlans, getCurrentSubscription, upgradePlan } from '../controllers/subscriptionController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.get('/plans', getPlans);
router.get('/current', authMiddleware, getCurrentSubscription);
router.post('/upgrade', authMiddleware, upgradePlan);

export default router;
