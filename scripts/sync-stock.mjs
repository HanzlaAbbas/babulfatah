#!/usr/bin/env node
// ============================================================================
// Bab-ul-Fatah — LIVE STOCK SYNC v3.0
// Re-fetches live stock/availability from all 3 sources and syncs to DB.
// Safe to run daily — fully idempotent.
//
// Run: node --env-file=.env scripts/sync-stock.mjs
// ============================================================================

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({ log: ['warn', 'error'] });

function log(level, msg) {
  const t = new Date().toISOString().slice(11, 23);
  const icon = { INFO: 'ℹ️ ', SUCCESS: '✅', WARN: '⚠️ ', ERROR: '❌' }[level] || '  ';
  console.log(`${icon} [${t}] ${msg}`);
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ── 1. Darussalam Live Stock ──────────────────────────────────────────────────

async function fetchDarussalamStock() {
  log('INFO', 'Fetching live stock from Darussalam.pk...');
  const stockMap = new Map(); // slug → { available, stock }
  let page = 1;

  while (true) {
    const url = `https://darussalam.pk/collections/all/products.json?limit=250&page=${page}`;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BabulFatah-Bot/3.0)' }
      });
      if (!res.ok || res.status === 404) break;
      const data = await res.json();
      if (!data.products?.length) break;

      for (const sp of data.products) {
        if (!sp.title) continue;
        const slug = sp.title.toLowerCase().trim()
          .replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-')
          .replace(/-+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
        const available = sp.variants?.some(v => v.available !== false) ?? false;
        const qty = sp.variants?.[0]?.inventory_quantity;
        stockMap.set(slug, {
          available,
          stock: available ? (qty != null ? Math.max(qty, 1) : 10) : 0,
          price: parseFloat(sp.variants?.[0]?.price) || null,
        });
      }

      log('INFO', `  Darussalam page ${page}: ${data.products.length} products`);
      page++;
      await sleep(400);
    } catch (e) {
      log('WARN', `  Darussalam page ${page} error: ${e.message}`);
      break;
    }
  }

  log('SUCCESS', `Darussalam stock map: ${stockMap.size} entries`);
  return stockMap;
}

// ── 2. Goodword Live Stock ────────────────────────────────────────────────────

async function fetchGoodwordStock() {
  log('INFO', 'Fetching live stock from Goodword Books...');
  const stockMap = new Map();

  for (let page = 1; page <= 20; page++) {
    const url = `https://www.goodwordbooks.com/products.json?limit=250&page=${page}`;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BabulFatah-Bot/3.0)' }
      });
      if (!res.ok) break;
      const data = await res.json();
      if (!data.products?.length) break;

      for (const sp of data.products) {
        const slug = 'goodword-' + sp.title.toLowerCase().trim()
          .replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-')
          .replace(/-+/g, '-').slice(0, 80);
        const available = sp.variants?.some(v => v.available !== false) ?? false;
        stockMap.set(slug, {
          available,
          stock: available ? 10 : 0,
          price: parseFloat(sp.variants?.[0]?.price) || null,
        });
      }

      log('INFO', `  Goodword page ${page}: ${data.products.length} products`);
      if (data.products.length < 250) break;
      await sleep(500);
    } catch (e) {
      log('WARN', `  Goodword page ${page} error: ${e.message}`);
      break;
    }
  }

  log('SUCCESS', `Goodword stock map: ${stockMap.size} entries`);
  return stockMap;
}

// ── 3. Apply Stock Updates to DB ──────────────────────────────────────────────

async function applyStockUpdates(stockMap, label) {
  let updated = 0;
  let unchanged = 0;
  let notFound = 0;

  // Fetch all products from DB whose tags match the source label
  const dbProducts = await prisma.product.findMany({
    select: { id: true, slug: true, stock: true, price: true },
  });

  for (const product of dbProducts) {
    const live = stockMap.get(product.slug);
    if (!live) { notFound++; continue; }

    const newStock = live.stock;
    const stockChanged = newStock !== product.stock;
    const newPrice = live.price;
    const priceChanged = newPrice && Math.abs(newPrice - product.price) > 1;

    if (stockChanged || priceChanged) {
      await prisma.product.update({
        where: { id: product.id },
        data: {
          ...(stockChanged ? { stock: newStock } : {}),
          ...(priceChanged && newPrice ? { price: Math.round(newPrice * 100) / 100 } : {}),
        },
      });
      updated++;
    } else {
      unchanged++;
    }
  }

  log('SUCCESS', `${label}: 🔄 ${updated} updated | ✓ ${unchanged} unchanged | ❓ ${notFound} not in DB`);
  return updated;
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const start = Date.now();
  console.log('\n' + '═'.repeat(70));
  console.log('  Bab-ul-Fatah — Live Stock Sync v3.0');
  console.log('═'.repeat(70) + '\n');

  await prisma.$connect();
  const totalBefore = await prisma.product.count();
  log('INFO', `DB has ${totalBefore} total products`);

  // Run stock syncs in parallel for speed
  const [darussalamStock, goodwordStock] = await Promise.all([
    fetchDarussalamStock(),
    fetchGoodwordStock(),
  ]);

  // Merge maps (Darussalam takes priority on price, Goodword on its own slugs)
  const merged = new Map([...darussalamStock, ...goodwordStock]);

  const totalUpdated = await applyStockUpdates(merged, 'All Sources');

  await prisma.$disconnect();

  console.log('\n' + '═'.repeat(70));
  console.log('  STOCK SYNC COMPLETE');
  console.log('═'.repeat(70));
  console.log(`  Total DB products  : ${totalBefore}`);
  console.log(`  Records updated    : ${totalUpdated}`);
  console.log(`  Time               : ${((Date.now() - start) / 1000).toFixed(1)}s`);
  console.log('═'.repeat(70) + '\n');
}

main().catch(e => {
  log('ERROR', e.message);
  prisma.$disconnect();
  process.exit(1);
});
