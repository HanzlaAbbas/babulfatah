#!/usr/bin/env node
// ============================================================================
// Bab-ul-Fatah — MASTER SCRAPER v3.0
// Scrapes 3 sources:
//   1. Darussalam.pk        → Shopify /products.json  (most complete)
//   2. Goodword Books       → goodwordbooks.com Shopify API
//   3. IIPH Pakistan        → zamzampublishers.com.pk HTML
// Output: download/scraped-darussalam.json
//         download/scraped-goodword.json
//         download/scraped-iiph.json
// ============================================================================

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOWNLOAD_DIR = path.join(__dirname, '..', 'download');

// ── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function log(level, msg) {
  const t = new Date().toISOString().slice(11, 23);
  const icon = { INFO: 'ℹ️ ', SUCCESS: '✅', WARN: '⚠️ ', ERROR: '❌' }[level] || '  ';
  console.log(`${icon} [${t}] ${msg}`);
}

function stripHtml(html) {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/&#8217;/g, "'").replace(/&#8216;/g, "'").replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"').replace(/&#8211;/g, '-').replace(/&#8212;/g, '—')
    .replace(/&#8360;/g, '₨').replace(/&#038;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function slugify(text) {
  return text.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || `item-${Date.now()}`;
}

function detectLanguage(title, description = '') {
  const text = `${title} ${description}`;
  if (/[\u0600-\u06FF]/.test(text)) return 'URDU';
  if (/\bArabic\b|\bArabic\b|العربية|القرآن/i.test(text)) return 'ARABIC';
  const latinRatio = (text.match(/[a-zA-Z]/g) || []).length / Math.max(text.length, 1);
  return latinRatio > 0.5 ? 'ENGLISH' : 'URDU';
}

function cleanImageUrl(url) {
  if (!url) return null;
  if (url.startsWith('//')) url = 'https:' + url;
  // Remove Shopify dimension suffix to get original: -300x400.jpg → .jpg
  url = url.replace(/(_\d+x\d*|_\d*x\d+)\.(jpg|jpeg|png|webp|gif)/i, '.$2');
  return url;
}

// ── Category Taxonomy (Darussalam tags → our hierarchy) ──────────────────────

const CATEGORY_RULES = [
  // Quran
  { tags: ['Translation', 'Quran Translation'], category: ['Books', 'Quran', 'Translation'] },
  { tags: ['Tafseer', 'Tafseer Quran Hadith', 'Tafsir'], category: ['Books', 'Quran', 'Tafseer'] },
  { tags: ['Tajweed'], category: ['Books', 'Quran', 'Tajweed'] },
  { tags: ['Parah/Parts', 'Para'], category: ['Books', 'Quran', 'Parah Parts'] },
  { tags: ['Mushaf', 'Quran (Mushaf)'], category: ['Books', 'Quran', 'Mushaf'] },
  // Hadith
  { tags: ['Sahah e Sitta', 'Sahahe Sitta'], category: ['Books', 'Hadith', 'Sahah e Sitta'] },
  { tags: ['Ahadith e Nabvi'], category: ['Books', 'Hadith', 'Ahadith e Nabvi'] },
  { tags: ['Ahadith Qudsi'], category: ['Books', 'Hadith', 'Ahadith Qudsi'] },
  { tags: ['Hadith', 'Hadith Publications'], category: ['Books', 'Hadith'] },
  // Biography
  { tags: ["Prophet's Seerah", 'Seerah', "Seerah Books of Prophet ﷺ"], category: ['Books', 'Biography', 'Prophets Seerah'] },
  { tags: ['Companions of Prophet (SAW)', 'Seerat e Shabah'], category: ['Books', 'Biography', 'Companions'] },
  { tags: ['Imams & Scholars'], category: ['Books', 'Biography', 'Imams Scholars'] },
  { tags: ['Biography'], category: ['Books', 'Biography'] },
  // Family
  { tags: ['Women'], category: ['Books', 'Family', 'Women'] },
  { tags: ['Children', "Kids/Children", "Muslim Children's Books"], category: ['Books', 'Family', 'Children'] },
  { tags: ['Marital Relations'], category: ['Books', 'Family', 'Marital Relations'] },
  { tags: ['Family'], category: ['Books', 'Family'] },
  // Pillars of Islam
  { tags: ['Prayer/Supplication', 'Prayer', 'Supplication', 'Dua'], category: ['Books', 'Pillars of Islam', 'Prayer Supplication'] },
  { tags: ['Fasting', 'Ramadan Fasting'], category: ['Books', 'Pillars of Islam', 'Fasting'] },
  { tags: ['Hajj/Umrah', 'Hajj and Umrah', 'Hajj Umrah Essentials'], category: ['Books', 'Pillars of Islam', 'Hajj Umrah'] },
  { tags: ['Faith/Aqeedah', 'Aqeedah', 'Aqidah'], category: ['Books', 'Pillars of Islam', 'Faith Aqeedah'] },
  { tags: ['Zakaat'], category: ['Books', 'Pillars of Islam', 'Zakaat'] },
  { tags: ['Pillars of Islam'], category: ['Books', 'Pillars of Islam'] },
  // Knowledge / Education
  { tags: ['Education', 'Dars e Nizami (Educational Curriculum)'], category: ['Books', 'Education Fiqh'] },
  { tags: ['Fiqh', 'Islamic Law', 'Islamic Jurisprudence'], category: ['Books', 'Education Fiqh'] },
  { tags: ['History', 'Islamic History'], category: ['Books', 'History'] },
  { tags: ['Dawah'], category: ['Books', 'Dawah'] },
  { tags: ['Science', 'Islamic Science'], category: ['Books', 'Science'] },
  { tags: ['Health'], category: ['Books', 'Health'] },
  { tags: ['Spirituality', 'Tasawwuf'], category: ['Books', 'Spirituality'] },
  { tags: ['Reference'], category: ['Books', 'Reference'] },
  { tags: ['Lifestyle'], category: ['Books', 'Lifestyle'] },
  // Publishers (before generic)
  { tags: ['Goodword'], category: ['Books', 'Goodword Books'] },
  { tags: ['IIPH'], category: ['Books', 'IIPH'] },
  // Islamic Products
  { tags: ['Tasbeeh'], category: ['Islamic Products', 'Tasbeeh'] },
  { tags: ['Quran Rehal', 'Rehal'], category: ['Islamic Products', 'Quran Rehal'] },
  { tags: ['Bakhoor', 'Intense Burner'], category: ['Islamic Products', 'Bakhoor'] },
  { tags: ['Dates'], category: ['Islamic Products', 'Dates'] },
  { tags: ['Food Items', 'Healthy Food Items', 'Talbeena/Shilajeet/All Others'], category: ['Islamic Products', 'Healthy Food Items'] },
  { tags: ['Arabic Table Decor', 'Arabic Wall Art', 'Wall Art', 'Home Decor'], category: ['Islamic Products', 'Home Decor'] },
  { tags: ['Calligraphy', 'Calligraphy Inks'], category: ['Islamic Products', 'Calligraphy'] },
  { tags: ['Ramadan'], category: ['Islamic Products', 'Ramadan'] },
  { tags: ['Janamaz', 'Prayer Mat/Cap/Tasbeeh', 'Prayer Mat'], category: ['Islamic Products', 'Janamaz'] },
  { tags: ['Islamic Caps/Shumagh Romal', 'Prayer Cap', 'Islamic Caps'], category: ['Islamic Products', 'Islamic Caps'] },
  { tags: ['Islamic Products'], category: ['Islamic Products'] },
  // Generic catch-all (MUST be last)
  { tags: ['Books', 'All Books'], category: ['Books', 'General'] },
];

const SKIP_TAGS = new Set([
  'Best Selling Products', 'Mega Year End Sale', 'New Arrivals', 'Top Rated Books',
  'pickup-only', 'All Books', 'All Others', 'Products', 'Other Products', 'Others',
  'Darussalam Publishers', 'Darussalam Research Center', 'Darul Iblagh',
  'Daar ul Noor Islamabad', 'Darul Khalood', 'Ammanulla Vadakkangra',
  'Darussalam', 'Arabic Books', 'Goodword', 'IIPH',
]);

function resolveCategory(tags) {
  const clean = tags.filter(t => !t.endsWith('Authors') && !SKIP_TAGS.has(t));
  for (const rule of CATEGORY_RULES) {
    if (rule.tags.some(rt => clean.includes(rt))) return rule.category;
  }
  return ['Books', 'General'];
}

function resolveAuthor(tags, vendor) {
  for (const tag of tags) {
    if (tag.endsWith('Authors')) {
      return tag.replace(/ Authors$/i, '').trim();
    }
  }
  const nonAuthor = new Set(['Darussalam', 'Darussalam Publishers', 'Goodword', '', 'Products', 'IIPH', 'Islamic Products']);
  if (vendor && !nonAuthor.has(vendor.trim())) return vendor.trim();
  return null;
}

function generateSku(category, title) {
  const prefix = category.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3).padEnd(3, 'X');
  let hash = 0;
  for (let i = 0; i < title.length; i++) hash = (hash * 31 + title.charCodeAt(i)) & 0xfff;
  return `BF-${prefix}-${String(hash).padStart(3, '0')}`;
}

