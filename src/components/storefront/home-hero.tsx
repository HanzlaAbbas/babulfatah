'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Star, Truck, ShieldCheck, MessageCircle, ChevronLeft, ChevronRight } from 'lucide-react';

// ─── Featured Books for Hero Showcase ─────────────────────────────────────────
const FEATURED_BOOKS = [
  {
    title: 'Sahih Al-Bukhari',
    subtitle: 'The Most Authentic Hadith Collection',
    image: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?q=80&w=600&auto=format&fit=crop',
    price: 'Rs. 2,500',
    badge: 'Bestseller',
  },
  {
    title: 'Noble Quran',
    subtitle: 'English Translation & Commentary',
    image: 'https://images.unsplash.com/photo-1585553616435-2dc0a54e271d?q=80&w=600&auto=format&fit=crop',
    price: 'Rs. 1,800',
    badge: 'Essential',
  },
  {
    title: 'Stories of the Prophets',
    subtitle: 'By Ibn Kathir',
    image: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?q=80&w=600&auto=format&fit=crop',
    price: 'Rs. 1,200',
    badge: 'Popular',
  },
];

// ─── Islamic Geometric Background Pattern ─────────────────────────────────────
function IslamicPattern() {
  return (
    <svg
      className="absolute inset-0 w-full h-full opacity-[0.06]"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id="hero-islamic" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
          <polygon points="20,2 24,14 37,14 27,22 31,34 20,27 9,34 13,22 3,14 16,14" fill="currentColor" />
          <polygon points="20,8 23,16 32,16 25,21 28,29 20,24 12,29 15,21 8,16 17,16" fill="none" stroke="#C9A84C" strokeWidth="0.5" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#hero-islamic)" />
    </svg>
  );
}

// ─── Floating Book Card ───────────────────────────────────────────────────────
function FloatingBookCard({ book, index }: { book: typeof FEATURED_BOOKS[0]; index: number }) {
  return (
    <div
      className="absolute transition-all duration-700 ease-out"
      style={{
        animation: `float ${3 + index * 0.5}s ease-in-out infinite`,
        animationDelay: `${index * 0.8}s`,
      }}
    >
      <div className="relative bg-white rounded-2xl shadow-2xl shadow-brand/10 border border-neutral-100 p-2 w-28 sm:w-32 md:w-36 lg:w-40">
        <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-neutral-50">
          <Image
            src={book.image}
            alt={book.title}
            fill
            sizes="(max-width: 768px) 128px, 160px"
            className="object-cover"
            priority={index === 0}
          />
          {/* Badge */}
          <div className="absolute top-2 left-2 bg-golden text-golden-foreground text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
            {book.badge}
          </div>
        </div>
        <div className="p-2.5 text-center">
          <p className="text-[10px] sm:text-xs font-bold text-brand leading-tight line-clamp-1">{book.title}</p>
          <p className="text-[9px] sm:text-[10px] text-muted-foreground mt-0.5">{book.price}</p>
        </div>
      </div>
    </div>
  );
}

// ─── Trust Stats Bar ──────────────────────────────────────────────────────────
const trustItems = [
  { icon: Truck, label: 'Free Delivery', sub: 'Orders above Rs. 5,000' },
  { icon: ShieldCheck, label: '100% Authentic', sub: 'Scholar-verified books' },
  { icon: Star, label: '50,000+ Happy Customers', sub: 'Since 2015' },
  { icon: MessageCircle, label: '24/7 WhatsApp Support', sub: '+92 326 5903300' },
];

