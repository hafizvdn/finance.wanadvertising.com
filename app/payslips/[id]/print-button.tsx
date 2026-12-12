"use client";

// shortcut: PDF via the browser's "Save as PDF" print option; add a server PDF only if staff need email attachments.
export function PrintButton() {
  return <button onClick={() => window.print()} className="btn-primary">Cetak / Simpan PDF</button>;
}
