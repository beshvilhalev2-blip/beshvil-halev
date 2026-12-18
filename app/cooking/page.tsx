import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import SiteHeader from "@/app/components/site-header";
import SiteFooter from "@/app/components/site-footer";
import CookingGuide from "./cooking-guide";

export const metadata: Metadata = {
  title: "מבשלים בשטח | בשביל הלב",
  description: "מתכונים קלים לטיולים, ארוחות משפחתיות בטבע, פיקניקים, רשימת ציוד וטיפים לאוכל לדרך.",
};

export default function CookingPage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-24 sm:px-6 sm:pt-28">
        <section className="grid overflow-hidden rounded-[2rem] bg-[#1f3b2d] text-white shadow-xl shadow-stone-900/10 md:grid-cols-[1fr_1.12fr]">
          <div className="flex flex-col items-start justify-center p-7 sm:p-10 lg:p-12">
            <p className="mb-3 text-sm font-semibold text-[#ead8b4]">אוכל טוב, גם מחוץ לבית</p>
            <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">מבשלים בשטח</h1>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-white/90">פנקייקים מול הנוף, סיר חם בסוף המסלול ופיקניק עם הילדים. מתכונים פשוטים, פחות הוצאות והרבה רגעים טובים בדרך.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#recipes" className="rounded-xl bg-[#f7eedc] px-5 py-3 font-bold text-[#1f3b2d] hover:bg-white">לכל המתכונים</a>
              <a href="#equipment" className="rounded-xl border border-white/40 px-5 py-3 font-semibold hover:bg-white/10">מה אורזים?</a>
            </div>
          </div>
          <div className="relative min-h-[250px] md:min-h-[430px]">
            <Image src="/images/cooking/picnic-hero.webp" alt="פנקייקים במחבת, ירקות טריים ותרמוס על שולחן פיקניק מול נוף ירוק" fill sizes="(min-width: 768px) 55vw, 100vw" preload className="object-cover" />
          </div>
        </section>
        <CookingGuide />
        <section className="mt-12 rounded-3xl border border-emerald-900/15 bg-[#e9eee5] p-6 text-[#1f3b2d] sm:p-9">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <h2 className="text-2xl font-bold">כל הארוחות, בתוך התוכנית שלכם</h2>
              <p className="mt-2 max-w-xl text-base leading-relaxed">במתכנן הטיולים אפשר לבנות תפריט לכל יום, לרכז קניות ולעקוב אחרי תקציב האוכל.</p>
            </div>
            <Link href="/trip-planner" className="rounded-xl bg-[#1f3b2d] px-5 py-3 font-semibold text-white hover:bg-[#315240]">למתכנן הטיולים</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
