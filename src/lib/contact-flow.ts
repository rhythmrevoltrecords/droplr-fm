/*
 * The contact page's questions: one at a time, starting with what the person needs. Each answer is
 * saved as it's given (src/app/api/contact), so a half-finished enquiry still reaches us.
 * Safe to import in client components.
 */

export type Need = "start" | "label" | "account" | "billing" | "fan" | "partner" | "other";

export const NEEDS: { id: Need; label: string; hint: string }[] = [
  { id: "start", label: "Getting started with droplr", hint: "Pre-saves, smart links, download gates" },
  { id: "label", label: "Label plans or Enterprise", hint: "Rosters, big catalogues, custom domains" },
  { id: "account", label: "Help with my account", hint: "Logging in, pages, links, integrations" },
  { id: "billing", label: "Billing", hint: "Plans, invoices, charges, refunds" },
  { id: "fan", label: "I'm a fan and something didn't work", hint: "A pre-save, download or link" },
  { id: "partner", label: "Press or partnerships", hint: "" },
  { id: "other", label: "Something else", hint: "" },
];

export type Question =
  | { key: string; kind: "choice"; ask: string; options: string[] }
  | { key: string; kind: "text" | "email" | "tel" | "long"; ask: string; placeholder?: string; optional?: boolean; hint?: string; autoComplete?: string };

export function questionsFor(need: Need): Question[] {
  const contact: Question[] = [
    { key: "name", kind: "text", ask: "What's your name?", placeholder: "Your name or artist name", autoComplete: "name" },
    { key: "email", kind: "email", ask: "What's the best email to reply to?", placeholder: "you@email.com", autoComplete: "email" },
  ];
  switch (need) {
    case "start":
      return [
        { key: "who", kind: "choice", ask: "Who are you releasing for?", options: ["Myself, as an artist", "A label", "Artists I manage", "Something else"] },
        { key: "goal", kind: "choice", ask: "What do you want droplr for first?", options: ["Pre-saves for a release", "A smart link or bio page", "A download gate", "Growing my mailing list", "Not sure yet"] },
        ...contact,
        { key: "message", kind: "long", ask: "Anything else we should know?", placeholder: "Your next release date, the link to your music…", optional: true },
      ];
    case "label":
      return [
        { key: "label", kind: "text", ask: "What's the label called?", placeholder: "Label name", autoComplete: "organization" },
        { key: "size", kind: "choice", ask: "How many artists are on the roster?", options: ["1 to 5", "6 to 20", "21 to 50", "More than 50"] },
        { key: "releases", kind: "choice", ask: "How many releases a year?", options: ["Under 12", "12 to 50", "More than 50"] },
        ...contact,
        { key: "message", kind: "long", ask: "What would you like to know?", placeholder: "Custom domains, the roster, what you use now…", optional: true },
      ];
    case "account":
      return [
        { key: "topic", kind: "choice", ask: "What's it about?", options: ["Logging in", "A release or pre-save", "A smart link or bio page", "A download gate", "Connecting Spotify or my email list", "Something else"] },
        ...contact,
        { key: "message", kind: "long", ask: "What's happening?", placeholder: "What you did, what you expected, and what happened. A link to the page helps." },
      ];
    case "billing":
      return [
        { key: "topic", kind: "choice", ask: "What's it about?", options: ["Changing plan", "An invoice", "A charge I don't recognise", "A refund", "Something else"] },
        ...contact,
        { key: "message", kind: "long", ask: "Tell us more", placeholder: "The account email and the date of the charge help." },
      ];
    case "fan":
      return [
        { key: "link", kind: "text", ask: "Which page was it?", placeholder: "The droplr link, or the artist and release", hint: "The artist runs their page. We can help when the page itself is broken." },
        { key: "topic", kind: "choice", ask: "What happened?", options: ["My pre-save didn't work", "The download didn't arrive", "A link went to the wrong place", "I want to stop emails", "Something else"] },
        ...contact,
        { key: "message", kind: "long", ask: "Tell us what happened", optional: true },
      ];
    case "partner":
      return [
        { key: "company", kind: "text", ask: "Who are you with?", placeholder: "Company or publication", autoComplete: "organization" },
        ...contact,
        { key: "message", kind: "long", ask: "What did you have in mind?" },
      ];
    default:
      return [...contact, { key: "message", kind: "long", ask: "How can we help?" }];
  }
}

export const needLabel = (need: string) => NEEDS.find((n) => n.id === need)?.label ?? need;
