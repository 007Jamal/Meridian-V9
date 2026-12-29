"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { contactServiceOptions, budgetOptions, timelineOptions } from "@/lib/services-data";
import Turnstile from "./Turnstile";
import Link from "next/link";

const stepTitles = ["Your details", "Project details", "Tell us more", "Verify & send"];

export default function ContactForm() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState(1);
  const [status, setStatus] = useState<"idle" | "submitting" | "sent" | "error">("idle");
  const [stepError, setStepError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [inquiryReference, setInquiryReference] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [draftNoticeAcknowledged, setDraftNoticeAcknowledged] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    business: "",
    what: contactServiceOptions[0],
    budget: budgetOptions[0],
    timeline: timelineOptions[0],
    more: "",
    hear: "",
  });

  useEffect(() => {
    const preselect = searchParams.get("service");
    if (preselect && contactServiceOptions.includes(preselect)) {
      setForm((f) => ({ ...f, what: preselect }));
    }
  }, [searchParams]);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setStepError("");
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, turnstileToken, draftNoticeAcknowledged }),
      });
      const result = await res.json().catch(() => null) as { error?: unknown; inquiryId?: unknown } | null;
      if (!res.ok) {
        setSubmitError(typeof result?.error === "string" ? result.error : "We could not send your enquiry. Please try again.");
        setStatus("error");
        return;
      }
      setInquiryReference(typeof result?.inquiryId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(result.inquiryId) ? result.inquiryId : "");
      setStatus("sent");
    } catch {
      setSubmitError("We could not send your enquiry. Check your connection and try again.");
      setStatus("error");
    }
  }

  function nextStep() {
    setStepError("");
    if (step === 1) {
      if (!form.name.trim()) {
        setStepError("Enter your name to continue.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        setStepError("Enter a valid email address to continue.");
        return;
      }
    }
    setStep((current) => Math.min(totalSteps, current + 1));
  }

  const totalSteps = 4;

  if (status === "sent") {
    return (
      <div role="status" aria-live="polite" className="contact-form-card rounded-[22px] border p-8 text-center sm:p-10">
        <h3 className="mb-2 font-serif text-2xl text-navy">Your enquiry was received.</h3>
        <p className="text-sm text-gray">Your enquiry has been recorded. Keep this reference if you contact us about it.</p>
        {inquiryReference && <p className="mt-4 break-all text-sm font-semibold text-navy">Reference: {inquiryReference}</p>}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="contact-form-card rounded-[22px] border p-5 sm:p-8 lg:p-9">
      <div className="contact-progress mb-2.5 h-1 w-full overflow-hidden rounded-full">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-200"
          style={{ width: `${(step / totalSteps) * 100}%` }}
        />
      </div>
      <p className="mb-6 text-xs font-semibold tracking-wide text-gray">
        Step {step} of {totalSteps}: {stepTitles[step - 1]}
      </p>

      {step === 1 && (
        <div className="flex flex-col gap-4">
          {stepError && <p role="alert" className="text-sm text-red-700">{stepError}</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Name">
              <input
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                aria-invalid={Boolean(stepError && !form.name.trim())}
                placeholder="Your full name"
                className="input"
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                aria-invalid={Boolean(stepError && form.name.trim())}
                placeholder="you@business.com"
                className="input"
              />
            </Field>
          </div>
          <Field label="Business / Project name">
            <input
              value={form.business}
              onChange={(e) => update("business", e.target.value)}
              placeholder="Optional"
              className="input"
            />
          </Field>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-4">
          <Field label="What are you looking to build?">
            <select value={form.what} onChange={(e) => update("what", e.target.value)} className="input">
              {contactServiceOptions.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Budget range">
              <select value={form.budget} onChange={(e) => update("budget", e.target.value)} className="input">
                {budgetOptions.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <Field label="Timeline">
              <select value={form.timeline} onChange={(e) => update("timeline", e.target.value)} className="input">
                {timelineOptions.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-4">
          <Field label="Tell us more">
            <textarea
              value={form.more}
              onChange={(e) => update("more", e.target.value)}
              placeholder="What are you trying to build or solve?"
              className="input min-h-[100px] resize-y"
            />
          </Field>
          <Field label="How did you hear about us? (optional)">
            <input
              value={form.hear}
              onChange={(e) => update("hear", e.target.value)}
              placeholder="Referral, search, social, etc."
              className="input"
            />
          </Field>
        </div>
      )}

      {step === 4 && (
        <div>
          <p className="mb-4 text-[13.5px] text-gray">
            Review your details, verify you're human, and acknowledge the draft notice before sending.
          </p>
          <div className="space-y-4">
            <Turnstile onToken={setTurnstileToken} />
            <label className="flex items-start gap-3 rounded-xl border border-line bg-white p-4">
              <input
                type="checkbox"
                checked={draftNoticeAcknowledged}
                onChange={(e) => setDraftNoticeAcknowledged(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-line accent-accent"
              />
              <span className="text-xs leading-5 text-gray">
                I understand the <Link href="/terms" className="font-semibold text-navy underline underline-offset-2">Terms</Link> and <Link href="/privacy" className="font-semibold text-navy underline underline-offset-2">Privacy Policy</Link> pages are draft templates awaiting review. I authorize Meridian to use the details I submit to respond to this enquiry; this does not accept final legal terms.
              </span>
            </label>
          </div>
        </div>
      )}

      <div className="mt-7 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          className={`rounded-full border border-line px-6 py-3.5 text-sm font-semibold text-navy ${
            step === 1 ? "invisible" : ""
          }`}
        >
          Back
        </button>
        {step < totalSteps ? (
          <button
            type="button"
            onClick={nextStep}
            className="home-primary rounded-full px-6 py-3.5 text-sm font-semibold text-white"
          >
            Next
          </button>
        ) : (
          <button
            type="submit"
          disabled={status === "submitting" || !turnstileToken || !draftNoticeAcknowledged}
            className="home-primary rounded-full px-6 py-3.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {status === "submitting" ? "Sending…" : "Send Inquiry"}
          </button>
        )}
      </div>
      {status === "error" && (
        <p role="alert" className="mt-3 text-sm text-red-600">{submitError || "Something went wrong. Please try again."}</p>
      )}
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-[12.5px] font-semibold text-navy">
      <span>{label}</span>
      {children}
    </label>
  );
}
