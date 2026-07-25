#!/usr/bin/env node
// ============================================================================
// Bab-ul-Fatah — CATALOG IMPORTER v3.0
// Reads scraped JSON files and upserts everything into Neon PostgreSQL via Prisma
//
// Run:
//   node --env-file=.env scripts/import-catalog.mjs                  # all sources
//   node --env-file=.env scripts/import-catalog.mjs --darussalam     # one source
//   node --env-file=.env scripts/import-catalog.mjs --goodword --iiph
// ============================================================================

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOWNLOAD_DIR = path.join(__dirname, '..', 'download');

const prisma = new PrismaClient({ log: ['warn', 'error'] });

// ── Helpers ──────────────────────────────────────────────────────────────────

function log(level, msg) {
  const t = new Date().toISOString().slice(11, 23);
  const icon = { INFO: 'ℹ️ ', SUCCESS: '✅', WARN: '⚠️ ', ERROR: '❌' }[level] || '  ';
  console.log(`${icon} [${t}] ${msg}`);
}

function chunk(arr, size) {
  const result = [];
  for (let i = 0; i < arr.length; i += size) result.push(arr.slice(i, i + size));
  return result;
}

function slugify(text) {
  return text.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || `item-${Date.now()}`;
}

// ── Category Builder ──────────────────────────────────────────────────────────
// Given breadcrumbs like ['Books', 'Quran', 'Tafseer'],
// ensure all nodes exist and return the deepest category's ID.

const categoryCache = new Map(); // "Books|Quran|Tafseer" → categoryId

async function ensureCategoryPath(breadcrumbs) {
  const cacheKey = breadcrumbs.join('|');
  if (categoryCache.has(cacheKey)) return categoryCache.get(cacheKey);

  let parentId = null;
  let lastId = null;

  for (const name of breadcrumbs) {
    const slug = slugify(name);
    const existing = await prisma.category.findFirst({
      where: { slug, parentId: parentId ?? null },
    });

    if (existing) {
      lastId = existing.id;
      parentId = existing.id;
    } else {
      const created = await prisma.category.create({
        data: { name, slug, parentId: parentId ?? null },
      });
      lastId = created.id;
      parentId = created.id;
      log('INFO', `  Created category: ${breadcrumbs.slice(0, breadcrumbs.indexOf(name) + 1).join(' → ')}`);
    }
  }

  categoryCache.set(cacheKey, lastId);
  return lastId;
}

// ── Author Builder ────────────────────────────────────────────────────────────

const authorCache = new Map();

async function ensureAuthor(name) {
  if (!name) return null;
  const norm = name.trim();
  if (!norm) return null;
  if (authorCache.has(norm)) return authorCache.get(norm);

  const existing = await prisma.author.findFirst({ where: { name: norm } });
  if (existing) { authorCache.set(norm, existing.id); return existing.id; }

  const created = await prisma.author.create({ data: { name: norm } });
  authorCache.set(norm, created.id);
  return created.id;
}

// ── Main Importer ─────────────────────────────────────────────────────────────

