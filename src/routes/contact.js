import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { validate } from '../middleware/validate.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

// Valid budget and timeline options (mirrors ContactPage.jsx)
const BUDGETS = ['Under $15k', '$15k – $40k', '$40k – $100k', '$100k+', 'Not sure yet', ''];
const TIMELINES = ['ASAP', '1–3 months', '3–6 months', '6+ months', 'Just exploring', ''];
const STATUSES = ['new', 'reviewed', 'in_progress', 'converted', 'closed'];

const contactSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200).trim(),
  org: z.string().max(200).trim().default(''),
  email: z.string().email('Enter a valid email address').max(320).trim(),
  phone: z.string().max(50).trim().default(''),
  templateId: z.string().max(50).trim().nullable().optional(),
  budget: z.enum([...BUDGETS]).default(''),
  timeline: z.enum([...TIMELINES]).default(''),
  message: z.string().min(1, 'Message is required').max(10000).trim(),
  selectedFeatures: z.array(z.string().max(50)).max(15).default([]),
});

const statusSchema = z.object({
  status: z.enum(STATUSES),
});

/**
 * POST /api/contact
 * Stores a new lead / proposal request.
 */
router.post('/', optionalAuth, validate(contactSchema), async (req, res, next) => {
  try {
    const { templateId, ...rest } = req.body;

    // Verify the templateId exists when provided
    if (templateId) {
      const exists = await prisma.template.findUnique({ where: { id: templateId }, select: { id: true } });
      if (!exists) {
        return res.status(422).json({ error: 'Unknown templateId.', fields: { templateId: ['Invalid template selected.'] } });
      }
    }

    // Link to the authenticated client account when available
    const userId = req.user?.role === 'client' ? req.user.id : null;

    const inquiry = await prisma.contactInquiry.create({
      data: {
        ...rest,
        templateId: templateId ?? null,
        userId,
      },
      include: { template: { select: { id: true, name: true, slug: true } } },
    });

    res.status(201).json({ data: inquiry });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/contact
 * Lists all inquiries (admin use). Supports ?status=, ?page=, ?limit= query params.
 */
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;
    const { status } = req.query;

    const where = status ? { status } : undefined;

    const [inquiries, total] = await Promise.all([
      prisma.contactInquiry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: { template: { select: { id: true, name: true, slug: true } } },
      }),
      prisma.contactInquiry.count({ where }),
    ]);

    res.json({
      data: inquiries,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/contact/:id
 * Returns a single inquiry by numeric ID.
 */
router.get('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID.' });

    const inquiry = await prisma.contactInquiry.findUnique({
      where: { id },
      include: { template: { select: { id: true, name: true, slug: true } } },
    });

    if (!inquiry) return res.status(404).json({ error: 'Inquiry not found.' });

    res.json({ data: inquiry });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/contact/:id/status
 * Updates the CRM status of an inquiry (new → reviewed → converted / closed).
 */
router.patch('/:id/status', validate(statusSchema), async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID.' });

    const inquiry = await prisma.contactInquiry.update({
      where: { id },
      data: { status: req.body.status },
    });

    res.json({ data: inquiry });
  } catch (err) {
    next(err);
  }
});

export default router;
