'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Star, Truck, ShieldCheck, MessageCircle } from 'lucide-react';

// Islamic star/crescent SVG for background decoration
function IslamicPattern() {
  return (
    <svg
      className="absolute inset-0 w-full h-full opacity-[0.035]"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id="islamic-geo" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
          <polygon points="20,2 24,14 37,14 27,22 31,34 20,27 9,34 13,22 3,14 16,14" fill="#1D333B"/>
          <polygon points="20,8 23,16 32,16 25,21 28,29 20,24 12,29 15,21 8,16 17,16" fill="none" stroke="#C9A84C" strokeWidth="0.5"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#islamic-geo)"/>
    </svg>
  );
}

const trustItems = [
  { icon: Truck, label: 'Free Delivery', sub: 'Orders above Rs. 5,000' },
  { icon: ShieldCheck, label: '100% Authentic', sub: 'Scholar-verified books' },
  { icon: Star, label: '50,000+ Happy Customers', sub: 'Since 2015' },
  { icon: MessageCircle, label: '24/7 WhatsApp Support', sub: '+92 326 5903300' },
];

export function HomeHero() {
  return (
    <section className="relative w-full bg-[#FAFAF8] overflow-hidden">
      <IslamicPattern />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ── Mobile Layout ── */}
        <div className="flex flex-col items-center text-center pt-10 pb-8 lg:hidden">
          {/* Logo */}
          <div className="mb-6">
            <Image
              src="/logo.png"
              alt="Babulfatah"
              width={120}
              height={150}
              priority
              className="object-contain"
            />
          </div>

          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-[#C9A84C]/10 border border-[#C9A84C]/30 rounded-full px-4 py-1.5 mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C9A84C] animate-pulse" />
            <span className="text-[11px] font-semibold text-[#C9A84C] uppercase tracking-widest">
              Pakistan&apos;s Premier Islamic Bookstore
            </span>
          </div>

          {/* Headline */}
          <h1 className="font-serif text-[2.4rem] leading-[1.15] font-bold text-[#1A1A2E] mb-3">
            Discover the<br />
            <span className="text-[#C9A84C]">Light of Knowledge</span>
          </h1>

          {/* Urdu sub */}
          <p className="text-base font-medium text-[#1D333B]/70 mb-2 font-serif" dir="rtl">
            علم کی روشنی، ایمان کی طاقت
          </p>

          {/* Subtext */}
          <p className="text-sm text-neutral-500 max-w-xs mb-8 leading-relaxed">
            Authentic Islamic books in Urdu, Arabic &amp; English. Free delivery across Pakistan.
          </p>

          {/* CTAs */}
          <div className="flex flex-col gap-3 w-full max-w-xs">
            <Link
              href="/shop"
              className="w-full flex items-center justify-center gap-2 bg-[#1D333B] text-white py-4 px-6 rounded-xl text-sm font-bold tracking-wide transition-all duration-200 hover:bg-[#15262C] active:scale-[0.98] shadow-lg shadow-[#1D333B]/20"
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
              <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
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
              <div key={item.text} className="flex items-center gap-1.5 text-xs text-neutral-500">
                <span>{item.emoji}</span>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Desktop Layout ── */}
        <div className="hidden lg:grid grid-cols-2 items-center gap-16 min-h-[520px] py-16">
          {/* Left: Text */}
          <div className="flex flex-col items-start">
            <div className="inline-flex items-center gap-2 bg-[#C9A84C]/10 border border-[#C9A84C]/30 rounded-full px-4 py-1.5 mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C9A84C] animate-pulse" />
              <span className="text-[11px] font-semibold text-[#C9A84C] uppercase tracking-widest">
                Pakistan&apos;s Premier Islamic Bookstore
              </span>
            </div>

            <h1 className="font-serif text-5xl xl:text-6xl font-bold text-[#1A1A2E] leading-[1.15] mb-4">
              Discover the<br />
              <span className="text-[#C9A84C]">Light of Knowledge</span>
            </h1>

            <p className="text-xl font-medium text-[#1D333B]/60 mb-3 font-serif" dir="rtl">
              علم کی روشنی، ایمان کی طاقت
            </p>

            <p className="text-base text-neutral-500 max-w-md mb-10 leading-relaxed">
              Authentic Islamic books in Urdu, Arabic &amp; English — Quran, Hadith, Tafseer, Seerah &amp; more. Free delivery across Pakistan.
            </p>

            <div className="flex items-center gap-4">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 bg-[#1D333B] text-white py-4 px-8 rounded-xl text-sm font-bold tracking-wide transition-all duration-200 hover:bg-[#15262C] shadow-lg shadow-[#1D333B]/20 hover:shadow-xl hover:-translate-y-0.5"
              >
                Browse All Books
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="https://wa.me/+923265903300"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border-2 border-[#1D333B] text-[#1D333B] py-4 px-8 rounded-xl text-sm font-bold tracking-wide transition-all duration-200 hover:bg-[#1D333B] hover:text-white"
              >
                Order on WhatsApp
              </a>
            </div>
          </div>

          {/* Right: Logo + decorative */}
          <div className="flex items-center justify-center">
            <div className="relative">
              {/* Gold ring */}
              <div className="absolute inset-[-20px] rounded-3xl border-2 border-[#C9A84C]/20" />
              <div className="absolute inset-[-40px] rounded-3xl border border-[#C9A84C]/10" />
              <div className="bg-white rounded-3xl shadow-2xl shadow-[#1D333B]/10 p-12 border border-neutral-100">
                <Image
                  src="/logo.png"
                  alt="Babulfatah"
                  width={220}
                  height={280}
                  priority
                  className="object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Bottom stats bar (desktop only) ── */}
      <div className="hidden lg:block border-t border-neutral-100 bg-white">
        <div className="max-w-7xl mx-auto px-8 py-4">
          <div className="grid grid-cols-4 divide-x divide-neutral-100">
            {trustItems.map((item) => (
              <div key={item.label} className="flex items-center gap-3 px-6 first:pl-0 last:pr-0">
                <div className="w-9 h-9 rounded-lg bg-[#1D333B]/5 flex items-center justify-center flex-shrink-0">
                  <item.icon className="w-4 h-4 text-[#1D333B]" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#1A1A2E]">{item.label}</p>
                  <p className="text-[10px] text-neutral-400">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
