import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { notifyAdminsForEvent } from './notification.service.js';

const VALID_TICKET_TYPES = ['SUPPORT', 'COMPLAINT'];
const VALID_TICKET_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];

const generateTicketNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `TKT-${datePart}-${randomPart}`;
};

export const submitTicket = async (payload, userId = null) => {
  const { name, email, phone, orderId, subject, message, type = 'SUPPORT' } = payload;

  if (!name || !email || !subject || !message) {
    throw new AppError(
      'Name, email, subject, and message are required',
      400
    );
  }

  const normalizedType = type.toUpperCase();
  if (!VALID_TICKET_TYPES.includes(normalizedType)) {
    throw new AppError('Ticket type must be either SUPPORT or COMPLAINT', 400);
  }

  let resolvedOrderId = null;
  if (orderId && orderId.trim() !== '') {
    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: orderId.trim() }, { orderNumber: orderId.trim() }],
      },
      select: { id: true },
    });

    if (!order) {
      throw new AppError('Order not found for the provided Order ID', 404);
    }
    resolvedOrderId = order.id;
  }

  const ticket = await prisma.supportTicket.create({
    data: {
      ticketNumber: generateTicketNumber(),
      userId,
      orderId: resolvedOrderId,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone ? phone.trim() : null,
      subject: subject.trim(),
      message: message.trim(),
      type: normalizedType,
      status: 'OPEN',
    },
    include: {
      order: {
        select: { id: true, orderNumber: true, status: true },
      },
    },
  });

  await notifyAdminsForEvent({
    type: normalizedType === 'COMPLAINT' ? 'NEW_COMPLAINT' : 'NEW_SUPPORT_TICKET',
    title:
      normalizedType === 'COMPLAINT'
        ? 'New Customer Complaint'
        : 'New Support Request',
    message: `${ticket.ticketNumber}: ${ticket.subject} (${ticket.name})`,
    entityId: ticket.id,
  });

  return ticket;
};

export const getAdminTickets = async (query) => {
  const { filter, status, type, search, page = 1, limit = 15 } = query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const where = {};

  // Support unified UI filter tabs: ALL, OPEN, IN_PROGRESS, RESOLVED, COMPLAINTS
  if (filter) {
    const upperFilter = filter.toUpperCase();
    if (upperFilter === 'COMPLAINTS') {
      where.type = 'COMPLAINT';
    } else if (VALID_TICKET_STATUSES.includes(upperFilter)) {
      where.status = upperFilter;
    }
  }

  if (status && VALID_TICKET_STATUSES.includes(status.toUpperCase())) {
    where.status = status.toUpperCase();
  }

  if (type && VALID_TICKET_TYPES.includes(type.toUpperCase())) {
    where.type = type.toUpperCase();
  }

  if (search) {
    const term = search.trim();
    where.OR = [
      { ticketNumber: { contains: term, mode: 'insensitive' } },
      { name: { contains: term, mode: 'insensitive' } },
      { email: { contains: term, mode: 'insensitive' } },
      { phone: { contains: term, mode: 'insensitive' } },
      { subject: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [tickets, total] = await Promise.all([
    prisma.supportTicket.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            finalOrderAmount: true,
          },
        },
      },
    }),
    prisma.supportTicket.count({ where }),
  ]);

  return {
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
    },
    tickets,
  };
};

export const getAdminTicketById = async (ticketId) => {
  const ticket = await prisma.supportTicket.findFirst({
    where: {
      OR: [{ id: ticketId }, { ticketNumber: ticketId }],
    },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      order: {
        select: {
          id: true,
          orderNumber: true,
          status: true,
          paymentStatus: true,
          finalOrderAmount: true,
          createdAt: true,
          items: true,
        },
      },
    },
  });

  if (!ticket) {
    throw new AppError('Support ticket not found', 404);
  }

  return ticket;
};

export const updateTicketStatus = async (ticketId, payload) => {
  const { status, adminRemarks } = payload;

  if (!status || !VALID_TICKET_STATUSES.includes(status.toUpperCase())) {
    throw new AppError(
      `Invalid ticket status. Must be one of: ${VALID_TICKET_STATUSES.join(', ')}`,
      400
    );
  }

  const ticket = await prisma.supportTicket.findUnique({
    where: { id: ticketId },
  });

  if (!ticket) {
    throw new AppError('Support ticket not found', 404);
  }

  const updateData = {
    status: status.toUpperCase(),
  };

  if (adminRemarks !== undefined) {
    updateData.adminRemarks = adminRemarks ? adminRemarks.trim() : null;
  }

  return prisma.supportTicket.update({
    where: { id: ticketId },
    data: updateData,
    include: {
      order: { select: { id: true, orderNumber: true, status: true } },
    },
  });
};

export const issueTicketRefund = async (adminId, ticketId, payload) => {
  const { refundAmount, adminRemarks } = payload;

  const ticket = await prisma.supportTicket.findUnique({
    where: { id: ticketId },
    include: { order: true },
  });

  if (!ticket) {
    throw new AppError('Support ticket not found', 404);
  }

  if (!ticket.orderId || !ticket.order) {
    throw new AppError(
      'Cannot issue refund because this ticket is not linked to an order',
      400
    );
  }

  if (ticket.refundIssued) {
    throw new AppError(
      'A refund has already been issued for this support ticket',
      400
    );
  }

  const parsedRefund = Number(refundAmount);
  const maxOrderAmount = Number(ticket.order.finalOrderAmount);

  if (isNaN(parsedRefund) || parsedRefund <= 0) {
    throw new AppError('Refund amount must be greater than 0', 400);
  }

  if (parsedRefund > maxOrderAmount) {
    throw new AppError(
      `Refund amount (${parsedRefund}) cannot exceed order total (${maxOrderAmount})`,
      400
    );
  }

  return prisma.$transaction(async (tx) => {
    const updatedTicket = await tx.supportTicket.update({
      where: { id: ticketId },
      data: {
        refundIssued: true,
        refundAmount: parsedRefund,
        status: 'RESOLVED',
        adminRemarks: adminRemarks
          ? adminRemarks.trim()
          : `Partial/Full refund of ${parsedRefund} issued via Support`,
      },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            finalOrderAmount: true,
            status: true,
          },
        },
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: ticket.orderId,
        status: ticket.order.status,
        note: `Refund of ${parsedRefund} issued via Support Ticket ${ticket.ticketNumber}`,
        updatedBy: adminId,
      },
    });

    return updatedTicket;
  });
};
