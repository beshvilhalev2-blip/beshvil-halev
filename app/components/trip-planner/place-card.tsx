"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button, cardClass, inputClass, shekels } from "@/app/components/trip-planner/planner-ui";
import { buildWazeUrl, getDistanceKm } from "@/lib/geo";
import { createStop, estimateDrive, formatDayDate, formatMinutes, getEntryCost } from "@/lib/trip-planner/logic";
import { updatePlanner, updateTrip } from "@/lib/trip-planner/storage";
import type { PlannerPlace, PlannerTrip } from "@/lib/trip-planner/types";
import { removeTripFromWantToTravel, saveTripToWantToTravel } from "@/lib/want-to-travel";

type Props = {
  place: PlannerPlace;
  trip: PlannerTrip | null;
  allPlaces: PlannerPlace[];
  saved: boolean;
  visited: boolean;
  onSelect: (id: string | null) => void;
};

export function priceLabel(place: PlannerPlace, trip: PlannerTrip | null): string {
  if (place.adultPrice === 0) return "כניסה חינם";
  if (place.adultPrice === null) return "מחיר לא ידוע, כדאי לבדוק";
  const about = place.priceEstimated ? "בערך " : "";
  const total = trip ? getEntryCost(place, trip) : null;
  return total === null ? `${about}${shekels(place.adultPrice)} למבוגר` : `${about}${shekels(total)} לכל המשפחה`;
}

export default function PlaceCard({ place, trip, allPlaces, saved, visited, onSelect }: Props) {
  const [dayIndex, setDayIndex] = useState(0);
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    // On narrow screens the card opens below the map, outside the visible area.
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    cardRef.current?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  }, []);

  const scheduled = trip ? trip.days.findIndex((day) => day.stops.some((stop) => stop.placeId === place.id)) : -1;
  const drive = trip?.base ? estimateDrive(trip.base, place) : null;
  const nearby = allPlaces
    .filter((other) => other.id !== place.id && !other.closed)
    .map((other) => ({ other, km: getDistanceKm(place, other) }))
    .filter((item) => item.km < 25)
    // When this place costs money, free places nearby come first.
    .sort((a, b) =>
      place.adultPrice === 0 ? a.km - b.km : Number(b.other.adultPrice === 0) - Number(a.other.adultPrice === 0) || a.km - b.km,
    )
    .slice(0, 3);

  const addToDay = () => {
    if (!trip) return;
    const target = Math.min(dayIndex, trip.days.length - 1);
    updateTrip(trip.id, (current) => ({
      ...current,
      days: current.days.map((day, index) =>
        index === target ? { ...day, stops: [...day.stops, createStop(place, index + day.stops.length)] } : day,
      ),
    }));
  };

  return (
    <article ref={cardRef} className={`${cardClass} scroll-mt-36 space-y-4`} aria-label={place.name}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-stone-900 dark:text-stone-50">{place.name}</h3>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {place.kind} · {priceLabel(place, trip)}
            {drive ? ` · כ-${formatMinutes(drive.minutes)} מהלינה` : ""}
          </p>
        </div>
        <Button variant="quiet" aria-label="סגירת הכרטיס" className="min-w-11 px-2" onClick={() => onSelect(null)}>
          ✕
        </Button>
      </div>

      {place.image ? (
        <div className="relative aspect-[16/9] overflow-hidden rounded-xl">
          <Image src={place.image} alt={place.name} fill sizes="(min-width: 1024px) 380px, 100vw" className="object-cover" />
        </div>
      ) : null}
      {place.summary ? <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">{place.summary}</p> : null}
      {place.note ? (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">{place.note}</p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button
          aria-pressed={saved}
          onClick={() => (saved ? removeTripFromWantToTravel(place.id) : saveTripToWantToTravel(place.id))}
        >
          {saved ? "♥ שמור" : "♡ שמירה"}
        </Button>
        <Button
          aria-pressed={visited}
          onClick={() =>
            updatePlanner((state) => ({ ...state, visited: { ...state.visited, [place.id]: !visited } }))
          }
        >
          {visited ? "✓ כבר היינו" : "עוד לא היינו"}
        </Button>
        <a
          href={place.wazeUrl ?? buildWazeUrl(place.lat, place.lng)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-emerald-800 underline underline-offset-4 dark:text-emerald-300"
        >
          ניווט ב-Waze
        </a>
        {place.href ? (
          <Link
            href={place.href}
            className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-emerald-800 underline underline-offset-4 dark:text-emerald-300"
          >
            לעמוד המקום
          </Link>
        ) : null}
      </div>

      {trip ? (
        <div className="flex items-center gap-2 border-t border-stone-200 pt-4 dark:border-stone-700">
          <select
            aria-label="לאיזה יום להוסיף"
            value={Math.min(dayIndex, trip.days.length - 1)}
            onChange={(event) => setDayIndex(Number(event.target.value))}
            className={inputClass}
          >
            {trip.days.map((day, index) => (
              <option key={day.id} value={index}>
                יום {index + 1}, {formatDayDate(trip, index)}
              </option>
            ))}
          </select>
          <Button variant="primary" className="shrink-0" onClick={addToDay}>
            הוספה ליום
          </Button>
        </div>
      ) : null}
      {scheduled >= 0 ? (
        <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300" role="status">
          כבר בתוכנית, ביום {scheduled + 1}
        </p>
      ) : null}

      {nearby.length > 0 ? (
        <div className="border-t border-stone-200 pt-4 dark:border-stone-700">
          <h4 className="mb-2 text-sm font-bold text-stone-800 dark:text-stone-100">
            {place.adultPrice === 0 ? "עוד בסביבה" : "חינם או קרוב לכאן"}
          </h4>
          <ul className="space-y-1">
            {nearby.map(({ other, km }) => (
              <li key={other.id}>
                <button
                  type="button"
                  onClick={() => onSelect(other.id)}
                  className="min-h-10 w-full rounded-lg px-2 text-start text-sm text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  <strong>{other.name}</strong>, {Math.max(1, Math.round(km))} ק״מ, {other.adultPrice === 0 ? "חינם" : "בתשלום"}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {place.custom ? (
        <Button
          variant="quiet"
          onClick={() => {
            if (!window.confirm(`למחוק את ${place.name} מהמפה ומכל הטיולים?`)) return;
            onSelect(null);
            removeTripFromWantToTravel(place.id);
            updatePlanner((state) => ({
              ...state,
              customPlaces: state.customPlaces.filter((item) => item.id !== place.id),
              trips: state.trips.map((item) => ({
                ...item,
                days: item.days.map((day) => ({ ...day, stops: day.stops.filter((stop) => stop.placeId !== place.id) })),
              })),
            }));
          }}
        >
          מחיקת המקום שלי
        </Button>
      ) : null}
    </article>
  );
}
