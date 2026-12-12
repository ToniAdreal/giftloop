import type { Member, Suggestion } from "./types";

/**
 * Gift suggestion engine.
 * Primary path: Nebius Token Factory (open models) through /api/suggest
 * when the deployment has NEBIUS_API_KEY configured.
 * Fallback path: the curated library below, filtered by budget cap,
 * receiver interests and avoid-list. The demo never white-screens.
 */

interface LibraryItem {
  title: string;
  why: string;
  estPrice: number;
  tags: string[];
}

export const LIBRARY: LibraryItem[] = [
  { title: "Portable tea infuser travel mug", why: "Keeps loose-leaf tea hot on a commute or trail, with a built-in infuser.", estPrice: 24, tags: ["tea", "hiking", "outdoors", "coffee"] },
  { title: "Loose-leaf tea sampler, six regions", why: "A tasting flight for someone who enjoys comparing flavors side by side.", estPrice: 32, tags: ["tea", "food", "cozy"] },
  { title: "Merino hiking socks, two pairs", why: "Blister-resistant warmth that hikers actually use up.", estPrice: 28, tags: ["hiking", "outdoors", "running"] },
  { title: "Compact headlamp with red mode", why: "Hands-free light for night trails and campsite cooking.", estPrice: 35, tags: ["hiking", "outdoors", "camping", "photography"] },
  { title: "Mechanical keyboard keycap set", why: "A desk refresh for someone who types all day.", estPrice: 45, tags: ["tech", "gaming", "desk", "coding"] },
  { title: "USB-C 7-in-1 travel hub", why: "One dongle for hotel desks, talks and borrowed monitors.", estPrice: 39, tags: ["tech", "travel", "desk", "coding"] },
  { title: "Noise-isolating earbuds case kit", why: "Fresh tips and a hard case extend the life of favorite earbuds.", estPrice: 18, tags: ["music", "tech", "travel"] },
  { title: "Vinyl record cleaning kit", why: "Brush, solution and cloth for crackle-free listening.", estPrice: 26, tags: ["music", "vinyl", "cozy"] },
  { title: "Hardcover sketchbook, lay-flat", why: "Thick paper that takes ink and light watercolor without bleed.", estPrice: 22, tags: ["art", "drawing", "journaling"] },
  { title: "Watercolor travel set, 12 pans", why: "Pocket-sized color for sketching trips and cafe tables.", estPrice: 30, tags: ["art", "painting", "travel"] },
  { title: "Ceramic pour-over coffee dripper", why: "Slow mornings, better coffee, zero counter clutter.", estPrice: 27, tags: ["coffee", "cozy", "food"] },
  { title: "Single-origin coffee beans, 250g", why: "A fresh bag with tasting notes beats a gift card for coffee people.", estPrice: 19, tags: ["coffee", "food"] },
  { title: "Board game for two players", why: "A 30-minute head-to-head game that fits weeknights.", estPrice: 34, tags: ["games", "board games", "cozy"] },
  { title: "1000-piece illustrated puzzle", why: "A slow, satisfying project for long winter evenings.", estPrice: 21, tags: ["games", "puzzle", "cozy", "art"] },
  { title: "Herb garden windowsill kit", why: "Basil, mint and cilantro with pots and soil included.", estPrice: 29, tags: ["plants", "cooking", "food", "home"] },
  { title: "Cast-iron mini skillet", why: "Perfect for eggs, cornbread and small-batch everything.", estPrice: 25, tags: ["cooking", "food", "home"] },
  { title: "Insulated stainless bottle, 750ml", why: "Cold water all day at the gym, desk or trailhead.", estPrice: 23, tags: ["fitness", "running", "outdoors", "hiking"] },
  { title: "Resistance band set with door anchor", why: "A full home workout that packs into a drawer.", estPrice: 31, tags: ["fitness", "home", "yoga"] },
  { title: "Yoga block and strap set", why: "Better alignment at home or in class.", estPrice: 20, tags: ["yoga", "fitness"] },
  { title: "Bookshop gift pick: award-winning novel", why: "A recent prize-winner with a handwritten note slot in the cover.", estPrice: 17, tags: ["books", "reading", "cozy"] },
  { title: "Reading light with warm mode", why: "Clip-on light that will not wake a partner.", estPrice: 16, tags: ["books", "reading", "travel"] },
  { title: "Instant camera film, twin pack", why: "Film is the gift instant-camera owners always run out of.", estPrice: 28, tags: ["photography", "art", "travel"] },
  { title: "Leather cable organizer roll", why: "Tames the cable drawer and looks good doing it.", estPrice: 33, tags: ["tech", "travel", "desk"] },
  { title: "Scented candle, cedar and amber", why: "A calm, wintery scent in a reusable glass jar.", estPrice: 24, tags: ["cozy", "home", "self-care"] },
  { title: "Bath soak and hand cream duo", why: "A small reset ritual for busy weeks.", estPrice: 22, tags: ["self-care", "cozy"] },
  { title: "Cat tunnel toy", why: "Collapsible play tunnel cats actually use.", estPrice: 19, tags: ["cats", "pets"] },
  { title: "Dog treat puzzle toy", why: "Slows down treat time and burns mental energy.", estPrice: 21, tags: ["dogs", "pets"] },
  { title: "City walking-tour audio guide pass", why: "Self-paced stories for a favorite neighborhood.", estPrice: 15, tags: ["travel", "history", "photography"] },
  { title: "Compact travel umbrella", why: "Windproof, bag-sized, and there when the forecast lies.", estPrice: 18, tags: ["travel", "outdoors"] },
  { title: "Premium chocolate tasting box", why: "Eight single-origin bars with pairing notes.", estPrice: 36, tags: ["food", "chocolate", "cozy"] },
];

