// app/components/ModeCard.tsx
import React from "react";
import Link from "next/link";

const ModeCard = ({
  href,
  label,
  blurb,
  count,
}: {
  href: string;
  label: string;
  blurb: string;
  count: number;
}) => {
  return (
    <Link
      href={href}
      className="group flex flex-col w-64 min-h-44 rounded-2xl border p-5
                 transition-all hover:-translate-y-1 hover:shadow-md"
      style={{ backgroundColor: "#ffffff", borderColor: "var(--color-border)" }}
    >
      <h3
        className="font-source-serif text-xl font-semibold leading-snug"
        style={{ color: "var(--color-string)" }}
      >
        {label}
      </h3>
      <p
        className="font-inter text-sm mt-1.5 leading-relaxed"
        style={{ color: "var(--color-muted)" }}
      >
        {blurb}
      </p>

      <div
        className="mt-auto pt-3 border-t flex items-center justify-between"
        style={{ borderColor: "var(--color-border)" }}
      >
        <span
          className="font-inter text-xs"
          style={{ color: "var(--color-muted)" }}
        >
          {count} {count === 1 ? "chord" : "chords"}
        </span>
        <span
          className="font-inter text-sm font-medium inline-flex items-center gap-1 transition-all group-hover:gap-2"
          style={{ color: "var(--color-primary)" }}
        >
          Practice <span aria-hidden>→</span>
        </span>
      </div>
    </Link>
  );
};

export default ModeCard;