// ═══════════════════════════════════════════════════════════════════════════
// SOURCE 1 — Darussalam.pk
// ═══════════════════════════════════════════════════════════════════════════

async function scrapeDarussalam() {
  log('INFO', '═══════════════════════════════════════');
  log('INFO', 'SOURCE 1: Darussalam.pk (Shopify API)');
  log('INFO', '═══════════════════════════════════════');

  const BASE = 'https://darussalam.pk/collections/all/products.json';
  const all = [];
  let page = 1;

  while (true) {
    const url = `${BASE}?limit=250&page=${page}`;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BabulFatah-Bot/3.0)', Accept: 'application/json' }
      });
      if (!res.ok) {
        if (res.status === 404) break;
        log('WARN', `Page ${page}: HTTP ${res.status}. Retrying...`);
        await sleep(3000);
        continue;
      }
      const data = await res.json();
      const products = data.products || [];
      if (products.length === 0) break;
      all.push(...products);
      log('INFO', `  Page ${page}: +${products.length} (total: ${all.length})`);
      page++;
      await sleep(500);
    } catch (e) {
      log('WARN', `Page ${page} error: ${e.message}. Retrying...`);
      await sleep(3000);
    }
  }

  log('SUCCESS', `Darussalam: ${all.length} raw products fetched`);

  // Normalize
  const seenSlugs = new Map();
  const catalog = [];

  for (const sp of all) {
    if (!sp.title?.trim()) continue;

    const title = sp.title.trim();
    const vendor = sp.vendor?.trim() || '';
    const tags = Array.isArray(sp.tags)
      ? sp.tags
      : (sp.tags || '').split(',').map(t => t.trim()).filter(Boolean);

    const price = parseFloat(sp.variants?.[0]?.price) || 0;
    const stock = sp.variants?.[0]?.inventory_quantity ?? 15;
    const available = sp.variants?.some(v => v.available !== false) ?? true;
    const rawDesc = stripHtml(sp.body_html || '');
    const breadcrumbs = resolveCategory(tags);
    const authorName = resolveAuthor(tags, vendor);
    const language = detectLanguage(title, rawDesc);
    const deepest = breadcrumbs[breadcrumbs.length - 1] || 'Books';
    const sku = generateSku(deepest, title);

    const images = (sp.images || [])
      .map(img => cleanImageUrl(img.src))
      .filter(url => url && !url.toLowerCase().includes('logo'));

    // Handle duplicate slugs
    let slug = slugify(title);
    const seen = seenSlugs.get(slug) || 0;
    if (seen > 0) slug = `${slug}-${seen}`;
    seenSlugs.set(slugify(title), seen + 1);

    catalog.push({
      source: 'darussalam.pk',
      title,
      slug,
      description: rawDesc || `Discover ${title} at Bab-ul-Fatah — authentic Islamic books in Pakistan.`,
      price: Math.max(0, price),
      stock: available ? Math.max(stock, 1) : 0,
      language,
      sku,
      categoryBreadcrumbs: breadcrumbs,
      authorName,
      images,
      extractedAt: new Date().toISOString(),
    });
  }

  const outPath = path.join(DOWNLOAD_DIR, 'scraped-darussalam.json');
  fs.writeFileSync(outPath, JSON.stringify({ total: catalog.length, products: catalog }, null, 2));
  log('SUCCESS', `Darussalam: ${catalog.length} products → ${outPath}`);
  return catalog;
}

