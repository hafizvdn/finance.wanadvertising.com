"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "cn";

type Props = Omit<React.ComponentProps<"input">, "type"> & { chooseLabel: string; noneLabel: string };

/**
 * File input with app-translated text. The browser's own "Choose File / No file chosen" follows the
 * browser language, not the BM/EN switch, so the native control is visually hidden behind our own.
 */
export function FileField({ chooseLabel, noneLabel, className, ref, id, ...props }: Props) {
  const inner = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState("");

  // A plain listener also catches change events fired by code (the claim camera button sets files itself).
  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    const update = () => setName([...(el.files ?? [])].map((f) => f.name).join(", "));
    el.addEventListener("change", update);
    return () => el.removeEventListener("change", update);
  }, []);

  return (
    <label htmlFor={id} className={cn(
      "flex h-11 w-full cursor-pointer items-center gap-3 rounded-lg border border-input px-1.5 text-sm",
      "has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 dark:bg-input/30",
      className,
    )}>
      <input
        {...props}
        id={id}
        type="file"
        // sr-only keeps it focusable and lets the browser's "required" check still work.
        className="sr-only"
        ref={(el) => {
          inner.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
      />
      <span className="shrink-0 rounded-md bg-muted px-3 py-1.5 font-medium">{chooseLabel}</span>
      <span className={cn("min-w-0 truncate", !name && "text-muted-foreground")}>{name || noneLabel}</span>
    </label>
  );
}
