"use client";
import { X } from "lucide-react";
import { useState } from "react";
import { Card } from "@/components/ui/card";

/**
 * The frame and close button around the dashboard's "due on release plans" list.
 *
 * Hidden on click without waiting for the request: if the write fails the card is back on the next
 * load, and seeing a reminder twice beats missing it. The closed state remembers which `through` it
 * closed, so when newer work arrives on a soft refresh the card shows again.
 */
export function DueWorkCard({ through, children }: { through: string; children: React.ReactNode }) {
  const [closed, setClosed] = useState<string | null>(null);
  if (closed === through) return null;

  function close() {
    setClosed(through);
    void fetch("/api/due-work/close", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ through }),
    }).catch(() => {});
  }

  return (
    <Card className="relative border-violet-500/30 bg-violet-500/[0.06] p-0">
      {children}
      <button
        type="button"
        onClick={close}
        aria-label="Close these reminders"
        title="Close until something new is due"
        className="hit-44 absolute right-2.5 top-3 rounded-md p-1.5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
      >
        <X className="h-4 w-4" />
      </button>
    </Card>
  );
}
