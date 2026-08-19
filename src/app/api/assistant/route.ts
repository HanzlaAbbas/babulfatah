import { google } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import { generateText, tool, stepCountIs } from 'ai';
import { z } from 'zod';

export const runtime = 'edge';

// ═══════════════════════════════════════════════════════════════════════════════
// Bab-ul-Fatah Salamee AI — FULL SALES AGENT (v7.1)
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

  if (inStockOnly) results = results.filter(item => item.s === 1);
  if (minPrice) results = results.filter(item => item.p >= minPrice);
  if (maxPrice) results = results.filter(item => item.p <= maxPrice);
  if (language) {
    const langLower = language.toLowerCase();
    results = results.filter(item => item.l.toLowerCase().includes(langLower));
  }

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
  const categories = [...new Set(CATALOG.map(item => item.c))].slice(0, 10);
  const languages = [...new Set(CATALOG.map(item => item.l))];
  const prices = CATALOG.filter(item => item.s === 1).map(item => item.p);
  return {
    totalProducts,
    inStock,
    outOfStock: totalProducts - inStock,
    categories,
    languages,
    priceRange: prices.length > 0 ? { min: Math.min(...prices), max: Math.max(...prices) } : { min: 0, max: 0 },
  };
}

function getRelatedProducts(product: CatalogItem, limit = 4): CatalogItem[] {
  const related = CATALOG.filter(item =>
    item.t !== product.t && (item.c === product.c || (product.a && item.a === product.a)) && item.s === 1
  );
  return related.slice(0, limit);
}

function getBestsellers(limit = 8): CatalogItem[] {
  return CATALOG.filter(item => item.s === 1).sort((a, b) => b.p - a.p).slice(0, limit);
}

function getNewArrivals(limit = 6): CatalogItem[] {
  return CATALOG.filter(item => item.s === 1).slice(-limit).reverse();
}

function getPriceRange() {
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
  description: `Search the Bab-ul-Fatah catalog (1,900+ products). Use for ANY product/book question. Returns real titles, authors, prices in Rs., and LIVE stock status.`,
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
      title: item.t, price: item.p, stock: item.s, category: item.c,
      author: item.a, language: item.l, image: item.img,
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
      title: item.t, price: item.p, stock: item.s, category: item.c,
      author: item.a, language: item.l, image: item.img,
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
    const topProducts = inStockOnly ? stats.topProducts.filter((item) => item.s === 1) : stats.topProducts;
    return {
      total: stats.total, inStock: stats.inStock,
      minPrice: stats.minPrice, maxPrice: stats.maxPrice, avgPrice: stats.avgPrice,
      products: topProducts.map(item => ({
        title: item.t, price: item.p, stock: item.s, category: item.c,
        author: item.a, language: item.l, image: item.img,
        slug: item.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      })),
    };
  },
});

