/** Scranton faces — Wikimedia Commons portraits (CC-licensed set visit / publicity). */

export type CastKey =
  | "michael"
  | "dwight"
  | "jim"
  | "pam"
  | "stanley"
  | "phyllis"
  | "andy"
  | "angela"
  | "kevin"
  | "oscar"
  | "darryl"
  | "kelly"
  | "ryan"
  | "creed"
  | "toby";

export type CastMember = {
  key: CastKey;
  name: string;
  title: string;
  src: string;
  quip: string;
};

export const CAST: Record<CastKey, CastMember> = {
  michael: {
    key: "michael",
    name: "Michael Scott",
    title: "Regional Manager",
    src: "/cast/michael.jpg?v=noborder1",
    quip: "Would I rather be feared or loved? Easy — both.",
  },
  dwight: {
    key: "dwight",
    name: "Dwight Schrute",
    title: "Assistant to the Regional Manager",
    src: "/cast/dwight.jpg?v=noborder1",
    quip: "Bears. Beets. Battlestar Galactica.",
  },
  jim: {
    key: "jim",
    name: "Jim Halpert",
    title: "Sales",
    src: "/cast/jim.jpg?v=noborder1",
    quip: "This is just a job… for now.",
  },
  pam: {
    key: "pam",
    name: "Pam Beesly",
    title: "Reception",
    src: "/cast/pam.jpg?v=noborder1",
    quip: "I feel God in this Chili’s tonight.",
  },
  stanley: {
    key: "stanley",
    name: "Stanley Hudson",
    title: "Sales",
    src: "/cast/stanley.jpg?v=noborder1",
    quip: "Did I stutter?",
  },
  phyllis: {
    key: "phyllis",
    name: "Phyllis Vance",
    title: "Sales",
    src: "/cast/phyllis.jpg?v=noborder1",
    quip: "Bob and I are doing great.",
  },
  andy: {
    key: "andy",
    name: "Andy Bernard",
    title: "Sales",
    src: "/cast/andy.jpg?v=noborder1",
    quip: "I went to Cornell. Ever heard of it?",
  },
  angela: {
    key: "angela",
    name: "Angela Martin",
    title: "Accounting",
    src: "/cast/angela.jpg?v=noborder1",
    quip: "I live by a strict moral code.",
  },
  kevin: {
    key: "kevin",
    name: "Kevin Malone",
    title: "Accounting",
    src: "/cast/kevin.jpg?v=noborder1",
    quip: "Why waste time say lot word when few word do trick.",
  },
  oscar: {
    key: "oscar",
    name: "Oscar Martinez",
    title: "Accounting",
    src: "/cast/oscar.jpg?v=noborder1",
    quip: "Actually…",
  },
  darryl: {
    key: "darryl",
    name: "Darryl Philbin",
    title: "Warehouse",
    src: "/cast/darryl.jpg?v=noborder1",
    quip: "Work hard, play hard.",
  },
  kelly: {
    key: "kelly",
    name: "Kelly Kapoor",
    title: "Customer Service",
    src: "/cast/kelly.jpg?v=noborder1",
    quip: "I talk a lot. I’ve learned to tune myself out.",
  },
  ryan: {
    key: "ryan",
    name: "Ryan Howard",
    title: "Temp / whatever",
    src: "/cast/ryan.jpg?v=noborder1",
    quip: "I’m such a perpetual student.",
  },
  creed: {
    key: "creed",
    name: "Creed Bratton",
    title: "Quality Assurance",
    src: "/cast/creed.jpg?v=noborder1",
    quip: "I’ve been involved in a number of cults.",
  },
  toby: {
    key: "toby",
    name: "Toby Flenderson",
    title: "HR (boo)",
    src: "/cast/toby.jpg?v=noborder1",
    quip: "If I can’t scuba, then what’s this all been about?",
  },
};

const BY_LAST: Record<string, CastKey> = {
  scott: "michael",
  schrute: "dwight",
  halpert: "jim",
  beesly: "pam",
  hudson: "stanley",
  vance: "phyllis",
  bernard: "andy",
  martin: "angela",
  malone: "kevin",
  martinez: "oscar",
  philbin: "darryl",
  kapoor: "kelly",
  howard: "ryan",
  bratton: "creed",
  flenderson: "toby",
};

const BY_AGENT: Record<string, CastKey> = {
  "schrute bot": "dwight",
  "halpert bot": "jim",
  schrute: "dwight",
  halpert: "jim",
  dwight: "dwight",
  jim: "jim",
};

export function castForPerson(name: string | null | undefined): CastMember | null {
  if (!name) return null;
  const lower = name.trim().toLowerCase();
  if (BY_AGENT[lower]) return CAST[BY_AGENT[lower]];
  if (lower.includes("schrute")) return CAST.dwight;
  if (lower.includes("halpert")) return CAST.jim;
  const parts = lower.split(/\s+/);
  const last = parts[parts.length - 1];
  const key = BY_LAST[last];
  return key ? CAST[key] : null;
}

export function statusOwnerHint(status: string): string {
  const hints: Record<string, string> = {
    new: "Nobody claimed it. Michael is hovering.",
    taken: "Sales has dibs.",
    confirmed: "Units reserved. Darryl’s crew has it.",
    packaging: "Boxes. Tape. Possibly chili.",
    pending_shipment: "Packed. Truck not vibing yet.",
    sent: "Out the door. Pam stamped it.",
    invoiced: "Accounting smells blood.",
    paid: "That’s what she said — cha-ching.",
    cancelled: "Somehow Toby is involved.",
  };
  return hints[status] ?? "";
}
