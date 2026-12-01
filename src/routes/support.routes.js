import express from 'express';
import {
  submitTicket,
  getAdminTickets,
  getAdminTicketById,
  updateTicketStatus,
  issueTicketRefund,
} from '../controllers/support.controller.js';
import {
  protect,
  adminOnly,
  optionalProtect,
} from '../middlewares/auth.middleware.js';

const router = express.Router();

// Public submission route (supports both Guest and logged-in Customer)
router.post('/support', optionalProtect, submitTicket);

// Admin support & complaints management routes
router.get('/admin/support', protect, adminOnly, getAdminTickets);
router.get('/admin/support/:id', protect, adminOnly, getAdminTicketById);
router.patch('/admin/support/:id/status', protect, adminOnly, updateTicketStatus);
router.post('/admin/support/:id/refund', protect, adminOnly, issueTicketRefund);

export default router;
