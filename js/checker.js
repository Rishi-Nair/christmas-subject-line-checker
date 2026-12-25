// Christmas email subject line checker: pure functions, no DOM.
// These are rules of thumb from email marketing practice, not a prediction of open rates.

export const LIMITS = {
  mobileChars: 40,   // roughly what a phone inbox shows before cutting the line
  desktopChars: 60,  // roughly what a desktop inbox shows
  idealMin: 20,
  idealMax: 50,
  previewMin: 40,
  previewMax: 110,
};

// Words that spam filters and readers both distrust.
export const SPAM_PHRASES = [
  "free", "100%", "act now", "buy now", "click here", "limited time", "risk free", "risk-free",
  "guaranteed", "winner", "you have been selected", "cash", "£££", "$$$", "no catch",
  "once in a lifetime", "urgent", "order now", "best price", "cheap",
];

// Phrases every inbox is full of in December. Not wrong, just easy to scroll past.
export const CROWDED_PHRASES = [
  "merry christmas", "happy holidays", "season's greetings", "seasons greetings", "ho ho ho",
  "holiday sale", "christmas sale", "festive sale", "jingle all the way", "tis the season",
  "'tis the season", "black friday deals", "deck the halls", "christmas is coming",
];

export const URGENCY = ["last chance", "ends tonight", "ends today", "ends at midnight", "final call",
  "last day", "only hours", "today only", "order by", "last order", "before christmas", "while stock lasts"];

/** The highest score a line can get when it fails the spam or shouting check. */
export const SPAM_CAP = 40;

export const PERSONAL = /\{\{?\s*(first_?name|name|fname)\s*\}?\}|\*\|FNAME\|\*|%FIRSTNAME%/i;

const EMOJI = /\p{Extended_Pictographic}/gu;

/** Characters as people see them (an emoji counts as one). */
export function visibleLength(s) {
  return [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(s)].length;
}

/** The part of a subject a phone shows, with an ellipsis if it is cut. */
export function truncate(s, n = LIMITS.mobileChars) {
  const parts = [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(s)].map((x) => x.segment);
  if (parts.length <= n) return s;
  return parts.slice(0, n - 1).join("").trimEnd() + "…";
}

