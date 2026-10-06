import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page Not Found | Meridian Solutions",
  description: "The page you requested could not be found on Meridian Solutions.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-start justify-center px-6 py-24">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">404</p>
      <h1 className="mt-3 font-serif text-5xl leading-tight text-navy">That page does not exist.</h1>
      <p className="mt-5 max-w-xl text-base leading-7 text-gray">
        The link may be outdated, or the page may have moved. You can return to Meridian Solutions and continue from there.
      </p>
      <Link
        href="/"
        className="mt-8 rounded-full bg-navy px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-accent-dark"
      >
        Back to home
      </Link>
    </main>
  );
}
