import React from 'react';
import { db } from '@/lib/db';

// ─── New world-class homepage components ──────────────────────────────────────
import { AnnouncementBar } from '@/components/storefront/announcement-bar';
import { HomeHero } from '@/components/storefront/home-hero';
import { HomeBenefits } from '@/components/storefront/home-benefits';
import { HomeCategories } from '@/components/storefront/home-categories';
import { HomeBestsellers } from '@/components/storefront/home-bestsellers';
import { HomeCategoryRow } from '@/components/storefront/home-category-row';
import { HomeTrust } from '@/components/storefront/home-trust';
import { HomeWhatsappCta } from '@/components/storefront/home-whatsapp-cta';
import { HomeTestimonials } from '@/components/storefront/home-testimonials';

// Force dynamic rendering — always fetch fresh data from DB
export const dynamic = 'force-dynamic';

// ─── Types ────────────────────────────────────────────────────────────────────

interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  children: CategoryNode[];
}

interface HomepageCategory {
  title: string;
  subtitle: string;
  categorySlug: string;
  products: {
    id: string;
    title: string;
    slug: string;
    price: number;
    stock: number;
    language: string;
    images: { id: string; url: string; altText?: string | null }[];
    category: { id: string; name: string };
    author: { id: string; name: string } | null;
  }[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function collectAllIds(node: CategoryNode): string[] {
  const ids = [node.id];
  for (const child of node.children) {
    ids.push(...collectAllIds(child));
  }
  return ids;
}

function countSubtreeProducts(node: CategoryNode, productCountMap: Map<string, number>): number {
  let count = productCountMap.get(node.id) || 0;
  for (const child of node.children) {
    count += countSubtreeProducts(child, productCountMap);
  }
  return count;
}

function buildTree(categories: { id: string; name: string; slug: string; parentId: string | null }[]): CategoryNode[] {
  const nodeMap = new Map<string, CategoryNode>();
  const roots: CategoryNode[] = [];

  for (const cat of categories) {
    nodeMap.set(cat.id, { id: cat.id, name: cat.name, slug: cat.slug, parentId: cat.parentId, children: [] });
  }

  for (const node of nodeMap.values()) {
    if (node.parentId && nodeMap.has(node.parentId)) {
      nodeMap.get(node.parentId)!.children.push(node);
    } else if (!node.parentId) {
      roots.push(node);
    }
  }

  return roots;
}

// ─── Homepage Server Component ────────────────────────────────────────────────

export default async function HomePage() {
  let categories: HomepageCategory[] = [];
  let bestsellers: HomepageCategory['products'] = [];
  let fetchError = false;

  try {
    const allCategories = await db.category
      .findMany({ select: { id: true, name: true, slug: true, parentId: true }, orderBy: { name: 'asc' } })
      .catch(() => [] as { id: string; name: string; slug: string; parentId: string | null }[]);

    const productCountByCategory = await db.product
      .groupBy({ by: ['categoryId'], _count: { id: true } })
      .catch(() => [] as { categoryId: string; _count: { id: number } }[]);

    const productCountMap = new Map<string, number>();
    for (const row of productCountByCategory) {
      productCountMap.set(row.categoryId, row._count.id);
    }

    const rootCategories = buildTree(allCategories);

    const rootWithCounts = rootCategories
      .map((root) => ({ root, totalProducts: countSubtreeProducts(root, productCountMap) }))
      .filter((r) => r.totalProducts > 0)
      .sort((a, b) => b.totalProducts - a.totalProducts);

    const bestsellerPromise = db.product.findMany({
      where: { stock: { gt: 0 } },
      take: 8,
      orderBy: [{ stock: 'desc' }, { createdAt: 'desc' }],
      include: { images: { take: 1, orderBy: { order: 'asc' } }, author: true, category: true },
    }).catch(() => []);

    const topCategories = rootWithCounts.slice(0, 5);

    if (topCategories.length > 0) {
      const categoryProducts = await Promise.all(
        topCategories.map(async ({ root, totalProducts: count }) => {
          try {
            const allIds = collectAllIds(root);
            const products = await db.product.findMany({
              where: { categoryId: { in: allIds } },
              take: 8,
              orderBy: [{ stock: 'desc' }, { createdAt: 'desc' }],
              include: { images: { take: 1, orderBy: { order: 'asc' } }, author: true, category: true },
            });
            return {
              title: root.name,
              subtitle: `${count} books available`,
              categorySlug: root.slug,
              products: products.map((p) => ({
                id: p.id,
                title: p.title,
                slug: p.slug,
                price: p.price,
                stock: p.stock,
                language: p.language as string,
                images: p.images.map((img) => ({ id: img.id, url: img.url, altText: img.altText })),
                category: { id: p.category.id, name: p.category.name },
                author: p.author ? { id: p.author.id, name: p.author.name } : null,
              })),
            } satisfies HomepageCategory;
          } catch {
            return { title: root.name, subtitle: '', categorySlug: root.slug, products: [] } satisfies HomepageCategory;
          }
        })
      );
      categories = categoryProducts;
    }

    const bestsellerData = await bestsellerPromise;
    bestsellers = bestsellerData.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      price: p.price,
      stock: p.stock,
      language: p.language as string,
      images: p.images.map((img) => ({ id: img.id, url: img.url, altText: img.altText })),
      category: { id: p.category.id, name: p.category.name },
      author: p.author ? { id: p.author.id, name: p.author.name } : null,
    }));
  } catch (error) {
    console.error('[Homepage] Unexpected error:', error instanceof Error ? error.message : error);
    fetchError = true;
  }

  // ── JSON-LD Structured Data ──
  const localBusinessJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: 'Bab-ul-Fatah',
    description: "Pakistan's Largest Online Islamic Store — Authentic Islamic books, literature, and resources.",
    url: 'https://www.babulfatah.com',
    telephone: '+923265903300',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Nokhar',
      addressRegion: 'Punjab',
      addressCountry: 'PK',
    },
    priceRange: 'Rs.',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
      />

      {/* ── 1. ANNOUNCEMENT BAR ── */}
      <AnnouncementBar />

      {/* ── 2. HERO ── */}
      <HomeHero />

      {/* ── 3. BENEFITS STRIP ── */}
      <HomeBenefits />

      {/* ── 4. CATEGORY GRID ── */}
      <HomeCategories />

      {/* ── 5. BESTSELLERS (2-col mobile grid) ── */}
      {bestsellers.length > 0 && <HomeBestsellers products={bestsellers} />}

      {/* ── 6. TRUST SECTION ── */}
      <HomeTrust />

      {/* ── 7. CATEGORY PRODUCT ROWS ── */}
      {categories
        .filter((cat) => cat.products.length > 0)
        .map((cat) => (
          <HomeCategoryRow
            key={cat.categorySlug}
            title={cat.title}
            subtitle={cat.subtitle}
            categorySlug={cat.categorySlug}
            products={cat.products}
          />
        ))}

      {/* ── 8. WHATSAPP CTA ── */}
      <HomeWhatsappCta />

      {/* ── 9. TESTIMONIALS ── */}
      <HomeTestimonials />

      {/* ── Empty state ── */}
      {fetchError && categories.length === 0 && (
        <section className="py-20 text-center bg-white">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-serif font-bold text-neutral-900 mb-4">Welcome to BabulFatah</h2>
            <p className="text-neutral-500 max-w-md mx-auto">
              Unable to connect to the store database. Please try again in a moment.
            </p>
          </div>
        </section>
      )}
    </>
  );
}