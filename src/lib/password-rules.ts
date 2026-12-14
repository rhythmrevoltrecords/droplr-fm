/**
 * Password rules shared by the server (lib/auth) and the password field in the browser.
 *
 * Pure on purpose: no imports. The password field is a client component, and a client component
 * that transitively imports lib/db breaks the webpack build (tsc can't see it). lib/auth imports
 * from here, never the other way round.
 */

export const MIN_PASSWORD = 10;
export const MAX_PASSWORD = 200;
/** bcrypt only reads the first 72 bytes, so anything after that would be silently ignored. */
export const MAX_PASSWORD_BYTES = 72;

/**
 * Words people build passwords from. Matched after the password is lower-cased, stripped of
 * leading/trailing digits and symbols, and un-leeted, so "P@ssw0rd2024!" counts as "password".
 */
const COMMON_WORDS = new Set([
  "password", "passwort", "passw", "pass", "letmein", "welcome", "iloveyou", "admin", "administrator", "login",
  "qwerty", "qwertz", "azerty", "asdf", "asdfgh", "zxcvbn", "abc", "abcd", "abcdef", "monkey", "dragon", "master",
  "shadow", "sunshine", "princess", "football", "baseball", "soccer", "hockey", "superman", "batman", "starwars",
  "trustno", "whatever", "freedom", "hello", "hellothere", "secret", "summer", "winter", "spring", "autumn",
  "changeme", "default", "access", "computer", "internet", "michael", "jordan", "charlie", "liverpool", "chelsea",
  "arsenal", "pokemon", "minecraft", "fortnite", "music", "musician", "producer", "techno", "house", "garage",
  "spotify", "soundcloud", "beatport", "test", "testing", "guest", "user", "temp",
  // this app's own names
  "droplr", "droplrfm", "dropler", "rhythmrevolt", "rhythmrevoltrecords",
]);

const RUNS = ["abcdefghijklmnopqrstuvwxyz", "qwertyuiopasdfghjklzxcvbnm", "qwertzuiopasdfghjklyxcvbnm", "azertyuiopqsdfghjklmwxcvbn", "01234567890", "1qaz2wsx3edc4rfv5tgb", "1q2w3e4r5t6y7u8i9o0p"];

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "@": "a", "$": "s", "!": "i", "|": "l", "+": "t" };

/** "P@ssw0rd2024!" -> "password". Trailing/leading digits and symbols go first, then leet swaps. */
function base(pw: string): string {
  const trimmed = pw.toLowerCase().replace(/^[^a-z]+/, "").replace(/[^a-z]+$/, "");
  return [...trimmed].map((c) => LEET[c] ?? c).join("").replace(/[^a-z0-9]/g, "");
}

/** Every character the same, or the whole thing is a stretch of one keyboard/alphabet/number run (either direction), or one short chunk repeated. */
function isPattern(s: string): boolean {
  if (s.length < 3) return true;
  if (/^(.)\1+$/.test(s)) return true;
  for (const run of RUNS) for (const r of [run, [...run].reverse().join("")]) if ((r + r).includes(s)) return true;
  const rep = s.match(/^(.{1,4})\1+$/);
  return !!rep;
}

/**
 * True when the password is one people commonly use: a common word (or this app's name) dressed up
 * with digits, symbols and leet; a keyboard or number run; a short chunk repeated; or the email's
 * local part. Checked as they type (worth catching instantly) and again on the server.
 */
export function isCommonPassword(pw: string, email?: string | null): boolean {
  const lower = pw.toLowerCase();
  const compact = lower.replace(/[^a-z0-9]/g, "");
  if (!compact) return true;
  if (isPattern(compact)) return true;
  const b = base(pw);
  if (!b) return false; // digits and symbols only, and not a run: weak on length alone, but not a "common" one
  if (COMMON_WORDS.has(b) || isPattern(b)) return true;
  // Two common words glued together ("letmeinplease" isn't, "passwordadmin" is).
  for (const w of COMMON_WORDS) if (b.startsWith(w) && COMMON_WORDS.has(b.slice(w.length))) return true;
  const local = email?.split("@")[0]?.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (local && local.length >= 3 && (b === local || compact === local || compact.replace(/\d+$/, "") === local)) return true;
  return false;
}

/** Returns an error message, or null when the password is acceptable. Used by every server route that sets a password. */
export function passwordProblem(pw: string, email?: string | null): string | null {
  if (pw.length < MIN_PASSWORD) return `Password must be at least ${MIN_PASSWORD} characters`;
  if (pw.length > MAX_PASSWORD) return "Password is too long";
  if (new TextEncoder().encode(pw).length > MAX_PASSWORD_BYTES) return `Password is too long (${MAX_PASSWORD_BYTES} characters at most, fewer with emoji or accents)`;
  const local = email?.split("@")[0]?.toLowerCase() ?? "";
  if (local.length >= 4 && pw.toLowerCase().includes(local)) return "Password can't contain your email name";
  if (/^(.)\1+$/.test(pw)) return "Password can't be one repeated character";
  if (isCommonPassword(pw, email)) return "That's a commonly used password. Try a short phrase only you would think of";
  return null;
}

/**
 * Strength as 0–4, for the outline round the field. Not a gate (the server's passwordProblem is):
 * it shows progress while typing. Length does most of the work; mixing kinds of character adds a
 * little; a common password scores 0 however long it is.
 */
export function passwordScore(pw: string, email?: string | null): 0 | 1 | 2 | 3 | 4 {
  if (!pw) return 0;
  if (isCommonPassword(pw, email)) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  let s = 0;
  if (pw.length >= 6) s++;
  if (pw.length >= MIN_PASSWORD) s++;
  if (pw.length >= 14 || (pw.length >= MIN_PASSWORD && kinds >= 3)) s++;
  if (pw.length >= 18 || (pw.length >= 14 && kinds >= 3)) s++;
  return Math.min(4, s) as 0 | 1 | 2 | 3 | 4;
}

/** Letters and digits that can't be mistaken for each other: no 0/O/o, 1/l/I/i. */
const READABLE = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * A strong random password in four readable groups, like Kp7m-x3Rw-q9Tz-h4Nc. Every group has an
 * upper, a lower and a digit. ~90 bits. Uses crypto.getRandomValues with rejection sampling so
 * every character is equally likely.
 */
export function suggestPassword(random: (buf: Uint8Array) => Uint8Array = (b) => crypto.getRandomValues(b)): string {
  const pick = (set: string) => {
    const limit = 256 - (256 % set.length);
    for (;;) {
      const [n] = random(new Uint8Array(1));
      if (n < limit) return set[n % set.length];
    }
  };
  const lower = "abcdefghjkmnpqrstuvwxyz", upper = "ABCDEFGHJKLMNPQRSTUVWXYZ", digit = "23456789";
  const group = () => {
    const g = [pick(upper), pick(lower), pick(digit), pick(READABLE)];
    for (let i = g.length - 1; i > 0; i--) { const j = Number(pick("0123".slice(0, i + 1))); [g[i], g[j]] = [g[j], g[i]]; }
    return g.join("");
  };
  return [group(), group(), group(), group()].join("-");
}
