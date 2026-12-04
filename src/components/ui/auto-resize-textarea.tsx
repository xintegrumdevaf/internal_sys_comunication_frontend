import * as React from "react";
import { cn } from "@/lib/utils";

export type AutoResizeTextareaProps = React.ComponentProps<"textarea"> & {
  minRows?: number;
};

/**
 * Textarea que ajusta automáticamente su altura al contenido completo
 * (sin scroll interno) al montarse, editarse o redimensionar el contenedor.
 */
export const AutoResizeTextarea = React.forwardRef<HTMLTextAreaElement, AutoResizeTextareaProps>(
  ({ className, value, minRows = 2, ...props }, ref) => {
    const innerRef = React.useRef<HTMLTextAreaElement | null>(null);

    const setRefs = React.useCallback(
      (node: HTMLTextAreaElement | null) => {
        innerRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref],
    );

    const adjustHeight = React.useCallback(() => {
      const el = innerRef.current;
      if (!el) return;
      el.style.height = "auto";
      if (el.scrollHeight > 0) {
        el.style.height = `${el.scrollHeight}px`;
      }
    }, []);

    React.useLayoutEffect(() => {
      adjustHeight();
    }, [value, adjustHeight]);

    React.useEffect(() => {
      const el = innerRef.current;
      if (!el || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(() => adjustHeight());
      observer.observe(el);
      return () => observer.disconnect();
    }, [adjustHeight]);

    return (
      <textarea
        ref={setRefs}
        rows={minRows}
        value={value}
        className={cn("overflow-hidden resize-none", className)}
        {...props}
      />
    );
  },
);

AutoResizeTextarea.displayName = "AutoResizeTextarea";
