'use client';

const testimonials = [
  {
    name: 'Abdul Rahman Khan',
    city: 'Lahore',
    rating: 5,
    text: 'Mashallah! The books arrived in perfect condition within 2 days. The quality is outstanding and prices are very reasonable. Highly recommend Babulfatah for authentic Islamic literature!',
    initials: 'AK',
    color: 'bg-brand',
  },
  {
    name: 'Fatima Siddiqui',
    city: 'Karachi',
    rating: 5,
    text: 'JazakAllahu Khairan! I ordered Tafseer Ibn Kathir and Sahih Bukhari — both arrived beautifully packaged. The WhatsApp support team was extremely helpful in choosing the right editions.',
    initials: 'FS',
    color: 'bg-golden',
  },
  {
    name: 'Muhammad Usman',
    city: 'Islamabad',
    rating: 5,
    text: 'Best Islamic bookstore in Pakistan! I\'ve ordered 3 times now. The collection is massive, delivery is fast, and the Cash on Delivery option makes it very convenient. 100% trust!',
    initials: 'MU',
    color: 'bg-emerald-600',
  },
];

function Stars({ count }: { count: number }) {
  return (
    <div className="flex gap-0.5">
      {[...Array(count)].map((_, i) => (
        <svg key={i} className="w-3.5 h-3.5 text-golden" fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
        </svg>
      ))}
    </div>
  );
}

export function HomeTestimonials() {
  return (
    <section className="bg-white py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8 lg:mb-12">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="w-8 h-0.5 bg-golden" />
            <span className="text-xs font-bold text-golden-dark uppercase tracking-widest">Reviews</span>
            <div className="w-8 h-0.5 bg-golden" />
          </div>
          <h2 className="font-serif text-2xl lg:text-3xl font-bold text-brand-dark mb-2">
            What Our Customers Say
          </h2>
          <p className="text-sm text-muted-foreground">
            50,000+ happy customers trust Babulfatah for authentic Islamic books
          </p>
          {/* Overall rating */}
          <div className="inline-flex items-center gap-2 mt-3 bg-surface border border-border/40 rounded-full px-4 py-2">
            <Stars count={5} />
            <span className="text-sm font-bold text-brand-dark">4.9 / 5</span>
            <span className="text-xs text-muted-foreground">from 2,400+ reviews</span>
          </div>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {testimonials.map((t) => (
            <div
              key={t.name}
              className="bg-surface border border-border/40 rounded-2xl p-5 lg:p-6 flex flex-col gap-4 hover:border-golden/30 hover:shadow-md transition-all duration-200"
            >
              {/* Stars + text */}
              <div>
                <Stars count={t.rating} />
                <p className="mt-3 text-sm text-muted-foreground leading-relaxed italic">
                  &ldquo;{t.text}&rdquo;
                </p>
              </div>

              {/* Author */}
              <div className="flex items-center gap-3 mt-auto pt-3 border-t border-border/40">
                <div className={`w-9 h-9 ${t.color} rounded-full flex items-center justify-center flex-shrink-0`}>
                  <span className="text-xs font-bold text-white">{t.initials}</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-brand-dark">{t.name}</p>
                  <p className="text-[10px] text-muted-foreground">{t.city}, Pakistan</p>
                </div>
                {/* Verified badge */}
                <div className="ml-auto flex items-center gap-1 text-emerald-600">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                  </svg>
                  <span className="text-[9px] font-semibold">Verified</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
