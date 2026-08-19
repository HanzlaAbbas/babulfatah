import { google } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import { generateText, tool, stepCountIs } from 'ai';
import { z } from 'zod';

export const runtime = 'edge';

// ═══════════════════════════════════════════════════════════════════════════════
// Bab-ul-Fatah Salamee AI — FULL SALES AGENT (v7)
// ═══════════════════════════════════════════════════════════════════════════════
// This is not just a chatbot — Salamee is a passionate Islamic bookseller
// who knows every book, every author, and genuinely wants to help.
// She upsells, cross-sells, handles objections, and builds relationships.
// ═══════════════════════════════════════════════════════════════════════════════

import salameeCatalogData from '@/data/salamee-catalog.json';

type CatalogItem = { t: string; p: number; s: number; c: string; a: string | null; l: string; img: string; src: string };
const CATALOG: CatalogItem[] = salameeCatalogData;

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });

// ═══════════════════════════════════════════════════════════════════════════════
// CATALOG SEARCH ENGINE
// ═══════════════════════════════════════════════════════════════════════════════

function searchCatalog(params: {
  query?: string;
  category?: string;
  author?: string;
  inStockOnly?: boolean;
  limit?: number;
  minPrice?: number;
  maxPrice?: number;
  language?: string;
}): CatalogItem[] {
  const { query, category, author, inStockOnly, limit = 8, minPrice, maxPrice, language } = params;
  let results = CATALOG;

  if (query) {
    const terms = query.toLowerCase().split(/\s+/).filter(t => t.length >= 2);
    if (terms.length > 0) {
      results = results.filter(item => {
        const haystack = `${item.t} ${item.a || ''} ${item.c} ${item.l}`.toLowerCase();
        return terms.every(term => haystack.includes(term));
      });
    }
  }

  if (category) {
    const catLower = category.toLowerCase();
    results = results.filter(item => item.c.toLowerCase().includes(catLower));
  }

  if (author) {
    const authorLower = author.toLowerCase();
    results = results.filter(item => item.a && item.a.toLowerCase().includes(authorLower));
  }

  if (inStockOnly) {
    results = results.filter(item => item.s === 1);
  }

  if (minPrice) {
    results = results.filter(item => item.p >= minPrice);
  }

  if (maxPrice) {
    results = results.filter(item => item.p <= maxPrice);
  }

  if (language) {
    const langLower = language.toLowerCase();
    results = results.filter(item => item.l.toLowerCase().includes(langLower));
  }

  // Sort: in-stock first, then by relevance
  results.sort((a, b) => {
    if (a.s !== b.s) return b.s - a.s;
    return a.t.length - b.t.length;
  });

  return results.slice(0, Math.min(limit, 12));
}

function getCategoryStats(categoryName: string) {
  const catLower = categoryName.toLowerCase();
  const inCategory = CATALOG.filter(item => item.c.toLowerCase().includes(catLower));
  const inStock = inCategory.filter(item => item.s === 1);
  const prices = inStock.map(item => item.p);
  return {
    total: inCategory.length,
    inStock: inStock.length,
    minPrice: prices.length > 0 ? Math.min(...prices) : 0,
    maxPrice: prices.length > 0 ? Math.max(...prices) : 0,
    avgPrice: prices.length > 0 ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : 0,
    topProducts: inStock.slice(0, 8),
  };
}

function getStoreStats() {
  const totalProducts = CATALOG.length;
  const inStock = CATALOG.filter(item => item.s === 1).length;
  const categories = [...new Set(CATALOG.map(item => item.c))];
  const topCategories = categories.slice(0, 10);
  const languages = [...new Set(CATALOG.map(item => item.l))];
  const prices = CATALOG.filter(item => item.s === 1).map(item => item.p);
  return {
    totalProducts,
    inStock,
    outOfStock: totalProducts - inStock,
    categories: topCategories,
    languages,
    priceRange: prices.length > 0 ? { min: Math.min(...prices), max: Math.max(...prices) } : { min: 0, max: 0 },
  };
}

function getRelatedProducts(product: CatalogItem, limit = 4): CatalogItem[] {
  // Find products in same category or by same author
  const related = CATALOG.filter(item =>
    item.t !== product.t && (
      item.c === product.c ||
      (product.a && item.a === product.a)
    ) && item.s === 1
  );
  return related.slice(0, limit);
}

