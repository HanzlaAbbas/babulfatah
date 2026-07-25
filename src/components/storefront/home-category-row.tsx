'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingCart, Check, ArrowRight } from 'lucide-react';
import { useCart } from '@/store/use-cart';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Product {
  id: string;
  title: string;
  slug: string;
  price: number;
  stock: number;
  language: string;
  images: { id: string; url: string; altText?: string | null }[];
  category: { id: string; name: string };
  author: { id: string; name: string } | null;
}

interface HomeCategoryRowProps {
  title: string;
  subtitle: string;
  categorySlug: string;
  products: Product[];
  accent?: string; // optional color
}

// ─── Slim swipeable card ──────────────────────────────────────────────────────
function RowCard({ product }: { product: Product }) {
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const addItem = useCart((s) => s.addItem);
  const image = product.images[0]?.url || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?q=80&w=400';
  const inStock = product.stock > 0;

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!inStock || adding || added) return;
    setAdding(true);
    await new Promise((r) => setTimeout(r, 350));
    addItem({ productId: product.id, title: product.title, price: product.price, image });
    setAdding(false);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <Link
      href={`/shop/${product.slug}`}
      className="group flex-shrink-0 w-[140px] sm:w-[160px] lg:w-auto flex flex-col bg-white rounded-xl overflow-hidden border border-neutral-100 hover:border-[#C9A84C]/40 hover:shadow-md transition-all duration-200 active:scale-[0.97]"
    >
      <div className="relative aspect-[3/4] bg-neutral-50">
        <Image
          src={image}
          alt={product.title}
          fill
          sizes="160px"
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {!inStock && (
          <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
            <span className="text-[9px] font-bold text-neutral-400 bg-white px-2 py-0.5 rounded-full border">Out of Stock</span>
          </div>
        )}
      </div>
      <div className="p-2.5 flex flex-col flex-1">
        <h3 className="text-[11px] font-semibold text-[#1A1A2E] line-clamp-2 leading-snug flex-1 mb-2">
          {product.title}
        </h3>
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#1D333B]">
            Rs. {product.price.toLocaleString('en-PK')}
          </span>
          <button
            onClick={handleAdd}
            disabled={!inStock || adding || added}
            aria-label="Add to cart"
            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs border transition-all ${
              added
                ? 'bg-emerald-500 border-emerald-500 text-white'
                : adding
                ? 'bg-neutral-100 border-neutral-200 text-neutral-300'
                : inStock
                ? 'bg-white border-neutral-200 text-[#1D333B] hover:bg-[#1D333B] hover:text-white hover:border-[#1D333B]'
                : 'opacity-40 cursor-not-allowed bg-white border-neutral-100 text-neutral-300'
            }`}
          >
            {added ? <Check className="w-3 h-3" /> : adding ? (
              <div className="w-3 h-3 border-2 border-neutral-300 border-t-transparent rounded-full animate-spin" />
            ) : <ShoppingCart className="w-3 h-3" />}
          </button>
        </div>
      </div>
    </Link>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export function HomeCategoryRow({ title, subtitle, categorySlug, products }: HomeCategoryRowProps) {
  if (!products.length) return null;

  return (
    <section className="bg-[#FAFAF8] py-8 lg:py-12 border-t border-neutral-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <div className="w-4 h-0.5 bg-[#C9A84C]" />
              <span className="text-[10px] font-bold text-[#C9A84C] uppercase tracking-widest">{subtitle}</span>
            </div>
            <h2 className="font-serif text-xl lg:text-2xl font-bold text-[#1A1A2E]">{title}</h2>
          </div>
          <Link
            href={`/shop?category=${categorySlug}`}
            className="flex items-center gap-1 text-xs font-semibold text-[#1D333B] hover:text-[#C9A84C] transition-colors group border border-[#1D333B]/20 rounded-full px-3 py-1.5 hover:border-[#C9A84C]/40"
          >
            View All
            <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Mobile: horizontal scroll | Desktop: grid */}
        {/* Mobile */}
        <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-hide lg:hidden">
          {products.map((p) => (
            <RowCard key={p.id} product={p} />
          ))}
        </div>

        {/* Desktop: 5-col grid */}
        <div className="hidden lg:grid grid-cols-5 gap-4">
          {products.slice(0, 5).map((p) => (
            <RowCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
