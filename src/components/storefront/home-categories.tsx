'use client';

import Link from 'next/link';
import { ArrowRight, BookOpen, Sparkles, Star, Heart, Award, GraduationCap, Moon, Library, Plane, Landmark, Globe } from 'lucide-react';

// ─── Category data ────────────────────────────────────────────────────────────
const CATEGORIES = [
  { name: 'Quran & Tafseer', slug: 'quran', icon: BookOpen, color: '#1D333B', bg: '#1D333B10', count: '180+' },
  { name: "Children's Books", slug: 'childrens-collection', icon: Sparkles, color: '#C9A84C', bg: '#C9A84C10', count: '95+' },
  { name: 'Hadith', slug: 'hadith', icon: Star, color: '#2563EB', bg: '#2563EB10', count: '120+' },
  { name: 'Seerah & Biography', slug: 'seerah', icon: Heart, color: '#DC2626', bg: '#DC262610', count: '75+' },
  { name: 'Fiqh & Aqeedah', slug: 'fiqh', icon: Award, color: '#059669', bg: '#05966910', count: '90+' },
  { name: 'Islamic Education', slug: 'islamic-education', icon: GraduationCap, color: '#7C3AED', bg: '#7C3AED10', count: '60+' },
  { name: 'Ramadan & Dua', slug: 'dua', icon: Moon, color: '#DB2777', bg: '#DB277710', count: '45+' },
  { name: 'Library Series', slug: 'library', icon: Library, color: '#0891B2', bg: '#0891B210', count: '55+' },
  { name: 'Hajj & Umrah', slug: 'hajj', icon: Plane, color: '#D97706', bg: '#D9770610', count: '30+' },
  { name: 'Islamic History', slug: 'history', icon: Landmark, color: '#65A30D', bg: '#65A30D10', count: '85+' },
  { name: 'Women in Islam', slug: 'women', icon: Globe, color: '#9D174D', bg: '#9D174D10', count: '40+' },
  { name: 'Arabic Language', slug: 'arabic', icon: BookOpen, color: '#1D333B', bg: '#1D333B08', count: '35+' },
];

export function HomeCategories() {
  return (
    <section className="bg-[#FAFAF8] py-10 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 lg:mb-8">
          <div>
            <h2 className="font-serif text-2xl lg:text-3xl font-bold text-[#1A1A2E]">
              Shop by Category
            </h2>
            <p className="text-sm text-neutral-500 mt-1">Explore our curated Islamic library</p>
          </div>
          <Link
            href="/shop"
            className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-[#1D333B] hover:text-[#C9A84C] transition-colors group"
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
              className="flex-shrink-0 flex items-center gap-2 bg-white border border-neutral-200 rounded-full px-4 py-2 text-xs font-semibold text-[#1A1A2E] hover:border-[#C9A84C] hover:text-[#C9A84C] transition-all active:scale-95"
            >
              <cat.icon className="w-3.5 h-3.5" style={{ color: cat.color }} />
              {cat.name}
            </Link>
          ))}
        </div>

        {/* All screens: category cards grid */}
        {/* Mobile: 3 col | Tablet: 4 col | Desktop: 6 col */}
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/shop?category=${cat.slug}`}
              className="group flex flex-col items-center text-center p-3 lg:p-4 bg-white rounded-2xl border border-neutral-100 hover:border-[#C9A84C]/40 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 active:scale-[0.97]"
            >
              {/* Icon circle */}
              <div
                className="w-12 h-12 lg:w-14 lg:h-14 rounded-full flex items-center justify-center mb-2.5 lg:mb-3 transition-transform duration-200 group-hover:scale-110"
                style={{ backgroundColor: cat.bg }}
              >
                <cat.icon className="w-5 h-5 lg:w-6 lg:h-6" style={{ color: cat.color }} />
              </div>

              {/* Name */}
              <p className="text-[10px] lg:text-xs font-semibold text-[#1A1A2E] leading-tight line-clamp-2 group-hover:text-[#1D333B]">
                {cat.name}
              </p>

              {/* Count */}
              <span className="text-[9px] lg:text-[10px] text-neutral-400 mt-1">{cat.count} books</span>
            </Link>
          ))}
        </div>

        {/* Mobile view all */}
        <div className="flex justify-center mt-5 sm:hidden">
          <Link
            href="/shop"
            className="flex items-center gap-1.5 text-sm font-semibold text-[#1D333B] border border-[#1D333B]/20 rounded-full px-6 py-2.5 hover:bg-[#1D333B] hover:text-white transition-all"
          >
            View All Categories
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
