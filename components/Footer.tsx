import Link from "next/link";
import Logo from "./Logo";
import { services } from "@/lib/services-data";
import CookiePreferencesButton from "./CookiePreferencesButton";

export default function Footer() {
  return (
    <footer className="bg-navy pt-16 text-[#c7d5ec]">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid grid-cols-1 gap-10 border-b border-white/10 pb-14 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo variant="footer" />
            <p className="mt-4 max-w-[260px] text-sm text-[#93a6c4]">
              We turn ideas into working solutions: custom software, websites, and apps built around your business.
            </p>
            <a
              href="mailto:hello@meridiansolutions.agency"
              className="mt-5 inline-flex items-center rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-[#c7d5ec] transition hover:border-accent hover:text-white"
            >
              hello@meridiansolutions.agency
            </a>
          </div>

          <div>
            <h5 className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#7d92b8]">Solutions</h5>
            <ul className="flex flex-col gap-3">
              {services.map((s) => (
                <li key={s.slug}>
                  <Link href={`/services/${s.slug}`} className="text-sm text-[#c7d5ec] hover:text-white">
                    {s.name}
                    {s.comingSoon ? " (Coming Soon)" : ""}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h5 className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#7d92b8]">Company</h5>
            <ul className="flex flex-col gap-3">
              <li><Link href="/about" className="text-sm text-[#c7d5ec] hover:text-white">About Us</Link></li>
              <li><Link href="/about#team" className="text-sm text-[#c7d5ec] hover:text-white">Our Team</Link></li>
              <li><Link href="/portfolio" className="text-sm text-[#c7d5ec] hover:text-white">Portfolio</Link></li>
              <li><Link href="/#process" className="text-sm text-[#c7d5ec] hover:text-white">How We Work</Link></li>
              <li><Link href="/contact" className="text-sm text-[#c7d5ec] hover:text-white">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h5 className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#7d92b8]">Resources</h5>
            <ul className="flex flex-col gap-3">
              <li><Link href="/faq" className="text-sm text-[#c7d5ec] hover:text-white">FAQ</Link></li>
              <li><Link href="/privacy" className="text-sm text-[#c7d5ec] hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/terms" className="text-sm text-[#c7d5ec] hover:text-white">Terms of Service</Link></li>
              <li><CookiePreferencesButton /></li>
              <li><Link href="/login" className="text-sm text-[#c7d5ec] hover:text-white">Client Login</Link></li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 py-6 text-sm text-[#7d92b8]">
          <span>© {new Date().getFullYear()} Meridian Solutions. All rights reserved.</span>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
