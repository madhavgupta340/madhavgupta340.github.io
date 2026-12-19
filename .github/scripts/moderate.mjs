// Guestbook moderator: deletes new or edited guestbook comments that contain slurs or abuse.
// Run by .github/workflows/guestbook-moderation.yml. Locally: node moderate.mjs --dry-run "some text"
import { readFileSync } from "node:fs";
import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from "obscenity";

const matcher = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });

// Your own list: same idea, simpler matching.
const LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s", "!": "i" };
const squash = (t) => [...t.toLowerCase()].map((c) => LEET[c] ?? c).join("").replace(/[^a-z\u00c0-\u024f\u0900-\u097f]/g, "");
let extra = [];
try {
  extra = readFileSync(new URL("../guestbook-blocklist.txt", import.meta.url), "utf8")
    .split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map(squash).filter(Boolean);
} catch { /* no list */ }

// Abuse that isn't a swear word. Matched as whole words, after the same swaps as above.
const PHRASES = [
  "kill yourself", "kill urself", "kill ur self", "kys", "go die", "neck yourself", "end yourself",
  "hang yourself", "nobody likes you", "everyone hates you", "you should die", "i will kill you",
];
const words = (t) => " " + [...t.toLowerCase()].map((c) => LEET[c] ?? c).join("").replace(/[^a-z\u00c0-\u024f\u0900-\u097f]+/g, " ").trim() + " ";

// Common slurs the package can miss. Stored in ROT13 so the repository doesn't show them
// in plain text; matched only as whole words (or plurals), so "raccoon" or "spicy" are fine.
const rot13 = (t) => t.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
const SLURS = ("avttn avttre snttbg snt qlxr genaal puvax fcvp xvxr jrgonpx tbbx entursnq gbjryurnq " +
  "cnxv pbba ornare ergneq fcnm").split(" ").map(rot13);

// "f u c k" or "f.u.c.k" → "fuck", so spaced-out letters don't slip through.
const unspace = (t) => t.replace(/(?:^|(?<=\s))(?:[\p{L}\d@$!][\s.\-_*]+){2,}[\p{L}\d@$!](?=\s|$|[,.!?])/gu, (m) => m.replace(/[\s.\-_*]+/g, ""));

export function isAbusive(text) {
  if (!text) return false;
  const joined = unspace(text);
  if (matcher.hasMatch(text) || matcher.hasMatch(joined)) return true;
  const w = words(text), wj = words(joined);
  if (PHRASES.some((p) => w.includes(` ${p} `))) return true;
  if (SLURS.some((x) => [w, wj].some((t) => t.includes(` ${x} `) || t.includes(` ${x}s `)))) return true;
  const flat = squash(text);
  return extra.some((x) => flat.includes(x));
}

const args = process.argv.slice(2);
if (args[0] === "--dry-run") {
  for (const t of args.slice(1)) console.log(isAbusive(t) ? "REMOVE" : "keep  ", JSON.stringify(t));
  process.exit(0);
}

const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
const comment = event.comment;
// Only comments in the guestbook thread.
if (!comment || event.discussion?.title !== "Guestbook") process.exit(0);
if (!isAbusive(comment.body)) { console.log(`Kept comment ${comment.node_id}.`); process.exit(0); }

const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    query: "mutation($id: ID!) { deleteDiscussionComment(input: { id: $id }) { comment { id } } }",
    variables: { id: comment.node_id },
  }),
});
const out = await res.json();
if (!res.ok || out.errors) { console.error("Could not delete the comment:", JSON.stringify(out.errors ?? res.status)); process.exit(1); }
// The text itself is not printed: Action logs of a public repository are public.
console.log(`Removed comment ${comment.node_id} by @${comment.user?.login}.`);
