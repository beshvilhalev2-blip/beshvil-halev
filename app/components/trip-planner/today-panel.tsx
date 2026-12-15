"use client";

import { useState } from "react";
import { MEAL_KIND_LABELS, MEAL_LABELS } from "@/app/components/trip-planner/food-panel";
import { cardClass, inputClass } from "@/app/components/trip-planner/planner-ui";
import { buildWazeUrl } from "@/lib/geo";
import { formatClock, formatDayDate, getDayDate, getDaySchedule, type PlaceMap } from "@/lib/trip-planner/logic";
import { updateTrip } from "@/lib/trip-planner/storage";
import type { MealKey, PlannerTrip } from "@/lib/trip-planner/types";

function findToday(trip: PlannerTrip): number {
  const today = new Date().toDateString();
  return Math.max(0, trip.days.findIndex((_, index) => getDayDate(trip, index).toDateString() === today));
}

export default function TodayPanel({ trip, places }: { trip: PlannerTrip; places: PlaceMap }) {
  const [chosen, setChosen] = useState(() => findToday(trip));
  const index = Math.min(chosen, trip.days.length - 1);
  const day = trip.days[index];
  const schedule = getDaySchedule(trip, index, places);
  const next = day.stops.find((stop) => !stop.done);

  const toggle = (stopId: string) =>
    updateTrip(trip.id, (current) => ({
      ...current,
      days: current.days.map((item) =>
        item.id === day.id
          ? { ...item, stops: item.stops.map((stop) => (stop.id === stopId ? { ...stop, done: !stop.done } : stop)) }
          : item,
      ),
    }));

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <select aria-label="איזה יום להציג" value={index} onChange={(event) => setChosen(Number(event.target.value))} className={inputClass}>
        {trip.days.map((item, dayIndex) => (
          <option key={item.id} value={dayIndex}>
            יום {dayIndex + 1}, {formatDayDate(trip, dayIndex)}
          </option>
        ))}
      </select>
      <p className="text-center text-stone-700 dark:text-stone-300">
        יוצאים ב-{day.departAt} · השקיעה ב-{formatClock(schedule.sunset)}
      </p>

      {day.stops.map((stop, stopIndex) => {
        const place = places.get(stop.placeId);
        if (!place) return null;
        const isNext = stop.id === next?.id;
        return (
          <article key={stop.id} className={`${cardClass} ${isNext ? "!border-2 !border-emerald-800 dark:!border-emerald-300" : ""} ${stop.done ? "opacity-60" : ""}`}>
            <p className="text-sm text-stone-600 dark:text-stone-400">
              {isNext ? "התחנה הבאה, " : ""}בערך ב-{formatClock(schedule.stops[stopIndex].arrive)}
            </p>
            <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-50">{place.name}</h2>
            {stop.mission ? <p className="mt-2 text-stone-700 dark:text-stone-300">משימה לילדים: {stop.mission}</p> : null}
            <div className="mt-4 flex items-center gap-4">
              <a
                href={place.wazeUrl ?? buildWazeUrl(place.lat, place.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-emerald-900 px-5 font-bold text-white hover:bg-emerald-800 dark:bg-emerald-200 dark:text-emerald-950"
              >
                ניווט ב-Waze
              </a>
              <label className="flex min-h-12 items-center gap-2 font-semibold text-stone-800 dark:text-stone-100">
                <input type="checkbox" checked={stop.done} onChange={() => toggle(stop.id)} className="size-5 accent-emerald-800" />
                היינו
              </label>
            </div>
          </article>
        );
      })}
      {day.stops.length === 0 ? <p className={`${cardClass} text-center`}>אין עצירות ביום הזה. אפשר פשוט לנוח.</p> : null}

      <section className={cardClass}>
        <h2 className="mb-2 font-bold text-stone-900 dark:text-stone-50">אוכלים</h2>
        <dl className="space-y-1 text-stone-700 dark:text-stone-300">
          {(Object.keys(MEAL_LABELS) as MealKey[]).map((key) => (
            <div key={key} className="flex gap-2">
              <dt className="font-semibold">{MEAL_LABELS[key]}:</dt>
              <dd>{day.meals[key].text || MEAL_KIND_LABELS[day.meals[key].kind]}</dd>
            </div>
          ))}
        </dl>
      </section>
      {day.rainPlan ? (
        <section className={cardClass}>
          <h2 className="mb-2 font-bold text-stone-900 dark:text-stone-50">אם יורד גשם</h2>
          <p className="text-stone-700 dark:text-stone-300">{day.rainPlan}</p>
        </section>
      ) : null}
    </div>
  );
}
