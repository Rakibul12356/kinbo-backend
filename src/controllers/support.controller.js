import * as supportService from '../services/support.service.js';

// @desc    Submit support ticket or complaint (Public: Guest & Customer)
// @route   POST /api/v1/support
export const submitTicket = async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const ticket = await supportService.submitTicket(req.body, userId);

    return res.status(201).json({
      success: true,
      message: 'Your support request has been submitted successfully',
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List all support tickets and complaints (Admin only)
// @route   GET /api/v1/admin/support
export const getAdminTickets = async (req, res, next) => {
  try {
    const { meta, tickets } = await supportService.getAdminTickets(req.query);

    return res.status(200).json({
      success: true,
      meta,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    View individual ticket details (Admin only)
// @route   GET /api/v1/admin/support/:id
export const getAdminTicketById = async (req, res, next) => {
  try {
    const ticket = await supportService.getAdminTicketById(req.params.id);

    return res.status(200).json({
      success: true,
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update ticket status and remarks (Admin only)
// @route   PATCH /api/v1/admin/support/:id/status
export const updateTicketStatus = async (req, res, next) => {
  try {
    const ticket = await supportService.updateTicketStatus(
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: `Ticket status updated to ${ticket.status}`,
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Issue partial or full refund via support ticket (Admin only)
// @route   POST /api/v1/admin/support/:id/refund
export const issueTicketRefund = async (req, res, next) => {
  try {
    const ticket = await supportService.issueTicketRefund(
      req.user.id,
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: 'Refund processed and ticket resolved successfully',
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};
