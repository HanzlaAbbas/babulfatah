'use client';

import { ShieldCheck, BookMarked, Truck } from 'lucide-react';

// Islamic 8-pointed star SVG
function IslamicStar({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="currentColor">
      <polygon points="50,5 61,35 95,35 68,57 79,91 50,70 21,91 32,57 5,35 39,35" />
    </svg>
  );
}

const pillars = [
  {
    icon: BookMarked,
    title: 'Scholar-Verified Collection',
    desc: 'Every book in our store is carefully reviewed by qualified Islamic scholars to ensure authenticity and accuracy.',
    stat: '5,000+',
    statLabel: 'Verified Books',
  },
  {
    icon: ShieldCheck,
    title: '100% Authentic Publishers',
    desc: 'We source exclusively from trusted publishers: Darussalam, Goodword, IIPH, Maktaba & more.',
    stat: '50+',
    statLabel: 'Trusted Publishers',
  },
  {
    icon: Truck,
    title: 'Fast & Reliable Delivery',
    desc: 'Free delivery above Rs. 5,000. Cash on Delivery across all major cities in Pakistan.',
    stat: '50,000+',
    statLabel: 'Happy Customers',
  },
];

export function HomeTrust() {
  return (
    <section className="relative bg-[#1D333B] overflow-hidden py-14 lg:py-20">
      {/* Background Islamic geometry */}
      <div className="absolute inset-0 opacity-[0.04]">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className={`absolute ${
              i % 3 === 0 ? 'w-20 h-20' : i % 3 === 1 ? 'w-12 h-12' : 'w-8 h-8'
            }`}
            style={{
              top: `${(i * 37) % 100}%`,
              left: `${(i * 53) % 100}%`,
              transform: `rotate(${i * 22}deg)`,
            }}
          >
            <IslamicStar className="w-full h-full text-white" />
          </div>
        ))}
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-10 lg:mb-14">
          <div className="inline-flex items-center gap-2 bg-[#C9A84C]/10 border border-[#C9A84C]/20 rounded-full px-4 py-1.5 mb-4">
            <IslamicStar className="w-3 h-3 text-[#C9A84C]" />
            <span className="text-[11px] font-bold text-[#C9A84C] uppercase tracking-widest">Our Promise</span>
          </div>
          <h2 className="font-serif text-2xl lg:text-4xl font-bold text-white mb-3">
            Why Muslims Trust Babulfatah
          </h2>
          <p className="text-white/50 text-sm lg:text-base max-w-lg mx-auto">
            More than a bookstore — a gateway to authentic Islamic knowledge
          </p>
        </div>

        {/* Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6">
          {pillars.map((p) => (
            <div
              key={p.title}
              className="group relative bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 hover:border-[#C9A84C]/30 transition-all duration-300"
            >
              {/* Icon */}
              <div className="w-12 h-12 rounded-xl bg-[#C9A84C]/10 border border-[#C9A84C]/20 flex items-center justify-center mb-4 group-hover:bg-[#C9A84C]/20 transition-colors">
                <p.icon className="w-5 h-5 text-[#C9A84C]" />
              </div>

              {/* Stat */}
              <div className="mb-3">
                <span className="text-3xl font-bold text-white font-serif">{p.stat}</span>
                <span className="ml-2 text-xs text-white/40 uppercase tracking-wider">{p.statLabel}</span>
              </div>

              <h3 className="text-base font-bold text-white mb-2">{p.title}</h3>
              <p className="text-sm text-white/50 leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
