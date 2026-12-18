"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import BudgetPanel from "@/app/components/trip-planner/budget-panel";
import DaysPanel from "@/app/components/trip-planner/days-panel";
import FoodPanel from "@/app/components/trip-planner/food-panel";
import MapPanel from "@/app/components/trip-planner/map-panel";
import { Button, cardClass, inputClass } from "@/app/components/trip-planner/planner-ui";
import TodayPanel from "@/app/components/trip-planner/today-panel";
import TripForm from "@/app/components/trip-planner/trip-form";
import { getDayDate, newId } from "@/lib/trip-planner/logic";
import { decodeTrip, encodeTrip, SHARE_PREFIX, type SharedTrip } from "@/lib/trip-planner/share";
import { updatePlanner, usePlannerReady, usePlannerState } from "@/lib/trip-planner/storage";
import type { PlannerPlace, PlannerTrip } from "@/lib/trip-planner/types";
import { getSavedWantToTravelTrips, saveTripToWantToTravel, useSavedTripSlugs } from "@/lib/want-to-travel";

const TABS = [
  { id: "map", label: "מפה" },
  { id: "days", label: "ימים" },
  { id: "food", label: "אוכל" },
  { id: "budget", label: "תקציב" },
  { id: "today", label: "היום" },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** "18–20 בדצמבר", or "30 בנובמבר – 2 בדצמבר" across months. */
function formatTripDates(trip: PlannerTrip): string {
  const start = getDayDate(trip, 0);
  const end = getDayDate(trip, trip.days.length - 1);
  const long = (date: Date) => date.toLocaleDateString("he-IL", { day: "numeric", month: "long" });
  if (trip.days.length === 1) return long(start);
  if (start.getMonth() === end.getMonth()) return `${start.getDate()}–${long(end)}`;
  return `${long(start)} – ${long(end)}`;
}

/** The "Today" tab is only useful while the trip is happening. */
function isTripRunning(trip: PlannerTrip): boolean {
  const now = Date.now();
  const start = getDayDate(trip, 0).getTime() - 12 * 3600_000;
  const end = getDayDate(trip, trip.days.length - 1).getTime() + 12 * 3600_000;
  return now >= start && now < end;
}

export default function TripPlanner({ places: sitePlaces }: { places: PlannerPlace[] }) {
  const ready = usePlannerReady();
  const state = usePlannerState();
  const savedIds = useSavedTripSlugs();
  const [tab, setTab] = useState<TabId>("map");
  const [form, setForm] = useState<"new" | "edit" | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [incoming, setIncoming] = useState<SharedTrip | null>(null);
  const [message, setMessage] = useState("");

  const allPlaces = useMemo(() => [...sitePlaces, ...state.customPlaces], [sitePlaces, state.customPlaces]);
  const placeMap = useMemo(() => new Map(allPlaces.map((place) => [place.id, place])), [allPlaces]);
  const trip = state.trips.find((item) => item.id === state.activeTripId) ?? state.trips[0] ?? null;
  const savedPlaces = savedIds.flatMap((id) => placeMap.get(id) ?? []);

  useEffect(() => {
    const readLink = () => {
      const { hash, pathname } = window.location;
      if (!hash.startsWith(SHARE_PREFIX)) return;
      window.history.replaceState(null, "", pathname);
      decodeTrip(hash).then((shared) => {
        if (shared) setIncoming(shared);
        else setMessage("לא הצלחנו לקרוא את הקישור. נסו להעתיק אותו שוב במלואו.");
      });
    };
    readLink();
    window.addEventListener("hashchange", readLink);
    return () => window.removeEventListener("hashchange", readLink);
  }, []);

  const showPlace = useCallback((id: string) => {
    setSelectedId(id);
    setTab("map");
  }, []);

  const acceptIncoming = () => {
    if (!incoming) return;
    const saved = updatePlanner((current) => ({
      ...current,
      trips: [...current.trips.filter((item) => item.id !== incoming.trip.id), incoming.trip],
      activeTripId: incoming.trip.id,
      customPlaces: [
        ...current.customPlaces.filter((place) => !incoming.places.some((item) => item.id === place.id)),
        ...incoming.places,
      ],
    }));
    const existing = new Set(getSavedWantToTravelTrips());
    incoming.saved.filter((id) => !existing.has(id)).reverse().forEach(saveTripToWantToTravel);
    setIncoming(null);
    setForm(null);
    setTab("days");
    setMessage(saved ? "הטיול נשמר במכשיר הזה." : "הטיול נפתח, אבל הדפדפן לא מאפשר לשמור אותו במכשיר הזה.");
  };

  const copyLink = async () => {
    if (!trip) return;
    const tripPlaceIds = new Set(trip.days.flatMap((day) => day.stops.map((stop) => stop.placeId)));
    if (!window.confirm("הקישור כולל את פרטי הטיול, הארוחות, התקציב וההערות שהזנתם. לשתף רק עם מי שאתם סומכים עליו. להמשיך?")) return;
    const hash = await encodeTrip({ trip, places: state.customPlaces.filter((place) => tripPlaceIds.has(place.id)), saved: savedPlaces.filter((place) => tripPlaceIds.has(place.id)).map((place) => place.id) });
    const link = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(link);
      setMessage("הקישור הועתק. כל מי שיקבל אותו יראה את התוכנית, אז שלחו רק למי שצריך.");
    } catch {
      window.prompt("העתיקו את הקישור:", link);
    }
  };

  const duplicate = () => {
    if (!trip) return;
    const copy = {
      ...trip,
      id: newId(),
      name: `${trip.name}, עותק`,
      actual: { entries: 0, fuel: 0, food: 0, lodging: 0, extra: 0 },
      shopping: trip.shopping.map((item) => ({ ...item, done: false })),
      days: trip.days.map((day) => ({ ...day, id: newId(), journal: "", stops: day.stops.map((stop) => ({ ...stop, id: newId(), done: false })) })),
    };
    updatePlanner((current) => ({ ...current, trips: [...current.trips, copy], activeTripId: copy.id }));
  };

  const remove = () => {
    if (!trip || !window.confirm(`למחוק את הטיול "${trip.name}"? אי אפשר לשחזר אותו.`)) return;
    updatePlanner((current) => ({ ...current, trips: current.trips.filter((item) => item.id !== trip.id), activeTripId: null }));
    setForm(null);
  };

  if (!ready) return <div className="mx-auto min-h-[50vh] max-w-6xl px-4 pt-28 text-stone-600" aria-busy="true">טוענים את מתכנן הטיולים…</div>;

  const tripRunning = trip ? isTripRunning(trip) : false;
  const visibleTabs = TABS.filter((item) => item.id !== "today" || tripRunning);
  const currentTab = trip && visibleTabs.some((item) => item.id === tab) ? tab : "map";

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-24 sm:px-6 sm:pt-28">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
            {trip ? trip.name : "מתכננים טיול"}
          </h1>
          <p className="mt-1 text-stone-600 dark:text-stone-400">
            {trip
              ? [formatTripDates(trip), trip.days.length === 1 ? "יום אחד" : `${trip.days.length} ימים`, trip.base ? `לינה: ${trip.base.name}` : ""]
                  .filter(Boolean)
                  .join(" · ")
              : "כל הארץ על מפה אחת. שומרים מקומות, והכלי מסדר אותם לימים."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {state.trips.length > 1 ? (
            <select
              aria-label="בחירת טיול"
              value={trip?.id}
              onChange={(event) => updatePlanner((current) => ({ ...current, activeTripId: event.target.value }))}
              className={`${inputClass} !w-auto`}
            >
              {state.trips.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          ) : null}
          {trip ? (
            <>
              <Button onClick={() => setForm(form === "edit" ? null : "edit")}>פרטי הטיול</Button>
              <Button onClick={copyLink}>העתקת קישור</Button>
            </>
          ) : null}
          <Button variant={trip ? "secondary" : "primary"} onClick={() => setForm("new")}>
            טיול חדש
          </Button>
        </div>
      </header>

      {!trip && !form && !incoming ? (
        <section className="mb-6 overflow-hidden rounded-3xl border border-emerald-900/10 bg-[#1f3b2d] p-6 text-white sm:p-8">
          <h2 className="text-2xl font-bold sm:text-3xl">הטיול הבא שלכם מתחיל כאן</h2>
          <p className="mt-2 max-w-2xl leading-relaxed text-white/85">בלי הרשמה: בוחרים מתי ולאן יוצאים, מסמנים מקומות במפה ובונים תוכנית לפי הקצב והתקציב שלכם.</p>
          <ol className="my-5 grid gap-3 sm:grid-cols-3">
            {["מגדירים תאריכים, הרכב ולינה", "בוחרים מקומות ומסדרים ימים", "מתכננים ארוחות, קניות ותקציב"].map((step, index) => <li key={step} className="rounded-2xl border border-white/20 bg-white/10 p-4"><span className="mb-2 block font-bold text-amber-200">שלב {index + 1}</span>{step}</li>)}
          </ol>
          <Button variant="primary" className="!bg-white !text-[#1f3b2d]" onClick={() => setForm("new")}>יצירת טיול חדש</Button>
          <p className="mt-4 text-sm text-white/85">התוכניות נשמרות בדפדפן הזה בלבד. אפשר להעתיק קישור לשיתוף; אין סנכרון בין מכשירים.</p>
        </section>
      ) : null}
      {trip ? <p className="mb-4 text-sm text-stone-600 dark:text-stone-400">הטיול נשמר במכשיר הזה. <Link className="font-semibold underline underline-offset-4" href="/cooking">מתכונים וארוחות לשטח</Link></p> : null}

      {message ? (
        <p role="status" className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100">
          {message}
        </p>
      ) : null}

      {incoming ? (
        <section className={`${cardClass} mb-5 space-y-3`}>
          <h2 className="text-lg font-bold text-stone-900 dark:text-stone-50">לפתוח את הטיול ״{incoming.trip.name}״?</h2>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {state.trips.some((item) => item.id === incoming.trip.id)
              ? "הטיול הזה כבר שמור כאן. הגרסה מהקישור תחליף אותו."
              : "הטיול יישמר במכשיר הזה, לצד טיולים קיימים."}
          </p>
          <div className="flex gap-2">
            <Button variant="primary" onClick={acceptIncoming}>
              פתיחה ושמירה
            </Button>
            <Button variant="quiet" onClick={() => setIncoming(null)}>
              לא עכשיו
            </Button>
          </div>
        </section>
      ) : null}

      {form ? (
        <div className="mb-5 space-y-2">
          <TripForm key={form === "edit" ? trip?.id : "new"} trip={form === "edit" ? trip : null} onClose={() => setForm(null)} />
          {form === "edit" && trip ? (
            <div className="flex gap-2">
              <Button variant="quiet" onClick={duplicate}>
                שכפול הטיול
              </Button>
              <Button variant="quiet" onClick={remove}>
                מחיקת הטיול
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {trip ? (
        <nav aria-label="חלקי התכנון" className="sticky top-16 z-20 mb-5 flex gap-1 rounded-2xl border border-stone-200 bg-white p-1 shadow-sm dark:border-stone-700 dark:bg-stone-900">
          {visibleTabs.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={currentTab === item.id ? "page" : undefined}
              onClick={() => setTab(item.id)}
              className={`min-h-11 flex-1 rounded-xl px-1 text-sm font-semibold sm:text-base ${
                currentTab === item.id
                  ? "bg-emerald-900 text-white dark:bg-emerald-200 dark:text-emerald-950"
                  : "text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      ) : null}

      {currentTab === "map" ? (
        <MapPanel
          places={allPlaces}
          trip={trip}
          savedIds={savedIds}
          visited={state.visited}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
      ) : null}
      {trip && currentTab === "days" ? (
        <DaysPanel key={trip.id} trip={trip} places={placeMap} savedPlaces={savedPlaces} onShowPlace={showPlace} />
      ) : null}
      {trip && currentTab === "food" ? <FoodPanel key={trip.id} trip={trip} /> : null}
      {trip && currentTab === "budget" ? <BudgetPanel key={trip.id} trip={trip} places={placeMap} /> : null}
      {trip && currentTab === "today" ? <TodayPanel key={trip.id} trip={trip} places={placeMap} /> : null}
    </div>
  );
}
