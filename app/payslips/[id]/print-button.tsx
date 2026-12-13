"use client";

import { Button } from "@/components/ui/button";

// shortcut: PDF via the browser's "Save as PDF" print option; add a server PDF only if staff need email attachments.
export function PrintButton() {
  return <Button onClick={() => window.print()}>Cetak / Simpan PDF</Button>;
}
