'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import useEmblaCarousel from 'embla-carousel-react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { ProductCard } from '@/components/storefront/product-card';

// ─── Types ────────────────────────────────────────────────────────────────────

interface CategoryProductRowProps {
  title: string;
  subtitle?: string;
  categorySlug: string;
  products: {
    id: string;
    title: string;
    slug: string;
    price: number;
    stock: number;
    language?: string;
    images?: { id: string; url: string; altText?: string | null }[];
    category: { id: string; name: string };
    author?: { id: string; name: string } | null;
  }[];
}

// ─── Category Product Row ────────────────────────────────────────────────────

export function CategoryProductRow({
  title,
  subtitle,
  categorySlug,
  products,
}: CategoryProductRowProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    dragFree: true,
  });

  const [prevBtnEnabled, setPrevBtnEnabled] = useState(false);
  const [nextBtnEnabled, setNextBtnEnabled] = useState(true);

  const scrollPrev = useCallback(() => emblaApi && emblaApi.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi && emblaApi.scrollNext(), [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setPrevBtnEnabled(emblaApi.canScrollPrev());
    setNextBtnEnabled(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
  }, [emblaApi, onSelect]);

  if (products.length === 0) return null;

  return (
    <section className="relative py-10 lg:py-16 overflow-hidden bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* ── Section Header ── */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-end justify-between gap-6 mb-8"
        >
          <div>
            <h2 className="font-serif text-2xl lg:text-3xl font-bold text-brand-dark">
              {title}
            </h2>
            {subtitle && (
              <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
            )}
          </div>

          <div className="hidden md:flex items-center gap-4">
            <Link
              href={`/shop?category=${categorySlug}`}
              className="flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-golden transition-colors group"
            >
              View Category
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            
            {/* Carousel Navigation */}
            <div className="flex gap-1.5">
              <button
                onClick={scrollPrev}
                disabled={!prevBtnEnabled}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 border ${
                  prevBtnEnabled 
                    ? 'border-border bg-white text-brand hover:bg-brand hover:text-white hover:border-brand' 
                    : 'border-border/50 text-muted-foreground/50 cursor-not-allowed'
                }`}
                aria-label="Previous items"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={scrollNext}
                disabled={!nextBtnEnabled}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 border ${
                  nextBtnEnabled 
                    ? 'border-border bg-white text-brand hover:bg-brand hover:text-white hover:border-brand' 
                    : 'border-border/50 text-muted-foreground/50 cursor-not-allowed'
                }`}
                aria-label="Next items"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* ── Embla Carousel Container ── */}
        <motion.div 
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden" 
          ref={emblaRef}
        >
          <div className="flex gap-4 py-2">
            {products.map((product) => (
              <div
                key={product.id}
                className="flex-[0_0_85%] sm:flex-[0_0_45%] lg:flex-[0_0_30%] xl:flex-[0_0_25%] min-w-0"
              >
                <ProductCard
                  product={{
                    ...product,
                    language: product.language ?? '',
                  }}
                />
              </div>
            ))}
          </div>
        </motion.div>

        {/* Mobile: View All */}
        <div className="mt-6 text-center md:hidden">
          <Link
            href={`/shop?category=${categorySlug}`}
            className="inline-flex items-center justify-center gap-2 bg-brand text-white py-3 px-6 rounded-xl text-sm font-bold tracking-wide transition-all duration-200 hover:bg-brand-dark active:scale-[0.98] shadow-md shadow-brand/20"
          >
            View Category
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
