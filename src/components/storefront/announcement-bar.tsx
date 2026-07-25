'use client';

import { useState } from 'react';
import { X } from 'lucide-react';

const messages = [
  '🎁 Free Delivery on orders above Rs. 5,000',
  '💳 Cash on Delivery available nationwide',
  '📦 100% Authentic Islamic books guaranteed',
  '📞 WhatsApp: +92 326 5903300',
  '🕌 Pakistan\'s Largest Online Islamic Bookstore',
];

export function AnnouncementBar() {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  const track = [...messages, ...messages];

  return (
    <div className="relative bg-[#1D333B] text-white overflow-hidden h-9 flex items-center">
      {/* Scrolling text */}
      <div className="flex whitespace-nowrap animate-marquee-slow">
        {track.map((msg, i) => (
          <span key={i} className="inline-flex items-center gap-2 px-8 text-xs font-medium tracking-wide">
            {msg}
            <span className="text-[#C9A84C] opacity-60 mx-2">•</span>
          </span>
        ))}
      </div>

      {/* Close */}
      <button
        onClick={() => setVisible(false)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white transition-colors z-10"
        aria-label="Close announcement"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      <style>{`
        @keyframes marquee-slow {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        .animate-marquee-slow {
          animation: marquee-slow 28s linear infinite;
        }
      `}</style>
    </div>
  );
}