// ═══════════════════════════════════════════════════════════════════════════
// SOURCE 2 — Goodword Books (goodwordbooks.com Shopify)
// ═══════════════════════════════════════════════════════════════════════════

async function scrapeGoodword() {
  log('INFO', '═══════════════════════════════════════');
  log('INFO', 'SOURCE 2: Goodword Books (Shopify API)');
  log('INFO', '═══════════════════════════════════════');

  const all = [];
  for (let page = 1; page <= 20; page++) {
    const url = `https://www.goodwordbooks.com/products.json?limit=250&page=${page}`;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BabulFatah-Bot/3.0)', Accept: 'application/json' }
      });
      if (!res.ok) { log('WARN', `Goodword page ${page}: HTTP ${res.status}`); break; }
      const data = await res.json();
      if (!data.products || data.products.length === 0) break;
      all.push(...data.products);
      log('INFO', `  Page ${page}: +${data.products.length} (total: ${all.length})`);
      if (data.products.length < 250) break;
      await sleep(600);
    } catch (e) {
      log('WARN', `Goodword page ${page} error: ${e.message}`);
      break;
    }
  }

  log('SUCCESS', `Goodword: ${all.length} raw products fetched`);

  const seenSlugs = new Map();
  const catalog = [];

  for (const sp of all) {
    if (!sp.title?.trim()) continue;

    const title = sp.title.trim();
    const rawDesc = stripHtml(sp.body_html || '');
    const price = parseFloat(sp.variants?.[0]?.price) || 0;
    const available = sp.variants?.some(v => v.available !== false) ?? true;

    const images = (sp.images || [])
      .map(img => cleanImageUrl(img.src))
      .filter(Boolean);

    let slug = slugify('goodword-' + title);
    const seen = seenSlugs.get(slug) || 0;
    if (seen > 0) slug = `${slug}-${seen}`;
    seenSlugs.set(slugify('goodword-' + title), seen + 1);

    const authorName = sp.vendor && !['Goodword', 'Goodword Books'].includes(sp.vendor.trim())
      ? sp.vendor.trim()
      : null;

    // Convert price: if price is in USD/INR (goodword international), convert to PKR
    // PKR ≈ 280x USD; ≈ 3.4x INR. If price < 50, treat as USD → PKR
    let pkrPrice = price;
    if (price > 0 && price < 100) pkrPrice = Math.round(price * 280);      // USD
    else if (price > 0 && price < 500) pkrPrice = Math.round(price * 3.4); // INR
    // else already likely in PKR (Darussalam-sourced)

    catalog.push({
      source: 'goodwordbooks.com',
      title,
      slug,
      description: rawDesc || `${title} — a Goodword publication available at Bab-ul-Fatah.`,
      price: Math.max(0, pkrPrice),
      stock: available ? 10 : 0,
      language: detectLanguage(title, rawDesc),
      sku: generateSku('GWD', title),
      categoryBreadcrumbs: ['Books', 'Goodword Books'],
      authorName,
      images,
      extractedAt: new Date().toISOString(),
    });
  }

  const outPath = path.join(DOWNLOAD_DIR, 'scraped-goodword.json');
  fs.writeFileSync(outPath, JSON.stringify({ total: catalog.length, products: catalog }, null, 2));
  log('SUCCESS', `Goodword: ${catalog.length} products → ${outPath}`);
  return catalog;
}

