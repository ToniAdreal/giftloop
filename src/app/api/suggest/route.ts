import { NextRequest, NextResponse } from "next/server";

/**
 * Nebius Token Factory suggestion route (OpenAI-compatible API).
 * Requires NEBIUS_API_KEY on the server. Without it the route returns
 * 503 and the client falls back to the curated library, so the public
 * demo keeps working with zero configuration.
 */

const MODEL = process.env.NEBIUS_MODEL ?? "Qwen/Qwen3-30B-A3B-Instruct-2507";
const BASE = "https://api.tokenfactory.nebius.com/v1";

interface Body {
  interests?: string[];
  wishlist?: string;
  avoid?: string;
  budgetCap?: number;
}

export async function POST(req: NextRequest) {
  const key = process.env.NEBIUS_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "NEBIUS_API_KEY not configured" }, { status: 503 });
  }
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const cap = Math.max(1, Math.min(1000, Number(body.budgetCap ?? 50)));
  const interests = (body.interests ?? []).slice(0, 8).join(", ") || "general";
  const wishlist = String(body.wishlist ?? "").slice(0, 300);
  const avoid = String(body.avoid ?? "").slice(0, 200);

  const prompt = [
    `Suggest 4 Christmas gifts for a gift-exchange receiver.`,
    `Interests: ${interests}.`,
    wishlist ? `Wishlist notes: ${wishlist}.` : "",
    avoid ? `Avoid: ${avoid}.` : "",
    `Budget cap: ${cap} USD. Every suggestion must cost at most the cap.`,
    `Reply with JSON only: {"suggestions":[{"title":"...","why":"one sentence","estPrice":number,"tags":["..."]}]}`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const res = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: "You suggest thoughtful, purchasable Christmas gifts. Reply with JSON only." },
          { role: "user", content: prompt },
        ],
        max_tokens: 600,
        temperature: 0.4,
      }),
    });
    if (!res.ok) {
      return NextResponse.json({ error: `nebius ${res.status}` }, { status: 502 });
    }
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content ?? "";
    const jsonText = content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1);
    const parsed = JSON.parse(jsonText) as {
      suggestions?: { title?: string; why?: string; estPrice?: number; tags?: string[] }[];
    };
    const suggestions = (parsed.suggestions ?? [])
      .filter((s) => s.title && s.why)
      .map((s) => {
        const est = Math.max(1, Math.round(Number(s.estPrice ?? cap)));
        return {
          title: String(s.title).slice(0, 90),
          why: String(s.why).slice(0, 220),
          estPrice: est,
          priceBand: est <= cap * 0.8 ? `under $${cap}` : `close to the $${cap} cap`,
          tags: Array.isArray(s.tags) ? s.tags.slice(0, 4).map(String) : [],
          source: "nebius",
        };
      })
      .filter((s) => s.estPrice <= cap)
      .slice(0, 4);
    if (suggestions.length === 0) {
      return NextResponse.json({ error: "no in-budget suggestions" }, { status: 502 });
    }
    return NextResponse.json({ suggestions, model: MODEL });
  } catch {
    return NextResponse.json({ error: "nebius request failed" }, { status: 502 });
  }
}
