export interface Member {
  id: string;
  name: string;
  wishlist: string;
  interests: string[];
  avoid: string;
  joinedAt: string;
}

export interface QaMessage {
  id: string;
  /** receiver member id the thread belongs to */
  receiverId: string;
  from: "giver" | "receiver";
  text: string;
  at: string;
}

export interface Group {
  id: string;
  name: string;
  organizerId: string;
  budgetCap: number;
  currency: string;
  exchangeDate: string; // ISO date
  createdAt: string;
  members: Member[];
  /** giverId -> receiverId, null until matching runs */
  matches: Record<string, string> | null;
  matchedAt: string | null;
  qa: QaMessage[];
}

export interface Suggestion {
  title: string;
  why: string;
  priceBand: string;
  estPrice: number;
  tags: string[];
  source: "nebius" | "library";
}
