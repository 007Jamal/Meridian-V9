import { LockIcon } from "@/components/portal/icons";
import BrandLogo from "@/components/brand/BrandLogo";
import ThemeControl from "@/components/ThemeControl";
import LoginForm from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-white">
      <div className="grid min-h-screen lg:grid-cols-[.95fr_1.05fr]">
        <section className="relative hidden overflow-hidden bg-navy lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_15%,_rgba(61,111,209,.55),_transparent_32%),linear-gradient(160deg,#142b4f,#0d1d37)]" />
          <div className="relative"><BrandLogo surface="dark" size="standard" /></div>
          <div className="relative max-w-lg">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">Your Meridian workspace</p>
            <h1 className="mt-4 font-serif text-6xl leading-[.94] text-white xl:text-7xl">Your projects.<br /><em className="font-serif font-normal text-[#b9d5fb]">Our focus.</em></h1>
            <p className="mt-7 max-w-md text-sm leading-7 text-white/60">A calm, secure place to follow progress, review documents, message your Meridian team and stay on top of the next step.</p>
          </div>
          <p className="relative text-[10px] uppercase tracking-[0.18em] text-white/35">Strategy / Design / Development / Growth</p>
        </section>
        <section className="relative flex items-center justify-center px-5 py-12 sm:px-8">
          <div className="absolute right-5 top-5 sm:right-8 sm:top-8"><ThemeControl /></div>
          <div className="w-full max-w-[470px]">
            <div className="mb-12 lg:hidden"><BrandLogo size="standard" /></div>
            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-accent">Secure account access</p>
              <h2 className="mt-3 font-serif text-4xl leading-tight text-navy">Welcome back.</h2>
              <p className="mt-3 max-w-md text-sm leading-6 text-gray">Sign in to access your Meridian workspace.</p>
            </div>
            <LoginForm />
            <div className="mt-6 flex items-center gap-2 text-xs text-gray"><LockIcon size={14} /> Secure access to your Meridian workspace.</div>
          </div>
        </section>
      </div>
    </main>
  );
}
