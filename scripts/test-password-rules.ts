/**
 * Password rules (lib/password-rules): the common-password check, the strength score and the
 * suggested password. Pure functions, no database or server.
 *
 * Negative control: emptying COMMON_WORDS makes the "common" cases fail; changing READABLE to
 * include 0/O/1/l makes the look-alike check fail.
 *
 *   npm run test:password
 */
import { MIN_PASSWORD, isCommonPassword, passwordProblem, passwordScore, suggestPassword } from "../src/lib/password-rules";

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) { passed++; return; }
  failed++;
  console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
}

const common: [string, string?][] = [
  ["Password1!"], ["password123"], ["P@ssw0rd2024!"], ["qwertyuiop"], ["12345678"], ["1234567890"], ["0987654321"],
  ["droplr2024"], ["Droplr.fm!!"], ["letmein123"], ["aaaaaaaaaa"], ["abcabcabcabc"], ["iloveyou12"], ["1q2w3e4r5t"],
  ["summer2026"], ["cody1234!", "cody@example.com"], ["passwordadmin"],
];
for (const [pw, email] of common) check(`"${pw}" is flagged as common`, isCommonPassword(pw, email));

const fine = ["correct horse battery", "Kp7m-x3Rw-q9Tz-h4Nc", "night shift lowlight", "garagebasslines!", "bluemoon-tram-42", "8392017465"];
for (const pw of fine) check(`"${pw}" is not flagged as common`, !isCommonPassword(pw));

check("the server refuses a common password", passwordProblem("Password123!", "x@y.com") !== null);
check("the server refuses one under the minimum", passwordProblem("a".repeat(MIN_PASSWORD - 1)) !== null);
check("the server refuses one bcrypt would cut short (over 72 bytes)", passwordProblem("Zq8#vL2!mW".repeat(8)) !== null);
check("72 bytes is still accepted", passwordProblem("Zq8#vL2!mW".repeat(7) + "k9") === null);
check("multi-byte characters count as bytes", passwordProblem("Zq8#vL2!mW" + "é".repeat(32)) !== null);
check("the server accepts a long phrase", passwordProblem("night shift lowlight", "x@y.com") === null);
check("the server refuses the email's own name", passwordProblem("ototomusic99", "ototomusic@x.com") !== null);

check("a common password scores 0 however long", passwordScore("Password123456789!") === 0);
check("empty scores 0", passwordScore("") === 0);
check("short scores low", passwordScore("shortpw1") <= 1);
check("a long phrase scores 4", passwordScore("correct horse battery staple") === 4);
check("score never decreases as a non-common password grows",
  [..."night shift lowlight"].every((_, i, a) => i === 0 || passwordScore(a.slice(0, i + 1).join("")) >= passwordScore(a.slice(0, i).join("")) || isCommonPassword(a.slice(0, i + 1).join(""))));

const seen = new Set<string>();
let shapeOk = true, lookAlikeFree = true, strong = true;
for (let i = 0; i < 2000; i++) {
  const s = suggestPassword();
  seen.add(s);
  if (!/^([A-Za-z2-9]{4}-){3}[A-Za-z2-9]{4}$/.test(s) || !s.split("-").every((g) => /[A-Z]/.test(g) && /[a-z]/.test(g) && /\d/.test(g))) shapeOk = false;
  if (/[01lIoOi]/.test(s)) lookAlikeFree = false;
  if (passwordProblem(s) !== null || passwordScore(s) < 4) strong = false;
}
check("suggestions are four groups of four, each with upper, lower and digit", shapeOk);
check("suggestions never use look-alike characters (0 O o 1 l I i)", lookAlikeFree);
check("suggestions pass the server rules and score 4", strong);
check("suggestions don't repeat", seen.size === 2000);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