// ═══════════════════════════════════════════════════════════════════════════
// SOURCE 3 — IIPH Pakistan (zamzampublishers.com.pk HTML)
// ═══════════════════════════════════════════════════════════════════════════

function parseIiphHtml(html) {
  const products = [];

  // Extract product blocks — each WooCommerce product card is inside <li class="product ...">
  // We'll use a broad regex to find all product links + titles + prices
  const productBlockRe = /<li[^>]+class="[^"]*product[^"]*"[^>]*>([\s\S]*?)<\/li>/gi;
  let blockMatch;

  while ((blockMatch = productBlockRe.exec(html)) !== null) {
    const block = blockMatch[1];

    // Extract product page URL and slug
    const linkMatch = block.match(/href="(https?:\/\/[^"]+\/product\/([^/"]+)\/?)"[^>]*>/);
    if (!linkMatch) continue;
    const sourceUrl = linkMatch[1];
    const slug = 'iiph-' + linkMatch[2].replace(/\/$/, '').toLowerCase();

    // Title
    const titleMatch = block.match(/<h2[^>]*class="[^"]*product[^"]*title[^"]*"[^>]*>[\s\S]*?<a[^>]*>([^<]+)<\/a>/i)
      || block.match(/<a[^>]+class="[^"]*woocommerce-LoopProduct-link[^"]*"[^>]*>[\s\S]*?<h2[^>]*>([^<]+)<\/h2>/i)
      || block.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
    const rawTitle = titleMatch ? stripHtml(titleMatch[1]) : null;
    if (!rawTitle || rawTitle.length < 3) continue;
    const title = rawTitle.trim();

    // Image — find largest available src
    const imgMatch = block.match(/<img[^>]+src="([^"]+)"[^>]*>/i);
    const image = imgMatch ? cleanImageUrl(imgMatch[1]) : null;

    // Price — look for PKR / sale price inside <ins> or regular price
    let price = null;
    const salePriceMatch = block.match(/<ins[^>]*>[\s\S]*?<bdi>[\s\S]*?(\d[\d,]+)<\/bdi>[\s\S]*?<\/ins>/i);
    if (salePriceMatch) {
      price = parseInt(salePriceMatch[1].replace(/,/g, ''), 10);
    } else {
      const regPriceMatch = block.match(/<bdi>[\s\S]*?(\d[\d,]+)<\/bdi>/i);
      if (regPriceMatch) price = parseInt(regPriceMatch[1].replace(/,/g, ''), 10);
    }

    // Stock status
    const inStock = !block.includes('out-of-stock') && !block.includes('Out of stock');

    products.push({ slug, title, price, image, inStock, sourceUrl });
  }

  return products;
}

