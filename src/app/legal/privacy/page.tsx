import Link from "next/link";
import { LegalShell, Section } from "@/components/marketing/legal-shell";
import { tocHelper } from "@/components/marketing/legal-toc";
import { CONTACT, LEGAL, operatorLine } from "@/lib/legal";
import { legalMeta } from "@/lib/legal-meta";

export const metadata = legalMeta("privacy");

const toc = [
  { id: "who", title: "Who we are and who this covers" },
  { id: "roles", title: "Labels, fans and who's responsible" },
  { id: "collect", title: "What we collect" },
  { id: "how", title: "How we collect it" },
  { id: "imported", title: "Lists a label brings with them" },
  { id: "use", title: "How we use it" },
  { id: "bases", title: "Legal bases (EU and UK)" },
  { id: "embeds", title: "Videos embedded from YouTube" },
  { id: "visualiser", title: "The visualiser" },
  { id: "share", title: "Who we share it with" },
  { id: "overseas", title: "Where it's stored and overseas disclosure" },
  { id: "security", title: "Security and data breaches" },
  { id: "retention", title: "How long we keep it" },
  { id: "rights", title: "Your choices and rights" },
  { id: "marketing", title: "Emails from us" },
  { id: "children", title: "Children" },
  { id: "automated", title: "Automated decisions" },
  { id: "changes", title: "Changes to this policy" },
  { id: "contact", title: "Contact and complaints" },
];
const s = tocHelper(toc);

