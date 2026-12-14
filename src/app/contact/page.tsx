import type { Metadata } from "next";
import { Suspense } from "react";
import { MarketingShell } from "@/components/marketing/site-chrome";
import { CONTACT } from "@/lib/legal";
import { pageMeta } from "@/lib/seo";
import ContactFlow from "./ContactFlow";
import "./contact.css";

export const metadata: Metadata = pageMeta({
  title: "Contact droplr.fm",
  description: "Getting started, label plans, account help or billing. A few quick questions and we'll reply within one business day.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <MarketingShell glow={false}>
      <main className="cx">
        <Suspense fallback={<div className="cx-card" aria-busy="true" />}>
          <ContactFlow />
        </Suspense>
        <p className="cx-foot">Prefer email? <a href={`mailto:${CONTACT.hello}`}>{CONTACT.hello}</a></p>
      </main>
    </MarketingShell>
  );
}
