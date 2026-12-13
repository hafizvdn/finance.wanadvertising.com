// Pure: does a file's content match the type the browser claimed? The claimed type is client-controlled.

const ascii = (b: Uint8Array, at: number, s: string) => [...s].every((c, i) => b[at + i] === c.charCodeAt(0));

/** First bytes ("magic numbers") per allowed upload type. */
export function bytesMatchType(b: Uint8Array, type: string): boolean {
  switch (type) {
    case "image/jpeg": return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case "image/png": return b[0] === 0x89 && ascii(b, 1, "PNG\r\n\x1a\n");
    case "image/webp": return ascii(b, 0, "RIFF") && ascii(b, 8, "WEBP");
    case "application/pdf": return ascii(b, 0, "%PDF-");
    default: return false;
  }
}