export default function PrivacyPage() {
  return (
    <LegalShell slug="privacy" toc={toc} contact="privacy">
      <p>droplr.fm is a service provided by {operatorLine}. This policy explains how we handle personal information. We follow the Australian Privacy Principles in the <em>Privacy Act 1988</em> (Cth). Where the EU or UK General Data Protection Regulation (GDPR) applies to you, this policy also explains your rights under it.</p>

      <Section {...s("who")}>
        <p>This policy covers:</p>
        <ul>
          <li><strong>Customers</strong>: label owners, admins and artists with a droplr.fm login;</li>
          <li><strong>Fans</strong>: people who visit a smart link, pre-save page or bio page hosted on droplr.fm or on a label&apos;s custom domain;</li>
          <li><strong>Visitors</strong> to the droplr.fm website, and anyone who contacts us.</li>
        </ul>
      </Section>

      <Section {...s("roles")}>
        <p>For <strong>customer accounts and billing</strong>, we decide how the information is used and we&apos;re responsible for it.</p>
        <p>For <strong>fan data</strong>, we act for the label whose page you visited. That label decides why your information is collected (for example, to email you on release day), and it&apos;s responsible for how it uses the information. We process it on the label&apos;s behalf under our <Link href="/legal/data-processing">Data Processing Terms</Link>. In GDPR terms, the label is the controller and we&apos;re its processor. The label&apos;s name is shown on the page and in any email you receive. If you have a question about a specific label&apos;s use of your data, contact the label, or contact us and we&apos;ll pass it on and help.</p>
      </Section>

      <Section {...s("collect")}>
        <h3>From customers</h3>
        <ul>
          <li><strong>Account details</strong>: email address, label name, artist name, role, and your password, which we store only as a one-way bcrypt hash.</li>
          <li><strong>Label settings</strong>: logo, timezone and location, theme, custom domain, reply-to address, and the IDs of any Meta, TikTok or Google Analytics pixels you add.</li>
          <li><strong>Content</strong>: release titles, artwork, UPC/ISRC codes, store links, the lyric line you type for a share graphic, the lyrics you paste for clips with the time each line starts and the length of the track you timed them to (never the track itself), bio pages and invites you send, including the invitee&apos;s email address. Bio pages include the pictures you upload for the page background and for individual buttons, and <strong>any contact address you put on an email button</strong> &mdash; that address is published on a public page, so if it belongs to your manager, booker or anyone other than you, make sure they are happy for it to be there. The pictures you upload for merch items on a bio page are stored the same way. Tasks you add to a release plan (a name, an optional note and a date), who each step or task is assigned to, and who ticked it off and when are stored with the release. On the day an assigned step or task is due we email the person it&apos;s assigned to, unless they&apos;ve switched those emails off on their account page. Agreements you record (the name, kind, dates, the other party&apos;s name, a one-line note on terms, your notes, the releases it covers and a link to the signed document) are stored for your team&apos;s owners and admins only. Artist logins never see them. We store the link and never the document, and we never open it. For royalties: split sheets (each collaborator&apos;s name, email address, role and share, and when they confirmed or disputed it), and for each distributor statement you import, its name, period, currency, a total per release and the identifiers that matched nothing. The statement file itself is read in your browser and never sent to us, so we hold no line-by-line sales, store or country data from it. We never hold, move or pay money. If you tick &ldquo;Show it in the gallery&rdquo;, the page&apos;s picture, name, bio line and address are also listed at <code>droplr.fm/b</code> until you untick it or make the page private; its view and tap counts never are.</li>
          <li><strong>Spotify developer credentials</strong>, if you connect your own Spotify app. These are encrypted with AES-256-GCM before storage.</li>
          <li><strong>SoundCloud developer credentials</strong>, if you connect your own SoundCloud app for download gates, encrypted the same way, along with the SoundCloud profile your gates point at.</li>
          <li><strong>The subscribe box on a bio page</strong>: if an artist or label switches it on, their page shows a box where you can give your email address. We send one email asking you to confirm, and the artist or label can only email you once you press its button. We keep the address, that you ticked the consent box, when you did it, when you confirmed, and which version of the wording you saw &mdash; recorded separately from a pre-save and from a download gate, because all three ask for different things. The wording names the artist or label, not droplr.fm: they are the ones who will email you, and you can unsubscribe from any email they send. Giving your address here is not a pre-save and does not put you on a release-day email for any particular release.</li>
          <li><strong>Download gates</strong>: the link to wherever your files are kept, and the steps you ask fans to take. We store the link; the files stay with whoever hosts them, which is not us.</li>
          <li><strong>Remix contests</strong>: the brief, prize, rules link and dates you set, and the notes you write against an entry while judging. Your notes are never shown to the entrant or to anyone else.</li>
          <li><strong>Release clips</strong>: nothing from the audio. The clip is made in your browser from a track you pick on your own computer, and neither the audio nor the finished video is ever sent to us. If you time lyrics to the track, the lyrics and the track&apos;s length are stored as Content, above. We count that a clip was finished, and which style it used, so droplr can say how many are made; that count records nothing about who made it, how long it was or what was in it.</li>
          <li><strong>Billing</strong>: your plan and the customer and subscription IDs Stripe gives us. Your card and billing details go directly to Stripe and Link; we never see or store your full card number.</li>
          <li><strong>Security records</strong>: when you agreed to the Terms, password reset requests (we store only a hash of the reset link, which expires after 60 minutes), and a record of failed logins and reset requests used for rate limiting. Those rate-limit records contain a hash of the email or IP address, not the address itself, and are deleted after a day.</li>
          <li><strong>Support and feedback</strong>: what you tell us when you email us, and the messages in any feedback conversation you start in the dashboard, with your account and login attached.</li>
          <li><strong>Notifications</strong>: if you turn them on, the push subscription your browser creates for that device (an address at your device&apos;s push service, plus the keys needed to encrypt a message to it), which notification types you want, and when the device was added. We don&apos;t receive your phone number or device ID.</li>
          <li><strong>Invitations and referrals</strong>: invite links we or a label create, the email address they were sent to, when they were used, and which account signed up through a referral link.</li>
          <li><strong>How you found droplr.fm</strong>: if a tagged link (one with <code>utm_source</code> and similar in the address) or another website brought you to droplr.fm&apos;s own pages in the 30 days before you signed up, we record that with your account: the tags, the other site&apos;s name (such as reddit.com, never the full address you came from), the droplr.fm page you first landed on, and when. It tells us which of our posts, emails and ads reach people. It&apos;s held in a cookie until you sign up (see the <Link href="/legal/cookies">Cookie Policy</Link>), it&apos;s never recorded on an artist&apos;s or label&apos;s page, and if nothing like that brought you, nothing is recorded.</li>
          <li><strong>Visits to droplr.fm&apos;s own pages</strong>: Veska Analytics, our cookieless visit counter, records the page, the other site that linked you here (its name only), any <code>utm_</code> tags and your screen width. It sets no cookie, stores no IP address and can&apos;t follow you across sites or days. It never runs on labels&apos; pages or in the dashboard.</li>
          <li><strong>Product state</strong>: small settings such as whether you&apos;ve finished the walkthrough, and which dashboard notices, reminders and help cards you&apos;ve closed, so we don&apos;t show them again.</li>
        </ul>

        <h3>From fans (on behalf of labels)</h3>
        <ul>
          <li><strong>Email pre-saves</strong>: your email address, that you ticked the consent box, when you did it, and which version of the consent wording you saw. If you also tick the optional box for news and new music, we record that separately with its own time, and send you one email asking you to confirm; nothing else is sent for news until you press its button, and we record when you did. Without that box ticked, the artist or label may only email you about that release. We keep a note of each confirmation request with your address (from this box or a bio page&apos;s subscribe box): while the email is waiting to be sent, for up to 7 days after your latest request (an artist or label has a daily limit), and for 30 days after it is sent, which is how long its button works. Your chosen store and timezone, if given, are kept to send the release-day email at the right time and to the right place. We also record whether the release-day email was sent, whether you clicked it, and whether you unsubscribed.</li>
          <li><strong>Fan emails from an artist or label</strong>: if you ticked the optional news box, that artist or label can send you occasional emails through droplr.fm. For each one we keep your address, which send it belonged to, when it went out, and any delivery failure the email provider reported, so the sender can see what happened and so nobody is emailed twice. Your consent is re-checked immediately before each batch: if you unsubscribe in the meantime, you are dropped from the send.</li>
          <li><strong>Spotify or Deezer pre-saves</strong>, if you choose them: your account ID on that platform and an encrypted refresh token that lets us save the release to your library and follow the artist on release day. We delete that token as soon as the save has been made, or once it can&apos;t be. The platform&apos;s permission screen may also mention your email address; we don&apos;t store it from there. You can revoke access at any time in your Spotify or Deezer account settings.</li>
          <li><strong>Download gates</strong>: if a gate asks for your email address, we keep the address, that you ticked the consent box, when, and which wording you saw — recorded separately from a pre-save, because the two ask for different things. We also keep an anonymous record of which steps you finished, so you don&apos;t have to do them twice and so the artist can see which step people stop at. That record uses the random visitor ID from your browser, not your name.</li>
          <li><strong>Remix contest entries</strong>: if you enter a remix contest, we keep the link you paste, the artist name you give, your email address, any note you add, the country and device information described below, a one-way hash of your network address, and <strong>a dated copy of the exact wording you ticked</strong>. We never receive your audio — the track stays wherever you uploaded it. We check once, and again when entries close, whether the link still opens, and record only whether it did. Your email is used to send your confirmation and to contact you about that contest; entering is not a subscription, and you are not added to the label&apos;s fan list. Every confirmation carries a link that withdraws your entry.</li>
          <li><strong>What is shown publicly, and when</strong>: nothing about an entry appears while entries are open. Once they close, the artist name you gave, your note and a player or link to your track are listed on that release&apos;s page, and people can vote for it. <strong>Your email address is never shown</strong>, and neither is anything the label writes about your entry. The wording you tick before entering says this; if you entered under an earlier version that didn&apos;t, your entry is left out of that list.</li>
          <li><strong>Contest votes</strong>: if you vote, we record which entry, the random visitor ID from your browser, a one-way hash of your network address and your country. No account and no email. One vote per contest, which you can move to another entry; the hash is kept so a label can see how many separate networks a vote count came from before treating it as meaningful.</li>
          <li><strong>SoundCloud gate steps</strong>: if you choose to connect SoundCloud, you are sent to SoundCloud to approve it. We then carry out the exact action the page described — a follow, like, repost or comment — using the permission you just gave, and we <strong>immediately discard the access token</strong>. We do not store it, we do not keep your SoundCloud username or account ID, and we cannot do anything else with your account. All we record is that the step was completed. You can undo the follow, like, repost or comment in SoundCloud at any time.</li>
          <li><strong>SoundCloud comments</strong>: if a gate asks for a comment, you type it yourself, on droplr.fm; the artist can&apos;t write or change it. Between you pressing Connect and coming back from SoundCloud (15 minutes at most), your words are held in an encrypted cookie in your own browser, and nowhere else. We post them to SoundCloud as you typed them (on one line, with control characters removed), clear the cookie, and don&apos;t keep a copy. Once posted, the comment is public on SoundCloud under your name, and you can delete it there.</li>
          <li><strong>Steps that open another website</strong> — Instagram, TikTok, YouTube, Spotify, Facebook or any link an artist adds — simply send you there. We record that you clicked; we cannot see what you do once you arrive, and no follow on those platforms can be checked by us or by anyone else. What happens on those sites is covered by their own privacy policies, not this one.</li>
          <li><strong>Page and click analytics</strong>: which page and button you used, the time, your country and timezone (worked out by our hosting provider from your IP address, or, if you connect Spotify, the country on your Spotify account when that&apos;s all we have), device type (mobile, tablet or desktop, from your browser&apos;s user agent), the referring website, campaign tags in the link, and a random visitor ID stored in a cookie.</li>
          <li><strong>IP addresses</strong>: we don&apos;t store your raw IP address in our database. We store a one-way hash of it, mixed with a secret and the date so it changes every day, to help detect abuse and bot traffic. Our hosting provider may keep IP addresses in short-term server and security logs.</li>
        </ul>

        <h3>From visitors</h3>
        <p>Pages you visit on droplr.fm and the same kind of technical information as above. If you join the waitlist, your email address and when you joined; we use it only to tell you when droplr.fm opens and delete it on request. If you use the contact form at droplr.fm/contact, we keep what you choose to tell us: what you need help with, your answers, your name and email address, and the page you came from. Each answer is saved as you give it, so if you leave before sending and you&apos;ve already given your email address, we may still read what you wrote and reply. We use it only to answer you. We don&apos;t run advertising pixels on the droplr.fm marketing site.</p>
      </Section>

      <Section {...s("how")}>
        <ul>
          <li>Directly from you, when you sign up, fill in a form or email us.</li>
          <li>Automatically, through cookies and server requests when you use the service. See the <Link href="/legal/cookies">Cookie Policy</Link>.</li>
          <li>From third parties: Stripe (payment status), Spotify or Deezer (when a fan connects an account), and a label that invites you to its team.</li>
          <li>From a label directly, if it uploads a list of fan email addresses it collected before it used droplr.fm. See <Link href="#imported">Lists a label brings with them</Link>.</li>
          <li>Release details such as titles, artwork and store links come from public catalogues (Spotify, Apple&apos;s iTunes Search API and Deezer&apos;s public API). Those lookups use release codes, not personal information.</li>
        </ul>
        <p>You can browse the droplr.fm website without giving us your name. You can&apos;t use an account or pre-save by email anonymously, because we need an email address to do it.</p>
      </Section>

      <Section {...s("imported")}>
        <p>A label can upload a list of fan email addresses it already had — collected on its own site, or through a download gate or mailing list service it used before droplr.fm. If you&apos;re a fan, you may be on such a list.</p>
        <p><strong>The label is responsible for having your consent</strong>, not us. Consent you gave was given to that label, and moving the record between tools doesn&apos;t change what you agreed to. When a label imports a list it must tell us where the addresses came from, roughly when, and what people agreed to, and it must confirm it collected them directly and did not buy, scrape or swap them. We keep that statement on record.</p>
        <p>What we store for an imported contact is the email address, and a name, country or timezone only if the label&apos;s file included them. We don&apos;t buy, sell, rent or enrich contact data, and we never import a list on a label&apos;s behalf from another service.</p>
        <p>An imported address is <strong>never</strong> added to a release-day email. It can only receive a news email the label writes and sends. If the label told us the addresses were only ever given in exchange for a download — rather than to receive news — we mark them as unconfirmed and they can&apos;t be emailed at all until the person signs up themselves on one of that label&apos;s droplr.fm pages (a bio page&apos;s subscribe box, or the news box on a pre-save, each confirmed by email). We don&apos;t email unconfirmed addresses to ask.</p>
        <p>If you had already unsubscribed from that label through droplr.fm, an import can&apos;t put you back: we check every uploaded address against our unsubscribe records and skip anyone who has opted out. Every news email carries a one-click unsubscribe, and using it stops all email that label sends through droplr.fm, including release-day emails. We record when you unsubscribed. If the label had already copied your address to its own email service, that copy is the label&apos;s; use the unsubscribe link in that service&apos;s emails too.</p>
        <p>To be removed from an imported list, use the unsubscribe link in any email from that label, contact the label directly, or email us at <a href={`mailto:${CONTACT.privacy}`}>{CONTACT.privacy}</a> and we&apos;ll pass it on and help.</p>
      </Section>

      <Section {...s("use")}>
        <ul>
          <li>To run the service: logins, dashboards, public pages, link redirects and pre-saves.</li>
          <li>To send release-day emails and perform Spotify or Deezer saves on labels&apos; behalf.</li>
          <li>To show labels analytics about their pages (views, clicks, sources, countries and pre-saves).</li>
          <li>To bill paid plans and keep financial records.</li>
          <li>To send service emails, such as password resets, security notices, receipts and changes to these policies.</li>
          <li>To keep droplr.fm secure: preventing fraud, spam, bots and abuse.</li>
          <li>To fix problems and improve the service, using aggregated or de-identified data where we can.</li>
          <li>To comply with the law and enforce our <Link href="/legal/terms">Terms</Link>.</li>
        </ul>
        <p>We <strong>don&apos;t sell</strong> personal information, and we don&apos;t use one label&apos;s fan data for another label or for our own marketing.</p>
      </Section>

      <Section {...s("bases")}>
        <p>If the GDPR or UK GDPR applies, we rely on:</p>
        <ul>
          <li><strong>Contract</strong>: to provide your account and paid plan;</li>
          <li><strong>Consent</strong>: for release-day emails and connected Spotify/Deezer saves (withdraw it any time by unsubscribing or revoking access);</li>
          <li><strong>Legitimate interests</strong>: for security, basic analytics for labels, and improving the service, balanced against your rights;</li>
          <li><strong>Legal obligation</strong>: for tax records and responding to lawful requests.</li>
        </ul>
      </Section>

      <Section {...s("embeds")}>
        <p>Four places on droplr.fm show a video that lives on YouTube rather than on our servers, and in all of them YouTube receives information directly from your browser — your IP address, your browser and device details, and the address of the page you were on — because the player is loaded from Google, not from us. We never send YouTube your name, your email address or anything else from your account.</p>
        <ul>
          <li><strong>&quot;Watch the guide&quot; cards in your dashboard.</strong> These show a still picture and a play button, and <strong>nothing is loaded from the player until you press play</strong>. The still picture itself comes from YouTube&apos;s image servers, which is a request for a picture and sets no cookies. Press play and the player loads from <code>youtube-nocookie.com</code>, Google&apos;s reduced-tracking address, which doesn&apos;t set its usual advertising cookies for a video you only watch — but it is still a connection to Google, and it still happens under your account&apos;s session in your browser. You can close any of these cards for good, and you can watch the same video on YouTube instead if you&apos;d rather keep it away from this tab.</li>
          <li><strong>News posts on the public site.</strong> Each post at <code>/blog</code> is a written article with the video of it above, and the player behaves exactly like a guide card: a still picture from YouTube&apos;s image servers, and <strong>nothing from the player until you press play</strong>. The difference worth stating is that you do not need an account to be on that page, so this is the second place a visitor rather than an account holder meets a YouTube request on droplr.fm. The article is the whole post in writing, so it reads the same if you never press play or if a content blocker stops the embed entirely.</li>
          <li><strong>Videos on a bio page.</strong> An artist or label can add YouTube videos to their bio page. Before you press play, <strong>your browser makes no request to Google at all</strong>: the still picture is a copy we made and store ourselves when the video was added, and the title was looked up at the same time. Press play and the player loads from <code>youtube-nocookie.com</code>, and from then on YouTube receives what is described above. A &ldquo;Watch on YouTube&rdquo; link under each video goes through our own link, which counts the tap for the page&apos;s owner the same way as any other button on it.</li>
          <li><strong>Remix contest entries on a public release page.</strong> Where an entrant&apos;s track is hosted somewhere that allows a player, we embed it so people can listen without leaving the page. <strong>This one loads as you scroll to it rather than waiting for a click</strong>, so for a YouTube-hosted entry your browser contacts Google, and for a SoundCloud-hosted one SoundCloud, as soon as that part of the page is reached. We are telling you this plainly because it is the one place a <em>fan</em> — not an account holder — meets a third-party player on droplr.fm without pressing anything first. We use the same <code>youtube-nocookie.com</code> address there.</li>
        </ul>
        <p>What Google does with what it receives is governed by its own privacy policy, not ours, and we have no access to it. If you would rather no YouTube request happened at all, a content blocker or your browser&apos;s third-party content settings will stop the embed loading, and the rest of the page works without it.</p>
      </Section>

      <Section {...s("visualiser")}>
        <p>The Revolt Visualiser at droplr.fm/visualiser runs in your browser. The audio, images, video and lyrics you load into it are never uploaded to us, and we keep no projects or exports. If you&apos;re signed in, it reads your plan&apos;s name, to remove the watermark on paid plans, and saves the names of any MilkDrop presets you mark as favourites to your account so they follow you to other browsers. They&apos;re deleted with your account. Its lyric tool runs a speech model on your device, downloaded from droplr.fm; your track still isn&apos;t uploaded. The <Link href="/legal/visualiser">Visualiser Terms &amp; Privacy</Link> page has the detail.</p>
      </Section>

      <Section {...s("share")}>
        <p>We share personal information only as needed to run droplr.fm:</p>
        <div className="overflow-x-auto">
          <table>
            <thead><tr><th>Who</th><th>Why</th><th>Location</th></tr></thead>
            <tbody>
              <tr><td>The label whose page you used</td><td>Fan emails, pre-saves and analytics belong to that label&apos;s dashboard and CSV export</td><td>Wherever the label is</td></tr>
              <tr><td>Netlify</td><td>Website hosting, server functions, file storage for artwork</td><td>United States, with a global content delivery network</td></tr>
              <tr><td>Neon (through Netlify DB)</td><td>Database</td><td>Sydney, Australia</td></tr>
              <tr><td>Stripe, including Link</td><td>Subscription checkout, payments, tax and invoices. Link is the merchant of record for paid plans and handles the details you give it at checkout under its own privacy policy.</td><td>United States and other countries</td></tr>
              <tr><td>Supabase (Veska Labs)</td><td>Veska Analytics visit counts for droplr.fm&apos;s own pages (no IP address or cookie)</td><td>Sydney, Australia</td></tr>
              <tr><td>Resend</td><td>Sending release-day emails and account emails such as password resets</td><td>United States</td></tr>
              <tr><td>Your email service (e.g. Mailchimp), if you connect one</td><td>The fan email addresses you&apos;ve collected, sent to your own account at your instruction so you can email them from your usual tool</td><td>Varies by provider</td></tr>
              <tr><td>Spotify, Deezer</td><td>Only when a fan chooses to connect their account</td><td>Per those providers</td></tr>
              <tr><td>SoundCloud</td><td>When a fan connects SoundCloud for a download-gate step, and the player on a SoundCloud-hosted remix contest entry</td><td>Per SoundCloud</td></tr>
              <tr><td>Apple, Google, Microsoft, Mozilla (push services)</td><td>Only if you turn on notifications: we hand the encrypted notification to the push service your device uses so it can deliver it</td><td>Per those providers</td></tr>
              <tr><td>Meta, TikTok, Google</td><td>Only on label pages where the label has added its own pixel</td><td>Per those providers</td></tr>
              <tr><td>YouTube (Google)</td><td>Video players embedded in the dashboard, on a news post on this site, and on a release page that is running a remix contest — see <Link href="#embeds">Videos embedded from YouTube</Link></td><td>Per Google</td></tr>
            </tbody>
          </table>
        </div>
        <p>We may also disclose information to professional advisers, to law enforcement or regulators when the law requires it, to protect people&apos;s safety or our legal rights, or to a buyer if the droplr.fm business is sold, under the same protections as this policy.</p>
      </Section>

      <Section {...s("overseas")}>
        <p>Our main database is in Sydney, Australia. Our hosting, email and payment providers process information in the United States and may use other countries. We choose providers with strong security practices and contractual privacy commitments. Where the GDPR applies, transfers rely on adequacy decisions or the European Commission&apos;s Standard Contractual Clauses.</p>
      </Section>

      <Section {...s("security")}>
        <ul>
          <li>All traffic is encrypted with HTTPS.</li>
          <li>Passwords are hashed. Spotify credentials and platform tokens are encrypted at rest.</li>
          <li>Login sessions use secure, HTTP-only cookies. Each label&apos;s data is separated by account, and artists only see their own releases.</li>
          <li>Access to production systems is limited to people who need it.</li>
        </ul>
        <p>No system is perfectly secure. If a data breach is likely to cause serious harm, we&apos;ll notify affected people and the Office of the Australian Information Commissioner under the Notifiable Data Breaches scheme, and notify affected labels without undue delay.</p>
      </Section>

      <Section {...s("retention")}>
        <ul>
          <li><strong>Customer accounts</strong>: kept while the account is open. If the owner closes the account themselves in Settings, it and its data are <strong>deleted immediately</strong> — the page offers the fan list as a download first — and copies in backups are overwritten in the normal cycle. Where we closed the account, or closed it at your request, we delete or de-identify account data within 90 days and you can ask for an export during the first 30.</li>
          <li><strong>Fan data</strong>: kept until the label deletes the release (which deletes its pre-saves and analytics), closes its account (deleted within 90 days of closure), or asks us to delete it. If you unsubscribe, we keep your email address marked as unsubscribed so that label can&apos;t email you through droplr.fm again.</li>
          <li><strong>Interest in features we haven&apos;t built</strong>: some parts of droplr.fm have a tick box for something that doesn&apos;t exist yet, such as letting labels hear an unreleased track or taking booking enquiries. We record whether you ticked it and when. Ticking it shares nothing with anyone and shows nothing publicly — it tells us you want the feature. If we build it, we&apos;ll tell you before anything you&apos;ve ticked is used.</li>
          <li><strong>Shared release reports</strong>: if an artist or label turns one on, the page shows totals for that release only — counts of pre-saves, clicks and views, and which stores and countries they came from. It never shows an email address or anything else that identifies a fan. The sharing address is kept until they turn sharing off or reissue it, and either of those makes the old address stop working immediately.</li>
          <li><strong>Notification subscriptions</strong>: kept until you turn notifications off, remove that device, uninstall the app, or the push service tells us the subscription is dead, when we delete it. All of them are deleted when the account closes.</li>
          <li><strong>Feedback conversations</strong>: kept while your account is open so we have the history of what you asked, and deleted with the account within 90 days of closure.</li>
          <li><strong>Invites and referral records</strong>: kept while they can still be used and for our records of how an account was created; deleted with the account.</li>
          <li><strong>How you found droplr.fm</strong>: kept with the account and deleted with it.</li>
          <li><strong>Contact form enquiries</strong>: kept for 12 months from when you start the enquiry, then deleted automatically, whether or not you sent it. Ask us and we&apos;ll delete yours sooner.</li>
          <li><strong>Imported fan contacts</strong>: kept until the label deletes them, closes its account (deleted within 90 days of closure), or you ask to be removed. If you unsubscribe we keep your address marked as unsubscribed so that label can&apos;t email you through droplr.fm again.</li>
          <li><strong>Contest entries and votes</strong>: kept while the contest exists, because an entry is also the record of what its entrant declared. Deleted when the label deletes the release or the contest, when it closes its account (within 90 days of closure), or when you ask us to remove your entry. Withdrawing an entry keeps the row but takes it out of the contest and off the public page; ask us if you want it deleted outright. A contest that has entries can&apos;t be deleted by the label by accident.</li>
          <li><strong>Billing records</strong>: kept for as long as tax law requires, generally five years in Australia.</li>
          <li><strong>Backups and logs</strong>: overwritten on our providers&apos; normal cycles.</li>
        </ul>
      </Section>

      <Section {...s("rights")}>
        <ul>
          <li><strong>Access and correction.</strong> Customers can see and edit most of their information in the dashboard. Anyone can ask us for a copy of the personal information we hold about them, or to correct it. We don&apos;t charge for requests.</li>
          <li><strong>Deletion.</strong> Ask us to delete your information. We may need to keep some records for legal reasons, and we&apos;ll tell you if so.</li>
          <li><strong>Unsubscribe.</strong> Every release-day email has an unsubscribe link. It opens a page with a single Unsubscribe button, so an email security scanner that opens links can&apos;t unsubscribe you by accident; email apps with a built-in unsubscribe button do it in one step. It stops all droplr.fm emails from that label. If you didn&apos;t mean to, the confirmation page has a link that turns release emails back on for 30 days. Only you can use it: a label can never re-subscribe you.</li>
          <li><strong>Revoke platform access</strong> in your Spotify or Deezer account settings under connected apps.</li>
          <li><strong>Notifications.</strong> Turn them off for a login or a single device in Account, or in your device&apos;s notification settings. Turning them off deletes that device&apos;s subscription.</li>
          <li><strong>EU and UK residents</strong> also have the right to data portability, to restrict or object to processing, and to complain to their local data protection authority.</li>
          <li><strong>US state privacy laws.</strong> Where they apply, you can request access or deletion in the same way. We don&apos;t sell or share personal information for cross-context behavioural advertising; label pixels are controlled by the label.</li>
        </ul>
        <p>Email <a href={`mailto:${CONTACT.privacy}`}>{CONTACT.privacy}</a> with the subject &quot;Privacy request&quot;. We&apos;ll confirm who you are and reply within 30 days. For fan data, we&apos;ll work with the relevant label.</p>
      </Section>

      <Section {...s("marketing")}>
        <p>We send customers service emails you can&apos;t opt out of while you have an account, such as security alerts and billing receipts. If we send product news, it will have an unsubscribe link, and you can opt out at any time. We never send marketing to fans.</p>
      </Section>

      <Section {...s("children")}>
        <p>droplr.fm accounts are for people 18 and over. Fan pages aren&apos;t directed at children, and people under 16 shouldn&apos;t sign up for release-day emails without a parent or guardian&apos;s permission. If you believe a child has given us personal information, contact us and we&apos;ll delete it.</p>
      </Section>

      <Section {...s("automated")}>
        <p>droplr.fm doesn&apos;t use computer programs to make decisions that significantly affect people&apos;s rights or interests. Automated processing is limited to things like counting clicks, filtering bots and scheduling release-day emails. If that changes, we&apos;ll update this policy to describe the kinds of personal information involved.</p>
      </Section>

      <Section {...s("changes")}>
        <p>We&apos;ll update this policy when our practices or the law change. The date at the top shows the latest version. For material changes we&apos;ll notify customers by email or in the dashboard before they take effect.</p>
      </Section>

      <Section {...s("contact")}>
        <p>Privacy questions and requests: <a href={`mailto:${CONTACT.privacy}`}>{CONTACT.privacy}</a>, or write to {LEGAL.owner}, {LEGAL.operator}, {LEGAL.address}.</p>
        <p>If you&apos;re not happy with our response, you can complain to the Office of the Australian Information Commissioner (OAIC) at <a href="https://www.oaic.gov.au" rel="noreferrer">oaic.gov.au</a> or on 1300 363 992. If you&apos;re in the EU or UK, you can contact your local data protection authority.</p>
      </Section>
    </LegalShell>
  );
}
