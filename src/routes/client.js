import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('client'));

// ─── My inquiries list ────────────────────────────────────────────────────────

router.get('/inquiries', async (req, res, next) => {
  try {
    const inquiries = await prisma.contactInquiry.findMany({
      where: { userId: req.user.id },
      include: {
        template: { select: { id: true, name: true, icon: true, accent: true } },
        _count: { select: { responses: { where: { isInternal: false } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ inquiries });
  } catch (err) {
    next(err);
  }
});

// ─── Single inquiry with full project data ────────────────────────────────────

router.get('/inquiries/:id', async (req, res, next) => {
  try {
    const inquiry = await prisma.contactInquiry.findFirstOrThrow({
      where: { id: parseInt(req.params.id), userId: req.user.id },
      include: {
        template: { select: { id: true, name: true, icon: true, accent: true } },
        responses: {
          where: { isInternal: false },
          include: { author: { select: { id: true, name: true, role: true } } },
          orderBy: { createdAt: 'asc' },
        },
        assignments: {
          include: { user: { select: { id: true, name: true, role: true } } },
          orderBy: { assignedAt: 'asc' },
        },
        updates: {
          where: { isPublic: true },
          include: { author: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'asc' },
        },
        meetingRequests: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    res.json({ inquiry });
  } catch (err) {
    next(err);
  }
});

// ─── Request a meeting ────────────────────────────────────────────────────────

const meetingSchema = z.object({
  topic: z.string().min(1, 'Topic is required').max(300).trim(),
  preferredDates: z.array(
    z.object({ date: z.string().min(1), time: z.string().min(1) })
  ).min(1).max(3),
  message: z.string().max(2000).trim().default(''),
});

router.post('/inquiries/:id/meetings', validate(meetingSchema), async (req, res, next) => {
  try {
    await prisma.contactInquiry.findFirstOrThrow({
      where: { id: parseInt(req.params.id), userId: req.user.id },
      select: { id: true },
    });
    const meeting = await prisma.meetingRequest.create({
      data: {
        topic: req.body.topic,
        preferredDates: req.body.preferredDates,
        message: req.body.message,
        inquiryId: parseInt(req.params.id),
        requestedById: req.user.id,
      },
    });
    res.status(201).json({ meeting });
  } catch (err) {
    next(err);
  }
});

export default router;
