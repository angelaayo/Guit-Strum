"use client";

import { useState } from "react";
import ModeCard from "./ModeCard";

export interface PlaySetItem {
  href: string;
  label: string;
  blurb: string;
  count: number;
}

export interface PlaySection {
  id: string;
  label: string;
  tagline: string;
  items: PlaySetItem[];
}

export default function PlayModeSelect({
  sections,
}: {
  sections: PlaySection[];
}) {
  // Single-open accordion: the first section starts open, and opening another
  // closes it. Clicking the already-open header keeps it open, so one section
  // is always expanded and the page never collapses to nothing.
  const [openId, setOpenId] = useState(sections[0]?.id ?? "");

  return (
    <div className="flex flex-col gap-4">
      {sections.map((section) => {
        const open = section.id === openId;
        return (
          <section
            key={section.id}
            className="rounded-2xl border overflow-hidden"
            style={{
              borderColor: "var(--color-border)",
              backgroundColor: "var(--color-card-bg)",
            }}
          >
            <button
              type="button"
              onClick={() => setOpenId(section.id)}
              aria-expanded={open}
              className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left cursor-pointer"
            >
              <div className="flex items-baseline gap-3 flex-wrap">
                <h2
                  className="font-source-serif text-2xl font-semibold"
                  style={{ color: "var(--color-string)" }}
                >
                  {section.label}
                </h2>
                <span
                  className="font-inter text-sm"
                  style={{ color: "var(--color-muted)" }}
                >
                  {section.tagline}
                </span>
              </div>
              <span
                aria-hidden
                className="font-inter text-lg transition-transform duration-200"
                style={{
                  color: "var(--color-muted)",
                  transform: open ? "rotate(180deg)" : "rotate(0deg)",
                }}
              >
                ▾
              </span>
            </button>

            {open && (
              <div className="flex flex-wrap gap-5 px-6 pb-6">
                {section.items.map((item) => (
                  <ModeCard key={item.href} {...item} />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
