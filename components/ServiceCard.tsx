import Link from "next/link";
import type { ReactElement } from "react";
import { Service } from "@/lib/services-data";

const icons: Record<string, ReactElement> = {
  "custom-software-development": (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="14" rx="2" />
      <path d="M3 9h18" />
    </svg>
  ),
  "saas-products": (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2l3 6 6 1-4.5 4.5L17.5 20 12 17l-5.5 3 1-6.5L3 9l6-1z" />
    </svg>
  ),
  "mvps-for-startups": (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 2L3 14h7l-1 8 11-14h-7l1-6z" />
    </svg>
  ),
  "ecommerce-platforms": (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
    </svg>
  ),
  "websites-wordpress": (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12a8 8 0 1116 0 4 4 0 010 8H7a4 4 0 01-3-8z" />
    </svg>
  ),
  "hosting-maintenance": (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4.5 8-11V5l-8-3-8 3v6c0 6.5 8 11 8 11z" />
    </svg>
  ),
  "strategy-tech-consultations": (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 7l-8-4-8 4v10l8 4 8-4V7z" />
      <path d="M4 7l8 4 8-4M12 11v10" />
    </svg>
  ),
  "3d-websites": (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16.5c0 .38-.21.71-.53.88l-7.9 4.44a1 1 0 01-.94 0l-7.9-4.44a1 1 0 01-.53-.88v-9a1 1 0 01.53-.88l7.9-4.44a1 1 0 01.94 0l7.9 4.44c.32.17.53.5.53.88v9z" />
      <path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" />
    </svg>
  ),
};

export default function ServiceCard({ service }: { service: Service }) {
  const inner = (
    <>
      <div className="mb-4 flex h-[42px] w-[42px] items-center justify-center rounded-[10px] bg-pale text-accent [&_svg]:h-5 [&_svg]:w-5">
        <span className="[&_svg]:h-5 [&_svg]:w-5 [&_svg]:stroke-current">{icons[service.slug]}</span>
      </div>
      <h3 className="mb-2 text-[17.5px] font-semibold text-navy">{service.name}</h3>
      <p className="text-[14.5px] text-gray">{service.summary}</p>
      {service.comingSoon && (
        <span className="mt-3 inline-block rounded-full bg-navy px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
          Coming Soon
        </span>
      )}
      {!service.comingSoon && (
        <span className="mt-3.5 block text-[13px] font-semibold text-accent opacity-0 transition group-hover:opacity-100">
          Learn more →
        </span>
      )}
    </>
  );

  if (service.comingSoon) {
    return (
      <div className="rounded-card border border-line bg-[#f7f9fc] p-[26px_30px] opacity-70 grayscale">
        {inner}
      </div>
    );
  }

  return (
    <Link
      href={`/services/${service.slug}`}
      className="group block rounded-card border border-line bg-white p-[26px_30px] transition hover:-translate-y-1 hover:border-sky hover:shadow-[0_20px_40px_-18px_rgba(20,43,79,0.2)]"
    >
      {inner}
    </Link>
  );
}
