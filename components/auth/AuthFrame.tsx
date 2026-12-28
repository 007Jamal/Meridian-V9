import Link from "next/link";
import ThemeControl from "@/components/ThemeControl";

export default function AuthFrame({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return <main className="min-h-screen bg-pale px-5 py-12 text-navy sm:px-8">
    <div className="mx-auto flex max-w-5xl items-center justify-between"><Link href="/" className="font-serif text-3xl">Meridian</Link><ThemeControl /></div>
    <section className="mx-auto mt-12 max-w-lg rounded-2xl border border-line bg-white p-6 sm:p-10">
      <h1 className="font-serif text-4xl">{title}</h1><p className="mb-7 mt-3 text-sm leading-6 text-gray">{description}</p>{children}
    </section>
  </main>;
}
