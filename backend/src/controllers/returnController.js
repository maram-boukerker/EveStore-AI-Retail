const { PrismaClient } = require('@prisma/client');
const notificationService = require('../services/notificationService');
const NT = require('../constants/notificationTypes');

const prisma = new PrismaClient();

const generateLabelId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let labelId = 'RTN-';
  for (let i = 0; i < 8; i++) {
    labelId += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return labelId;
};

const getReturns = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const { page = 1, limit = 20 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const where = userId ? { userId } : {};

    const [returns, total] = await Promise.all([
      prisma.returnRequest.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          order: {
            select: {
              id: true,
              orderNumber: true,
              total: true,
            },
          },
        },
      }),
      prisma.returnRequest.count({ where }),
    ]);

    res.json({
      data: returns,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / take),
      },
    });
  } catch (error) {
    console.error('Get returns error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getReturnById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    const returnRequest = await prisma.returnRequest.findUnique({
      where: { id },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            total: true,
          },
        },
      },
    });

    if (!returnRequest) {
      return res.status(404).json({ error: 'Return request not found' });
    }

    if (returnRequest.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized to view this return' });
    }

    res.json(returnRequest);
  } catch (error) {
    console.error('Get return error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createReturn = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const { orderId, reason } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!orderId || !reason) {
      return res.status(400).json({ error: 'Order ID and reason are required' });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized to request return for this order' });
    }

    if (order.status !== 'delivered') {
      return res.status(400).json({ error: 'Can only return delivered orders' });
    }

    const existingReturn = await prisma.returnRequest.findFirst({
      where: {
        orderId,
        status: { notIn: ['cancelled'] },
      },
    });

    if (existingReturn) {
      return res.status(400).json({ error: 'A return request already exists for this order' });
    }

    const labelId = generateLabelId();

    const returnRequest = await prisma.returnRequest.create({
      data: {
        userId,
        orderId,
        reason,
        status: 'pending',
        labelId,
      },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            total: true,
          },
        },
      },
    });

    await notificationService.notifyUser(
      userId,
      NT.RETURN_SUBMITTED,
      'Return request submitted',
      `We received your return request for order #${returnRequest.order.orderNumber}.`,
      {
        returnId: returnRequest.id,
        orderId: returnRequest.order.id,
        orderNumber: returnRequest.order.orderNumber,
        href: '/account#returns',
      }
    );

    await notificationService.notifyRole(
      'admin',
      NT.RETURN_PENDING_APPROVAL,
      'Return to review',
      `Return ${returnRequest.labelId} submitted for order #${returnRequest.order.orderNumber}.`,
      {
        returnId: returnRequest.id,
        orderId: returnRequest.order.id,
        orderNumber: returnRequest.order.orderNumber,
        href: '/admin/returns',
      }
    );

    res.status(201).json(returnRequest);
  } catch (error) {
    console.error('Create return error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const cancelReturn = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    const returnRequest = await prisma.returnRequest.findUnique({
      where: { id },
    });

    if (!returnRequest) {
      return res.status(404).json({ error: 'Return request not found' });
    }

    if (returnRequest.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized to cancel this return' });
    }

    if (returnRequest.status !== 'pending') {
      return res.status(400).json({ error: 'Can only cancel pending return requests' });
    }

    const updatedReturn = await prisma.returnRequest.update({
      where: { id },
      data: { status: 'cancelled' },
    });

    res.json(updatedReturn);
  } catch (error) {
    console.error('Cancel return error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const processReturn = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminResponse, refundAmount, refundStatus } = req.body;

    const validStatuses = ['approved', 'rejected', 'completed'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be: approved, rejected, or completed' });
    }

    const prior = await prisma.returnRequest.findUnique({
      where: { id },
      select: { status: true },
    });

    const returnRequest = await prisma.returnRequest.update({
      where: { id },
      data: {
        status,
        adminResponse,
        refundAmount: refundAmount ? parseInt(refundAmount) : null,
        refundStatus,
        processedAt: new Date(),
      },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            total: true,
          },
        },
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    const enteredFinanceStep =
      ['approved', 'completed'].includes(status) &&
      !['approved', 'completed'].includes(prior?.status);

    if (enteredFinanceStep) {
      await notificationService.notifyUser(
        returnRequest.user.id,
        NT.RETURN_SUBMITTED,
        'Return request approved',
        `Your return request for order #${returnRequest.order.orderNumber} was approved and is now moving to refund processing.`,
        {
          returnId: returnRequest.id,
          orderId: returnRequest.order.id,
          orderNumber: returnRequest.order.orderNumber,
          href: '/account#returns',
        }
      );

      await notificationService.notifyRole(
        'finance_manager',
        NT.REFUND_REQUESTED,
        'Refund processing',
        `Return ${returnRequest.labelId} for order #${returnRequest.order.orderNumber} is ready for refund processing.`,
        {
          returnId: returnRequest.id,
          orderId: returnRequest.order.id,
          orderNumber: returnRequest.order.orderNumber,
          href: '/finance/payments',
        }
      );
    }

    res.json(returnRequest);
  } catch (error) {
    console.error('Process return error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getAllReturns = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (status) where.status = status;

    const [returns, total] = await Promise.all([
      prisma.returnRequest.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
          order: {
            select: {
              id: true,
              orderNumber: true,
              total: true,
            },
          },
        },
      }),
      prisma.returnRequest.count({ where }),
    ]);

    res.json({
      data: returns,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Get all returns error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getReturns,
  getReturnById,
  createReturn,
  cancelReturn,
  processReturn,
  getAllReturns,
};
