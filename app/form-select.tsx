"use client";

import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "cn";

export type Option = { value: string; label: string };
type Props = {
  id?: string;
  name: string;
  options: Option[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (v: string) => void;
  className?: string;
};

// Radix forbids "" as an item value; "—" / "All months" options use this stand-in and still submit "".
const NONE = "__none__";

/** shadcn Select that works in plain server-action forms: the value is submitted by a hidden input. */
export function FormSelect(p: Props) {
  // Re-mount when the server sends a new default (after save), like key={…} on Radix Checkbox.
  return <Inner key={p.defaultValue ?? ""} {...p} />;
}

function Inner({ id, name, options, defaultValue, value, onValueChange, className }: Props) {
  // Like a native select: no default means the first option.
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? "");
  const v = value ?? inner;
  return (
    <>
      <Select value={v === "" ? NONE : v} onValueChange={(x) => {
        const real = x === NONE ? "" : x;
        setInner(real);
        onValueChange?.(real);
      }}>
        {/* Label given directly so it is in the server HTML too (Radix fills it only after hydration). */}
        <SelectTrigger id={id} className={cn("w-full", className)}><SelectValue>{options.find((o) => o.value === v)?.label}</SelectValue></SelectTrigger>
        <SelectContent position="popper">
          {options.map((o) => <SelectItem key={o.value} value={o.value === "" ? NONE : o.value}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
      <input type="hidden" name={name} value={v} />
    </>
  );
}
