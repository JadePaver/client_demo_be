import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('staff', 'admin'));

const inquiryInclude = {
  template: { select: { id: true, name: true, icon: true, accent: true } },
  user: { select: { id: true, name: true, email: true } },
  responses: {
    include: { author: { select: { id: true, name: true, role: true } } },
    orderBy: { createdAt: 'asc' },
  },
  assignments: {
    include: { user: { select: { id: true, name: true, email: true, role: true } } },
    orderBy: { assignedAt: 'asc' },
  },
  updates: {
    include: { author: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'asc' },
  },
  meetingRequests: {
    orderBy: { createdAt: 'desc' },
  },
};

// ─── Stats ────────────────────────────────────────────────────────────────────

router.get('/stats', async (req, res, next) => {
  try {
    const [total, byStatus] = await Promise.all([
      prisma.contactInquiry.count(),
      prisma.contactInquiry.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);
    const counts = Object.fromEntries(byStatus.map((s) => [s.status, s._count._all]));
    res.json({ total, counts });
  } catch (err) {
    next(err);
  }
});

// ─── Inquiries list ───────────────────────────────────────────────────────────

router.get('/inquiries', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 25);
    const { status, search } = req.query;

    const where = {};
    if (status && status !== 'all') where.status = status;
    if (search?.trim()) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { org: { contains: search } },
      ];
    }

    const [inquiries, total] = await Promise.all([
      prisma.contactInquiry.findMany({
        where,
        include: {
          template: { select: { id: true, name: true, accent: true } },
          user: { select: { id: true, name: true } },
          _count: { select: { responses: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.contactInquiry.count({ where }),
    ]);

    res.json({ inquiries, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
});

// ─── Single inquiry ───────────────────────────────────────────────────────────

router.get('/inquiries/:id', async (req, res, next) => {
  try {
    const inquiry = await prisma.contactInquiry.findUniqueOrThrow({
      where: { id: parseInt(req.params.id) },
      include: inquiryInclude,
    });
    res.json({ inquiry });
  } catch (err) {
    next(err);
  }
});

// ─── Update status ────────────────────────────────────────────────────────────

const statusSchema = z.object({
  status: z.enum(['new', 'reviewed', 'in_progress', 'converted', 'closed']),
});

router.patch('/inquiries/:id/status', validate(statusSchema), async (req, res, next) => {
  try {
    const inquiry = await prisma.contactInquiry.update({
      where: { id: parseInt(req.params.id) },
      data: { status: req.body.status },
      include: inquiryInclude,
    });
    res.json({ inquiry });
  } catch (err) {
    next(err);
  }
});

// ─── Update project settings (title, estimated delivery) ─────────────────────

const projectSettingsSchema = z.object({
  projectTitle: z.string().max(200).trim().nullable().optional(),
  estimatedDelivery: z.string().nullable().optional(),
});

router.patch('/inquiries/:id/settings', validate(projectSettingsSchema), async (req, res, next) => {
  try {
    const data = {};
    if ('projectTitle' in req.body) data.projectTitle = req.body.projectTitle || null;
    if ('estimatedDelivery' in req.body) {
      data.estimatedDelivery = req.body.estimatedDelivery ? new Date(req.body.estimatedDelivery) : null;
    }
    const inquiry = await prisma.contactInquiry.update({
      where: { id: parseInt(req.params.id) },
      data,
      include: inquiryInclude,
    });
    res.json({ inquiry });
  } catch (err) {
    next(err);
  }
});

// ─── Add response ─────────────────────────────────────────────────────────────

const responseSchema = z.object({
  message: z.string().min(1, 'Message is required').max(10000).trim(),
  isInternal: z.boolean().default(false),
});

router.post('/inquiries/:id/responses', validate(responseSchema), async (req, res, next) => {
  try {
    const response = await prisma.inquiryResponse.create({
      data: {
        message: req.body.message,
        isInternal: req.body.isInternal,
        inquiryId: parseInt(req.params.id),
        authorId: req.user.id,
      },
      include: { author: { select: { id: true, name: true, role: true } } },
    });
    res.status(201).json({ response });
  } catch (err) {
    next(err);
  }
});

// ─── Delete response ──────────────────────────────────────────────────────────

router.delete('/responses/:id', async (req, res, next) => {
  try {
    await prisma.inquiryResponse.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ─── Staff users (for team assignment picker) ─────────────────────────────────

router.get('/staff-users', async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      where: { role: { in: ['staff', 'admin'] } },
      select: { id: true, name: true, email: true, role: true },
      orderBy: { name: 'asc' },
    });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

// ─── Team assignments ─────────────────────────────────────────────────────────

const assignmentSchema = z.object({
  userId: z.number().int().positive(),
  role: z.string().max(50).trim().default('Developer'),
});

router.post('/inquiries/:id/assignments', validate(assignmentSchema), async (req, res, next) => {
  try {
    const assignment = await prisma.projectAssignment.upsert({
      where: {
        inquiryId_userId: {
          inquiryId: parseInt(req.params.id),
          userId: req.body.userId,
        },
      },
      create: {
        inquiryId: parseInt(req.params.id),
        userId: req.body.userId,
        role: req.body.role,
      },
      update: { role: req.body.role },
      include: { user: { select: { id: true, name: true, email: true, role: true } } },
    });
    res.status(201).json({ assignment });
  } catch (err) {
    next(err);
  }
});

router.delete('/inquiries/:id/assignments/:userId', async (req, res, next) => {
  try {
    await prisma.projectAssignment.delete({
      where: {
        inquiryId_userId: {
          inquiryId: parseInt(req.params.id),
          userId: parseInt(req.params.userId),
        },
      },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ─── Project updates ──────────────────────────────────────────────────────────

const projectUpdateSchema = z.object({
  title: z.string().min(1, 'Title is required').max(300).trim(),
  content: z.string().min(1, 'Content is required').max(10000).trim(),
  type: z.enum(['update', 'milestone', 'blocker']).default('update'),
  isPublic: z.boolean().default(true),
});

router.post('/inquiries/:id/updates', validate(projectUpdateSchema), async (req, res, next) => {
  try {
    const update = await prisma.projectUpdate.create({
      data: {
        title: req.body.title,
        content: req.body.content,
        type: req.body.type,
        isPublic: req.body.isPublic,
        inquiryId: parseInt(req.params.id),
        authorId: req.user.id,
      },
      include: { author: { select: { id: true, name: true } } },
    });
    res.status(201).json({ update });
  } catch (err) {
    next(err);
  }
});

router.delete('/project-updates/:id', async (req, res, next) => {
  try {
    await prisma.projectUpdate.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ─── Meeting requests ─────────────────────────────────────────────────────────

router.get('/meetings', async (req, res, next) => {
  try {
    const meetings = await prisma.meetingRequest.findMany({
      where: { status: { in: ['pending', 'scheduled'] } },
      include: {
        inquiry: { select: { id: true, name: true, projectTitle: true } },
        requestedBy: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ meetings });
  } catch (err) {
    next(err);
  }
});

const meetingResponseSchema = z.object({
  status: z.enum(['scheduled', 'declined', 'completed']),
  scheduledAt: z.string().optional(),
  meetingLink: z.string().max(500).optional(),
  staffNotes: z.string().max(2000).optional(),
  declineReason: z.string().max(1000).optional(),
});

router.patch('/meetings/:id', validate(meetingResponseSchema), async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (data.scheduledAt) data.scheduledAt = new Date(data.scheduledAt);
    const meeting = await prisma.meetingRequest.update({
      where: { id: parseInt(req.params.id) },
      data,
    });
    res.json({ meeting });
  } catch (err) {
    next(err);
  }
});

export default router;
