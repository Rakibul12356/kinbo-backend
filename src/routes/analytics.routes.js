import express from 'express';
import {
  getOverviewAnalytics,
  getChartAnalytics,
  getReportsAnalytics,
} from '../controllers/analytics.controller.js';
import { protect, adminOnly } from '../middlewares/auth.middleware.js';

const router = express.Router();

// All analytics & reporting routes are strictly Admin-only
router.use(protect, adminOnly);

router.get('/overview', getOverviewAnalytics);
router.get('/charts', getChartAnalytics);
router.get('/reports', getReportsAnalytics);

export default router;
