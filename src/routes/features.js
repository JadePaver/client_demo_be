import { Router } from 'express';
import prisma from '../lib/prisma.js';

const router = Router();

/**
 * GET /api/features
 * Returns all features, optionally filtered by ?category=<value>.
 */
router.get('/', async (req, res, next) => {
  try {
    const { category } = req.query;

    const where = category ? { category: { equals: category } } : undefined;

    const features = await prisma.feature.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    res.json({ data: features, count: features.length });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/features/categories
 * Returns the distinct list of feature categories.
 * Must be declared before /:id so it is not swallowed by the id route.
 */
router.get('/categories', async (_req, res, next) => {
  try {
    const rows = await prisma.feature.findMany({
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
    });
    res.json({ data: rows.map((r) => r.category) });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/features/:id
 * Returns a single feature by its string ID.
 */
router.get('/:id', async (req, res, next) => {
  try {
    const feature = await prisma.feature.findUnique({
      where: { id: req.params.id },
    });

    if (!feature) {
      return res.status(404).json({ error: 'Feature not found.' });
    }

    res.json({ data: feature });
  } catch (err) {
    next(err);
  }
});

export default router;