function found(text, phrases) {
  const t = ` ${text.toLowerCase().replace(/[’]/g, "'")} `;
  return phrases.filter((p) => {
    const esc = p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${esc}($|[^a-z0-9])`, "i").test(t);
  });
}

function capsWords(s) {
  return (s.match(/\b[A-Z]{3,}\b/g) || []).filter((w) => !["UK", "USA", "VIP", "DIY", "FAQ", "BOGOF"].includes(w));
}

/**
 * Check a subject line (and optional preview text).
 * Returns { score 0-100, grade, checks: [{id, label, status: pass|warn|fail, detail, points}] }.
 */
export function check(subject, preview = "") {
  subject = String(subject || "").trim();
  preview = String(preview || "").trim();
  const checks = [];
  const add = (id, label, status, detail, points) => checks.push({ id, label, status, detail, points });
  const len = visibleLength(subject);

  if (!subject) {
    return { score: 0, grade: "–", length: 0, checks: [{ id: "empty", label: "Subject line", status: "fail", detail: "Type a subject line to check it.", points: 0 }] };
  }

  // 1. length (25 points)
  if (len >= LIMITS.idealMin && len <= LIMITS.mobileChars) add("length", "Length", "pass", `${len} characters: fits a phone inbox in full.`, 25);
  else if (len > LIMITS.mobileChars && len <= LIMITS.idealMax) add("length", "Length", "warn", `${len} characters: a phone may cut the end. Put the key words first.`, 18);
  else if (len < LIMITS.idealMin) add("length", "Length", "warn", `${len} characters: very short. Say what's inside.`, 15);
  else if (len <= LIMITS.desktopChars) add("length", "Length", "warn", `${len} characters: phones will cut about ${len - LIMITS.mobileChars + 1} characters.`, 10);
  else add("length", "Length", "fail", `${len} characters: too long for most inboxes.`, 0);

  // 2. spam words (20)
  const spam = found(subject, SPAM_PHRASES);
  if (!spam.length) add("spam", "Spammy words", "pass", "None found.", 20);
  else add("spam", "Spammy words", spam.length > 1 ? "fail" : "warn", `Found: ${spam.map((w) => `“${w}”`).join(", ")}. Filters and readers both distrust these.`, spam.length > 1 ? 0 : 10);

  // 3. shouting (15)
  const caps = capsWords(subject);
  const bangs = (subject.match(/!/g) || []).length;
  const shout = caps.length + Math.max(0, bangs - 1);
  if (!shout) add("shouting", "Capitals and !", "pass", bangs ? "One exclamation mark is fine." : "No shouting.", 15);
  else add("shouting", "Capitals and !", shout > 1 ? "fail" : "warn",
    [caps.length ? `capitals: ${caps.join(", ")}` : "", bangs > 1 ? `${bangs} exclamation marks` : ""].filter(Boolean).join("; ").replace(/^./, (c) => c.toUpperCase()) + ".", shout > 1 ? 0 : 8);

  // 4. emoji (10)
  const emoji = (subject.match(EMOJI) || []).length;
  if (emoji <= 1) add("emoji", "Emoji", "pass", emoji ? "One emoji: stands out without looking like spam." : "No emoji. One festive emoji can help it stand out.", 10);
  else add("emoji", "Emoji", emoji > 3 ? "fail" : "warn", `${emoji} emoji. Keep it to one.`, emoji > 3 ? 0 : 5);

  // 5. crowded phrases (10)
  const crowd = found(subject, CROWDED_PHRASES);
  if (!crowd.length) add("crowd", "Stands out in December", "pass", "No stock festive phrases.", 10);
  else add("crowd", "Stands out in December", "warn", `${crowd.map((w) => `“${w}”`).join(", ")} is in hundreds of December subject lines. Say something only you can say.`, 3);

  // 6. a reason to open now (10)
  const urgent = found(subject, URGENCY);
  const specific = /\d/.test(subject);
  if (urgent.length || specific) add("reason", "Reason to open", "pass", urgent.length ? `Has a deadline: “${urgent[0]}”.` : "Has a concrete number or date.", 10);
  else add("reason", "Reason to open", "warn", "No deadline, number or date. Christmas has real deadlines: use them.", 4);

  // 7. preview text (10)
  const plen = visibleLength(preview);
  if (!preview) add("preview", "Preview text", "warn", "Empty. The inbox will show the first line of your email instead.", 3);
  else if (preview.toLowerCase() === subject.toLowerCase()) add("preview", "Preview text", "fail", "Repeats the subject. Use it to add something new.", 0);
  else if (plen < LIMITS.previewMin) add("preview", "Preview text", "warn", `${plen} characters: room for more detail.`, 7);
  else if (plen > LIMITS.previewMax) add("preview", "Preview text", "warn", `${plen} characters: the end will be cut.`, 7);
  else add("preview", "Preview text", "pass", `${plen} characters: adds to the subject.`, 10);

  // bonus: personalisation (shown, no points so it never punishes lists without names)
  if (PERSONAL.test(subject)) add("personal", "Personalised", "pass", "Uses the reader's name. Check every contact has one.", 0);

  let score = Math.max(0, Math.min(100, checks.reduce((s, c) => s + c.points, 0)));
  // A line that looks like spam may never reach the inbox, so its other strengths don't count.
  const spamLike = checks.some((c) => (c.id === "spam" || c.id === "shouting") && c.status === "fail");
  if (spamLike) score = Math.min(score, SPAM_CAP);
  const grade = score >= 85 ? "Strong" : score >= 65 ? "Good" : score >= 45 ? "Needs work" : "Weak";
  return { score, grade, length: len, checks };
}

/** Compare two versions and say which is likely to read better, and why. */
export function compare(a, b) {
  const diff = a.score - b.score;
  if (Math.abs(diff) < 5) return { winner: null, text: "Too close to call. This is what an A/B test is for: send each to a random half of a small test group." };
  const w = diff > 0 ? "A" : "B";
  const [win, lose] = diff > 0 ? [a, b] : [b, a];
  const better = win.checks.filter((c) => { const o = lose.checks.find((x) => x.id === c.id); return o && c.points > o.points; }).map((c) => c.label.toLowerCase().replace("december", "December"));
  return { winner: w, text: `Version ${w} scores ${Math.abs(diff)} points higher${better.length ? `, mainly on ${new Intl.ListFormat("en-GB").format(better)}` : ""}. Still test it: rules of thumb can't know your audience.` };
}