async function importCatalogFile(filePath, label) {
  if (!fs.existsSync(filePath)) {
    log('WARN', `  ${label}: file not found → ${filePath}. Run scraper first.`);
    return { inserted: 0, updated: 0, skipped: 0 };
  }

  const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  const products = data.products || data;
  log('INFO', `${label}: ${products.length} products to import`);

  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  let errorCount = 0;

  for (let i = 0; i < products.length; i++) {
    const p = products[i];

    if (!p.title || !p.slug) { skipped++; continue; }
    if (p.price === null || p.price === undefined || p.price < 0) { skipped++; continue; }

    try {
      // 1. Ensure category exists
      const breadcrumbs = p.categoryBreadcrumbs || ['Books', 'General'];
      const categoryId = await ensureCategoryPath(breadcrumbs);

      // 2. Ensure author exists
      const authorId = await ensureAuthor(p.authorName);

      // 3. Upsert the product
      const productData = {
        title: p.title,
        slug: p.slug,
        description: p.description || `${p.title} — available at Bab-ul-Fatah.`,
        price: Math.round(p.price * 100) / 100,
        stock: p.stock ?? 10,
        language: p.language || 'URDU',
        sku: p.sku || null,
        categoryId,
        authorId: authorId || null,
        tags: p.source || null,
      };

      const existing = await prisma.product.findUnique({ where: { slug: p.slug } });

      if (existing) {
        // Update price and stock, but don't overwrite manually-set descriptions
        await prisma.product.update({
          where: { slug: p.slug },
          data: {
            price: productData.price,
            stock: productData.stock,
            // Only update description if it looks AI/auto-generated (very short)
            ...(existing.description.length < 100 ? { description: productData.description } : {}),
          },
        });
        updated++;
      } else {
        const created = await prisma.product.create({ data: productData });

        // 4. Insert images
        if (p.images && p.images.length > 0) {
          const validImages = p.images
            .filter(url => url && url.startsWith('http'))
            .slice(0, 5) // max 5 images per product
            .map((url, order) => ({ url, altText: p.title, order, productId: created.id }));

          if (validImages.length > 0) {
            await prisma.image.createMany({ data: validImages, skipDuplicates: true });
          }
        }
        inserted++;
      }

      if ((i + 1) % 100 === 0) {
        log('INFO', `  ${label}: ${i + 1}/${products.length} processed (✅${inserted} new, 🔄${updated} updated, ⏭️${skipped} skipped)`);
      }
    } catch (e) {
      errorCount++;
      if (errorCount <= 5) log('WARN', `  ${label}: Error on "${p.title}": ${e.message}`);
      skipped++;
    }
  }

  log('SUCCESS', `${label}: ✅ ${inserted} new | 🔄 ${updated} updated | ⏭️ ${skipped} skipped`);
  return { inserted, updated, skipped };
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const start = Date.now();
  console.log('\n' + '═'.repeat(70));
  console.log('  Bab-ul-Fatah — Catalog Importer v3.0');
  console.log('  Importing scraped data into Neon PostgreSQL');
  console.log('═'.repeat(70) + '\n');

  await prisma.$connect();
  const existingCount = await prisma.product.count();
  log('INFO', `Database currently has ${existingCount} products`);

  const args = process.argv.slice(2);
  const runAll = args.length === 0;
  const runDarussalam = runAll || args.includes('--darussalam');
  const runGoodword = runAll || args.includes('--goodword');
  const runIiph = runAll || args.includes('--iiph');

  const stats = { inserted: 0, updated: 0, skipped: 0 };

  const addStats = (s) => {
    stats.inserted += s.inserted;
    stats.updated += s.updated;
    stats.skipped += s.skipped;
  };

  if (runDarussalam) {
    console.log('\n── Darussalam.pk ──');
    addStats(await importCatalogFile(
      path.join(DOWNLOAD_DIR, 'scraped-darussalam.json'),
      'Darussalam'
    ));
  }

  if (runGoodword) {
    console.log('\n── Goodword Books ──');
    addStats(await importCatalogFile(
      path.join(DOWNLOAD_DIR, 'scraped-goodword.json'),
      'Goodword'
    ));
  }

  if (runIiph) {
    console.log('\n── IIPH Pakistan ──');
    addStats(await importCatalogFile(
      path.join(DOWNLOAD_DIR, 'scraped-iiph.json'),
      'IIPH'
    ));
  }

  const newCount = await prisma.product.count();
  await prisma.$disconnect();

  console.log('\n' + '═'.repeat(70));
  console.log('  IMPORT COMPLETE');
  console.log('═'.repeat(70));
  console.log(`  New products    : ${stats.inserted}`);
  console.log(`  Updated stock   : ${stats.updated}`);
  console.log(`  Skipped/Errors  : ${stats.skipped}`);
  console.log(`  DB total before : ${existingCount}`);
  console.log(`  DB total after  : ${newCount}`);
  console.log(`  Time            : ${((Date.now() - start) / 1000).toFixed(1)}s`);
  console.log('═'.repeat(70) + '\n');
}

main().catch(e => {
  log('ERROR', e.message);
  console.error(e);
  prisma.$disconnect();
  process.exit(1);
});
