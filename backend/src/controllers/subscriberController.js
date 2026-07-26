const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const getSubscribers = async (req, res) => {
  try {
    const { page = 1, limit = 50, status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (status) where.status = status;

    const [subscribers, total] = await Promise.all([
      prisma.subscriber.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { subscribedAt: 'desc' }
      }),
      prisma.subscriber.count({ where })
    ]);

    res.json({
      data: subscribers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get subscribers error:', error);
    res.status(500).json({ error: 'Failed to get subscribers' });
  }
};

const getSubscriberById = async (req, res) => {
  try {
    const { id } = req.params;
    const subscriber = await prisma.subscriber.findUnique({ where: { id } });
    
    if (!subscriber) {
      return res.status(404).json({ error: 'Subscriber not found' });
    }
    
    res.json(subscriber);
  } catch (error) {
    console.error('Get subscriber error:', error);
    res.status(500).json({ error: 'Failed to get subscriber' });
  }
};

const createSubscriber = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const emailLower = email.toLowerCase();

    const existing = await prisma.subscriber.findUnique({
      where: { email: emailLower }
    });

    if (existing) {
      if (existing.status === 'unsubscribed') {
        const subscriber = await prisma.subscriber.update({
          where: { id: existing.id },
          data: { status: 'active' }
        });
        return res.json(subscriber);
      }
      return res.status(400).json({ error: 'Already subscribed' });
    }

    const subscriber = await prisma.subscriber.create({
      data: {
        email: emailLower,
        status: 'active'
      }
    });

    res.status(201).json(subscriber);
  } catch (error) {
    console.error('Create subscriber error:', error);
    res.status(500).json({ error: 'Failed to create subscriber' });
  }
};

const unsubscribe = async (req, res) => {
  try {
    const { id } = req.params;
    
    const subscriber = await prisma.subscriber.update({
      where: { id },
      data: { status: 'unsubscribed' }
    });

    res.json(subscriber);
  } catch (error) {
    console.error('Unsubscribe error:', error);
    res.status(500).json({ error: 'Failed to unsubscribe' });
  }
};

const deleteSubscriber = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.subscriber.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error('Delete subscriber error:', error);
    res.status(500).json({ error: 'Failed to delete subscriber' });
  }
};

module.exports = {
  getSubscribers,
  getSubscriberById,
  createSubscriber,
  unsubscribe,
  deleteSubscriber
};