async function scrapeIiph() {
  log('INFO', '═══════════════════════════════════════════════════');
  log('INFO', 'SOURCE 3: IIPH Pakistan (zamzampublishers.com.pk)');
  log('INFO', '═══════════════════════════════════════════════════');

  const BASE = 'https://zamzampublishers.com.pk/product-category/imported-books/iiph/';
  const allRaw = [];

  for (let page = 1; page <= 20; page++) {
    const url = page === 1 ? BASE : `${BASE}page/${page}/`;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' }
      });
      if (res.status === 404) { log('INFO', `  IIPH: page ${page} → 404, done`); break; }
      if (!res.ok) { log('WARN', `  IIPH: page ${page} → HTTP ${res.status}`); break; }
      const html = await res.text();
      const products = parseIiphHtml(html);
      if (products.length === 0) { log('INFO', `  IIPH: page ${page} → no products, done`); break; }
      allRaw.push(...products);
      log('INFO', `  IIPH page ${page}: +${products.length} (total: ${allRaw.length})`);
      await sleep(700);
    } catch (e) {
      log('WARN', `  IIPH page ${page} error: ${e.message}`);
      break;
    }
  }

  // Also try the IIPH-specific URL pattern (full catalogue)
  const IIPH_CATALOG_URL = 'https://zamzampublishers.com.pk/product-category/iiph/';
  for (let page = 1; page <= 20; page++) {
    const url = page === 1 ? IIPH_CATALOG_URL : `${IIPH_CATALOG_URL}page/${page}/`;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BabulFatah-Bot/3.0)' }
      });
      if (res.status === 404) break;
      if (!res.ok) break;
      const html = await res.text();
      const products = parseIiphHtml(html);
      if (products.length === 0) break;
      // Add only if slug not already seen
      const existingSlugs = new Set(allRaw.map(p => p.slug));
      const newOnes = products.filter(p => !existingSlugs.has(p.slug));
      allRaw.push(...newOnes);
      log('INFO', `  IIPH catalog page ${page}: +${newOnes.length} new (total: ${allRaw.length})`);
      await sleep(700);
    } catch (e) {
      break;
    }
  }

  log('SUCCESS', `IIPH raw: ${allRaw.length} products scraped`);

  // Normalize to our catalog format
  const catalog = allRaw.map(p => ({
    source: 'zamzampublishers.com.pk (IIPH)',
    title: p.title,
    slug: p.slug,
    description: `${p.title} — an authentic IIPH (International Islamic Publishing House) publication, available at Bab-ul-Fatah.`,
    price: p.price || 0,
    stock: p.inStock ? 10 : 0,
    language: detectLanguage(p.title),
    sku: generateSku('IPH', p.title),
    categoryBreadcrumbs: ['Books', 'IIPH'],
    authorName: null,
    images: p.image ? [p.image] : [],
    sourceUrl: p.sourceUrl,
    extractedAt: new Date().toISOString(),
  }));

  const outPath = path.join(DOWNLOAD_DIR, 'scraped-iiph.json');
  fs.writeFileSync(outPath, JSON.stringify({ total: catalog.length, products: catalog }, null, 2));
  log('SUCCESS', `IIPH: ${catalog.length} products → ${outPath}`);
  return catalog;
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════════════════

