"use client";

import { useId, useState } from "react";

export type FAQItem = { q: string; a: string };

export default function FAQAccordion({ items }: { items: FAQItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const instanceId = useId().replaceAll(":", "");

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-3.5">
      {items.map((item, i) => {
        const isOpen = openIndex === i;
        const triggerId = `${instanceId}-faq-trigger-${i}`;
        const panelId = `${instanceId}-faq-panel-${i}`;
        return (
          <div key={item.q} className="overflow-hidden rounded-2xl border border-line bg-white">
            <h2>
              <button
                id={triggerId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex(isOpen ? null : i)}
                className="flex w-full items-center justify-between px-6 py-5 text-left text-[15.5px] font-semibold text-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-accent"
              >
                <span>{item.q}</span>
                <span
                  aria-hidden="true"
                  className={`ml-4 flex-shrink-0 font-serif text-2xl text-accent transition-transform ${
                    isOpen ? "rotate-45" : ""
                  }`}
                >
                  +
                </span>
              </button>
            </h2>
            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              aria-hidden={!isOpen}
              inert={!isOpen}
              className="grid transition-all duration-300"
              style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
            >
              <div className="overflow-hidden">
                <p className="px-6 pb-6 text-[14.5px] leading-7 text-gray">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
