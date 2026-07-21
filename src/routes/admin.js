import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  _count: { select: { inquiries: true, responses: true } },
};

// ─── Stats overview ───────────────────────────────────────────────────────────

router.get('/stats', async (req, res, next) => {
  try {
    const [totalUsers, byRole, totalInquiries, totalResponses] = await Promise.all([
      prisma.user.count(),
      prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
      prisma.contactInquiry.count(),
      prisma.inquiryResponse.count(),
    ]);
    const roleCounts = Object.fromEntries(byRole.map((r) => [r.role, r._count._all]));
    res.json({ totalUsers, totalInquiries, totalResponses, roleCounts });
  } catch (err) {
    next(err);
  }
});

// ─── List users ───────────────────────────────────────────────────────────────

router.get('/users', async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 25);
    const { role, search } = req.query;

    const where = {};
    if (role && role !== 'all') where.role = role;
    if (search?.trim()) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: userSelect,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ users, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
});

// ─── Create user ──────────────────────────────────────────────────────────────

const createSchema = z.object({
  name:     z.string().min(1, 'Name is required').max(200).trim(),
  email:    z.string().email('Invalid email').max(320).trim().toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  role:     z.enum(['client', 'staff', 'admin']).default('client'),
});

router.post('/users', validate(createSchema), async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

    const hash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hash, role },
      select: userSelect,
    });
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

// ─── Update user profile / role ───────────────────────────────────────────────

const updateSchema = z.object({
  name:  z.string().min(1).max(200).trim().optional(),
  email: z.string().email().max(320).trim().toLowerCase().optional(),
  role:  z.enum(['client', 'staff', 'admin']).optional(),
});

router.patch('/users/:id', validate(updateSchema), async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    if (id === req.user.id && req.body.role && req.body.role !== 'admin') {
      return res.status(400).json({ error: 'You cannot change your own role.' });
    }
    if (req.body.email) {
      const conflict = await prisma.user.findFirst({ where: { email: req.body.email, NOT: { id } } });
      if (conflict) return res.status(409).json({ error: 'Email is already in use by another account.' });
    }
    const user = await prisma.user.update({
      where: { id },
      data: req.body,
      select: userSelect,
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// ─── Reset password ───────────────────────────────────────────────────────────

const passwordSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

router.patch('/users/:id/password', validate(passwordSchema), async (req, res, next) => {
  try {
    const hash = await bcrypt.hash(req.body.password, 10);
    await prisma.user.update({
      where: { id: parseInt(req.params.id) },
      data: { password: hash },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ─── Delete user ──────────────────────────────────────────────────────────────

router.delete('/users/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    if (id === req.user.id) {
      return res.status(400).json({ error: 'You cannot delete your own account.' });
    }
    // Check for authored responses — FK will block deletion
    const responseCount = await prisma.inquiryResponse.count({ where: { authorId: id } });
    if (responseCount > 0) {
      return res.status(409).json({
        error: `Cannot delete — this user has authored ${responseCount} response(s). Reassign or delete their responses first.`,
      });
    }
    await prisma.user.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
