// Renders WhatsApp-style formatting: *bold*, _italic_, line breaks, links.
import { Fragment } from "react";

export function WaText({ text }: { text: string }) {
  const parts = text.split(/(\*[^*\n]+\*|_[^_\n]+_|https?:\/\/\S+)/g);
  return (
    <span className="whitespace-pre-wrap break-words">
      {parts.map((p, i) => {
        if (/^\*[^*]+\*$/.test(p)) return <strong key={i}>{p.slice(1, -1)}</strong>;
        if (/^_[^_]+_$/.test(p)) return <em key={i}>{p.slice(1, -1)}</em>;
        if (/^https?:\/\//.test(p))
          return (
            <a key={i} href={p} target="_blank" rel="noreferrer" className="text-sky-300 underline">
              {p}
            </a>
          );
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </span>
  );
}
