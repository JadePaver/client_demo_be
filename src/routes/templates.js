import { Router } from 'express';
import prisma from '../lib/prisma.js';

const router = Router();

/**
 * GET /api/templates
 * Returns all templates, optionally filtered by ?category=<value>.
 */
router.get('/', async (req, res, next) => {
  try {
    const { category } = req.query;

    const where = category ? { category: { equals: category } } : undefined;

    const templates = await prisma.template.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    res.json({ data: templates, count: templates.length });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/templates/categories
 * Returns the distinct list of template categories.
 * Must be declared before /:slug so it is not swallowed by the slug route.
 */
router.get('/categories', async (_req, res, next) => {
  try {
    const rows = await prisma.template.findMany({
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
 * GET /api/templates/:slug
 * Returns a single template by its URL slug.
 */
router.get('/:slug', async (req, res, next) => {
  try {
    const template = await prisma.template.findUnique({
      where: { slug: req.params.slug },
    });

    if (!template) {
      return res.status(404).json({ error: 'Template not found.' });
    }

    res.json({ data: template });
  } catch (err) {
    next(err);
  }
});

export default router;
