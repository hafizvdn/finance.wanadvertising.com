"use client";

import { createContext, useContext, useState, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Icon } from "./icons";

const Labels = createContext({ saving: "Saving...", saved: "Saved" });

/** Set once in the layout so every SubmitButton speaks the page's language. */
export function SubmitLabels({ saving, saved, children }: { saving: string; saved: string; children: ReactNode }) {
  return <Labels.Provider value={{ saving, saved }}>{children}</Labels.Provider>;
}

/**
 * Submit button for a server-action form. While the form saves it shows a spinner and is disabled,
 * then flashes a check with "Saved" for a moment, so a save never looks like nothing happened.
 * With name/value (approve vs reject), only the button that was pressed reacts.
 */
export function SubmitButton({ children, disabled, ...props }: ComponentProps<typeof Button>) {
  const { pending, data } = useFormStatus();
  const { saving, saved } = useContext(Labels);
  const mine = pending && (props.name == null || data?.get(props.name) === String(props.value ?? ""));
  // Count finished saves; the count keys the flash so it replays on every save.
  const [wasMine, setWasMine] = useState(false);
  const [saves, setSaves] = useState(0);
  const [flashing, setFlashing] = useState(false);
  if (mine !== wasMine) {
    setWasMine(mine);
    if (!mine) { setSaves((n) => n + 1); setFlashing(true); }
  }
  const flash = !mine && flashing;
  return (
    <Button {...props} disabled={disabled || pending} aria-busy={mine || undefined}>
      <span className="grid place-items-center *:[grid-area:1/1]">
        <span key={`label-${saves}`} className={`inline-flex items-center gap-2 ${mine ? "invisible" : flash ? "submit-label" : ""}`}>{children}</span>
        {mine && <span className="inline-flex items-center gap-2"><Icon name="loader" className="size-4 animate-spin" />{saving}</span>}
        {flash && <span key={`saved-${saves}`} role="status" className="submit-saved inline-flex items-center gap-2" onAnimationEnd={() => setFlashing(false)}><Icon name="check" className="size-4" />{saved.replace(/\.$/, "")}</span>}
      </span>
    </Button>
  );
}
