import Link from "next/link";
import { LegalShell, Section } from "@/components/marketing/legal-shell";
import { tocHelper } from "@/components/marketing/legal-toc";
import { CONTACT } from "@/lib/legal";
import { legalMeta } from "@/lib/legal-meta";

export const metadata = legalMeta("visualiser");

const toc = [
  { id: "covers", title: "What this covers" },
  { id: "local", title: "Your music stays on your computer" },
  { id: "receive", title: "What droplr.fm does receive" },
  { id: "rights", title: "Your content and your rights" },
  { id: "plans", title: "Free and paid use" },
  { id: "parts", title: "Presets, fonts and open-source parts" },
  { id: "asis", title: "Availability and liability" },
  { id: "changes", title: "Changes and contact" },
];
const s = tocHelper(toc);

export default function VisualiserTermsPage() {
  return (
    <LegalShell slug="visualiser" toc={toc} contact="privacy">
      <Section {...s("covers")}>
        <p>These terms cover the Revolt Visualiser at <Link href="/visualiser/">droplr.fm/visualiser</Link>, in the Visualiser tab of a droplr.fm account, and in any copy of it we publish, such as the desktop app when it&apos;s released. You can use it without an account. By using it you agree to these terms and to the <Link href="/legal/acceptable-use">Acceptable Use Policy</Link>.</p>
        <p>If you have a droplr.fm account, the <Link href="/legal/terms">Terms of Service</Link> and <Link href="/legal/privacy">Privacy Policy</Link> also apply to you. This page adds what is specific to the visualiser.</p>
      </Section>

      <Section {...s("local")}>
        <p>The visualiser runs entirely in your web browser (or in the desktop app on your computer). <strong>The audio, images, video, logos, lyrics and animation files you load are never uploaded to droplr.fm or anyone else.</strong> We don&apos;t receive them, store them or have any way to see them. Every video you export is made on your own device and saved where you choose.</p>
        <ul>
          <li><strong>Your settings</strong> (looks, templates and the last setup you used) are kept in your browser&apos;s local storage on that device only. They don&apos;t sync between devices, and clearing your browser&apos;s site data deletes them.</li>
          <li><strong>We keep no projects or exports.</strong> Nothing you make is saved on droplr.fm, so we can&apos;t recover a video, a setup or a track for you. Keep your own copies.</li>
          <li><strong>Offline use.</strong> Where your browser allows it, the visualiser&apos;s own program files may be cached on your device so it opens faster. That cache holds the app, not your files.</li>
        </ul>
      </Section>

      <Section {...s("receive")}>
        <p>Loading the visualiser is loading a web page, so our hosting provider (Netlify) handles the usual request details for the page and its files: your IP address, browser type and the files requested. That is the same as any page on droplr.fm, and the <Link href="/legal/privacy">Privacy Policy</Link> explains how that information is handled.</p>
        <ul>
          <li><strong>If you&apos;re signed in</strong>, the visualiser asks droplr.fm which plan your account is on, so it can remove the watermark and size limit. Your browser sends your existing login cookie with that request. The answer is your plan&apos;s name and nothing else. No project data is sent.</li>
          <li><strong>No tracking.</strong> The visualiser sets no cookies of its own, runs no analytics or advertising scripts, and loads its fonts and code from droplr.fm itself. The two lyric tools below are the only times it contacts anyone else, and only when you press their buttons.</li>
          <li><strong>Listen and write</strong> turns the vocal into timed lyrics using a speech model (OpenAI&apos;s Whisper) that runs on your own device. Your track is not uploaded. The first time you use it, your browser downloads the model files (about 80&nbsp;MB, or about 250&nbsp;MB for Best) directly from Hugging Face, which receives the usual request details (such as your IP address) for that download under its own privacy policy. The words it writes can be wrong, so check them before you publish.</li>
          <li><strong>Find online</strong> looks up lyrics on LRCLIB (lrclib.net), a free, open lyrics database run by a third party. Your browser sends it the title, artist and track length you entered, plus the usual request details. It doesn&apos;t send your audio or anything else. Lyrics found there come from LRCLIB&apos;s contributors: make sure you have the right to use them in your video.</li>
          <li><strong>Links you add</strong>, such as a pre-save link printed as a QR code in a video, are drawn into the video on your device. We don&apos;t receive them.</li>
        </ul>
      </Section>

      <Section {...s("rights")}>
        <p>You keep every right you have in the music, artwork and other material you use, and in the videos you make. droplr.fm claims no ownership of them and gets no licence to them, because they never reach us.</p>
        <p>You must own, or have permission to use, everything you load into the visualiser and everything you publish from it: the recording, the composition, artwork, photos, logos, lyrics and footage. Don&apos;t use it to make or share anything that infringes someone else&apos;s rights or breaks the <Link href="/legal/acceptable-use">Acceptable Use Policy</Link>. See <Link href="/legal/copyright">Copyright &amp; Trade Marks</Link> for how to report infringement.</p>
      </Section>

      <Section {...s("plans")}>
        <p>The visualiser is free to use. Without an account, or on the Free plan, exports are limited to 720p and carry a small &quot;Powered by droplr.fm&quot; mark. Please don&apos;t remove, crop out or cover that mark on a free export.</p>
        <p>Any paid droplr.fm plan includes the visualiser without those limits: exports up to 4K with no mark, on every device you&apos;re signed in on. Paid plans are covered by the <Link href="/legal/billing">Billing &amp; Refund Policy</Link>. Videos you exported while on a paid plan stay yours to use after you change or cancel your plan.</p>
      </Section>

      <Section {...s("parts")}>
        <p>The visualiser includes open-source software (Butterchurn, three.js, lottie-web, Mediabunny and a QR code library), community-made MilkDrop presets, and fonts under the SIL Open Font License. Each is used under its own licence, listed under About in the visualiser. Using them to make your videos is fine. Their licences, not these terms, govern any other use of those parts.</p>
      </Section>

      <Section {...s("asis")}>
        <p>The visualiser is new and changes often. Features, presets and limits may change, and some browsers may not support every feature or export. Check each export before you publish it.</p>
        <p>Nothing in these terms limits your rights under the Australian Consumer Law or other laws that can&apos;t be excluded. To the extent the law allows, we provide the free visualiser as it is, and we aren&apos;t liable for indirect or consequential loss from using it, including lost files, since your files and exports are kept only on your own device. The <Link href="/legal/terms">Terms of Service</Link> set out liability for paid accounts.</p>
      </Section>

      <Section {...s("changes")}>
        <p>If we change these terms, we&apos;ll update this page and the date at the top. Questions about the visualiser or your privacy: <a href={`mailto:${CONTACT.privacy}`}>{CONTACT.privacy}</a>. Everything else: <a href={`mailto:${CONTACT.hello}`}>{CONTACT.hello}</a>.</p>
      </Section>
    </LegalShell>
  );
}
