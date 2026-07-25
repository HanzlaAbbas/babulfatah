'use client';

import { Truck, Banknote, ShieldCheck, MessageCircle } from 'lucide-react';

const benefits = [
  {
    icon: Truck,
    title: 'Free Delivery',
    desc: 'On orders above Rs. 5,000',
    color: 'text-[#1D333B]',
    bg: 'bg-[#1D333B]/5',
  },
  {
    icon: Banknote,
    title: 'Cash on Delivery',
    desc: 'Nationwide across Pakistan',
    color: 'text-[#C9A84C]',
    bg: 'bg-[#C9A84C]/10',
  },
  {
    icon: ShieldCheck,
    title: '100% Authentic',
    desc: 'Scholar-verified Islamic books',
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
  },
  {
    icon: MessageCircle,
    title: 'WhatsApp Support',
    desc: 'Instant help 24/7',
    color: 'text-[#25D366]',
    bg: 'bg-green-50',
  },
];

export function HomeBenefits() {
  return (
    <section className="bg-white border-y border-neutral-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        {/* Mobile: 2×2 grid | Desktop: 4 in a row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-0 lg:divide-x lg:divide-neutral-100">
          {benefits.map((b) => (
            <div
              key={b.title}
              className="flex items-center gap-3 lg:px-6 lg:first:pl-0 lg:last:pr-0 p-3 lg:p-0 rounded-xl lg:rounded-none bg-neutral-50 lg:bg-transparent"
            >
              <div className={`w-9 h-9 rounded-lg ${b.bg} flex items-center justify-center flex-shrink-0`}>
                <b.icon className={`w-4 h-4 ${b.color}`} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#1A1A2E] leading-tight">{b.title}</p>
                <p className="text-[10px] text-neutral-400 leading-tight mt-0.5 hidden sm:block">{b.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
