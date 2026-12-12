"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Group, Suggestion } from "@/lib/types";
import {
  createGroup,
  daysUntil,
  demoGroup,
  joinGroup,
  loadGroups,
  loadMe,
  runMatching,
  saveGroups,
  saveMe,
} from "@/lib/store";
import { receiverOf } from "@/lib/matching";
import { answerQuestion, askQuestion, canAnswer, canAsk, threadFor } from "@/lib/qa";
import { suggestGifts } from "@/lib/suggestions";

const INTEREST_OPTIONS = [
  "tea", "coffee", "hiking", "outdoors", "art", "drawing", "music", "books",
  "games", "board games", "cooking", "food", "plants", "fitness", "yoga",
  "tech", "gaming", "photography", "travel", "cozy", "cats", "dogs",
];

function groupLink(id: string): string {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}${window.location.pathname}?g=${id}`;
}

export default function Home() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [me, setMe] = useState<Record<string, string>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const gs = loadGroups();
    setGroups(gs);
    setMe(loadMe());
    const params = new URLSearchParams(window.location.search);
    const g = params.get("g");
    if (g && gs.some((x) => x.id === g)) setActiveId(g);
    setReady(true);
  }, []);

  const persist = useCallback((gs: Group[], m: Record<string, string>) => {
    setGroups([...gs]);
    setMe({ ...m });
    saveGroups(gs);
    saveMe(m);
  }, []);

  const active = useMemo(() => groups.find((g) => g.id === activeId) ?? null, [groups, activeId]);

  if (!ready) return <div className="wrap"><p className="muted">Loading GiftLoop…</p></div>;

  return (
    <div className="wrap">
      <header className="topbar">
        <div>
          <div className="logo">Gift<span>Loop</span></div>
          <div className="tag">Secret Santa, minus the group-chat chaos</div>
        </div>
        {active && (
          <button className="ghost small" onClick={() => setActiveId(null)}>
            ← All groups
          </button>
        )}
      </header>

      {active ? (
        <GroupView
          group={active}
          meId={me[active.id] ?? null}
          onChange={(g, meId) => {
            const gs = groups.map((x) => (x.id === g.id ? g : x));
            const m = { ...me };
            if (meId) m[g.id] = meId;
            persist(gs, m);
          }}
        />
      ) : (
        <HomeView
          groups={groups}
          onOpen={(id) => setActiveId(id)}
          onCreate={(g, organizerId) => {
            persist([...groups, g], { ...me, [g.id]: organizerId });
            setActiveId(g.id);
          }}
          onDemo={() => {
            const g = demoGroup();
            persist([...groups, g], { ...me, [g.id]: g.organizerId });
            setActiveId(g.id);
          }}
        />
      )}

      <footer>
        GiftLoop v0 for Merry Shipmas Online. AI gift ideas run on Nebius Token Factory open models when
        configured, with a curated library fallback. Built with AI assistance (disclosed in the README).
      </footer>
    </div>
  );
}

function HomeView({
  groups,
  onOpen,
  onCreate,
  onDemo,
}: {
  groups: Group[];
  onOpen: (id: string) => void;
  onCreate: (g: Group, organizerId: string) => void;
  onDemo: () => void;
}) {
  const [name, setName] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [budget, setBudget] = useState(40);
  const [date, setDate] = useState("2026-12-24");
  const [err, setErr] = useState("");

  const submit = () => {
    if (!name.trim() || !organizer.trim()) {
      setErr("Give the group a name and your name to continue.");
      return;
    }
    if (!(budget > 0)) {
      setErr("Budget cap must be a positive number.");
      return;
    }
    const { group, organizer: org } = createGroup({
      name,
      organizerName: organizer,
      budgetCap: budget,
      exchangeDate: date,
    });
    onCreate(group, org.id);
  };

  return (
    <>
      <div className="hero">
        <h1>Run your gift exchange in one link.</h1>
        <p>
          Create a group, share the link, and GiftLoop handles the rest: wishlists, secret matching with
          no self-draws, anonymous questions to your receiver, deadline reminders, and AI gift ideas
          that respect the budget cap.
        </p>
        <div className="row">
          <button onClick={onDemo}>Try the demo group</button>
          <span className="muted small">Five seeded members, matching already run.</span>
        </div>
      </div>

      <div className="grid">
        <div className="card">
          <h2>Create a group</h2>
          <label>Group name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Office Gift Exchange 2026" />
          <label>Your name (organizer)</label>
          <input value={organizer} onChange={(e) => setOrganizer(e.target.value)} placeholder="Alex" />
          <label>Budget cap (USD)</label>
          <input type="number" min={1} value={budget} onChange={(e) => setBudget(Number(e.target.value))} />
          <label>Exchange date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          {err && <div className="err">{err}</div>}
          <div style={{ marginTop: 14 }}>
            <button onClick={submit}>Create group & get share link</button>
          </div>
        </div>

        <div className="card">
          <h2>Your groups</h2>
          {groups.length === 0 && <p className="muted">No groups yet. Create one, or open the demo group to see the full flow.</p>}
          {groups.map((g) => (
            <div className="member" key={g.id}>
              <div>
                <strong>{g.name}</strong>
                <div className="muted small">
                  {g.members.length} members · cap ${g.budgetCap} · exchange {g.exchangeDate}
                  {g.matches ? " · matched" : " · not matched yet"}
                </div>
              </div>
              <button className="secondary small" onClick={() => onOpen(g.id)}>Open</button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function GroupView({
  group,
  meId,
  onChange,
}: {
  group: Group;
  meId: string | null;
  onChange: (g: Group, meId?: string) => void;
}) {
  const [joinName, setJoinName] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState("");
  const me = group.members.find((m) => m.id === meId) ?? null;
  const isOrganizer = me?.id === group.organizerId;
  const myReceiverId = me ? receiverOf(group.matches, me.id) : null;
  const myReceiver = group.members.find((m) => m.id === myReceiverId) ?? null;
  const days = daysUntil(group.exchangeDate);

  const clone = (): Group => JSON.parse(JSON.stringify(group)) as Group;

  const doJoin = () => {
    try {
      const g = clone();
      const member = joinGroup(g, joinName);
      onChange(g, member.id);
      setJoinName("");
      setErr("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not join.");
    }
  };

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("Copy failed, select the text manually.");
    }
  };

  const reminderText = `GiftLoop reminder for "${group.name}": exchange day is ${group.exchangeDate} (${days} day${days === 1 ? "" : "s"} left). Budget cap $${group.budgetCap}. Check your secret match and wishlist here: ${groupLink(group.id)}`;

  return (
    <>
      <div className="banner">
        <div>
          <h1 style={{ fontSize: 26 }}>{group.name}</h1>
          <div className="muted small">
            Budget cap ${group.budgetCap} · Exchange {group.exchangeDate} · {group.members.length} members
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div className="countdown">{days >= 0 ? `${days} days` : "Exchange day passed"}</div>
          <div className="muted small">until gift exchange</div>
        </div>
      </div>

      <div className="card">
        <h2>Share this group</h2>
        <p className="muted small">Anyone with the link can join with their name. Matching stays secret.</p>
        <div className="linkbox">
          <input readOnly value={groupLink(group.id)} />
          <button className="secondary" onClick={() => copy(groupLink(group.id), "link")}>Copy link</button>
          <button className="ghost" onClick={() => copy(reminderText, "reminder")}>Copy reminder</button>
        </div>
        {copied && <div className="ok">{copied === "link" ? "Link copied." : copied === "reminder" ? "Reminder copied. Paste it into your group chat." : copied}</div>}
      </div>

      <div className="grid" style={{ marginTop: 16 }}>
        <div className="card">
          <h2>Members</h2>
          {group.members.map((m) => (
            <div className="member" key={m.id}>
              <div>
                <strong>{m.name}</strong> {m.id === group.organizerId && <span className="pill">organizer</span>}{" "}
                {me?.id === m.id && <span className="pill berry">you</span>}
                <div className="muted small">
                  {m.interests.length ? m.interests.join(", ") : "no interests yet"}
                  {m.wishlist ? " · wishlist added" : " · no wishlist yet"}
                </div>
              </div>
            </div>
          ))}

          {!me && (
            <>
              <label>Join as</label>
              <div className="row">
                <input style={{ flex: 1 }} value={joinName} onChange={(e) => setJoinName(e.target.value)} placeholder="Your name" />
                <button onClick={doJoin}>Join group</button>
              </div>
            </>
          )}
          {me && (
            <>
              <label>Viewing as (demo identity switcher)</label>
              <select
                value={me.id}
                onChange={(e) => onChange(clone(), e.target.value)}
              >
                {group.members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
              <p className="muted small">In a real deployment each person signs in on their own device. The switcher lets you demo every role from one browser.</p>
            </>
          )}
          {err && <div className="err">{err}</div>}

          <h3 style={{ marginTop: 16 }}>Secret matching</h3>
          {group.matches ? (
            <p className="muted small">Matching ran {group.matchedAt ? new Date(group.matchedAt).toLocaleString() : ""}. Everyone has exactly one receiver, nobody drew themselves.</p>
          ) : (
            <p className="muted small">Not matched yet. Add at least 2 members, then run matching.</p>
          )}
          {isOrganizer && (
            <button
              className="secondary"
              disabled={group.members.length < 2}
              onClick={() => {
                const g = clone();
                runMatching(g);
                onChange(g);
              }}
            >
              {group.matches ? "Re-run matching" : "Run secret matching"}
            </button>
          )}
          {!isOrganizer && me && <p className="muted small">Only the organizer runs matching.</p>}
        </div>

        <div>
          {me && <WishlistCard group={group} meId={me.id} onChange={onChange} />}
          {me && myReceiver && (
            <MatchCard group={group} meId={me.id} receiverId={myReceiver.id} onChange={onChange} />
          )}
          {me && !myReceiver && (
            <div className="card">
              <h2>Your secret match</h2>
              <p className="muted">Matching has not run yet. Once the organizer runs it, your receiver, their wishlist, anonymous Q&amp;A and gift ideas appear here.</p>
            </div>
          )}
          {me && group.matches && <InboxCard group={group} meId={me.id} onChange={onChange} />}
          {!me && (
            <div className="card">
              <h2>Join to play</h2>
              <p className="muted">Add your name on the left. Then fill your wishlist so your secret giver has something to work with.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function WishlistCard({ group, meId, onChange }: { group: Group; meId: string; onChange: (g: Group, meId?: string) => void }) {
  const me = group.members.find((m) => m.id === meId)!;
  const [wishlist, setWishlist] = useState(me.wishlist);
  const [avoid, setAvoid] = useState(me.avoid);
  const [interests, setInterests] = useState<string[]>(me.interests);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setWishlist(me.wishlist);
    setAvoid(me.avoid);
    setInterests(me.interests);
    setSaved(false);
  }, [meId, me.wishlist, me.avoid, me.interests]);

  const toggle = (tag: string) =>
    setInterests((cur) => (cur.includes(tag) ? cur.filter((t) => t !== tag) : [...cur, tag]));

  const save = () => {
    const g: Group = JSON.parse(JSON.stringify(group));
    const m = g.members.find((x) => x.id === meId)!;
    m.wishlist = wishlist;
    m.avoid = avoid;
    m.interests = interests;
    onChange(g);
    setSaved(true);
  };

  return (
    <div className="card">
      <h2>Your wishlist</h2>
      <p className="muted small">Only your secret giver sees this, and they stay anonymous.</p>
      <label>Wishlist notes</label>
      <textarea value={wishlist} onChange={(e) => setWishlist(e.target.value)} placeholder="Sizes, favorite colors, links, anything helpful" />
      <label>Interests</label>
      <div className="row">
        {INTEREST_OPTIONS.map((tag) => (
          <button
            key={tag}
            type="button"
            className={interests.includes(tag) ? "small" : "ghost small"}
            onClick={() => toggle(tag)}
          >
            {tag}
          </button>
        ))}
      </div>
      <label>Please avoid</label>
      <input value={avoid} onChange={(e) => setAvoid(e.target.value)} placeholder="e.g. scented candles, alcohol, mugs" />
      <div style={{ marginTop: 12 }} className="row">
        <button onClick={save}>Save wishlist</button>
        {saved && <span className="ok">Saved.</span>}
      </div>
    </div>
  );
}

function MatchCard({
  group,
  meId,
  receiverId,
  onChange,
}: {
  group: Group;
  meId: string;
  receiverId: string;
  onChange: (g: Group, meId?: string) => void;
}) {
  const receiver = group.members.find((m) => m.id === receiverId)!;
  const [question, setQuestion] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const thread = threadFor(group, receiverId);

  const ask = () => {
    try {
      const g: Group = JSON.parse(JSON.stringify(group));
      askQuestion(g, meId, receiverId, question);
      onChange(g);
      setQuestion("");
      setErr("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not ask.");
    }
  };

  const loadSuggestions = async () => {
    setLoading(true);
    const res = await suggestGifts(receiver, group.budgetCap);
    setSuggestions(res.suggestions);
    setNote(res.note);
    setLoading(false);
  };

  return (
    <div className="card">
      <h2>You are buying for {receiver.name}</h2>
      <p className="muted small">Keep it secret. Budget cap ${group.budgetCap}, exchange {group.exchangeDate}.</p>
      <p><strong>Wishlist:</strong> {receiver.wishlist || "Nothing yet. Ask an anonymous question below."}</p>
      <p><strong>Interests:</strong> {receiver.interests.join(", ") || "not listed"}</p>
      {receiver.avoid && <p><strong>Avoid:</strong> {receiver.avoid}</p>}

      <h3 style={{ marginTop: 14 }}>AI gift ideas</h3>
      <button className="secondary" onClick={loadSuggestions} disabled={loading}>
        {loading ? "Thinking…" : suggestions.length ? "Refresh ideas" : "Get gift ideas"}
      </button>
      {note && <p className="muted small" style={{ marginTop: 8 }}>{note}</p>}
      <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
        {suggestions.map((s, i) => (
          <div className="suggest" key={i}>
            <div className="spread">
              <h3>{s.title}</h3>
              <span className="pill">{s.priceBand}</span>
            </div>
            <p className="small">{s.why}</p>
            <div className="muted small">~${s.estPrice} · {s.tags.join(", ")} · {s.source === "nebius" ? "Nebius AI" : "curated library"}</div>
          </div>
        ))}
      </div>

      <h3 style={{ marginTop: 16 }}>Anonymous questions</h3>
      <p className="muted small">{receiver.name} sees questions from "your secret giver", never your name.</p>
      <div className="thread">
        {thread.length === 0 && <p className="muted small">No questions yet.</p>}
        {thread.map((m) => (
          <div key={m.id} className={`bubble ${m.from}`}>
            <span className="who">{m.from === "giver" ? "Secret giver (you)" : receiver.name}</span>
            {m.text}
          </div>
        ))}
      </div>
      {canAsk(group, meId, receiverId) && (
        <div className="row">
          <input style={{ flex: 1 }} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about sizes, colors, favorites…" />
          <button onClick={ask}>Ask anonymously</button>
        </div>
      )}
      {err && <div className="err">{err}</div>}
    </div>
  );
}

function InboxCard({ group, meId, onChange }: { group: Group; meId: string; onChange: (g: Group, meId?: string) => void }) {
  const [answer, setAnswer] = useState("");
  const [err, setErr] = useState("");
  const thread = threadFor(group, meId);

  const reply = () => {
    try {
      const g: Group = JSON.parse(JSON.stringify(group));
      answerQuestion(g, meId, answer);
      onChange(g);
      setAnswer("");
      setErr("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not answer.");
    }
  };

  return (
    <div className="card">
      <h2>Questions from your secret giver</h2>
      <div className="thread">
        {thread.length === 0 && <p className="muted small">Nobody has asked you anything yet.</p>}
        {thread.map((m) => (
          <div key={m.id} className={`bubble ${m.from}`}>
            <span className="who">{m.from === "giver" ? "Your secret giver" : "You"}</span>
            {m.text}
          </div>
        ))}
      </div>
      {canAnswer(group, meId, meId) && (
        <div className="row">
          <input style={{ flex: 1 }} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Answer without giving yourself away" />
          <button onClick={reply}>Answer</button>
        </div>
      )}
      {err && <div className="err">{err}</div>}
    </div>
  );
}
