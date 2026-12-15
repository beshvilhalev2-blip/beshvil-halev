import type { Metadata } from "next";
import SiteFooter from "@/app/components/site-footer";
import SiteHeader from "@/app/components/site-header";
import TripPlanner from "@/app/components/trip-planner/trip-planner";
import { getPlannerPlaces } from "@/lib/trip-planner/places";

export const metadata: Metadata = {
  title: "מתכננים טיול | בשביל הלב",
  description: "מפת הארץ, לוח ימים, ארוחות ותקציב לטיול המשפחתי הבא.",
  // Personal tool for now: not linked from the menu and not indexed.
  robots: { index: false, follow: false },
};

export default function TripPlannerPage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="flex-1">
        <TripPlanner places={getPlannerPlaces()} />
      </main>
      <SiteFooter />
    </div>
  );
}
