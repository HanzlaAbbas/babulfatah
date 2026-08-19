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

interface HomeBestsellersProps {
  products: Product[];
}

// ─── Single product card (compact, mobile-optimised) ─────────────────────────
function BestsellerCard({ product }: { product: Product }) {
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
      className="group flex flex-col bg-white rounded-2xl overflow-hidden border border-border/40 hover:border-golden/30 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 active:scale-[0.98]"
    >
      {/* Image */}
      <div className="relative aspect-[3/4] bg-surface overflow-hidden">
        <Image
          src={image}
          alt={product.title}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {/* Stock badge */}
        {!inStock && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
            <span className="text-xs font-bold text-muted-foreground bg-white px-3 py-1 rounded-full border">Sold Out</span>
          </div>
        )}
        {/* Language tag */}
        <div className="absolute top-2 left-2">
          <span className="text-[9px] font-bold bg-brand text-white px-2 py-0.5 rounded-full uppercase tracking-wide">
            {product.language}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-3 flex flex-col flex-1">
        <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1 font-medium">
          {product.category.name}
        </p>
        <h3 className="text-xs sm:text-sm font-semibold text-brand-dark leading-snug line-clamp-2 flex-1 mb-2 group-hover:text-brand transition-colors">
          {product.title}
        </h3>
        {product.author && (
          <p className="text-[10px] text-muted-foreground line-clamp-1 mb-2">{product.author.name}</p>
        )}

        {/* Price + Cart */}
        <div className="flex items-center justify-between mt-auto">
          <span className="text-sm font-bold text-brand-dark">
            Rs. {product.price.toLocaleString('en-PK')}
          </span>

          <button
            onClick={handleAdd}
            disabled={!inStock || adding || added}
            aria-label="Add to cart"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 border ${
              added
                ? 'bg-emerald-500 border-emerald-500 text-white'
                : adding
                ? 'bg-surface border-border text-muted-foreground'
                : inStock
                ? 'bg-white border-border text-brand hover:bg-brand hover:text-white hover:border-brand'
                : 'opacity-40 cursor-not-allowed bg-white border-border/50 text-muted-foreground'
            }`}
          >
            {added ? (
              <Check className="w-3.5 h-3.5" />
            ) : adding ? (
              <div className="w-3 h-3 border-2 border-muted-foreground border-t-transparent rounded-full animate-spin" />
            ) : (
              <ShoppingCart className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>
    </Link>
  );
}

// ─── Main section ─────────────────────────────────────────────────────────────
export function HomeBestsellers({ products }: HomeBestsellersProps) {
  if (!products.length) return null;
  const display = products.slice(0, 8);

  return (
    <section className="bg-white py-10 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 lg:mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-5 h-0.5 bg-golden" />
              <span className="text-xs font-bold text-golden-dark uppercase tracking-widest">Bestsellers</span>
            </div>
            <h2 className="font-serif text-2xl lg:text-3xl font-bold text-brand-dark">
              Most Popular Books
            </h2>
          </div>
          <Link
            href="/shop"
            className="flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-golden transition-colors group"
          >
            <span className="hidden sm:inline">View All</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Grid: 2 cols mobile, 3 tablet, 4 desktop */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 lg:gap-4">
          {display.map((p) => (
            <BestsellerCard key={p.id} product={p} />
          ))}
        </div>

        {/* View more */}
        <div className="flex justify-center mt-8">
          <Link
            href="/shop"
            className="inline-flex items-center justify-center gap-2 bg-brand text-white py-3 px-8 rounded-xl text-sm font-bold tracking-wide transition-all duration-200 hover:bg-brand-dark active:scale-[0.98] shadow-md shadow-brand/20 hover:shadow-lg hover:-translate-y-0.5"
          >
            View All Bestsellers
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
