import express from 'express';
import {
  getOpenJobs,
  getOpenJobById,
  applyForJob,
  getAdminJobs,
  createJob,
  updateJob,
  deleteJob,
  getAllApplicants,
  getJobApplicants,
  getApplicantById,
} from '../controllers/career.controller.js';
import { protect, adminOnly } from '../middlewares/auth.middleware.js';
import { uploadResumeMiddleware } from '../middlewares/upload.middleware.js';

const router = express.Router();

// Public Job Routes
router.get('/jobs', getOpenJobs);
router.get('/jobs/:id', getOpenJobById);
router.post('/jobs/:id/apply', uploadResumeMiddleware, applyForJob);

// Admin Career Management Routes
router.get('/admin/jobs', protect, adminOnly, getAdminJobs);
router.post('/admin/jobs', protect, adminOnly, createJob);
router.put('/admin/jobs/:id', protect, adminOnly, updateJob);
router.delete('/admin/jobs/:id', protect, adminOnly, deleteJob);
router.get('/admin/jobs/:id/applicants', protect, adminOnly, getJobApplicants);
router.get('/admin/applicants', protect, adminOnly, getAllApplicants);
router.get('/admin/applicants/:id', protect, adminOnly, getApplicantById);

export default router;