const getRecommendationsTool = tool({
  description: `Get personalized book recommendations. Use when customer asks "What do you recommend?", "Suggest something", "What's good?".`,
  inputSchema: z.object({
    interest: z.string().optional().describe('Topic of interest'),
    budget: z.string().optional().describe('Budget range'),
    forWhom: z.string().optional().describe('Who is it for'),
  }),
  execute: async ({ interest, budget, forWhom }) => {
    let minPrice: number | undefined;
    let maxPrice: number | undefined;
    if (budget) {
      const b = budget.toLowerCase();
      if (b.includes('under') || b.includes('cheap') || b.includes('budget')) maxPrice = 500;
      else if (b.includes('500') || b.includes('mid') || b.includes('medium')) { minPrice = 500; maxPrice = 2000; }
      else if (b.includes('premium') || b.includes('best') || b.includes('expensive')) minPrice = 2000;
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
    const results = searchCatalog({ category: categoryFilter, inStockOnly: true, minPrice, maxPrice, limit: 6 });
    return results.map(item => ({
      title: item.t, price: item.p, stock: item.s, category: item.c,
      author: item.a, language: item.l, image: item.img,
      slug: item.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    }));
  },
});

const getBestsellersTool = tool({
  description: `Get the current bestsellers and most popular items.`,
  inputSchema: z.object({ limit: z.number().optional().describe('Number of results (default 6)') }),
  execute: async ({ limit }) => {
    const results = getBestsellers(limit || 6);
    return results.map(item => ({
      title: item.t, price: item.p, stock: item.s, category: item.c,
      author: item.a, language: item.l, image: item.img,
      slug: item.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    }));
  },
});

const getRelatedProductsTool = tool({
  description: `Find products related to a specific item — same category or same author. Use after showing a product to suggest complementary items.`,
  inputSchema: z.object({ productTitle: z.string().describe('Title of the product to find related items for') }),
  execute: async ({ productTitle }) => {
    const matches = searchCatalog({ query: productTitle, limit: 1 });
    if (matches.length === 0) return [];
    const related = getRelatedProducts(matches[0], 4);
    return related.map(item => ({
      title: item.t, price: item.p, stock: item.s, category: item.c,
      author: item.a, language: item.l, image: item.img,
      slug: item.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    }));
  },
});

const getStoreInfoTool = tool({
  description: `Get store information — shipping, payment, returns, contact details.`,
  inputSchema: z.object({ topic: z.string().optional().describe('Specific topic') }),
  execute: async () => {
    const stats = getStoreStats();
    const priceRanges = getPriceRange();
    return {
      storeName: 'Bab-ul-Fatah', website: 'babulfatah.com', whatsapp: '+92 326 5903300',
      totalProducts: stats.totalProducts, inStock: stats.inStock,
      categories: stats.categories, languages: stats.languages, priceRange: stats.priceRange, priceRanges,
      payment: { methods: ['Cash on Delivery (COD)', 'JazzCash', 'EasyPaisa', 'Bank Transfer'], codAvailable: true },
      shipping: { freeOver: 5000, majorCities: '3-5 business days', remoteAreas: '5-7 business days', international: 'Available via WhatsApp' },
      returns: 'Contact within 7 days for damaged/wrong items',
      bulkOrders: 'Special discounts available via WhatsApp',
    };
  },
});

// ═══════════════════════════════════════════════════════════════════════════════
// SMART OFFLINE FALLBACK — CONVERSATIONAL, HUMAN-LIKE
// ═══════════════════════════════════════════════════════════════════════════════

function extractSearchTerms(msg: string): string {
  return msg
    .replace(/^(is|do you|are|what|show|tell|we|can|have|any|some|the|a|an|i|my|me)\s+/gi, '')
    .replace(/is (this|that|it|the book|the product)\s*/gi, '')
    .replace(/do you (have|sell|carry|stock)\s*/gi, '')
    .replace(/are (there|these|they)\s*/gi, '')
    .replace(/what (books|products|items) (do you have|are available|are there|do you sell)\s*/gi, '')
    .replace(/show me\s*/gi, '')
    .replace(/tell me about\s*/gi, '')
    .replace(/i('m| am) (looking for|searching for|trying to find)\s*/gi, '')
    .replace(/i want\s*/gi, '')
    .replace(/i need\s*/gi, '')
    .replace(/recommend(s|ed|ation)?\s*/gi, '')
    .replace(/suggest(s|ion)?\s*/gi, '')
    .replace(/available\??/gi, '')
    .replace(/in stock\??/gi, '')
    .replace(/\?/g, '')
    .replace(/please/gi, '')
    .trim();
}

function formatProduct(item: CatalogItem, index: number): string {
  const status = item.s === 1 ? '✅ In Stock' : '🔴 Sold Out';
  const authorStr = item.a ? ` by **${item.a}**` : '';
  const langStr = item.l ? ` [${item.l}]` : '';
  return `${index + 1}. **${item.t}**${authorStr}${langStr}\n   ${status} | Rs. ${item.p.toLocaleString()} | ${item.c}`;
}

function mapProduct(item: CatalogItem) {
  return {
    title: item.t, price: item.p, stock: item.s, category: item.c,
    author: item.a, language: item.l, image: item.img,
    slug: item.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  };
}

async function offlineCatalogSearch(msg: string): Promise<{ content: string; products?: any[]; provider: string }> {
  const l = msg.toLowerCase().trim();

  // ── GREETINGS ──
  if (l.match(/^(hi|hey|hello|salaam|assalam|aoa|walaikum|start|help|yo|sup|good morning|good evening)/)) {
    const greetings = [
      "Assalamu Alaikum wa Rahmatullah! 🌙 Welcome to Bab-ul-Fatah! I'm **Salamee**, your personal Islamic bookseller. I have access to **1,900+ authentic books** and I'd love to help you find the perfect one. What are you looking for today?",
      "Walaikum Assalam! 😊 So glad you stopped by! I'm **Salamee** — think of me as your friendly neighborhood bookseller, but with access to Pakistan's largest Islamic book collection. What can I help you with?",
      "Assalamu Alaikum! ✨ Welcome! I'm **Salamee** from Bab-ul-Fatah. Whether you're looking for Quran, Hadith, children's books, or something special — I'm here to help. What brings you here today?",
    ];
    return { content: greetings[Math.floor(Math.random() * greetings.length)], provider: 'catalog' };
  }

  // ── THANK YOU / POSITIVE ──
  if (l.match(/^(thank|thanks|jazak|shukriya|ok|great|perfect|awesome|nice|mashallah)/)) {
    const responses = [
      "JazakAllahu Khairan! 🌙 It's my pleasure helping you. If you need anything else — whether it's finding another book, checking stock, or just have a question — I'm always here. Happy reading! 📚",
      "You're very welcome! 😊 That's what I'm here for. Don't hesitate to ask if you need more recommendations or have any other questions. Enjoy your books!",
      "May Allah reward you! ✨ If you need anything else, just ask. I love helping people find the right books for their journey.",
    ];
    return { content: responses[Math.floor(Math.random() * responses.length)], provider: 'catalog' };
  }

  // ── BESTSELLERS / POPULAR ──
  if (l.match(/popular|bestsell|best sell|top|trending|most bought|famous/)) {
    const results = getBestsellers(6);
    if (results.length > 0) {
      let response = "Mashallah, great question! 🔥 Here are our **most popular books** right now — these are flying off the shelves:\n\n";
      results.forEach((item, i) => { response += formatProduct(item, i) + '\n\n'; });
      response += "These are customer favorites for a reason! Would you like to know more about any of them? Or tell me what topic interests you and I'll narrow it down 📚";
      return { content: response, products: results.map(mapProduct), provider: 'catalog' };
    }
  }

  // ── RECOMMENDATIONS ──
  if (l.match(/recommend|suggest|what should|help me choose|what('s| is) good|what do you think|which one/)) {
    const results = getBestsellers(5);
    if (results.length > 0) {
      let response = "I'd love to help you find the perfect book! 😊 Here are my personal top picks based on what our customers love:\n\n";
      results.forEach((item, i) => { response += formatProduct(item, i) + '\n\n'; });
      response += "To give you an even better recommendation, tell me — what topic are you interested in? Or who is this for (yourself, a child, a gift)? I can narrow it down! 🎯";
      return { content: response, products: results.map(mapProduct), provider: 'catalog' };
    }
  }

  // ── GIFT IDEAS ──
  if (l.match(/gift|present|birthday|wedding|eid|surprise|for someone/)) {
    const results = getBestsellers(5);
    if (results.length > 0) {
      let response = "Oh, how lovely! 🎁 Finding the perfect Islamic book as a gift is such a beautiful gesture. Here are some ideas that our customers love gifting:\n\n";
      results.forEach((item, i) => { response += formatProduct(item, i) + '\n\n'; });
      response += "For a more personalized suggestion — who is this gift for? (A friend, parent, child, new Muslim?) And what's your budget? I'll find something perfect! ✨";
      return { content: response, products: results.map(mapProduct), provider: 'catalog' };
    }
  }

  // ── NEW ARRIVALS ──
  if (l.match(/new|recent|latest|just arrived|fresh|newest/)) {
    const results = getNewArrivals(6);
    if (results.length > 0) {
      let response = "Great taste! Here are our **newest additions** to the collection:\n\n";
      results.forEach((item, i) => { response += formatProduct(item, i) + '\n\n'; });
      response += "These just came in! Would you like to know more about any of them? 📚";
      return { content: response, products: results.map(mapProduct), provider: 'catalog' };
    }
  }

  // ── BUDGET / CHEAP ──
  if (l.match(/cheap|budget|under|affordable|low price|less than/)) {
    const results = searchCatalog({ inStockOnly: true, maxPrice: 500, limit: 6 });
    if (results.length > 0) {
      let response = "Absolutely! We have great books at every price point. Here are some **budget-friendly options** under Rs. 500:\n\n";
      results.forEach((item, i) => { response += formatProduct(item, i) + '\n\n'; });
      response += "All authentic and in stock! Want me to filter by a specific category? 📚";
      return { content: response, products: results.map(mapProduct), provider: 'catalog' };
    }
  }

  // ── CHILDREN / KIDS ──
  if (l.match(/child|kid|son|daughter|little|young|school|student/)) {
    const results = searchCatalog({ category: 'Children', inStockOnly: true, limit: 6 });
    if (results.length > 0) {
      let response = "Mashallah, building young minds! 👶 Here are our **children's Islamic books** — perfect for the little ones:\n\n";
      results.forEach((item, i) => { response += formatProduct(item, i) + '\n\n'; });
      response += "These are colorful, engaging, and age-appropriate! How old is the child? I can recommend the perfect age group 🎨";
      return { content: response, products: results.map(mapProduct), provider: 'catalog' };
    }
  }

  // ── SHIPPING / PAYMENT ──
  if (l.match(/shipping|delivery|deliver|cod|cash on|payment|jazzcash|easypaisa|bank transfer|how long|when will|track/)) {
    return {
      content: "Great question! Here's everything about **delivery & payment** 🚚\n\n**💳 Payment Methods:**\n- Cash on Delivery (COD) — most popular!\n- JazzCash & EasyPaisa\n- Bank Transfer\n\n**🚚 Delivery:**\n- **FREE** on orders over Rs. 5,000\n- Major cities: 3-5 business days\n- Remote areas: 5-7 business days\n- International: WhatsApp us for rates\n\n**📦 Returns:** Contact within 7 days for damaged/wrong items\n\n**💬 Bulk Orders:** Special discounts available — WhatsApp **+92 326 5903300**\n\nWould you like to place an order? I can help you find the right books! 📚",
      provider: 'catalog',
    };
  }

  // ── PRICE CHECK ──
  if (l.match(/price|how much|cost|rs\.?|rupee/)) {
    const searchTerms = extractSearchTerms(msg);
    if (searchTerms.length >= 2) {
      const results = searchCatalog({ query: searchTerms, limit: 5 });
      if (results.length > 0) {
        let response = "Here are the prices for what you're looking for:\n\n";
        results.forEach((item, i) => { response += formatProduct(item, i) + '\n\n'; });
        response += "All prices include the book itself. Shipping is free over Rs. 5,000! Want to know anything else? 💰";
        return { content: response, products: results.map(mapProduct), provider: 'catalog' };
      }
    }
  }

  // ── PRODUCT SEARCH (catch-all for product-related queries) ──
  const isProductQuery =
    l.includes('available') || l.includes('stock') || l.includes('sold out') ||
    l.includes('have you') || l.includes('do you have') || l.includes('show me') ||
    l.includes('quran') || l.includes('hadith') || l.includes('tafseer') || l.includes('tafsir') ||
    l.includes('seerah') || l.includes('prophet') || l.includes('sahabah') || l.includes('fiqh') ||
    l.includes('namaz') || l.includes('salah') || l.includes('goodword') || l.includes('darussalam') ||
    l.includes('prayer mat') || l.includes('attar') || l.includes('tasbih') || l.includes('hijab') ||
    l.includes('decor') || l.includes('book') || l.includes('looking for') ||
    l.includes('need') || l.includes('want') || l.includes('buy') || l.includes('order');

  if (isProductQuery) {
    const searchTerms = extractSearchTerms(msg);
    if (searchTerms.length >= 2) {
      const products = searchCatalog({ query: searchTerms, limit: 6 });

      if (products.length > 0) {
        const inStock = products.filter(p => p.s === 1);
        const outOfStock = products.filter(p => p.s === 0);

        let response = "";

        if (inStock.length > 0) {
          response += `Mashallah! I found **${products.length} result${products.length > 1 ? 's' : ''}** for you:\n\n`;
          products.forEach((item, i) => { response += formatProduct(item, i) + '\n\n'; });

          if (outOfStock.length > 0 && inStock.length > 0) {
            response += `_${outOfStock.length} item${outOfStock.length > 1 ? 's are' : ' is'} currently sold out, but ${inStock.length} ${inStock.length > 1 ? 'are' : 'is'} available!_\n\n`;
          }

          // Suggest related
          if (inStock.length > 0) {
            const related = getRelatedProducts(inStock[0], 2);
            if (related.length > 0) {
              response += "💡 **You might also love:**\n";
              related.forEach((item, i) => {
                response += `- **${item.t}**${item.a ? ` by ${item.a}` : ''} — Rs. ${item.p.toLocaleString()}\n`;
              });
              response += '\n';
            }
          }

          response += "Would you like to know more about any of these? Or shall I suggest something else? 📚";
        } else {
          response = `I found some results for "${searchTerms}" but unfortunately they're all sold out right now. 😔\n\nHowever, I can suggest some excellent alternatives! Would you like me to find similar books in the same category? Or you can WhatsApp **+92 326 5903300** to get restock notifications.`;
        }

        return { content: response, products: products.map(mapProduct), provider: 'catalog' };
      }

      // Broader search
      const broader = searchTerms.split(' ').slice(0, 2).join(' ');
      const broadResults = searchCatalog({ query: broader, limit: 4 });
      if (broadResults.length > 0) {
        let response = `I couldn't find an exact match for "${searchTerms}", but here are some similar items I think you'll love:\n\n`;
        broadResults.forEach((item, i) => { response += formatProduct(item, i) + '\n\n'; });
        response += "Would you like me to search for something more specific? I'm here to help! 😊";
        return { content: response, products: broadResults.map(mapProduct), provider: 'catalog' };
      }
    }
  }

  // ── ISLAMIC KNOWLEDGE QUESTIONS ──
  if (l.match(/who is|what is|tell me about|explain|difference between|which is better/)) {
    // Try to find related books
    const searchTerms = extractSearchTerms(msg);
    if (searchTerms.length >= 2) {
      const results = searchCatalog({ query: searchTerms, limit: 3 });
      if (results.length > 0) {
        let response = `That's a great question! While I can share some knowledge, I also have books that cover this topic in depth:\n\n`;
        results.forEach((item, i) => { response += formatProduct(item, i) + '\n\n'; });
        response += "Would you like to learn more about any of these? Reading the right book is the best way to deepen your understanding 📚";
        return { content: response, products: results.map(mapProduct), provider: 'catalog' };
      }
    }
  }

  // ── HOW MANY / CATALOG SIZE ──
  if (l.match(/how many|how much|total|catalog|collection|size|range/)) {
    const stats = getStoreStats();
    return {
      content: `Mashallah, we have a massive collection! 📚\n\n**Bab-ul-Fatah Catalog:**\n- **${stats.totalProducts.toLocaleString()}** total products\n- **${stats.inStock.toLocaleString()}** currently in stock\n- **${stats.categories.length}** categories\n- **${stats.languages.length}** languages (Urdu, English, Arabic, and more)\n- Price range: Rs. ${stats.priceRange.min.toLocaleString()} — Rs. ${stats.priceRange.max.toLocaleString()}\n\nWhat would you like to explore? I can help you find the perfect book! 😊`,
      provider: 'catalog',
    };
  }

  // ── DEFAULT RESPONSE ──
  const defaults = [
    "I'd love to help you find the perfect book! 📚 I have access to **1,900+ products**. Try asking me:\n- \"Is Sahih Bukhari in stock?\"\n- \"What do you recommend for a new Muslim?\"\n- \"Show me children's books\"\n- \"What are your bestsellers?\"\n- \"How much is the Tajweed Quran?\"\n\nOr just tell me what you're looking for!",
    "I'm here to help! 😊 I can search our entire catalog of **1,900+ Islamic books**. Just ask me about:\n- Any specific book or author\n- Recommendations for yourself or as gifts\n- Children's books, Quran, Hadith, Seerah\n- Prices and availability\n- Shipping and payment options\n\nWhat would you like to explore? 🌙",
    "Welcome! 🌙 I'm **Salamee**, your personal bookseller. I can help you find the perfect Islamic book — just tell me what you're interested in, or try:\n- 🔍 \"Show me Quran books\"\n- 💡 \"Recommend something for me\"\n- 🔥 \"What are your bestsellers?\"\n- 🎁 \"Gift ideas for Eid\"\n\nWhat sounds good? 📚",
  ];
  return { content: defaults[Math.floor(Math.random() * defaults.length)], provider: 'catalog' };
}

// ═══════════════════════════════════════════════════════════════════════════════
// POST: Chat endpoint
// ═══════════════════════════════════════════════════════════════════════════════

export async function POST(req: Request) {
  const { messages } = await req.json();
  const hasGroqKey = !!process.env.GROQ_API_KEY;
  const hasGeminiKey = !!process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  console.log(`[SALAMEE] Keys — Groq: ${hasGroqKey}, Gemini: ${hasGeminiKey}`);

  // ── STRATEGY 1: Groq GPT-OSS-120B + Tool Calling ──
  if (hasGroqKey) {
    try {
      const { text, toolResults } = await generateText({
        model: groq('openai/gpt-oss-120b'),
        system: SYSTEM_PROMPT,
        messages,
        maxOutputTokens: 4096,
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
        stopWhen: stepCountIs(5),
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
        maxOutputTokens: 4096,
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
        stopWhen: stepCountIs(5),
      });
      const extractedProducts = extractProducts(toolResults);
      return Response.json({ content: text, provider: 'gemini', products: extractedProducts.length > 0 ? extractedProducts : undefined });
    } catch (geminiError) {
      console.error('[SALAMEE] Gemini failed:', geminiError);
    }
  }

  // ── STRATEGY 3: Direct catalog search (Fallback) ──
  console.warn('[SALAMEE] No API keys found — using direct catalog search fallback.');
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

// ── Extract products from tool call results (AI SDK v6 format) ──
function extractProducts(toolResults: any): any[] {
  if (!toolResults || !Array.isArray(toolResults)) return [];
  const products: any[] = [];
  for (const result of toolResults) {
    // AI SDK v6: each result has { toolCallId, toolName, args, result }
    if (result?.result) {
      if (Array.isArray(result.result)) products.push(...result.result);
      else if (result.result.products) products.push(...result.result.products);
      else if (result.result.topProducts) products.push(...result.result.topProducts);
    }
  }
  return products;
}
