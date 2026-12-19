import { CONTACT } from "@/lib/legal";
import Link from "next/link";
import { AuthShell } from "@/components/marketing/auth-shell";
import { SubmitButton } from "@/components/ui/submit-button";
import { Input, Label } from "@/components/ui/input";
import { ctaCopy } from "@/lib/launch";
import { NOINDEX } from "@/lib/seo";
import { PasswordField } from "@/components/ui/password-field";

// Home Screen / install from the login page opens as the dashboard app.
export const metadata = { ...NOINDEX, title: "Log in", manifest: "/app/manifest.webmanifest", appleWebApp: { capable: true, title: "droplr", statusBarStyle: "black-translucent" as const } };

export default async function LoginPage(props: { searchParams: Promise<{ error?: string; next?: string; verified?: string; verify?: string }> }) {
  const searchParams = await props.searchParams;
  return (
    <AuthShell title="Log in" subtitle="Label owners land in Admin. Artists land in their Dashboard.">
      <form method="post" action="/api/auth/login" className="space-y-4">
        <input type="hidden" name="next" value={searchParams.next ?? ""} />
        <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" required autoComplete="email" /></div>
        <div className="space-y-2">
          <div className="flex items-baseline justify-between"><Label htmlFor="password">Password</Label><Link href="/forgot-password" className="text-xs text-muted-foreground underline hover:text-foreground">Forgot password?</Link></div>
          <PasswordField id="password" name="password" mode="signin" required />
        </div>
        {searchParams.verified && <p className="text-sm text-emerald-400">Email confirmed. Log in to carry on.</p>}
        {searchParams.verify === "invalid" && <p className="text-sm text-red-400">That confirmation link is invalid, used or expired. Log in and press Resend link.</p>}
        {searchParams.error === "locked" ? (
          <p className="text-sm text-red-400">Too many failed attempts. Wait 15 minutes, or <Link href="/forgot-password" className="underline">reset your password</Link>.</p>
        ) : searchParams.error === "suspended" ? (
          <p className="text-sm text-red-400">This account is suspended. Email <a href={`mailto:${CONTACT.support}`} className="underline">{CONTACT.support}</a> if you think that&apos;s a mistake.</p>
        ) : searchParams.error ? (
          <p className="text-sm text-red-400">Wrong email or password.</p>
        ) : null}
        <SubmitButton className="w-full" pendingLabel="Logging in…">Log in</SubmitButton>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">New label? <Link className="text-foreground underline" href="/signup">{ctaCopy().open ? "Start free" : "Request early access"}</Link></p>
    </AuthShell>
  );
}