// ─── WhatsApp SVG Icon ────────────────────────────────────────────────────────
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// HomeHero — World-Class Cinematic Hero
// ═══════════════════════════════════════════════════════════════════════════════
export function HomeHero() {
  const [currentBook, setCurrentBook] = useState(0);

  // Auto-rotate featured books
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentBook((prev) => (prev + 1) % FEATURED_BOOKS.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="relative w-full overflow-hidden bg-gradient-to-br from-surface via-white to-surface-alt">
      {/* Background Islamic Pattern */}
      <IslamicPattern />

      {/* Decorative gradient orbs */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-golden/5 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-brand/5 rounded-full blur-3xl" />

      {/* ═══════════════════════════════════════════════════════════════════════
          MOBILE LAYOUT
          ═══════════════════════════════════════════════════════════════════════ */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center pt-10 pb-8 lg:hidden">
          {/* Premium badge */}
          <div className="inline-flex items-center gap-2 bg-golden/10 border border-golden/30 rounded-full px-4 py-1.5 mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-golden animate-pulse" />
            <span className="text-[11px] font-semibold text-golden-dark uppercase tracking-widest">
              Pakistan&apos;s Premier Islamic Bookstore
            </span>
          </div>

          {/* Headline */}
          <h1 className="font-serif text-[2.2rem] sm:text-[2.6rem] leading-[1.12] font-bold text-brand-dark mb-3">
            Discover the
            <br />
            <span className="text-gradient-golden">Light of Knowledge</span>
          </h1>

          {/* Urdu tagline */}
          <p className="text-base font-medium text-brand/60 mb-2 font-serif" dir="rtl">
            علم کی روشنی، ایمان کی طاقت
          </p>

          {/* Subtext */}
          <p className="text-sm text-muted-foreground max-w-xs mb-8 leading-relaxed">
            Authentic Islamic books in Urdu, Arabic &amp; English. Free delivery across Pakistan.
          </p>

          {/* Book Showcase — Mobile */}
          <div className="relative w-full h-48 mb-8">
            {FEATURED_BOOKS.map((book, i) => (
              <div
                key={book.title}
                className={`absolute inset-0 flex justify-center transition-all duration-700 ${
                  i === currentBook ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
                }`}
              >
                <div className="relative bg-white rounded-2xl shadow-2xl shadow-brand/10 border border-neutral-100 p-2 w-36">
                  <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-neutral-50">
                    <Image
                      src={book.image}
                      alt={book.title}
                      fill
                      sizes="144px"
                      className="object-cover"
                      priority={i === 0}
                    />
                    <div className="absolute top-2 left-2 bg-golden text-golden-foreground text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                      {book.badge}
                    </div>
                  </div>
                  <div className="p-2.5 text-center">
                    <p className="text-xs font-bold text-brand leading-tight line-clamp-1">{book.title}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{book.price}</p>
                  </div>
                </div>
              </div>
            ))}
            {/* Dots */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex gap-1.5">
              {FEATURED_BOOKS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentBook(i)}
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                    i === currentBook ? 'bg-golden w-4' : 'bg-brand/20'
                  }`}
                  aria-label={`Show book ${i + 1}`}
                />
              ))}
            </div>
          </div>

          {/* CTAs */}
          <div className="flex flex-col gap-3 w-full max-w-xs">
            <Link
              href="/shop"
              className="w-full flex items-center justify-center gap-2 bg-brand text-white py-4 px-6 rounded-xl text-sm font-bold tracking-wide transition-all duration-200 hover:bg-brand-dark active:scale-[0.98] shadow-lg shadow-brand/20"
            >
              Browse All Books
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="https://wa.me/+923265903300"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 bg-[#25D366] text-white py-4 px-6 rounded-xl text-sm font-bold tracking-wide transition-all duration-200 hover:bg-[#20BD5A] active:scale-[0.98] shadow-lg shadow-[#25D366]/20"
            >
              <WhatsAppIcon className="w-4 h-4" />
              Order on WhatsApp
            </a>
          </div>

          {/* Trust row */}
          <div className="flex items-center justify-center gap-4 mt-8 flex-wrap">
            {[
              { emoji: '🚚', text: 'Free Delivery' },
              { emoji: '💰', text: 'Cash on Delivery' },
              { emoji: '📦', text: '100% Authentic' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span>{item.emoji}</span>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════════
            DESKTOP LAYOUT
            ═══════════════════════════════════════════════════════════════════════ */}
        <div className="hidden lg:grid grid-cols-2 items-center gap-16 min-h-[560px] py-16">
          {/* Left: Text Content */}
          <div className="flex flex-col items-start">
            {/* Premium badge */}
            <div className="inline-flex items-center gap-2 bg-golden/10 border border-golden/30 rounded-full px-4 py-1.5 mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-golden animate-pulse" />
              <span className="text-[11px] font-semibold text-golden-dark uppercase tracking-widest">
                Pakistan&apos;s Premier Islamic Bookstore
              </span>
            </div>

            {/* Headline */}
            <h1 className="font-serif text-5xl xl:text-6xl font-bold text-brand-dark leading-[1.12] mb-4">
              Discover the
              <br />
              <span className="text-gradient-golden">Light of Knowledge</span>
            </h1>

            {/* Urdu tagline */}
            <p className="text-xl font-medium text-brand/50 mb-3 font-serif" dir="rtl">
              علم کی روشنی، ایمان کی طاقت
            </p>

            {/* Description */}
            <p className="text-base text-muted-foreground max-w-md mb-10 leading-relaxed">
              Authentic Islamic books in Urdu, Arabic &amp; English — Quran, Hadith, Tafseer, Seerah &amp; more. 
              Trusted by 50,000+ customers across Pakistan.
            </p>

            {/* CTA Buttons */}
            <div className="flex items-center gap-4">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 bg-brand text-white py-4 px-8 rounded-xl text-sm font-bold tracking-wide transition-all duration-200 hover:bg-brand-dark shadow-lg shadow-brand/20 hover:shadow-xl hover:-translate-y-0.5"
              >
                Browse All Books
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="https://wa.me/+923265903300"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border-2 border-brand text-brand py-4 px-8 rounded-xl text-sm font-bold tracking-wide transition-all duration-200 hover:bg-brand hover:text-white"
              >
                Order on WhatsApp
              </a>
            </div>

            {/* Quick stats */}
            <div className="flex items-center gap-6 mt-10 pt-8 border-t border-neutral-100">
              <div>
                <p className="text-2xl font-bold text-brand-dark font-serif">5,000+</p>
                <p className="text-xs text-muted-foreground">Verified Books</p>
              </div>
              <div className="w-px h-10 bg-neutral-100" />
              <div>
                <p className="text-2xl font-bold text-brand-dark font-serif">50+</p>
                <p className="text-xs text-muted-foreground">Trusted Publishers</p>
              </div>
              <div className="w-px h-10 bg-neutral-100" />
              <div>
                <p className="text-2xl font-bold text-brand-dark font-serif">4.9</p>
                <p className="text-xs text-muted-foreground">★ Rating</p>
              </div>
            </div>
          </div>

          {/* Right: Featured Book Showcase */}
          <div className="flex items-center justify-center">
            <div className="relative w-full max-w-md">
              {/* Background decorative rings */}
              <div className="absolute inset-[-30px] rounded-3xl border-2 border-golden/10" />
              <div className="absolute inset-[-60px] rounded-3xl border border-golden/5" />

              {/* Main book display */}
              <div className="relative">
                {/* Rotating featured books */}
                {FEATURED_BOOKS.map((book, i) => (
                  <div
                    key={book.title}
                    className={`transition-all duration-700 ease-out ${
                      i === currentBook
                        ? 'opacity-100 scale-100 translate-y-0'
                        : 'opacity-0 scale-95 translate-y-4 absolute inset-0'
                    }`}
                  >
                    <div className="bg-white rounded-3xl shadow-2xl shadow-brand/10 border border-neutral-100 p-4">
                      <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-neutral-50 mb-4">
                        <Image
                          src={book.image}
                          alt={book.title}
                          fill
                          sizes="400px"
                          className="object-cover"
                          priority={i === 0}
                        />
                        {/* Book badge */}
                        <div className="absolute top-4 left-4 bg-golden text-golden-foreground text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-sm">
                          {book.badge}
                        </div>
                      </div>
                      <div className="text-center px-2">
                        <h3 className="font-serif text-lg font-bold text-brand-dark">{book.title}</h3>
                        <p className="text-sm text-muted-foreground mt-0.5">{book.subtitle}</p>
                        <div className="flex items-center justify-center gap-2 mt-3">
                          <span className="text-xl font-bold text-brand-dark">{book.price}</span>
                          <Link
                            href="/shop"
                            className="text-xs font-semibold text-golden-dark hover:text-golden transition-colors flex items-center gap-1"
                          >
                            View Details
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Navigation arrows */}
                <div className="absolute -left-4 top-1/2 -translate-y-1/2 z-20">
                  <button
                    onClick={() => setCurrentBook((prev) => (prev - 1 + FEATURED_BOOKS.length) % FEATURED_BOOKS.length)}
                    className="w-10 h-10 rounded-full bg-white shadow-lg shadow-brand/10 border border-neutral-100 flex items-center justify-center text-brand hover:bg-brand hover:text-white transition-all duration-200"
                    aria-label="Previous book"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                </div>
                <div className="absolute -right-4 top-1/2 -translate-y-1/2 z-20">
                  <button
                    onClick={() => setCurrentBook((prev) => (prev + 1) % FEATURED_BOOKS.length)}
                    className="w-10 h-10 rounded-full bg-white shadow-lg shadow-brand/10 border border-neutral-100 flex items-center justify-center text-brand hover:bg-brand hover:text-white transition-all duration-200"
                    aria-label="Next book"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                {/* Dots indicator */}
                <div className="flex justify-center gap-2 mt-4">
                  {FEATURED_BOOKS.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentBook(i)}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === currentBook ? 'bg-golden w-6' : 'bg-brand/15 w-1.5'
                      }`}
                      aria-label={`Show book ${i + 1}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          BOTTOM TRUST BAR (Desktop)
          ═══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden lg:block border-t border-neutral-100 bg-white">
        <div className="max-w-7xl mx-auto px-8 py-4">
          <div className="grid grid-cols-4 divide-x divide-neutral-100">
            {trustItems.map((item) => (
              <div key={item.label} className="flex items-center gap-3 px-6 first:pl-0 last:pr-0">
                <div className="w-9 h-9 rounded-lg bg-brand/5 flex items-center justify-center flex-shrink-0">
                  <item.icon className="w-4 h-4 text-brand" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-brand-dark">{item.label}</p>
                  <p className="text-[10px] text-muted-foreground">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Float animation keyframes */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
      `}</style>
    </section>
  );
}
