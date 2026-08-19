'use client';

import Link from 'next/link';
import { ArrowRight, BookOpen, Sparkles, Star, Heart, Award, GraduationCap, Moon, Library, Plane, Landmark, Globe } from 'lucide-react';

// ─── Category data ────────────────────────────────────────────────────────────
const CATEGORIES = [
  { name: 'Quran & Tafseer', slug: 'quran', icon: BookOpen, color: 'text-brand', bg: 'bg-brand/5', count: '180+' },
  { name: "Children's Books", slug: 'childrens-collection', icon: Sparkles, color: 'text-golden', bg: 'bg-golden/10', count: '95+' },
  { name: 'Hadith', slug: 'hadith', icon: Star, color: 'text-blue-600', bg: 'bg-blue-50', count: '120+' },
  { name: 'Seerah & Biography', slug: 'seerah', icon: Heart, color: 'text-red-600', bg: 'bg-red-50', count: '75+' },
  { name: 'Fiqh & Aqeedah', slug: 'fiqh', icon: Award, color: 'text-emerald-600', bg: 'bg-emerald-50', count: '90+' },
  { name: 'Islamic Education', slug: 'islamic-education', icon: GraduationCap, color: 'text-purple-600', bg: 'bg-purple-50', count: '60+' },
  { name: 'Ramadan & Dua', slug: 'dua', icon: Moon, color: 'text-pink-600', bg: 'bg-pink-50', count: '45+' },
  { name: 'Library Series', slug: 'library', icon: Library, color: 'text-cyan-600', bg: 'bg-cyan-50', count: '55+' },
  { name: 'Hajj & Umrah', slug: 'hajj', icon: Plane, color: 'text-amber-600', bg: 'bg-amber-50', count: '30+' },
  { name: 'Islamic History', slug: 'history', icon: Landmark, color: 'text-lime-600', bg: 'bg-lime-50', count: '85+' },
  { name: 'Women in Islam', slug: 'women', icon: Globe, color: 'text-rose-700', bg: 'bg-rose-50', count: '40+' },
  { name: 'Arabic Language', slug: 'arabic', icon: BookOpen, color: 'text-brand', bg: 'bg-brand/5', count: '35+' },
];

export function HomeCategories() {
  return (
    <section className="bg-surface py-10 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 lg:mb-8">
          <div>
            <h2 className="font-serif text-2xl lg:text-3xl font-bold text-brand-dark">
              Shop by Category
            </h2>
            <p className="text-sm text-muted-foreground mt-1">Explore our curated Islamic library</p>
          </div>
          <Link
            href="/shop"
            className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-golden transition-colors group"
          >
            View All
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Mobile: Horizontal scroll pills */}
        <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide sm:hidden mb-4">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/shop?category=${cat.slug}`}
              className="flex-shrink-0 flex items-center gap-2 bg-white border border-border/60 rounded-full px-4 py-2 text-xs font-semibold text-brand-dark hover:border-golden/40 hover:text-golden-dark transition-all active:scale-95"
            >
              <cat.icon className={`w-3.5 h-3.5 ${cat.color}`} />
              {cat.name}
            </Link>
          ))}
        </div>

        {/* Category cards grid: Mobile 3 col, Tablet 4 col, Desktop 6 col */}
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/shop?category=${cat.slug}`}
              className="group flex flex-col items-center text-center p-3 lg:p-4 bg-white rounded-2xl border border-border/40 hover:border-golden/40 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 active:scale-[0.97]"
            >
              {/* Icon circle */}
              <div
                className={`w-12 h-12 lg:w-14 lg:h-14 rounded-full flex items-center justify-center mb-2.5 lg:mb-3 transition-transform duration-200 group-hover:scale-110 ${cat.bg}`}
              >
                <cat.icon className={`w-5 h-5 lg:w-6 lg:h-6 ${cat.color}`} />
              </div>

              {/* Name */}
              <p className="text-[10px] lg:text-xs font-semibold text-brand-dark leading-tight line-clamp-2 group-hover:text-brand transition-colors">
                {cat.name}
              </p>

              {/* Count */}
              <span className="text-[9px] lg:text-[10px] text-muted-foreground mt-1">{cat.count} books</span>
            </Link>
          ))}
        </div>

        {/* Mobile view all */}
        <div className="flex justify-center mt-5 sm:hidden">
          <Link
            href="/shop"
            className="inline-flex items-center justify-center gap-2 bg-brand text-white py-3 px-6 rounded-xl text-sm font-bold tracking-wide transition-all duration-200 hover:bg-brand-dark active:scale-[0.98] shadow-md shadow-brand/20"
          >
            View All Categories
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
