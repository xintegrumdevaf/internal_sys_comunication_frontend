import type { ReactNode } from "react";

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={i} className="italic text-foreground/90">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded-md bg-muted text-primary font-mono text-[11px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function CopilotMarkdown({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);

  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed text-foreground/95">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1.5" />;

        if (/^---+$/.test(line)) {
          return <hr key={idx} className="border-border/60 my-2" />;
        }
        if (line.startsWith("### ")) {
          return (
            <h4 key={idx} className="text-sm font-bold text-foreground pt-2.5 pb-0.5">
              {renderInline(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith("## ")) {
          return (
            <h3 key={idx} className="text-[15px] font-bold text-foreground pt-3 pb-0.5">
              {renderInline(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith("# ")) {
          return (
            <h2 key={idx} className="text-base font-bold text-foreground pt-3 pb-1">
              {renderInline(line.slice(2))}
            </h2>
          );
        }

        const bulletMatch = rawLine.match(/^(\s*)[*-]\s+(.*)$/);
        if (bulletMatch) {
          const indent = bulletMatch[1]!.length >= 2 ? "pl-6" : "pl-3";
          return (
            <div key={idx} className={`flex items-start gap-2 ${indent}`}>
              <span className="mt-2 size-1.5 rounded-full bg-primary/70 shrink-0" />
              <span className="flex-1">{renderInline(bulletMatch[2]!)}</span>
            </div>
          );
        }

        const numMatch = rawLine.match(/^(\s*)(\d+)\.\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1 pt-0.5">
              <span className="font-mono text-xs font-bold text-primary shrink-0 mt-0.5">
                {numMatch[2]}.
              </span>
              <span className="flex-1">{renderInline(numMatch[3]!)}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInline(line)}</p>;
      })}
    </div>
  );
}
