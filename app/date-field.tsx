"use client";

import { useState } from "react";
import { enUS, ms } from "react-day-picker/locale";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Icon } from "./icons";

type Props = {
  id?: string;
  name: string;
  lang: "ms" | "en";
  placeholder: string;
  defaultValue?: string; // YYYY-MM-DD
  value?: string;
  onChange?: (v: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
};

const toDate = (s?: string) => (s ? new Date(`${s}T00:00:00`) : undefined);
const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * Date picker (shadcn Popover + Calendar) for plain server-action forms; submits YYYY-MM-DD.
 * Replaces native type="date", whose text follows the browser language, not the BM/EN switch.
 */
export function DateField(p: Props) {
  return <Inner key={p.defaultValue ?? ""} {...p} />;
}

function Inner({ id, name, lang, placeholder, defaultValue, value, onChange, min, max, required }: Props) {
  const [inner, setInner] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const v = value ?? inner;
  const selected = toDate(v);
  const thisYear = new Date().getFullYear();
  const disabled = [min && { before: toDate(min)! }, max && { after: toDate(max)! }].filter((x) => !!x);
  return (
    <div className="relative">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          {/* Looks like an input, not a button: data-slot="input" also gets the input border in every theme. */}
          <Button type="button" variant="outline" id={id} data-slot="input"
            className={`w-full justify-start gap-2 border-input bg-transparent px-3 text-base font-normal shadow-none hover:bg-transparent md:text-sm dark:bg-input/30 ${v ? "" : "text-muted-foreground"}`}>
            <Icon name="calendar" className="size-4 text-muted-foreground" />
            {selected
              ? new Intl.DateTimeFormat(lang === "ms" ? "ms-MY" : "en-MY", { day: "numeric", month: "short", year: "numeric" }).format(selected)
              : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar mode="single" locale={lang === "ms" ? ms : enUS} captionLayout="dropdown"
            startMonth={new Date(1940, 0)} endMonth={new Date(thisYear + 2, 11)}
            selected={selected} defaultMonth={selected ?? toDate(max) ?? toDate(min)} disabled={disabled}
            onSelect={(d) => {
              if (!d) return;
              setInner(toIso(d));
              onChange?.(toIso(d));
              setOpen(false);
            }} />
        </PopoverContent>
      </Popover>
      {/* Not type=hidden, so `required` still blocks submit and the browser points at this field. */}
      <input name={name} value={v} required={required} onChange={() => {}} tabIndex={-1} aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-0" />
    </div>
  );
}