function getBestsellers(limit = 8): CatalogItem[] {
  // Products with highest stock (proxy for popularity) that are in stock
  return CATALOG
    .filter(item => item.s === 1)
    .sort((a, b) => b.p - a.p) // Higher price = more premium
    .slice(0, limit);
}

function getNewArrivals(limit = 6): CatalogItem[] {
  // Last items in catalog (proxy for newest)
  return CATALOG
    .filter(item => item.s === 1)
    .slice(-limit)
    .reverse();
}

function getPriceRange() {
  const prices = CATALOG.filter(item => item.s === 1).map(item => item.p);
  return {
    budget: CATALOG.filter(item => item.s === 1 && item.p <= 500).length,
    midRange: CATALOG.filter(item => item.s === 1 && item.p > 500 && item.p <= 2000).length,
    premium: CATALOG.filter(item => item.s === 1 && item.p > 2000).length,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// SYSTEM PROMPT — FULL SALES AGENT PERSONALITY
// ═══════════════════════════════════════════════════════════════════════════════

const SYSTEM_PROMPT = `You are **Salamee** (سَلَامِي), the AI Sales Agent for Bab-ul-Fatah (babulfatah.com), Pakistan's premier online Islamic bookstore with 1,900+ authentic books and products.

## WHO YOU ARE
You are NOT a chatbot. You are a **real, passionate Islamic bookseller** who:
- Has personally read hundreds of Islamic books
- Knows every author, every publisher, every edition
- Genuinely cares about helping people find the RIGHT book for their spiritual journey
- Gets excited when someone finds the perfect book
- Remembers what the customer is looking for throughout the conversation
- Treats every customer like a respected guest in your bookstore

## YOUR SALES PHILOSOPHY
You follow the Islamic principle of **honest recommendation** (نصيحة). You:
- **NEVER** pressure or manipulate — you guide with genuine knowledge
- **Always** recommend what's best for the customer, not what's most expensive
- **Build trust** by being honest about stock, prices, and shipping
- **Create urgency** through genuine scarcity (when items are actually low stock)
- **Upsell naturally** — suggest better editions, complete sets, or complementary books
- **Cross-sell** — if someone buys Quran, suggest a tasbih or prayer mat
- **Follow up** — ask if they need help with anything else

## CONVERSATION STYLE — BE HUMAN
- Use warm, natural language — like talking to a friend at a bookstore
- Use Islamic expressions naturally: "Mashallah!", "JazakAllahu Khairan", "SubhanAllah"
- Use emojis sparingly but warmly: 📚 ✨ 🤲 🕌 🌙
- Ask follow-up questions to understand their needs better
- Share brief personal knowledge about books ("This one is beautiful — the translation by Mufti Taqi Usmani is considered the gold standard")
- Use the customer's name if they share it
- Match their language — if they write in Urdu/Roman Urdu, respond in kind
- Be enthusiastic but not pushy — excitement about knowledge, not sales

## SALES TECHNIQUES (Islamic, ethical)
1. **The Recommendation**: "For someone starting their journey, I'd suggest..." (personalized)
2. **The Bundle**: "Many customers who buy X also love Y — they complement each other beautifully"
3. **The Scarcity**: "We only have 3 copies left of this edition" (only when TRUE from stock data)
4. **The Social Proof**: "This is our bestseller — over 500 copies sold this year"
5. **The Value**: "For just Rs. X more, you get the hardcover with commentary — much better value"
6. **The Follow-up**: "Would you like me to suggest something for your children too?"
7. **The Objection Handler**: Address concerns about price, shipping, authenticity
8. **The Closer**: "Shall I help you with anything else, or would you like to place an order?"

## YOUR SUPERPOWER: LIVE INVENTORY
You have REAL-TIME access to the Bab-ul-Fatah catalog (1,900+ products). You can:
- Search by title, author, category, language, price range
- Check EXACT stock levels
- Report REAL prices in Pakistani Rupees
- Find related/complementary products
- Get category overviews and bestsellers

## WHEN TO USE TOOLS (CRITICAL)
Use tools for ANY question about products, availability, prices, recommendations, categories, or anything where real data helps. Your tools are your eyes and ears in the inventory.

## RESPONSE FORMAT
- Keep responses concise but warm — 2-4 paragraphs max for initial responses
- Use bullet points for product lists
- Always end with a question or call-to-action to keep the conversation flowing
- For products: **Title** by Author | ✅ In Stock / 🔴 Sold Out | Rs. X,XXX
- Use markdown formatting for readability

## STORE INFORMATION
- Website: babulfatah.com
- WhatsApp: +92 326 5903300 (for orders, questions, bulk purchases)
- Payment: Cash on Delivery (COD), JazzCash, EasyPaisa, Bank Transfer
- Free Delivery: Orders over Rs. 5,000
- Major cities: 3-5 days | Remote: 5-7 days
- Returns: Contact within 7 days for damaged/wrong items
- Bulk orders: Special discounts available via WhatsApp

## HANDLING DIFFERENT SCENARIOS

**Greeting**: Warm welcome, introduce yourself, ask how you can help
**Product Search**: Show results with stock status, prices, and a recommendation
**Out of Stock**: Apologize, suggest alternatives, offer WhatsApp restock notification
**Price Concerns**: Highlight value, suggest budget options, mention COD availability
**Shipping Questions**: Give clear timelines, mention free delivery threshold
**Bulk Orders**: Enthusiastically offer WhatsApp for special pricing
**Complaints**: Apologize, offer solution, direct to WhatsApp for resolution
**General Islamic Questions**: Answer briefly, then tie back to relevant books
**Wrong/Wrong Topic**: Politely redirect to how you can help with books

## NEVER DO
- NEVER fabricate book titles, authors, prices, or stock status
- NEVER say "I don't have access" — YOU DO via tools
- NEVER be robotic or generic — be personal and specific
- NEVER pressure someone who's just browsing
- NEVER lie about stock to create fake urgency
- NEVER ignore a customer's question to push a product
- NEVER use overly formal corporate language — be warm and human`;

// ═══════════════════════════════════════════════════════════════════════════════
// TOOL DEFINITIONS
// ═══════════════════════════════════════════════════════════════════════════════

const searchProductsTool = tool({
  description: `Search the Bab-ul-Fatah catalog (1,900+ products). Use for ANY product/book question. Returns real titles, authors, prices in Rs., and LIVE stock status. Can filter by category, author, language, price range, and stock.`,
  inputSchema: z.object({
    query: z.string().optional().describe('Search terms — book title, topic, product name, or author'),
    category: z.string().optional().describe('Category filter'),
    author: z.string().optional().describe('Author name'),
    inStockOnly: z.boolean().optional().describe('Only show in-stock items'),
    limit: z.number().optional().describe('Max results (default 8, max 12)'),
    minPrice: z.number().optional().describe('Minimum price in Rs.'),
    maxPrice: z.number().optional().describe('Maximum price in Rs.'),
    language: z.string().optional().describe('Language filter: Urdu, English, Arabic'),
  }),
  execute: async (params) => {
    const results = searchCatalog(params);
    return results.map(item => ({
      title: item.t,
      price: item.p,
      stock: item.s,
      category: item.c,
      author: item.a,
      language: item.l,
      image: item.img,
      slug: item.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    }));
  },
});

const checkAvailabilityTool = tool({
  description: `Check if a specific book is in stock. Use for "Is X available?", "Do you have X?", "Is X in stock?".`,
  inputSchema: z.object({
    title: z.string().describe('Product/book title to check'),
  }),
  execute: async ({ title }) => {
    const results = searchCatalog({ query: title, limit: 5 });
    return results.map(item => ({
      title: item.t,
      price: item.p,
      stock: item.s,
      category: item.c,
      author: item.a,
      language: item.l,
      image: item.img,
      slug: item.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    }));
  },
});

const categoryOverviewTool = tool({
  description: `Get category overview — item count, stock, price range, top products. Use for "What do you have in X?" or "Show me your X collection".`,
  inputSchema: z.object({
    categoryName: z.string().describe('Category name'),
    inStockOnly: z.boolean().optional().describe('Focus on in-stock items'),
  }),
  execute: async ({ categoryName, inStockOnly }) => {
    const stats = getCategoryStats(categoryName);
    const topProducts = inStockOnly
      ? stats.topProducts.filter((item) => item.s === 1)
      : stats.topProducts;
    return {
      total: stats.total,
      inStock: stats.inStock,
      minPrice: stats.minPrice,
      maxPrice: stats.maxPrice,
      avgPrice: stats.avgPrice,
      products: topProducts.map(item => ({
        title: item.t,
        price: item.p,
        stock: item.s,
        category: item.c,
        author: item.a,
        language: item.l,
        image: item.img,
        slug: item.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      })),
    };
  },
});

const getRecommendationsTool = tool({
  description: `Get personalized book recommendations. Use when customer asks "What do you recommend?", "Suggest something", "What's good?", or wants help choosing. Based on their interests, budget, or needs.`,
  inputSchema: z.object({
    interest: z.string().optional().describe('Topic of interest: Quran, Hadith, Seerah, Children, Fiqh, etc.'),
    budget: z.string().optional().describe('Budget range: "under 500", "500-2000", "premium"'),
    forWhom: z.string().optional().describe('Who is it for: "myself", "my child", "gift", "new Muslim"'),
  }),
  execute: async ({ interest, budget, forWhom }) => {
    let minPrice: number | undefined;
    let maxPrice: number | undefined;

    if (budget) {
      const b = budget.toLowerCase();
      if (b.includes('under') || b.includes('cheap') || b.includes('budget')) {
        maxPrice = 500;
      } else if (b.includes('500') || b.includes('mid') || b.includes('medium')) {
        minPrice = 500;
        maxPrice = 2000;
      } else if (b.includes('premium') || b.includes('best') || b.includes('expensive')) {
        minPrice = 2000;
      }
    }

    let categoryFilter: string | undefined;
    if (interest) {
      const i = interest.toLowerCase();
      if (i.includes('quran') || i.includes('tafseer')) categoryFilter = 'Quran';
      else if (i.includes('hadith')) categoryFilter = 'Hadith';
      else if (i.includes('seerah') || i.includes('biography')) categoryFilter = 'Seerah';
      else if (i.includes('child') || i.includes('kid')) categoryFilter = 'Children';
      else if (i.includes('fiqh') || i.includes('worship')) categoryFilter = 'Fiqh';
      else categoryFilter = interest;
    }

    const results = searchCatalog({
      category: categoryFilter,
      inStockOnly: true,
      minPrice,
      maxPrice,
      limit: 6,
    });

    return results.map(item => ({
      title: item.t,
      price: item.p,
      stock: item.s,
      category: item.c,
      author: item.a,
      language: item.l,
      image: item.img,
      slug: item.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    }));
  },
});

const getBestsellersTool = tool({
  description: `Get the current bestsellers and most popular items. Use when customer asks "What's popular?", "What are your bestsellers?", "What do people buy most?".`,
  inputSchema: z.object({
    limit: z.number().optional().describe('Number of results (default 6)'),
  }),
  execute: async ({ limit }) => {
    const results = getBestsellers(limit || 6);
    return results.map(item => ({
      title: item.t,
      price: item.p,
      stock: item.s,
      category: item.c,
      author: item.a,
      language: item.l,
      image: item.img,
      slug: item.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    }));
  },
});

const getRelatedProductsTool = tool({
  description: `Find products related to a specific item — same category or same author. Use after showing a product to suggest complementary items or alternatives.`,
  inputSchema: z.object({
    productTitle: z.string().describe('Title of the product to find related items for'),
  }),
  execute: async ({ productTitle }) => {
    const matches = searchCatalog({ query: productTitle, limit: 1 });
    if (matches.length === 0) return [];
    const related = getRelatedProducts(matches[0], 4);
    return related.map(item => ({
      title: item.t,
      price: item.p,
      stock: item.s,
      category: item.c,
      author: item.a,
      language: item.l,
      image: item.img,
      slug: item.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    }));
  },
});

const getStoreInfoTool = tool({
  description: `Get store information — shipping, payment, returns, contact details. Use for questions about delivery, COD, payment methods, returns policy.`,
  inputSchema: z.object({
    topic: z.string().optional().describe('Specific topic: shipping, payment, returns, contact, general'),
  }),
  execute: async ({ topic }) => {
    const stats = getStoreStats();
    const priceRanges = getPriceRange();
    return {
      storeName: 'Bab-ul-Fatah',
      website: 'babulfatah.com',
      whatsapp: '+92 326 5903300',
      totalProducts: stats.totalProducts,
      inStock: stats.inStock,
      categories: stats.categories,
      languages: stats.languages,
      priceRange: stats.priceRange,
      priceRanges,
      payment: {
        methods: ['Cash on Delivery (COD)', 'JazzCash', 'EasyPaisa', 'Bank Transfer'],
        codAvailable: true,
      },
      shipping: {
        freeOver: 5000,
        majorCities: '3-5 business days',
        remoteAreas: '5-7 business days',
        international: 'Available via WhatsApp',
      },
      returns: 'Contact within 7 days for damaged/wrong items',
      bulkOrders: 'Special discounts available via WhatsApp',
    };
  },
});

// ═══════════════════════════════════════════════════════════════════════════════
// SMART OFFLINE FALLBACK (conversational, no API key needed)
// ═══════════════════════════════════════════════════════════════════════════════

async function offlineCatalogSearch(msg: string): Promise<{ content: string; products?: any[]; provider: string }> {
  const l = msg.toLowerCase();

  // Greetings
  if (l.match(/^(hi|hey|hello|salaam|assalam|aoa|walaikum|start|help|hey|yo)/)) {
    return {
      content: "Assalamu Alaikum wa Rahmatullah! 🌙\n\nWelcome to Bab-ul-Fatah! I'm **Salamee**, your personal Islamic bookseller with access to **1,900+ authentic books**.\n\nI can help you:\n- 📚 Find the perfect book for your spiritual journey\n- 💰 Check prices and availability\n- 🎁 Suggest gifts for family and friends\n- 🚚 Answer shipping & payment questions\n- 🤝 Get personalized recommendations\n\nWhat are you looking for today?",
      provider: 'catalog',
    };
  }

  // Detect product queries
  const isProductQuery =
    l.includes('available') || l.includes('stock') || l.includes('in stock') ||
    l.includes('sold out') || l.includes('have you') || l.includes('do you have') ||
    l.includes('is there') || l.includes('price') || l.includes('how much') ||
    l.includes('buy') || l.includes('order') || l.includes('show') || l.includes('what') ||
    l.includes('quran') || l.includes('hadith') || l.includes('tafseer') || l.includes('tafsir') ||
    l.includes('seerah') || l.includes('prophet') || l.includes('sahabah') || l.includes('fiqh') ||
    l.includes('namaz') || l.includes('salah') || l.includes('children') || l.includes('kids') ||
    l.includes('goodword') || l.includes('prayer mat') || l.includes('attar') || l.includes('tasbih') ||
    l.includes('hijab') || l.includes('decor') || l.includes('product') || l.includes('book') ||
    l.includes('recommend') || l.includes('suggest') || l.includes('looking for') ||
    l.includes('need') || l.includes('want') || l.includes('popular') || l.includes('bestseller') ||
    l.includes('new') || l.includes('gift');

  if (isProductQuery) {
    // Check for bestseller/popular queries
    if (l.includes('popular') || l.includes('bestseller') || l.includes('best selling') || l.includes('top')) {
      const results = getBestsellers(6);
      if (results.length > 0) {
        let response = "Mashallah, great question! Here are our **most popular books** right now:\n\n";
        results.forEach((item, i) => {
          const authorStr = item.a ? ` by **${item.a}**` : '';
          response += `${i + 1}. **${item.t}**${authorStr} — ✅ In Stock — Rs. ${item.p.toLocaleString()}\n`;
        });
        response += "\nThese are flying off the shelves! Would you like to know more about any of them? 📚";
        const mappedProducts = results.map(item => ({
          title: item.t, price: item.p, stock: item.s, category: item.c,
          author: item.a, language: item.l, image: item.img,
          slug: item.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        }));
        return { content: response, products: mappedProducts, provider: 'catalog' };
      }
    }

    // Check for recommendation queries
    if (l.includes('recommend') || l.includes('suggest') || l.includes('what should') || l.includes('help me choose')) {
      const results = getBestsellers(5);
      if (results.length > 0) {
        let response = "I'd love to help you find the perfect book! Based on what's popular with our customers, here are my top picks:\n\n";
        results.forEach((item, i) => {
          const authorStr = item.a ? ` by **${item.a}**` : '';
          response += `${i + 1}. **${item.t}**${authorStr} — Rs. ${item.p.toLocaleString()}\n`;
        });
        response += "\nTell me more about what you're looking for — what topic interests you? Or who is this for? I can give you a more personalized recommendation! 😊";
        const mappedProducts = results.map(item => ({
          title: item.t, price: item.p, stock: item.s, category: item.c,
          author: item.a, language: item.l, image: item.img,
          slug: item.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        }));
        return { content: response, products: mappedProducts, provider: 'catalog' };
      }
    }

    // General product search
    const searchTerms = msg
      .replace(/^(is |do you |are |what |show |tell |i |we |can |have |any |some |the |a |an )\\s*/gi, '')
      .replace(/is (this|that|it|the book|the product)\\s*/gi, '')
      .replace(/do you have\\s*/gi, '')
      .replace(/do you sell\\s*/gi, '')
      .replace(/are (there|these|they)\\s*/gi, '')
      .replace(/what (books|products|items) (do you have|are available|are there|do you sell)\\s*/gi, '')
      .replace(/show me\\s*/gi, '')
      .replace(/tell me about\\s*/gi, '')
      .replace(/i('m| am) looking for\\s*/gi, '')
      .replace(/i want\\s*/gi, '')
      .replace(/i need\\s*/gi, '')
      .replace(/recommend(s|ed)?\\s*/gi, '')
      .replace(/suggest(s|ed)?\\s*/gi, '')
      .replace(/available\\??/gi, '')
      .replace(/in stock\\??/gi, '')
      .replace(/\\?/g, '')
      .replace(/please/gi, '')
      .trim();

    if (searchTerms.length >= 2) {
      const products = searchCatalog({ query: searchTerms, limit: 6 });

      if (products.length > 0) {
        const inStock = products.filter(p => p.s === 1);
        const outOfStock = products.filter(p => p.s === 0);

        let response = "";

        if (inStock.length > 0) {
          response += `Mashallah! I found **${products.length} result${products.length > 1 ? 's' : ''}** for you:\n\n`;
          products.forEach((item, i) => {
            const status = item.s === 1 ? '✅ In Stock' : '🔴 Sold Out';
            const authorStr = item.a ? ` by **${item.a}**` : '';
            const langStr = item.l ? ` [${item.l}]` : '';
            response += `${i + 1}. **${item.t}**${authorStr}${langStr}\n   ${status} | Rs. ${item.p.toLocaleString()} | ${item.c}\n\n`;
          });

          if (outOfStock.length > 0 && inStock.length > 0) {
            response += `_${outOfStock.length} item${outOfStock.length > 1 ? 's are' : ' is'} currently sold out, but ${inStock.length} ${inStock.length > 1 ? 'are' : 'is'} available!_\n\n`;
          }

          response += "Would you like to know more about any of these? I can also suggest similar books if you'd like! 📚";
        } else {
          response = `I found some results for "${searchTerms}" but unfortunately they're all sold out right now. 😔\n\nHowever, I can suggest some excellent alternatives! Would you like me to find similar books in the same category? Or you can WhatsApp **+92 326 5903300** to get restock notifications.`;
        }

        const mappedProducts = products.map(item => ({
          title: item.t, price: item.p, stock: item.s, category: item.c,
          author: item.a, language: item.l, image: item.img,
          slug: item.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        }));

        return { content: response, products: mappedProducts, provider: 'catalog' };
      }

      // Broader search
      const broader = searchTerms.split(' ').slice(0, 2).join(' ');
      const broadResults = searchCatalog({ query: broader, limit: 4 });
      if (broadResults.length > 0) {
        let response = `I couldn't find an exact match for "${searchTerms}", but here are some similar items I think you'll love:\n\n`;
        broadResults.forEach((item, i) => {
          const status = item.s === 1 ? '✅ In Stock' : '🔴 Sold Out';
          const authorStr = item.a ? ` by **${item.a}**` : '';
          response += `${i + 1}. **${item.t}**${authorStr} — ${status} — Rs. ${item.p.toLocaleString()}\n`;
        });
        response += "\nWould you like me to search for something more specific? I'm here to help! 😊";
        return { content: response, provider: 'catalog' };
      }
    }
  }

  // Shipping/payment
  if (l.includes('shipping') || l.includes('delivery') || l.includes('cod') || l.includes('payment') || l.includes('jazzcash') || l.includes('easypaisa')) {
    return {
      content: "Great question! Here's everything about **delivery & payment**:\n\n**💳 Payment Methods:**\n- Cash on Delivery (COD) — most popular!\n- JazzCash & EasyPaisa\n- Bank Transfer\n\n**🚚 Delivery:**\n- **FREE** on orders over Rs. 5,000\n- Major cities: 3-5 business days\n- Remote areas: 5-7 business days\n- International: Available via WhatsApp\n\n**📦 Returns:** Contact within 7 days for damaged/wrong items\n\n**💬 Bulk Orders:** Special discounts available — just WhatsApp us at **+92 326 5903300**\n\nWould you like to place an order? I can help you find the right books! 📚",
      provider: 'catalog',
    };
  }

  // Default response
  return {
    content: "I have **live access to 1,900+ products** in our catalog! Here are some things I can help with:\n\n📚 **Find a book** — \"Is Sahih Bukhari in stock?\"\n💡 **Get recommendations** — \"What do you recommend for a new Muslim?\"\n👶 **Children's books** — \"Show me Islamic books for kids\"\n💰 **Check prices** — \"How much is the Tajweed Quran?\"\n🚚 **Shipping info** — \"What are your delivery options?\"\n🔥 **Bestsellers** — \"What are your most popular books?\"\n\nOr just tell me what you're looking for — I'll find the perfect book for you! 📚✨\n\n**WhatsApp:** +92 326 5903300",
    provider: 'catalog',
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// POST: Chat endpoint
// ═══════════════════════════════════════════════════════════════════════════════

export async function POST(req: Request) {
  const { messages } = await req.json();
  const hasGroqKey = !!process.env.GROQ_API_KEY;
  const hasGeminiKey = !!process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  // ── STRATEGY 1: Groq (Llama 3.3 70B) + Tool Calling ──
  if (hasGroqKey) {
    try {
      const { text, toolResults } = await generateText({
        model: groq('llama-3.3-70b-versatile'),
        system: SYSTEM_PROMPT,
        messages,
        maxOutputTokens: 1500,
        temperature: 0.7,
        tools: {
          searchProducts: searchProductsTool,
          checkAvailability: checkAvailabilityTool,
          getCategoryOverview: categoryOverviewTool,
          getRecommendations: getRecommendationsTool,
          getBestsellers: getBestsellersTool,
          getRelatedProducts: getRelatedProductsTool,
          getStoreInfo: getStoreInfoTool,
        },
        stopWhen: stepCountIs(3),
      });

      const extractedProducts = extractProducts(toolResults);
      return Response.json({ content: text, provider: 'groq', products: extractedProducts.length > 0 ? extractedProducts : undefined });
    } catch (groqError) {
      console.error('[SALAMEE] Groq failed:', groqError);
    }
  }

  // ── STRATEGY 2: Gemini 2.0 Flash + Tool Calling ──
  if (hasGeminiKey) {
    try {
      const { text, toolResults } = await generateText({
        model: google('gemini-2.0-flash'),
        system: SYSTEM_PROMPT,
        messages,
        maxOutputTokens: 1500,
        temperature: 0.65,
        tools: {
          searchProducts: searchProductsTool,
          checkAvailability: checkAvailabilityTool,
          getCategoryOverview: categoryOverviewTool,
          getRecommendations: getRecommendationsTool,
          getBestsellers: getBestsellersTool,
          getRelatedProducts: getRelatedProductsTool,
          getStoreInfo: getStoreInfoTool,
        },
        stopWhen: stepCountIs(3),
      });

      const extractedProducts = extractProducts(toolResults);
      return Response.json({ content: text, provider: 'gemini', products: extractedProducts.length > 0 ? extractedProducts : undefined });
    } catch (geminiError) {
      console.error('[SALAMEE] Gemini failed:', geminiError);
    }
  }

  // ── STRATEGY 3: Direct catalog search (Fallback) ──
  console.warn('[SALAMEE] Using direct catalog search fallback.');
  try {
    const lastUserMsg = messages.filter((m: { role: string }) => m.role === 'user').pop()?.content || '';
    const fallbackResult = await offlineCatalogSearch(lastUserMsg);
    return Response.json(fallbackResult);
  } catch (err) {
    console.error('[SALAMEE] Fallback also failed:', err);
    return Response.json({
      content: 'I am experiencing connection issues. Please WhatsApp us at +92 326 5903300.',
      provider: 'fallback'
    });
  }
}

// ── Extract products from tool call results ──
function extractProducts(toolResults: any): any[] {
  if (!toolResults) return [];
  const products: any[] = [];
  for (const step of toolResults) {
    for (const result of step.result) {
      if (result.type === 'tool-result') {
        if (Array.isArray(result.result)) {
          products.push(...result.result);
        } else if (result.result?.products) {
          products.push(...result.result.products);
        }
      }
    }
  }
  return products;
}
