import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middlewares/error.middleware.js';

export const ticketMessageBodySchema = z.object({
  message: z
    .string({ required_error: 'Message is required' })
    .trim()
    .min(1, 'Message cannot be empty')
    .max(2000),
});

async function resolveSenderDisplayName(db, role, id) {
  if (!id) {
    if (role === 'ADMIN') return 'School Administration';
    if (role === 'STAFF') return 'Staff Member';
    return 'Student';
  }

  if (role === 'ADMIN') {
    const admin = await db.admin.findUnique({
      where: { id },
      select: { name: true },
    });
    return admin?.name || 'School Administration';
  }

  if (role === 'STAFF') {
    const emp = await db.employee.findUnique({
      where: { id },
      select: { firstName: true, lastName: true },
    });
    return emp ? `${emp.firstName} ${emp.lastName}`.trim() : 'Staff Member';
  }

  if (role === 'STUDENT') {
    const stu = await db.student.findUnique({
      where: { id },
      select: { firstName: true, lastName: true },
    });
    return stu ? `${stu.firstName} ${stu.lastName}`.trim() : 'Student';
  }

  return 'User';
}

export async function getSupportTicketMessages({ ticketId, requesterId, requesterRole }) {
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: ticketId },
    include: {
      messages: {
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      },
    },
  });

  if (!ticket) {
    throw new AppError('Support ticket not found.', 404);
  }

  if (
    requesterRole !== 'ADMIN' &&
    (ticket.raisedById !== requesterId || ticket.raisedByRole !== requesterRole)
  ) {
    throw new AppError('Access denied. This support ticket belongs to another user.', 403);
  }

  let messages = ticket.messages || [];

  // Graceful fallback for pre-upgrade legacy tickets that have no child message rows yet
  if (messages.length === 0) {
    const raiserName = await resolveSenderDisplayName(
      prisma,
      ticket.raisedByRole,
      ticket.raisedById
    );
    const synthesized = [
      {
        id: `legacy-initial-${ticket.id}`,
        ticketId: ticket.id,
        senderId: ticket.raisedById,
        senderRole: ticket.raisedByRole,
        senderName: raiserName,
        message: ticket.message,
        createdAt: ticket.createdAt,
      },
    ];
    if (ticket.adminReply) {
      synthesized.push({
        id: `legacy-reply-${ticket.id}`,
        ticketId: ticket.id,
        senderId: 'admin',
        senderRole: 'ADMIN',
        senderName: 'School Administration',
        message: ticket.adminReply,
        createdAt: ticket.updatedAt || ticket.createdAt,
      });
    }
    messages = synthesized;
  }

  return {
    ticket: {
      id: ticket.id,
      ticketNumber: ticket.ticketNumber,
      subject: ticket.subject,
      category: ticket.category,
      status: ticket.status,
      raisedById: ticket.raisedById,
      raisedByRole: ticket.raisedByRole,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
      resolvedAt: ticket.resolvedAt,
    },
    messages,
  };
}

export async function postSupportTicketMessage({
  ticketId,
  senderId,
  senderRole,
  message,
}) {
  return prisma.$transaction(async (tx) => {
    const ticket = await tx.supportTicket.findUnique({
      where: { id: ticketId },
      include: {
        messages: {
          orderBy: [{ createdAt: 'asc' }],
          take: 1,
        },
      },
    });

    if (!ticket) {
      throw new AppError('Support ticket not found.', 404);
    }

    if (
      senderRole !== 'ADMIN' &&
      (ticket.raisedById !== senderId || ticket.raisedByRole !== senderRole)
    ) {
      throw new AppError('Access denied. This support ticket belongs to another user.', 403);
    }

    if (ticket.status === 'CLOSED') {
      throw new AppError(
        'This ticket is closed and locked. Please open a new support ticket for further assistance.',
        403
      );
    }

    // Backfill initial message (+ legacy reply) into DB if this ticket was created before threaded chat
    if ((ticket.messages || []).length === 0) {
      const raiserName = await resolveSenderDisplayName(
        tx,
        ticket.raisedByRole,
        ticket.raisedById
      );
      await tx.supportTicketMessage.create({
        data: {
          ticketId: ticket.id,
          senderId: ticket.raisedById,
          senderRole: ticket.raisedByRole,
          senderName: raiserName,
          message: ticket.message,
          createdAt: ticket.createdAt,
        },
      });
      if (ticket.adminReply) {
        await tx.supportTicketMessage.create({
          data: {
            ticketId: ticket.id,
            senderId: 'admin',
            senderRole: 'ADMIN',
            senderName: 'School Administration',
            message: ticket.adminReply,
            createdAt: ticket.updatedAt || ticket.createdAt,
          },
        });
      }
    }

    const senderName = await resolveSenderDisplayName(tx, senderRole, senderId);
    const createdMessage = await tx.supportTicketMessage.create({
      data: {
        ticketId: ticket.id,
        senderId,
        senderRole,
        senderName,
        message,
      },
    });

    const updateData = {
      updatedAt: new Date(),
    };
    if (senderRole === 'ADMIN') {
      updateData.adminReply = message;
      if (ticket.status === 'OPEN') {
        updateData.status = 'IN_PROGRESS';
      }
    }

    const updatedTicket = await tx.supportTicket.update({
      where: { id: ticket.id },
      data: updateData,
    });

    return {
      message: createdMessage,
      ticket: updatedTicket,
    };
  });
}

export async function createInitialTicketMessageRow(
  tx,
  { ticket, senderId, senderRole }
) {
  const senderName = await resolveSenderDisplayName(tx, senderRole, senderId);
  return tx.supportTicketMessage.create({
    data: {
      ticketId: ticket.id,
      senderId,
      senderRole,
      senderName,
      message: ticket.message,
      createdAt: ticket.createdAt,
    },
  });
}
