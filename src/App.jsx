import { useState, useEffect, useRef, useMemo } from "react";
import { storage } from "./storage.js";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, ComposedChart, Bar, Line,
  XAxis, YAxis, CartesianGrid, Legend, BarChart
} from "recharts";
import {
  Plus, Minus, Trash2, TrendingUp, TrendingDown, Wallet, ChevronDown,
  LayoutDashboard, List, PiggyBank, Repeat, Users, Zap, Power,
  CalendarDays, ChevronLeft, ChevronRight, Target, BarChart3, Sparkles,
  Landmark, Banknote, CreditCard, CircleDollarSign, HandCoins, Pencil, Check,
  Moon, Sun, Palette, ArrowRightLeft, Menu, X, SlidersHorizontal, Tag, Upload,
  Briefcase, Coins, Home, Car, GraduationCap, Gift, ShoppingBag, Smartphone, Building2, Gem, Heart, Star, Plane, MoreHorizontal, Search,
  FileText, Printer, Lightbulb, CheckCircle2, AlertTriangle, ArrowUpRight, ArrowDownRight, ShieldCheck, Store, Receipt
} from "lucide-react";

/* ---------- design tokens ---------- */

// Layered card shadow; swapped for a deeper one in dark mode (see buildPalette).
let SHADOW = "0 1px 2px rgba(15,23,42,0.04), 0 2px 6px rgba(15,23,42,0.03), 0 12px 28px -12px rgba(15,23,42,0.10)";
const DEFAULT_THEME = { mode: "light", accent: "#749961", secondaryAccent: "#3B82F6" };
const ACCENT_PRESETS = ["#749961", "#3B82F6", "#8B5CF6", "#F43F5E", "#F59E0B", "#14B8A6", "#6366F1", "#EC4899"];

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("");
}
function shade(hex, percent) {
  const { r, g, b } = hexToRgb(hex);
  const t = percent < 0 ? 0 : 255;
  const p = Math.abs(percent);
  return rgbToHex(r + (t - r) * p, g + (t - g) * p, b + (t - b) * p);
}
function withAlpha(hex, alphaHex) {
  return hex + alphaHex;
}

function buildPalette(mode, accent, secondaryAccent) {
  const isDark = mode === "dark";
  const base = isDark
    ? {
        bg: "#0B0D12", card: "#151821", border: "#262A35", text: "#F1F5F9", muted: "#97A0B2", mutedLight: "#5E6677",
        cardBorder: "rgba(255,255,255,0.06)", inputBg: "#10131A", raised: "#1B1F29",
        shadow: "inset 0 1px 0 rgba(255,255,255,0.04), 0 1px 2px rgba(0,0,0,0.4), 0 14px 32px -14px rgba(0,0,0,0.6)",
        // Validated pair (dataviz CVD checks) for income vs expense marks on the dark surface.
        chartIncome: "#1EAA5A", chartExpense: "#C2302F",
      }
    : {
        bg: "#F3F4F7", card: "#FFFFFF", border: "#E6E8EC", text: "#0F172A", muted: "#64748B", mutedLight: "#94A3B8",
        cardBorder: "rgba(15,23,42,0.06)", inputBg: "#F8FAFC", raised: "#F8FAFC",
        shadow: "0 1px 2px rgba(15,23,42,0.04), 0 2px 6px rgba(15,23,42,0.03), 0 12px 28px -12px rgba(15,23,42,0.10)",
        // Validated pair (dataviz CVD checks) for income vs expense marks on the light surface.
        chartIncome: "#15803D", chartExpense: "#F87171",
      };

  const tint = (hex) => isDark ? withAlpha(hex, "29") : shade(hex, 0.87);

  return {
    ...base,
    orange: accent,
    // orangeDark is the accent as *text/ink* (on tints, links, active pills): darker on
    // light surfaces, lighter on dark ones so it stays readable. accentDeep is the
    // fixed darker step used for gradients and coloured shadows in both modes.
    orangeDark: isDark ? shade(accent, 0.3) : shade(accent, -0.18),
    accentDeep: shade(accent, -0.18),
    orangeLight: tint(accent),
    green: "#16A34A", greenLight: tint("#16A34A"),
    rose: "#EF4444", roseLight: tint("#EF4444"),
    amber: "#F59E0B", amberLight: tint("#F59E0B"),
    blue: secondaryAccent, blueLight: tint(secondaryAccent),
    purple: "#8B5CF6", purpleLight: tint("#8B5CF6"),
  };
}

let COLORS = buildPalette(DEFAULT_THEME.mode, DEFAULT_THEME.accent, DEFAULT_THEME.secondaryAccent);

// Shared chart chrome: recessive hairline grid, quiet axes, card-style tooltip
// whose text stays in text colours (series colour only on the swatch).
function chartTooltipProps() {
  return {
    contentStyle: { background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 12, fontSize: 12, boxShadow: "0 10px 30px -10px rgba(0,0,0,0.25)", padding: "8px 12px" },
    labelStyle: { color: COLORS.text, fontWeight: 700, marginBottom: 4 },
    itemStyle: { color: COLORS.muted, padding: "1px 0" },
    cursor: { fill: withAlpha(COLORS.muted, "14") },
    formatter: (v) => fmt(v),
  };
}
const chartAxisTick = () => ({ fill: COLORS.muted, fontSize: 11 });

/* ---------- constants ---------- */

const CATS_EXPENSE = ["Food", "Groceries", "Transport", "Rent", "Bills", "Shopping", "Health", "Entertainment", "Other"];
const CATS_INCOME = ["Salary", "Freelance", "Gift", "Investment", "Other"];
const CAT_COLORS = {
  Food: "#FF7A3D", Groceries: "#FBBF24", Transport: "#3B82F6", Rent: "#8B5CF6",
  Bills: "#F43F5E", Shopping: "#EC4899", Health: "#14B8A6", Entertainment: "#6366F1", Other: "#94A3B8",
  Salary: "#16A34A", Freelance: "#06B6D4", Gift: "#F472B6", Investment: "#FACC15"
};
// Curated swatches offered in the category color picker (Settings).
const CATEGORY_COLOR_PRESETS = [
  "#FF7A3D", "#FBBF24", "#3B82F6", "#8B5CF6", "#F43F5E", "#EC4899", "#14B8A6", "#6366F1",
  "#94A3B8", "#16A34A", "#06B6D4", "#F472B6", "#FACC15", "#DC2626", "#22C55E", "#0EA5E9"
];
// User-chosen category color overrides, keyed by category name. Kept as a
// mutable module-level object (mirroring how COLORS holds the live theme)
// so every component that calls catColor() sees the latest picks without
// threading them through props. Synced from data.categoryColors on render.
let CATEGORY_COLOR_OVERRIDES = {};
const QUICK_ADD_DEFAULTS = [
  { id: "qa1", label: "Grab Ride", amount: 12, category: "Transport" },
  { id: "qa2", label: "Kopitiam", amount: 8, category: "Food" },
  { id: "qa3", label: "Coffee", amount: 6, category: "Food" },
  { id: "qa4", label: "Groceries", amount: 50, category: "Groceries" },
  { id: "qa5", label: "Petrol", amount: 40, category: "Transport" },
  { id: "qa6", label: "Lunch", amount: 15, category: "Food" },
  { id: "qa7", label: "Parking", amount: 3, category: "Transport" },
  { id: "qa8", label: "Streaming", amount: 45, category: "Entertainment" },
];
const STORAGE_KEY = "finance-app-data";
const PERIOD_LABEL = { daily: "Daily", weekly: "Weekly", monthly: "Monthly" };
const BUDGET_PERIODS = ["daily", "weekly", "monthly"];
// Which budget periods a transaction is left out of. Older entries only have the
// excludeFromBudget flag (no period list), which has always meant "all of them".
function excludedPeriodsOf(e) {
  if (!e.excludeFromBudget) return [];
  return Array.isArray(e.excludedPeriods) && e.excludedPeriods.length ? e.excludedPeriods : BUDGET_PERIODS;
}
function isExcludedFrom(e, periodType) { return excludedPeriodsOf(e).includes(periodType); }
const WEEKDAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ACCOUNT_TYPES = [
  { id: "bank", label: "Bank", icon: Landmark, color: "#3B82F6" },
  { id: "ewallet", label: "E-Wallet", icon: Wallet, color: "#FF7A3D" },
  { id: "cash", label: "Cash", icon: Banknote, color: "#16A34A" },
  { id: "savings", label: "Savings", icon: PiggyBank, color: "#8B5CF6" },
  { id: "credit", label: "Credit Card", icon: CreditCard, color: "#F43F5E" },
  { id: "investment", label: "Investment", icon: TrendingUp, color: "#14B8A6" },
  { id: "loan", label: "Loan", icon: HandCoins, color: "#DC2626" },
  { id: "other", label: "Other", icon: CircleDollarSign, color: "#94A3B8" },
];

/* ---------- helpers ---------- */

const fmt = (n) => `RM ${Number(n || 0).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const todayISO = () => new Date().toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 10);
const monthKey = (dateStr) => dateStr.slice(0, 7);
const thisMonthKey = () => todayISO().slice(0, 7);
const monthLabel = (mk) => new Date(mk + "-02").toLocaleDateString("en-MY", { month: "long", year: "numeric" });
const daysInMonth = (year, month1to12) => new Date(year, month1to12, 0).getDate();

// Word → category guesses for the quick-entry parser and CSV import. Keys are
// category names; a match anywhere (case-insensitive) in the free-text note
// picks that category, unless the text already names an existing category or
// quick add directly.
// Icons a custom account type can use, keyed by a stable name so the choice
// survives in saved data.
const ACCOUNT_ICON_OPTIONS = {
  landmark: Landmark, wallet: Wallet, banknote: Banknote, piggy: PiggyBank, card: CreditCard, trending: TrendingUp,
  coins: Coins, briefcase: Briefcase, home: Home, car: Car, graduation: GraduationCap, gift: Gift,
  shopping: ShoppingBag, phone: Smartphone, building: Building2, gem: Gem, heart: Heart, star: Star, plane: Plane,
};
let CUSTOM_ACCOUNT_TYPES_LIVE = [];
// Built-in types first, then the user's own, with "Other" always last.
function getAccountTypes() {
  const other = ACCOUNT_TYPES[ACCOUNT_TYPES.length - 1];
  const custom = CUSTOM_ACCOUNT_TYPES_LIVE.map((t) => ({ id: t.id, label: t.label, icon: ACCOUNT_ICON_OPTIONS[t.icon] || CircleDollarSign, color: t.color, custom: true }));
  return [...ACCOUNT_TYPES.slice(0, -1), ...custom, other];
}
function accountTypeInfo(id) {
  const all = getAccountTypes();
  return all.find((t) => t.id === id) || all[all.length - 1];
}

const CATEGORY_KEYWORDS = {
  Food: ["food", "lunch", "dinner", "breakfast", "brunch", "eat", "restaurant", "kopitiam", "meal", "snack", "cafe", "coffee", "makan", "mamak"],
  Groceries: ["grocery", "groceries", "mart", "supermarket", "market", "tesco", "giant", "lotus", "jaya grocer", "aeon"],
  Transport: ["grab", "taxi", "lrt", "mrt", "bus", "train", "petrol", "fuel", "parking", "transport", "ride", "toll", "touch n go", "gojek"],
  Rent: ["rent", "rental"],
  Bills: ["bill", "bills", "electricity", "water bill", "wifi", "phone bill", "internet", "utility", "utilities", "astro", "unifi"],
  Shopping: ["shop", "shopping", "clothes", "shoes", "mall", "shopee", "lazada", "amazon"],
  Health: ["doctor", "clinic", "pharmacy", "medicine", "health", "hospital", "dentist", "guardian", "watsons"],
  Entertainment: ["movie", "netflix", "spotify", "game", "cinema", "concert", "entertainment", "gsc", "tgv", "steam"],
  Salary: ["salary", "payslip", "payroll", "wages"],
  Freelance: ["freelance", "gig", "project", "client", "invoice"],
  Gift: ["gift", "present", "angpau", "ang pau", "duit raya"],
  Investment: ["dividend", "invest", "investment", "stock", "crypto", "unit trust"],
};

// Parses a shorthand line like "20 lunch", "grab 12", or "+500 salary" into a
// ready-to-log entry. Returns null if no amount could be found. Prefixing
// with "+", or the text matching an income-ish keyword, logs it as income.
// Formats free-typed digits as currency-style cents entry, the way a POS
// terminal does: typing "1250" yields "12.50" without needing to type a
// decimal point. Non-digit characters (including any "." the user types)
// are ignored; the last two digits typed are always the cents.
// True on phone-width screens; used where a layout needs a different
// structure (not just smaller spacing, which the CSS media queries handle).
function useIsNarrow(maxWidth = 560) {
  const query = `(max-width: ${maxWidth}px)`;
  const get = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(query).matches;
  const [narrow, setNarrow] = useState(get);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const onChange = () => setNarrow(mq.matches);
    onChange();
    if (mq.addEventListener) mq.addEventListener("change", onChange); else mq.addListener(onChange);
    return () => { if (mq.removeEventListener) mq.removeEventListener("change", onChange); else mq.removeListener(onChange); };
  }, [query]);
  return narrow;
}
// Short axis labels (1.5k, 12k) so chart axes don't get clipped on small screens.
const compactTick = (v) => {
  const a = Math.abs(v);
  if (a >= 1000000) return (v / 1000000).toFixed(a >= 10000000 ? 0 : 1) + "m";
  if (a >= 1000) return (v / 1000).toFixed(a >= 10000 ? 0 : 1) + "k";
  return String(v);
};

function formatCentsInput(raw) {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  const cents = parseInt(digits, 10);
  return (cents / 100).toFixed(2);
}

function parseQuickEntry(text, categories, quickAdds) {
  const raw = (text || "").trim();
  if (!raw) return null;
  const amountMatch = raw.match(/\d+(?:\.\d{1,2})?/);
  if (!amountMatch) return null;
  const amount = parseFloat(amountMatch[0]);
  if (!amount || amount <= 0) return null;

  let rest = (raw.slice(0, amountMatch.index) + " " + raw.slice(amountMatch.index + amountMatch[0].length))
    .replace(/^[+-]\s*/, "")
    .replace(/\s+/g, " ")
    .trim();

  const isIncome = raw.trim().startsWith("+") || /\b(income|got paid|received|payout)\b/i.test(rest);
  const type = isIncome ? "income" : "expense";
  const catList = type === "income" ? categories.income : categories.expense;
  const lower = rest.toLowerCase();

  const quickMatch = rest && quickAdds.find((q) => q.label && lower.includes(q.label.toLowerCase()));
  let category = catList.find((c) => c !== "Other" && lower.includes(c.toLowerCase()));
  if (!category) {
    for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
      if (catList.includes(cat) && keywords.some((k) => lower.includes(k))) { category = cat; break; }
    }
  }
  if (!category && quickMatch) category = quickMatch.category;
  if (!category) category = "Other";

  return { type, amount, category, note: rest || category, accountId: quickMatch ? quickMatch.accountId || null : null };
}

// ---- CSV bank-statement import ----
// Parses raw CSV text into rows of string arrays, honoring quoted fields
// (including embedded commas and escaped "" quotes).
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const pushField = () => { row.push(field); field = ""; };
  const pushRow = () => { pushField(); rows.push(row); row = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ",") pushField();
      else if (c === "\n") { if (field !== "" || row.length) pushRow(); }
      else if (c === "\r") { /* skip */ }
      else field += c;
    }
  }
  if (field !== "" || row.length) pushRow();
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

// Finds the column index whose header best matches one of the given
// keywords (exact match first, then substring match).
function guessColumnIndex(headers, keywords) {
  const lower = headers.map((h) => (h || "").toLowerCase().trim());
  for (const kw of keywords) {
    const idx = lower.findIndex((h) => h === kw);
    if (idx !== -1) return idx;
  }
  for (const kw of keywords) {
    const idx = lower.findIndex((h) => h.includes(kw));
    if (idx !== -1) return idx;
  }
  return -1;
}

// Parses common bank date formats (YYYY-MM-DD, DD/MM/YYYY, MM/DD/YYYY,
// DD-MM-YYYY, "12 Jan 2026") into an ISO yyyy-mm-dd string, or null.
function parseDate(raw) {
  const s = (raw || "").trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (m) {
    let [, a, b, y] = m;
    if (y.length === 2) y = (Number(y) < 70 ? "20" : "19") + y;
    let day = Number(a), month = Number(b);
    if (month > 12 && day <= 12) { [day, month] = [month, day]; }
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  const d = new Date(s);
  if (!isNaN(d.getTime())) return isoOf(d);
  return null;
}

// Bank statements often wrap each transaction's description across several
// lines and pad it with a generic, repeated transaction-type label (e.g.
// "SALE DEBIT", "IBK FUND TFR FR A/C", "DUITNOW QR") rather than putting the
// merchant/payee name front and center. These helpers dig the actual name
// out from that noise instead of importing the generic label as the note.
const STATEMENT_NOISE_LINES = [
  "sale debit", "sale credit", "pos debit", "pos credit", "pos purchase", "purchase",
  "debit advice", "credit advice", "cash withdrawal", "cash deposit", "cheque deposit",
  "atm withdrawal", "interbank giro", "ibg fund transfer", "duitnow transfer",
  "duitnow qr", "duitnow qr-", "online transfer", "instant transfer", "fpx payment",
  "standing instruction", "salary credit", "interest credit", "service charge", "bill payment",
];
const STATEMENT_NOISE_PREFIXES = ["ibk fund tfr", "duitnow qr", "fpx ", "ibg "];

function isStatementNoiseLine(line) {
  const norm = line.toLowerCase().replace(/[-*]+$/, "").trim();
  if (!norm) return true;
  if (STATEMENT_NOISE_LINES.includes(norm)) return true;
  if (STATEMENT_NOISE_PREFIXES.some((p) => norm.startsWith(p))) return true;
  return false;
}

// Picks the merchant/payee name out of a transaction's description lines.
// Many banks mark the card-acceptor or payee name with a trailing "*" —
// that line wins when present. Otherwise, the first line that isn't a
// recognized generic type label (see above) is used. Returns "" if every
// line looks like noise, so the caller can fall back to its own default.
function extractMerchantLine(candidateLines) {
  const lines = candidateLines.map((l) => l.trim()).filter(Boolean);
  const starred = lines.find((l) => /\*\s*$/.test(l));
  if (starred) return starred.replace(/\*\s*$/, "").trim();
  const content = lines.find((l) => !isStatementNoiseLine(l));
  return content ? content.trim() : "";
}

// Converts parsed CSV rows (first row = header) into ready-to-import entry
// drafts. Handles either a single signed "Amount" column or separate
// Debit/Credit columns. Returns [] if it can't find date/amount columns.
function parseCsvToEntries(rows, categories, quickAdds) {
  if (!rows.length) return [];
  const [header, ...body] = rows;
  const dateIdx = guessColumnIndex(header, ["date", "transaction date", "posting date", "value date"]);
  const descIdx = guessColumnIndex(header, ["description", "narrative", "details", "particulars", "remarks", "memo"]);
  const amountIdx = guessColumnIndex(header, ["amount", "value"]);
  const debitIdx = guessColumnIndex(header, ["debit", "withdrawal", "money out", "paid out"]);
  const creditIdx = guessColumnIndex(header, ["credit", "deposit", "money in", "paid in"]);
  if (dateIdx === -1 || (amountIdx === -1 && debitIdx === -1 && creditIdx === -1)) return [];

  return body.map((cols) => {
    const date = parseDate(cols[dateIdx]);
    // A description cell can be a single line ("MUJI - IOI MALL PUC") or,
    // when a statement is exported with its original multi-line layout
    // intact, several lines mixing a generic type label with the actual
    // merchant name — pull the merchant out rather than using it as-is.
    const rawDesc = descIdx !== -1 ? (cols[descIdx] || "").trim() : "";
    const descLines = rawDesc.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const desc = descLines.length > 1 ? (extractMerchantLine(descLines) || descLines[0]) : rawDesc;
    let amount = 0, type = "expense";
    if (amountIdx !== -1) {
      const rawAmount = (cols[amountIdx] || "").trim();
      // Some statements sign the amount with a trailing "+"/"-" (e.g.
      // "72.60-") rather than (or in addition to) a leading one — check
      // both ends before falling back to plain magnitude.
      const trailingSign = /-\s*$/.test(rawAmount) ? "-" : /\+\s*$/.test(rawAmount) ? "+" : null;
      const leadingNegative = /^\s*-/.test(rawAmount);
      amount = parseFloat(rawAmount.replace(/[^0-9.]/g, "")) || 0;
      type = (trailingSign === "-" || leadingNegative) ? "expense" : trailingSign === "+" ? "income" : (amount < 0 ? "expense" : "income");
      amount = Math.abs(amount);
    } else {
      const debit = parseFloat((cols[debitIdx] || "").replace(/[^0-9.\-]/g, "")) || 0;
      const credit = parseFloat((cols[creditIdx] || "").replace(/[^0-9.\-]/g, "")) || 0;
      if (credit > 0) { amount = credit; type = "income"; }
      else { amount = debit; type = "expense"; }
    }
    if (!date || !amount) return null;

    const catList = type === "income" ? categories.income : categories.expense;
    const lower = desc.toLowerCase();
    const quickMatch = lower && quickAdds.find((q) => q.label && lower.includes(q.label.toLowerCase()));
    let category = catList.find((c) => c !== "Other" && lower.includes(c.toLowerCase()));
    if (!category) {
      for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
        if (catList.includes(cat) && keywords.some((k) => lower.includes(k))) { category = cat; break; }
      }
    }
    if (!category && quickMatch) category = quickMatch.category;
    if (!category) category = "Other";

    return { date, type, amount, category, note: desc || category, include: true };
  }).filter(Boolean);
}

// ---- PDF bank-statement import ----
// Extracts text from a PDF, page by page, grouping text fragments into
// lines by their vertical position so words on the same row stay together
// (pdf.js reports text as many small positioned fragments, not lines).
async function extractPdfText(file) {
  const pdfjsLib = await import("pdfjs-dist");
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const lines = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const rows = new Map();
    content.items.forEach((item) => {
      const y = Math.round(item.transform[5]);
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y).push(item);
    });
    const sortedYs = [...rows.keys()].sort((a, b) => b - a);
    sortedYs.forEach((y) => {
      const rowItems = rows.get(y).sort((a, b) => a.transform[4] - b.transform[4]);
      lines.push(rowItems.map((it) => it.str).join(" ").replace(/\s+/g, " ").trim());
    });
  }
  return lines.filter((l) => l);
}

// Parses lines of extracted bank-statement text into ready-to-import entry
// drafts. Best-effort: looks for a leading date on each line, then the
// first money-like number after it as the amount (a further number, such
// as a running balance, is ignored). A statement often wraps the rest of
// that transaction's detail — the actual merchant name, its location, a
// repeated type label — across the following lines rather than fitting it
// all on the dated line, so those are scanned too and the merchant/payee
// name (see extractMerchantLine) wins over a generic type label like "SALE
// DEBIT". Works well for plain-text statement layouts; less reliably for
// unusual column layouts, and not at all for scanned/image PDFs.
function parseStatementLines(lines, categories, quickAdds) {
  const dateAtStart = /^(\d{4}-\d{2}-\d{2}|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{2,4})\b/;
  const moneyToken = /-?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?\s*(DR|CR)?\b/gi;

  const results = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const dateMatch = line.match(dateAtStart);
    if (!dateMatch) continue;
    const date = parseDate(dateMatch[1]);
    if (!date) continue;

    const rest = line.slice(dateMatch[0].length).trim();
    const numbers = [...rest.matchAll(moneyToken)].filter((m) => m[0].replace(/[^0-9.]/g, "").length > 0);
    if (!numbers.length) continue;

    const first = numbers[0];
    const inlineDesc = rest.slice(0, first.index).replace(/[\s,.\-|]+$/, "").trim();
    const amountStr = first[0].replace(/,/g, "").trim();
    const isCr = /DR$/i.test(amountStr) ? false : /CR$/i.test(amountStr);
    const isDr = /DR$/i.test(amountStr);
    const explicitNegative = /^-/.test(amountStr);
    // Some statements sign the amount with a trailing "+"/"-" straight
    // after the number (e.g. "72.60-", "137.50+") instead of a leading one.
    const afterNumber = rest.slice(first.index + first[0].length);
    const trailingSignMatch = afterNumber.match(/^\s*([+-])/);
    const trailingSign = trailingSignMatch ? trailingSignMatch[1] : null;
    const amount = Math.abs(parseFloat(amountStr.replace(/[^0-9.\-]/g, "")) || 0);
    if (!amount) continue;

    // The actual merchant/payee name usually lives on the lines that follow
    // the dated line, up until the next transaction's date — not in the
    // generic type label caught above.
    const extraLines = [];
    for (let j = i + 1; j < lines.length && !dateAtStart.test(lines[j]); j++) extraLines.push(lines[j]);
    const merchant = extractMerchantLine([inlineDesc, ...extraLines]);
    const desc = merchant || inlineDesc;

    const lower = (desc + " " + inlineDesc + " " + line).toLowerCase();
    let type;
    if (explicitNegative || isDr || trailingSign === "-") type = "expense";
    else if (isCr || trailingSign === "+") type = "income";
    else type = /\b(credit|salary|deposit|refund|received|payout|incoming transfer)\b/.test(lower) ? "income" : "expense";

    const catList = type === "income" ? categories.income : categories.expense;
    const lowerDesc = desc.toLowerCase();
    const quickMatch = lowerDesc && quickAdds.find((q) => q.label && lowerDesc.includes(q.label.toLowerCase()));
    let category = catList.find((c) => c !== "Other" && lowerDesc.includes(c.toLowerCase()));
    if (!category) {
      for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
        if (catList.includes(cat) && keywords.some((k) => lowerDesc.includes(k))) { category = cat; break; }
      }
    }
    if (!category && quickMatch) category = quickMatch.category;
    if (!category) category = "Other";

    results.push({ date, type, amount, category, note: desc || category, include: true });
  }
  return results;
}

const parseLocal = (dateStr) => new Date(dateStr + "T00:00:00");
const isoOf = (d) => {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};
const getMonday = (d) => {
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const m = new Date(d);
  m.setDate(d.getDate() + diff);
  m.setHours(0, 0, 0, 0);
  return m;
};
const addDays = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
const addMonths = (d, n) => { const r = new Date(d); r.setMonth(r.getMonth() + n); return r; };

function periodRange(periodType, anchor) {
  if (periodType === "daily") {
    const iso = isoOf(anchor);
    return { start: iso, end: iso, label: anchor.toLocaleDateString("en-MY", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) };
  }
  if (periodType === "weekly") {
    const mon = getMonday(anchor);
    const sun = addDays(mon, 6);
    const sameMonth = mon.getMonth() === sun.getMonth();
    const label = sameMonth
      ? `${mon.toLocaleDateString("en-MY", { day: "numeric" })}–${sun.toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" })}`
      : `${mon.toLocaleDateString("en-MY", { day: "numeric", month: "short" })} – ${sun.toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" })}`;
    return { start: isoOf(mon), end: isoOf(sun), label };
  }
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  return { start: isoOf(first), end: isoOf(last), label: anchor.toLocaleDateString("en-MY", { month: "long", year: "numeric" }) };
}
function shiftAnchor(periodType, anchor, dir) {
  if (periodType === "daily") return addDays(anchor, dir);
  if (periodType === "weekly") return addDays(anchor, dir * 7);
  return addMonths(anchor, dir);
}
// Renders a start/end ISO date pair as a compact human range, e.g.
// "1 Sep 2026" for a single day, "1 – 7 Sep 2026" within a month, or
// "28 Sep – 4 Oct 2026" spanning two months. Used to show budget periods'
// exact dates rather than just their period name.
function formatDateRange(startIso, endIso) {
  const s = parseLocal(startIso), e = parseLocal(endIso);
  if (startIso === endIso) return s.toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" });
  const sameMonth = s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear();
  return sameMonth
    ? `${s.toLocaleDateString("en-MY", { day: "numeric" })} – ${e.toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" })}`
    : `${s.toLocaleDateString("en-MY", { day: "numeric", month: "short" })} – ${e.toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" })}`;
}
function greetingWord() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function relDateLabel(dateStr) {
  if (dateStr === todayISO()) return "Today";
  const y = addDays(new Date(), -1);
  if (dateStr === isoOf(y)) return "Yesterday";
  const opts = { day: "numeric", month: "short" };
  if (monthKey(dateStr) !== thisMonthKey()) opts.year = "numeric";
  return parseLocal(dateStr).toLocaleDateString("en-MY", opts);
}
function buildTrend(entries, granularity, anchor, count) {
  const buckets = [];
  for (let i = count - 1; i >= 0; i--) {
    let a;
    if (granularity === "daily") a = addDays(anchor, -i);
    else if (granularity === "weekly") a = addDays(anchor, -i * 7);
    else a = addMonths(anchor, -i);
    const r = periodRange(granularity, a);
    const label = granularity === "daily" ? a.toLocaleDateString("en-MY", { day: "numeric", month: "short" })
      : granularity === "weekly" ? getMonday(a).toLocaleDateString("en-MY", { day: "numeric", month: "short" })
      : a.toLocaleDateString("en-MY", { month: "short" });
    const bucketEntries = entries.filter((e) => e.date >= r.start && e.date <= r.end);
    const income = bucketEntries.filter((e) => e.type === "income").reduce((s, e) => s + e.amount, 0);
    const expense = bucketEntries.filter((e) => e.type === "expense").reduce((s, e) => s + e.amount, 0);
    buckets.push({ label, income, expense, net: income - expense });
  }
  return buckets;
}
// A recurring item with an end date stops generating after that day.
function isRecurringEnded(r) { return !!(r.endDate && r.endDate < todayISO()); }
function nextRecurringDate(r, from) {
  const d = new Date(from);
  d.setHours(0, 0, 0, 0);
  if (r.frequency === "weekly") {
    const diff = (r.day - d.getDay() + 7) % 7;
    return addDays(d, diff);
  }
  const dim = daysInMonth(d.getFullYear(), d.getMonth() + 1);
  const runDay = Math.min(r.day, dim);
  if (d.getDate() <= runDay) return new Date(d.getFullYear(), d.getMonth(), runDay);
  const next = addMonths(new Date(d.getFullYear(), d.getMonth(), 1), 1);
  const dim2 = daysInMonth(next.getFullYear(), next.getMonth() + 1);
  return new Date(next.getFullYear(), next.getMonth(), Math.min(r.day, dim2));
}
function hashColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  const palette = ["#3B82F6", "#16A34A", "#8B5CF6", "#F43F5E", "#14B8A6", "#FBBF24", "#EC4899", "#6366F1", "#DC2626", "#06B6D4"];
  return palette[hash % palette.length];
}
function catColor(name) {
  return CATEGORY_COLOR_OVERRIDES[name] || CAT_COLORS[name] || hashColor(name);
}

/* ---------- category groups (parents) ----------
   Each type (expense/income) can have "parent" categories that bundle related
   categories together. Transactions still store their own (sub-)category; the
   parent is derived through map[subCategory] = parentName. Parent names are
   kept distinct from category names so a budget keyed by a name is never
   ambiguous: a budget on a parent covers all of its sub-categories. */
const EMPTY_GROUPS = { expense: { parents: [], map: {} }, income: { parents: [], map: {} } };
let CATEGORY_GROUPS_LIVE = EMPTY_GROUPS;
const SUGGESTED_GROUPS = {
  expense: [
    { name: "Food & Drink", members: ["Food", "Groceries"] },
    { name: "Home & Bills", members: ["Rent", "Bills"] },
    { name: "Lifestyle", members: ["Shopping", "Entertainment"] },
  ],
  income: [
    { name: "Work Income", members: ["Salary", "Freelance"] },
  ],
};
function normalizeCategoryGroups(raw) {
  const out = { expense: { parents: [], map: {} }, income: { parents: [], map: {} } };
  ["expense", "income"].forEach((t) => {
    const g = raw && raw[t];
    if (!g) return;
    out[t].parents = Array.isArray(g.parents) ? [...g.parents] : [];
    out[t].map = g.map && typeof g.map === "object" ? { ...g.map } : {};
  });
  return out;
}
function parentOf(groups, type, name) {
  return (groups && groups[type] && groups[type].map[name]) || null;
}
function isParentName(groups, type, name) {
  return !!(groups && groups[type] && groups[type].parents.includes(name));
}
function childrenOf(groups, type, parent) {
  if (!groups || !groups[type]) return [];
  return Object.entries(groups[type].map).filter(([, p]) => p === parent).map(([c]) => c);
}
// Category names a budget/filter on `name` covers: a parent -> all its
// sub-categories, anything else -> just itself.
function categoryScope(groups, type, name) {
  return isParentName(groups, type, name) ? childrenOf(groups, type, name) : [name];
}
// Proposed groupings for categories that exist and aren't grouped yet.
function suggestGroups(categories, groups) {
  const out = [];
  ["expense", "income"].forEach((type) => {
    const existing = categories[type] || [];
    const g = (groups && groups[type]) || { parents: [], map: {} };
    SUGGESTED_GROUPS[type].forEach((s) => {
      const lower = s.name.toLowerCase();
      if (g.parents.some((p) => p.toLowerCase() === lower) || existing.some((x) => x.toLowerCase() === lower)) return;
      const members = s.members.filter((m) => existing.includes(m) && !g.map[m]);
      if (members.length >= 2) out.push({ type, name: s.name, members });
    });
  });
  return out;
}

// Budget Watch view chosen on the dashboard. Saved with the account's data so
// it stays put (on every device) until the user changes it.
const DEFAULT_DASHBOARD_PREFS = { watchMode: "current", watchFrom: "", watchTo: "", watchType: "expense", watchPickerOpen: true };

function emptyData() {
  return {
    entries: [], budgets: { expense: {}, income: {} }, recurring: [], masterBudgets: { expense: {}, income: {} }, accounts: [], quickAdds: QUICK_ADD_DEFAULTS,
    categories: { expense: [...CATS_EXPENSE], income: [...CATS_INCOME] },
    categoryColors: {},
    categoryGroups: normalizeCategoryGroups(null),
    categoryGroupsPrompted: false,
    customAccountTypes: [],
    onboarding: { tourSeen: false, checklistDismissed: false },
    dashboardPrefs: { ...DEFAULT_DASHBOARD_PREFS },
    theme: { ...DEFAULT_THEME },
    profile: { name: "" }
  };
}
// Budgets (and master budgets) can apply to expense categories (a spending
// ceiling) or income categories (an earning goal). Older saved data stored a
// single flat map, assumed to be expense budgets, before income budgets
// existed — detect and upgrade that shape on load.
function normalizeBudgetGroup(raw) {
  const out = {};
  Object.entries(raw || {}).forEach(([cat, val]) => {
    out[cat] = typeof val === "number" ? { monthly: val } : val;
  });
  return out;
}
function normalizeBudgets(raw) {
  if (raw && (raw.expense || raw.income)) {
    return { expense: normalizeBudgetGroup(raw.expense), income: normalizeBudgetGroup(raw.income) };
  }
  return { expense: normalizeBudgetGroup(raw), income: {} };
}
function normalizeMasterBudgets(raw) {
  if (raw && (raw.expense || raw.income)) {
    return { expense: { ...(raw.expense || {}) }, income: { ...(raw.income || {}) } };
  }
  return { expense: { ...(raw || {}) }, income: {} };
}

/* ---------- root component ---------- */

export default function FinanceTracker() {
  const [data, setData] = useState(emptyData());
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("dashboard");
  const [preset, setPreset] = useState({ type: null, token: 0 });
  const [ledgerPreset, setLedgerPreset] = useState({ period: null, category: null, token: 0 });
  const [openGroup, setOpenGroup] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const toastTimers = useRef({});

  const pushToast = (message, type = "success", Icon = Check) => {
    const id = uid();
    setToasts((prev) => [...prev, { id, message, type, Icon, leaving: false }]);
    toastTimers.current[id] = setTimeout(() => {
      setToasts((prev) => prev.map((t) => t.id === id ? { ...t, leaving: true } : t));
      toastTimers.current[id] = setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
        delete toastTimers.current[id];
      }, 220);
    }, 3000);
  };
  const dismissToast = (id) => {
    if (toastTimers.current[id]) { clearTimeout(toastTimers.current[id]); delete toastTimers.current[id]; }
    setToasts((prev) => prev.map((t) => t.id === id ? { ...t, leaving: true } : t));
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 220);
  };
  useEffect(() => () => { Object.values(toastTimers.current).forEach(clearTimeout); }, []);

  // Start each tab at the top of the page rather than wherever the previous tab
  // happened to be scrolled to (e.g. after clicking "View all" from partway down the dashboard).
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [tab]);
  const [tourOpen, setTourOpen] = useState(false);
  const generatedRef = useRef(false);
  const navRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await storage.get(STORAGE_KEY);
        if (res && res.value) {
          const parsed = JSON.parse(res.value);
          setData({
            entries: parsed.entries || [],
            budgets: normalizeBudgets(parsed.budgets),
            recurring: parsed.recurring || [],
            masterBudgets: normalizeMasterBudgets(parsed.masterBudgets),
            accounts: parsed.accounts || [],
            quickAdds: parsed.quickAdds || QUICK_ADD_DEFAULTS,
            categories: parsed.categories || { expense: [...CATS_EXPENSE], income: [...CATS_INCOME] },
            categoryColors: parsed.categoryColors || {},
            categoryGroups: normalizeCategoryGroups(parsed.categoryGroups),
            categoryGroupsPrompted: !!parsed.categoryGroupsPrompted,
            customAccountTypes: Array.isArray(parsed.customAccountTypes) ? parsed.customAccountTypes : [],
            // Anyone with saved data from before the tour existed is an existing user: no auto-tour.
            onboarding: parsed.onboarding || { tourSeen: true, checklistDismissed: true },
            dashboardPrefs: { ...DEFAULT_DASHBOARD_PREFS, ...(parsed.dashboardPrefs || {}) },
            theme: { ...DEFAULT_THEME, ...(parsed.theme || {}) },
            profile: parsed.profile || { name: "" }
          });
        }
      } catch (e) { /* nothing saved yet */ }
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    storage.set(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, [data, loaded]);

  useEffect(() => {
    function onDocClick(e) {
      if (navRef.current && !navRef.current.contains(e.target)) setOpenGroup(null);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    if (!loaded || generatedRef.current) return;
    generatedRef.current = true;
    setData((prev) => {
      if (!prev.recurring.length) return prev;
      const today = new Date();
      const cmk = thisMonthKey();
      const wk = isoOf(getMonday(today));
      const newEntries = [];
      const updatedRecurring = prev.recurring.map((r) => {
        if (!r.active) return r;
        if (r.frequency === "weekly") {
          if (r.lastRun === wk) return r;
          const occurrenceDate = addDays(getMonday(today), (r.day + 6) % 7);
          if (today >= occurrenceDate && !(r.endDate && isoOf(occurrenceDate) > r.endDate)) {
            newEntries.push({
              id: uid(), createdAt: Date.now(), type: r.type, amount: r.amount,
              category: r.category, categoryLabel: r.categoryLabel || "", note: r.name, date: isoOf(occurrenceDate), recurring: true, accountId: r.accountId || null
            });
            return { ...r, lastRun: wk };
          }
          return r;
        }
        if (r.lastRun === cmk) return r;
        const dim = daysInMonth(today.getFullYear(), today.getMonth() + 1);
        const runDay = Math.min(r.day, dim);
        const dateStr = `${cmk}-${String(runDay).padStart(2, "0")}`;
        if (today.getDate() >= runDay && !(r.endDate && dateStr > r.endDate)) {
          newEntries.push({
            id: uid(), createdAt: Date.now(), type: r.type, amount: r.amount,
            category: r.category, categoryLabel: r.categoryLabel || "", note: r.name, date: dateStr, recurring: true, accountId: r.accountId || null
          });
          return { ...r, lastRun: cmk };
        }
        return r;
      });
      if (!newEntries.length) return prev;
      return { ...prev, entries: [...prev.entries, ...newEntries], recurring: updatedRecurring };
    });
  }, [loaded]);

  // Brand-new users (no saved data yet) get the tour automatically, once.
  useEffect(() => {
    if (loaded && !data.onboarding.tourSeen) setTourOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  const finishTour = () => {
    setTourOpen(false);
    setData((prev) => ({ ...prev, onboarding: { ...prev.onboarding, tourSeen: true } }));
    setTab("dashboard");
  };
  const dismissChecklist = () => setData((prev) => ({ ...prev, onboarding: { ...prev.onboarding, checklistDismissed: true } }));
  const showChecklist = () => {
    setData((prev) => ({ ...prev, onboarding: { ...prev.onboarding, checklistDismissed: false } }));
    pushToast("Getting Started checklist is back on your dashboard", "success", Sparkles);
  };

  const addEntry = (entry) => {
    setData((prev) => ({ ...prev, entries: [...prev.entries, { id: uid(), createdAt: Date.now(), ...entry }] }));
    if (entry.type === "transfer") {
      const fromName = data.accounts.find((a) => a.id === entry.fromAccountId)?.name || "account";
      const toName = data.accounts.find((a) => a.id === entry.toAccountId)?.name || "account";
      pushToast(`Transferred ${fmt(entry.amount)} — ${fromName} → ${toName}`, "info", ArrowRightLeft);
      return;
    }
    const label = entry.categoryLabel || entry.note || entry.category;
    if (entry.type === "income") pushToast(`Income added — ${fmt(entry.amount)}${label ? " · " + label : ""}`, "success", TrendingUp);
    else pushToast(`Expense added — ${fmt(entry.amount)}${label ? " · " + label : ""}`, "info", TrendingDown);
  };
  const removeEntry = (id) => {
    setData((prev) => ({ ...prev, entries: prev.entries.filter((e) => e.id !== id) }));
    pushToast("Transaction deleted", "danger", Trash2);
  };
  const updateEntry = (id, patch) => {
    setData((prev) => ({ ...prev, entries: prev.entries.map((e) => e.id === id ? { ...e, ...patch } : e) }));
    pushToast("Transaction updated", "info", Pencil);
  };
  const bulkAddEntries = (newEntries) => {
    if (!newEntries || !newEntries.length) return;
    setData((prev) => ({
      ...prev,
      entries: [...prev.entries, ...newEntries.map((entry) => ({ id: uid(), createdAt: Date.now(), ...entry }))],
    }));
    pushToast(`Imported ${newEntries.length} transaction${newEntries.length === 1 ? "" : "s"}`, "success", Upload);
  };

  const setDebtSettled = (entryId, debtId, settled) => {
    setData((prev) => ({
      ...prev,
      entries: prev.entries.map((e) => e.id === entryId
        ? { ...e, debts: (e.debts || []).map((d) => d.id === debtId ? { ...d, settled } : d) }
        : e)
    }));
    pushToast(settled ? "Marked as paid" : "Marked as unpaid", settled ? "success" : "info", settled ? Check : Users);
  };

  const logDebtAsIncome = (entryId, debtId, accountId) => {
    const entry = data.entries.find((e) => e.id === entryId);
    const debt = entry && (entry.debts || []).find((d) => d.id === debtId);
    if (!debt) return;
    addEntry({ type: "income", amount: debt.amount, category: "Other", note: `Repayment from ${debt.name}`, date: todayISO(), accountId: accountId || null });
    setDebtSettled(entryId, debtId, true);
  };

  const setBudget = (type, category, periodType, limit) => {
    setData((prev) => {
      const group = { ...(prev.budgets[type] || {}) };
      group[category] = { ...(group[category] || {}), [periodType]: limit };
      return { ...prev, budgets: { ...prev.budgets, [type]: group } };
    });
    pushToast(`${PERIOD_LABEL[periodType]} ${type === "income" ? "goal" : "budget"} set for ${category} — ${fmt(limit)}`, "success", Target);
  };
  const removeBudget = (type, category, periodType) => {
    setData((prev) => {
      const group = { ...(prev.budgets[type] || {}) };
      const catBudget = { ...(group[category] || {}) };
      delete catBudget[periodType];
      if (Object.keys(catBudget).length === 0) delete group[category]; else group[category] = catBudget;
      return { ...prev, budgets: { ...prev.budgets, [type]: group } };
    });
    pushToast(`${type === "income" ? "Goal" : "Budget"} removed for ${category}`, "danger", Trash2);
  };
  const setMasterBudget = (type, periodType, limit) => {
    setData((prev) => ({ ...prev, masterBudgets: { ...prev.masterBudgets, [type]: { ...(prev.masterBudgets[type] || {}), [periodType]: limit } } }));
    pushToast(`${PERIOD_LABEL[periodType]} master ${type === "income" ? "goal" : "budget"} set — ${fmt(limit)}`, "success", Target);
  };
  const removeMasterBudget = (type, periodType) => {
    setData((prev) => {
      const m = { ...(prev.masterBudgets[type] || {}) };
      delete m[periodType];
      return { ...prev, masterBudgets: { ...prev.masterBudgets, [type]: m } };
    });
    pushToast(`${PERIOD_LABEL[periodType]} master ${type === "income" ? "goal" : "budget"} removed`, "danger", Trash2);
  };

  const addRecurring = (item) => {
    setData((prev) => ({ ...prev, recurring: [...prev.recurring, { id: uid(), lastRun: null, frequency: "monthly", ...item }] }));
    pushToast(`Recurring ${item.type === "income" ? "income" : "expense"} added — ${item.name}`, "success", Repeat);
  };
  const updateRecurring = (id, patch) => {
    setData((prev) => ({ ...prev, recurring: prev.recurring.map((r) => r.id === id ? { ...r, ...patch } : r) }));
    pushToast(`Recurring transaction updated — ${patch.name || ""}`.trim(), "info", Pencil);
  };
  const toggleRecurring = (id) => {
    const item = data.recurring.find((r) => r.id === id);
    setData((prev) => ({ ...prev, recurring: prev.recurring.map((r) => r.id === id ? { ...r, active: !r.active } : r) }));
    if (item) pushToast(`${item.active ? "Paused" : "Resumed"} ${item.name}`, item.active ? "info" : "success", Power);
  };
  const removeRecurring = (id) => {
    const item = data.recurring.find((r) => r.id === id);
    setData((prev) => ({ ...prev, recurring: prev.recurring.filter((r) => r.id !== id) }));
    pushToast(`Recurring transaction removed${item ? " — " + item.name : ""}`, "danger", Trash2);
  };

  const runRecurringNow = (id) => {
    const r = data.recurring.find((x) => x.id === id);
    if (!r || !r.active || isRecurringEnded(r)) return;
    const periodKey = (r.frequency || "monthly") === "weekly" ? isoOf(getMonday(new Date())) : thisMonthKey();
    if (r.lastRun === periodKey) return;
    const entry = {
      id: uid(), createdAt: Date.now(), type: r.type, amount: r.amount,
      category: r.category, categoryLabel: r.categoryLabel || "", note: r.name,
      date: todayISO(), recurring: true, accountId: r.accountId || null
    };
    setData((prev) => ({
      ...prev,
      entries: [...prev.entries, entry],
      recurring: prev.recurring.map((x) => x.id === id ? { ...x, lastRun: periodKey } : x)
    }));
    pushToast(`${r.name} logged early — ${fmt(r.amount)}`, "success", Zap);
  };

  const goLedgerFiltered = (period, category, type) => { setLedgerPreset({ period: period || null, category: category || null, type: type || null, token: Date.now() }); setTab("ledger"); };

  // Records the gap between the app's balance and the real one as a dated
  // adjustment entry (rather than rewriting history). Adjustments move the
  // account balance but are kept out of income/expense reports and budgets.
  const reconcileAccount = (accountId, diff, note) => {
    const acc = data.accounts.find((a) => a.id === accountId);
    if (!acc || !diff) return;
    setData((prev) => ({
      ...prev,
      entries: [...prev.entries, {
        id: uid(), createdAt: Date.now(), type: diff > 0 ? "income" : "expense", amount: Math.abs(diff),
        category: "Adjustment", note: (note || "").trim() || "Balance adjustment", date: todayISO(),
        accountId, adjustment: true, excludeFromBudget: true,
      }],
    }));
    pushToast(`${acc.name} adjusted by ${diff > 0 ? "+" : "−"}${fmt(Math.abs(diff))}`, "success", Wallet);
  };

  const reportEntries = useMemo(() => data.entries.filter((e) => !e.adjustment), [data.entries]);

  const setDashboardPrefs = (patch) => setData((prev) => ({ ...prev, dashboardPrefs: { ...DEFAULT_DASHBOARD_PREFS, ...(prev.dashboardPrefs || {}), ...patch } }));

  const toggleEntryBudget = (id) => {
    const entry = data.entries.find((e) => e.id === id);
    if (!entry) return;
    setData((prev) => ({ ...prev, entries: prev.entries.map((e) => e.id === id ? { ...e, excludeFromBudget: !e.excludeFromBudget, excludedPeriods: undefined } : e) }));
    pushToast(entry.excludeFromBudget ? "Back in your budgets" : "Excluded from your budgets", entry.excludeFromBudget ? "success" : "info", Target);
  };

  const addAccount = (acc) => {
    setData((prev) => ({ ...prev, accounts: [...prev.accounts, { id: uid(), createdAt: Date.now(), ...acc }] }));
    pushToast(`Account added — ${acc.name}`, "success", Landmark);
  };
  const updateAccount = (id, patch) => {
    setData((prev) => ({ ...prev, accounts: prev.accounts.map((a) => a.id === id ? { ...a, ...patch } : a) }));
    pushToast(`Account updated${patch.name ? " — " + patch.name : ""}`, "info", Pencil);
  };
  const removeAccount = (id) => {
    const acc = data.accounts.find((a) => a.id === id);
    setData((prev) => ({
      ...prev,
      accounts: prev.accounts.filter((a) => a.id !== id),
      entries: prev.entries.map((e) => e.accountId === id ? { ...e, accountId: null } : e)
    }));
    pushToast(`Account removed${acc ? " — " + acc.name : ""}`, "danger", Trash2);
  };

  const accountTypeNameError = (label, ignoreId) => {
    const n = (label || "").trim();
    if (!n) return "Give the type a name.";
    const lower = n.toLowerCase();
    if (getAccountTypes().some((t) => t.id !== ignoreId && t.label.toLowerCase() === lower)) return `"${n}" already exists.`;
    return null;
  };
  const addAccountType = (label, icon, color) => {
    const err = accountTypeNameError(label);
    if (err) return { ok: false, error: err };
    const id = "custom_" + uid();
    setData((prev) => ({ ...prev, customAccountTypes: [...(prev.customAccountTypes || []), { id, label: label.trim(), icon, color }] }));
    pushToast(`Account type "${label.trim()}" added`, "success", Landmark);
    return { ok: true, id };
  };
  const updateAccountType = (id, patch) => {
    if (patch.label !== undefined) {
      const err = accountTypeNameError(patch.label, id);
      if (err) { pushToast(err, "danger", Landmark); return { ok: false, error: err }; }
      patch = { ...patch, label: patch.label.trim() };
    }
    setData((prev) => ({ ...prev, customAccountTypes: (prev.customAccountTypes || []).map((t) => t.id === id ? { ...t, ...patch } : t) }));
    return { ok: true };
  };
  const removeAccountType = (id) => {
    const t = (data.customAccountTypes || []).find((x) => x.id === id);
    if (!t) return;
    setData((prev) => ({
      ...prev,
      customAccountTypes: (prev.customAccountTypes || []).filter((x) => x.id !== id),
      accounts: prev.accounts.map((a) => a.type === id ? { ...a, type: "other", customType: t.label } : a),
    }));
    pushToast(`Account type "${t.label}" removed`, "danger", Trash2);
  };
  const accountTypeApi = { types: data.customAccountTypes || [], onAdd: addAccountType, onUpdate: updateAccountType, onRemove: removeAccountType };

  const addQuickAdd = (item) => {
    setData((prev) => ({ ...prev, quickAdds: [...prev.quickAdds, { id: uid(), ...item }] }));
    pushToast("Quick add created", "success", Zap);
  };
  const updateQuickAdd = (id, patch) => setData((prev) => ({ ...prev, quickAdds: prev.quickAdds.map((q) => q.id === id ? { ...q, ...patch } : q) }));
  const removeQuickAdd = (id) => {
    setData((prev) => ({ ...prev, quickAdds: prev.quickAdds.filter((q) => q.id !== id) }));
    pushToast("Quick add removed", "danger", Trash2);
  };

  const addCategory = (type, name) => {
    if (((data.categoryGroups[type] || {}).parents || []).some((p) => p.toLowerCase() === name.toLowerCase())) {
      pushToast(`"${name}" is already a group name`, "danger", Tag);
      return false;
    }
    const exists = (data.categories[type] || []).some((c) => c.toLowerCase() === name.toLowerCase());
    setData((prev) => {
      const list = prev.categories[type] || [];
      if (list.some((c) => c.toLowerCase() === name.toLowerCase())) return prev;
      return { ...prev, categories: { ...prev.categories, [type]: [...list, name] } };
    });
    if (!exists) pushToast(`Category "${name}" added`, "success", Check);
    return true;
  };

  /* ----- category groups (parents) ----- */
  const groupNameTaken = (type, name, ignore) => {
    const lower = name.toLowerCase();
    if (ignore && ignore.toLowerCase() === lower) return false;
    return (data.categories[type] || []).some((x) => x.toLowerCase() === lower)
      || data.categoryGroups[type].parents.some((p) => p.toLowerCase() === lower);
  };
  const addParent = (type, name) => {
    const n = (name || "").trim();
    if (!n) return false;
    if (groupNameTaken(type, n)) { pushToast(`"${n}" is already used by a category or group`, "danger", Tag); return false; }
    setData((prev) => ({ ...prev, categoryGroups: { ...prev.categoryGroups, [type]: { ...prev.categoryGroups[type], parents: [...prev.categoryGroups[type].parents, n] } } }));
    pushToast(`Group "${n}" created`, "success", Tag);
    return true;
  };
  const renameParent = (type, oldName, newName) => {
    const n = (newName || "").trim();
    if (!n || n === oldName) return;
    if (groupNameTaken(type, n, oldName)) { pushToast(`"${n}" is already used by a category or group`, "danger", Tag); return; }
    setData((prev) => {
      const g = prev.categoryGroups[type];
      const map = {};
      Object.entries(g.map).forEach(([ch, p]) => { map[ch] = p === oldName ? n : p; });
      const parents = g.parents.map((p) => p === oldName ? n : p);
      let budgets = prev.budgets;
      if (budgets[type] && budgets[type][oldName]) {
        const grp = { ...budgets[type] };
        grp[n] = { ...(grp[n] || {}), ...grp[oldName] };
        delete grp[oldName];
        budgets = { ...budgets, [type]: grp };
      }
      let categoryColors = prev.categoryColors || {};
      if (categoryColors[oldName] != null) {
        categoryColors = { ...categoryColors, [n]: categoryColors[oldName] };
        delete categoryColors[oldName];
      }
      return { ...prev, categoryGroups: { ...prev.categoryGroups, [type]: { parents, map } }, budgets, categoryColors };
    });
    pushToast(`Renamed group "${oldName}" to "${n}"`, "success", Pencil);
  };
  const deleteParent = (type, name) => {
    setData((prev) => {
      const g = prev.categoryGroups[type];
      const map = {};
      Object.entries(g.map).forEach(([ch, p]) => { if (p !== name) map[ch] = p; });
      let budgets = prev.budgets;
      if (budgets[type] && budgets[type][name]) {
        const grp = { ...budgets[type] };
        delete grp[name];
        budgets = { ...budgets, [type]: grp };
      }
      const categoryColors = { ...(prev.categoryColors || {}) };
      delete categoryColors[name];
      return { ...prev, categoryGroups: { ...prev.categoryGroups, [type]: { parents: g.parents.filter((p) => p !== name), map } }, budgets, categoryColors };
    });
    pushToast(`Group "${name}" removed — its categories are ungrouped`, "danger", Trash2);
  };
  const setCategoryParent = (type, category, parent) => {
    setData((prev) => {
      const g = prev.categoryGroups[type];
      const map = { ...g.map };
      if (parent) map[category] = parent; else delete map[category];
      return { ...prev, categoryGroups: { ...prev.categoryGroups, [type]: { ...g, map } } };
    });
  };
  const applyGroupSuggestions = (suggestions) => {
    setData((prev) => {
      const next = { expense: { parents: [...prev.categoryGroups.expense.parents], map: { ...prev.categoryGroups.expense.map } }, income: { parents: [...prev.categoryGroups.income.parents], map: { ...prev.categoryGroups.income.map } } };
      suggestions.forEach((s) => {
        if (!next[s.type].parents.includes(s.name)) next[s.type].parents.push(s.name);
        s.members.forEach((m) => { next[s.type].map[m] = s.name; });
      });
      return { ...prev, categoryGroups: next, categoryGroupsPrompted: true };
    });
    pushToast("Category groups applied", "success", Tag);
  };
  const dismissGroupSuggestions = () => setData((prev) => ({ ...prev, categoryGroupsPrompted: true }));

  const renameCategory = (type, oldName, newName) => {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === oldName) return;
    if (data.categoryGroups[type].parents.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
      pushToast(`"${trimmed}" is already a group name`, "danger", Tag);
      return;
    }
    setData((prev) => {
      const list = [...new Set(prev.categories[type].map((c) => c === oldName ? trimmed : c))];
      const entries = prev.entries.map((e) => e.type === type && e.category === oldName ? { ...e, category: trimmed } : e);
      const recurring = prev.recurring.map((r) => r.type === type && r.category === oldName ? { ...r, category: trimmed } : r);
      const quickAdds = type === "expense" ? prev.quickAdds.map((q) => q.category === oldName ? { ...q, category: trimmed } : q) : prev.quickAdds;
      let budgets = prev.budgets;
      if (prev.budgets[type] && prev.budgets[type][oldName]) {
        const group = { ...prev.budgets[type] };
        const val = group[oldName];
        delete group[oldName];
        group[trimmed] = { ...(group[trimmed] || {}), ...val };
        budgets = { ...prev.budgets, [type]: group };
      }
      let categoryColors = prev.categoryColors;
      if (categoryColors && categoryColors[oldName] != null) {
        categoryColors = { ...categoryColors };
        categoryColors[trimmed] = categoryColors[oldName];
        delete categoryColors[oldName];
      }
      let categoryGroups = prev.categoryGroups;
      const gm = categoryGroups[type].map;
      if (gm[oldName]) {
        const map = { ...gm };
        if (!(trimmed in map)) map[trimmed] = map[oldName];
        delete map[oldName];
        categoryGroups = { ...categoryGroups, [type]: { ...categoryGroups[type], map } };
      }
      return { ...prev, categories: { ...prev.categories, [type]: list }, entries, recurring, quickAdds, budgets, categoryColors, categoryGroups };
    });
    pushToast(`Renamed "${oldName}" to "${trimmed}"`, "success", Pencil);
  };

  const deleteCategory = (type, name) => {
    if ((data.categories[type] || []).length <= 1) {
      pushToast("You need at least one category", "danger", Trash2);
      return;
    }
    setData((prev) => {
      const categoryColors = { ...(prev.categoryColors || {}) };
      delete categoryColors[name];
      let categoryGroups = prev.categoryGroups;
      if (categoryGroups[type].map[name]) {
        const map = { ...categoryGroups[type].map };
        delete map[name];
        categoryGroups = { ...categoryGroups, [type]: { ...categoryGroups[type], map } };
      }
      return { ...prev, categories: { ...prev.categories, [type]: prev.categories[type].filter((c) => c !== name) }, categoryColors, categoryGroups };
    });
    pushToast(`Category "${name}" removed`, "danger", Trash2);
  };

  const setCategoryColor = (name, hex) => {
    setData((prev) => ({ ...prev, categoryColors: { ...(prev.categoryColors || {}), [name]: hex } }));
  };

  const resetCategoryColor = (name) => {
    setData((prev) => {
      const categoryColors = { ...(prev.categoryColors || {}) };
      delete categoryColors[name];
      return { ...prev, categoryColors };
    });
  };

  const goAdd = (type) => { setPreset({ type, token: Date.now() }); setTab("add"); };

  // Handle PWA home-screen shortcuts (long-press the app icon) and any other
  // deep link that arrives as a URL param — runs once the account's data has
  // loaded, since quick-add shortcuts need to look up quickAdds by label.
  useEffect(() => {
    if (!loaded) return;
    const params = new URLSearchParams(window.location.search);
    const action = params.get("action");
    const quickaddLabel = params.get("quickadd");
    if (!action && !quickaddLabel) return;

    if (action === "addExpense") goAdd("expense");
    else if (action === "addIncome") goAdd("income");
    else if (quickaddLabel) {
      const q = data.quickAdds.find((item) => item.label.toLowerCase() === quickaddLabel.toLowerCase());
      if (q) {
        addEntry({ type: "expense", amount: q.amount, category: q.category, note: q.label, date: todayISO(), debts: null, debtsTotal: null, accountId: q.accountId || null });
      } else {
        pushToast(`No quick add named "${quickaddLabel}" — add one in Quick Add first`, "danger", Zap);
        setTab("add");
      }
    }
    window.history.replaceState(null, "", window.location.pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  const setTheme = (patch) => {
    setData((prev) => ({ ...prev, theme: { ...prev.theme, ...patch } }));
    if (patch.mode) pushToast(`${patch.mode === "dark" ? "Dark" : "Light"} mode enabled`, "success", patch.mode === "dark" ? Moon : Sun);
  };

  const setProfile = (patch) => setData((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));

  const resetAllData = () => {
    setData((prev) => ({ ...emptyData(), onboarding: prev.onboarding }));
    pushToast("All account data has been reset", "danger", Trash2);
  };

  // Recompute the shared color palette synchronously during render so every
  // child (which reads the module-level COLORS object) sees the new theme
  // the moment it renders, without needing to thread it through props.
  useMemo(() => {
    Object.assign(COLORS, buildPalette(data.theme.mode, data.theme.accent, data.theme.secondaryAccent));
    SHADOW = COLORS.shadow;
  }, [data.theme.mode, data.theme.accent, data.theme.secondaryAccent]);

  // Same trick for category colors: keep the module-level override map in
  // sync with the account's saved choices before anything renders.
  useMemo(() => {
    CATEGORY_COLOR_OVERRIDES = data.categoryColors || {};
  }, [data.categoryColors]);

  // And the category groups, so pickers and rows can show "Parent › Category".
  useMemo(() => {
    CATEGORY_GROUPS_LIVE = data.categoryGroups || EMPTY_GROUPS;
  }, [data.categoryGroups]);

  // Custom account types, same live-variable trick so every account row and
  // picker resolves them without prop threading.
  useMemo(() => {
    CUSTOM_ACCOUNT_TYPES_LIVE = data.customAccountTypes || [];
  }, [data.customAccountTypes]);

  const groupSuggestions = useMemo(
    () => (data.categoryGroupsPrompted ? [] : suggestGroups(data.categories, data.categoryGroups)),
    [data.categoryGroupsPrompted, data.categories, data.categoryGroups]
  );

  const NAV = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "accounts", label: "Accounts", icon: Landmark },
    { group: "transactions", label: "Transactions", icon: List, children: [
      { id: "add", label: "Add", icon: Plus },
      { id: "ledger", label: "Ledger", icon: List },
      { id: "debts", label: "Debts", icon: Users },
    ] },
    { group: "analysis", label: "Analysis", icon: BarChart3, children: [
      { id: "periods", label: "Periods", icon: CalendarDays },
      { id: "insights", label: "Insights", icon: BarChart3 },
      { id: "report", label: "Report", icon: FileText },
    ] },
    { group: "planning", label: "Planning", icon: PiggyBank, children: [
      { id: "budgets", label: "Budgets", icon: PiggyBank },
      { id: "recurring", label: "Recurring", icon: Repeat },
    ] },
    { id: "settings", label: "Settings", icon: Palette },
  ];

  const navBtnBase = (active) => ({
    display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap",
    padding: "9px 15px", borderRadius: 13, border: "none",
    background: active ? `linear-gradient(135deg, ${COLORS.orange}, ${COLORS.accentDeep})` : "transparent",
    color: active ? "#fff" : COLORS.muted,
    boxShadow: active ? `0 6px 14px -6px ${withAlpha(COLORS.accentDeep, "AA")}` : "none",
    fontSize: 13, fontWeight: 700, cursor: "pointer"
  });

  return (
    <div className="app-root" style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
      background: `radial-gradient(1000px 420px at 50% -180px, ${withAlpha(COLORS.orange, data.theme.mode === "dark" ? "2E" : "24")}, transparent 70%), ${COLORS.bg}`,
      backgroundRepeat: "no-repeat", color: COLORS.text, minHeight: "100vh", padding: "22px 16px 60px", boxSizing: "border-box", transition: "background-color .3s ease, color .3s ease" }}>
      <GlobalStyle />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      {tourOpen && <TourOverlay steps={TOUR_STEPS} onSetTab={setTab} onFinish={finishTour} />}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} NAV={NAV} tab={tab} setTab={setTab} profileName={data.profile.name} />
      <div style={{ maxWidth: 860, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18 }}>
          <button className="mobile-menu-btn" data-tour="menu-btn" onClick={() => setSidebarOpen(true)} aria-label="Open menu" style={{
            background: COLORS.card, border: "1px solid " + COLORS.cardBorder, borderRadius: 12, padding: 10, cursor: "pointer", color: COLORS.text, boxShadow: SHADOW
          }}>
            <Menu size={18} />
          </button>
          <div style={{ flex: 1, minWidth: 0 }}>
            {data.profile.name ? (
              <>
                <div style={{ fontSize: 11, letterSpacing: "0.14em", color: COLORS.muted, textTransform: "uppercase", marginBottom: 4, fontWeight: 700 }}>
                  {greetingWord()} · {new Date().toLocaleDateString("en-MY", { weekday: "short", day: "numeric", month: "short" })}
                </div>
                <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0, letterSpacing: "-0.02em" }}>{data.profile.name} 👋</h1>
              </>
            ) : (
              <>
                <div style={{ fontSize: 11, letterSpacing: "0.14em", color: COLORS.muted, textTransform: "uppercase", marginBottom: 4, fontWeight: 700 }}>Finance</div>
                <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0, letterSpacing: "-0.02em" }}>Personal Finance Tracker</h1>
              </>
            )}
          </div>
          <button onClick={() => setTab("settings")} aria-label="Profile and settings" title="Profile & settings" style={{
            width: 42, height: 42, borderRadius: "50%", border: "2px solid " + COLORS.card, flexShrink: 0, cursor: "pointer",
            background: `linear-gradient(135deg, ${COLORS.orange}, ${COLORS.accentDeep})`, color: "#fff", fontWeight: 800, fontSize: 16,
            boxShadow: `0 6px 16px -6px ${withAlpha(COLORS.accentDeep, "99")}`, display: "flex", alignItems: "center", justifyContent: "center"
          }}>{(data.profile.name || "?").trim().charAt(0).toUpperCase() || "?"}</button>
        </div>

        <nav ref={navRef} data-tour="nav" className="nav-top-bar" style={{
          display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 22, padding: 5, width: "fit-content", maxWidth: "100%", boxSizing: "border-box",
          background: COLORS.card, border: "1px solid " + COLORS.cardBorder, borderRadius: 18, boxShadow: SHADOW,
          position: "sticky", top: 10, zIndex: 60
        }}>
          {NAV.map((item) => item.children ? (
            <div key={item.group} style={{ position: "relative" }}>
              <button onClick={() => setOpenGroup(openGroup === item.group ? null : item.group)}
                style={navBtnBase(item.children.some((c) => c.id === tab))}>
                <item.icon size={14} /> {item.label}
                <ChevronDown size={13} style={{ transform: openGroup === item.group ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
              </button>
              {openGroup === item.group && (
                <div className="nav-dropdown" style={{ position: "absolute", top: "calc(100% + 10px)", left: 0, background: COLORS.card, border: "1px solid " + COLORS.cardBorder, borderRadius: 16, boxShadow: "0 18px 40px -16px rgba(0,0,0,0.35)", padding: 6, minWidth: 190, zIndex: 100 }}>
                  {item.children.map((c) => (
                    <button key={c.id} onClick={() => { setTab(c.id); setOpenGroup(null); }} style={{
                      display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", padding: "9px 12px", borderRadius: 9, border: "none",
                      background: tab === c.id ? COLORS.orangeLight : "transparent", color: tab === c.id ? COLORS.orangeDark : COLORS.text,
                      fontSize: 13, fontWeight: 600, cursor: "pointer", marginBottom: 2
                    }}>
                      <c.icon size={14} /> {c.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <button key={item.id} onClick={() => { setTab(item.id); setOpenGroup(null); }} style={navBtnBase(tab === item.id)}>
              <item.icon size={14} /> {item.label}
            </button>
          ))}
        </nav>


        <div key={tab} className="tab-panel">
          {tab === "dashboard" && (
            <Dashboard
              entries={data.entries}
              watchPrefs={data.dashboardPrefs || DEFAULT_DASHBOARD_PREFS}
              onSetWatchPrefs={setDashboardPrefs}
              showChecklist={!data.onboarding.checklistDismissed}
              onDismissChecklist={dismissChecklist}
              onStartTour={() => setTourOpen(true)}
              onGoTab={setTab}
              groups={data.categoryGroups}
              groupSuggestions={groupSuggestions}
              onApplyGroups={applyGroupSuggestions}
              onDismissGroups={dismissGroupSuggestions}
              budgets={data.budgets}
              masterBudgets={data.masterBudgets}
              accounts={data.accounts}
              recurring={data.recurring}
              onQuickAction={goAdd}
              onGoInsights={() => setTab("insights")}
              onGoDebts={() => setTab("debts")}
              onGoLedger={() => goLedgerFiltered(null, null)}
              onGoLedgerFiltered={goLedgerFiltered}
              onGoBudgets={() => setTab("budgets")}
              onGoRecurring={() => setTab("recurring")}
            />
          )}
          {tab === "accounts" && (
            <Accounts
              accounts={data.accounts}
              entries={data.entries}
              onAdd={addAccount}
              onUpdate={updateAccount}
              onRemove={removeAccount}
              onUpdateEntry={updateEntry}
              onRemoveEntry={removeEntry}
              onReconcile={reconcileAccount}
              accountTypeApi={accountTypeApi}
              categories={data.categories}
              onAddCategory={addCategory}
            />
          )}
          {tab === "debts" && <Debts entries={data.entries} accounts={data.accounts} onSetDebtSettled={setDebtSettled} onLogAsIncome={logDebtAsIncome} />}
          {tab === "add" && (
            <AddTransaction
              onAdd={addEntry}
              preset={preset}
              accounts={data.accounts}
              quickAdds={data.quickAdds}
              onAddQuickAdd={addQuickAdd}
              onUpdateQuickAdd={updateQuickAdd}
              onRemoveQuickAdd={removeQuickAdd}
              categories={data.categories}
              onAddCategory={addCategory}
            />
          )}
          {tab === "ledger" && <Ledger entries={data.entries} onRemove={removeEntry} onUpdate={updateEntry} onToggleBudget={toggleEntryBudget} onBulkAdd={bulkAddEntries} preset={ledgerPreset} catGroups={data.categoryGroups} categories={data.categories} accounts={data.accounts} quickAdds={data.quickAdds} onAddCategory={addCategory} />}
          {tab === "periods" && <Periods entries={reportEntries} accounts={data.accounts} />}
          {tab === "insights" && <Insights entries={reportEntries} accounts={data.accounts} groups={data.categoryGroups} />}
          {tab === "report" && (
            <Report allEntries={data.entries} accounts={data.accounts} budgets={data.budgets} masterBudgets={data.masterBudgets}
              recurring={data.recurring} groups={data.categoryGroups} onGoTab={setTab} onGoLedgerFiltered={goLedgerFiltered} onQuickAction={goAdd} />
          )}
          {tab === "budgets" && (
            <Budgets
              entries={data.entries}
              groups={data.categoryGroups}
              budgets={data.budgets}
              onSetBudget={setBudget}
              onRemoveBudget={removeBudget}
              masterBudgets={data.masterBudgets}
              onSetMasterBudget={setMasterBudget}
              onRemoveMasterBudget={removeMasterBudget}
              categories={data.categories}
              onAddCategory={addCategory}
            />
          )}
          {tab === "recurring" && (
            <Recurring
              recurring={data.recurring}
              onAdd={addRecurring}
              onUpdate={updateRecurring}
              onToggle={toggleRecurring}
              onRemove={removeRecurring}
              onRunNow={runRecurringNow}
              categories={data.categories}
              onAddCategory={addCategory}
              accounts={data.accounts}
            />
          )}
          {tab === "settings" && (
            <Settings
              theme={data.theme}
              onSetTheme={setTheme}
              profile={data.profile}
              onSetProfile={setProfile}
              categories={data.categories}
              entries={data.entries}
              onRenameCategory={renameCategory}
              onDeleteCategory={deleteCategory}
              onAddCategory={addCategory}
              onSetCategoryColor={setCategoryColor}
              onResetCategoryColor={resetCategoryColor}
              accountTypeApi={accountTypeApi}
              accounts={data.accounts}
              onStartTour={() => setTourOpen(true)}
              onShowChecklist={showChecklist}
              checklistHidden={data.onboarding.checklistDismissed}
              groupApi={{
                groups: data.categoryGroups, suggestions: groupSuggestions,
                onAddParent: addParent, onRenameParent: renameParent, onDeleteParent: deleteParent,
                onSetParent: setCategoryParent, onApply: applyGroupSuggestions, onDismiss: dismissGroupSuggestions,
              }}
              onResetAll={resetAllData}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- dashboard ---------- */

function GroupSuggestionCard({ suggestions, onApply, onDismiss }) {
  if (!suggestions || !suggestions.length) return null;
  return (
    <SectionCard title="Group your categories?" icon={<Tag size={13} />}>
      <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 12 }}>
        Parent categories bundle related ones together, so budgets and Insights can total them. Here's a suggested setup — you can change any of it later in Settings.
      </div>
      {suggestions.map((s) => (
        <div key={s.type + s.name} style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 5 }}>
            {s.name} <span style={{ fontWeight: 600, color: COLORS.mutedLight, fontSize: 11 }}>· {s.type}</span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {s.members.map((m) => (
              <span key={m} style={{ display: "flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 999, background: withAlpha(catColor(m), "22"), color: catColor(m), fontSize: 11.5, fontWeight: 600 }}>
                <span style={{ width: 6, height: 6, borderRadius: 2, background: catColor(m) }} />{m}
              </span>
            ))}
          </div>
        </div>
      ))}
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button onClick={() => onApply(suggestions)} style={{ background: COLORS.orange, color: "#fff", border: "none", borderRadius: 10, padding: "8px 14px", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>Apply groups</button>
        <button onClick={onDismiss} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 10, padding: "8px 14px", fontWeight: 700, fontSize: 12.5, cursor: "pointer", color: COLORS.muted }}>Not now</button>
      </div>
    </SectionCard>
  );
}

function Dashboard({ entries, watchPrefs, onSetWatchPrefs, showChecklist, onDismissChecklist, onStartTour, onGoTab, groups, groupSuggestions, onApplyGroups, onDismissGroups, budgets, masterBudgets, accounts, recurring, onQuickAction, onGoInsights, onGoDebts, onGoLedger, onGoLedgerFiltered, onGoBudgets, onGoRecurring }) {
  const [statScope, setStatScope] = useState("month");
  const cmk = thisMonthKey();

  const totals = useMemo(() => {
    const accountFloor = accounts.reduce((s, a) => s + a.initialBalance, 0);
    const balance = accountFloor + entries.reduce((s, e) => e.type === "transfer" ? s : s + (e.type === "income" ? e.amount : -e.amount), 0);
    const range = periodRange(statScope === "week" ? "weekly" : "monthly", new Date());
    const scoped = entries.filter((e) => e.date >= range.start && e.date <= range.end);
    const income = scoped.filter((e) => e.type === "income" && !e.adjustment).reduce((s, e) => s + e.amount, 0);
    const expense = scoped.filter((e) => e.type === "expense" && !e.adjustment).reduce((s, e) => s + e.amount, 0);
    return { balance, income, expense, net: income - expense };
  }, [entries, accounts, statScope]);

  const owedToYou = useMemo(() => {
    let total = 0, count = 0;
    const byPerson = {};
    entries.forEach((e) => (e.debts || []).forEach((d) => {
      if (d.settled) return;
      total += d.amount; count += 1;
      const key = d.name.trim().toLowerCase();
      byPerson[key] = (byPerson[key] || { name: d.name, total: 0 });
      byPerson[key].total += d.amount;
    }));
    const top = Object.values(byPerson).sort((a, b) => b.total - a.total).slice(0, 3);
    return { total, count, top };
  }, [entries]);

  const budgetUsage = useMemo(() => {
    const withMonthly = Object.entries(budgets.expense || {}).filter(([, p]) => p.monthly != null);
    if (!withMonthly.length) return null;
    // A sub-category budget under a budgeted parent already sits inside the parent's limit.
    const counted = withMonthly.filter(([c]) => {
      const par = parentOf(groups, "expense", c);
      return !(par && withMonthly.some(([x]) => x === par));
    });
    const totalLimit = counted.reduce((s, [, p]) => s + p.monthly, 0);
    const cats = new Set();
    counted.forEach(([c]) => categoryScope(groups, "expense", c).forEach((x) => cats.add(x)));
    const spent = entries.filter((e) => e.type === "expense" && !isExcludedFrom(e, "monthly") && monthKey(e.date) === cmk && cats.has(e.category)).reduce((s, e) => s + e.amount, 0);
    return { pct: totalLimit > 0 ? Math.round((spent / totalLimit) * 100) : 0, spent, totalLimit };
  }, [entries, budgets, cmk, groups]);

  const upcoming = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return recurring
      .filter((r) => r.active && !isRecurringEnded(r))
      .map((r) => {
        const next = nextRecurringDate(r, today);
        const days = Math.round((next - today) / 86400000);
        return { ...r, days, nextIso: isoOf(next) };
      })
      .filter((r) => !r.endDate || r.nextIso <= r.endDate)
      .sort((a, b) => a.days - b.days)
      .slice(0, 3);
  }, [recurring]);

  const [showAllWatch, setShowAllWatch] = useState(false);
  const budgetWatch = useMemo(() => {
    const items = [];
    const now = new Date();
    const ledgerPeriodFor = { daily: "day", weekly: "week", monthly: "month" };
    ["expense", "income"].forEach((type) => {
      Object.entries(budgets[type] || {}).forEach(([category, periods]) => {
        Object.entries(periods).forEach(([pt, lim]) => {
          const r = periodRange(pt, now);
          const spent = entries.filter((e) => e.type === type && !isExcludedFrom(e, pt) && categoryScope(groups, type, category).includes(e.category) && e.date >= r.start && e.date <= r.end).reduce((s, e) => s + e.amount, 0);
          const pct = lim > 0 ? (spent / lim) * 100 : 0;
          items.push({ label: `${category}${isParentName(groups, type, category) ? " (group)" : ""} · ${PERIOD_LABEL[pt]}`, title: category, isGroup: isParentName(groups, type, category), periodLabel: PERIOD_LABEL[pt], pct, spent, lim, ledgerPeriod: ledgerPeriodFor[pt], category, type, isGoal: type === "income" });
        });
      });
      ["daily", "weekly", "monthly"].forEach((pt) => {
        const lim = (masterBudgets[type] || {})[pt];
        if (lim == null) return;
        const r = periodRange(pt, now);
        const spent = entries.filter((e) => e.type === type && !isExcludedFrom(e, pt) && e.date >= r.start && e.date <= r.end).reduce((s, e) => s + e.amount, 0);
        const pct = lim > 0 ? (spent / lim) * 100 : 0;
        items.push({ label: type === "income" ? `Master Income · ${PERIOD_LABEL[pt]}` : `Master · ${PERIOD_LABEL[pt]}`, title: type === "income" ? "Master income goal" : "Master budget", isMaster: true, periodLabel: PERIOD_LABEL[pt], pct, spent, lim, ledgerPeriod: ledgerPeriodFor[pt], category: null, type, isGoal: type === "income" });
      });
    });
    // Every budget (and income goal) you've set shows up here, sorted by how close
    // it is to its limit — the ones actually worth watching naturally float to the top.
    return items.sort((a, b) => b.pct - a.pct);
  }, [entries, budgets, masterBudgets, groups]);

  const recent = useMemo(() => (
    [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).slice(0, 5)
  ), [entries]);

  return (
    <div>
      <HeroCard balance={totals.balance} net={totals.net} />

      <div style={{ display: "flex", justifyContent: "space-around", margin: "18px 0 20px" }}>
        <QuickAction icon={<Minus size={18} />} color={COLORS.rose} label="Add Expense" onClick={() => onQuickAction("expense")} />
        <QuickAction icon={<Plus size={18} />} color={COLORS.green} label="Add Income" onClick={() => onQuickAction("income")} />
        <QuickAction icon={<Users size={18} />} color={COLORS.blue} label="Debts" onClick={onGoDebts} />
        <QuickAction icon={<Sparkles size={18} />} color={COLORS.orange} label="Insights" onClick={onGoInsights} />
      </div>

      <div className="no-print" style={{ marginBottom: 16 }}>
        <ReportTeaser allEntries={entries} accounts={accounts} budgets={budgets} masterBudgets={masterBudgets} recurring={recurring} groups={groups} onOpen={() => onGoTab("report")} />
      </div>

      {showChecklist && (
        <>
          <GettingStartedCard entries={entries} accounts={accounts} budgets={budgets} masterBudgets={masterBudgets} recurring={recurring} groups={groups}
            onGoTab={onGoTab} onQuickAction={onQuickAction} onStartTour={onStartTour} onDismiss={onDismissChecklist} />
          <div style={{ height: 16 }} />
        </>
      )}

      {groupSuggestions && groupSuggestions.length > 0 && (
        <>
          <GroupSuggestionCard suggestions={groupSuggestions} onApply={onApplyGroups} onDismiss={onDismissGroups} />
          <div style={{ height: 16 }} />
        </>
      )}

      {owedToYou.count > 0 && (
        <>
          <SectionCard title="Owed to You" icon={<Users size={13} />}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 10 }}>
              <div className="mono" style={{ fontSize: 22, fontWeight: 800, color: COLORS.green }}>{fmt(owedToYou.total)}</div>
              <button onClick={onGoDebts} style={{ background: "none", border: "none", color: COLORS.orange, fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>
                View all →
              </button>
            </div>
            {owedToYou.top.map((p, i) => (
              <div key={p.name + i} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", fontSize: 12.5 }}>
                <span style={{ color: COLORS.muted, fontWeight: 600 }}>{p.name}</span>
                <span className="mono" style={{ fontWeight: 700 }}>{fmt(p.total)}</span>
              </div>
            ))}
          </SectionCard>
          <div style={{ height: 16 }} />
        </>
      )}

      <SectionCard title={statScope === "week" ? "This Week" : "This Month"} right={
        <div style={{ display: "flex", gap: 6 }}>
          {[["week", "Week"], ["month", "Month"]].map(([id, label]) => (
            <button key={id} onClick={() => setStatScope(id)} style={{
              padding: "6px 12px", borderRadius: 999, border: "1px solid " + (statScope === id ? COLORS.orange : COLORS.border),
              background: statScope === id ? COLORS.orangeLight : COLORS.card, color: statScope === id ? COLORS.orangeDark : COLORS.muted,
              fontSize: 11.5, fontWeight: 700, cursor: "pointer"
            }}>{label}</button>
          ))}
        </div>
      }>
        <StatRow icon={<TrendingUp size={16} />} color={COLORS.green} label="Income" value={fmt(totals.income)} />
        <StatRow icon={<TrendingDown size={16} />} color={COLORS.rose} label="Expenses" value={fmt(totals.expense)} />
        <StatRow icon={<Wallet size={16} />} color={COLORS.orange} label={totals.net >= 0 ? "Saved" : "Overspent"} value={fmt(Math.abs(totals.net))} />
        {budgetUsage && (
          <StatRow icon={<Target size={16} />} color={COLORS.blue} label="Monthly Budget Used" value={`${budgetUsage.pct}%`} />
        )}
      </SectionCard>

      <div style={{ height: 16 }} />

      <SectionCard title="Budget Watch" tour="budget-watch" right={onGoBudgets && (
        <button onClick={onGoBudgets} style={{ background: "none", border: "none", color: COLORS.orange, fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>
          View all →
        </button>
      )}>
        {(() => {
          const wp = watchPrefs || DEFAULT_DASHBOARD_PREFS;
          const pillStyle = (active, accent, light) => ({
            padding: "6px 12px", borderRadius: 999, border: "1px solid " + (active ? accent : COLORS.border),
            background: active ? light : COLORS.card, color: active ? accent : COLORS.muted, fontSize: 11.5, fontWeight: 700, cursor: "pointer"
          });
          const toCustom = () => {
            const d = defaultCustomRange();
            onSetWatchPrefs({ watchMode: "custom", watchFrom: wp.watchFrom || d.from, watchTo: wp.watchTo || d.to });
          };
          return (
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginBottom: 12 }}>
              <button onClick={() => onSetWatchPrefs({ watchMode: "current" })} style={pillStyle(wp.watchMode !== "custom", COLORS.orangeDark, COLORS.orangeLight)}>Current periods</button>
              <button
                onClick={() => (wp.watchMode === "custom" ? onSetWatchPrefs({ watchPickerOpen: wp.watchPickerOpen === false }) : toCustom())}
                aria-expanded={wp.watchMode === "custom" ? wp.watchPickerOpen !== false : undefined}
                style={{ ...pillStyle(wp.watchMode === "custom", COLORS.orangeDark, COLORS.orangeLight), display: "flex", alignItems: "center", gap: 5 }}>
                Custom range
                {wp.watchMode === "custom" && (
                  <ChevronDown size={12} style={{ transform: wp.watchPickerOpen !== false ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
                )}
              </button>
              {wp.watchMode === "custom" && (
                <span style={{ display: "flex", gap: 6, marginLeft: "auto" }}>
                  {[["expense", "Expense"], ["income", "Income"]].map(([id, label]) => (
                    <button key={id} onClick={() => onSetWatchPrefs({ watchType: id })} style={pillStyle((wp.watchType || "expense") === id, COLORS.blue, COLORS.blueLight)}>{label}</button>
                  ))}
                </span>
              )}
            </div>
          );
        })()}
        {(watchPrefs && watchPrefs.watchMode === "custom") ? (() => {
          const t = watchPrefs.watchType === "income" ? "income" : "expense";
          const grp = (budgets && budgets[t]) || {};
          return (
            <BudgetRangeView entries={entries} groups={groups} budgetType={t} isIncome={t === "income"} maxRows={5}
              budgetedNames={new Set(Object.keys(grp).filter((k) => Object.keys(grp[k]).length > 0))}
              from={watchPrefs.watchFrom} to={watchPrefs.watchTo}
              onRangeChange={(r) => onSetWatchPrefs({ watchFrom: r.from, watchTo: r.to })}
              pickerOpen={watchPrefs.watchPickerOpen !== false}
              onTogglePicker={() => onSetWatchPrefs({ watchPickerOpen: watchPrefs.watchPickerOpen === false })} />
          );
        })() : budgetWatch.length === 0 ? (
          <EmptyNote>No budgets set yet — set one in the Budgets tab.</EmptyNote>
        ) : (() => {
          const WATCH_LIMIT = 5;
          const shown = showAllWatch ? budgetWatch : budgetWatch.slice(0, WATCH_LIMIT);
          const statusOf = (b) => budgetStatus(b.lim, b.spent, b.isGoal);
          const overCount = budgetWatch.filter((b) => !b.isGoal && statusOf(b) === "over").length;
          const nearCount = budgetWatch.filter((b) => !b.isGoal && statusOf(b) === "near").length;
          const reachedCount = budgetWatch.filter((b) => b.isGoal && statusOf(b) === "reached").length;
          const chips = [
            overCount > 0 && { text: `${overCount} over`, color: COLORS.rose },
            nearCount > 0 && { text: `${nearCount} near limit`, color: COLORS.amber },
            reachedCount > 0 && { text: `${reachedCount} goal${reachedCount === 1 ? "" : "s"} reached`, color: COLORS.green },
          ].filter(Boolean);
          const allClear = chips.length === 0;
          return (
            <div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                {allClear ? (
                  <span style={{ padding: "4px 10px", borderRadius: 999, background: withAlpha(COLORS.green, "1F"), color: COLORS.green, fontSize: 11.5, fontWeight: 700 }}>All on track</span>
                ) : chips.map((ch) => (
                  <span key={ch.text} style={{ padding: "4px 10px", borderRadius: 999, background: withAlpha(ch.color, "1F"), color: ch.color, fontSize: 11.5, fontWeight: 700 }}>{ch.text}</span>
                ))}
              </div>
              <div style={{ display: "grid", gap: 8 }}>
                {shown.map((b, i) => {
                  const status = statusOf(b);
                  const color = budgetStatusColor(status);
                  const remaining = b.lim - b.spent;
                  const note = b.isGoal
                    ? (remaining <= 0 ? `Goal reached · +${fmt(-remaining)} over` : `${fmt(remaining)} to go`)
                    : (remaining < 0 ? `Over by ${fmt(-remaining)}` : `${fmt(remaining)} left`);
                  const noteColor = b.isGoal ? (remaining <= 0 ? COLORS.green : COLORS.muted) : (remaining < 0 ? COLORS.rose : COLORS.muted);
                  return (
                    <div key={b.label + b.type + i}
                      onClick={() => onGoLedgerFiltered && onGoLedgerFiltered(b.ledgerPeriod, b.category, b.isGoal ? b.type : undefined)}
                      style={{
                        display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 14, background: COLORS.bg,
                        border: "1px solid " + (status === "over" ? withAlpha(COLORS.rose, "55") : COLORS.border),
                        cursor: onGoLedgerFiltered ? "pointer" : "default"
                      }}>
                      <BudgetRing pct={b.pct} color={color} size={46} stroke={5} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                          {b.category && <span style={{ width: 8, height: 8, borderRadius: 2, background: catColor(b.category), flexShrink: 0 }} />}
                          <span style={{ fontSize: 13.5, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
                          <span style={{ fontSize: 10.5, fontWeight: 700, padding: "1px 7px", borderRadius: 999, background: COLORS.card, color: COLORS.muted, border: "1px solid " + COLORS.border, flexShrink: 0 }}>{b.periodLabel}</span>
                          {b.isGroup && <span style={{ fontSize: 10.5, color: COLORS.mutedLight, fontWeight: 600, flexShrink: 0 }}>group</span>}
                        </div>
                        <div style={{ height: 4, borderRadius: 3, background: COLORS.border, overflow: "hidden", margin: "7px 0 5px" }}>
                          <div style={{ height: "100%", width: `${Math.min(100, b.pct)}%`, background: color, borderRadius: 3 }} />
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "2px 8px", flexWrap: "wrap" }}>
                          <span className="mono" style={{ fontSize: 11.5, color: COLORS.muted, whiteSpace: "nowrap" }}>{fmt(b.spent)} <span style={{ color: COLORS.mutedLight }}>/ {fmt(b.lim)}</span></span>
                          <span style={{ fontSize: 11.5, fontWeight: 700, color: noteColor, whiteSpace: "nowrap" }}>{note}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {budgetWatch.length > WATCH_LIMIT && (
                <button onClick={() => setShowAllWatch((v) => !v)} style={{
                  marginTop: 10, width: "100%", background: "none", border: "1px dashed " + COLORS.border, borderRadius: 999,
                  padding: "7px 12px", fontSize: 12, fontWeight: 700, color: COLORS.muted, cursor: "pointer"
                }}>
                  {showAllWatch ? "Show fewer" : `Show all ${budgetWatch.length}`}
                </button>
              )}
            </div>
          );
        })()}
      </SectionCard>

      <div style={{ height: 16 }} />

      <SectionCard title="Upcoming Recurring" right={onGoRecurring && (
        <button onClick={onGoRecurring} style={{ background: "none", border: "none", color: COLORS.orange, fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>
          View all →
        </button>
      )}>
        {upcoming.length === 0 && <EmptyNote>No active recurring transactions.</EmptyNote>}
        {upcoming.map((r, i) => (
          <div key={r.id} onClick={onGoRecurring} style={{
            display: "flex", alignItems: "center", gap: 10, padding: "9px 2px", borderBottom: i === upcoming.length - 1 ? "none" : "1px solid " + COLORS.border,
            cursor: onGoRecurring ? "pointer" : "default"
          }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: catColor(r.category) }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</div>
              <div style={{ fontSize: 11, color: COLORS.muted }}>{r.days === 0 ? "Due today" : r.days === 1 ? "Due tomorrow" : `In ${r.days} days`}</div>
            </div>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: r.type === "income" ? COLORS.green : COLORS.text }}>
              {r.type === "income" ? "+" : "−"}{fmt(r.amount)}
            </div>
          </div>
        ))}
      </SectionCard>

      <div style={{ height: 16 }} />

      <SectionCard title="Recent Transactions" right={onGoLedger && (
        <button onClick={onGoLedger} style={{ background: "none", border: "none", color: COLORS.orange, fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>
          View all →
        </button>
      )}>
        {recent.length === 0 && <EmptyNote>No transactions yet — add your first one above.</EmptyNote>}
        {recent.map((e, i) => <TxRow key={e.id} e={e} last={i === recent.length - 1} accounts={accounts} />)}
      </SectionCard>
    </div>
  );
}

function useCountUp(target, duration = 600) {
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);
  const firstRef = useRef(true);

  useEffect(() => {
    if (firstRef.current) { firstRef.current = false; prevRef.current = target; setDisplay(target); return; }
    const start = prevRef.current;
    const end = target;
    if (start === end) return;
    const startTime = performance.now();
    let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(start + (end - start) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
      else { prevRef.current = end; setDisplay(end); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return display;
}

const HERO_WAVE_PATH = (() => {
  let d = "M0,30 ";
  for (let i = 0; i < 8; i++) {
    const o = i * 200;
    d += `C${50 + o},10 ${50 + o},50 ${100 + o},30 C${150 + o},10 ${150 + o},50 ${200 + o},30 `;
  }
  d += "L1600,60 L0,60 Z";
  return d;
})();

function HeroCard({ balance, net }) {
  const positive = net >= 0;
  const animatedBalance = useCountUp(balance, 700);
  return (
    <div data-tour="hero" style={{
      background: `radial-gradient(120% 140% at 0% 0%, ${shade(COLORS.orange, 0.18)} 0%, transparent 55%), radial-gradient(90% 120% at 100% 100%, ${shade(COLORS.orange, -0.4)} 0%, transparent 60%), linear-gradient(135deg, ${COLORS.orange}, ${COLORS.accentDeep})`,
      borderRadius: 26, padding: "24px 24px 34px", color: "#fff", position: "relative", overflow: "hidden",
      boxShadow: `0 22px 44px -22px ${withAlpha(COLORS.accentDeep, "CC")}, inset 0 1px 0 rgba(255,255,255,0.18)`
    }}>
      <div aria-hidden="true" style={{ position: "absolute", width: 220, height: 220, borderRadius: "50%", right: -70, top: -110, background: "rgba(255,255,255,0.10)" }} />
      <div aria-hidden="true" style={{ position: "absolute", width: 120, height: 120, borderRadius: "50%", right: 60, top: -70, background: "rgba(255,255,255,0.07)" }} />
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, fontWeight: 700, opacity: 0.95 }}>
        <span style={{ width: 26, height: 26, borderRadius: 9, background: "rgba(255,255,255,0.18)", display: "flex", alignItems: "center", justifyContent: "center" }}><Wallet size={14} /></span>
        Total Balance
      </div>
      <div className="mono" style={{ position: "relative", fontSize: 36, fontWeight: 800, margin: "10px 0 14px", letterSpacing: "-0.02em", textShadow: "0 2px 10px rgba(0,0,0,0.12)" }}>{fmt(animatedBalance)}</div>
      <div style={{
        position: "relative", display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 700,
        background: "rgba(255,255,255,0.18)", border: "1px solid rgba(255,255,255,0.22)", padding: "5px 11px", borderRadius: 999,
        backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)"
      }}>
        {positive ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
        {positive ? "+" : "−"}{fmt(Math.abs(net))} this month
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, width: "100%", height: 46, overflow: "hidden", opacity: 0.22 }}>
        <svg viewBox="0 0 1600 60" preserveAspectRatio="none" className="hero-wave" style={{ width: "200%", height: "100%", display: "block" }}>
          <path d={HERO_WAVE_PATH} fill="#ffffff" />
        </svg>
      </div>
    </div>
  );
}

function QuickAction({ icon, color, label, onClick }) {
  return (
    <button onClick={onClick} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 7, background: "none", border: "none", cursor: "pointer" }}>
      <span style={{
        width: 54, height: 54, borderRadius: 18, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
        background: `linear-gradient(145deg, ${shade(color, 0.12)}, ${shade(color, -0.12)})`,
        boxShadow: `0 10px 20px -10px ${withAlpha(color, "B3")}, inset 0 1px 0 rgba(255,255,255,0.25)`
      }}>{icon}</span>
      <span style={{ fontSize: 12, fontWeight: 700, color: COLORS.text }}>{label}</span>
    </button>
  );
}

/* ---------- accounts ---------- */

function AccountDetail({ account, entries, accounts, balance, onBack, onUpdateEntry, onRemoveEntry, onReconcile, categories, onAddCategory }) {
  const [editingId, setEditingId] = useState(null);

  const related = useMemo(() => (
    entries
      .filter((e) => e.type === "transfer" ? (e.fromAccountId === account.id || e.toAccountId === account.id) : e.accountId === account.id)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
  ), [entries, account.id]);

  const groups = useMemo(() => {
    const map = new Map();
    related.forEach((e) => {
      if (!map.has(e.date)) map.set(e.date, []);
      map.get(e.date).push(e);
    });
    return [...map.entries()];
  }, [related]);

  const totals = useMemo(() => {
    let inFlow = 0, outFlow = 0;
    related.forEach((e) => {
      if (e.type === "transfer") {
        if (e.toAccountId === account.id) inFlow += e.amount; else outFlow += e.amount;
      } else if (e.type === "income") inFlow += e.amount; else outFlow += e.amount;
    });
    return { inFlow, outFlow };
  }, [related, account.id]);

  const typeInfo = accountTypeInfo(account.type);
  const Icon = typeInfo.icon;

  return (
    <div>
      <button onClick={onBack} style={{
        display: "flex", alignItems: "center", gap: 6, background: "none", border: "none",
        color: COLORS.muted, fontSize: 12.5, fontWeight: 700, cursor: "pointer", padding: 0, marginBottom: 14
      }}>
        <ChevronLeft size={15} /> All Accounts
      </button>

      <SectionCard>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <span style={{ width: 44, height: 44, minWidth: 44, borderRadius: "50%", background: typeInfo.color + "22", color: typeInfo.color, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon size={20} />
          </span>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800 }}>{account.name}</div>
            <div style={{ fontSize: 12, color: COLORS.muted }}>{account.customType || typeInfo.label}</div>
          </div>
        </div>
        <div className="mono" style={{ fontSize: 28, fontWeight: 800, marginBottom: 12 }}>{fmt(balance)}</div>
        <div style={{ display: "flex", gap: 16 }}>
          <div>
            <div style={{ fontSize: 10.5, color: COLORS.mutedLight, textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 700 }}>In</div>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: COLORS.green }}>{fmt(totals.inFlow)}</div>
          </div>
          <div>
            <div style={{ fontSize: 10.5, color: COLORS.mutedLight, textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 700 }}>Out</div>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700 }}>{fmt(totals.outFlow)}</div>
          </div>
        </div>
      </SectionCard>

      <div style={{ height: 16 }} />

      <ReconcilePanel account={account} balance={balance} related={related} onReconcile={onReconcile} />

      <div style={{ height: 16 }} />

      <SectionCard title={`Transactions (${related.length})`}>
        {related.length === 0 && <EmptyNote>No transactions for this account yet.</EmptyNote>}
        {groups.map(([date, items], gi) => (
          <div key={date} style={{ marginBottom: gi === groups.length - 1 ? 0 : 6 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: COLORS.muted, padding: "10px 2px 4px" }}>{relDateLabel(date)}</div>
            {items.map((e, i) => editingId === e.id ? (
              <EditEntryForm key={e.id} entry={e} categories={categories} accounts={accounts} onAddCategory={onAddCategory}
                onSave={(patch) => { onUpdateEntry(e.id, patch); setEditingId(null); }}
                onCancel={() => setEditingId(null)} />
            ) : (
              <TxRow key={e.id} e={e} last={i === items.length - 1} onRemove={onRemoveEntry} onEdit={() => setEditingId(e.id)} hideDate accounts={accounts} />
            ))}
          </div>
        ))}
      </SectionCard>
    </div>
  );
}

function ReconcilePanel({ account, balance, related, onReconcile }) {
  const [open, setOpen] = useState(false);
  const [actual, setActual] = useState("");
  const [note, setNote] = useState("");

  const actualNum = parseFloat(actual);
  const hasActual = actual !== "" && !isNaN(actualNum);
  const diff = hasActual ? Math.round((actualNum - balance) * 100) / 100 : 0;

  // Entries that look like the same purchase logged twice (same day, amount, note).
  const dupKeys = useMemo(() => {
    const seen = {}, dups = new Set();
    related.forEach((e) => {
      if (e.type === "transfer" || e.adjustment) return;
      const k = [e.date, e.type, e.amount, (e.note || "").trim().toLowerCase()].join("|");
      if (seen[k]) dups.add(k); else seen[k] = true;
    });
    return dups;
  }, [related]);
  const dupKeyOf = (e) => [e.date, e.type, e.amount, (e.note || "").trim().toLowerCase()].join("|");

  const recent = related.filter((e) => !e.adjustment).slice(0, 8);

  const close = () => { setOpen(false); setActual(""); setNote(""); };
  const apply = () => {
    if (!hasActual || diff === 0) return;
    onReconcile(account.id, diff, note);
    close();
  };

  return (
    <SectionCard title="Reconcile Balance" right={!open && (
      <button onClick={() => setOpen(true)} style={{ background: COLORS.orangeLight, color: COLORS.orangeDark, border: "none", borderRadius: 999, padding: "6px 12px", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>
        Balance doesn't match?
      </button>
    )}>
      {!open ? (
        <div style={{ fontSize: 12, color: COLORS.muted }}>
          If this doesn't match what your bank or wallet shows, compare them here and fix the gap without losing any history.
        </div>
      ) : (
        <div>
          <FieldLabel>Actual balance right now (RM)</FieldLabel>
          <MoneyInput allowNegative value={actual} onChange={setActual}
            style={{ width: "100%", boxSizing: "border-box", marginBottom: 10 }} />

          {hasActual && (
            <div style={{ background: COLORS.bg, border: "1px solid " + COLORS.border, borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 3 }}>
                <span style={{ color: COLORS.muted }}>App shows</span><span className="mono" style={{ fontWeight: 700 }}>{fmt(balance)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 3 }}>
                <span style={{ color: COLORS.muted }}>Actual</span><span className="mono" style={{ fontWeight: 700 }}>{fmt(actualNum)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 800, color: diff === 0 ? COLORS.green : COLORS.rose }}>
                <span>Difference</span>
                <span className="mono">{diff === 0 ? "Matches" : (diff > 0 ? "+" : "−") + fmt(Math.abs(diff))}</span>
              </div>
            </div>
          )}

          {hasActual && diff !== 0 && (
            <>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Check these first</div>
              <div style={{ fontSize: 11.5, color: COLORS.muted, marginBottom: 8 }}>
                Most gaps come from a cash or card purchase you forgot to log, the same transaction entered twice (e.g. imported and added by hand), or something logged against the wrong account. Your latest entries here:
              </div>
              <div style={{ background: COLORS.bg, borderRadius: 10, padding: recent.length ? "4px 10px" : "8px 10px", marginBottom: 12 }}>
                {recent.length === 0 ? (
                  <div style={{ fontSize: 11, color: COLORS.mutedLight }}>No transactions on this account yet.</div>
                ) : recent.map((e, i) => (
                  <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5, padding: "5px 0", borderBottom: i < recent.length - 1 ? "1px solid " + COLORS.border : "none" }}>
                    <span style={{ color: COLORS.muted, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {relDateLabel(e.date)} · {e.note || e.category}
                      {e.type !== "transfer" && dupKeys.has(dupKeyOf(e)) && <span style={{ color: COLORS.amber, fontWeight: 700 }}> · possible duplicate</span>}
                    </span>
                    <span className="mono" style={{ flexShrink: 0, marginLeft: 8, color: e.type === "income" || (e.type === "transfer" && e.toAccountId === account.id) ? COLORS.green : COLORS.text }}>
                      {e.type === "income" || (e.type === "transfer" && e.toAccountId === account.id) ? "+" : "−"}{fmt(e.amount)}
                    </span>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 11.5, color: COLORS.mutedLight, marginBottom: 12 }}>
                Fix or delete entries in the Transactions list below, then reconcile again. If everything is right and the gap is real, adjust it:
              </div>
              <input type="text" placeholder="Note (optional), e.g. Missing cash spend" value={note} onChange={(e) => setNote(e.target.value)}
                style={{ width: "100%", boxSizing: "border-box", marginBottom: 10 }} />
              <div style={{ fontSize: 11, color: COLORS.mutedLight, marginBottom: 10 }}>
                This logs a dated "Balance adjustment" of {diff > 0 ? "+" : "−"}{fmt(Math.abs(diff))}. It changes this account's balance only — it won't count in your income, expenses, reports or budgets.
              </div>
            </>
          )}

          <div style={{ display: "flex", gap: 6 }}>
            {hasActual && diff !== 0 && (
              <button onClick={apply} style={{ background: COLORS.orange, color: "#fff", border: "none", borderRadius: 8, padding: "7px 14px", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>
                Adjust by {diff > 0 ? "+" : "−"}{fmt(Math.abs(diff))}
              </button>
            )}
            <button onClick={close} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, padding: "7px 14px", fontSize: 12.5, fontWeight: 700, cursor: "pointer", color: COLORS.muted }}>
              {hasActual && diff === 0 ? "Done" : "Cancel"}
            </button>
          </div>
        </div>
      )}
    </SectionCard>
  );
}

function Accounts({ accounts, entries, onAdd, onUpdate, onRemove, onUpdateEntry, onRemoveEntry, onReconcile, accountTypeApi, categories, onAddCategory }) {
  const [form, setForm] = useState({ name: "", type: "bank", customType: "", initialBalance: "" });
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const balanceFor = (accountId) => {
    const acc = accounts.find((a) => a.id === accountId);
    if (!acc) return 0;
    let net = 0;
    entries.forEach((e) => {
      if (e.type === "transfer") {
        if (e.fromAccountId === accountId) net -= e.amount;
        if (e.toAccountId === accountId) net += e.amount;
      } else if (e.accountId === accountId) {
        net += e.type === "income" ? e.amount : -e.amount;
      }
    });
    return acc.initialBalance + net;
  };

  useEffect(() => {
    if (selectedId && !accounts.find((a) => a.id === selectedId)) setSelectedId(null);
  }, [selectedId, accounts]);

  const unassignedNet = useMemo(() => (
    entries.filter((e) => e.type !== "transfer" && !e.accountId).reduce((s, e) => s + (e.type === "income" ? e.amount : -e.amount), 0)
  ), [entries]);

  const totalAcrossAccounts = accounts.reduce((s, a) => s + balanceFor(a.id), 0) + unassignedNet;

  const submit = () => {
    if (!form.name.trim()) { setError("Give the account a name."); return; }
    setError("");
    onAdd({
      name: form.name.trim(), type: form.type,
      customType: form.type === "other" ? form.customType.trim() : "",
      initialBalance: parseFloat(form.initialBalance) || 0
    });
    setForm({ name: "", type: form.type, customType: "", initialBalance: "" });
  };

  const selectedAccount = selectedId ? accounts.find((a) => a.id === selectedId) : null;
  if (selectedAccount) {
    return (
      <AccountDetail
        account={selectedAccount}
        entries={entries}
        accounts={accounts}
        balance={balanceFor(selectedId)}
        onBack={() => setSelectedId(null)}
        onUpdateEntry={onUpdateEntry}
        onRemoveEntry={onRemoveEntry}
        onReconcile={onReconcile}
        categories={categories}
        onAddCategory={onAddCategory}
      />
    );
  }

  return (
    <div>
      <SectionCard title="Total Across Accounts">
        <div className="mono" style={{ fontSize: 28, fontWeight: 800 }}>{fmt(totalAcrossAccounts)}</div>
        <div style={{ fontSize: 12, color: COLORS.muted, marginTop: 4 }}>
          {accounts.length} account{accounts.length !== 1 ? "s" : ""}
          {unassignedNet !== 0 ? ` · ${fmt(unassignedNet)} from unassigned transactions` : ""}
        </div>
      </SectionCard>

      <div style={{ height: 16 }} />

      <SectionCard title="Add an Account" tour="accounts-add">
        <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 14 }}>
          Set up your bank, e-wallet, or cash on hand with a starting balance — new transactions can then be tagged to it.
        </div>
        <div className="mgrid-1" style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr auto", gap: 10, alignItems: "end" }}>
          <div>
            <FieldLabel>Account Name</FieldLabel>
            <input type="text" placeholder="e.g. Maybank Savings" value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} style={{ width: "100%", boxSizing: "border-box" }} />
          </div>
          <div>
            <FieldLabel>Type</FieldLabel>
            <AccountTypeSelect value={form.type} onChange={(id) => setForm((f) => ({ ...f, type: id }))} api={accountTypeApi} />
          </div>
          <div>
            <FieldLabel>Initial Balance (RM)</FieldLabel>
            <MoneyInput allowNegative value={form.initialBalance}
              onChange={(v) => setForm((f) => ({ ...f, initialBalance: v }))} style={{ width: "100%", boxSizing: "border-box" }} />
          </div>
          <button onClick={submit} style={{
            background: COLORS.orange, color: "#fff", border: "none", borderRadius: 10,
            padding: "9px 16px", fontWeight: 700, fontSize: 13.5, cursor: "pointer", height: 39
          }}>Add</button>
        </div>
        {form.type === "other" && (
          <input type="text" placeholder="Custom type label (optional), e.g. Crypto Wallet" value={form.customType}
            onChange={(e) => setForm((f) => ({ ...f, customType: e.target.value }))} style={{ width: "100%", boxSizing: "border-box", marginTop: 10 }} />
        )}
        {error && <div style={{ color: COLORS.rose, fontSize: 12.5, marginTop: 10, fontWeight: 600 }}>{error}</div>}
      </SectionCard>

      <div style={{ height: 16 }} />

      <SectionCard title="Your Accounts">
        {accounts.length === 0 && <EmptyNote>No accounts yet. Add your bank, e-wallet, or cash on hand above to start tracking real balances.</EmptyNote>}
        {accounts.map((a, i) => (
          <AccountRow key={a.id} account={a} accountTypeApi={accountTypeApi} balance={balanceFor(a.id)} onUpdate={onUpdate} onRemove={onRemove} onView={setSelectedId} isLast={i === accounts.length - 1} />
        ))}
      </SectionCard>
    </div>
  );
}

function AccountRow({ account, accountTypeApi, balance, onUpdate, onRemove, onView, isLast }) {
  const narrow = useIsNarrow();
  const [actionsOpen, setActionsOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(account.name);
  const [type, setType] = useState(account.type);
  const [customType, setCustomType] = useState(account.customType || "");

  useEffect(() => {
    setName(account.name); setType(account.type); setCustomType(account.customType || "");
  }, [account]);

  const typeInfo = accountTypeInfo(type);
  const Icon = typeInfo.icon;
  const delta = balance - account.initialBalance;

  const save = () => {
    if (!name.trim()) return;
    onUpdate(account.id, { name: name.trim(), type, customType: type === "other" ? customType.trim() : "" });
    setEditing(false);
  };

  if (editing) {
    return (
      <div style={{ padding: "12px 2px", borderBottom: isLast ? "none" : "1px solid " + COLORS.border }}>
        <div className="grid-fill" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) minmax(0, 1fr)", gap: 8, marginBottom: 8 }}>
          <input value={name} onChange={(e) => setName(e.target.value)} style={{ fontSize: 13 }} />
          <AccountTypeSelect value={type} onChange={setType} compact api={accountTypeApi} />
        </div>
        {type === "other" && (
          <input placeholder="Custom type label (optional)" value={customType} onChange={(e) => setCustomType(e.target.value)}
            style={{ width: "100%", boxSizing: "border-box", marginBottom: 8, fontSize: 13 }} />
        )}
        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={save} style={{ background: COLORS.orange, color: "#fff", border: "none", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
            <Check size={12} /> Save
          </button>
          <button onClick={() => setEditing(false)} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", color: COLORS.muted }}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  const barBtn = { display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 10, border: "1px solid " + COLORS.border, background: COLORS.card, fontSize: 12.5, fontWeight: 700, cursor: "pointer" };
  return (
    <div style={{ borderBottom: isLast ? "none" : "1px solid " + COLORS.border }}>
      <div style={{ display: "flex", alignItems: "center", gap: narrow ? 8 : 12, padding: "12px 2px" }}>
        <div onClick={() => onView(account.id)} style={{ display: "flex", alignItems: "center", gap: narrow ? 10 : 12, flex: 1, minWidth: 0, cursor: "pointer" }}>
          <span style={{ width: 38, height: 38, minWidth: 38, borderRadius: "50%", background: typeInfo.color + "22", color: typeInfo.color, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon size={17} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{account.name}</div>
            <div style={{ fontSize: 11, color: COLORS.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {account.customType || typeInfo.label}{narrow ? "" : ` · Started at ${fmt(account.initialBalance)}`}
            </div>
          </div>
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <div className="mono" style={{ fontSize: 14, fontWeight: 800, whiteSpace: "nowrap" }}>{fmt(balance)}</div>
            {delta !== 0 && (
              <div className="mono" style={{ fontSize: 11, fontWeight: 700, whiteSpace: "nowrap", color: delta >= 0 ? COLORS.green : COLORS.rose }}>
                {delta >= 0 ? "+" : "−"}{fmt(Math.abs(delta))}
              </div>
            )}
          </div>
          {!narrow && <ChevronRight size={16} style={{ color: COLORS.mutedLight, minWidth: 16 }} />}
        </div>
        {narrow ? (
          <button onClick={() => setActionsOpen((v) => !v)} aria-label="More actions" aria-expanded={actionsOpen} style={{
            background: actionsOpen ? COLORS.orangeLight : "none", border: "none", borderRadius: 8, color: actionsOpen ? COLORS.orangeDark : COLORS.muted,
            cursor: "pointer", padding: 6, display: "flex", flexShrink: 0
          }}><MoreHorizontal size={18} /></button>
        ) : (
          <>
            <button onClick={() => setEditing(true)} style={{ background: "none", border: "none", color: COLORS.mutedLight, cursor: "pointer", display: "flex" }}>
              <Pencil size={14} />
            </button>
            <button onClick={() => onRemove(account.id)} style={{ background: "none", border: "none", color: COLORS.mutedLight, cursor: "pointer", display: "flex" }}>
              <Trash2 size={14} />
            </button>
          </>
        )}
      </div>
      {narrow && actionsOpen && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "flex-end", padding: "0 2px 12px" }}>
          <span style={{ fontSize: 11.5, color: COLORS.muted, marginRight: "auto", alignSelf: "center" }}>Started at {fmt(account.initialBalance)}</span>
          <button onClick={() => { setActionsOpen(false); onView(account.id); }} style={{ ...barBtn, color: COLORS.text }}><ChevronRight size={14} /> Open</button>
          <button onClick={() => { setActionsOpen(false); setEditing(true); }} style={{ ...barBtn, color: COLORS.text }}><Pencil size={14} /> Edit</button>
          <button onClick={() => onRemove(account.id)} style={{ ...barBtn, color: COLORS.rose, borderColor: withAlpha(COLORS.rose, "55") }}><Trash2 size={14} /> Delete</button>
        </div>
      )}
    </div>
  );
}

/* ---------- add transaction ---------- */

/* ---------- debts (money owed to you) ---------- */

function DebtRow({ d, accounts, last, onSetDebtSettled, onLogAsIncome }) {
  const [picking, setPicking] = useState(false);
  const [accountId, setAccountId] = useState(accounts[0]?.id || "");

  const handleLogClick = () => {
    if (accounts.length === 0) { onLogAsIncome(d.entryId, d.id, null); return; }
    setPicking((v) => !v);
  };

  const confirm = () => {
    onLogAsIncome(d.entryId, d.id, accountId || null);
    setPicking(false);
  };

  return (
    <div style={{ borderBottom: last ? "none" : "1px solid " + COLORS.border, opacity: d.settled ? 0.55 : 1, padding: "11px 2px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</div>
          <div style={{ fontSize: 11, color: COLORS.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.entryNote} · {relDateLabel(d.entryDate)}</div>
        </div>
        <span className="mono" style={{ fontSize: 13.5, fontWeight: 700, textDecoration: d.settled ? "line-through" : "none", whiteSpace: "nowrap" }}>{fmt(d.amount)}</span>
        {!d.settled ? (
          <>
            <button onClick={handleLogClick} title="Log repayment as income" style={{ background: picking ? COLORS.greenLight : COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, color: COLORS.green, cursor: "pointer", padding: "5px 7px", display: "flex" }}>
              <TrendingUp size={13} />
            </button>
            <button onClick={() => onSetDebtSettled(d.entryId, d.id, true)} title="Mark as paid" style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, color: COLORS.muted, cursor: "pointer", padding: "5px 7px", display: "flex" }}>
              <Check size={13} />
            </button>
          </>
        ) : (
          <button onClick={() => onSetDebtSettled(d.entryId, d.id, false)} title="Mark as unpaid" style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, color: COLORS.mutedLight, cursor: "pointer", padding: "5px 7px", display: "flex" }}>
            <Power size={13} />
          </button>
        )}
      </div>
      {picking && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, background: COLORS.bg, border: "1px solid " + COLORS.border, borderRadius: 10, padding: 10 }}>
          <span style={{ fontSize: 12, color: COLORS.muted, fontWeight: 600, whiteSpace: "nowrap" }}>Deposit into</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <AccountSelect value={accountId} onChange={setAccountId} accounts={accounts} allowUnassigned compact />
          </div>
          <button onClick={confirm} style={{ background: COLORS.green, color: "#fff", border: "none", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>
            Confirm
          </button>
          <button onClick={() => setPicking(false)} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer", color: COLORS.muted }}>
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

function Debts({ entries, accounts, onSetDebtSettled, onLogAsIncome }) {
  const [filter, setFilter] = useState("outstanding");

  const allDebts = useMemo(() => {
    const list = [];
    entries.forEach((e) => {
      (e.debts || []).forEach((d) => {
        list.push({ ...d, entryId: e.id, entryNote: e.note || e.category, entryDate: e.date });
      });
    });
    return list.sort((a, b) => b.entryDate.localeCompare(a.entryDate));
  }, [entries]);

  const outstanding = allDebts.filter((d) => !d.settled);
  const settled = allDebts.filter((d) => d.settled);
  const totalOwed = outstanding.reduce((s, d) => s + d.amount, 0);
  const totalSettled = settled.reduce((s, d) => s + d.amount, 0);

  const byPerson = useMemo(() => {
    const map = {};
    outstanding.forEach((d) => {
      const key = d.name.trim().toLowerCase();
      if (!map[key]) map[key] = { name: d.name, total: 0, count: 0 };
      map[key].total += d.amount;
      map[key].count += 1;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [outstanding]);

  const filtered = filter === "all" ? allDebts : filter === "outstanding" ? outstanding : settled;

  return (
    <div>
      <SectionCard title="Owed to You">
        <div className="mono" style={{ fontSize: 28, fontWeight: 800, color: COLORS.green }}>{fmt(totalOwed)}</div>
        <div style={{ fontSize: 12, color: COLORS.muted, marginTop: 4 }}>
          {outstanding.length} outstanding IOU{outstanding.length !== 1 ? "s" : ""}
          {totalSettled > 0 ? ` · ${fmt(totalSettled)} already settled` : ""}
        </div>
      </SectionCard>

      {byPerson.length > 0 && (
        <>
          <div style={{ height: 16 }} />
          <SectionCard title="By Person">
            {byPerson.map((p, i) => (
              <div key={p.name + i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 2px", borderBottom: i === byPerson.length - 1 ? "none" : "1px solid " + COLORS.border }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ width: 32, height: 32, borderRadius: "50%", background: COLORS.orangeLight, color: COLORS.orangeDark, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800 }}>
                    {p.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: COLORS.muted }}>{p.count} unpaid IOU{p.count !== 1 ? "s" : ""}</div>
                  </div>
                </div>
                <span className="mono" style={{ fontSize: 14, fontWeight: 800 }}>{fmt(p.total)}</span>
              </div>
            ))}
          </SectionCard>
        </>
      )}

      <div style={{ height: 16 }} />

      <SectionCard title="All IOUs" right={
        <div style={{ display: "flex", gap: 6 }}>
          {[["outstanding", "Outstanding"], ["settled", "Settled"], ["all", "All"]].map(([id, label]) => (
            <button key={id} onClick={() => setFilter(id)} style={{
              padding: "6px 11px", borderRadius: 999, border: "1px solid " + (filter === id ? COLORS.orange : COLORS.border),
              background: filter === id ? COLORS.orangeLight : COLORS.card, color: filter === id ? COLORS.orangeDark : COLORS.muted,
              fontSize: 11.5, fontWeight: 700, cursor: "pointer"
            }}>{label}</button>
          ))}
        </div>
      }>
        {filtered.length === 0 && <EmptyNote>Nothing here yet. Tick "Other people owe me for this" when adding an expense to start tracking IOUs.</EmptyNote>}
        {filtered.map((d, i) => (
          <DebtRow key={d.id} d={d} accounts={accounts} last={i === filtered.length - 1} onSetDebtSettled={onSetDebtSettled} onLogAsIncome={onLogAsIncome} />
        ))}
      </SectionCard>
    </div>
  );
}

function AddTransaction({ onAdd, preset, accounts, quickAdds, onAddQuickAdd, onUpdateQuickAdd, onRemoveQuickAdd, categories, onAddCategory }) {
  const [form, setForm] = useState({ type: "expense", amount: "", category: categories.expense[0], note: "", date: todayISO(), accountId: "" });
  const [shared, setShared] = useState(false);
  const [sharedTotal, setSharedTotal] = useState("");
  const [debtors, setDebtors] = useState([]);
  const [transferFrom, setTransferFrom] = useState("");
  const [transferTo, setTransferTo] = useState("");
  const [excludeFromBudget, setExcludeFromBudget] = useState(false);
  const [excludedPeriods, setExcludedPeriods] = useState(BUDGET_PERIODS);
  const [error, setError] = useState("");
  const [editingQuickAdds, setEditingQuickAdds] = useState(false);
  const [quickEntryText, setQuickEntryText] = useState("");

  useEffect(() => {
    if (accounts.length > 0) {
      setForm((f) => f.accountId ? f : { ...f, accountId: accounts[0].id });
      setTransferFrom((v) => v || accounts[0].id);
      setTransferTo((v) => v || (accounts[1] ? accounts[1].id : ""));
    }
  }, [accounts]);

  const switchType = (type) => setForm((f) => ({ ...f, type, category: type === "expense" ? categories.expense[0] : type === "income" ? categories.income[0] : f.category }));

  useEffect(() => {
    if (preset && preset.type) switchType(preset.type);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset && preset.token]);

  const addDebtorRow = () => setDebtors((prev) => [...prev, { id: uid(), name: "", amount: "" }]);
  const updateDebtorRow = (id, patch) => setDebtors((prev) => prev.map((d) => d.id === id ? { ...d, ...patch } : d));
  const removeDebtorRow = (id) => setDebtors((prev) => prev.filter((d) => d.id !== id));

  const splitEvenly = () => {
    const total = parseFloat(sharedTotal) || 0;
    if (!debtors.length || total <= 0) return;
    // Split between everyone including you: each person owing gets an equal share,
    // and any leftover cent from rounding stays in your share (total - what's owed).
    const each = Math.floor((total / (debtors.length + 1)) * 100) / 100;
    setDebtors((prev) => prev.map((d) => ({ ...d, amount: each.toFixed(2) })));
  };

  const debtorsSum = debtors.reduce((s, d) => s + (parseFloat(d.amount) || 0), 0);
  const totalNum = parseFloat(sharedTotal) || 0;
  const yourShare = shared ? Math.max(0, totalNum - debtorsSum) : null;
  const overAllocated = shared && debtorsSum > totalNum + 0.001;

  const submit = () => {
    let amount = parseFloat(form.amount);
    let note = form.note.trim();
    let debtsPayload = null;
    let debtsTotal = null;

    if (form.type === "transfer") {
      amount = parseFloat(form.amount);
      if (!amount || amount <= 0) { setError("Enter an amount greater than zero."); return; }
      if (!transferFrom || !transferTo) { setError("Choose both a from and to account."); return; }
      if (transferFrom === transferTo) { setError("Pick two different accounts."); return; }
      if (!form.date) { setError("Pick a date."); return; }
      setError("");
      onAdd({ type: "transfer", amount, fromAccountId: transferFrom, toAccountId: transferTo, note, date: form.date });
      setForm((f) => ({ ...f, amount: "", note: "" }));
      return;
    }

    if (shared) {
      const total = parseFloat(sharedTotal);
      if (!total || total <= 0) { setError("Enter the total cost."); return; }
      if (debtors.length === 0) { setError("Add at least one person who owes you."); return; }
      if (debtors.some((d) => !parseFloat(d.amount) || parseFloat(d.amount) <= 0)) { setError("Enter an amount owed for each person."); return; }
      if (debtorsSum > total + 0.001) { setError("The amounts owed add up to more than the total cost."); return; }
      amount = total - debtorsSum;
      debtsPayload = debtors.map((d) => ({ id: uid(), name: d.name.trim() || "Someone", amount: parseFloat(d.amount), settled: false }));
      debtsTotal = total;
    }
    if (!amount || amount <= 0) { setError("Enter an amount greater than zero."); return; }
    if (!form.date) { setError("Pick a date."); return; }
    setError("");
    onAdd({ type: form.type, amount, category: form.category, note, date: form.date, debts: debtsPayload, debtsTotal, accountId: form.accountId || null, excludeFromBudget: form.type !== "transfer" ? excludeFromBudget : false, excludedPeriods: form.type !== "transfer" && excludeFromBudget && excludedPeriods.length < BUDGET_PERIODS.length ? excludedPeriods : undefined });
    setForm((f) => ({ ...f, amount: "", note: "" }));
    setShared(false); setSharedTotal(""); setDebtors([]); setExcludeFromBudget(false); setExcludedPeriods(BUDGET_PERIODS);
  };

  const quickAdd = (q) => onAdd({ type: "expense", amount: q.amount, category: q.category, note: q.label, date: form.date || todayISO(), debts: null, debtsTotal: null, accountId: q.accountId || null });

  const submitQuickEntry = () => {
    const parsed = parseQuickEntry(quickEntryText, categories, quickAdds);
    if (!parsed) return;
    onAdd({
      type: parsed.type, amount: parsed.amount, category: parsed.category, note: parsed.note,
      date: form.date || todayISO(), debts: null, debtsTotal: null,
      accountId: parsed.accountId || form.accountId || null,
      excludeFromBudget: false,
    });
    setQuickEntryText("");
  };

  const quickEntryPreview = quickEntryText.trim() ? parseQuickEntry(quickEntryText, categories, quickAdds) : null;

  return (
    <div>
      <SectionCard title="Quick Entry" icon={<Sparkles size={13} />}>
        <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 10 }}>
          Type an amount and a word or two, then hit Enter — e.g. "20 lunch", "grab 12", or "+500 salary" for income.
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            type="text"
            placeholder="e.g. 20 lunch"
            value={quickEntryText}
            onChange={(e) => setQuickEntryText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && quickEntryPreview) submitQuickEntry(); }}
            style={{ flex: 1, minWidth: 0 }}
          />
          <button onClick={submitQuickEntry} disabled={!quickEntryPreview} style={{
            display: "flex", alignItems: "center", gap: 6, background: quickEntryPreview ? COLORS.orange : COLORS.border,
            color: "#fff", border: "none", borderRadius: 10, padding: "0 16px", fontWeight: 700, fontSize: 13.5,
            cursor: quickEntryPreview ? "pointer" : "not-allowed"
          }}>
            <Plus size={16} /> Add
          </button>
        </div>
        {quickEntryPreview && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 10, fontSize: 12.5 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: catColor(quickEntryPreview.category) }} />
            <span style={{ color: COLORS.muted }}>
              Will log as <strong style={{ color: COLORS.text }}>{quickEntryPreview.type === "income" ? "income" : "expense"}</strong> ·{" "}
              <strong style={{ color: COLORS.text }}>{fmt(quickEntryPreview.amount)}</strong> ·{" "}
              <strong style={{ color: COLORS.text }}>{quickEntryPreview.category}</strong>
              {quickEntryPreview.note && quickEntryPreview.note !== quickEntryPreview.category ? ` · "${quickEntryPreview.note}"` : ""}
            </span>
          </div>
        )}
      </SectionCard>

      <div style={{ height: 16 }} />

      <SectionCard title="Quick Add" icon={<Zap size={13} />} right={
        <button onClick={() => setEditingQuickAdds((v) => !v)} style={{ background: "none", border: "none", color: COLORS.orange, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
          {editingQuickAdds ? "Done" : "Edit"}
        </button>
      }>
        {editingQuickAdds ? (
          <QuickAddEditor quickAdds={quickAdds} onUpdate={onUpdateQuickAdd} onRemove={onRemoveQuickAdd} onAdd={onAddQuickAdd} categories={categories} accounts={accounts} onAddCategory={onAddCategory} />
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {quickAdds.length === 0 && <EmptyNote>No quick adds yet — tap Edit to add one.</EmptyNote>}
            {quickAdds.map((q) => (
              <button key={q.id} onClick={() => quickAdd(q)} style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "8px 13px", borderRadius: 999, border: "1px solid " + COLORS.border, background: COLORS.bg,
                color: COLORS.text, cursor: "pointer"
              }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: catColor(q.category) }} />
                <span style={{ fontSize: 12.5, fontWeight: 700 }}>{q.label}</span>
                <span className="mono" style={{ fontSize: 11.5, color: COLORS.muted }}>{fmt(q.amount)}</span>
              </button>
            ))}
          </div>
        )}
      </SectionCard>

      <div style={{ height: 16 }} />

      <SectionCard title="New Transaction" tour="add-form">
        <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
          {["expense", "income", "transfer"].map((t) => (
            <button key={t} onClick={() => switchType(t)} style={{
              flex: 1, padding: "9px 12px", borderRadius: 10, border: "1px solid " + (form.type === t ? COLORS.orange : COLORS.border),
              background: form.type === t ? COLORS.orangeLight : COLORS.card,
              color: form.type === t ? COLORS.orangeDark : COLORS.muted,
              fontWeight: 700, fontSize: 13, cursor: "pointer", textTransform: "capitalize"
            }}>{t}</button>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
          <div>
            <FieldLabel>Amount (RM){shared ? " — your share, auto-calculated" : ""}</FieldLabel>
            <MoneyInput value={shared ? (yourShare !== null ? yourShare : "") : form.amount}
              disabled={shared}
              onChange={(v) => setForm((f) => ({ ...f, amount: v }))}
              style={{ width: "100%", boxSizing: "border-box", opacity: shared ? 0.6 : 1 }} />
          </div>
          <div>
            <FieldLabel>Date</FieldLabel>
            <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} style={{ width: "100%", boxSizing: "border-box" }} />
          </div>

          {form.type !== "transfer" && (
            <div>
              <FieldLabel>Category</FieldLabel>
              <CategorySelect value={form.category} onChange={(c) => setForm((f) => ({ ...f, category: c }))}
                options={form.type === "expense" ? categories.expense : categories.income} type={form.type} onAddCategory={onAddCategory} />
            </div>
          )}
          <div>
            <FieldLabel>Note (optional)</FieldLabel>
            <input type="text" placeholder="e.g. Lunch with team" value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} style={{ width: "100%", boxSizing: "border-box" }} />
          </div>

          {form.type === "transfer" ? (
            accounts.length >= 2 ? (
              <>
                <div>
                  <FieldLabel>From Account</FieldLabel>
                  <AccountSelect value={transferFrom} onChange={setTransferFrom} accounts={accounts} />
                </div>
                <div>
                  <FieldLabel>To Account</FieldLabel>
                  <AccountSelect value={transferTo} onChange={setTransferTo} accounts={accounts} />
                </div>
              </>
            ) : (
              <div style={{ gridColumn: "1 / -1", fontSize: 12.5, color: COLORS.mutedLight }}>
                You need at least 2 accounts set up to transfer between them — add one in the Accounts tab.
              </div>
            )
          ) : accounts.length > 0 && (
            <div style={{ gridColumn: "1 / -1" }}>
              <FieldLabel>Account</FieldLabel>
              <AccountSelect value={form.accountId} onChange={(id) => setForm((f) => ({ ...f, accountId: id }))} accounts={accounts} allowUnassigned />
            </div>
          )}
        </div>

        {form.type === "expense" && (
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: COLORS.muted, cursor: "pointer", fontWeight: 600 }}>
              <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} style={{ width: 15, height: 15, padding: 0 }} />
              <Users size={14} /> Other people owe me for this
            </label>
            {shared && (
              <div style={{ marginTop: 10, background: COLORS.bg, border: "1px solid " + COLORS.border, borderRadius: 12, padding: 12 }}>
                <FieldLabel>Total Cost (RM)</FieldLabel>
                <MoneyInput value={sharedTotal} onChange={setSharedTotal}
                  style={{ width: "100%", boxSizing: "border-box", marginBottom: 12 }} />

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                  <FieldLabel>Who owes you</FieldLabel>
                  {debtors.length > 0 && (
                    <button onClick={splitEvenly} style={{ background: "none", border: "none", color: COLORS.orange, fontSize: 11.5, fontWeight: 700, cursor: "pointer", marginBottom: 5 }}>
                      Split evenly
                    </button>
                  )}
                </div>

                {debtors.map((d) => (
                  <div key={d.id} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 1fr) auto", gap: 8, marginBottom: 8, alignItems: "center" }}>
                    <input type="text" placeholder="Name" value={d.name} onChange={(e) => updateDebtorRow(d.id, { name: e.target.value })} style={{ fontSize: 13, width: "100%", boxSizing: "border-box", minWidth: 0 }} />
                    <MoneyInput value={d.amount} onChange={(v) => updateDebtorRow(d.id, { amount: v })} style={{ fontSize: 13, width: "100%", boxSizing: "border-box", minWidth: 0 }} />
                    <button onClick={() => removeDebtorRow(d.id)} style={{ background: "none", border: "none", color: COLORS.mutedLight, cursor: "pointer", display: "flex" }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}

                <button onClick={addDebtorRow} style={{
                  background: COLORS.orangeLight, color: COLORS.orangeDark, border: "none", borderRadius: 8,
                  padding: "7px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", marginBottom: debtors.length ? 12 : 0
                }}>+ Add Person</button>

                {debtors.length > 0 && (
                  <div className="mono" style={{ fontSize: 12.5, color: overAllocated ? COLORS.rose : COLORS.muted, fontWeight: overAllocated ? 700 : 400 }}>
                    Your share <span style={{ color: overAllocated ? COLORS.rose : COLORS.text, fontWeight: 700 }}>{fmt(yourShare)}</span>
                    {" · "}Owed to you <span style={{ color: COLORS.green, fontWeight: 700 }}>{fmt(debtorsSum)}</span>
                    {overAllocated && " — exceeds total cost"}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {form.type !== "transfer" && (
          <div style={{ marginBottom: 12 }}>
            <BudgetExcludePicker checked={excludeFromBudget} periods={excludedPeriods}
              onChange={(chk, per) => { setExcludeFromBudget(chk); setExcludedPeriods(per); }}
              label={`Don't count this toward my ${form.type === "income" ? "goals" : "budgets"}`} />
          </div>
        )}

        {error && <div style={{ color: COLORS.rose, fontSize: 12.5, marginBottom: 10, fontWeight: 600 }}>{error}</div>}
        <button onClick={submit} style={{
          display: "flex", alignItems: "center", gap: 6, background: COLORS.orange, color: "#fff",
          border: "none", borderRadius: 12, padding: "10px 18px", fontWeight: 700, fontSize: 13.5, cursor: "pointer"
        }}>
          <Plus size={16} /> Add Entry
        </button>
      </SectionCard>
    </div>
  );
}

function QuickAddEditor({ quickAdds, onUpdate, onRemove, onAdd, categories, accounts, onAddCategory }) {
  return (
    <div>
      {quickAdds.map((q) => {
        const accent = catColor(q.category);
        return (
        <div key={q.id} style={{ marginBottom: 10, padding: 12, borderRadius: 12, border: "1px solid " + COLORS.border, borderLeft: `4px solid ${accent}`, background: COLORS.bg }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, marginBottom: 10 }}>
            <span style={{ width: 10, height: 10, minWidth: 10, borderRadius: "50%", background: accent, marginBottom: 11 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <FieldLabel>Label</FieldLabel>
              <input value={q.label} onChange={(e) => onUpdate(q.id, { label: e.target.value })} style={{ width: "100%", boxSizing: "border-box", fontSize: 13 }} placeholder="Label" />
            </div>
            <button onClick={() => onRemove(q.id)} style={{ background: "none", border: "none", color: COLORS.mutedLight, cursor: "pointer", display: "flex", padding: "9px 0" }}>
              <Trash2 size={15} />
            </button>
          </div>
          <div className="mgrid-2" style={{ display: "grid", gridTemplateColumns: accounts.length > 0 ? "0.8fr 1.2fr 1fr" : "0.8fr 1.2fr", gap: 8 }}>
            <div>
              <FieldLabel>Amount (RM)</FieldLabel>
              <MoneyInput value={q.amount || ""} onChange={(v) => onUpdate(q.id, { amount: parseFloat(v) || 0 })} style={{ width: "100%", boxSizing: "border-box", fontSize: 12.5 }} />
            </div>
            <div>
              <FieldLabel>Category</FieldLabel>
              <CategorySelect value={q.category} onChange={(c) => onUpdate(q.id, { category: c })} options={categories.expense} type="expense" onAddCategory={onAddCategory} />
            </div>
            {accounts.length > 0 && (
              <div className="mspan">
                <FieldLabel>Account</FieldLabel>
                <AccountSelect value={q.accountId || ""} onChange={(id) => onUpdate(q.id, { accountId: id || null })} accounts={accounts} allowUnassigned compact />
              </div>
            )}
          </div>
        </div>
        );
      })}
      <button onClick={() => onAdd({ label: "New Quick Add", amount: 0, category: categories.expense[0], accountId: null })} style={{
        background: COLORS.orangeLight, color: COLORS.orangeDark, border: "none", borderRadius: 8,
        padding: "7px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer"
      }}>+ Add Quick Add</button>
    </div>
  );
}

/* ---------- ledger ---------- */

function CsvImporter({ categories, accounts, quickAdds, onImport, onClose }) {
  const [rows, setRows] = useState([]);
  const [fileName, setFileName] = useState("");
  const [accountId, setAccountId] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const handleFile = (file) => {
    if (!file) return;
    setFileName(file.name);
    setParseError("");
    setRows([]);
    setDateFrom("");
    setDateTo("");
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (isPdf) {
      setParsing(true);
      extractPdfText(file)
        .then((lines) => setRows(parseStatementLines(lines, categories, quickAdds)))
        .catch(() => setParseError("Couldn't read this PDF — it may be a scanned or image-based statement, which we can't extract text from yet."))
        .finally(() => setParsing(false));
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = String(e.target.result || "");
      setRows(parseCsvToEntries(parseCSV(text), categories, quickAdds));
    };
    reader.readAsText(file);
  };

  const toggleRow = (i) => setRows((rs) => rs.map((r, idx) => idx === i ? { ...r, include: !r.include } : r));
  const updateRow = (i, patch) => setRows((rs) => rs.map((r, idx) => idx === i ? { ...r, ...patch } : r));
  const flipType = (i, r) => {
    const newType = r.type === "income" ? "expense" : "income";
    const catList = newType === "income" ? categories.income : categories.expense;
    updateRow(i, { type: newType, category: catList.includes(r.category) ? r.category : (catList[0] || "Other") });
  };

  const inRange = (date) => (!dateFrom || date >= dateFrom) && (!dateTo || date <= dateTo);
  const visibleRows = rows.map((r, idx) => ({ ...r, _idx: idx })).filter((r) => inRange(r.date));
  const includedCount = visibleRows.filter((r) => r.include).length;
  const catsFor = (type) => type === "income" ? categories.income : categories.expense;
  const hasRange = !!(dateFrom || dateTo);

  const selectAllInRange = (include) => setRows((rs) => rs.map((r) => inRange(r.date) ? { ...r, include } : r));

  const doImport = () => {
    const toImport = rows.filter((r) => r.include && inRange(r.date)).map((r) => ({
      type: r.type, amount: r.amount, category: r.category, note: r.note,
      date: r.date, debts: null, debtsTotal: null, accountId: accountId || null, excludeFromBudget: false,
    }));
    if (!toImport.length) return;
    onImport(toImport);
    onClose();
  };

  return (
    <div className="nav-dropdown" style={{ background: COLORS.bg, border: "1px solid " + COLORS.border, borderRadius: 14, padding: 14, marginBottom: 14 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <div style={{ fontSize: 12.5, fontWeight: 700 }}>Import Transactions</div>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: COLORS.muted, display: "flex" }}><X size={15} /></button>
      </div>
      {parsing ? (
        <div style={{ padding: "24px 0", textAlign: "center", fontSize: 12.5, color: COLORS.muted }}>Reading {fileName}…</div>
      ) : !fileName ? (
        <div>
          <p style={{ fontSize: 12, color: COLORS.muted, marginTop: 0, marginBottom: 10 }}>
            Upload a CSV or PDF statement exported from your bank. We'll try to detect the date, amount, and description automatically, and guess a category for each row.
          </p>
          <input type="file" accept=".csv,.pdf,text/csv,application/pdf" onChange={(e) => handleFile(e.target.files[0])} style={{ fontSize: 12.5, width: "100%", maxWidth: "100%", boxSizing: "border-box" }} />
        </div>
      ) : rows.length === 0 ? (
        <div>
          <EmptyNote>{parseError || `Couldn't find recognizable transactions in "${fileName}". Try exporting a plain CSV with Date, Description, and Amount columns, or a text-based (not scanned) PDF statement.`}</EmptyNote>
          <div style={{ marginTop: 10 }}>
            <input type="file" accept=".csv,.pdf,text/csv,application/pdf" onChange={(e) => handleFile(e.target.files[0])} style={{ fontSize: 12.5, width: "100%", maxWidth: "100%", boxSizing: "border-box" }} />
          </div>
        </div>
      ) : (
        <>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
            <div style={{ fontSize: 12, color: COLORS.muted }}>
              {fileName} · {hasRange ? `${visibleRows.length} of ${rows.length} rows in range` : `${rows.length} row${rows.length === 1 ? "" : "s"} found`}, {includedCount} selected
            </div>
            <div style={{ minWidth: 160 }}>
              <AccountSelect value={accountId} onChange={setAccountId} accounts={accounts} allowUnassigned compact />
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
            <div>
              <FieldLabel>From</FieldLabel>
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
                style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid " + COLORS.border, fontSize: 12, background: COLORS.card, color: COLORS.text, maxWidth: "100%", boxSizing: "border-box" }} />
            </div>
            <div>
              <FieldLabel>To</FieldLabel>
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
                style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid " + COLORS.border, fontSize: 12, background: COLORS.card, color: COLORS.text, maxWidth: "100%", boxSizing: "border-box" }} />
            </div>
            {hasRange && (
              <button onClick={() => { setDateFrom(""); setDateTo(""); }} style={{ background: "none", border: "none", color: COLORS.orange, fontSize: 11.5, fontWeight: 700, cursor: "pointer", padding: "6px 0" }}>
                Clear range
              </button>
            )}
            <div style={{ flex: 1 }} />
            <button onClick={() => selectAllInRange(true)} style={{ background: "none", border: "none", color: COLORS.muted, fontSize: 11.5, fontWeight: 700, cursor: "pointer", padding: "6px 0" }}>
              Select all{hasRange ? " in range" : ""}
            </button>
            <button onClick={() => selectAllInRange(false)} style={{ background: "none", border: "none", color: COLORS.muted, fontSize: 11.5, fontWeight: 700, cursor: "pointer", padding: "6px 0" }}>
              Select none
            </button>
          </div>
          {visibleRows.length === 0 ? (
            <EmptyNote>No transactions fall in that date range.</EmptyNote>
          ) : (
            <div style={{ maxHeight: 340, overflowY: "auto", border: "1px solid " + COLORS.border, borderRadius: 10 }}>
              {visibleRows.map((r, pos) => (
                <div key={r._idx} className="csv-row" style={{
                  display: "grid", gridTemplateColumns: "18px 82px 64px 1fr 108px", gap: 8, alignItems: "center",
                  padding: "8px 10px", borderBottom: pos < visibleRows.length - 1 ? "1px solid " + COLORS.border : "none",
                  opacity: r.include ? 1 : 0.45
                }}>
                  <input type="checkbox" checked={r.include} onChange={() => toggleRow(r._idx)} />
                  <div style={{ fontSize: 11, color: COLORS.muted }}>{r.date}</div>
                  <button onClick={() => flipType(r._idx, r)} style={{
                    padding: "3px 6px", borderRadius: 999, border: "none", fontSize: 10.5, fontWeight: 700, cursor: "pointer",
                    background: r.type === "income" ? COLORS.greenLight : COLORS.roseLight,
                    color: r.type === "income" ? COLORS.green : COLORS.rose
                  }}>{r.type === "income" ? "+" : "-"}{fmt(r.amount)}</button>
                  <input value={r.note} onChange={(e) => updateRow(r._idx, { note: e.target.value })}
                    style={{ padding: "5px 8px", borderRadius: 8, border: "1px solid " + COLORS.border, fontSize: 12, background: COLORS.card, color: COLORS.text }} />
                  <select value={r.category} onChange={(e) => updateRow(r._idx, { category: e.target.value })}
                    style={{ padding: "5px 6px", borderRadius: 8, border: "1px solid " + COLORS.border, fontSize: 11.5, background: COLORS.card, color: COLORS.text }}>
                    {catsFor(r.type).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              ))}
            </div>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button onClick={() => { setRows([]); setFileName(""); }} style={{ padding: "9px 14px", borderRadius: 10, border: "1px solid " + COLORS.border, background: COLORS.card, color: COLORS.muted, fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>Choose different file</button>
            <button onClick={doImport} disabled={!includedCount} style={{
              flex: 1, padding: "9px 14px", borderRadius: 10, border: "none",
              background: includedCount ? COLORS.orange : COLORS.border, color: "#fff", fontWeight: 700, fontSize: 12.5,
              cursor: includedCount ? "pointer" : "not-allowed"
            }}>Import {includedCount} Transaction{includedCount === 1 ? "" : "s"}</button>
          </div>
        </>
      )}
    </div>
  );
}

// A user-defined date range ("custom" period) as { start, end, label }. A missing
// bound is treated as open-ended so a half-typed range still filters sensibly.
function customRange(from, to) {
  const start = from || "0000-01-01";
  const end = to || "9999-12-31";
  let label;
  if (from && to) label = formatDateRange(from, to);
  else if (from) label = "From " + formatDateRange(from, from);
  else if (to) label = "Up to " + formatDateRange(to, to);
  else label = "All dates";
  return { start, end, label };
}
function defaultCustomRange() {
  return { from: isoOf(addDays(new Date(), -29)), to: todayISO() };
}
function CustomRangePicker({ from, to, onChange }) {
  const set = (patch) => {
    let next = { from, to, ...patch };
    // Keep the range valid: dragging one end past the other pulls the other along.
    if (next.from && next.to && next.from > next.to) {
      if (patch.from !== undefined) next.to = next.from; else next.from = next.to;
    }
    onChange(next);
  };
  const preset = (days) => onChange({ from: isoOf(addDays(new Date(), -(days - 1))), to: todayISO() });
  const dayCount = from && to ? Math.round((parseLocal(to) - parseLocal(from)) / 86400000) + 1 : null;
  return (
    <div>
      <div className="mgrid-1" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
        <div>
          <FieldLabel>From</FieldLabel>
          <input type="date" value={from} max={to || undefined} onChange={(e) => set({ from: e.target.value })} style={{ width: "100%", boxSizing: "border-box" }} />
        </div>
        <div>
          <FieldLabel>To</FieldLabel>
          <input type="date" value={to} min={from || undefined} onChange={(e) => set({ to: e.target.value })} style={{ width: "100%", boxSizing: "border-box" }} />
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        {[[7, "Last 7 days"], [30, "Last 30 days"], [90, "Last 90 days"]].map(([d, label]) => (
          <button key={d} type="button" onClick={() => preset(d)} style={{
            padding: "4px 10px", borderRadius: 999, border: "1px solid " + COLORS.border, background: COLORS.card,
            color: COLORS.muted, fontSize: 11.5, fontWeight: 700, cursor: "pointer"
          }}>{label}</button>
        ))}
        {dayCount != null && <span style={{ fontSize: 11, color: COLORS.mutedLight, marginLeft: "auto" }}>{dayCount} day{dayCount === 1 ? "" : "s"}</span>}
      </div>
    </div>
  );
}

// Everything a ledger search can match for one transaction: note, category and
// its group, account names, type, amount (several spellings), dates (ISO,
// "18 Nov 2026", "Today"/"Yesterday"), people who owe you, and tags.
function ledgerSearchText(e, accounts, catGroups) {
  const acctName = (id) => (accounts.find((a) => a.id === id) || {}).name || "";
  const d = parseLocal(e.date);
  const parts = [
    e.note, e.category, e.categoryLabel, parentOf(catGroups, e.type, e.category), e.type,
    e.type === "transfer" ? `${acctName(e.fromAccountId)} ${acctName(e.toAccountId)} transfer` : (e.accountId ? acctName(e.accountId) : "unassigned"),
    e.amount != null ? `${e.amount} ${Number(e.amount).toFixed(2)} ${fmt(e.amount)}` : "",
    e.date, d.toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" }),
    d.toLocaleDateString("en-MY", { weekday: "long", month: "long" }), relDateLabel(e.date),
    (e.debts || []).map((x) => x.name).join(" "), e.debts && e.debts.length ? "split owe owes iou" : "",
    e.recurring ? "recurring" : "", e.adjustment ? "adjustment balance adjustment" : "", e.excludeFromBudget ? "no budget excluded" : "",
  ];
  return parts.filter(Boolean).join(" ").toLowerCase();
}
// Splits a query into words that must all match; ">50" / "<20" / ">=100"
// filter by amount instead of text.
function parseLedgerQuery(q) {
  const words = [], amount = [];
  (q || "").toLowerCase().trim().split(/\s+/).filter(Boolean).forEach((w) => {
    const m = w.match(/^(>=|<=|>|<)(?:rm)?(\d+(?:\.\d+)?)$/);
    if (m) amount.push({ op: m[1], v: parseFloat(m[2]) }); else words.push(w.replace(/^rm$/, ""));
  });
  return { words: words.filter(Boolean), amount };
}
function amountMatches(a, conds) {
  return conds.every(({ op, v }) => (op === ">" ? a > v : op === "<" ? a < v : op === ">=" ? a >= v : a <= v));
}

function Ledger({ entries, catGroups, onRemove, onUpdate, onToggleBudget, onBulkAdd, preset, categories, accounts, quickAdds, onAddCategory }) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [periodType, setPeriodType] = useState("all");
  const [anchor, setAnchor] = useState(new Date());
  const [customFrom, setCustomFrom] = useState(() => defaultCustomRange().from);
  const [customTo, setCustomTo] = useState(() => defaultCustomRange().to);
  const [typeFilter, setTypeFilter] = useState("all");
  const [catFilter, setCatFilter] = useState("all");
  const [acctFilter, setAcctFilter] = useState("all");
  const [showAdjustments, setShowAdjustments] = useState(true);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  useEffect(() => {
    if (!preset || !preset.token) return;
    setPeriodType(preset.period || "all");
    setAnchor(new Date());
    setCatFilter(preset.category || "all");
    setTypeFilter(preset.type || "all");
    setAcctFilter("all");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset && preset.token]);

  useEffect(() => { setPage(1); }, [periodType, typeFilter, catFilter, acctFilter, anchor, showAdjustments, customFrom, customTo, search]);

  const rangeKey = periodType === "day" ? "daily" : periodType === "week" ? "weekly" : "monthly";
  const range = periodType === "all" ? null : periodType === "custom" ? customRange(customFrom, customTo) : periodRange(rangeKey, anchor);

  const allCats = [...new Set([...categories.expense, ...categories.income])];
  const allParents = [...new Set([...((catGroups && catGroups.expense.parents) || []), ...((catGroups && catGroups.income.parents) || [])])];

  const activeFilterCount = (periodType !== "all" ? 1 : 0) + (typeFilter !== "all" ? 1 : 0) + (catFilter !== "all" ? 1 : 0) + (acctFilter !== "all" ? 1 : 0) + (!showAdjustments ? 1 : 0);

  const clearFilters = () => { setPeriodType("all"); setAnchor(new Date()); setTypeFilter("all"); setCatFilter("all"); setAcctFilter("all"); setShowAdjustments(true); };

  const matchesAccount = (e) => {
    if (acctFilter === "all") return true;
    if (acctFilter === "unassigned") return e.type !== "transfer" && !e.accountId;
    if (e.type === "transfer") return e.fromAccountId === acctFilter || e.toAccountId === acctFilter;
    return e.accountId === acctFilter;
  };

  const query = useMemo(() => parseLedgerQuery(search), [search]);
  const searching = query.words.length > 0 || query.amount.length > 0;
  const filtered = useMemo(() => (
    [...entries]
      .filter((e) => periodType === "all" || (e.date >= range.start && e.date <= range.end))
      .filter((e) => typeFilter === "all" || e.type === typeFilter)
      .filter((e) => catFilter === "all" || e.category === catFilter || parentOf(catGroups, e.type, e.category) === catFilter)
      .filter(matchesAccount)
      .filter((e) => showAdjustments || !e.adjustment)
      .filter((e) => {
        if (!query.words.length && !query.amount.length) return true;
        if (query.amount.length && !amountMatches(e.amount || 0, query.amount)) return false;
        if (!query.words.length) return true;
        const hay = ledgerSearchText(e, accounts, catGroups);
        return query.words.every((w) => hay.includes(w));
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
  ), [entries, periodType, range && range.start, range && range.end, typeFilter, catFilter, acctFilter, showAdjustments, catGroups, query, accounts]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const clampedPage = Math.min(page, totalPages);
  const pageItems = useMemo(() => (
    filtered.slice((clampedPage - 1) * PAGE_SIZE, clampedPage * PAGE_SIZE)
  ), [filtered, clampedPage]);

  const groups = useMemo(() => {
    const map = new Map();
    pageItems.forEach((e) => {
      if (!map.has(e.date)) map.set(e.date, []);
      map.get(e.date).push(e);
    });
    return [...map.entries()];
  }, [pageItems]);

  const isCurrentPeriod = periodType === "all" || periodType === "custom" ? true
    : periodType === "day" ? isoOf(anchor) === todayISO()
    : periodType === "week" ? isoOf(getMonday(anchor)) === isoOf(getMonday(new Date()))
    : anchor.getFullYear() === new Date().getFullYear() && anchor.getMonth() === new Date().getMonth();

  return (
    <SectionCard title="Transaction Ledger" tour="ledger" right={
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={() => { setImportOpen((v) => !v); setFiltersOpen(false); }} style={{
          display: "flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 999,
          border: "1px solid " + COLORS.border, background: COLORS.card, color: COLORS.muted,
          fontSize: 12.5, fontWeight: 700, cursor: "pointer"
        }}>
          <Upload size={13} /> Import
        </button>
        <button onClick={() => { setFiltersOpen((v) => !v); setImportOpen(false); }} style={{
          display: "flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 999,
          border: "1px solid " + (activeFilterCount > 0 ? COLORS.orange : COLORS.border),
          background: activeFilterCount > 0 ? COLORS.orangeLight : COLORS.card,
          color: activeFilterCount > 0 ? COLORS.orangeDark : COLORS.muted, fontSize: 12.5, fontWeight: 700, cursor: "pointer"
        }}>
          <SlidersHorizontal size={13} /> Filters
          {activeFilterCount > 0 && (
            <span style={{ background: COLORS.orange, color: "#fff", borderRadius: 999, minWidth: 16, height: 16, fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px" }}>
              {activeFilterCount}
            </span>
          )}
          <ChevronDown size={13} style={{ transform: filtersOpen ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
        </button>
      </div>
    }>
      <div style={{ position: "relative", marginBottom: searching ? 8 : 14 }}>
        <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: COLORS.mutedLight, pointerEvents: "none" }} />
        <input type="text" inputMode="search" enterKeyHint="search" autoComplete="off" value={search} onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Escape") setSearch(""); }}
          placeholder="Search notes, categories, accounts, amounts, dates…" aria-label="Search transactions"
          style={{ width: "100%", boxSizing: "border-box", paddingLeft: 36, paddingRight: search ? 36 : 12 }} />
        {search && (
          <button onClick={() => setSearch("")} aria-label="Clear search" style={{
            position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", background: "none", border: "none",
            color: COLORS.muted, cursor: "pointer", display: "flex", padding: 6
          }}><X size={15} /></button>
        )}
      </div>
      {searching && (
        <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 14, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span><strong style={{ color: COLORS.text }}>{filtered.length}</strong> result{filtered.length === 1 ? "" : "s"}</span>
          {activeFilterCount > 0 && <span>· within your filters</span>}
          {query.amount.length > 0 && <span>· amount {query.amount.map((a) => `${a.op} ${fmt(a.v)}`).join(", ")}</span>}
        </div>
      )}
      {importOpen && (
        <CsvImporter
          categories={categories}
          accounts={accounts}
          quickAdds={quickAdds}
          onImport={onBulkAdd}
          onClose={() => setImportOpen(false)}
        />
      )}
      {filtersOpen && (
        <div className="nav-dropdown" style={{ background: COLORS.bg, border: "1px solid " + COLORS.border, borderRadius: 14, padding: 14, marginBottom: 14 }}>
          <FieldLabel>Period</FieldLabel>
          <div className="pill-row" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: periodType === "all" ? 12 : 10 }}>
            {[["all", "All Time"], ["day", "Day"], ["week", "Week"], ["month", "Month"], ["custom", "Custom"]].map(([id, label]) => (
              <button key={id} onClick={() => { setPeriodType(id); setAnchor(new Date()); }} style={{
                flex: 1, padding: "8px 6px", borderRadius: 9, border: "1px solid " + (periodType === id ? COLORS.orange : COLORS.border),
                background: periodType === id ? COLORS.orangeLight : COLORS.card, color: periodType === id ? COLORS.orangeDark : COLORS.muted,
                fontWeight: 700, fontSize: 12, cursor: "pointer"
              }}>{label}</button>
            ))}
          </div>
          {periodType === "custom" && (
            <div style={{ marginBottom: 14 }}>
              <CustomRangePicker from={customFrom} to={customTo} onChange={(r) => { setCustomFrom(r.from); setCustomTo(r.to); }} />
            </div>
          )}
          {periodType !== "all" && periodType !== "custom" && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <button onClick={() => setAnchor((a) => shiftAnchor(rangeKey, a, -1))} style={navBtnStyle} aria-label="Previous"><ChevronLeft size={15} /></button>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{range.label}</div>
                {!isCurrentPeriod && <button onClick={() => setAnchor(new Date())} style={{ background: "none", border: "none", color: COLORS.orange, fontSize: 10.5, cursor: "pointer", padding: 0, marginTop: 1, fontWeight: 700 }}>Jump to current</button>}
              </div>
              <button onClick={() => setAnchor((a) => shiftAnchor(rangeKey, a, 1))} style={navBtnStyle} aria-label="Next"><ChevronRight size={15} /></button>
            </div>
          )}

          <FieldLabel>Type</FieldLabel>
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            {[["all", "All"], ["income", "Income"], ["expense", "Expense"], ["transfer", "Transfer"]].map(([id, label]) => (
              <button key={id} onClick={() => setTypeFilter(id)} style={{
                flex: 1, padding: "8px 6px", borderRadius: 9, border: "1px solid " + (typeFilter === id ? COLORS.blue : COLORS.border),
                background: typeFilter === id ? COLORS.blueLight : COLORS.card, color: typeFilter === id ? COLORS.blue : COLORS.muted,
                fontWeight: 700, fontSize: 12, cursor: "pointer"
              }}>{label}</button>
            ))}
          </div>

          <FieldLabel>Category</FieldLabel>
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} style={{ width: "100%", boxSizing: "border-box", marginBottom: 12 }}>
            <option value="all">All categories</option>
            {allParents.length > 0 && (
              <optgroup label="Groups (all categories inside)">
                {allParents.map((p) => <option key={"g:" + p} value={p}>{p} (all)</option>)}
              </optgroup>
            )}
            <optgroup label="Categories">
              {allCats.map((c) => <option key={c} value={c}>{c}</option>)}
            </optgroup>
          </select>

          {accounts.length > 0 && (
            <>
              <FieldLabel>Account</FieldLabel>
              <select value={acctFilter} onChange={(e) => setAcctFilter(e.target.value)} style={{ width: "100%", boxSizing: "border-box", marginBottom: activeFilterCount > 0 ? 12 : 0 }}>
                <option value="all">All accounts</option>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                <option value="unassigned">Unassigned</option>
              </select>
            </>
          )}

          {entries.some((e) => e.adjustment) && (
            <label style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12.5, color: COLORS.muted, cursor: "pointer", fontWeight: 600, margin: "12px 0" }}>
              <input type="checkbox" checked={showAdjustments} onChange={(e) => setShowAdjustments(e.target.checked)} style={{ width: 14, height: 14, padding: 0 }} />
              Show balance adjustments
            </label>
          )}

          {activeFilterCount > 0 && (
            <button onClick={clearFilters} style={{ background: "none", border: "none", color: COLORS.rose, fontSize: 12, fontWeight: 700, cursor: "pointer", padding: 0 }}>
              Clear all filters
            </button>
          )}
        </div>
      )}

      {filtered.length === 0 && (
        <EmptyNote>
          {searching ? <>No transactions match "{search.trim()}"{activeFilterCount > 0 ? " with your current filters" : ""}. Try fewer words, or a different spelling.</> : "No entries match this filter."}
        </EmptyNote>
      )}
      {groups.map(([date, items], gi) => (
        <div key={date} style={{ marginBottom: gi === groups.length - 1 ? 0 : 6 }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: COLORS.muted, padding: "10px 2px 4px" }}>{relDateLabel(date)}</div>
          {items.map((e, i) => editingId === e.id ? (
            <EditEntryForm key={e.id} entry={e} categories={categories} accounts={accounts} onAddCategory={onAddCategory}
              onSave={(patch) => { onUpdate(e.id, patch); setEditingId(null); }}
              onCancel={() => setEditingId(null)} />
          ) : (
            <TxRow key={e.id} e={e} last={i === items.length - 1} onRemove={onRemove} onEdit={() => setEditingId(e.id)} onToggleBudget={onToggleBudget} hideDate accounts={accounts} />
          ))}
        </div>
      ))}

      {totalPages > 1 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, marginTop: 14, paddingTop: 14, borderTop: "1px solid " + COLORS.border }}>
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={clampedPage === 1} style={{
            ...navBtnStyle, opacity: clampedPage === 1 ? 0.4 : 1, cursor: clampedPage === 1 ? "not-allowed" : "pointer"
          }} aria-label="Previous page"><ChevronLeft size={15} /></button>
          <span style={{ fontSize: 12, fontWeight: 700, color: COLORS.muted }}>Page {clampedPage} of {totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={clampedPage === totalPages} style={{
            ...navBtnStyle, opacity: clampedPage === totalPages ? 0.4 : 1, cursor: clampedPage === totalPages ? "not-allowed" : "pointer"
          }} aria-label="Next page"><ChevronRight size={15} /></button>
        </div>
      )}
    </SectionCard>
  );
}

/* ---------- periods (daily / weekly / monthly profit-or-loss) ---------- */

function Periods({ entries, accounts }) {
  const [periodType, setPeriodType] = useState("daily");
  const [anchor, setAnchor] = useState(new Date());

  const range = useMemo(() => periodRange(periodType, anchor), [periodType, anchor]);

  const inRange = useMemo(() => (
    entries.filter((e) => e.date >= range.start && e.date <= range.end)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
  ), [entries, range]);

  const totals = useMemo(() => {
    const income = inRange.filter((e) => e.type === "income").reduce((s, e) => s + e.amount, 0);
    const expense = inRange.filter((e) => e.type === "expense").reduce((s, e) => s + e.amount, 0);
    return { income, expense, net: income - expense };
  }, [inRange]);

  const isProfit = totals.net >= 0;
  const isToday = range.start === todayISO() && range.end === todayISO() && periodType === "daily";
  const isCurrentPeriod = periodType === "daily" ? isToday
    : periodType === "weekly" ? isoOf(getMonday(new Date())) === range.start
    : new Date().getFullYear() === anchor.getFullYear() && new Date().getMonth() === anchor.getMonth();

  return (
    <div>
      <SectionCard title="View By">
        <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
          {[["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"]].map(([id, label]) => (
            <button key={id} onClick={() => { setPeriodType(id); setAnchor(new Date()); }} style={{
              flex: 1, padding: "9px 12px", borderRadius: 10, border: "1px solid " + (periodType === id ? COLORS.orange : COLORS.border),
              background: periodType === id ? COLORS.orangeLight : COLORS.card, color: periodType === id ? COLORS.orangeDark : COLORS.muted,
              fontWeight: 700, fontSize: 13, cursor: "pointer"
            }}>{label}</button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <button onClick={() => setAnchor((a) => shiftAnchor(periodType, a, -1))} style={navBtnStyle} aria-label="Previous period"><ChevronLeft size={16} /></button>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 16, fontWeight: 800 }}>{range.label}</div>
            {!isCurrentPeriod && (
              <button onClick={() => setAnchor(new Date())} style={{ background: "none", border: "none", color: COLORS.orange, fontSize: 11, cursor: "pointer", padding: 0, marginTop: 2, fontWeight: 700 }}>Jump to current</button>
            )}
          </div>
          <button onClick={() => setAnchor((a) => shiftAnchor(periodType, a, 1))} style={navBtnStyle} aria-label="Next period"><ChevronRight size={16} /></button>
        </div>

        <div style={{
          textAlign: "center", padding: "20px 12px", borderRadius: 16, marginBottom: 4,
          background: isProfit ? COLORS.greenLight : COLORS.roseLight
        }}>
          <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: COLORS.muted, marginBottom: 6, fontWeight: 700 }}>
            {isProfit ? "Profit" : "Loss"} this {periodType === "daily" ? "day" : periodType === "weekly" ? "week" : "month"}
          </div>
          <div className="mono" style={{ fontSize: 30, fontWeight: 800, color: isProfit ? COLORS.green : COLORS.rose }}>
            {isProfit ? "+" : "−"}{fmt(Math.abs(totals.net))}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14 }}>
          <SummaryCard icon={<TrendingUp size={16} />} label="Income" value={fmt(totals.income)} color={COLORS.green} />
          <SummaryCard icon={<TrendingDown size={16} />} label="Expense" value={fmt(totals.expense)} color={COLORS.rose} />
        </div>
      </SectionCard>

      <div style={{ height: 16 }} />

      <SectionCard title={`Transactions (${inRange.length})`}>
        {inRange.length === 0 && <EmptyNote>No transactions in this period.</EmptyNote>}
        {inRange.map((e, i) => <TxRow key={e.id} e={e} last={i === inRange.length - 1} accounts={accounts} />)}
      </SectionCard>
    </div>
  );
}

const navBtnStyle = {
  background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 10, color: COLORS.text,
  cursor: "pointer", padding: "8px 10px", display: "flex", alignItems: "center", boxShadow: SHADOW
};

/* ---------- insights ---------- */

const ACCOUNT_PALETTE = ["#3B82F6", "#16A34A", "#8B5CF6", "#F43F5E", "#14B8A6", "#FBBF24", "#EC4899", "#6366F1", "#DC2626", "#06B6D4"];

function Insights({ entries, accounts, groups }) {
  const [periodType, setPeriodType] = useState("all");
  const [anchor, setAnchor] = useState(new Date());
  const [breakdownType, setBreakdownType] = useState("expense");
  const [groupBy, setGroupBy] = useState("category");
  const [chartView, setChartView] = useState("flow");
  const [catView, setCatView] = useState("group");
  const [drillOpen, setDrillOpen] = useState({});
  const [customFrom, setCustomFrom] = useState(() => defaultCustomRange().from);
  const [customTo, setCustomTo] = useState(() => defaultCustomRange().to);

  const rangeKey = periodType === "day" ? "daily" : periodType === "week" ? "weekly" : "monthly";
  const range = periodType === "all" ? null : periodType === "custom" ? customRange(customFrom, customTo) : periodRange(rangeKey, anchor);

  const accountColorMap = useMemo(() => {
    const map = {};
    accounts.forEach((a, i) => { map[a.name] = ACCOUNT_PALETTE[i % ACCOUNT_PALETTE.length]; });
    map["Unassigned"] = COLORS.mutedLight;
    return map;
  }, [accounts]);
  const accountNameFor = (accountId) => {
    const acc = accounts.find((a) => a.id === accountId);
    return acc ? acc.name : "Unassigned";
  };
  const colorFor = (name) => (groupBy === "account" ? (accountColorMap[name] || hashColor(name)) : catColor(name));

  const scopedAll = useMemo(() => (
    entries.filter((e) => periodType === "all" || (e.date >= range.start && e.date <= range.end))
  ), [entries, periodType, range]);
  const scopedExpenses = useMemo(() => scopedAll.filter((e) => e.type === "expense"), [scopedAll]);
  const scopedByType = useMemo(() => scopedAll.filter((e) => e.type === breakdownType), [scopedAll, breakdownType]);

  const breakdownKeyOf = (e) => (groupBy === "account" ? accountNameFor(e.accountId)
    : (catView === "group" ? (parentOf(groups, e.type, e.category) || e.category) : e.category));
  const pieData = useMemo(() => {
    const map = {};
    scopedByType.forEach((e) => {
      const key = breakdownKeyOf(e);
      map[key] = (map[key] || 0) + e.amount;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopedByType, groupBy, accounts, catView, groups]);
  const hasGroups = !!(groups && groups[breakdownType] && groups[breakdownType].parents.length > 0);
  const childBreakdown = (parent) => {
    const m = {};
    scopedByType.forEach((e) => { if (parentOf(groups, breakdownType, e.category) === parent) m[e.category] = (m[e.category] || 0) + e.amount; });
    return Object.entries(m).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  };
  // The exact transactions that add up to one row of the breakdown.
  const transactionsFor = (name) => scopedByType
    .filter((e) => breakdownKeyOf(e) === name)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  const breakdownTotal = pieData.reduce((s, d) => s + d.value, 0);

  const expenseTotal = useMemo(() => scopedExpenses.reduce((s, e) => s + e.amount, 0), [scopedExpenses]);
  const incomeTotal = useMemo(() => scopedAll.filter((e) => e.type === "income").reduce((s, e) => s + e.amount, 0), [scopedAll]);

  const trend = useMemo(() => {
    if (periodType === "custom" && customFrom && customTo) {
      // Bucket the chosen range by day / week / month depending on its length;
      // scopedAll is already clipped to the range so edge buckets stay accurate.
      const from = parseLocal(customFrom), to = parseLocal(customTo);
      const n = Math.round((to - from) / 86400000) + 1;
      if (n <= 31) return buildTrend(scopedAll, "daily", to, n);
      if (n <= 140) {
        const weeks = Math.round((getMonday(to) - getMonday(from)) / (7 * 86400000)) + 1;
        return buildTrend(scopedAll, "weekly", to, weeks);
      }
      const months = Math.min(24, (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth() + 1);
      return buildTrend(scopedAll, "monthly", to, months);
    }
    if (periodType === "day") return buildTrend(entries, "daily", anchor, 14);
    if (periodType === "week") return buildTrend(entries, "weekly", anchor, 8);
    if (periodType === "month") return buildTrend(entries, "monthly", anchor, 6);
    return buildTrend(entries, "monthly", new Date(), 12);
  }, [entries, scopedAll, periodType, anchor, customFrom, customTo]);

  const trendSpan = periodType === "custom" ? "Custom-Range" : periodType === "day" ? "14-Day" : periodType === "week" ? "8-Week" : periodType === "month" ? "6-Month" : "12-Month";
  const trendTitle = `${trendSpan} ${chartView === "income" ? "Income" : chartView === "expense" ? "Expense" : "Cash Flow"}`;

  const daysInScope = useMemo(() => {
    if (periodType === "custom") {
      return customFrom && customTo ? Math.max(1, Math.round((parseLocal(customTo) - parseLocal(customFrom)) / 86400000) + 1) : 1;
    }
    if (periodType === "day") return 1;
    if (periodType === "week") return 7;
    if (periodType === "month") {
      const isCurrent = anchor.getFullYear() === new Date().getFullYear() && anchor.getMonth() === new Date().getMonth();
      return isCurrent ? Math.max(1, new Date().getDate()) : daysInMonth(anchor.getFullYear(), anchor.getMonth() + 1);
    }
    if (!scopedAll.length) return 1;
    const dates = scopedAll.map((e) => parseLocal(e.date).getTime());
    return Math.max(1, Math.round((Math.max(...dates) - Math.min(...dates)) / 86400000) + 1);
  }, [periodType, anchor, scopedAll, customFrom, customTo]);

  const avgPerDay = breakdownTotal / daysInScope;
  const biggestItem = useMemo(() => [...scopedByType].sort((a, b) => b.amount - a.amount)[0] || null, [scopedByType]);

  const weekdayData = useMemo(() => {
    const sums = Array(7).fill(0);
    scopedExpenses.forEach((e) => { sums[parseLocal(e.date).getDay()] += e.amount; });
    return WEEKDAY_LABELS.map((label, i) => ({ label: label.slice(0, 3), value: sums[i] }));
  }, [scopedExpenses]);

  const prevRange = useMemo(() => {
    if (periodType === "all") return null;
    if (periodType === "custom") {
      // The window of equal length immediately before the chosen dates.
      if (!customFrom || !customTo) return null;
      const n = Math.round((parseLocal(customTo) - parseLocal(customFrom)) / 86400000) + 1;
      return { start: isoOf(addDays(parseLocal(customFrom), -n)), end: isoOf(addDays(parseLocal(customFrom), -1)) };
    }
    return periodRange(rangeKey, shiftAnchor(rangeKey, anchor, -1));
  }, [periodType, rangeKey, anchor, customFrom, customTo]);

  const prevTotals = useMemo(() => {
    if (!prevRange) return null;
    const scoped = entries.filter((e) => e.date >= prevRange.start && e.date <= prevRange.end);
    const income = scoped.filter((e) => e.type === "income").reduce((s, e) => s + e.amount, 0);
    const expense = scoped.filter((e) => e.type === "expense").reduce((s, e) => s + e.amount, 0);
    return { income, expense, net: income - expense };
  }, [entries, prevRange]);

  const isCurrentPeriod = periodType === "all" || periodType === "custom" ? true
    : periodType === "day" ? isoOf(anchor) === todayISO()
    : periodType === "week" ? isoOf(getMonday(anchor)) === isoOf(getMonday(new Date()))
    : anchor.getFullYear() === new Date().getFullYear() && anchor.getMonth() === new Date().getMonth();

  return (
    <div>
      <SectionCard title="View By" tour="insights-view">
        <div className="pill-row" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: periodType === "all" ? 0 : 16 }}>
          {[["day", "Day"], ["week", "Week"], ["month", "Month"], ["custom", "Custom"], ["all", "All Time"]].map(([id, label]) => (
            <button key={id} onClick={() => { setPeriodType(id); setAnchor(new Date()); }} style={{
              flex: 1, padding: "9px 8px", borderRadius: 10, border: "1px solid " + (periodType === id ? COLORS.orange : COLORS.border),
              background: periodType === id ? COLORS.orangeLight : COLORS.card, color: periodType === id ? COLORS.orangeDark : COLORS.muted,
              fontWeight: 700, fontSize: 12.5, cursor: "pointer"
            }}>{label}</button>
          ))}
        </div>
        {periodType === "custom" && (
          <CustomRangePicker from={customFrom} to={customTo} onChange={(r) => { setCustomFrom(r.from); setCustomTo(r.to); }} />
        )}
        {periodType !== "all" && periodType !== "custom" && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <button onClick={() => setAnchor((a) => shiftAnchor(rangeKey, a, -1))} style={navBtnStyle} aria-label="Previous"><ChevronLeft size={16} /></button>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 15, fontWeight: 800 }}>{range.label}</div>
              {!isCurrentPeriod && (
                <button onClick={() => setAnchor(new Date())} style={{ background: "none", border: "none", color: COLORS.orange, fontSize: 11, cursor: "pointer", padding: 0, marginTop: 2, fontWeight: 700 }}>Jump to current</button>
              )}
            </div>
            <button onClick={() => setAnchor((a) => shiftAnchor(rangeKey, a, 1))} style={navBtnStyle} aria-label="Next"><ChevronRight size={16} /></button>
          </div>
        )}
      </SectionCard>

      <div style={{ height: 16 }} />

      <SectionCard title={trendTitle} right={
        <div style={{ display: "flex", gap: 6 }}>
          {[["flow", "Cash Flow"], ["income", "Income"], ["expense", "Expense"]].map(([id, label]) => (
            <button key={id} onClick={() => setChartView(id)} style={{
              padding: "6px 11px", borderRadius: 999, border: "1px solid " + (chartView === id ? COLORS.orange : COLORS.border),
              background: chartView === id ? COLORS.orangeLight : COLORS.card, color: chartView === id ? COLORS.orangeDark : COLORS.muted,
              fontSize: 11.5, fontWeight: 700, cursor: "pointer"
            }}>{label}</button>
          ))}
        </div>
      }>
        <ResponsiveContainer width="100%" height={220}>
          <ComposedChart data={trend} margin={{ top: 6, right: 10, bottom: 0, left: -14 }}>
            <CartesianGrid stroke={COLORS.border} strokeOpacity={0.7} vertical={false} />
            <XAxis dataKey="label" tick={chartAxisTick()} tickLine={false} axisLine={false} />
            <YAxis tickFormatter={compactTick} tick={chartAxisTick()} tickLine={false} axisLine={false} width={44} />
            <Tooltip {...chartTooltipProps()} />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11.5, paddingTop: 6 }} formatter={(v) => <span style={{ color: COLORS.muted, fontWeight: 600 }}>{v}</span>} />
            {chartView !== "expense" && <Bar dataKey="income" name="Income" fill={COLORS.chartIncome} radius={[4, 4, 0, 0]} maxBarSize={14} />}
            {chartView !== "income" && <Bar dataKey="expense" name="Expense" fill={COLORS.chartExpense} radius={[4, 4, 0, 0]} maxBarSize={14} />}
            {chartView === "flow" && <Line type="monotone" dataKey="net" name="Net" stroke={COLORS.orangeDark} strokeWidth={2} strokeLinecap="round" dot={{ r: 4, fill: COLORS.orangeDark, stroke: COLORS.card, strokeWidth: 2 }} activeDot={{ r: 5, fill: COLORS.orangeDark, stroke: COLORS.card, strokeWidth: 2 }} />}
          </ComposedChart>
        </ResponsiveContainer>
      </SectionCard>

      {prevTotals && (
        <>
          <div style={{ height: 16 }} />
          <SectionCard title="Compared to Previous Period">
            <CompareRow label="Income" current={incomeTotal} previous={prevTotals.income} higherIsBetter />
            <CompareRow label="Expenses" current={expenseTotal} previous={prevTotals.expense} higherIsBetter={false} />
            <CompareRow label="Net" current={incomeTotal - expenseTotal} previous={prevTotals.net} higherIsBetter />
          </SectionCard>
        </>
      )}

      <div style={{ height: 16 }} />

      <SectionCard title={`${breakdownType === "expense" ? "Expense" : "Income"} Breakdown by ${groupBy === "account" ? "Account" : "Category"}`} right={
        <div style={{ display: "flex", gap: 6 }}>
          {[["expense", "Expense"], ["income", "Income"]].map(([id, label]) => (
            <button key={id} onClick={() => setBreakdownType(id)} style={{
              padding: "6px 12px", borderRadius: 999, border: "1px solid " + (breakdownType === id ? COLORS.orange : COLORS.border),
              background: breakdownType === id ? COLORS.orangeLight : COLORS.card, color: breakdownType === id ? COLORS.orangeDark : COLORS.muted,
              fontSize: 11.5, fontWeight: 700, cursor: "pointer"
            }}>{label}</button>
          ))}
        </div>
      }>
        {accounts.length > 0 && (
          <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
            {[["category", "By Category"], ["account", "By Account"]].map(([id, label]) => (
              <button key={id} onClick={() => setGroupBy(id)} style={{
                flex: 1, padding: "8px 10px", borderRadius: 10, border: "1px solid " + (groupBy === id ? COLORS.blue : COLORS.border),
                background: groupBy === id ? COLORS.blueLight : COLORS.card, color: groupBy === id ? COLORS.blue : COLORS.muted,
                fontSize: 12.5, fontWeight: 700, cursor: "pointer"
              }}>{label}</button>
            ))}
          </div>
        )}
        {groupBy === "category" && hasGroups && (
          <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
            {[["group", "Grouped"], ["sub", "Sub-categories"]].map(([id, label]) => (
              <button key={id} onClick={() => setCatView(id)} style={{
                padding: "6px 12px", borderRadius: 999, border: "1px solid " + (catView === id ? COLORS.orange : COLORS.border),
                background: catView === id ? COLORS.orangeLight : COLORS.card, color: catView === id ? COLORS.orangeDark : COLORS.muted,
                fontSize: 11.5, fontWeight: 700, cursor: "pointer"
              }}>{label}</button>
            ))}
            {catView === "group" && <span style={{ fontSize: 11, color: COLORS.mutedLight, alignSelf: "center" }}>Tap a group to see what's inside</span>}
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(118px, 1fr))", gap: 10, marginBottom: 20 }}>
          <SummaryCard icon={<Wallet size={16} />} label={breakdownType === "expense" ? "Avg Daily Spend" : "Avg Daily Income"} value={fmt(avgPerDay)} color={COLORS.orange} />
          <SummaryCard icon={breakdownType === "expense" ? <TrendingUp size={16} /> : <TrendingDown size={16} />} label={breakdownType === "expense" ? "Income" : "Expenses"} value={fmt(breakdownType === "expense" ? incomeTotal : expenseTotal)} color={breakdownType === "expense" ? COLORS.green : COLORS.rose} />
          <SummaryCard icon={<Target size={16} />} label={groupBy === "account" ? "Top Account" : (breakdownType === "expense" ? "Top Expense Category" : "Top Income Source")} value={pieData[0] ? pieData[0].name : "—"} color={COLORS.blue} sub={pieData[0] ? fmt(pieData[0].value) : null} />
          <SummaryCard icon={<TrendingDown size={16} />} label={breakdownType === "expense" ? "Biggest Expense" : "Biggest Income"} value={biggestItem ? fmt(biggestItem.amount) : "—"} color={COLORS.rose} sub={biggestItem ? (biggestItem.note || biggestItem.category) : null} />
        </div>

        {pieData.length === 0 ? (
          <EmptyNote>No {breakdownType === "expense" ? "expenses" : "income"} recorded in this period.</EmptyNote>
        ) : (
          <div className="mgrid-1" style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 22, alignItems: "center" }}>
            <div className="pie-wrap" style={{ position: "relative", width: 170, height: 170 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={54} outerRadius={80} paddingAngle={1.5} cornerRadius={4} stroke={COLORS.card} strokeWidth={2}>
                    {pieData.map((d, i) => <Cell key={i} fill={colorFor(d.name)} />)}
                  </Pie>
                  <Tooltip {...chartTooltipProps()} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                <div className="mono" style={{ fontSize: 15, fontWeight: 800 }}>{fmt(breakdownTotal)}</div>
                <div style={{ fontSize: 10.5, color: COLORS.muted, fontWeight: 600 }}>Total</div>
              </div>
            </div>
            <div>
              {pieData.slice(0, 6).map((d) => {
                const pct = breakdownTotal > 0 ? (d.value / breakdownTotal) * 100 : 0;
                const drillable = groupBy === "category" && catView === "group" && isParentName(groups, breakdownType, d.name);
                const rowKey = `${breakdownType}|${groupBy}|${catView}|${d.name}`;
                const isOpen = !!drillOpen[rowKey];
                const rowTx = isOpen ? transactionsFor(d.name) : [];
                return (
                  <div key={d.name} style={{ marginBottom: 10 }}>
                    <div onClick={() => setDrillOpen((o) => ({ ...o, [rowKey]: !o[rowKey] }))}
                      role="button" aria-expanded={isOpen}
                      style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 4, cursor: "pointer" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
                        <ChevronDown size={12} style={{ color: COLORS.muted, transform: isOpen ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
                        <span style={{ width: 8, height: 8, borderRadius: 2, background: colorFor(d.name) }} />{d.name}
                      </span>
                      <span className="mono" style={{ color: COLORS.muted }}>{fmt(d.value)} · {pct.toFixed(0)}%</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 4, background: COLORS.bg, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${pct}%`, background: colorFor(d.name), borderRadius: 4 }} />
                    </div>
                    {isOpen && drillable && (
                      <div style={{ marginTop: 6, background: COLORS.bg, borderRadius: 10, padding: "4px 10px" }}>
                        {childBreakdown(d.name).map((ch, i, arr) => (
                          <div key={ch.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5, padding: "5px 0", borderBottom: i < arr.length - 1 ? "1px solid " + COLORS.border : "none" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: 6, color: COLORS.muted }}>
                              <span style={{ width: 6, height: 6, borderRadius: 2, background: catColor(ch.name) }} />{ch.name}
                            </span>
                            <span className="mono">{fmt(ch.value)} · {d.value > 0 ? ((ch.value / d.value) * 100).toFixed(0) : 0}%</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {isOpen && (
                      <div style={{ marginTop: 6, background: COLORS.bg, borderRadius: 10, padding: "4px 10px", maxHeight: 260, overflowY: "auto" }}>
                        <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: COLORS.mutedLight, padding: "6px 0 2px" }}>
                          {rowTx.length} transaction{rowTx.length === 1 ? "" : "s"}
                        </div>
                        {rowTx.map((e, i) => (
                          <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5, padding: "5px 0", borderBottom: i < rowTx.length - 1 ? "1px solid " + COLORS.border : "none" }}>
                            <span style={{ color: COLORS.muted, display: "flex", alignItems: "center", gap: 6, minWidth: 0, overflow: "hidden" }}>
                              <span style={{ width: 6, height: 6, borderRadius: 2, background: catColor(e.category), flexShrink: 0 }} />
                              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {relDateLabel(e.date)}
                                {(drillable || groupBy === "account") ? " · " + e.category : ""}
                                {e.note ? " · " + e.note : ""}
                              </span>
                            </span>
                            <span className="mono" style={{ flexShrink: 0, marginLeft: 8 }}>{fmt(e.amount)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </SectionCard>

      {periodType !== "day" && weekdayData.some((d) => d.value > 0) && (
        <>
          <div style={{ height: 16 }} />
          <SectionCard title="Spending by Day of Week">
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={weekdayData} margin={{ top: 6, right: 6, bottom: 0, left: -8 }}>
                <CartesianGrid stroke={COLORS.border} strokeOpacity={0.7} vertical={false} />
                <XAxis dataKey="label" tick={chartAxisTick()} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={compactTick} tick={chartAxisTick()} tickLine={false} axisLine={false} width={40} />
                <Tooltip {...chartTooltipProps()} />
                <Bar dataKey="value" name="Spent" fill={COLORS.orange} radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </SectionCard>
        </>
      )}
    </div>
  );
}

function CompareRow({ label, current, previous, higherIsBetter }) {
  const diff = current - previous;
  const pct = previous !== 0 ? (diff / Math.abs(previous)) * 100 : (current !== 0 ? 100 : 0);
  const isUp = diff > 0;
  const good = higherIsBetter ? isUp : !isUp;
  const color = diff === 0 ? COLORS.muted : good ? COLORS.green : COLORS.rose;

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 2px" }}>
      <span style={{ fontSize: 13, fontWeight: 600 }}>{label}</span>
      <div style={{ textAlign: "right" }}>
        <div className="mono" style={{ fontSize: 14, fontWeight: 700 }}>{fmt(current)}</div>
        <div style={{ fontSize: 11, fontWeight: 700, color, display: "flex", alignItems: "center", gap: 3, justifyContent: "flex-end" }}>
          {diff === 0 ? "No change" : (
            <>
              {isUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
              {Math.abs(pct).toFixed(0)}% vs {fmt(previous)}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- financial report ---------- */

const REPORT_PERIODS = [["month", "This month"], ["lastMonth", "Last month"], ["90d", "Last 90 days"], ["year", "This year"]];

// The period a report covers, plus the comparison period: always the same
// length so changes are fair (this month so far vs the same days last month).
function reportRanges(kind, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monthName = (d, withYear) => d.toLocaleDateString("en-MY", withYear ? { month: "long", year: "numeric" } : { month: "long" });
  if (kind === "lastMonth") {
    const s = new Date(today.getFullYear(), today.getMonth() - 1, 1), e = new Date(today.getFullYear(), today.getMonth(), 0);
    const ps = new Date(today.getFullYear(), today.getMonth() - 2, 1), pe = new Date(today.getFullYear(), today.getMonth() - 1, 0);
    return { cur: [s, e], prev: [ps, pe], label: monthName(s, true), prevLabel: monthName(ps), isMonth: false };
  }
  if (kind === "90d") {
    const s = addDays(today, -89);
    return { cur: [s, today], prev: [addDays(s, -90), addDays(s, -1)], label: "Last 90 days", prevLabel: "the 90 days before", isMonth: false };
  }
  if (kind === "year") {
    const s = new Date(today.getFullYear(), 0, 1), ps = new Date(today.getFullYear() - 1, 0, 1);
    const pe = new Date(today.getFullYear() - 1, today.getMonth(), Math.min(today.getDate(), daysInMonth(today.getFullYear() - 1, today.getMonth() + 1)));
    return { cur: [s, today], prev: [ps, pe], label: `${today.getFullYear()} so far`, prevLabel: `the same period of ${today.getFullYear() - 1}`, isMonth: false };
  }
  const s = new Date(today.getFullYear(), today.getMonth(), 1);
  const ps = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const pe = new Date(ps.getFullYear(), ps.getMonth(), Math.min(today.getDate(), daysInMonth(ps.getFullYear(), ps.getMonth() + 1)));
  return { cur: [s, today], prev: [ps, pe], label: `${monthName(s, true)} so far`, prevLabel: `the same days of ${monthName(ps)}`, isMonth: true };
}

const pctText = (x) => `${Math.round(Math.abs(x) * 100)}%`;
const roundUp10 = (n) => Math.ceil(n / 10) * 10;

// Builds the whole report from the user's data: totals and changes, a health
// score, insights, wins and a prioritised list of actions. Pure, so the
// dashboard can show the score without rendering the full report.
function buildReport({ allEntries, accounts, budgets, masterBudgets, recurring, groups, kind }) {
  const r = reportRanges(kind);
  const [cs, ce] = r.cur.map(isoOf);
  const [ps, pe] = r.prev.map(isoOf);
  const entries = allEntries.filter((e) => !e.adjustment && e.type !== "transfer");
  const cur = entries.filter((e) => e.date >= cs && e.date <= ce);
  const prev = entries.filter((e) => e.date >= ps && e.date <= pe);
  const total = (arr, t) => arr.filter((e) => e.type === t).reduce((s, e) => s + e.amount, 0);
  const income = total(cur, "income"), expense = total(cur, "expense");
  const prevIncome = total(prev, "income"), prevExpense = total(prev, "expense");
  const net = income - expense, prevNet = prevIncome - prevExpense;
  const savingsRate = income > 0 ? net / income : null;
  const days = Math.max(1, Math.round((r.cur[1] - r.cur[0]) / 86400000) + 1);
  const today = new Date(); today.setHours(0, 0, 0, 0);

  // Spending by category group (or category when it has no group).
  const keyOf = (e) => parentOf(groups, e.type, e.category) || e.category;
  const byKey = (arr) => {
    const m = {};
    arr.filter((e) => e.type === "expense").forEach((e) => { const k = keyOf(e); m[k] = (m[k] || 0) + e.amount; });
    return m;
  };
  const curCats = byKey(cur), prevCats = byKey(prev);
  const catRows = [...new Set([...Object.keys(curCats), ...Object.keys(prevCats)])]
    .map((name) => {
      const c = curCats[name] || 0, p = prevCats[name] || 0;
      return { name, cur: c, prev: p, change: c - p, pct: p > 0 ? (c - p) / p : null, share: expense > 0 ? c / expense : 0 };
    })
    .filter((x) => x.cur > 0 || x.prev > 0)
    .sort((a, b) => b.cur - a.cur);
  const increases = catRows.filter((x) => x.prev > 0 && x.change >= 30 && x.pct >= 0.2).sort((a, b) => b.change - a.change);
  const decreases = catRows.filter((x) => x.prev > 0 && x.change <= -30 && x.pct <= -0.2).sort((a, b) => a.change - b.change);

  // Merchants / payees by note.
  const merch = {};
  cur.filter((e) => e.type === "expense" && (e.note || "").trim()).forEach((e) => {
    const k = e.note.trim().toLowerCase();
    (merch[k] = merch[k] || { name: e.note.trim(), total: 0, count: 0 });
    merch[k].total += e.amount; merch[k].count += 1;
  });
  const merchants = Object.values(merch).sort((a, b) => b.total - a.total).slice(0, 5);

  // Large / unusual purchases, judged against the typical expense of the last 90 days.
  const last90 = entries.filter((e) => e.type === "expense" && e.date >= isoOf(addDays(today, -89)) && e.date <= isoOf(today));
  const sortedAmts = last90.map((e) => e.amount).sort((a, b) => a - b);
  const median = sortedAmts.length ? sortedAmts[Math.floor(sortedAmts.length / 2)] : 0;
  const largest = cur.filter((e) => e.type === "expense").sort((a, b) => b.amount - a.amount).slice(0, 3)
    .map((e) => ({ ...e, unusual: median > 0 && e.amount >= Math.max(150, median * 3) }));

  // Weekday vs weekend daily spend.
  let wkDays = 0, weDays = 0;
  for (let d = new Date(r.cur[0]); d <= r.cur[1]; d = addDays(d, 1)) { const g = d.getDay(); if (g === 0 || g === 6) weDays += 1; else wkDays += 1; }
  const weekendSpend = cur.filter((e) => e.type === "expense" && [0, 6].includes(parseLocal(e.date).getDay())).reduce((s, e) => s + e.amount, 0);
  const weekdaySpend = expense - weekendSpend;
  const weekendAvg = weDays ? weekendSpend / weDays : 0, weekdayAvg = wkDays ? weekdaySpend / wkDays : 0;

  // Balance and cash cushion (months of spending the balance covers).
  const balance = accounts.reduce((s, a) => s + (a.initialBalance || 0), 0)
    + allEntries.reduce((s, e) => (e.type === "transfer" ? s : s + (e.type === "income" ? e.amount : -e.amount)), 0);
  const avgMonthlySpend = last90.reduce((s, e) => s + e.amount, 0) / 3;
  const runway = avgMonthlySpend > 0 ? balance / avgMonthlySpend : null;

  // Recurring commitments, as a monthly amount.
  const recurringItems = (recurring || []).filter((x) => x.active && !isRecurringEnded(x))
    .map((x) => ({ ...x, monthly: x.amount * ((x.frequency || "monthly") === "weekly" ? 52 / 12 : 1) }));
  const recurringOut = recurringItems.filter((x) => x.type === "expense").reduce((s, x) => s + x.monthly, 0);
  const recurringIn = recurringItems.filter((x) => x.type === "income").reduce((s, x) => s + x.monthly, 0);
  const monthlyIncomeEst = Math.max(recurringIn, (entries.filter((e) => e.type === "income" && e.date >= isoOf(addDays(today, -89))).reduce((s, e) => s + e.amount, 0)) / 3);

  // Money owed to you.
  const owed = [];
  allEntries.forEach((e) => (e.debts || []).forEach((d) => { if (!d.settled) owed.push({ ...d, date: e.date, note: e.note }); }));
  const owedTotal = owed.reduce((s, d) => s + d.amount, 0);
  const owedPeople = new Set(owed.map((d) => d.name.trim().toLowerCase())).size;
  const oldestOwed = owed.length ? owed.reduce((a, b) => (a.date < b.date ? a : b)) : null;
  const oldestOwedDays = oldestOwed ? Math.round((today - parseLocal(oldestOwed.date)) / 86400000) : 0;

  // This month's budgets (always the current month, whatever the report period).
  const mRange = periodRange("monthly", today);
  const expBudgets = (budgets && budgets.expense) || {};
  const budgetChecks = Object.entries(expBudgets).filter(([, p]) => p.monthly != null).map(([cat, p]) => {
    const scope = categoryScope(groups, "expense", cat);
    const spent = allEntries.filter((e) => e.type === "expense" && !isExcludedFrom(e, "monthly") && scope.includes(e.category) && e.date >= mRange.start && e.date <= mRange.end).reduce((s, e) => s + e.amount, 0);
    return { cat, lim: p.monthly, spent, status: budgetStatus(p.monthly, spent, false) };
  });
  const masterMonthly = masterBudgets && masterBudgets.expense && masterBudgets.expense.monthly;
  const monthSpent = allEntries.filter((e) => e.type === "expense" && !isExcludedFrom(e, "monthly") && e.date >= mRange.start && e.date <= mRange.end).reduce((s, e) => s + e.amount, 0);
  const budgetedNames = new Set(Object.keys(expBudgets).filter((k) => Object.keys(expBudgets[k]).length > 0));
  const hasAnyBudget = budgetedNames.size > 0 || !!(masterBudgets && masterBudgets.expense && Object.keys(masterBudgets.expense).length);

  // Month pace: where this month's spending is heading.
  let pace = null;
  if (r.isMonth) {
    const dom = today.getDate(), dim = daysInMonth(today.getFullYear(), today.getMonth() + 1);
    const projected = dom > 0 ? (monthSpent / dom) * dim : 0;
    const lastFull = entries.filter((e) => e.type === "expense" && e.date >= isoOf(new Date(today.getFullYear(), today.getMonth() - 1, 1)) && e.date <= isoOf(new Date(today.getFullYear(), today.getMonth(), 0))).reduce((s, e) => s + e.amount, 0);
    const ref = masterMonthly ? { amount: masterMonthly, label: "your monthly budget" } : lastFull > 0 ? { amount: lastFull, label: "last month's spending" } : null;
    pace = { projected, ref, daysLeft: dim - dom, spent: monthSpent, dailyAllowance: ref && dim - dom > 0 ? Math.max(0, (ref.amount - monthSpent) / (dim - dom)) : null };
  }

  // Health score (0-100) from four parts.
  const spendTrend = prevExpense > 0 ? (expense / days) / (prevExpense / Math.max(1, Math.round((r.prev[1] - r.prev[0]) / 86400000) + 1)) - 1 : 0;
  const parts = [
    { id: "savings", label: "Savings rate", max: 35,
      score: savingsRate == null ? (expense > 0 ? 0 : 17) : Math.max(0, Math.min(35, (savingsRate / 0.2) * 35)),
      note: savingsRate == null ? "No income logged this period" : `Saving ${savingsRate < 0 ? "−" : ""}${pctText(savingsRate)} of income (aim for 20%+)` },
    { id: "budgets", label: "Budgets", max: 25,
      score: budgetChecks.length ? 25 * (budgetChecks.filter((b) => b.status !== "over").length / budgetChecks.length) : (hasAnyBudget ? 18 : 8),
      note: budgetChecks.length ? `${budgetChecks.filter((b) => b.status !== "over").length} of ${budgetChecks.length} monthly budgets on track` : "No monthly category budgets yet" },
    { id: "cushion", label: "Cash cushion", max: 25,
      score: runway == null ? 12 : Math.max(0, Math.min(25, (runway / 6) * 25)),
      note: runway == null ? "Not enough spending history yet" : `Balance covers about ${runway < 0 ? 0 : runway.toFixed(1)} months of spending` },
    { id: "trend", label: "Spending trend", max: 15,
      score: spendTrend <= 0.05 ? 15 : Math.max(0, 15 - ((spendTrend - 0.05) / 0.25) * 15),
      note: prevExpense > 0 ? `Daily spending ${spendTrend >= 0 ? "up" : "down"} ${pctText(spendTrend)} vs ${r.prevLabel}` : "No earlier period to compare yet" },
  ];
  const score = Math.round(parts.reduce((s, p) => s + p.score, 0));
  const grade = score >= 80 ? "Excellent" : score >= 60 ? "Good" : score >= 40 ? "Fair" : "Needs attention";

  // Actions, highest priority first. `go` names where the button takes you.
  const actions = [];
  budgetChecks.filter((b) => b.status === "over").forEach((b) => actions.push({ pr: 3, kind: "warn",
    title: `Over your ${b.cat} budget by ${fmt(b.spent - b.lim)}`,
    detail: `You've spent ${fmt(b.spent)} of ${fmt(b.lim)} this month. Pause non-essential ${b.cat.toLowerCase()} spending or adjust the limit if it was unrealistic.`,
    go: { tab: "budgets", label: "Review budget" } }));
  if (pace && pace.ref && pace.projected > pace.ref.amount * 1.05) actions.push({ pr: 3, kind: "warn",
    title: `On pace to spend ${fmt(pace.projected)} this month`,
    detail: `That's ${fmt(pace.projected - pace.ref.amount)} above ${pace.ref.label}.` + (pace.spent >= pace.ref.amount
      ? ` You've already passed it by ${fmt(pace.spent - pace.ref.amount)}, so hold off on non-essential spending for the rest of the month.`
      : pace.dailyAllowance != null ? ` Keep spending under ${fmt(pace.dailyAllowance)} a day for the remaining ${pace.daysLeft} days to stay within it.` : ""),
    go: { tab: "ledger", period: "month", label: "See this month" } });
  if (income > 0 && net < 0) actions.push({ pr: 3, kind: "warn",
    title: `You spent ${fmt(-net)} more than you earned`,
    detail: `Spending ${fmt(expense)} against ${fmt(income)} income. Start with your biggest category${catRows[0] ? ` — ${catRows[0].name} (${fmt(catRows[0].cur)})` : ""}.`,
    go: catRows[0] ? { tab: "ledger", category: catRows[0].name, label: `View ${catRows[0].name}` } : { tab: "ledger", label: "View ledger" } });
  else if (savingsRate != null && savingsRate < 0.2 && income > 0) {
    const gap = income * 0.2 - net;
    actions.push({ pr: savingsRate < 0.1 ? 2 : 1, kind: "tip",
      title: `Lift your savings rate from ${pctText(savingsRate)} to 20%`,
      detail: `Spending ${fmt(gap)} less this period would get you there${catRows[0] ? ` — e.g. trimming ${catRows[0].name}, your largest category` : ""}.`,
      go: { tab: "insights", label: "Open Insights" } });
  }
  if (income === 0 && expense > 0) actions.push({ pr: 2, kind: "tip",
    title: "No income logged for this period",
    detail: "Log your salary or other income so your savings rate and report are accurate. Set it as a recurring item if it comes regularly.",
    go: { quick: "income", label: "Add income" } });
  increases.slice(0, 2).forEach((x) => actions.push({ pr: 2, kind: "tip",
    title: `${x.name} spending is up ${pctText(x.pct)}`,
    detail: `${fmt(x.cur)} vs ${fmt(x.prev)} in ${r.prevLabel} (+${fmt(x.change)}). Check whether that was planned.`,
    go: { tab: "ledger", category: x.name, label: `View ${x.name}` } }));
  if (!hasAnyBudget && expense > 0) actions.push({ pr: 2, kind: "tip",
    title: "Set up your first budgets",
    detail: `Start with your top categories${catRows.length ? ` (${catRows.slice(0, 3).map((x) => x.name).join(", ")})` : ""} — limits near your recent average are easiest to keep.`,
    go: { tab: "budgets", label: "Set budgets" } });
  else catRows.filter((x) => x.share >= 0.15 && x.name !== "Other" && !budgetedNames.has(x.name) && !childrenOf(groups, "expense", x.name).some((c) => budgetedNames.has(c)))
    .slice(0, 2).forEach((x) => {
      const avg = last90.filter((e) => keyOf(e) === x.name).reduce((s, e) => s + e.amount, 0) / 3;
      actions.push({ pr: 1, kind: "tip",
        title: `Give ${x.name} a budget`,
        detail: `It's ${pctText(x.share)} of your spending (${fmt(x.cur)}) with no limit set.${avg > 0 ? ` A monthly limit around ${fmt(roundUp10(avg))} matches your recent average.` : ""}`,
        go: { tab: "budgets", label: "Set budget" } });
    });
  if (runway != null && avgMonthlySpend > 0 && runway < 3) actions.push({ pr: runway < 1 ? 3 : 2, kind: runway < 1 ? "warn" : "tip",
    title: runway < 1 ? "Your cash cushion is under one month" : `Build your cushion to 3 months (${fmt(avgMonthlySpend * 3)})`,
    detail: `Your balance of ${fmt(balance)} covers about ${Math.max(0, runway).toFixed(1)} months at your recent spending of ${fmt(avgMonthlySpend)}/month. An emergency fund of 3–6 months protects you from surprises.`,
    go: { tab: "accounts", label: "View accounts" } });
  if (monthlyIncomeEst > 0 && recurringOut / monthlyIncomeEst > 0.3) actions.push({ pr: 1, kind: "tip",
    title: `Recurring bills take ${pctText(recurringOut / monthlyIncomeEst)} of your income`,
    detail: `${fmt(recurringOut)} a month across ${recurringItems.filter((x) => x.type === "expense").length} items. Cancel or renegotiate anything you no longer use.`,
    go: { tab: "recurring", label: "Review recurring" } });
  if (owedTotal > 0 && oldestOwedDays >= 14) actions.push({ pr: 1, kind: "tip",
    title: `Collect ${fmt(owedTotal)} owed to you`,
    detail: `${owedPeople} ${owedPeople === 1 ? "person owes" : "people owe"} you; the oldest is ${oldestOwedDays} days old (${oldestOwed.note || "a shared cost"}). A friendly reminder usually does it.`,
    go: { tab: "debts", label: "Open Debts" } });
  const otherRow = catRows.find((x) => x.name === "Other");
  if (otherRow && otherRow.share >= 0.15) actions.push({ pr: 0, kind: "tip",
    title: `${fmt(otherRow.cur)} is filed under "Other"`,
    detail: `That's ${pctText(otherRow.share)} of spending. Recategorise it so your budgets and insights are accurate.`,
    go: { tab: "ledger", category: "Other", label: "Recategorise" } });
  if (weekendAvg > weekdayAvg * 1.5 && weekendSpend > 100 && weDays > 0 && wkDays > 0) actions.push({ pr: 0, kind: "tip",
    title: `Weekends cost ${(weekendAvg / Math.max(1, weekdayAvg)).toFixed(1)}× more per day`,
    detail: `${fmt(weekendAvg)} a day on weekends vs ${fmt(weekdayAvg)} on weekdays. Planning weekend plans ahead is an easy win.`,
    go: { tab: "insights", label: "See pattern" } });
  largest.filter((e) => e.unusual).slice(0, 1).forEach((e) => actions.push({ pr: 0, kind: "info",
    title: `Unusually large: ${fmt(e.amount)} at ${e.note || e.category}`,
    detail: `On ${formatDateRange(e.date, e.date)} — about ${(e.amount / median).toFixed(0)}× your typical purchase. Make sure it's correct and expected.`,
    go: { tab: "ledger", category: e.category, label: "Find it" } }));
  actions.sort((a, b) => b.pr - a.pr);

  // Wins worth celebrating.
  const wins = [];
  if (savingsRate != null && savingsRate >= 0.2) wins.push(`You saved ${pctText(savingsRate)} of your income (${fmt(net)}) — above the 20% guideline.`);
  if (prevExpense > 0 && spendTrend < -0.05) wins.push(`Daily spending is down ${pctText(spendTrend)} vs ${r.prevLabel}.`);
  decreases.slice(0, 2).forEach((x) => wins.push(`${x.name} spending dropped ${pctText(x.pct)} (−${fmt(-x.change)}).`));
  if (budgetChecks.length && budgetChecks.every((b) => b.status !== "over")) wins.push(`All ${budgetChecks.length} monthly budgets are within their limits so far.`);
  if (runway != null && runway >= 6) wins.push(`Your balance covers ${runway.toFixed(1)} months of spending — a solid cushion.`);
  if (prevNet < 0 && net > 0) wins.push(`You moved from a deficit to saving ${fmt(net)}.`);

  return {
    r, cs, ce, income, expense, prevIncome, prevExpense, net, prevNet, savingsRate, days,
    catRows, merchants, largest, median, weekendAvg, weekdayAvg, balance, avgMonthlySpend, runway,
    recurringItems, recurringOut, recurringIn, monthlyIncomeEst, owedTotal, owedPeople, oldestOwedDays,
    budgetChecks, masterMonthly, monthSpent, pace, parts, score, grade, actions, wins,
    txCount: cur.length,
  };
}

function scoreColor(score) {
  return score >= 80 ? COLORS.green : score >= 60 ? COLORS.blue : score >= 40 ? COLORS.amber : COLORS.rose;
}

function ReportDelta({ cur, prev, higherIsBetter, prevLabel }) {
  if (!prev && !cur) return null;
  if (!prev) return <span style={{ color: COLORS.mutedLight }}>No data for {prevLabel}</span>;
  const diff = cur - prev;
  const pct = diff / Math.abs(prev);
  const good = higherIsBetter ? diff >= 0 : diff <= 0;
  if (Math.abs(diff) < 0.005) return <span style={{ color: COLORS.muted }}>Same as {prevLabel}</span>;
  return (
    <span style={{ color: good ? COLORS.green : COLORS.rose, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 3 }}>
      {diff > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{pctText(pct)} vs {fmt(prev)}
    </span>
  );
}

function Report({ allEntries, accounts, budgets, masterBudgets, recurring, groups, onGoTab, onGoLedgerFiltered, onQuickAction }) {
  const [kind, setKind] = useState("month");
  const [showAllActions, setShowAllActions] = useState(false);
  const rep = useMemo(() => buildReport({ allEntries, accounts, budgets, masterBudgets, recurring, groups, kind }),
    [allEntries, accounts, budgets, masterBudgets, recurring, groups, kind]);

  const runAction = (go) => {
    if (!go) return;
    if (go.quick) onQuickAction(go.quick);
    else if (go.tab === "ledger") onGoLedgerFiltered(go.period || null, go.category || null);
    else onGoTab(go.tab);
  };
  const pill = (active) => ({
    padding: "7px 13px", borderRadius: 999, border: "1px solid " + (active ? COLORS.orange : COLORS.border),
    background: active ? COLORS.orangeLight : COLORS.card, color: active ? COLORS.orangeDark : COLORS.muted, fontSize: 12, fontWeight: 700, cursor: "pointer"
  });
  const sColor = scoreColor(rep.score);
  const shownActions = showAllActions ? rep.actions : rep.actions.slice(0, 6);
  const kindStyle = {
    warn: { color: COLORS.rose, bg: COLORS.roseLight, Icon: AlertTriangle, label: "Priority" },
    tip: { color: COLORS.orangeDark, bg: COLORS.orangeLight, Icon: Lightbulb, label: "Suggestion" },
    info: { color: COLORS.blue, bg: COLORS.blueLight, Icon: Receipt, label: "Check" },
  };
  const rowLine = (i, n) => ({ borderBottom: i < n - 1 ? "1px solid " + COLORS.border : "none" });
  const empty = rep.txCount === 0;

  return (
    <div className="report-page">
      <SectionCard title="Financial Report" icon={<FileText size={13} />} right={
        <button className="no-print" onClick={() => window.print()} style={{
          display: "flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 999, border: "1px solid " + COLORS.border,
          background: COLORS.card, color: COLORS.muted, fontSize: 12, fontWeight: 700, cursor: "pointer"
        }}><Printer size={13} /> Save as PDF</button>
      }>
        <div className="no-print" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
          {REPORT_PERIODS.map(([id, label]) => <button key={id} onClick={() => setKind(id)} style={pill(kind === id)}>{label}</button>)}
        </div>
        <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-0.01em" }}>{rep.r.label}</div>
        <div style={{ fontSize: 12.5, color: COLORS.muted, marginTop: 2 }}>
          {formatDateRange(rep.cs, rep.ce)} · {rep.txCount} transaction{rep.txCount === 1 ? "" : "s"} · compared with {rep.r.prevLabel}
        </div>
      </SectionCard>

      {empty ? (
        <>
          <div style={{ height: 16 }} />
          <SectionCard><EmptyNote>No income or expenses in this period yet. Log a few transactions (or pick a longer period) and your report will fill in.</EmptyNote></SectionCard>
        </>
      ) : (
        <>
          <div style={{ height: 16 }} />
          {/* Health score */}
          <SectionCard title="Financial Health" icon={<ShieldCheck size={13} />}>
            <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
              <div style={{ position: "relative" }}>
                <BudgetRing pct={rep.score} color={sColor} size={112} stroke={11} label={rep.score} />
              </div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: 12, color: COLORS.muted, fontWeight: 700 }}>Health score</div>
                <div style={{ fontSize: 26, fontWeight: 800, color: sColor, letterSpacing: "-0.02em" }}>{rep.score}<span style={{ fontSize: 15, color: COLORS.mutedLight }}> / 100</span> · {rep.grade}</div>
                <div style={{ fontSize: 12, color: COLORS.muted, marginTop: 2 }}>Based on how much you save, your budgets, your cash cushion and your spending trend.</div>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, marginTop: 16 }}>
              {rep.parts.map((p) => {
                const ratio = p.score / p.max;
                const col = ratio >= 0.75 ? COLORS.green : ratio >= 0.45 ? COLORS.amber : COLORS.rose;
                return (
                  <div key={p.id} style={{ background: COLORS.raised, border: "1px solid " + COLORS.cardBorder, borderRadius: 14, padding: "11px 13px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
                      <span>{p.label}</span><span className="mono" style={{ color: COLORS.muted }}>{Math.round(p.score)}/{p.max}</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 4, background: COLORS.border, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${ratio * 100}%`, background: col, borderRadius: 4 }} />
                    </div>
                    <div style={{ fontSize: 11.5, color: COLORS.muted, marginTop: 6 }}>{p.note}</div>
                  </div>
                );
              })}
            </div>
          </SectionCard>

          <div style={{ height: 16 }} />
          {/* Summary */}
          <SectionCard title="Summary">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
              {[
                { label: "Income", value: fmt(rep.income), icon: <TrendingUp size={13} />, color: COLORS.green, delta: <ReportDelta cur={rep.income} prev={rep.prevIncome} higherIsBetter prevLabel={rep.r.prevLabel} /> },
                { label: "Spending", value: fmt(rep.expense), icon: <TrendingDown size={13} />, color: COLORS.rose, delta: <ReportDelta cur={rep.expense} prev={rep.prevExpense} higherIsBetter={false} prevLabel={rep.r.prevLabel} /> },
                { label: rep.net >= 0 ? "Saved" : "Overspent", value: fmt(Math.abs(rep.net)), icon: <Wallet size={13} />, color: rep.net >= 0 ? COLORS.green : COLORS.rose, delta: <ReportDelta cur={rep.net} prev={rep.prevNet} higherIsBetter prevLabel={rep.r.prevLabel} /> },
                { label: "Savings rate", value: rep.savingsRate == null ? "—" : `${rep.savingsRate < 0 ? "−" : ""}${pctText(rep.savingsRate)}`, icon: <Target size={13} />, color: COLORS.blue, delta: <span style={{ color: COLORS.muted }}>{fmt(rep.expense / rep.days)} spent per day</span> },
              ].map((s) => (
                <div key={s.label} style={{ background: COLORS.raised, border: "1px solid " + COLORS.cardBorder, borderRadius: 16, padding: "13px 14px", minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 10.5, color: COLORS.muted, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 800, marginBottom: 8 }}>
                    <span style={{ width: 24, height: 24, borderRadius: 8, background: withAlpha(s.color, "1F"), color: s.color, display: "flex", alignItems: "center", justifyContent: "center" }}>{s.icon}</span>{s.label}
                  </div>
                  <div className="mono" style={{ fontSize: "clamp(16px, 4.6vw, 20px)", fontWeight: 800, overflowWrap: "anywhere" }}>{s.value}</div>
                  <div style={{ fontSize: 11, marginTop: 4 }}>{s.delta}</div>
                </div>
              ))}
            </div>
            {rep.pace && (
              <div style={{ marginTop: 12, padding: "11px 13px", borderRadius: 14, background: COLORS.raised, border: "1px solid " + COLORS.cardBorder, fontSize: 12.5, color: COLORS.muted, lineHeight: 1.5 }}>
                <strong style={{ color: COLORS.text }}>Month pace:</strong> {fmt(rep.pace.spent)} spent so far, heading for about <strong style={{ color: COLORS.text }}>{fmt(rep.pace.projected)}</strong> by month end
                {rep.pace.ref ? <> ({rep.pace.projected > rep.pace.ref.amount ? `${fmt(rep.pace.projected - rep.pace.ref.amount)} over` : `${fmt(rep.pace.ref.amount - rep.pace.projected)} under`} {rep.pace.ref.label}).</> : "."}
              </div>
            )}
          </SectionCard>

          <div style={{ height: 16 }} />
          {/* Actions */}
          <SectionCard title="What to do next" icon={<Lightbulb size={13} />}>
            {rep.actions.length === 0 ? (
              <EmptyNote>Nothing urgent — your finances look on track for this period. Keep logging and check back next week.</EmptyNote>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {shownActions.map((a, i) => {
                  const k = kindStyle[a.kind] || kindStyle.tip;
                  return (
                    <div key={i} style={{ display: "flex", gap: 12, padding: "12px 13px", borderRadius: 14, background: COLORS.raised, border: "1px solid " + (a.kind === "warn" ? withAlpha(COLORS.rose, "55") : COLORS.cardBorder) }}>
                      <span style={{ width: 30, height: 30, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><k.Icon size={15} /></span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <span style={{ fontSize: 13.5, fontWeight: 800 }}>{a.title}</span>
                          <span style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: k.color }}>{k.label}</span>
                        </div>
                        <div style={{ fontSize: 12.5, color: COLORS.muted, marginTop: 3, lineHeight: 1.5 }}>{a.detail}</div>
                        {a.go && (
                          <button className="no-print" onClick={() => runAction(a.go)} style={{
                            marginTop: 8, display: "inline-flex", alignItems: "center", gap: 4, padding: "6px 11px", borderRadius: 999,
                            border: "1px solid " + COLORS.border, background: COLORS.card, color: COLORS.text, fontSize: 12, fontWeight: 700, cursor: "pointer"
                          }}>{a.go.label} <ChevronRight size={13} /></button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {rep.actions.length > 6 && (
                  <button className="no-print" onClick={() => setShowAllActions((v) => !v)} style={{
                    background: "none", border: "1px dashed " + COLORS.border, borderRadius: 999, padding: "7px 12px",
                    fontSize: 12, fontWeight: 700, color: COLORS.muted, cursor: "pointer"
                  }}>{showAllActions ? "Show fewer" : `Show all ${rep.actions.length}`}</button>
                )}
              </div>
            )}
          </SectionCard>

          {rep.wins.length > 0 && (
            <>
              <div style={{ height: 16 }} />
              <SectionCard title="What went well" icon={<CheckCircle2 size={13} />}>
                {rep.wins.map((w, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 2px", ...rowLine(i, rep.wins.length) }}>
                    <CheckCircle2 size={16} style={{ color: COLORS.green, flexShrink: 0, marginTop: 1 }} />
                    <span style={{ fontSize: 13, lineHeight: 1.5 }}>{w}</span>
                  </div>
                ))}
              </SectionCard>
            </>
          )}

          <div style={{ height: 16 }} />
          {/* Where money went */}
          <SectionCard title="Where your money went">
            {rep.catRows.filter((x) => x.cur > 0).length === 0 ? <EmptyNote>No spending in this period.</EmptyNote> : rep.catRows.filter((x) => x.cur > 0).slice(0, 8).map((x, i, arr) => (
              <div key={x.name} style={{ padding: "9px 2px", ...rowLine(i, arr.length) }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 5 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 700, minWidth: 0 }}>
                    <span style={{ width: 9, height: 9, borderRadius: 3, background: catColor(x.name), flexShrink: 0 }} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.name}</span>
                  </span>
                  <span className="mono" style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap" }}>{fmt(x.cur)} <span style={{ color: COLORS.mutedLight, fontWeight: 600, fontSize: 11 }}>· {pctText(x.share)}</span></span>
                </div>
                <div style={{ height: 5, borderRadius: 3, background: COLORS.border, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${x.share * 100}%`, background: catColor(x.name), borderRadius: 3 }} />
                </div>
                <div style={{ fontSize: 11, marginTop: 4, color: COLORS.muted }}>
                  {x.prev > 0 ? (
                    <span style={{ color: x.change > 0 ? COLORS.rose : x.change < 0 ? COLORS.green : COLORS.muted, fontWeight: 700 }}>
                      {x.change > 0 ? "▲" : x.change < 0 ? "▼" : "•"} {x.change === 0 ? "No change" : `${pctText(x.pct)} (${x.change > 0 ? "+" : "−"}${fmt(Math.abs(x.change))})`}
                    </span>
                  ) : <span>New this period</span>}
                  <span> vs {rep.r.prevLabel}</span>
                </div>
              </div>
            ))}
          </SectionCard>

          <div style={{ height: 16 }} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            <SectionCard title="Top places you spent" icon={<Store size={13} />}>
              {rep.merchants.length === 0 ? <EmptyNote>Add notes to your expenses to see where you spend most.</EmptyNote> : rep.merchants.map((m, i) => (
                <div key={m.name} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "8px 2px", ...rowLine(i, rep.merchants.length) }}>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 13, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name}</span>
                    <span style={{ fontSize: 11, color: COLORS.muted }}>{m.count} visit{m.count === 1 ? "" : "s"} · avg {fmt(m.total / m.count)}</span>
                  </span>
                  <span className="mono" style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap" }}>{fmt(m.total)}</span>
                </div>
              ))}
            </SectionCard>
            <SectionCard title="Largest purchases" icon={<Receipt size={13} />}>
              {rep.largest.length === 0 ? <EmptyNote>No expenses in this period.</EmptyNote> : rep.largest.map((e, i) => (
                <div key={e.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "8px 2px", ...rowLine(i, rep.largest.length) }}>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 13, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.note || e.category}</span>
                    <span style={{ fontSize: 11, color: COLORS.muted }}>{relDateLabel(e.date)} · {e.category}{e.unusual ? " · unusually large" : ""}</span>
                  </span>
                  <span className="mono" style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", color: e.unusual ? COLORS.rose : COLORS.text }}>{fmt(e.amount)}</span>
                </div>
              ))}
            </SectionCard>
          </div>

          <div style={{ height: 16 }} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            <SectionCard title="Cash cushion" icon={<ShieldCheck size={13} />}>
              <div className="mono" style={{ fontSize: 22, fontWeight: 800 }}>{rep.runway == null ? "—" : `${Math.max(0, rep.runway).toFixed(1)} months`}</div>
              <div style={{ fontSize: 12.5, color: COLORS.muted, marginTop: 4, lineHeight: 1.5 }}>
                Your total balance of {fmt(rep.balance)} at your recent spending of {fmt(rep.avgMonthlySpend)}/month. A healthy emergency fund is 3–6 months ({fmt(rep.avgMonthlySpend * 3)}–{fmt(rep.avgMonthlySpend * 6)}).
              </div>
            </SectionCard>
            <SectionCard title="Spending pattern" icon={<CalendarDays size={13} />}>
              <div style={{ display: "flex", gap: 10 }}>
                {[["Weekdays", rep.weekdayAvg], ["Weekends", rep.weekendAvg]].map(([label, v]) => (
                  <div key={label} style={{ flex: 1, background: COLORS.raised, border: "1px solid " + COLORS.cardBorder, borderRadius: 14, padding: "10px 12px" }}>
                    <div style={{ fontSize: 11, color: COLORS.muted, fontWeight: 700 }}>{label}</div>
                    <div className="mono" style={{ fontSize: 16, fontWeight: 800 }}>{fmt(v)}</div>
                    <div style={{ fontSize: 10.5, color: COLORS.mutedLight }}>per day</div>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>

          <div style={{ height: 16 }} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            <SectionCard title="Recurring commitments" icon={<Repeat size={13} />}>
              {rep.recurringItems.filter((x) => x.type === "expense").length === 0 ? <EmptyNote>No active recurring bills.</EmptyNote> : (
                <>
                  <div style={{ fontSize: 12.5, color: COLORS.muted, marginBottom: 8 }}>
                    <strong className="mono" style={{ color: COLORS.text, fontSize: 15 }}>{fmt(rep.recurringOut)}</strong> a month
                    {rep.monthlyIncomeEst > 0 ? ` · ${pctText(rep.recurringOut / rep.monthlyIncomeEst)} of your typical income` : ""}
                  </div>
                  {rep.recurringItems.filter((x) => x.type === "expense").sort((a, b) => b.monthly - a.monthly).slice(0, 5).map((x, i, arr) => (
                    <div key={x.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, padding: "6px 2px", ...rowLine(i, arr.length) }}>
                      <span>{x.name}</span><span className="mono" style={{ fontWeight: 700 }}>{fmt(x.monthly)}/mo</span>
                    </div>
                  ))}
                </>
              )}
            </SectionCard>
            <SectionCard title="Money owed to you" icon={<Users size={13} />}>
              {rep.owedTotal === 0 ? <EmptyNote>Nobody owes you anything right now.</EmptyNote> : (
                <div style={{ fontSize: 12.5, color: COLORS.muted, lineHeight: 1.5 }}>
                  <div className="mono" style={{ fontSize: 22, fontWeight: 800, color: COLORS.green }}>{fmt(rep.owedTotal)}</div>
                  from {rep.owedPeople} {rep.owedPeople === 1 ? "person" : "people"}; the oldest has been waiting {rep.oldestOwedDays} day{rep.oldestOwedDays === 1 ? "" : "s"}.
                </div>
              )}
            </SectionCard>
          </div>

          <div style={{ fontSize: 11, color: COLORS.mutedLight, textAlign: "center", margin: "16px 8px 0" }}>
            Generated {new Date().toLocaleDateString("en-MY", { day: "numeric", month: "long", year: "numeric" })} from your logged transactions. Balance adjustments and transfers aren't counted as income or spending. Suggestions are general guidance, not financial advice.
          </div>
        </>
      )}
    </div>
  );
}

// Compact dashboard teaser for the report: score, grade and how many actions.
function ReportTeaser({ allEntries, accounts, budgets, masterBudgets, recurring, groups, onOpen }) {
  const rep = useMemo(() => buildReport({ allEntries, accounts, budgets, masterBudgets, recurring, groups, kind: "month" }),
    [allEntries, accounts, budgets, masterBudgets, recurring, groups]);
  if (rep.txCount === 0) return null;
  const col = scoreColor(rep.score);
  const urgent = rep.actions.filter((a) => a.pr >= 3).length;
  return (
    <button onClick={onOpen} style={{
      width: "100%", textAlign: "left", display: "flex", alignItems: "center", gap: 14, cursor: "pointer",
      background: COLORS.card, border: "1px solid " + COLORS.cardBorder, borderRadius: 20, padding: "14px 16px", boxShadow: SHADOW, color: COLORS.text
    }}>
      <BudgetRing pct={rep.score} color={col} size={52} stroke={6} label={rep.score} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 11, color: COLORS.muted, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em" }}>Monthly report</span>
        <span style={{ display: "block", fontSize: 14.5, fontWeight: 800 }}>Health {rep.score}/100 · <span style={{ color: col }}>{rep.grade}</span></span>
        <span style={{ display: "block", fontSize: 12, color: COLORS.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {rep.actions.length ? `${rep.actions.length} suggestion${rep.actions.length === 1 ? "" : "s"}${urgent ? ` · ${urgent} need attention` : ""}` : "Everything looks on track"}
        </span>
      </span>
      <ChevronRight size={18} style={{ color: COLORS.mutedLight, flexShrink: 0 }} />
    </button>
  );
}

/* ---------- budgets ---------- */

// Status of one budget/goal. Budgets are about staying under a ceiling
// (over = bad); income goals are about reaching a target (reached = good).
function budgetStatus(lim, spent, isGoal) {
  const pct = lim > 0 ? (spent / lim) * 100 : 0;
  if (isGoal) return pct >= 100 ? "reached" : pct >= 70 ? "close" : "progress";
  return spent > lim ? "over" : pct >= 70 ? "near" : "ok";
}
function budgetStatusColor(status) {
  return { over: COLORS.rose, near: COLORS.amber, ok: COLORS.green, reached: COLORS.green, close: COLORS.amber, progress: COLORS.blue }[status];
}
const BUDGET_STATUS_LABEL = { over: "Over budget", near: "Near limit", ok: "On track", reached: "Goal reached", close: "Almost there", progress: "In progress" };

function BudgetRing({ pct, color, size = 76, stroke = 8, label }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const shown = Math.max(0, Math.min(100, pct));
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)", display: "block" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={COLORS.border} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={circ * (1 - shown / 100)} style={{ transition: "stroke-dashoffset .5s ease" }} />
      </svg>
      <div className="mono" style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size >= 90 ? 18 : size >= 60 ? 14 : 11, fontWeight: 800 }}>
        {label != null ? label : `${Math.round(pct)}%`}
      </div>
    </div>
  );
}

// One budget (or goal): ring + amounts + date range, with inline edit/remove and
// an expandable list of the transactions that make up the total. With no limit
// set it turns into a small "set a limit" prompt (used for master budgets).
function BudgetCard({ title, subtitle, dotColor, lim, spent, isGoal, rangeLabel, transactions, onSet, onRemove, emptyHint }) {
  const narrow = useIsNarrow();
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(lim || "");
  const [showTx, setShowTx] = useState(false);
  useEffect(() => { setVal(lim || ""); }, [lim]);

  const save = () => {
    const n = parseFloat(val);
    if (!n || n <= 0) return;
    onSet(n);
    setEditing(false);
  };

  const hasLimit = lim != null && lim > 0;
  const status = hasLimit ? budgetStatus(lim, spent, isGoal) : null;
  const color = status ? budgetStatusColor(status) : COLORS.border;
  const pct = hasLimit ? (spent / lim) * 100 : 0;
  const remaining = hasLimit ? lim - spent : 0;
  const remainText = !hasLimit ? "" : isGoal
    ? (remaining <= 0 ? `Goal reached · +${fmt(-remaining)} over` : `${fmt(remaining)} to go`)
    : (remaining < 0 ? `Over by ${fmt(-remaining)}` : `${fmt(remaining)} left`);
  const remainColor = !hasLimit ? COLORS.mutedLight : isGoal ? (remaining <= 0 ? COLORS.green : COLORS.muted) : (remaining < 0 ? COLORS.rose : COLORS.muted);
  const iconBtn = { background: "none", border: "none", color: COLORS.mutedLight, cursor: "pointer", display: "flex", padding: 4 };

  return (
    <div style={{ background: COLORS.bg, borderRadius: 16, padding: 14, border: "1px solid " + (status === "over" ? withAlpha(COLORS.rose, "55") : COLORS.border) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <BudgetRing pct={pct} color={color} size={narrow ? 60 : 76} stroke={narrow ? 7 : 8} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
            {dotColor && <span style={{ width: 9, height: 9, borderRadius: 3, background: dotColor, flexShrink: 0 }} />}
            <span style={{ fontSize: 14, fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
          </div>
          {subtitle && <div style={{ fontSize: 11, color: COLORS.mutedLight, marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{subtitle}</div>}
          {editing || !hasLimit ? (
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
              <MoneyInput placeholder={isGoal ? "RM target" : "RM limit"} value={val} onChange={setVal}
                onKeyDown={(e) => { if (e.key === "Enter") save(); }} style={{ flex: 1, minWidth: 0, maxWidth: 130, padding: "5px 8px", fontSize: 12.5, boxSizing: "border-box" }} />
              <button onClick={save} style={{ background: COLORS.orange, color: "#fff", border: "none", borderRadius: 8, padding: "5px 10px", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>Save</button>
              {editing && <button onClick={() => { setEditing(false); setVal(lim || ""); }} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, padding: "5px 9px", fontSize: 11.5, fontWeight: 700, cursor: "pointer", color: COLORS.muted }}>✕</button>}
            </div>
          ) : (
            <>
              <div className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
                {fmt(spent)} <span style={{ color: COLORS.mutedLight, fontWeight: 600 }}>/ {fmt(lim)}</span>
              </div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: remainColor, marginTop: 1 }}>{remainText}</div>
            </>
          )}
          {!hasLimit && emptyHint && <div style={{ fontSize: 11, color: COLORS.mutedLight, marginTop: 4 }}>{emptyHint}</div>}
        </div>
        {hasLimit && !editing && (
          <div style={{ display: "flex", flexDirection: "column", gap: 2, alignSelf: "flex-start" }}>
            <button onClick={() => setEditing(true)} aria-label="Edit limit" style={iconBtn}><Pencil size={13} /></button>
            <button onClick={onRemove} aria-label="Remove" style={iconBtn}><Trash2 size={13} /></button>
          </div>
        )}
      </div>
      {hasLimit && (
        <>
          {rangeLabel && <div style={{ fontSize: 10.5, color: COLORS.mutedLight, marginTop: 10 }}>{rangeLabel}</div>}
          <button onClick={() => setShowTx((v) => !v)} style={{ background: "none", border: "none", color: COLORS.muted, fontSize: 11, fontWeight: 700, cursor: "pointer", padding: "6px 0 0", display: "flex", alignItems: "center", gap: 3 }}>
            {showTx ? "Hide" : "Show"} transactions ({transactions.length})
            <ChevronDown size={11} style={{ transform: showTx ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
          </button>
          {showTx && (
            <div style={{ marginTop: 6, background: COLORS.card, borderRadius: 10, padding: transactions.length ? "4px 10px" : "8px 10px", maxHeight: 220, overflowY: "auto" }}>
              {transactions.length === 0 ? (
                <div style={{ fontSize: 11, color: COLORS.mutedLight, padding: "4px 0" }}>No transactions in this period yet.</div>
              ) : transactions.map((e, i) => (
                <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5, padding: "5px 0", borderBottom: i < transactions.length - 1 ? "1px solid " + COLORS.border : "none" }}>
                  <span style={{ color: COLORS.muted, display: "flex", alignItems: "center", gap: 6, minWidth: 0, overflow: "hidden" }}>
                    <span style={{ width: 6, height: 6, borderRadius: 2, background: catColor(e.category), flexShrink: 0 }} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{relDateLabel(e.date)} · {e.category}{e.note ? " · " + e.note : ""}</span>
                  </span>
                  <span className="mono" style={{ flexShrink: 0, marginLeft: 8 }}>{fmt(e.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// "Custom" view on the Budgets page: pick any From/To dates and see what was
// spent (or earned) per category/group in that window, for viewing only — no
// limits are applied to it. Categories that have a budget are tagged.
function BudgetRangeView({ entries, groups, budgetType, budgetedNames, isIncome, from: fromProp, to: toProp, onRangeChange, maxRows, pickerOpen, onTogglePicker }) {
  // Uncontrolled on the Budgets page; the dashboard passes from/to/onRangeChange
  // so its chosen range is saved with the rest of the user's data.
  const [fromState, setFromState] = useState(() => defaultCustomRange().from);
  const [toState, setToState] = useState(() => defaultCustomRange().to);
  const controlled = typeof onRangeChange === "function";
  const from = controlled ? fromProp : fromState;
  const to = controlled ? toProp : toState;
  const setRange = (r) => { if (controlled) onRangeChange(r); else { setFromState(r.from); setToState(r.to); } };
  const [showAll, setShowAll] = useState(false);
  const [open, setOpen] = useState({});
  const range = customRange(from, to);

  const scoped = useMemo(() => entries
    .filter((e) => e.type === budgetType && e.date >= range.start && e.date <= range.end)
    // Left out only when it's excluded from every budget period.
    .filter((e) => excludedPeriodsOf(e).length < BUDGET_PERIODS.length),
  [entries, budgetType, range.start, range.end]);
  const total = scoped.reduce((s, e) => s + e.amount, 0);

  const rows = useMemo(() => {
    const map = {};
    scoped.forEach((e) => {
      const key = parentOf(groups, budgetType, e.category) || e.category;
      (map[key] = map[key] || { name: key, total: 0, tx: [] });
      map[key].total += e.amount;
      map[key].tx.push(e);
    });
    return Object.values(map).map((r) => ({ ...r, tx: r.tx.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt) }))
      .sort((a, b) => b.total - a.total);
  }, [scoped, groups, budgetType]);

  const days = from && to ? Math.max(1, Math.round((parseLocal(to) - parseLocal(from)) / 86400000) + 1) : null;
  const isBudgeted = (name) => budgetedNames.has(name) || childrenOf(groups, budgetType, name).some((c) => budgetedNames.has(c));

  return (
    <div>
      {onTogglePicker && (
        // Collapsible date picker (dashboard): hide it once the range is set and
        // keep just the dates on show, with a button to bring the picker back.
        <button onClick={onTogglePicker} aria-expanded={!!pickerOpen} style={{
          display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", cursor: "pointer",
          background: COLORS.bg, border: "1px solid " + COLORS.border, borderRadius: 12, padding: "9px 12px",
          marginBottom: pickerOpen ? 10 : 14, color: COLORS.text
        }}>
          <CalendarDays size={15} style={{ color: COLORS.orangeDark, flexShrink: 0 }} />
          <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{range.label}</span>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: COLORS.muted, flexShrink: 0 }}>{pickerOpen ? "Hide dates" : "Change dates"}</span>
          <ChevronDown size={14} style={{ color: COLORS.muted, flexShrink: 0, transform: pickerOpen ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
        </button>
      )}
      {(!onTogglePicker || pickerOpen) && (
        <>
          <CustomRangePicker from={from} to={to} onChange={setRange} />
          <div style={{ fontSize: 11, color: COLORS.mutedLight, margin: "10px 0 14px" }}>
            For viewing only — this shows what you {isIncome ? "earned" : "spent"} in these dates and doesn't compare against your limits.
          </div>
        </>
      )}
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 11, color: COLORS.mutedLight, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            {isIncome ? "Earned" : "Spent"} · {range.label}
          </div>
          <div className="mono" style={{ fontSize: 24, fontWeight: 800 }}>{fmt(total)}</div>
        </div>
        {days != null && total > 0 && (
          <div style={{ fontSize: 12, color: COLORS.muted, fontWeight: 600 }} className="mono">{fmt(total / days)} / day · {scoped.length} transaction{scoped.length === 1 ? "" : "s"}</div>
        )}
      </div>
      {rows.length === 0 ? (
        <EmptyNote>No {isIncome ? "income" : "expenses"} in this date range.</EmptyNote>
      ) : (maxRows && !showAll ? rows.slice(0, maxRows) : rows).map((r) => {
        const pct = total > 0 ? (r.total / total) * 100 : 0;
        const isOpen = !!open[r.name];
        const color = catColor(r.name);
        const grouped = isParentName(groups, budgetType, r.name);
        return (
          <div key={r.name} style={{ background: COLORS.bg, borderRadius: 14, padding: "10px 12px", marginBottom: 8, border: "1px solid " + COLORS.border }}>
            <div onClick={() => setOpen((o) => ({ ...o, [r.name]: !o[r.name] }))} role="button" aria-expanded={isOpen} style={{ cursor: "pointer" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                  <ChevronDown size={12} style={{ color: COLORS.muted, flexShrink: 0, transform: isOpen ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
                  <span style={{ width: 9, height: 9, borderRadius: 3, background: color, flexShrink: 0 }} />
                  <span style={{ fontSize: 13.5, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</span>
                  {grouped && <span style={{ fontSize: 10.5, color: COLORS.mutedLight, fontWeight: 600 }}>group</span>}
                  {isBudgeted(r.name) && <span style={{ fontSize: 10.5, fontWeight: 700, padding: "1px 7px", borderRadius: 999, background: COLORS.card, color: COLORS.muted, border: "1px solid " + COLORS.border, flexShrink: 0 }}>{isIncome ? "Has goal" : "Budgeted"}</span>}
                </span>
                <span className="mono" style={{ fontSize: 13, fontWeight: 700, flexShrink: 0 }}>{fmt(r.total)} <span style={{ color: COLORS.mutedLight, fontWeight: 600, fontSize: 11 }}>· {pct.toFixed(0)}%</span></span>
              </div>
              <div style={{ height: 5, borderRadius: 3, background: COLORS.border, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 3 }} />
              </div>
            </div>
            {isOpen && (
              <div style={{ marginTop: 8, background: COLORS.card, borderRadius: 10, padding: "4px 10px", maxHeight: 240, overflowY: "auto" }}>
                {r.tx.map((e, i) => (
                  <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5, padding: "5px 0", borderBottom: i < r.tx.length - 1 ? "1px solid " + COLORS.border : "none" }}>
                    <span style={{ color: COLORS.muted, display: "flex", alignItems: "center", gap: 6, minWidth: 0, overflow: "hidden" }}>
                      <span style={{ width: 6, height: 6, borderRadius: 2, background: catColor(e.category), flexShrink: 0 }} />
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{relDateLabel(e.date)}{grouped ? " · " + e.category : ""}{e.note ? " · " + e.note : ""}</span>
                    </span>
                    <span className="mono" style={{ flexShrink: 0, marginLeft: 8 }}>{fmt(e.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {maxRows && rows.length > maxRows && (
        <button onClick={() => setShowAll((v) => !v)} style={{
          marginTop: 2, width: "100%", background: "none", border: "1px dashed " + COLORS.border, borderRadius: 999,
          padding: "7px 12px", fontSize: 12, fontWeight: 700, color: COLORS.muted, cursor: "pointer"
        }}>{showAll ? "Show fewer" : `Show all ${rows.length}`}</button>
      )}
    </div>
  );
}

function Budgets({ entries, groups, budgets, onSetBudget, onRemoveBudget, masterBudgets, onSetMasterBudget, onRemoveMasterBudget, categories, onAddCategory }) {
  const [budgetType, setBudgetType] = useState("expense");
  const [cat, setCat] = useState(categories.expense[0]);
  const [period, setPeriod] = useState("monthly");
  const [limit, setLimit] = useState("");
  const [heroPeriod, setHeroPeriod] = useState("monthly");
  const [rangePickerOpen, setRangePickerOpen] = useState(true);
  // Tapping Custom while it's already selected folds the date picker away (and back).
  const choosePeriod = (pt) => {
    if (pt === "custom" && heroPeriod === "custom") { setRangePickerOpen((v) => !v); return; }
    setHeroPeriod(pt);
    if (pt !== "custom") setPeriod(pt);
  };
  const [viewMode, setViewMode] = useState("status");
  const [collapsed, setCollapsed] = useState({});

  const isIncome = budgetType === "income";

  const switchType = (type) => {
    setBudgetType(type);
    setCat((categories[type] || [])[0] || "");
  };

  // The exact date range plus the matching, sorted transactions for a
  // category's (or whole group's) budget period.
  const categoryPeriodInfo = (category, periodType) => {
    const range = periodRange(periodType, new Date());
    const scope = categoryScope(groups, budgetType, category);
    const transactions = entries
      .filter((e) => e.type === budgetType && !isExcludedFrom(e, periodType) && scope.includes(e.category) && e.date >= range.start && e.date <= range.end)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    return { range, transactions, spent: transactions.reduce((s, e) => s + e.amount, 0) };
  };

  const masterPeriodInfo = useMemo(() => {
    const now = new Date();
    const build = (pt) => {
      const range = periodRange(pt, now);
      const transactions = entries
        .filter((e) => e.type === budgetType && !isExcludedFrom(e, pt) && e.date >= range.start && e.date <= range.end)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
      return { range, transactions, spent: transactions.reduce((s, e) => s + e.amount, 0) };
    };
    return { daily: build("daily"), weekly: build("weekly"), monthly: build("monthly") };
  }, [entries, budgetType]);

  const submitBudget = () => {
    const val = parseFloat(limit);
    if (!val || val <= 0) return;
    onSetBudget(budgetType, cat, period, val);
    setLimit("");
  };

  const groupBudgets = (budgets && budgets[budgetType]) || {};
  const groupMaster = (masterBudgets && masterBudgets[budgetType]) || {};
  const hasGroups = !!(groups && groups[budgetType] && groups[budgetType].parents.length > 0);

  // Every category/group budget as a flat list of cards.
  const items = [];
  Object.entries(groupBudgets).forEach(([category, periods]) => {
    BUDGET_PERIODS.filter((pt) => periods[pt] != null).forEach((pt) => {
      const info = categoryPeriodInfo(category, pt);
      const isGroupBudget = isParentName(groups, budgetType, category);
      items.push({
        key: `${budgetType}::${category}::${pt}`, category, pt, lim: periods[pt], ...info, isGroupBudget,
        parent: isGroupBudget ? category : parentOf(groups, budgetType, category),
        status: budgetStatus(periods[pt], info.spent, isIncome),
      });
    });
  });

  // Hero totals for the chosen period. A category budget sitting under a
  // budgeted group is already inside that group's limit, so it isn't added twice.
  const heroItems = items.filter((i) => {
    if (i.pt !== heroPeriod) return false;
    const par = parentOf(groups, budgetType, i.category);
    return !(par && groupBudgets[par] && groupBudgets[par][heroPeriod] != null);
  });
  const masterLim = groupMaster[heroPeriod];
  let heroLim = heroItems.reduce((s, i) => s + i.lim, 0);
  let heroSpent = heroItems.reduce((s, i) => s + i.spent, 0);
  let heroFromMaster = false;
  if (heroItems.length === 0 && masterLim) { heroLim = masterLim; heroSpent = masterPeriodInfo[heroPeriod].spent; heroFromMaster = true; }
  const heroHas = heroLim > 0;
  const heroStatus = heroHas ? budgetStatus(heroLim, heroSpent, isIncome) : null;
  const heroColor = heroStatus ? budgetStatusColor(heroStatus) : COLORS.border;
  const heroPct = heroHas ? (heroSpent / heroLim) * 100 : 0;
  const statusOrder = isIncome ? ["reached", "close", "progress"] : ["over", "near", "ok"];
  const statusCounts = statusOrder.map((s) => ({ s, n: heroItems.filter((i) => i.status === s).length }));

  // The overview lists the category budgets for the period it's showing,
  // grouped by status or by category group.
  const periodItems = items.filter((i) => i.pt === heroPeriod);
  const countFor = (pt) => items.filter((i) => i.pt === pt).length;
  let sections;
  if (viewMode === "group" && hasGroups) {
    const parents = groups[budgetType].parents;
    sections = parents.map((p) => ({ id: "g:" + p, title: p, color: catColor(p), items: periodItems.filter((i) => i.parent === p) }));
    sections.push({ id: "g:__none", title: "Ungrouped", color: COLORS.mutedLight, items: periodItems.filter((i) => !i.parent) });
  } else {
    sections = statusOrder.map((s) => ({ id: "s:" + s, title: BUDGET_STATUS_LABEL[s], color: budgetStatusColor(s), items: periodItems.filter((i) => i.status === s) }));
  }
  sections = sections.filter((s) => s.items.length > 0);
  const pill = (active, accent, accentLight) => ({
    padding: "6px 12px", borderRadius: 999, border: "1px solid " + (active ? accent : COLORS.border),
    background: active ? accentLight : COLORS.card, color: active ? accent : COLORS.muted, fontSize: 11.5, fontWeight: 700, cursor: "pointer"
  });
  const cardGrid = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))", gap: 12 };

  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {[["expense", "Expense Budgets"], ["income", "Income Goals"]].map(([id, label]) => (
          <button key={id} onClick={() => switchType(id)} style={{
            flex: 1, padding: "10px 12px", borderRadius: 12, border: "1px solid " + (budgetType === id ? COLORS.orange : COLORS.border),
            background: budgetType === id ? COLORS.orangeLight : COLORS.card, color: budgetType === id ? COLORS.orangeDark : COLORS.muted,
            fontWeight: 700, fontSize: 13, cursor: "pointer"
          }}>{label}</button>
        ))}
      </div>

      {/* Summary */}
      <SectionCard title={isIncome ? "Goals Overview" : "Budget Overview"} tour="budgets-overview" icon={<Target size={13} />} right={
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {[...BUDGET_PERIODS, "custom"].map((pt) => (
            <button key={pt} onClick={() => choosePeriod(pt)} aria-expanded={pt === "custom" && heroPeriod === "custom" ? rangePickerOpen : undefined}
              style={{ ...pill(heroPeriod === pt, COLORS.orangeDark, COLORS.orangeLight), display: "flex", alignItems: "center", gap: 5 }}>
              {pt === "custom" ? "Custom" : PERIOD_LABEL[pt]}
              {pt !== "custom" && countFor(pt) > 0 && (
                <span style={{ fontSize: 10, fontWeight: 800, minWidth: 16, height: 16, padding: "0 4px", boxSizing: "border-box", borderRadius: 999, display: "inline-flex", alignItems: "center", justifyContent: "center",
                  background: heroPeriod === pt ? COLORS.orange : COLORS.bg, color: heroPeriod === pt ? "#fff" : COLORS.muted }}>{countFor(pt)}</span>
              )}
              {pt === "custom" && heroPeriod === "custom" && (
                <ChevronDown size={12} style={{ transform: rangePickerOpen ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
              )}
            </button>
          ))}
        </div>
      }>
        {heroPeriod === "custom" ? (
          <BudgetRangeView entries={entries} groups={groups} budgetType={budgetType} isIncome={isIncome}
            budgetedNames={new Set(Object.keys(groupBudgets).filter((k) => Object.keys(groupBudgets[k]).length > 0))}
            pickerOpen={rangePickerOpen} onTogglePicker={() => setRangePickerOpen((v) => !v)} />
        ) : !heroHas ? null : (
          <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
            <BudgetRing pct={heroPct} color={heroColor} size={104} stroke={10} />
            <div style={{ flex: 1, minWidth: 180 }}>
              <div style={{ fontSize: 11, color: COLORS.mutedLight, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                {isIncome ? "Earned" : "Spent"} · {formatDateRange(masterPeriodInfo[heroPeriod].range.start, masterPeriodInfo[heroPeriod].range.end)}
              </div>
              <div className="mono" style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.2 }}>
                {fmt(heroSpent)} <span style={{ fontSize: 14, color: COLORS.mutedLight, fontWeight: 600 }}>of {fmt(heroLim)}</span>
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 2, color: heroStatus === "over" ? COLORS.rose : isIncome && heroSpent >= heroLim ? COLORS.green : COLORS.muted }}>
                {isIncome
                  ? (heroSpent >= heroLim ? `Goal reached · +${fmt(heroSpent - heroLim)} over` : `${fmt(heroLim - heroSpent)} to go`)
                  : (heroSpent > heroLim ? `Over by ${fmt(heroSpent - heroLim)}` : `${fmt(heroLim - heroSpent)} left`)}
                {heroFromMaster ? " · master " + (isIncome ? "goal" : "budget") : ""}
              </div>
              {!heroFromMaster && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                  {statusCounts.map(({ s, n }) => (
                    <span key={s} style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 999, background: withAlpha(budgetStatusColor(s), "1F"), color: budgetStatusColor(s), fontSize: 11.5, fontWeight: 700, opacity: n ? 1 : 0.5 }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: budgetStatusColor(s) }} />{n} {BUDGET_STATUS_LABEL[s].toLowerCase()}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        {heroPeriod !== "custom" && (
          <div style={heroHas ? { borderTop: "1px solid " + COLORS.border, marginTop: 18, paddingTop: 16 } : {}}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              <span style={{ fontSize: 11.5, color: COLORS.muted, textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 800 }}>
                {PERIOD_LABEL[heroPeriod]} {isIncome ? "income goals" : "category budgets"}
              </span>
              {hasGroups && periodItems.length > 0 && (
                <div style={{ display: "flex", gap: 6 }}>
                  {[["status", "By status"], ["group", "By group"]].map(([id, label]) => (
                    <button key={id} onClick={() => setViewMode(id)} style={pill(viewMode === id, COLORS.blue, COLORS.blueLight)}>{label}</button>
                  ))}
                </div>
              )}
            </div>
            {periodItems.length === 0 && (
              <EmptyNote>
                No {heroPeriod} {isIncome ? "income goals" : "category budgets"} yet. Add one below.
                {items.length > 0 && ` You have ${items.length} on other periods: switch Daily / Weekly / Monthly above to see them.`}
              </EmptyNote>
            )}
        {sections.map((sec, si) => {
          const isCollapsed = !!collapsed[sec.id];
          return (
            <div key={sec.id} style={{ marginBottom: si === sections.length - 1 ? 0 : 18 }}>
              <button onClick={() => setCollapsed((c) => ({ ...c, [sec.id]: !c[sec.id] }))} style={{
                display: "flex", alignItems: "center", gap: 8, width: "100%", background: "none", border: "none", cursor: "pointer",
                padding: "2px 0 10px", color: COLORS.text, textAlign: "left"
              }}>
                <span style={{ width: 9, height: 9, borderRadius: 3, background: sec.color, flexShrink: 0 }} />
                <span style={{ fontSize: 12.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em" }}>{sec.title}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: COLORS.mutedLight }}>{sec.items.length}</span>
                <ChevronDown size={14} style={{ marginLeft: "auto", color: COLORS.muted, transform: isCollapsed ? "none" : "rotate(180deg)", transition: "transform .15s" }} />
              </button>
              {!isCollapsed && (
                <div style={cardGrid}>
                  {sec.items.map((i) => (
                    <BudgetCard
                      key={i.key}
                      title={i.category}
                      subtitle={`${PERIOD_LABEL[i.pt]}${i.isGroupBudget ? " · whole group" : (viewMode === "status" && i.parent ? " · in " + i.parent : "")}`}
                      dotColor={catColor(i.category)}
                      lim={i.lim}
                      spent={i.spent}
                      isGoal={isIncome}
                      rangeLabel={formatDateRange(i.range.start, i.range.end)}
                      transactions={i.transactions}
                      onSet={(val) => onSetBudget(budgetType, i.category, i.pt, val)}
                      onRemove={() => onRemoveBudget(budgetType, i.category, i.pt)}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
          </div>
        )}
      </SectionCard>

      <div style={{ height: 16 }} />

      {/* Add form */}
      <SectionCard title={isIncome ? "Set an Income Goal" : "Set a Category Budget"}>
        <div className="mgrid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: 10, alignItems: "end" }}>
          <div className="mspan">
            <FieldLabel>Category</FieldLabel>
            <CategorySelect value={cat} onChange={setCat} options={categories[budgetType]} type={budgetType} onAddCategory={onAddCategory} allowGroups />
          </div>
          <div>
            <FieldLabel>Period</FieldLabel>
            <select value={period} onChange={(e) => setPeriod(e.target.value)} style={{ width: "100%", boxSizing: "border-box" }}>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div>
            <FieldLabel>{isIncome ? "Target (RM)" : "Limit (RM)"}</FieldLabel>
            <MoneyInput value={limit} onChange={setLimit} style={{ width: "100%", boxSizing: "border-box" }} />
          </div>
          <button onClick={submitBudget} className="mspan" style={{
            background: COLORS.orange, color: "#fff", border: "none", borderRadius: 10,
            padding: "9px 16px", fontWeight: 700, fontSize: 13.5, cursor: "pointer", height: 39
          }}>Set</button>
        </div>
      </SectionCard>

      <div style={{ height: 16 }} />

      {/* Master budget */}
      <SectionCard title={isIncome ? "Master Income Goal" : "Master Budget"} icon={<Target size={13} />}>
        <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 14 }}>
          {isIncome
            ? "An overall earnings target across all income categories combined — sits above the per-category goals below."
            : "An overall spending ceiling across all categories combined — sits above the per-category budgets below."}
        </div>
        <div style={cardGrid}>
          {BUDGET_PERIODS.map((pt) => (
            <BudgetCard
              key={pt + budgetType}
              title={PERIOD_LABEL[pt]}
              dotColor={COLORS.orange}
              lim={groupMaster[pt]}
              spent={masterPeriodInfo[pt].spent}
              isGoal={isIncome}
              rangeLabel={formatDateRange(masterPeriodInfo[pt].range.start, masterPeriodInfo[pt].range.end)}
              transactions={masterPeriodInfo[pt].transactions}
              onSet={(val) => onSetMasterBudget(budgetType, pt, val)}
              onRemove={() => onRemoveMasterBudget(budgetType, pt)}
              emptyHint={`No ${PERIOD_LABEL[pt].toLowerCase()} ${isIncome ? "goal" : "ceiling"} set.`}
            />
          ))}
        </div>
      </SectionCard>

    </div>
  );
}

/* ---------- recurring ---------- */

function Recurring({ recurring, onAdd, onUpdate, onToggle, onRemove, onRunNow, categories, onAddCategory, accounts }) {
  const [form, setForm] = useState({ name: "", amount: "", type: "expense", category: categories.expense[0], categoryLabel: "", frequency: "monthly", day: 1, accountId: "", endDate: "" });
  const [error, setError] = useState("");

  const switchType = (type) => setForm((f) => ({ ...f, type, category: type === "expense" ? categories.expense[0] : categories.income[0], categoryLabel: "" }));
  const switchFrequency = (frequency) => setForm((f) => ({ ...f, frequency, day: 1 }));

  const submit = () => {
    const amount = parseFloat(form.amount);
    if (!form.name.trim()) { setError("Give it a name, e.g. Netflix."); return; }
    if (!amount || amount <= 0) { setError("Enter an amount greater than zero."); return; }
    if (form.frequency === "monthly" && (!form.day || form.day < 1 || form.day > 31)) { setError("Day must be between 1 and 31."); return; }
    if (form.endDate && form.endDate < todayISO()) { setError("The end date can't be in the past."); return; }
    setError("");
    onAdd({
      name: form.name.trim(), amount, type: form.type, category: form.category,
      categoryLabel: form.category === "Other" ? form.categoryLabel.trim() : "",
      frequency: form.frequency, day: parseInt(form.day), active: true, accountId: form.accountId || null,
      endDate: form.endDate || null
    });
    setForm((f) => ({ ...f, name: "", amount: "", categoryLabel: "", endDate: "" }));
  };

  return (
    <div>
      <SectionCard title="New Recurring Transaction" tour="recurring-new">
        <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
          {["expense", "income"].map((t) => (
            <button key={t} onClick={() => switchType(t)} style={{
              flex: 1, padding: "9px 12px", borderRadius: 10, border: "1px solid " + (form.type === t ? COLORS.orange : COLORS.border),
              background: form.type === t ? COLORS.orangeLight : COLORS.card, color: form.type === t ? COLORS.orangeDark : COLORS.muted,
              fontWeight: 700, fontSize: 13, cursor: "pointer", textTransform: "capitalize"
            }}>{t}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
          {[["monthly", "Monthly"], ["weekly", "Weekly"]].map(([id, label]) => (
            <button key={id} onClick={() => switchFrequency(id)} style={{
              flex: 1, padding: "9px 12px", borderRadius: 10, border: "1px solid " + (form.frequency === id ? COLORS.blue : COLORS.border),
              background: form.frequency === id ? COLORS.blueLight : COLORS.card, color: form.frequency === id ? COLORS.blue : COLORS.muted,
              fontWeight: 700, fontSize: 13, cursor: "pointer"
            }}>{label}</button>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
          <div>
            <FieldLabel>Name</FieldLabel>
            <input type="text" placeholder="e.g. Netflix" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} style={{ width: "100%", boxSizing: "border-box" }} />
          </div>
          <div>
            <FieldLabel>Amount (RM)</FieldLabel>
            <MoneyInput value={form.amount} onChange={(v) => setForm((f) => ({ ...f, amount: v }))} style={{ width: "100%", boxSizing: "border-box" }} />
          </div>
          <div>
            <FieldLabel>Category</FieldLabel>
            <CategorySelect value={form.category} onChange={(c) => setForm((f) => ({ ...f, category: c, categoryLabel: "" }))}
              options={form.type === "expense" ? categories.expense : categories.income} type={form.type} onAddCategory={onAddCategory} />
          </div>
          <div>
            <FieldLabel>{form.frequency === "weekly" ? "Day of Week" : "Day of Month"}</FieldLabel>
            {form.frequency === "weekly" ? (
              <select value={form.day} onChange={(e) => setForm((f) => ({ ...f, day: parseInt(e.target.value) }))} style={{ width: "100%", boxSizing: "border-box" }}>
                {WEEKDAY_LABELS.map((label, idx) => <option key={idx} value={idx}>{label}</option>)}
              </select>
            ) : (
              <input type="number" min="1" max="31" value={form.day} onChange={(e) => setForm((f) => ({ ...f, day: e.target.value }))} style={{ width: "100%", boxSizing: "border-box" }} className="mono" />
            )}
          </div>
        </div>
        {form.category === "Other" && (
          <input type="text" placeholder="Describe this category (optional), e.g. Gym Membership" value={form.categoryLabel}
            onChange={(e) => setForm((f) => ({ ...f, categoryLabel: e.target.value }))} style={{ width: "100%", boxSizing: "border-box", marginBottom: 10 }} />
        )}
        {accounts.length > 0 && (
          <div style={{ marginBottom: 10 }}>
            <FieldLabel>Account</FieldLabel>
            <AccountSelect value={form.accountId} onChange={(id) => setForm((f) => ({ ...f, accountId: id }))} accounts={accounts} allowUnassigned />
          </div>
        )}
        <div style={{ marginBottom: 10 }}>
          <FieldLabel>Ends on (optional)</FieldLabel>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <input type="date" value={form.endDate} min={todayISO()} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} style={{ flex: 1, minWidth: 0, boxSizing: "border-box" }} />
            {form.endDate && (
              <button type="button" onClick={() => setForm((f) => ({ ...f, endDate: "" }))} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, padding: "7px 11px", fontSize: 12, fontWeight: 700, cursor: "pointer", color: COLORS.muted }}>No end</button>
            )}
          </div>
          <div style={{ fontSize: 11, color: COLORS.mutedLight, marginTop: 4 }}>
            {form.endDate ? "The last charge is on or before this date; nothing is logged after it." : "Leave blank to keep it going until you pause or delete it — good for subscriptions, or set a date for instalments and fixed-term plans."}
          </div>
        </div>
        {error && <div style={{ color: COLORS.rose, fontSize: 12.5, marginBottom: 10, fontWeight: 600 }}>{error}</div>}
        <button onClick={submit} style={{
          display: "flex", alignItems: "center", gap: 6, background: COLORS.orange, color: "#fff",
          border: "none", borderRadius: 12, padding: "10px 18px", fontWeight: 700, fontSize: 13.5, cursor: "pointer"
        }}>
          <Plus size={16} /> Add Recurring
        </button>
        <div style={{ fontSize: 11.5, color: COLORS.mutedLight, marginTop: 10 }}>
          Runs automatically once the app is opened on or after its due day — this needs the app to be opened, since it can't run in the background. Need it sooner? Use the lightning bolt on any item below to log it today instead.
        </div>
      </SectionCard>

      <div style={{ height: 16 }} />

      <SectionCard title="Active Recurring Items">
        {recurring.length === 0 && <EmptyNote>No recurring transactions set up yet.</EmptyNote>}
        {recurring.map((r, i) => (
          <RecurringRow key={r.id} r={r} onUpdate={onUpdate} onToggle={onToggle} onRemove={onRemove} onRunNow={onRunNow} isLast={i === recurring.length - 1} categories={categories} onAddCategory={onAddCategory} accounts={accounts} />
        ))}
      </SectionCard>
    </div>
  );
}

function RecurringRow({ r, onUpdate, onToggle, onRemove, onRunNow, isLast, categories, onAddCategory, accounts }) {
  const narrow = useIsNarrow();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: r.name, amount: r.amount, type: r.type, category: r.category, categoryLabel: r.categoryLabel || "", frequency: r.frequency || "monthly", day: r.day, accountId: r.accountId || "", endDate: r.endDate || "" });

  useEffect(() => {
    setForm({ name: r.name, amount: r.amount, type: r.type, category: r.category, categoryLabel: r.categoryLabel || "", frequency: r.frequency || "monthly", day: r.day, accountId: r.accountId || "", endDate: r.endDate || "" });
  }, [r]);

  const switchType = (type) => setForm((f) => ({ ...f, type, category: type === "expense" ? categories.expense[0] : categories.income[0], categoryLabel: "" }));

  const save = () => {
    const amount = parseFloat(form.amount);
    if (!form.name.trim() || !amount || amount <= 0) return;
    onUpdate(r.id, {
      name: form.name.trim(), amount, type: form.type, category: form.category,
      categoryLabel: form.category === "Other" ? form.categoryLabel.trim() : "",
      frequency: form.frequency, day: parseInt(form.day), accountId: form.accountId || null,
      endDate: form.endDate || null
    });
    setEditing(false);
  };

  if (editing) {
    return (
      <div style={{ padding: "12px 2px", borderBottom: isLast ? "none" : "1px solid " + COLORS.border }}>
        <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
          {["expense", "income"].map((t) => (
            <button key={t} onClick={() => switchType(t)} style={{
              flex: 1, padding: "6px 10px", borderRadius: 8, border: "1px solid " + (form.type === t ? COLORS.orange : COLORS.border),
              background: form.type === t ? COLORS.orangeLight : COLORS.card, color: form.type === t ? COLORS.orangeDark : COLORS.muted,
              fontSize: 12, fontWeight: 700, cursor: "pointer", textTransform: "capitalize"
            }}>{t}</button>
          ))}
        </div>
        <div className="grid-fill" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 8, marginBottom: 8 }}>
          <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} style={{ fontSize: 13 }} />
          <MoneyInput value={form.amount} onChange={(v) => setForm((f) => ({ ...f, amount: v }))} style={{ fontSize: 13, width: "100%", boxSizing: "border-box", minWidth: 0 }} />
          <CategorySelect value={form.category} onChange={(c) => setForm((f) => ({ ...f, category: c, categoryLabel: "" }))}
            options={form.type === "expense" ? categories.expense : categories.income} type={form.type} onAddCategory={onAddCategory} compact />
          <select value={form.frequency} onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value, day: 1 }))} style={{ fontSize: 13 }}>
            <option value="monthly">Monthly</option>
            <option value="weekly">Weekly</option>
          </select>
          {form.frequency === "weekly" ? (
            <select value={form.day} onChange={(e) => setForm((f) => ({ ...f, day: parseInt(e.target.value) }))} style={{ fontSize: 13, gridColumn: "1 / -1" }}>
              {WEEKDAY_LABELS.map((label, idx) => <option key={idx} value={idx}>{label}</option>)}
            </select>
          ) : (
            <input type="number" min="1" max="31" value={form.day} onChange={(e) => setForm((f) => ({ ...f, day: e.target.value }))} style={{ fontSize: 13, gridColumn: "1 / -1" }} className="mono" />
          )}
        </div>
        {form.category === "Other" && (
          <input type="text" placeholder="Describe this category (optional)" value={form.categoryLabel}
            onChange={(e) => setForm((f) => ({ ...f, categoryLabel: e.target.value }))} style={{ width: "100%", boxSizing: "border-box", marginBottom: 8, fontSize: 13 }} />
        )}
        {accounts.length > 0 && (
          <AccountSelect value={form.accountId} onChange={(id) => setForm((f) => ({ ...f, accountId: id }))} accounts={accounts} allowUnassigned compact />
        )}
        <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "8px 0" }}>
          <span style={{ fontSize: 11.5, color: COLORS.muted, fontWeight: 600, whiteSpace: "nowrap" }}>Ends on</span>
          <input type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} style={{ flex: 1, minWidth: 0, fontSize: 13, boxSizing: "border-box" }} />
          {form.endDate && (
            <button type="button" onClick={() => setForm((f) => ({ ...f, endDate: "" }))} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, padding: "5px 10px", fontSize: 11.5, fontWeight: 700, cursor: "pointer", color: COLORS.muted }}>No end</button>
          )}
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={save} style={{ background: COLORS.orange, color: "#fff", border: "none", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Save</button>
          <button onClick={() => setEditing(false)} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", color: COLORS.muted }}>Cancel</button>
        </div>
      </div>
    );
  }

  const freq = r.frequency || "monthly";
  const freqLabel = freq === "weekly" ? `Every ${WEEKDAY_LABELS[r.day]}` : `Day ${r.day} of month`;
  const categoryDisplay = r.categoryLabel || r.category;
  const linkedAccount = r.accountId ? accounts.find((a) => a.id === r.accountId) : null;
  const periodKey = freq === "weekly" ? isoOf(getMonday(new Date())) : thisMonthKey();
  const alreadyRun = r.lastRun === periodKey;
  const ended = isRecurringEnded(r);
  const runDisabled = !r.active || alreadyRun || ended;
  const runTitle = ended ? "This recurring item has ended" : !r.active ? "Resume it first to log early" : alreadyRun ? "Already logged this period" : "Log it today, ahead of its due date";
  const endText = r.endDate ? (ended ? ` · Ended ${formatDateRange(r.endDate, r.endDate)}` : ` · Ends ${formatDateRange(r.endDate, r.endDate)}`) : "";

  const amountEl = (
    <div className="mono" style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", flexShrink: 0, color: r.type === "income" ? COLORS.green : COLORS.text }}>
      {r.type === "income" ? "+" : "−"}{fmt(r.amount)}
    </div>
  );
  const actionsEl = (
    <>
      <button onClick={() => !runDisabled && onRunNow(r.id)} disabled={runDisabled} title={runTitle} aria-label="Log it today" style={{
        background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8,
        color: runDisabled ? COLORS.mutedLight : COLORS.blue, opacity: runDisabled ? 0.5 : 1,
        cursor: runDisabled ? "not-allowed" : "pointer", padding: narrow ? "7px 9px" : "5px 7px", display: "flex"
      }}><Zap size={13} /></button>
      <button onClick={() => setEditing(true)} aria-label="Edit" style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, color: COLORS.muted, cursor: "pointer", padding: narrow ? "7px 9px" : "5px 7px", display: "flex" }}>
        <Pencil size={13} />
      </button>
      <button onClick={() => onToggle(r.id)} title={r.active ? "Pause" : "Resume"} aria-label={r.active ? "Pause" : "Resume"} style={{
        background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, color: r.active ? COLORS.green : COLORS.mutedLight,
        cursor: "pointer", padding: narrow ? "7px 9px" : "5px 7px", display: "flex"
      }}><Power size={13} /></button>
      <button onClick={() => onRemove(r.id)} aria-label="Delete" style={{ background: "none", border: "none", color: COLORS.mutedLight, cursor: "pointer", display: "flex", padding: narrow ? 7 : 0 }}>
        <Trash2 size={14} />
      </button>
    </>
  );
  const details = (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 5, marginTop: 2 }}>
      <span style={{ width: 6, height: 6, borderRadius: 2, background: catColor(r.category), marginTop: 5, flexShrink: 0 }} />
      <span style={{ fontSize: 11, color: COLORS.muted }}>{categoryDisplay} · {freqLabel}{linkedAccount ? ` · ${linkedAccount.name}` : ""}{endText}</span>
    </div>
  );

  if (narrow) {
    return (
      <div style={{ padding: "12px 2px", borderBottom: isLast ? "none" : "1px solid " + COLORS.border, opacity: r.active && !ended ? 1 : 0.45 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <div style={{ flex: 1, minWidth: 0, fontSize: 13.5, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</div>
          {amountEl}
        </div>
        {details}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>{actionsEl}</div>
      </div>
    );
  }

  return (
    <div style={{
      display: "grid", gridTemplateColumns: "1fr auto auto auto auto auto", alignItems: "center", gap: 8,
      padding: "11px 4px", borderBottom: isLast ? "none" : "1px solid " + COLORS.border, opacity: r.active && !ended ? 1 : 0.45
    }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700 }}>{r.name}</div>
        {details}
      </div>
      {amountEl}
      {actionsEl}
    </div>
  );
}

/* ---------- guided tour + getting-started checklist ---------- */

// Each step can switch tabs, spotlight a real part of the app (first selector
// that is actually visible wins, so phones fall back to the menu button) and
// ask the user to try something — the spotlighted area stays clickable.
const TOUR_STEPS = [
  { id: "welcome", tab: "dashboard", center: true, title: "Welcome! 👋",
    body: "Let's take a quick tour of your finance tracker — about a minute. You'll see where everything lives and can try things as we go. You can skip any time and replay it later from Settings." },
  { id: "nav", tab: "dashboard", target: ['[data-tour="nav"]', '[data-tour="menu-btn"]'], title: "Getting around",
    body: "These tabs (or the menu button on your phone) take you everywhere: Accounts, Transactions, Analysis and Planning, plus Settings. Groups like Transactions open a small menu." },
  { id: "hero", tab: "dashboard", target: ['[data-tour="hero"]'], title: "Your balance at a glance",
    body: "This card shows your total balance across every account and how much you've saved or overspent this month. The dashboard below it keeps your recent activity, upcoming bills and Budget Watch." },
  { id: "watch", tab: "dashboard", target: ['[data-tour="budget-watch"]'], title: "Budget Watch",
    body: "Once you set budgets or income goals, the ones closest to their limit appear here with progress rings. Tap any card to jump to the matching transactions." },
  { id: "accounts", tab: "accounts", target: ['[data-tour="accounts-add"]'], title: "Start with your accounts",
    body: "Add your bank, e-wallet or cash with its current balance. Every transaction can then be tagged to an account, and you can reconcile an account later if its balance drifts from your real one.",
    tryIt: "Try it: type an account name and a starting balance, then press Add." },
  { id: "add", tab: "add", target: ['[data-tour="add-form"]'], title: "Logging money in and out",
    body: "Choose Expense, Income or Transfer, enter the amount (the decimal point is placed for you), pick a category and account, then add it. Quick Entry and Quick Add above this card make repeat purchases even faster. You can also split costs with friends here.",
    tryIt: "Try it: switch between Expense and Income to see the categories change." },
  { id: "ledger", tab: "ledger", target: ['[data-tour="ledger"]'], title: "Your ledger",
    body: "Every transaction lives here. Use Filters to narrow by date (including a custom range), type, category group or account. Import brings in a bank statement from CSV or PDF, and the pencil edits an entry." },
  { id: "budgets", tab: "budgets", target: ['[data-tour="budgets-overview"]'], title: "Budgets and income goals",
    body: "Set limits per day, week or month for a category, a whole category group, or everything combined. Switch to Income Goals to set earning targets, and use Custom to look at any date range." },
  { id: "insights", tab: "insights", target: ['[data-tour="insights-view"]'], title: "Insights",
    body: "See where your money goes: trends, comparisons to the previous period, and breakdowns by category group, category or account. Tap any row to see the exact transactions behind it, and pick Day, Week, Month, Custom or All Time.",
    tryIt: "Try it: tap Custom to choose your own dates." },
  { id: "recurring", tab: "recurring", target: ['[data-tour="recurring-new"]'], title: "Recurring payments",
    body: "Rent, subscriptions, salary — set them up once and they're logged automatically when the app is opened on or after their due day. Add an end date for instalments or fixed-term plans." },
  { id: "settings", tab: "settings", target: ['[data-tour="settings-guide"]'], title: "Make it yours",
    body: "In Settings you can set your name, switch theme and colours, organise categories into groups, create your own account types, and replay this tour anytime from the Guided Tour section." },
  { id: "done", tab: "dashboard", center: true, title: "You're all set! 🎉",
    body: "Your dashboard now has a short Getting Started checklist — add an account, log a transaction, set a budget — that ticks itself off as you go. Have fun!" },
];

function TourOverlay({ steps, onSetTab, onFinish }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const elRef = useRef(null);
  const step = steps[i];
  const last = i === steps.length - 1;

  useEffect(() => { if (step.tab) onSetTab(step.tab); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [i]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onFinish();
      if (e.key === "ArrowRight") setI((n) => Math.min(steps.length - 1, n + 1));
      if (e.key === "ArrowLeft") setI((n) => Math.max(0, n - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [steps.length, onFinish]);

  // Find the step's target (waiting for the tab to render), bring it into
  // view, then keep its position in sync while the page scrolls or resizes.
  useEffect(() => {
    elRef.current = null;
    setRect(null);
    if (!step.target) return undefined;
    let cancelled = false, tries = 0, timer = null;
    const find = () => {
      for (const sel of step.target) {
        const el = document.querySelector(sel);
        if (el) { const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0) return el; }
      }
      return null;
    };
    const measure = () => {
      const el = elRef.current;
      if (!el || !document.contains(el)) return;
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    const locate = () => {
      if (cancelled) return;
      const el = find();
      if (!el) { if (tries++ < 40) timer = setTimeout(locate, 60); return; }
      elRef.current = el;
      const r = el.getBoundingClientRect();
      el.scrollIntoView({ block: r.height > window.innerHeight * 0.6 ? "start" : "center", behavior: "auto" });
      timer = setTimeout(measure, 40);
    };
    locate();
    const onMove = () => { setVp({ w: window.innerWidth, h: window.innerHeight }); measure(); };
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => { cancelled = true; clearTimeout(timer); window.removeEventListener("scroll", onMove, true); window.removeEventListener("resize", onMove); };
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  const PAD = 6;
  const hole = rect ? {
    top: Math.max(0, rect.top - PAD), left: Math.max(0, rect.left - PAD),
    right: Math.min(vp.w, rect.left + rect.width + PAD), bottom: Math.min(vp.h, rect.top + rect.height + PAD),
  } : null;
  const dim = { position: "fixed", background: "rgba(10,14,24,0.62)", zIndex: 1000 };

  const cardW = Math.min(340, vp.w - 24);
  const CARD_H = 250;
  let cardStyle;
  if (!hole) {
    cardStyle = { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };
  } else if (vp.h - hole.bottom >= CARD_H + 12) {
    cardStyle = { top: hole.bottom + 12, left: Math.max(12, Math.min(hole.left, vp.w - cardW - 12)) };
  } else if (hole.top >= CARD_H + 12) {
    cardStyle = { bottom: vp.h - hole.top + 12, left: Math.max(12, Math.min(hole.left, vp.w - cardW - 12)) };
  } else {
    cardStyle = { bottom: 16, left: (vp.w - cardW) / 2 };
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="App tour">
      {hole ? (
        <>
          <div style={{ ...dim, top: 0, left: 0, width: vp.w, height: hole.top }} />
          <div style={{ ...dim, top: hole.bottom, left: 0, width: vp.w, height: Math.max(0, vp.h - hole.bottom) }} />
          <div style={{ ...dim, top: hole.top, left: 0, width: hole.left, height: hole.bottom - hole.top }} />
          <div style={{ ...dim, top: hole.top, left: hole.right, width: Math.max(0, vp.w - hole.right), height: hole.bottom - hole.top }} />
          <div style={{
            position: "fixed", top: hole.top, left: hole.left, width: hole.right - hole.left, height: hole.bottom - hole.top,
            borderRadius: 14, border: "2px solid " + COLORS.orange, boxShadow: `0 0 0 4px ${withAlpha(COLORS.orange, "44")}`,
            pointerEvents: "none", zIndex: 1001
          }} />
        </>
      ) : (
        <div style={{ ...dim, top: 0, left: 0, width: "100vw", height: "100vh" }} />
      )}
      <div style={{
        position: "fixed", width: cardW, boxSizing: "border-box", zIndex: 1002, background: COLORS.card, color: COLORS.text,
        borderRadius: 18, padding: 18, boxShadow: "0 12px 40px rgba(0,0,0,0.35)", border: "1px solid " + COLORS.border, ...cardStyle
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: COLORS.mutedLight, textTransform: "uppercase", letterSpacing: "0.06em" }}>
            Step {i + 1} of {steps.length}
          </span>
          {!last && (
            <button onClick={onFinish} style={{ background: "none", border: "none", color: COLORS.muted, fontSize: 12, fontWeight: 700, cursor: "pointer", padding: 0 }}>Skip tour</button>
          )}
        </div>
        <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>{step.title}</div>
        <div style={{ fontSize: 13, lineHeight: 1.5, color: COLORS.muted }}>{step.body}</div>
        {step.tryIt && (
          <div style={{ marginTop: 10, padding: "8px 10px", borderRadius: 10, background: COLORS.orangeLight, color: COLORS.orangeDark, fontSize: 12.5, fontWeight: 700 }}>
            {step.tryIt}
          </div>
        )}
        <div style={{ display: "flex", gap: 4, margin: "14px 0 12px" }}>
          {steps.map((s, idx) => (
            <span key={s.id} style={{ flex: 1, height: 3, borderRadius: 2, background: idx <= i ? COLORS.orange : COLORS.border }} />
          ))}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {i > 0 && (
            <button onClick={() => setI((n) => n - 1)} style={{ background: COLORS.bg, border: "1px solid " + COLORS.border, color: COLORS.muted, borderRadius: 10, padding: "9px 14px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Back</button>
          )}
          <button autoFocus onClick={() => (last ? onFinish() : setI((n) => n + 1))} style={{ flex: 1, background: COLORS.orange, color: "#fff", border: "none", borderRadius: 10, padding: "9px 14px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
            {last ? "Finish" : i === 0 ? "Start tour" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}

// "Getting started" card on the dashboard. Items tick themselves off from the
// user's real data, and each row jumps to the place where it's done.
function GettingStartedCard({ entries, accounts, budgets, masterBudgets, recurring, groups, onGoTab, onQuickAction, onStartTour, onDismiss }) {
  const hasBudget = ["expense", "income"].some((t) => Object.keys((budgets && budgets[t]) || {}).length > 0 || Object.keys((masterBudgets && masterBudgets[t]) || {}).length > 0);
  const hasGroups = !!groups && ["expense", "income"].some((t) => groups[t] && groups[t].parents.length > 0);
  const tasks = [
    { id: "account", label: "Add an account", hint: "Your bank, e-wallet or cash", done: accounts.length > 0, go: () => onGoTab("accounts") },
    { id: "expense", label: "Log an expense", hint: "Record something you spent", done: entries.some((e) => e.type === "expense" && !e.adjustment), go: () => onQuickAction("expense") },
    { id: "income", label: "Log some income", hint: "Salary, allowance, anything coming in", done: entries.some((e) => e.type === "income" && !e.adjustment), go: () => onQuickAction("income") },
    { id: "budget", label: "Set a budget", hint: "A limit for a category, or an income goal", done: hasBudget, go: () => onGoTab("budgets") },
    { id: "recurring", label: "Add a recurring payment", hint: "Rent, subscriptions or salary", done: recurring.length > 0, go: () => onGoTab("recurring") },
    { id: "groups", label: "Group your categories", hint: "e.g. Food + Groceries under Food & Drink", done: hasGroups, go: () => onGoTab("settings") },
  ];
  const doneCount = tasks.filter((t) => t.done).length;
  const allDone = doneCount === tasks.length;
  const pct = (doneCount / tasks.length) * 100;

  return (
    <SectionCard title="Getting Started" icon={<Sparkles size={13} />} right={
      <button onClick={onDismiss} aria-label="Hide checklist" style={{ background: "none", border: "none", color: COLORS.mutedLight, cursor: "pointer", display: "flex", padding: 2 }}><X size={15} /></button>
    }>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <div style={{ flex: 1, height: 6, borderRadius: 4, background: COLORS.bg, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${pct}%`, background: COLORS.orange, borderRadius: 4, transition: "width .4s ease" }} />
        </div>
        <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: COLORS.muted }}>{doneCount}/{tasks.length}</span>
      </div>
      {allDone ? (
        <div style={{ fontSize: 13, color: COLORS.muted, marginBottom: 12 }}>You've covered the essentials — nice work! 🎉 You can hide this card now.</div>
      ) : tasks.map((t, idx) => (
        <button key={t.id} onClick={t.go} disabled={t.done} style={{
          display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", background: "none", border: "none",
          padding: "8px 2px", borderBottom: idx === tasks.length - 1 ? "none" : "1px solid " + COLORS.border,
          cursor: t.done ? "default" : "pointer", color: COLORS.text
        }}>
          <span style={{
            width: 20, height: 20, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
            background: t.done ? COLORS.green : "transparent", border: "2px solid " + (t.done ? COLORS.green : COLORS.border), color: "#fff"
          }}>{t.done && <Check size={12} strokeWidth={3} />}</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 13.5, fontWeight: 700, textDecoration: t.done ? "line-through" : "none", color: t.done ? COLORS.mutedLight : COLORS.text }}>{t.label}</span>
            {!t.done && <span style={{ display: "block", fontSize: 11.5, color: COLORS.muted }}>{t.hint}</span>}
          </span>
          {!t.done && <ChevronRight size={15} style={{ color: COLORS.mutedLight, flexShrink: 0 }} />}
        </button>
      ))}
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button onClick={onStartTour} style={{ background: COLORS.orangeLight, color: COLORS.orangeDark, border: "none", borderRadius: 10, padding: "8px 14px", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>Replay tour</button>
        {allDone && <button onClick={onDismiss} style={{ background: COLORS.orange, color: "#fff", border: "none", borderRadius: 10, padding: "8px 14px", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>Hide</button>}
      </div>
    </SectionCard>
  );
}

/* ---------- mobile sidebar ---------- */

function Sidebar({ open, onClose, NAV, tab, setTab, profileName }) {
  const itemStyle = (active) => ({
    display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left",
    padding: "10px 12px", borderRadius: 10, border: "none", marginBottom: 2,
    background: active ? COLORS.orangeLight : "transparent", color: active ? COLORS.orangeDark : COLORS.text,
    fontSize: 13.5, fontWeight: 600, cursor: "pointer"
  });

  const go = (id) => { setTab(id); onClose(); };

  return (
    <>
      <div className={"sidebar-backdrop" + (open ? " open" : "")} onClick={onClose} />
      <div className={"sidebar-drawer" + (open ? " open" : "")}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 16px", borderBottom: "1px solid " + COLORS.border }}>
          <div>
            <div style={{ fontSize: 10.5, letterSpacing: "0.1em", color: COLORS.muted, textTransform: "uppercase", fontWeight: 700 }}>Menu</div>
            <div style={{ fontSize: 14.5, fontWeight: 800 }}>{profileName || "Finance Tracker"}</div>
          </div>
          <button onClick={onClose} aria-label="Close menu" style={{ background: "none", border: "none", color: COLORS.muted, cursor: "pointer", display: "flex", padding: 4 }}>
            <X size={20} />
          </button>
        </div>
        <div style={{ padding: "10px 10px 20px", overflowY: "auto", flex: 1 }}>
          {NAV.map((item) => item.children ? (
            <div key={item.group} style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: COLORS.mutedLight, textTransform: "uppercase", letterSpacing: "0.06em", padding: "10px 12px 4px" }}>{item.label}</div>
              {item.children.map((c) => (
                <button key={c.id} onClick={() => go(c.id)} style={itemStyle(tab === c.id)}>
                  <c.icon size={16} /> {c.label}
                </button>
              ))}
            </div>
          ) : (
            <button key={item.id} onClick={() => go(item.id)} style={itemStyle(tab === item.id)}>
              <item.icon size={16} /> {item.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

/* ---------- settings ---------- */

function CategoryManager({ categories, entries, onRename, onDelete, onAddCategory, onSetColor, onResetColor, groupApi, sectionProps }) {
  const [typeTab, setTypeTab] = useState("expense");
  const [editingName, setEditingName] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [editingGroup, setEditingGroup] = useState(null);
  const [groupEditValue, setGroupEditValue] = useState("");
  const [newName, setNewName] = useState("");
  const [newGroup, setNewGroup] = useState("");
  const [colorEditing, setColorEditing] = useState(null);

  const usageCount = (name) => entries.filter((e) => e.type === typeTab && e.category === name).length;
  const g = groupApi ? groupApi.groups[typeTab] : { parents: [], map: {} };

  const startEdit = (name) => { setColorEditing(null); setEditingGroup(null); setEditingName(name); setEditValue(name); };
  const toggleColorEditing = (name) => { setEditingName(null); setEditingGroup(null); setColorEditing((v) => v === name ? null : name); };
  const commitEdit = () => {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== editingName) onRename(typeTab, editingName, trimmed);
    setEditingName(null);
  };
  const startGroupEdit = (name) => { setColorEditing(null); setEditingName(null); setEditingGroup(name); setGroupEditValue(name); };
  const commitGroupEdit = () => {
    const trimmed = groupEditValue.trim();
    if (trimmed && trimmed !== editingGroup) groupApi.onRenameParent(typeTab, editingGroup, trimmed);
    setEditingGroup(null);
  };

  const addNew = () => {
    if (!newName.trim()) return;
    if (onAddCategory(typeTab, newName.trim()) !== false) setNewName("");
  };
  const addGroup = () => {
    if (!newGroup.trim()) return;
    if (groupApi.onAddParent(typeTab, newGroup)) setNewGroup("");
  };

  const list = categories[typeTab];
  const grouped = g.parents.map((p) => ({ parent: p, items: list.filter((c) => g.map[c] === p) }));
  const ungrouped = list.filter((c) => !g.map[c] || !g.parents.includes(g.map[c]));
  const iconBtn = { background: "none", border: "none", color: COLORS.mutedLight, cursor: "pointer", display: "flex" };
  const typeSuggestions = groupApi ? groupApi.suggestions.filter((s) => s.type === typeTab) : [];

  const renderRow = (c, isLast, indented) => (
    <div key={c} style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, padding: "9px 2px", paddingLeft: indented ? 22 : 2, borderBottom: isLast && colorEditing !== c ? "none" : "1px solid " + COLORS.border }}>
      {editingName === c ? (
        <>
          <input autoFocus value={editValue} onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") commitEdit(); if (e.key === "Escape") setEditingName(null); }}
            style={{ flex: 1, minWidth: 0, fontSize: 13.5 }} />
          <button onClick={commitEdit} style={{ background: COLORS.orange, color: "#fff", border: "none", borderRadius: 8, padding: "6px 10px", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>
            <Check size={12} />
          </button>
          <button onClick={() => setEditingName(null)} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, padding: "6px 10px", fontSize: 11.5, fontWeight: 700, cursor: "pointer", color: COLORS.muted }}>
            ✕
          </button>
        </>
      ) : (
        <>
          <button onClick={() => toggleColorEditing(c)} aria-label={`Change color for ${c}`} style={{
            width: 16, height: 16, borderRadius: 5, background: catColor(c), minWidth: 16, border: "none", padding: 0, cursor: "pointer",
            boxShadow: colorEditing === c ? `0 0 0 2px ${COLORS.card}, 0 0 0 4px ${catColor(c)}` : "none"
          }} />
          <span style={{ flex: 1, fontSize: 13.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c}</span>
          <span style={{ fontSize: 11, color: COLORS.mutedLight, whiteSpace: "nowrap" }}>{usageCount(c)} used</span>
          {groupApi && g.parents.length > 0 && (
            <select value={g.map[c] || ""} onChange={(e) => groupApi.onSetParent(typeTab, c, e.target.value || null)}
              aria-label={`Group for ${c}`} className="cat-group-select" style={{ fontSize: 11.5, padding: "4px 6px", maxWidth: 120 }}>
              <option value="">No group</option>
              {g.parents.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          )}
          <button onClick={() => startEdit(c)} style={iconBtn}><Pencil size={13} /></button>
          <button onClick={() => onDelete(typeTab, c)} style={iconBtn}><Trash2 size={13} /></button>
        </>
      )}
      {colorEditing === c && (
        <div style={{ flexBasis: "100%", width: "100%", padding: "10px 10px 12px", marginTop: 2, borderRadius: 12, background: COLORS.bg }}>
          <CategoryColorPicker value={catColor(c)} onChange={(hex) => onSetColor(c, hex)} onReset={() => onResetColor(c)} />
        </div>
      )}
    </div>
  );

  const renderGroupHeader = (p, count) => (
    <div key={"group:" + p} style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, padding: "10px 2px 6px", marginTop: 6 }}>
      {editingGroup === p ? (
        <>
          <input autoFocus value={groupEditValue} onChange={(e) => setGroupEditValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") commitGroupEdit(); if (e.key === "Escape") setEditingGroup(null); }}
            style={{ flex: 1, minWidth: 0, fontSize: 13.5 }} />
          <button onClick={commitGroupEdit} style={{ background: COLORS.orange, color: "#fff", border: "none", borderRadius: 8, padding: "6px 10px", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}><Check size={12} /></button>
          <button onClick={() => setEditingGroup(null)} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, padding: "6px 10px", fontSize: 11.5, fontWeight: 700, cursor: "pointer", color: COLORS.muted }}>✕</button>
        </>
      ) : (
        <>
          <button onClick={() => toggleColorEditing(p)} aria-label={`Change color for ${p}`} style={{
            width: 16, height: 16, borderRadius: 5, background: catColor(p), minWidth: 16, border: "none", padding: 0, cursor: "pointer",
            boxShadow: colorEditing === p ? `0 0 0 2px ${COLORS.card}, 0 0 0 4px ${catColor(p)}` : "none"
          }} />
          <span style={{ flex: 1, fontSize: 12.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.04em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p}</span>
          <span style={{ fontSize: 11, color: COLORS.mutedLight, whiteSpace: "nowrap" }}>{count} categor{count === 1 ? "y" : "ies"}</span>
          <button onClick={() => startGroupEdit(p)} style={iconBtn}><Pencil size={13} /></button>
          <button onClick={() => groupApi.onDeleteParent(typeTab, p)} style={iconBtn} title="Remove group (categories stay)"><Trash2 size={13} /></button>
        </>
      )}
      {colorEditing === p && (
        <div style={{ flexBasis: "100%", width: "100%", padding: "10px 10px 12px", marginTop: 2, borderRadius: 12, background: COLORS.bg }}>
          <CategoryColorPicker value={catColor(p)} onChange={(hex) => onSetColor(p, hex)} onReset={() => onResetColor(p)} />
        </div>
      )}
    </div>
  );

  return (
    <SectionCard title="Categories" icon={<Tag size={13} />} {...(sectionProps || {})}>
      <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 14 }}>
        Rename or remove categories, and bundle related ones under a group (e.g. Food and Groceries under "Food & Drink"). Budgets and Insights can then total a whole group. Renaming updates every transaction, budget, and recurring item that uses it — deleting just stops offering it for new entries, past transactions keep their label.
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
        {[["expense", "Expense"], ["income", "Income"]].map(([id, label]) => (
          <button key={id} onClick={() => { setTypeTab(id); setEditingName(null); setEditingGroup(null); setColorEditing(null); }} style={{
            flex: 1, padding: "8px 10px", borderRadius: 10, border: "1px solid " + (typeTab === id ? COLORS.orange : COLORS.border),
            background: typeTab === id ? COLORS.orangeLight : COLORS.card, color: typeTab === id ? COLORS.orangeDark : COLORS.muted,
            fontWeight: 700, fontSize: 12.5, cursor: "pointer"
          }}>{label}</button>
        ))}
      </div>

      {groupApi && typeSuggestions.length > 0 && (
        <div style={{ background: COLORS.bg, border: "1px solid " + COLORS.border, borderRadius: 12, padding: 12, marginBottom: 14 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>Suggested groups</div>
          {typeSuggestions.map((s) => (
            <div key={s.name} style={{ fontSize: 12, color: COLORS.muted, marginBottom: 3 }}>
              <strong style={{ color: COLORS.text }}>{s.name}</strong> — {s.members.join(", ")}
            </div>
          ))}
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button onClick={() => groupApi.onApply(groupApi.suggestions)} style={{ background: COLORS.orange, color: "#fff", border: "none", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Apply suggestions</button>
            <button onClick={groupApi.onDismiss} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", color: COLORS.muted }}>Not now</button>
          </div>
        </div>
      )}

      {grouped.map((sec) => (
        <div key={sec.parent}>
          {renderGroupHeader(sec.parent, sec.items.length)}
          {sec.items.length === 0 && <div style={{ fontSize: 11.5, color: COLORS.mutedLight, padding: "2px 2px 8px 22px" }}>Empty — assign categories to it with their "Group" menu.</div>}
          {sec.items.map((c, i) => renderRow(c, false, true))}
        </div>
      ))}

      {g.parents.length > 0 && ungrouped.length > 0 && (
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: COLORS.mutedLight, padding: "14px 2px 2px" }}>Ungrouped</div>
      )}
      {ungrouped.map((c, i) => renderRow(c, i === ungrouped.length - 1, false))}

      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <input type="text" placeholder="New category name" value={newName} onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addNew()} style={{ flex: 1, minWidth: 0 }} />
        <button onClick={addNew} style={{ background: COLORS.orangeLight, color: COLORS.orangeDark, border: "none", borderRadius: 10, padding: "0 16px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
          + Add
        </button>
      </div>

      {groupApi && (
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <input type="text" placeholder="New group name (e.g. Food & Drink)" value={newGroup} onChange={(e) => setNewGroup(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addGroup()} style={{ flex: 1, minWidth: 0 }} />
          <button onClick={addGroup} style={{ background: COLORS.card, color: COLORS.muted, border: "1px solid " + COLORS.border, borderRadius: 10, padding: "0 16px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
            + Group
          </button>
        </div>
      )}
    </SectionCard>
  );
}

// Compact color picker used inline under a category row in Settings: a
// curated preset palette, a custom color wheel for anything else, a hex
// text field, and a reset link back to the category's default color.
function CategoryColorPicker({ value, onChange, onReset }) {
  const [customColor, setCustomColor] = useState(value);
  useEffect(() => { setCustomColor(value); }, [value]);

  const apply = (hex) => { setCustomColor(hex); onChange(hex); };

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
        {CATEGORY_COLOR_PRESETS.map((hex) => (
          <button key={hex} onClick={() => apply(hex)} aria-label={hex} style={{
            width: 24, height: 24, borderRadius: "50%", background: hex, border: value.toLowerCase() === hex.toLowerCase() ? `2px solid ${COLORS.text}` : "2px solid transparent",
            cursor: "pointer", padding: 0, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0
          }}>
            {value.toLowerCase() === hex.toLowerCase() && <Check size={11} color="#fff" />}
          </button>
        ))}
        <label style={{
          width: 24, height: 24, borderRadius: "50%", cursor: "pointer", position: "relative", overflow: "hidden",
          border: "2px solid " + COLORS.border, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
          background: `conic-gradient(from 0deg, red, yellow, lime, cyan, blue, magenta, red)`
        }}>
          <input type="color" value={customColor} onChange={(e) => apply(e.target.value)}
            style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", border: "none", padding: 0 }} />
        </label>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <input type="text" value={customColor} onChange={(e) => setCustomColor(e.target.value)}
          onBlur={() => /^#[0-9A-Fa-f]{6}$/.test(customColor) && apply(customColor)}
          onKeyDown={(e) => e.key === "Enter" && /^#[0-9A-Fa-f]{6}$/.test(customColor) && apply(customColor)}
          placeholder="#10B981" style={{ width: 100, fontSize: 12, padding: "6px 8px" }} className="mono" />
        {onReset && <button onClick={onReset} style={{ background: "none", border: "none", color: COLORS.orange, fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>Reset to default</button>}
      </div>
    </div>
  );
}

function AccentColorPicker({ value, onChange }) {
  const [customColor, setCustomColor] = useState(value);
  useEffect(() => { setCustomColor(value); }, [value]);

  const apply = (hex) => { setCustomColor(hex); onChange(hex); };

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
        {ACCENT_PRESETS.map((hex) => (
          <button key={hex} onClick={() => apply(hex)} aria-label={hex} style={{
            width: 36, height: 36, borderRadius: "50%", background: hex, border: value.toLowerCase() === hex.toLowerCase() ? `2px solid ${COLORS.text}` : "2px solid transparent",
            boxShadow: SHADOW, cursor: "pointer", padding: 0, display: "flex", alignItems: "center", justifyContent: "center"
          }}>
            {value.toLowerCase() === hex.toLowerCase() && <Check size={15} color="#fff" />}
          </button>
        ))}
        <label style={{
          width: 36, height: 36, borderRadius: "50%", cursor: "pointer", position: "relative", overflow: "hidden",
          border: "2px solid " + COLORS.border, boxShadow: SHADOW, display: "flex", alignItems: "center", justifyContent: "center",
          background: `conic-gradient(from 0deg, red, yellow, lime, cyan, blue, magenta, red)`
        }}>
          <input type="color" value={customColor} onChange={(e) => apply(e.target.value)}
            style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", border: "none", padding: 0 }} />
        </label>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <input type="text" value={customColor} onChange={(e) => setCustomColor(e.target.value)}
          onBlur={() => /^#[0-9A-Fa-f]{6}$/.test(customColor) && apply(customColor)}
          onKeyDown={(e) => e.key === "Enter" && /^#[0-9A-Fa-f]{6}$/.test(customColor) && apply(customColor)}
          placeholder="#10B981" style={{ width: 120 }} className="mono" />
        <span style={{ fontSize: 11.5, color: COLORS.mutedLight }}>Type or paste any hex color</span>
      </div>
    </>
  );
}

function Settings({ theme, onSetTheme, profile, onSetProfile, categories, entries, onRenameCategory, onDeleteCategory, onAddCategory, onSetCategoryColor, onResetCategoryColor, groupApi, accountTypeApi, accounts, onStartTour, onShowChecklist, checklistHidden, onResetAll }) {
  const [name, setName] = useState(profile.name);
  const [openSections, setOpenSections] = useState({});
  const sp = (id) => ({ collapsible: true, open: !!openSections[id], onToggle: () => setOpenSections((o) => ({ ...o, [id]: !o[id] })) });

  useEffect(() => { setName(profile.name); }, [profile.name]);

  const saveName = () => onSetProfile({ name: name.trim() });

  const reset = () => onSetTheme({ mode: "light", accent: DEFAULT_THEME.accent, secondaryAccent: DEFAULT_THEME.secondaryAccent });

  return (
    <div>
      <SectionCard title="Profile" icon={<Users size={13} />} {...sp("profile")}>
        <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 14 }}>
          Set your name to personalize the greeting at the top of the app.
        </div>
        <FieldLabel>Your Name</FieldLabel>
        <div style={{ display: "flex", gap: 8 }}>
          <input type="text" placeholder="e.g. Brennan" value={name} onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && saveName()} style={{ flex: 1, minWidth: 0 }} />
          <button onClick={saveName} style={{ background: COLORS.orange, color: "#fff", border: "none", borderRadius: 10, padding: "0 18px", fontWeight: 700, fontSize: 13.5, cursor: "pointer" }}>
            Save
          </button>
        </div>
      </SectionCard>

      <div style={{ height: 16 }} />

      <SectionCard title="Appearance" icon={<Palette size={13} />} {...sp("appearance")}>
        <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 14 }}>
          Switch between light and dark, and pick any accent colors you like — it updates buttons, highlights, and charts throughout the app.
        </div>

        <FieldLabel>Mode</FieldLabel>
        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          <button onClick={() => onSetTheme({ mode: "light" })} style={{
            flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            padding: "14px 12px", borderRadius: 14, border: "2px solid " + (theme.mode === "light" ? COLORS.orange : COLORS.border),
            background: theme.mode === "light" ? COLORS.orangeLight : COLORS.card,
            color: theme.mode === "light" ? COLORS.orangeDark : COLORS.muted, fontWeight: 700, fontSize: 13.5, cursor: "pointer"
          }}>
            <Sun size={16} /> Light
          </button>
          <button onClick={() => onSetTheme({ mode: "dark" })} style={{
            flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            padding: "14px 12px", borderRadius: 14, border: "2px solid " + (theme.mode === "dark" ? COLORS.orange : COLORS.border),
            background: theme.mode === "dark" ? COLORS.orangeLight : COLORS.card,
            color: theme.mode === "dark" ? COLORS.orangeDark : COLORS.muted, fontWeight: 700, fontSize: 13.5, cursor: "pointer"
          }}>
            <Moon size={16} /> Dark
          </button>
        </div>

        <FieldLabel>Primary Accent Color</FieldLabel>
        <div style={{ fontSize: 11.5, color: COLORS.mutedLight, marginBottom: 10 }}>
          Used for main buttons, active tabs, and the balance card.
        </div>
        <div style={{ marginBottom: 20 }}>
          <AccentColorPicker value={theme.accent} onChange={(hex) => onSetTheme({ accent: hex })} />
        </div>

        <FieldLabel>Secondary Accent Color</FieldLabel>
        <div style={{ fontSize: 11.5, color: COLORS.mutedLight, marginBottom: 10 }}>
          Used for the "other" option in double selections, like the Type filter in your ledger or the frequency toggle for recurring transactions.
        </div>
        <div style={{ marginBottom: 16 }}>
          <AccentColorPicker value={theme.secondaryAccent} onChange={(hex) => onSetTheme({ secondaryAccent: hex })} />
        </div>

        <button onClick={reset} style={{ background: "none", border: "none", color: COLORS.muted, fontSize: 12, fontWeight: 700, cursor: "pointer", padding: 0 }}>
          Reset to default
        </button>

        <div style={{ borderTop: "1px solid " + COLORS.border, margin: "18px 0 14px" }} />
        <FieldLabel>Preview</FieldLabel>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginBottom: 12 }}>
          <div style={{ padding: "10px 18px", borderRadius: 12, background: COLORS.orange, color: "#fff", fontWeight: 700, fontSize: 13.5 }}>Primary Button</div>
          <div style={{ padding: "10px 16px", borderRadius: 999, background: COLORS.orangeLight, color: COLORS.orangeDark, fontWeight: 700, fontSize: 12.5 }}>Active Pill</div>
          <div style={{ width: 44, height: 44, borderRadius: "50%", background: `linear-gradient(135deg, ${COLORS.orange}, ${COLORS.accentDeep})` }} />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
          <div style={{ padding: "10px 16px", borderRadius: 999, background: COLORS.blueLight, color: COLORS.blue, fontWeight: 700, fontSize: 12.5, border: "1px solid " + COLORS.blue }}>Secondary Pill</div>
          <div style={{ width: 44, height: 44, borderRadius: "50%", background: COLORS.blue }} />
        </div>
      </SectionCard>



      <div style={{ height: 16 }} />

      <CategoryManager categories={categories} entries={entries} onRename={onRenameCategory} onDelete={onDeleteCategory} onAddCategory={onAddCategory} onSetColor={onSetCategoryColor} onResetColor={onResetCategoryColor} groupApi={groupApi} sectionProps={sp("categories")} />

      <div style={{ height: 16 }} />

      <AccountTypesManager api={accountTypeApi} accounts={accounts} sectionProps={sp("accounttypes")} />

      <div style={{ height: 16 }} />

      <SectionCard title="Guided Tour & Help" icon={<Sparkles size={13} />} tour="settings-guide" {...sp("guide")}>
        <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 14 }}>
          New here, or want a refresher? Replay the interactive walkthrough of the app any time — it takes about a minute and you can skip out whenever you like.
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={onStartTour} style={{ display: "flex", alignItems: "center", gap: 6, background: COLORS.orange, color: "#fff", border: "none", borderRadius: 10, padding: "10px 16px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
            <Sparkles size={14} /> Start the tour
          </button>
          {checklistHidden && (
            <button onClick={onShowChecklist} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, color: COLORS.muted, borderRadius: 10, padding: "10px 16px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
              Show Getting Started checklist
            </button>
          )}
        </div>
      </SectionCard>

      <div style={{ height: 16 }} />

      <DangerZone onResetAll={onResetAll} sectionProps={sp("danger")} />
    </div>
  );
}

function DangerZone({ onResetAll, sectionProps }) {
  const [confirming, setConfirming] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const canConfirm = confirmText.trim().toUpperCase() === "RESET";

  const cancel = () => { setConfirming(false); setConfirmText(""); };
  const doReset = () => {
    if (!canConfirm) return;
    onResetAll();
    cancel();
  };

  return (
    <SectionCard title="Danger Zone" icon={<Trash2 size={13} />} {...(sectionProps || {})}>
      <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 14 }}>
        Permanently erase every transaction, account, budget, recurring item, quick add, and category customization on your account. Your sign-in stays active, but this cannot be undone.
      </div>

      {!confirming ? (
        <button onClick={() => setConfirming(true)} style={{
          background: COLORS.roseLight, color: COLORS.rose, border: "1px solid " + COLORS.rose,
          borderRadius: 10, padding: "10px 16px", fontWeight: 700, fontSize: 13, cursor: "pointer"
        }}>
          Reset Account Data
        </button>
      ) : (
        <div style={{ border: "1px solid " + COLORS.rose, borderRadius: 12, padding: 14, background: COLORS.roseLight }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: COLORS.rose, marginBottom: 8 }}>
            This deletes everything and can't be undone.
          </div>
          <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 10 }}>
            Type <strong>RESET</strong> below to confirm.
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input type="text" autoFocus value={confirmText} onChange={(e) => setConfirmText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") doReset(); if (e.key === "Escape") cancel(); }}
              placeholder="RESET" style={{ flex: 1, minWidth: 120 }} />
            <button onClick={doReset} disabled={!canConfirm} style={{
              background: canConfirm ? COLORS.rose : COLORS.border, color: "#fff", border: "none",
              borderRadius: 10, padding: "0 16px", fontWeight: 700, fontSize: 13, cursor: canConfirm ? "pointer" : "not-allowed"
            }}>
              Confirm Reset
            </button>
            <button onClick={cancel} style={{
              background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 10, padding: "0 16px",
              fontWeight: 700, fontSize: 13, cursor: "pointer", color: COLORS.muted
            }}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </SectionCard>
  );
}

/* ---------- shared small components ---------- */

function debtBadgeText(e) {
  if (e.debts && e.debts.length) {
    const unsettled = e.debts.filter((d) => !d.settled);
    if (!unsettled.length) return null;
    const total = unsettled.reduce((s, d) => s + d.amount, 0);
    return `${unsettled.length} ${unsettled.length === 1 ? "person" : "people"} owe you ${fmt(total)}`;
  }
  if (e.split) return `Split · owed ${fmt(e.split.owed)}`;
  return null;
}

function BudgetExcludePicker({ checked, periods, onChange, label, small }) {
  const toggle = (pt) => {
    const next = periods.includes(pt) ? periods.filter((p) => p !== pt) : [...periods, pt];
    // Unticking the last period is the same as not excluding at all.
    if (next.length === 0) onChange(false, BUDGET_PERIODS);
    else onChange(true, BUDGET_PERIODS.filter((p) => next.includes(p)));
  };
  return (
    <div>
      <label style={{ display: "flex", alignItems: "center", gap: small ? 7 : 8, fontSize: small ? 12 : 13, color: COLORS.muted, cursor: "pointer", fontWeight: 600 }}>
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked, BUDGET_PERIODS)} style={{ width: small ? 14 : 15, height: small ? 14 : 15, padding: 0 }} />
        {!small && <Target size={14} />} {label}
      </label>
      {checked && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
          <span style={{ fontSize: 11, color: COLORS.mutedLight, fontWeight: 600 }}>Left out of:</span>
          {BUDGET_PERIODS.map((pt) => {
            const on = periods.includes(pt);
            return (
              <button key={pt} type="button" onClick={() => toggle(pt)} style={{
                padding: "4px 10px", borderRadius: 999, fontSize: 11.5, fontWeight: 700, cursor: "pointer",
                border: "1px solid " + (on ? COLORS.orange : COLORS.border),
                background: on ? COLORS.orangeLight : COLORS.card, color: on ? COLORS.orangeDark : COLORS.muted
              }}>{PERIOD_LABEL[pt]}</button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function EditEntryForm({ entry, categories, accounts, onSave, onCancel, onAddCategory }) {
  const isTransfer = entry.type === "transfer";
  const [amount, setAmount] = useState(entry.amount);
  const [date, setDate] = useState(entry.date);
  const [note, setNote] = useState(entry.note || "");
  const [category, setCategory] = useState(entry.category || "");
  const [accountId, setAccountId] = useState(entry.accountId || "");
  const [fromAccountId, setFromAccountId] = useState(entry.fromAccountId || "");
  const [toAccountId, setToAccountId] = useState(entry.toAccountId || "");
  const [excludeFromBudget, setExcludeFromBudget] = useState(!!entry.excludeFromBudget);
  const [excludedPeriods, setExcludedPeriods] = useState(entry.excludeFromBudget ? excludedPeriodsOf(entry) : BUDGET_PERIODS);
  const [error, setError] = useState("");

  const save = () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) { setError("Enter an amount greater than zero."); return; }
    if (!date) { setError("Pick a date."); return; }
    if (isTransfer) {
      if (!fromAccountId || !toAccountId) { setError("Choose both a from and to account."); return; }
      if (fromAccountId === toAccountId) { setError("Pick two different accounts."); return; }
      onSave({ amount: amt, date, note: note.trim(), fromAccountId, toAccountId });
    } else {
      onSave({ amount: amt, date, note: note.trim(), category, accountId: accountId || null, excludeFromBudget: !isTransfer ? excludeFromBudget : false, excludedPeriods: !isTransfer && excludeFromBudget && excludedPeriods.length < BUDGET_PERIODS.length ? excludedPeriods : undefined });
    }
  };

  return (
    <div style={{ padding: "12px 8px", marginBottom: 6, background: COLORS.bg, border: "1px solid " + COLORS.border, borderRadius: 12 }}>
      <div className="grid-fill" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 8, marginBottom: 8 }}>
        <MoneyInput value={amount} onChange={setAmount} style={{ fontSize: 13, width: "100%", boxSizing: "border-box", minWidth: 0 }} />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ fontSize: 13 }} />
        {isTransfer ? (
          <>
            <AccountSelect value={fromAccountId} onChange={setFromAccountId} accounts={accounts} compact />
            <AccountSelect value={toAccountId} onChange={setToAccountId} accounts={accounts} compact />
          </>
        ) : (
          <>
            <CategorySelect value={category} onChange={setCategory}
              options={entry.type === "expense" ? categories.expense : categories.income} type={entry.type} onAddCategory={onAddCategory} />
            <AccountSelect value={accountId} onChange={setAccountId} accounts={accounts} allowUnassigned compact />
          </>
        )}
        <input type="text" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} style={{ fontSize: 13, gridColumn: "1 / -1" }} />
      </div>
      {!isTransfer && !entry.adjustment && (
        <div style={{ marginBottom: 8 }}>
          <BudgetExcludePicker small checked={excludeFromBudget} periods={excludedPeriods}
            onChange={(chk, per) => { setExcludeFromBudget(chk); setExcludedPeriods(per); }}
            label={`Don't count toward my ${entry.type === "income" ? "goals" : "budgets"}`} />
        </div>
      )}
      {entry.debts && entry.debts.length > 0 && (
        <div style={{ fontSize: 11, color: COLORS.mutedLight, marginBottom: 8 }}>
          This transaction has shared-cost details attached — those aren't editable here, only the base fields above.
        </div>
      )}
      {error && <div style={{ color: COLORS.rose, fontSize: 12, marginBottom: 8, fontWeight: 600 }}>{error}</div>}
      <div style={{ display: "flex", gap: 6 }}>
        <button onClick={save} style={{ background: COLORS.orange, color: "#fff", border: "none", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Save</button>
        <button onClick={onCancel} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", color: COLORS.muted }}>Cancel</button>
      </div>
    </div>
  );
}

function TxRow({ e, last, onRemove, onEdit, onToggleBudget, hideDate, accounts }) {
  const narrow = useIsNarrow();
  const [actionsOpen, setActionsOpen] = useState(false);
  const showBudgetToggle = onToggleBudget && e.type !== "transfer" && !e.adjustment;
  const actionCount = [showBudgetToggle, onEdit, onRemove].filter(Boolean).length;
  // On phones the row keeps its width for the name and amount; the actions
  // tuck behind a "⋯" button and open as a labelled bar under the row.
  const collapseActions = narrow && actionCount > 1;
  const showDateCol = !hideDate && !narrow;
  const badge = debtBadgeText(e);
  const isTransfer = e.type === "transfer";

  let title, subtitle;
  if (isTransfer) {
    const fromName = accounts?.find((a) => a.id === e.fromAccountId)?.name || "Account";
    const toName = accounts?.find((a) => a.id === e.toAccountId)?.name || "Account";
    title = e.note || "Transfer";
    subtitle = `${fromName} → ${toName}`;
  } else {
    title = e.note || e.category;
    const par = parentOf(CATEGORY_GROUPS_LIVE, e.type, e.category);
    subtitle = e.categoryLabel || (par ? `${par} › ${e.category}` : e.category);
  }
  if (!hideDate && narrow) subtitle = `${relDateLabel(e.date)} · ${subtitle}`;

  const budgetBtn = showBudgetToggle && (
    <button onClick={() => onToggleBudget(e.id)} title={e.excludeFromBudget ? "Excluded from budget — click to include" : "In budget — click to exclude"} style={{
      background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8,
      color: e.excludeFromBudget ? COLORS.mutedLight : COLORS.green,
      cursor: "pointer", padding: "5px 7px", display: "flex"
    }}><Target size={13} /></button>
  );
  const editBtn = onEdit && (
    <button onClick={() => onEdit(e)} aria-label="Edit entry" style={{ background: "none", border: "none", color: COLORS.mutedLight, cursor: "pointer", padding: 4, display: "flex" }}>
      <Pencil size={14} />
    </button>
  );
  const removeBtn = onRemove && (
    <button onClick={() => onRemove(e.id)} aria-label="Delete entry" style={{ background: "none", border: "none", color: COLORS.mutedLight, cursor: "pointer", padding: 4, display: "flex" }}>
      <Trash2 size={14} />
    </button>
  );
  const barBtn = { display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 10, border: "1px solid " + COLORS.border, background: COLORS.card, fontSize: 12.5, fontWeight: 700, cursor: "pointer" };

  return (
    <div style={{ borderBottom: last ? "none" : "1px solid " + COLORS.border }}>
      <div style={{ display: "flex", alignItems: "center", gap: narrow ? 8 : 10, padding: "10px 2px" }}>
        {showDateCol && <div className="mono" style={{ fontSize: 11, color: COLORS.muted, width: 46, flexShrink: 0 }}>{e.date.slice(5)}</div>}
        <span style={{
          width: 32, height: 32, minWidth: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
          background: isTransfer ? COLORS.blueLight : catColor(e.category) + "22",
          color: isTransfer ? COLORS.blue : catColor(e.category)
        }}>
          {isTransfer ? <ArrowRightLeft size={14} /> : e.type === "income" ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</div>
          <div style={{ fontSize: 11, color: COLORS.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: 1 }}>{subtitle}</div>
          {(badge || e.recurring || e.adjustment || (e.excludeFromBudget && !e.adjustment)) && (
            <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 3, flexWrap: "wrap" }}>
              {badge && <Badge>{badge}</Badge>}
              {e.recurring && <Badge>Recurring</Badge>}
              {e.adjustment && <Badge>Adjustment</Badge>}
              {e.excludeFromBudget && !e.adjustment && <Badge>{excludedPeriodsOf(e).length === BUDGET_PERIODS.length ? "No budget" : "No " + excludedPeriodsOf(e).join("/") + " budget"}</Badge>}
            </div>
          )}
        </div>
        <div className="mono" style={{ fontSize: 13.5, fontWeight: 700, color: isTransfer ? COLORS.blue : e.type === "income" ? COLORS.green : COLORS.text, textAlign: "right", whiteSpace: "nowrap", flexShrink: 0 }}>
          {isTransfer ? "⇄ " : e.type === "income" ? "+" : "−"}{fmt(e.amount)}
        </div>
        {collapseActions ? (
          <button onClick={() => setActionsOpen((v) => !v)} aria-label="More actions" aria-expanded={actionsOpen} style={{
            background: actionsOpen ? COLORS.orangeLight : "none", border: "none", borderRadius: 8, color: actionsOpen ? COLORS.orangeDark : COLORS.muted,
            cursor: "pointer", padding: 6, display: "flex", flexShrink: 0
          }}><MoreHorizontal size={18} /></button>
        ) : (
          <>{budgetBtn}{editBtn}{removeBtn}</>
        )}
      </div>
      {collapseActions && actionsOpen && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "flex-end", padding: "0 2px 10px" }}>
          {showBudgetToggle && (
            <button onClick={() => onToggleBudget(e.id)} style={{ ...barBtn, color: e.excludeFromBudget ? COLORS.muted : COLORS.green }}>
              <Target size={14} /> {e.excludeFromBudget ? "Count in budget" : "Exclude from budget"}
            </button>
          )}
          {onEdit && <button onClick={() => { setActionsOpen(false); onEdit(e); }} style={{ ...barBtn, color: COLORS.text }}><Pencil size={14} /> Edit</button>}
          {onRemove && <button onClick={() => onRemove(e.id)} style={{ ...barBtn, color: COLORS.rose, borderColor: withAlpha(COLORS.rose, "55") }}><Trash2 size={14} /> Delete</button>}
        </div>
      )}
    </div>
  );
}

const TOAST_STYLES = {
  success: COLORS.orange,
  info: COLORS.blue,
  danger: COLORS.rose,
};

function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" style={{
      position: "fixed", top: 14, left: "50%", transform: "translateX(-50%)", zIndex: 300,
      display: "flex", flexDirection: "column", gap: 8, width: "100%", maxWidth: 380,
      padding: "0 14px", boxSizing: "border-box", pointerEvents: "none"
    }}>
      {toasts.map((t) => <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />)}
    </div>
  );
}

function ToastItem({ toast, onDismiss }) {
  const bg = TOAST_STYLES[toast.type] || TOAST_STYLES.success;
  const Icon = toast.Icon;
  return (
    <div
      className={toast.leaving ? "toast-leaving" : "toast-item"}
      onClick={() => onDismiss(toast.id)}
      style={{
        pointerEvents: "auto", cursor: "pointer",
        display: "flex", alignItems: "center", gap: 10,
        background: bg, color: "#fff", borderRadius: 14, padding: "11px 14px",
        boxShadow: "0 10px 28px rgba(16,24,40,0.2)"
      }}
    >
      <span style={{ width: 26, height: 26, minWidth: 26, borderRadius: "50%", background: "rgba(255,255,255,0.22)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon size={14} />
      </span>
      <span style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.35 }}>{toast.message}</span>
    </div>
  );
}

function Badge({ children }) {
  return <span style={{ fontSize: 10, color: COLORS.muted, background: COLORS.bg, borderRadius: 5, padding: "1px 7px", fontWeight: 600 }}>{children}</span>;
}

function StatRow({ icon, color, label, value }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 2px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ width: 34, height: 34, borderRadius: 11, background: withAlpha(color, "1F"), display: "flex", alignItems: "center", justifyContent: "center", color }}>{icon}</span>
        <span style={{ fontSize: 13.5, fontWeight: 600 }}>{label}</span>
      </div>
      <span className="mono" style={{ fontSize: 14, fontWeight: 700 }}>{value}</span>
    </div>
  );
}

function SummaryCard({ icon, label, value, color, sub }) {
  return (
    <div style={{ background: COLORS.raised, border: "1px solid " + COLORS.cardBorder, borderRadius: 16, padding: "13px 14px", minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 7, color: COLORS.muted, fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10, fontWeight: 800 }}>
        <span style={{ width: 24, height: 24, borderRadius: 8, background: withAlpha(color, "1F"), color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{icon}</span>{label}
      </div>
      <div className="mono" style={{ fontSize: "clamp(14px, 4.4vw, 17px)", fontWeight: 800, color: COLORS.text, overflowWrap: "anywhere", lineHeight: 1.25 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: COLORS.muted, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</div>}
    </div>
  );
}

function SectionCard({ title, icon, right, children, collapsible, open, onToggle, tour }) {
  if (collapsible) {
    return (
      <div data-tour={tour} className="section-card-collapsible" style={{ background: COLORS.card, borderRadius: 20, border: "1px solid " + COLORS.cardBorder, boxShadow: SHADOW, transition: "background-color .3s ease" }}>
        <button type="button" className="section-card-head" onClick={onToggle} aria-expanded={!!open} style={{
          display: "flex", alignItems: "center", gap: 8, width: "100%", background: "none", border: "none", cursor: "pointer",
          padding: "16px 18px", textAlign: "left", color: COLORS.muted
        }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 700 }}>
            {icon}{title}
          </span>
          <ChevronDown size={16} style={{ marginLeft: "auto", flexShrink: 0, transform: open ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
        </button>
        {open && <div className="section-card-body" style={{ padding: "0 18px 18px" }}>{children}</div>}
      </div>
    );
  }
  return (
    <div data-tour={tour} className="section-card" style={{ background: COLORS.card, borderRadius: 20, padding: 18, border: "1px solid " + COLORS.cardBorder, boxShadow: SHADOW, transition: "background-color .3s ease" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11.5, color: COLORS.muted, textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 800 }}>
          {icon}{title}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

// Category picker used throughout the app: the trigger looks like a
// color-coded pill for the current selection, and the dropdown offers every
// option as its own colored pill instead of a plain text list. Pass
// `compact` for tight spaces (e.g. a table row); omit `onAddCategory` to
// hide the "add new category" affordance (e.g. read-only pickers).
// Generic icon-pill dropdown: the trigger shows the selected item's icon (in
// a tinted circle matching its color) and label, and the open panel lists
// every item the same way. Backs both AccountSelect (below) and the account
// "Type" picker. `items` is [{ id, label, Icon, color }].
function IconPillSelect({ value, onChange, items, compact, footer }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function onDocClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const pick = (id) => { onChange(id); setOpen(false); };
  const current = items.find((it) => it.id === value) || items[0];
  const badgeSize = compact ? 18 : 22;
  const iconSize = compact ? 10 : 12;

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button type="button" onClick={() => setOpen((v) => !v)} style={{
        width: "100%", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between",
        gap: compact ? 6 : 8, padding: compact ? "4px 8px 4px 4px" : "6px 11px 6px 6px", borderRadius: compact ? 8 : 10,
        border: "1px solid " + COLORS.border, background: COLORS.card, cursor: "pointer"
      }}>
        <span style={{ display: "flex", alignItems: "center", gap: compact ? 6 : 8, minWidth: 0 }}>
          {current && (
            <span style={{
              width: badgeSize, height: badgeSize, borderRadius: "50%", background: withAlpha(current.color, "22"),
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0
            }}>
              <current.Icon size={iconSize} color={current.color} />
            </span>
          )}
          <span style={{ fontSize: compact ? 11.5 : 14, color: COLORS.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {current ? current.label : "Select…"}
          </span>
        </span>
        <ChevronDown size={compact ? 12 : 14} style={{ color: COLORS.muted, flexShrink: 0, transform: open ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
      </button>
      {open && (
        <div className="nav-dropdown" style={{
          position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 30,
          background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 12, padding: 8,
          boxShadow: "0 8px 24px rgba(0,0,0,0.16)", maxHeight: 260, overflowY: "auto"
        }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {items.map((item) => {
              const active = item.id === value;
              return (
                <button key={item.id} type="button" onClick={() => pick(item.id)} style={{
                  display: "flex", alignItems: "center", gap: 6, padding: "4px 11px 4px 4px", borderRadius: 999,
                  border: "1px solid " + (active ? item.color : COLORS.border),
                  background: active ? withAlpha(item.color, "22") : COLORS.bg,
                  color: active ? item.color : COLORS.text, fontSize: 12.5, fontWeight: 600, cursor: "pointer"
                }}>
                  <span style={{
                    width: 20, height: 20, borderRadius: "50%", background: withAlpha(item.color, active ? "33" : "22"),
                    display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0
                  }}>
                    <item.Icon size={11} color={item.color} />
                  </span>
                  {item.label}
                </button>
              );
            })}
          </div>
          {footer && footer({ close: () => setOpen(false) })}
        </div>
      )}
    </div>
  );
}

// Account picker used throughout the app: shows each account as a pill with
// its account-type icon and color. Pass `allowUnassigned` to include a
// blank "Unassigned" option (value ""); pass `compact` for tight spaces.
function AccountSelect({ value, onChange, accounts, allowUnassigned, compact }) {
  const items = accounts.map((a) => {
    const t = accountTypeInfo(a.type);
    return { id: a.id, label: a.name, Icon: t.icon, color: t.color };
  });
  const withUnassigned = allowUnassigned ? [{ id: "", label: "Unassigned", Icon: X, color: COLORS.mutedLight }, ...items] : items;
  return <IconPillSelect value={value} onChange={onChange} items={withUnassigned} compact={compact} />;
}

// Account "Type" picker (Bank, E-Wallet, Cash, …) — same pill style, backed
// by the fixed ACCOUNT_TYPES list rather than the user's own accounts.
function AccountTypeSelect({ value, onChange, compact, api }) {
  const items = getAccountTypes().map((t) => ({ id: t.id, label: t.label, Icon: t.icon, color: t.color }));
  const footer = api ? ({ close }) => <AccountTypeAdder api={api} onCreated={(id) => { onChange(id); close(); }} /> : null;
  return <IconPillSelect value={value} onChange={onChange} items={items} compact={compact} footer={footer} />;
}

// Small form for creating a custom account type: name, icon and colour.
function AccountTypeAdder({ api, onCreated, alwaysOpen }) {
  const [open, setOpen] = useState(!!alwaysOpen);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("star");
  const [color, setColor] = useState(CATEGORY_COLOR_PRESETS[2]);
  const [error, setError] = useState("");
  const reset = () => { setName(""); setIcon("star"); setColor(CATEGORY_COLOR_PRESETS[2]); setError(""); if (!alwaysOpen) setOpen(false); };
  const submit = () => {
    const res = api.onAdd(name, icon, color);
    if (!res.ok) { setError(res.error); return; }
    if (onCreated) onCreated(res.id);
    reset();
  };
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} style={{
        marginTop: 8, width: "100%", background: "none", border: "1px dashed " + COLORS.border, borderRadius: 999,
        padding: "6px 11px", fontSize: 12, fontWeight: 700, color: COLORS.muted, cursor: "pointer"
      }}>+ Add new account type</button>
    );
  }
  const Preview = ACCOUNT_ICON_OPTIONS[icon];
  return (
    <div style={{ marginTop: 8, padding: 10, border: "1px solid " + COLORS.border, borderRadius: 12, background: COLORS.bg }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <span style={{ width: 28, height: 28, borderRadius: "50%", background: withAlpha(color, "22"), display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Preview size={14} color={color} />
        </span>
        <input autoFocus placeholder="Type name, e.g. Investments" value={name} onChange={(e) => { setName(e.target.value); setError(""); }}
          onKeyDown={(e) => { if (e.key === "Enter") submit(); }} style={{ flex: 1, minWidth: 0, fontSize: 12.5 }} />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8 }}>
        {Object.entries(ACCOUNT_ICON_OPTIONS).map(([key, Ico]) => (
          <button key={key} type="button" onClick={() => setIcon(key)} aria-label={key} style={{
            width: 28, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
            border: "1px solid " + (icon === key ? color : COLORS.border), background: icon === key ? withAlpha(color, "22") : COLORS.card
          }}><Ico size={13} color={icon === key ? color : COLORS.muted} /></button>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8 }}>
        {CATEGORY_COLOR_PRESETS.map((h) => (
          <button key={h} type="button" onClick={() => setColor(h)} aria-label={h} style={{
            width: 20, height: 20, borderRadius: 6, background: h, border: "none", padding: 0, cursor: "pointer",
            boxShadow: color === h ? `0 0 0 2px ${COLORS.bg}, 0 0 0 4px ${h}` : "none"
          }} />
        ))}
      </div>
      {error && <div style={{ color: COLORS.rose, fontSize: 11.5, fontWeight: 600, marginBottom: 6 }}>{error}</div>}
      <div style={{ display: "flex", gap: 6 }}>
        <button type="button" onClick={submit} style={{ background: COLORS.orange, color: "#fff", border: "none", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Add type</button>
        {!alwaysOpen && <button type="button" onClick={reset} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", color: COLORS.muted }}>Cancel</button>}
      </div>
    </div>
  );
}

// Settings list for the user's own account types: rename, re-icon, recolour, delete.
function AccountTypesManager({ api, accounts, sectionProps }) {
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const types = api.types;
  const usage = (id) => accounts.filter((a) => a.type === id).length;
  const commit = (t) => {
    const res = api.onUpdate(t.id, { label: name });
    if (res.ok) setEditing(null);
  };
  return (
    <SectionCard title="Account Types" icon={<Landmark size={13} />} {...(sectionProps || {})}>
      <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 14 }}>
        Add your own account types (e.g. Investments, Joint Account) with a custom icon and colour — they appear alongside Bank, Cash and the rest when you add or edit an account. Deleting one moves its accounts to "Other" and keeps the name as their label.
      </div>
      {types.length === 0 && <EmptyNote>No custom types yet. Add one below.</EmptyNote>}
      {types.map((t, i) => {
        const Ico = ACCOUNT_ICON_OPTIONS[t.icon] || CircleDollarSign;
        const isEditing = editing === t.id;
        return (
          <div key={t.id} style={{ padding: "10px 2px", borderBottom: i === types.length - 1 ? "none" : "1px solid " + COLORS.border }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ width: 30, height: 30, borderRadius: "50%", background: withAlpha(t.color, "22"), display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Ico size={14} color={t.color} />
              </span>
              {isEditing ? (
                <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") commit(t); if (e.key === "Escape") setEditing(null); }} style={{ flex: 1, minWidth: 0, fontSize: 13.5 }} />
              ) : (
                <span style={{ flex: 1, minWidth: 0, fontSize: 13.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.label}</span>
              )}
              <span style={{ fontSize: 11, color: COLORS.mutedLight, whiteSpace: "nowrap" }}>{usage(t.id)} account{usage(t.id) === 1 ? "" : "s"}</span>
              {isEditing ? (
                <>
                  <button onClick={() => commit(t)} style={{ background: COLORS.orange, color: "#fff", border: "none", borderRadius: 8, padding: "6px 10px", cursor: "pointer", display: "flex" }}><Check size={12} /></button>
                  <button onClick={() => setEditing(null)} style={{ background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 8, padding: "6px 10px", fontSize: 11.5, fontWeight: 700, cursor: "pointer", color: COLORS.muted }}>✕</button>
                </>
              ) : (
                <>
                  <button onClick={() => { setEditing(t.id); setName(t.label); }} style={{ background: "none", border: "none", color: COLORS.mutedLight, cursor: "pointer", display: "flex" }}><Pencil size={13} /></button>
                  <button onClick={() => api.onRemove(t.id)} style={{ background: "none", border: "none", color: COLORS.mutedLight, cursor: "pointer", display: "flex" }}><Trash2 size={13} /></button>
                </>
              )}
            </div>
            {isEditing && (
              <div style={{ marginTop: 10, paddingLeft: 40 }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8 }}>
                  {Object.entries(ACCOUNT_ICON_OPTIONS).map(([key, I2]) => (
                    <button key={key} type="button" onClick={() => api.onUpdate(t.id, { icon: key })} aria-label={key} style={{
                      width: 28, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
                      border: "1px solid " + (t.icon === key ? t.color : COLORS.border), background: t.icon === key ? withAlpha(t.color, "22") : COLORS.card
                    }}><I2 size={13} color={t.icon === key ? t.color : COLORS.muted} /></button>
                  ))}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  {CATEGORY_COLOR_PRESETS.map((h) => (
                    <button key={h} type="button" onClick={() => api.onUpdate(t.id, { color: h })} aria-label={h} style={{
                      width: 20, height: 20, borderRadius: 6, background: h, border: "none", padding: 0, cursor: "pointer",
                      boxShadow: t.color === h ? `0 0 0 2px ${COLORS.card}, 0 0 0 4px ${h}` : "none"
                    }} />
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
      <AccountTypeAdder api={api} alwaysOpen />
    </SectionCard>
  );
}

function CategorySelect({ value, onChange, options, type, onAddCategory, compact, allowGroups }) {
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    function onDocClick(e) {
      if (ref.current && !ref.current.contains(e.target)) { setOpen(false); setAdding(false); }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const commit = () => {
    const name = newName.trim();
    if (!name) { setAdding(false); return; }
    if (onAddCategory(type, name) === false) return;
    onChange(name);
    setNewName("");
    setAdding(false);
    setOpen(false);
  };

  const pick = (c) => { onChange(c); setOpen(false); };
  const color = catColor(value);

  // Options are shown under their parent group when the type has any; with
  // allowGroups (budgets), the group itself is also pickable ("covers all").
  const gset = (type && CATEGORY_GROUPS_LIVE[type]) || EMPTY_GROUPS.expense;
  const sections = gset.parents
    .map((p) => ({ parent: p, items: options.filter((o) => gset.map[o] === p) }))
    .filter((s) => s.items.length > 0);
  const ungrouped = options.filter((o) => !gset.map[o] || !gset.parents.includes(gset.map[o]));
  const pill = (c, isGroup) => {
    const active = c === value;
    const optColor = catColor(c);
    return (
      <button key={(isGroup ? "g:" : "") + c} type="button" onClick={() => pick(c)} style={{
        display: "flex", alignItems: "center", gap: 6, padding: "6px 11px", borderRadius: 999,
        border: "1px solid " + (active ? optColor : COLORS.border),
        background: active ? withAlpha(optColor, "22") : COLORS.bg,
        color: active ? optColor : COLORS.text, fontSize: 12.5, fontWeight: isGroup ? 800 : 600, cursor: "pointer"
      }}>
        <span style={{ width: 7, height: 7, borderRadius: 2, background: optColor, flexShrink: 0 }} />
        {isGroup ? `${c} (all)` : c}
      </button>
    );
  };
  const sectionLabel = { fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: COLORS.mutedLight, marginBottom: 6 };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button type="button" onClick={() => setOpen((v) => !v)} style={{
        width: "100%", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between",
        gap: compact ? 6 : 8, padding: compact ? "5px 8px" : "9px 11px", borderRadius: compact ? 8 : 10,
        border: "1px solid " + COLORS.border, background: COLORS.card, cursor: "pointer"
      }}>
        <span style={{ display: "flex", alignItems: "center", gap: compact ? 6 : 8, minWidth: 0 }}>
          <span style={{ width: compact ? 7 : 9, height: compact ? 7 : 9, borderRadius: 3, background: color, flexShrink: 0 }} />
          <span style={{ fontSize: compact ? 11.5 : 14, color: COLORS.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value}</span>
        </span>
        <ChevronDown size={compact ? 12 : 14} style={{ color: COLORS.muted, flexShrink: 0, transform: open ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
      </button>
      {open && (
        <div className="nav-dropdown" style={{
          position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 30,
          background: COLORS.card, border: "1px solid " + COLORS.border, borderRadius: 12, padding: 8,
          boxShadow: "0 8px 24px rgba(0,0,0,0.16)", maxHeight: 260, overflowY: "auto"
        }}>
          {adding ? (
            <div style={{ display: "flex", gap: 6, padding: 2 }}>
              <input autoFocus placeholder="New category name" value={newName} onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") setAdding(false); }}
                style={{ flex: 1, minWidth: 0, fontSize: 12.5 }} />
              <button onClick={commit} style={{ background: COLORS.orange, color: "#fff", border: "none", borderRadius: 8, padding: "0 12px", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>Add</button>
              <button onClick={() => setAdding(false)} style={{ background: COLORS.bg, border: "1px solid " + COLORS.border, borderRadius: 8, padding: "0 10px", fontSize: 12.5, fontWeight: 700, cursor: "pointer", color: COLORS.muted }}>✕</button>
            </div>
          ) : (
            <>
              {sections.length === 0 ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {options.map((o) => pill(o, false))}
                </div>
              ) : (
                <div>
                  {sections.map((s) => (
                    <div key={s.parent} style={{ marginBottom: 10 }}>
                      {allowGroups ? <div style={{ marginBottom: 6 }}>{pill(s.parent, true)}</div> : <div style={sectionLabel}>{s.parent}</div>}
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{s.items.map((o) => pill(o, false))}</div>
                    </div>
                  ))}
                  {ungrouped.length > 0 && (
                    <div>
                      <div style={sectionLabel}>Ungrouped</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{ungrouped.map((o) => pill(o, false))}</div>
                    </div>
                  )}
                </div>
              )}
              {onAddCategory && (
                <button type="button" onClick={() => setAdding(true)} style={{
                  marginTop: 8, width: "100%", background: "none", border: "1px dashed " + COLORS.border, borderRadius: 999,
                  padding: "6px 11px", fontSize: 12, fontWeight: 700, color: COLORS.muted, cursor: "pointer"
                }}>+ Add new category</button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

// Money field used everywhere an amount is typed: digits fill in from the
// right with the decimal placed automatically (type 1234 -> 12.34), the
// number keypad opens on phones, and the whole value is selected on focus so
// typing replaces it. `value` may be a number or a string; onChange gets a
// string like "12.34" (or "" when cleared). `allowNegative` adds a ± toggle
// for balances that can be below zero, since phone keypads have no minus key.
function MoneyInput({ value, onChange, allowNegative, placeholder = "0.00", style, className = "mono", disabled, autoFocus, onKeyDown, ariaLabel }) {
  const [negPending, setNegPending] = useState(false);
  const num = value === "" || value == null ? null : Number(value);
  const valid = num != null && !isNaN(num);
  const display = valid ? num.toFixed(2) : "";
  const isNeg = allowNegative && (valid ? num < 0 : negPending);

  const emit = (digitsStr, negative) => {
    if (!digitsStr) { onChange(""); return; }
    onChange(negative && Number(digitsStr) !== 0 ? "-" + digitsStr : digitsStr);
  };
  const handle = (e) => {
    const raw = e.target.value;
    let negative = isNeg;
    // Typing "-" on a keyboard flips the sign too.
    if (allowNegative && (raw.match(/-/g) || []).length !== (display.match(/-/g) || []).length) negative = !negative;
    const formatted = formatCentsInput(raw);
    if (!formatted) setNegPending(negative);
    emit(formatted, negative);
  };
  const flip = () => {
    if (!valid || num === 0) { setNegPending((v) => !v); return; }
    onChange((-num).toFixed(2));
  };

  const input = (
    <input type="text" inputMode="decimal" autoComplete="off" placeholder={placeholder} aria-label={ariaLabel}
      value={display} onChange={handle} onFocus={(e) => e.target.select()} disabled={disabled} autoFocus={autoFocus} onKeyDown={onKeyDown}
      style={allowNegative ? { ...style, width: undefined, flex: 1, minWidth: 0 } : style} className={className} />
  );
  if (!allowNegative) return input;
  return (
    <div style={{ display: "flex", gap: 6, width: (style && style.width) || "100%", marginBottom: style && style.marginBottom }}>
      <button type="button" onClick={flip} disabled={disabled} aria-label={isNeg ? "Make positive" : "Make negative"} title="Switch between positive and negative" style={{
        flexShrink: 0, minWidth: 42, borderRadius: 10, border: "1px solid " + (isNeg ? COLORS.rose : COLORS.border),
        background: isNeg ? COLORS.roseLight : COLORS.card, color: isNeg ? COLORS.rose : COLORS.muted, fontWeight: 800, fontSize: 15, cursor: "pointer"
      }}>{isNeg ? "−" : "+"}</button>
      {input}
    </div>
  );
}

function FieldLabel({ children }) {
  return <div style={{ fontSize: 11.5, color: COLORS.muted, marginBottom: 6, fontWeight: 700 }}>{children}</div>;
}

function EmptyNote({ children }) {
  return (
    <div style={{
      padding: "18px 16px", color: COLORS.muted, fontSize: 13, textAlign: "center", lineHeight: 1.5,
      border: "1px dashed " + COLORS.border, borderRadius: 14, background: withAlpha(COLORS.bg, "99")
    }}>{children}</div>
  );
}

function SelectBox({ value, onChange, children }) {
  return (
    <div style={{ position: "relative" }}>
      <select value={value} onChange={(e) => onChange(e.target.value)} style={{ fontSize: 12, padding: "6px 26px 6px 10px", appearance: "none" }}>
        {children}
      </select>
      <ChevronDown size={13} style={{ position: "absolute", right: 8, top: 9, pointerEvents: "none", color: COLORS.muted }} />
    </div>
  );
}

function GlobalStyle() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
      * { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
      .mono { font-variant-numeric: tabular-nums; letter-spacing: -0.01em; }
      body { -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
      * { scrollbar-width: thin; scrollbar-color: ${COLORS.border} transparent; }
      ::-webkit-scrollbar { width: 8px; height: 8px; }
      ::-webkit-scrollbar-thumb { background: ${COLORS.border}; border-radius: 8px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::selection { background: ${COLORS.orangeLight}; }
      input, select {
        font-family: inherit; background: ${COLORS.inputBg}; border: 1px solid ${COLORS.border}; color: ${COLORS.text};
        border-radius: 12px; padding: 9px 11px; font-size: 14px; outline: none;
        transition: border-color .15s, box-shadow .15s, background-color .2s ease, color .2s ease;
      }
      input:hover, select:hover { border-color: ${shade(COLORS.border, -0.12)}; }
      input:focus, select:focus { border-color: ${COLORS.orange}; background: ${COLORS.card}; box-shadow: 0 0 0 3px ${withAlpha(COLORS.orange, "2E")}; }
      input:disabled, select:disabled { opacity: .6; cursor: not-allowed; }
      select {
        appearance: none; -webkit-appearance: none; padding-right: 30px !important; cursor: pointer;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='${encodeURIComponent(COLORS.muted)}' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
        background-repeat: no-repeat; background-position: right 10px center;
      }
      input::placeholder { color: ${COLORS.mutedLight}; }
      button:focus-visible { outline: 2px solid ${COLORS.orange}; outline-offset: 2px; }
      input[type="checkbox"] { accent-color: ${COLORS.orange}; }
      button {
        transition: opacity .15s ease, transform .12s cubic-bezier(0.4,0,0.2,1), box-shadow .15s ease, background .15s ease, color .15s ease, border-color .15s ease;
        -webkit-tap-highlight-color: transparent;
      }
      @media (hover: hover) { button:hover { opacity: 0.88; } }
      html { -webkit-text-size-adjust: 100%; }
      .app-root { overflow-x: clip; padding-top: calc(22px + env(safe-area-inset-top)) !important; padding-bottom: calc(60px + env(safe-area-inset-bottom)) !important; }
      .toast-stack { top: calc(14px + env(safe-area-inset-top)) !important; }
      .sidebar-drawer { padding-top: env(safe-area-inset-top); padding-bottom: env(safe-area-inset-bottom); }
      input[type="date"] { min-height: 40px; min-width: 0; }
      .grid-fill > input, .grid-fill > select { width: 100%; box-sizing: border-box; min-width: 0; }
      input[type="date"]::-webkit-date-and-time-value { text-align: left; }
      .recharts-wrapper, .recharts-surface { max-width: 100%; }
      button:active { transform: scale(0.94); }
      .nav-dropdown { animation: dropdownIn .12s ease-out; transform-origin: top left; }
      @keyframes dropdownIn { from { opacity: 0; transform: scale(0.96) translateY(-4px); } to { opacity: 1; transform: scale(1) translateY(0); } }
      .hero-wave { animation: waveScroll 9s linear infinite; }
      @keyframes waveScroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
      .tab-panel { animation: tabIn .25s cubic-bezier(0.4,0,0.2,1); }
      @keyframes tabIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
      .toast-item { animation: toastIn .25s cubic-bezier(0.4,0,0.2,1); }
      @keyframes toastIn { from { opacity: 0; transform: translateY(-10px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
      .toast-leaving { animation: toastOut .2s ease forwards; }
      @keyframes toastOut { from { opacity: 1; transform: translateY(0) scale(1); } to { opacity: 0; transform: translateY(-8px) scale(0.96); } }

      .mobile-menu-btn { display: none; }
      .sidebar-backdrop {
        position: fixed; inset: 0; background: rgba(0,0,0,0.45); z-index: 250;
        opacity: 0; pointer-events: none; transition: opacity .2s ease;
      }
      .sidebar-backdrop.open { opacity: 1; pointer-events: auto; }
      .sidebar-drawer {
        position: fixed; top: 0; left: 0; bottom: 0; width: 78%; max-width: 300px;
        background: ${COLORS.card}; z-index: 260; display: flex; flex-direction: column;
        transform: translateX(-100%); transition: transform .25s cubic-bezier(0.4,0,0.2,1);
        box-shadow: 0 0 40px rgba(0,0,0,0.25);
      }
      .sidebar-drawer.open { transform: translateX(0); }

      @media (max-width: 767px) {
        .mobile-menu-btn { display: flex; align-items: center; justify-content: center; }
        .nav-top-bar { display: none !important; }
        /* 16px stops iPhone Safari zooming in whenever a field is tapped. */
        input:not([type="checkbox"]):not([type="radio"]), select, textarea { font-size: 16px !important; }
      }
      @media (max-width: 560px) {
        .mgrid-1 { grid-template-columns: minmax(0, 1fr) !important; }
        .mgrid-2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; }
        .mgrid-1 > *, .mgrid-2 > * { min-width: 0; }
        .csv-row { grid-template-columns: 18px minmax(0, 1fr) auto !important; row-gap: 6px !important; }
        .csv-row > input:not([type="checkbox"]), .csv-row > select { grid-column: 2 / -1; width: 100%; box-sizing: border-box; }
        .cat-group-select { order: 10; flex: 1 0 calc(100% - 26px); max-width: none !important; margin-left: 24px; }
        .mspan { grid-column: 1 / -1 !important; }
        .pie-wrap { margin: 0 auto; }
        .pill-row > button { flex: 1 0 auto !important; padding-left: 10px !important; padding-right: 10px !important; }
      }
      @media (max-width: 420px) {
        .app-root { padding-left: 12px !important; padding-right: 12px !important; }
        .section-card { padding: 14px !important; border-radius: 18px !important; }
        .section-card-head { padding: 14px !important; }
        .section-card-body { padding: 0 14px 14px !important; }
      }
      @media (min-width: 768px) {
        .sidebar-drawer, .sidebar-backdrop { display: none !important; }
      }

      @media print {
        .no-print, .nav-top-bar, .mobile-menu-btn, .sidebar-drawer, .sidebar-backdrop, .toast-stack { display: none !important; }
        .app-root { padding: 0 !important; background: ${COLORS.bg} !important; }
        .section-card, .section-card-collapsible { box-shadow: none !important; break-inside: avoid; }
        * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      }
      @media (prefers-reduced-motion: reduce) {
        .hero-wave, .tab-panel, .nav-dropdown, .toast-item, .toast-leaving, .sidebar-drawer, .sidebar-backdrop, button { animation: none !important; transition: none !important; }
      }
    `}</style>
  );
}