async function main() {
  const start = Date.now();
  console.log('\n' + '═'.repeat(70));
  console.log('  Bab-ul-Fatah — Master Scraper v3.0');
  console.log('  Sources: Darussalam.pk | Goodword Books | IIPH Pakistan');
  console.log('═'.repeat(70) + '\n');

  if (!fs.existsSync(DOWNLOAD_DIR)) fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });

  // Determine which sources to run (can pass args: --darussalam, --goodword, --iiph, or nothing = all)
  const args = process.argv.slice(2);
  const runAll = args.length === 0;
  const runDarussalam = runAll || args.includes('--darussalam');
  const runGoodword = runAll || args.includes('--goodword');
  const runIiph = runAll || args.includes('--iiph');

  const results = {};

  if (runDarussalam) results.darussalam = await scrapeDarussalam();
  if (runGoodword) results.goodword = await scrapeGoodword();
  if (runIiph) results.iiph = await scrapeIiph();

  // Write combined summary
  const allProducts = Object.values(results).flat();
  const summaryPath = path.join(DOWNLOAD_DIR, 'scrape-summary.json');
  fs.writeFileSync(summaryPath, JSON.stringify({
    generatedAt: new Date().toISOString(),
    totalSeconds: ((Date.now() - start) / 1000).toFixed(1),
    counts: {
      darussalam: results.darussalam?.length ?? 'skipped',
      goodword: results.goodword?.length ?? 'skipped',
      iiph: results.iiph?.length ?? 'skipped',
      total: allProducts.length,
    }
  }, null, 2));

  console.log('\n' + '═'.repeat(70));
  console.log('  SCRAPE COMPLETE');
  console.log('═'.repeat(70));
  if (results.darussalam) console.log(`  Darussalam   : ${results.darussalam.length} products`);
  if (results.goodword) console.log(`  Goodword     : ${results.goodword.length} products`);
  if (results.iiph) console.log(`  IIPH         : ${results.iiph.length} products`);
  console.log(`  Total        : ${allProducts.length} products`);
  console.log(`  Time         : ${((Date.now() - start) / 1000).toFixed(1)}s`);
  console.log(`  Output dir   : ${DOWNLOAD_DIR}`);
  console.log('═'.repeat(70) + '\n');
}

main().catch(e => { log('ERROR', e.message); console.error(e); process.exit(1); });
