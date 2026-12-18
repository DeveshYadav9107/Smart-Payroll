import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';

export async function listAdminSupportTickets({ status, raisedByRole, search }) {
  const where = {};
  if (status) where.status = status;
  if (raisedByRole) where.raisedByRole = raisedByRole;
  if (search) {
    where.OR = [
      { ticketNumber: { contains: search, mode: 'insensitive' } },
      { subject: { contains: search, mode: 'insensitive' } },
      { category: { contains: search, mode: 'insensitive' } },
      { message: { contains: search, mode: 'insensitive' } },
    ];
  }

  const tickets = await prisma.supportTicket.findMany({
    where,
    include: {
      _count: {
        select: { messages: true },
      },
    },
    orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }, { createdAt: 'desc' }],
  });

  const staffIds = [];
  const studentIds = [];
  for (const t of tickets) {
    if (t.raisedByRole === 'STAFF') staffIds.push(t.raisedById);
    else if (t.raisedByRole === 'STUDENT') studentIds.push(t.raisedById);
  }

  const [staffRows, studentRows] = await Promise.all([
    staffIds.length
      ? prisma.employee.findMany({
          where: { id: { in: Array.from(new Set(staffIds)) } },
          select: {
            id: true,
            staffId: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        })
      : [],
    studentIds.length
      ? prisma.student.findMany({
          where: { id: { in: Array.from(new Set(studentIds)) } },
          select: {
            id: true,
            rollNumber: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        })
      : [],
  ]);

  const staffMap = new Map(staffRows.map((s) => [s.id, s]));
  const studentMap = new Map(studentRows.map((s) => [s.id, s]));

  return tickets.map((ticket) => {
    let raisedByUser = null;
    if (ticket.raisedByRole === 'STAFF') {
      const emp = staffMap.get(ticket.raisedById);
      if (emp) {
        raisedByUser = {
          name: `${emp.firstName} ${emp.lastName}`,
          code: emp.staffId,
          email: emp.email,
        };
      }
    } else if (ticket.raisedByRole === 'STUDENT') {
      const stu = studentMap.get(ticket.raisedById);
      if (stu) {
        raisedByUser = {
          name: `${stu.firstName} ${stu.lastName}`,
          code: stu.rollNumber,
          email: stu.email,
        };
      }
    }

    return {
      ...ticket,
      raisedByUser,
    };
  });
}

export async function updateAdminSupportTicket(id, adminId, { status, adminReply }) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.supportTicket.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Support ticket not found.', 404);
    }

    const isResolved = status === 'RESOLVED' || status === 'CLOSED';
    const trimmedReply = typeof adminReply === 'string' ? adminReply.trim() : null;

    if (trimmedReply && trimmedReply !== existing.adminReply) {
      const admin = adminId
        ? await tx.admin.findUnique({ where: { id: adminId }, select: { name: true } })
        : null;
      await tx.supportTicketMessage.create({
        data: {
          ticketId: id,
          senderId: adminId || 'admin',
          senderRole: 'ADMIN',
          senderName: admin?.name || 'School Administration',
          message: trimmedReply,
        },
      });
    }

    return tx.supportTicket.update({
      where: { id },
      data: {
        status,
        adminReply: trimmedReply ?? existing.adminReply,
        resolvedAt: isResolved ? existing.resolvedAt || new Date() : null,
      },
    });
  });
}
