import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { GuideSlot } from "@/components/admin/guide-slot";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { countryName } from "@/lib/analytics";
import { requireUser } from "@/lib/auth";
import { capturedSummary, fanSummary, importedSummary, listCaptured, listFans, listImported } from "@/lib/fans";
import { FanImportForm } from "@/components/admin/fan-import-form";
import { isListenChoice, platformMeta } from "@/lib/platforms";
import { planOf } from "@/lib/plans";
import { formatInTz } from "@/lib/time";
import { fmtNum } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Fans" };

const PAGE = 100;

export default async function FansPage(props: { searchParams: Promise<{ q?: string; show?: string; news?: string; country?: string; store?: string; page?: string }> }) {
  const sp = await props.searchParams;
  const user = await requireUser("label");
  const org = user.organization;
  const plan = planOf(org.plan);
  const page = Math.max(1, Math.min(1000, Number(sp.page) || 1));
  const filter = {
    q: sp.q?.trim().slice(0, 100) || undefined,
    // ?news=1 is the old link shape; keep it working.
    news: sp.show === "news" || sp.news === "1",
    unsubscribed: sp.show === "unsub",
    country: /^[A-Z]{2}$/.test(sp.country ?? "") ? sp.country : undefined,
    listenOn: isListenChoice(sp.store) ? sp.store : undefined,
  };
  const imported = sp.show === "imported";
  // Addresses fans typed into a droplr page of this account's own. A separate view from Imported
  // because the copy on that one — consent came from elsewhere, never in a release-day send —
  // is true of an import and misleading about a page capture.
  const captured = sp.show === "pages";
  const other = imported || captured;
  const [summary, fans, impSummary, impRows, capSummary, capRows] = await Promise.all([
    fanSummary(org.id),
    other ? Promise.resolve([]) : listFans(org.id, filter, PAGE + 1, (page - 1) * PAGE),
    importedSummary(org.id),
    imported ? listImported(org.id, filter.q, PAGE, (page - 1) * PAGE) : Promise.resolve([]),
    capturedSummary(org.id),
    captured ? listCaptured(org.id, filter.q, PAGE, (page - 1) * PAGE) : Promise.resolve([]),
  ]);
  const more = fans.length > PAGE;
  const rows = fans.slice(0, PAGE);
  const qs = (extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { q: filter.q, show: filter.news ? "news" : filter.unsubscribed ? "unsub" : undefined, country: filter.country, store: filter.listenOn, ...extra };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    return `/admin/fans${p.size ? `?${p}` : ""}`;
  };
  const exportHref = `/api/admin/fans/export${qs({}).replace("/admin/fans", "")}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{imported ? "Imported contacts" : captured ? "From your pages" : "Fans"}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {imported
              ? <>A list you collected before droplr — <Link href="/admin/fans" className="underline">back to fans</Link></>
              : captured
              ? <>Addresses fans gave you on your own pages — <Link href="/admin/fans" className="underline">back to fans</Link></>
              : "Everyone who pre-saved any of your releases, in one list."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Import sits next to Export because that is where anyone looks for it. It was only
              reachable from a stat tile at first, which is a place people read, not click. */}
          {!other && (
            <Button asChild variant="outline">
              <Link href="/admin/fans?show=imported">Import a list</Link>
            </Button>
          )}
          {plan.csvExport ? (
            <Button asChild variant="outline"><a href={exportHref}>Export CSV</a></Button>
          ) : (
            <Link href="/admin/settings/billing" className="text-sm text-violet-400 underline">Export is on paid plans</Link>
          )}
        </div>
      </div>

      {/* Said at the moment of export, not only in the file. The CSV already carries news_opt_in,
          unsubscribed and the consent dates, so the data is correct either way — but once the file
          is on someone's laptop droplr cannot enforce any of it, and "we told them" is the only
          part still available to us. Hidden when the list is already filtered to news, where the
          rows are the ones they may email. */}
      {!other && plan.csvExport && !filter.news && (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardContent className="p-4 text-sm text-muted-foreground">
            <strong className="text-foreground">Before you paste this into a mailer.</strong> This export is everyone, not everyone you may email. Send marketing or newsletters only to rows where <code>news_opt_in</code> is <code>true</code>, and drop every row where <code>unsubscribed</code> is <code>true</code> — in Mailchimp, in a spreadsheet, anywhere. The columns are in the file; once it leaves droplr, honouring them is on you. Want only the mailable ones? <Link href="/admin/fans?show=news" className="underline">Filter to news opt-ins</Link> first, then export.
          </CardContent>
        </Card>
      )}

      <GuideSlot guide="superfans" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6">
        {[
          { label: "Fans", value: summary.total, hint: "unique emails", href: "/admin/fans" },
          { label: "Opted in to news", value: summary.news, hint: "you can email about anything", href: "/admin/fans?show=news" },
          { label: "Came back", value: summary.returning, hint: "pre-saved 2+ releases", href: undefined },
          { label: "Unsubscribed", value: summary.unsubscribed, hint: "never email again", href: "/admin/fans?show=unsub" },
          { label: "From your pages", value: capSummary.total, hint: `${fmtNum(capSummary.mailable)} can be emailed`, href: "/admin/fans?show=pages" },
          { label: "Imported", value: impSummary.total, hint: `${fmtNum(impSummary.mailable)} can be emailed`, href: "/admin/fans?show=imported" },
        ].map((t) => {
          const card = (
            <Card key={t.label} className={`p-4${t.href ? " hover:border-violet-500/40" : ""}`}>
              <div className="text-xs uppercase tracking-wide text-muted-foreground">{t.label}</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums">{fmtNum(t.value)}</div>
              <div className="text-xs text-muted-foreground">{t.hint}</div>
            </Card>
          );
          return t.href ? <Link key={t.label} href={t.href}>{card}</Link> : card;
        })}
      </div>

      {imported ? (
        <div className="space-y-6">
          <Card className="border-amber-500/30 bg-amber-500/5">
            <CardContent className="p-4 text-sm text-muted-foreground">
              <strong className="text-foreground">Consent came with them, not with the tool.</strong> If someone ticked a box to hear about your music on another service, that consent is yours and it carries over. What doesn&apos;t carry over is an address someone typed in once to get a file — that was a transaction, not a subscription.
              <br /><br />
              Imported contacts are <strong className="text-foreground">never</strong> included in a release-day send. They can only be reached by a news email you write and send yourself. The best thing to send them is your pre-save link: the ones who sign up become real fans with fresh consent.
              <br /><br />
              <strong className="text-foreground">On old lists:</strong> addresses collected years ago bounce and draw complaints, and that damages the reputation of the domain your release-day emails go out from. Send to your most recent contacts first and see how it lands before you send to all of them.
            </CardContent>
          </Card>

          <FanImportForm />

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Imported contacts</CardTitle>
              <CardDescription>{fmtNum(impSummary.mailable)} can be emailed · {fmtNum(impSummary.pending)} waiting to sign up themselves · {fmtNum(impSummary.unsubscribed)} unsubscribed</CardDescription>
            </CardHeader>
            <CardContent>
              <form method="get" className="mb-4 flex gap-3">
                <input type="hidden" name="show" value="imported" />
                <Input name="q" defaultValue={filter.q} placeholder="Search email" aria-label="Search email" />
                <SubmitButton variant="outline">Search</SubmitButton>
              </form>
              {impRows.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Nothing imported yet.</p>
              ) : (
                <Table>
                  <THead><TR><TH>Email</TH><TH>From</TH><TH>Consent</TH><TH>Status</TH><TH>Added</TH></TR></THead>
                  <TBody>
                    {impRows.map((r) => (
                      <TR key={r.id}>
                        <TD className="font-medium">{r.email}</TD>
                        <TD className="text-muted-foreground">{r.consentSource}</TD>
                        <TD className="text-muted-foreground">{r.consentKind === "marketing" ? "Opted in to news" : "Download only"}</TD>
                        <TD>
                          {r.status === "mailable" ? <Badge variant="success">Can email</Badge>
                            : r.status === "unsubscribed" ? <Badge variant="danger">Unsubscribed</Badge>
                            : <Badge>Waiting to sign up</Badge>}
                        </TD>
                        <TD className="text-muted-foreground">{formatInTz(r.createdAt, org.timezone)}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      ) : captured ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">From your pages</CardTitle>
            <CardDescription>{fmtNum(capSummary.mailable)} can be emailed · {fmtNum(capSummary.unsubscribed)} unsubscribed</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              These people typed their address into one of your pages and ticked the box themselves, so droplr
              recorded the exact wording they agreed to. They are reachable by a news email you write and send
              yourself &mdash; never by a release-day email, which only ever goes to people who pre-saved that
              release.
            </p>
            <form method="get" className="flex gap-3">
              <input type="hidden" name="show" value="pages" />
              <Input name="q" defaultValue={filter.q} placeholder="Search email" aria-label="Search email" />
              <SubmitButton variant="outline">Search</SubmitButton>
            </form>
            {capRows.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Nobody yet. Turn on <strong className="text-foreground">Email list</strong> when you edit a bio
                link and a box appears under your links.
              </p>
            ) : (
              <Table>
                <THead><TR><TH>Email</TH><TH>Page</TH><TH>Status</TH><TH>Subscribed</TH></TR></THead>
                <TBody>
                  {capRows.map((r) => (
                    <TR key={r.id}>
                      <TD className="font-medium">{r.email}</TD>
                      {/* Blank when the page has since been deleted. The address stays: it is the
                          account's, and the page was only where the fan arrived. */}
                      <TD className="text-muted-foreground">{r.bioPage?.title ?? "\u2014"}</TD>
                      <TD>
                        {r.status === "mailable" ? <Badge variant="success">Can email</Badge>
                          : r.status === "unsubscribed" ? <Badge variant="danger">Unsubscribed</Badge>
                          : <Badge>Waiting for their confirm click</Badge>}
                      </TD>
                      <TD className="text-muted-foreground">{formatInTz(r.consentAt ?? r.createdAt, org.timezone)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : (
      <>
      <Card className="border-amber-500/30 bg-amber-500/5">
        <CardContent className="p-4 text-sm text-muted-foreground">
          <strong className="text-foreground">Who you can email:</strong> fans marked <Badge variant="success">News</Badge> said yes to news and new music. Everyone else only agreed to hear about the release they pre-saved, and droplr sends that email for you. Emailing them about other things breaks anti-spam law (in Australia, the Spam Act).
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Filter</CardTitle>
          <CardDescription>Find fans by email, country, store, news opt-in or unsubscribed.</CardDescription>
        </CardHeader>
        <CardContent>
          <form method="get" className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto_auto] sm:items-center">
            <Input name="q" defaultValue={filter.q} placeholder="Search email" aria-label="Search email" />
            <Select name="country" defaultValue={filter.country ?? ""} aria-label="Country">
              <option value="">All countries</option>
              {summary.countries.map((c) => <option key={c.value} value={c.value}>{countryName(c.value)} ({c.fans})</option>)}
            </Select>
            <Select name="store" defaultValue={filter.listenOn ?? ""} aria-label="Store">
              <option value="">Any store</option>
              {summary.stores.map((s) => <option key={s.value} value={s.value}>{platformMeta(s.value).name} ({s.fans})</option>)}
            </Select>
            <Select name="show" defaultValue={filter.news ? "news" : filter.unsubscribed ? "unsub" : ""} aria-label="Who to show">
              <option value="">Everyone</option>
              <option value="news">News opt-ins only</option>
              <option value="unsub">Unsubscribed ({fmtNum(summary.unsubscribed)})</option>
            </Select>
            <div className="flex gap-2"><SubmitButton variant="secondary">Apply</SubmitButton>{(filter.q || filter.news || filter.unsubscribed || filter.country || filter.listenOn) && <Button asChild variant="ghost"><Link href="/admin/fans">Clear</Link></Button>}</div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-2 md:hidden">
        {rows.map((f) => (
          <Card key={f.email} className="p-3 text-sm">
            <div className="flex items-start justify-between gap-2">
              <span className="min-w-0 break-all font-medium">{f.email}</span>
              {f.unsubscribed ? <Badge variant="secondary">Unsubscribed</Badge> : f.news ? <Badge variant="success">News</Badge> : <span className="shrink-0 text-xs text-muted-foreground">Release only</span>}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {[f.listenOn ? platformMeta(f.listenOn).name : null, f.country ? countryName(f.country) : null, `${f.releases} release${f.releases === 1 ? "" : "s"}`, formatInTz(f.lastSeen, org.timezone, { dateStyle: "medium" })].filter(Boolean).join(" · ")}
            </div>
          </Card>
        ))}
        {!rows.length && <Card className="py-10 text-center text-sm text-muted-foreground">{summary.total ? "No fans match those filters." : "No fans yet. Share a pre-save link and they'll show up here."}</Card>}
      </div>

      <Card className="hidden p-0 md:block">
        <div className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Email</TH><TH>News</TH><TH>Listens on</TH><TH>Country</TH><TH className="text-right">Releases</TH><TH>Last pre-save</TH></TR></THead>
            <TBody>
              {rows.map((f) => (
                <TR key={f.email}>
                  <TD className="font-medium">{f.email}</TD>
                  <TD>{f.unsubscribed ? <Badge variant="secondary">Unsubscribed</Badge> : f.news ? <Badge variant="success">News</Badge> : <span className="text-muted-foreground">Release only</span>}</TD>
                  <TD>{f.listenOn ? platformMeta(f.listenOn).name : <span className="text-muted-foreground">—</span>}</TD>
                  <TD>{f.country ? countryName(f.country) : <span className="text-muted-foreground">—</span>}</TD>
                  <TD className="text-right tabular-nums">{f.releases}</TD>
                  <TD className="whitespace-nowrap text-muted-foreground">{formatInTz(f.lastSeen, org.timezone, { dateStyle: "medium" })}</TD>
                </TR>
              ))}
              {!rows.length && <TR><TD colSpan={6} className="py-10 text-center text-muted-foreground">{summary.total ? "No fans match those filters." : "No fans yet. Share a pre-save link and they'll show up here."}</TD></TR>}
            </TBody>
          </Table>
        </div>
      </Card>
      {(page > 1 || more) && (
        <div className="flex justify-between text-sm">
          {page > 1 ? <Link className="underline" href={qs({ page: String(page - 1) })}>Previous</Link> : <span />}
          {more && <Link className="underline" href={qs({ page: String(page + 1) })}>Next</Link>}
        </div>
      )}
      </>
      )}
    </div>
  );
}
