import Image from "next/image";

/** The "wa" mark: black ink on light themes, white ink on dark ones (the `dark` class on <html>). */
export function Logo({ className = "h-8 w-auto" }: { className?: string }) {
  // unoptimized: small static PNGs, and no image optimiser runs on Cloudflare Workers.
  return (
    <>
      <Image src="/logo.png" alt="" width={200} height={126} unoptimized priority className={`${className} dark:hidden print:block`} />
      <Image src="/logo-white.png" alt="" width={200} height={126} unoptimized priority className={`${className} hidden dark:block print:hidden`} />
    </>
  );
}