function priceBand(est: number, cap: number): string {
  if (est <= cap * 0.5) return `well under $${cap}`;
  if (est <= cap * 0.8) return `under $${cap}`;
  return `close to the $${cap} cap`;
}

function avoidWords(avoid: string): string[] {
  return avoid
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
}

export function librarySuggestions(receiver: Member, budgetCap: number, limit = 4): Suggestion[] {
  const interests = receiver.interests.map((i) => i.toLowerCase());
  const avoid = avoidWords(receiver.avoid);
  const wishlistText = receiver.wishlist.toLowerCase();

  const scored = LIBRARY.filter((item) => item.estPrice <= budgetCap)
    .filter((item) => {
      const hay = `${item.title} ${item.why} ${item.tags.join(" ")}`.toLowerCase();
      return !avoid.some((w) => hay.includes(w));
    })
    .map((item) => {
      let score = 0;
      for (const tag of item.tags) {
        if (interests.includes(tag)) score += 3;
        if (wishlistText.includes(tag)) score += 2;
      }
      if (wishlistText && item.title.toLowerCase().split(" ").some((w) => w.length > 3 && wishlistText.includes(w))) score += 1;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score || a.item.estPrice - b.item.estPrice);

  const picked = scored.slice(0, limit).map(({ item }) => ({
    title: item.title,
    why: item.why,
    priceBand: priceBand(item.estPrice, budgetCap),
    estPrice: item.estPrice,
    tags: item.tags,
    source: "library" as const,
  }));

  // Always return something usable, even with a tiny cap or odd interests.
  if (picked.length === 0) {
    return [
      {
        title: "Handwritten card plus a small treat",
        why: "A personal note with their favorite snack fits any budget and any avoid-list.",
        priceBand: `under $${budgetCap}`,
        estPrice: Math.min(10, budgetCap),
        tags: ["cozy"],
        source: "library",
      },
    ];
  }
  return picked;
}

export interface SuggestResult {
  suggestions: Suggestion[];
  source: "nebius" | "library";
  note: string;
}

/**
 * Try the Nebius-backed route first; fall back to the library on any
 * failure (offline demo, no key configured, timeout, bad payload).
 */
export async function suggestGifts(receiver: Member, budgetCap: number): Promise<SuggestResult> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    const res = await fetch("/api/suggest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        interests: receiver.interests,
        wishlist: receiver.wishlist,
        avoid: receiver.avoid,
        budgetCap,
      }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`suggest route ${res.status}`);
    const data = (await res.json()) as { suggestions?: Suggestion[]; model?: string };
    if (!data.suggestions || data.suggestions.length === 0) throw new Error("empty suggestions");
    return {
      suggestions: data.suggestions.map((s) => ({ ...s, source: "nebius" as const })),
      source: "nebius",
      note: `AI suggestions by Nebius Token Factory (${data.model ?? "open model"}), filtered to your $${budgetCap} cap.`,
    };
  } catch {
    return {
      suggestions: librarySuggestions(receiver, budgetCap),
      source: "library",
      note: "Curated library picks (AI route unavailable in this demo deployment).",
    };
  }
}
