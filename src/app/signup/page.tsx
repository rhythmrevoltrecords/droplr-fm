import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { AuthShell } from "@/components/marketing/auth-shell";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Input, Label } from "@/components/ui/input";
import { signupsOpen } from "@/lib/launch";
import { CONTACT } from "@/lib/legal";
import { PLAN_LIMITS } from "@/lib/plans";
import { findUsableInvite } from "@/lib/signup-invites";
import { PasswordField } from "@/components/ui/password-field";

export const dynamic = "force-dynamic";
export const metadata = pageMeta({ title: "Start free", description: "Make a droplr.fm account for your releases: pre-saves, smart links, download gates and a bio page.", path: "/signup" });

type SP = { error?: string; plan?: string; invite?: string; closed?: string; waitlisted?: string; waitlist_error?: string; type?: string; ref?: string; code?: string };

/** Pre-launch: waitlist, with a small "have an invite?" route to the real form (the API still enforces the allowlist). */
function InviteOnly({ searchParams }: { searchParams: SP }) {
  if (searchParams.waitlisted) {
    return (
      <AuthShell title="You're on the list" subtitle="We'll email you when droplr.fm opens to more artists and labels.">
        <Button asChild variant="outline" className="w-full"><Link href="/">Back to droplr.fm</Link></Button>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="droplr.fm is invite-only for now" subtitle="We're onboarding a small group of artists and labels first. Leave your email and we'll let you know when signups open.">
      <form method="post" action="/api/waitlist/launch" className="space-y-4">
        {/* honeypot */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        <div className="space-y-2"><Label htmlFor="email">Your email</Label><Input id="email" name="email" type="email" required autoComplete="email" /></div>
        {searchParams.waitlist_error && <p className="text-sm text-red-400">Enter a valid email address.</p>}
        {searchParams.code && <p className="text-sm text-amber-400">That invite link has expired, been used up or been switched off. Ask the person who sent it for a new one, or join the waitlist.</p>}
        {searchParams.closed && <p className="text-sm text-amber-400">That email doesn&apos;t have an early-access invite yet. Join the waitlist, or email {CONTACT.hello}.</p>}
        <p className="text-xs text-muted-foreground">We&apos;ll only use this to tell you when droplr.fm opens. <Link href="/legal/privacy" className="underline">Privacy</Link></p>
        <SubmitButton className="w-full" pendingLabel="Sending…">Request early access</SubmitButton>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        Have an invite? <Link className="text-foreground underline" href="/signup?invite=1">Create your account</Link> · <Link className="text-foreground underline" href="/login">Log in</Link>
      </p>
    </AuthShell>
  );
}

export default async function SignupPage(props: { searchParams: Promise<SP> }) {
  const searchParams = await props.searchParams;
  // Owner invite link (/signup?code=…): opens the form even while signups are closed.
  const inv = searchParams.code ? await findUsableInvite(searchParams.code) : null;
  const invite = inv?.ok ? inv.invite : null;
  if (!signupsOpen() && !searchParams.invite && !invite) return <InviteOnly searchParams={searchParams} />;
  const planNames: Record<string, string> = { artist: "Artist", artist_pro: "Artist Pro", pro: "Pro", label: "Label" };
  const typeGiven = searchParams.type === "artist" || searchParams.type === "label";
  const planGiven = !!searchParams.plan && !!planNames[searchParams.plan];
  const kind = invite?.kind === "artist" || invite?.kind === "label" ? invite.kind : searchParams.type === "artist" || searchParams.plan?.startsWith("artist") ? "artist" : searchParams.type === "label" || planGiven ? "label" : "artist";
  const plan = searchParams.plan && planNames[searchParams.plan] && (kind === "artist" ? searchParams.plan.startsWith("artist") : !searchParams.plan.startsWith("artist")) ? searchParams.plan : null;
  const keep = (type: string) => `/signup?type=${type}${searchParams.invite ? "&invite=1" : ""}${searchParams.ref ? "&ref=1" : ""}${invite ? `&code=${searchParams.code}` : ""}`;
  // Nothing says which account this is (no invite kind, no ?type, no ?plan): ask first, with two
  // doors, instead of quietly defaulting to a label account most people arriving here don't want.
  if (!invite?.kind && !typeGiven && !planGiven) {
    return (
      <AuthShell title="Start free" subtitle={`Free is one artist and ${PLAN_LIMITS.free.releases} new releases in any 12 months, for artists and labels alike. No card.`}>
        {invite && (
          <p className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">
            You&apos;re invited to droplr.fm. Pick the account that fits, then create it on the next screen.
          </p>
        )}
        {searchParams.ref && <p className="mb-4 rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-sm">A friend invited you to droplr.fm. Pick your account below and they&apos;re thanked once you&apos;re a paying member.</p>}
        <nav aria-label="Choose your account" className="grid gap-3">
          <Link href={keep("artist")} className="group rounded-xl border bg-background/40 px-4 py-3.5 transition hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400">
            <span className="block font-semibold">I release my own music</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">An artist account for your own releases, fan list and promo.</span>
          </Link>
          <Link href={keep("label")} className="group rounded-xl border bg-background/40 px-4 py-3.5 transition hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400">
            <span className="block font-semibold">I run a label</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">Start free with one artist. Add your roster on Pro.</span>
          </Link>
        </nav>
        <p className="mt-5 text-center text-sm text-muted-foreground">Have an account? <Link className="text-foreground underline" href="/login">Log in</Link></p>
      </AuthShell>
    );
  }
  return (
    <AuthShell
      title={plan ? "Create your account" : "Start free"}
      subtitle={plan ? `Create your ${kind} account, then choose ${planNames[plan]} billing on the next screen.` : kind === "artist" ? `Pre-saves, a fan list and promo tools for your own releases. ${PLAN_LIMITS.free.releases} releases free, no card.` : `Free covers one artist and ${PLAN_LIMITS.free.releases} releases a year. Add your roster on Pro. No card.`}
    >
      {invite && (
        <p className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">
          You&apos;re invited to droplr.fm. Your account starts on the Free plan (no card), and you can upgrade any time.
        </p>
      )}
      {!invite?.kind && <div role="radiogroup" aria-label="Account type" className="mb-5 grid grid-cols-2 rounded-xl border p-1 text-sm">
        {(["artist", "label"] as const).map((k) => (
          <Link key={k} role="radio" aria-checked={kind === k} href={keep(k)} className={`rounded-[7px] px-3 py-2 text-center font-medium transition ${kind === k ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
            {k === "artist" ? "I'm an artist" : "I run a label"}
          </Link>
        ))}
      </div>}
      {searchParams.ref && <p className="mb-4 rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-sm">A friend invited you to droplr.fm. Sign up below and they&apos;re thanked once you&apos;re a paying member.</p>}
      <form method="post" action="/api/auth/signup" className="space-y-4">
        <input type="hidden" name="kind" value={kind} />
        {invite && <input type="hidden" name="inviteCode" value={searchParams.code} />}
        <div className="space-y-2"><Label htmlFor="orgName">{kind === "artist" ? "Artist name" : "Label name"}</Label><Input id="orgName" name="orgName" required placeholder={kind === "artist" ? "Ototo" : "Night Shift Records"} /></div>
        <div className="space-y-2"><Label htmlFor="email">Your email</Label><Input id="email" name="email" type="email" required autoComplete="email" defaultValue={invite?.email ?? undefined} readOnly={!!invite?.email} /></div>
        <div className="space-y-2"><Label htmlFor="password">Password</Label><PasswordField id="password" name="password" mode="new" required /></div>
        {plan && <input type="hidden" name="plan" value={plan} />}
        <label className="flex items-start gap-2.5 text-sm text-muted-foreground">
          <input type="checkbox" name="terms" value="yes" required className="mt-0.5 h-4 w-4 shrink-0 accent-violet-500" />
          <span>I agree to the <Link className="text-foreground underline" href="/legal/terms" target="_blank">Terms of Service</Link> and <Link className="text-foreground underline" href="/legal/privacy" target="_blank">Privacy Policy</Link>, including the <Link className="text-foreground underline" href="/legal/data-processing" target="_blank">Data Processing Terms</Link> for fan data.</span>
        </label>
        {searchParams.error && <p className="text-sm text-red-400">{searchParams.error}</p>}
        <SubmitButton className="w-full" pendingLabel="Creating your account…">{kind === "artist" ? "Create artist account" : "Create label account"}</SubmitButton>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">Have an account? <Link className="text-foreground underline" href="/login">Log in</Link></p>
    </AuthShell>
  );
}
