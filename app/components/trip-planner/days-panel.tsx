"use client";

import { useState } from "react";
import { Button, cardClass, Field, inputClass } from "@/app/components/trip-planner/planner-ui";
import {
  arrangeTrip,
  createStop,
  dayColor,
  formatClock,
  formatDayDate,
  formatMinutes,
  getDaySchedule,
  type PlaceMap,
} from "@/lib/trip-planner/logic";
import { LODGING_AREAS } from "@/lib/trip-planner/towns";
import { updateTrip } from "@/lib/trip-planner/storage";
import type { PlannerDay, PlannerPlace, PlannerStop, PlannerTrip } from "@/lib/trip-planner/types";

type Props = {
  trip: PlannerTrip;
  places: PlaceMap;
  savedPlaces: PlannerPlace[];
  onShowPlace: (id: string) => void;
};

const STAY_OPTIONS = [30, 45, 60, 90, 120, 150, 180, 240, 300];

export default function DaysPanel({ trip, places, savedPlaces, onShowPlace }: Props) {
  const [message, setMessage] = useState("");

  const updateDay = (dayId: string, change: (day: PlannerDay) => PlannerDay) =>
    updateTrip(trip.id, (current) => ({
      ...current,
      days: current.days.map((day) => (day.id === dayId ? change(day) : day)),
    }));

  const updateStop = (dayId: string, stopId: string, change: Partial<PlannerStop>) =>
    updateDay(dayId, (day) => ({
      ...day,
      stops: day.stops.map((stop) => (stop.id === stopId ? { ...stop, ...change } : stop)),
    }));

  const moveStop = (day: PlannerDay, from: number, to: number) =>
    updateDay(day.id, (current) => {
      const stops = [...current.stops];
      const [stop] = stops.splice(from, 1);
      stops.splice(to, 0, stop);
      return { ...current, stops };
    });

  const moveToDay = (fromDay: PlannerDay, stop: PlannerStop, targetId: string) =>
    updateTrip(trip.id, (current) => ({
      ...current,
      days: current.days.map((day) => {
        if (day.id === fromDay.id) return { ...day, stops: day.stops.filter((item) => item.id !== stop.id) };
        if (day.id === targetId) return { ...day, stops: [...day.stops, stop] };
        return day;
      }),
    }));

  const arrange = () => {
    const next = arrangeTrip(trip, savedPlaces, places);
    const count = (item: PlannerTrip) => item.days.reduce((sum, day) => sum + day.stops.length, 0);
    const added = count(next) - count(trip);
    updateTrip(trip.id, () => next);
    setMessage(
      added > 0
        ? `נוספו ${added} מקומות ששמרתם. אפשר להזיז ולשנות הכול.`
        : "לא נמצאו מקומות שמורים נוספים שקרובים ללינה ונכנסים בקצב שבחרתם. שמרו עוד מקומות ♡ במפה.",
    );
  };

  return (
    <div className="space-y-5">
      <div className={`${cardClass} flex flex-wrap items-end gap-3`}>
        <div className="min-w-44 flex-1">
          <Field label="קצב">
            <select
              value={trip.stopsPerDay}
              onChange={(event) =>
                updateTrip(trip.id, (current) => ({ ...current, stopsPerDay: Number(event.target.value) }))
              }
              className={inputClass}
            >
              <option value={1}>מקום אחד ביום</option>
              <option value={2}>רגוע: מקום מרכזי ועצירה קטנה</option>
              <option value={3}>מלא: שלושה מקומות</option>
            </select>
          </Field>
        </div>
        <Button variant="primary" onClick={arrange}>
          סדרו לי את השמורים
        </Button>
        <p role="status" className="w-full text-sm text-stone-600 dark:text-stone-400">
          {message || "זמני הנסיעה הם הערכה לפי מרחק. בדקו ב-Waze לפני שיוצאים."}
        </p>
      </div>

      {trip.days.map((day, index) => {
        const schedule = getDaySchedule(trip, index, places);
        return (
          <section key={day.id} className={cardClass} aria-labelledby={`day-${day.id}`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 id={`day-${day.id}`} className="flex items-center gap-2 text-lg font-bold text-stone-900 dark:text-stone-50">
                <span aria-hidden="true" className="size-4 rounded-full" style={{ backgroundColor: dayColor(index) }} />
                יום {index + 1}, {formatDayDate(trip, index)}
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                {formatMinutes(schedule.driveMinutes)} נסיעה, {Math.round(schedule.km)} ק״מ · שקיעה {formatClock(schedule.sunset)}
              </p>
            </div>

            {schedule.warnings.length > 0 ? (
              <ul className="mb-4 space-y-1 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
                {schedule.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            ) : null}

            {index < trip.days.length - 1 ? (
              <label className="mb-3 flex flex-wrap items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
                ישנים בלילה הזה ב
                <select
                  value={(day.lodging ?? trip.base)?.name ?? ""}
                  onChange={(event) => {
                    const options = trip.base ? [trip.base, ...LODGING_AREAS] : LODGING_AREAS;
                    const picked = options.find((area) => area.name === event.target.value) ?? null;
                    // Choosing the trip's main area clears the override, so editing the trip later still applies.
                    updateDay(day.id, (current) => ({ ...current, lodging: picked && picked.name !== trip.base?.name ? picked : null }));
                  }}
                  className="min-h-11 rounded-xl border border-stone-300 bg-white px-2 dark:border-stone-600 dark:bg-stone-900"
                >
                  {trip.base ? null : <option value="">לבחור אזור</option>}
                  {(trip.base && !LODGING_AREAS.some((area) => area.name === trip.base?.name) ? [trip.base, ...LODGING_AREAS] : LODGING_AREAS).map((area) => (
                    <option key={area.name} value={area.name}>
                      {area.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="mb-3 text-sm text-stone-700 dark:text-stone-300">יום אחרון: חוזרים הביתה.</p>
            )}

            <label className="mb-3 flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
              יציאה {schedule.start ? `מ${schedule.start.name}` : ""}
              <input
                type="time"
                value={day.departAt}
                onChange={(event) =>
                  event.target.value && updateDay(day.id, (current) => ({ ...current, departAt: event.target.value }))
                }
                className="min-h-11 rounded-xl border border-stone-300 bg-white px-2 dark:border-stone-600 dark:bg-stone-900"
              />
            </label>

            {day.stops.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-300 p-4 text-sm text-stone-600 dark:border-stone-600 dark:text-stone-400">
                היום עוד פתוח. בחרו מקום במפה, או הוסיפו אחד מהשמורים כאן למטה.
              </p>
            ) : (
              <ol className="space-y-3">
                {day.stops.map((stop, stopIndex) => {
                  const place = places.get(stop.placeId);
                  const times = schedule.stops[stopIndex];
                  const name = place?.name ?? "מקום שכבר לא קיים";
                  return (
                    <li key={stop.id} className="rounded-xl bg-stone-50 p-3 dark:bg-stone-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => place && onShowPlace(place.id)}
                          className="min-h-11 text-start font-bold text-stone-900 underline-offset-4 hover:underline dark:text-stone-50"
                        >
                          {stopIndex + 1}. {name}
                        </button>
                        <span className="text-sm text-stone-600 dark:text-stone-300">
                          {formatClock(times.arrive)} עד {formatClock(times.leave)} · נסיעה {formatMinutes(times.driveMinutes)}
                        </span>
                      </div>
                      <input
                        aria-label={`משימה לילדים ב${name}`}
                        placeholder="משימה לילדים"
                        value={stop.mission}
                        onChange={(event) => updateStop(day.id, stop.id, { mission: event.target.value })}
                        className={`${inputClass} my-2`}
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`כמה זמן ב${name}`}
                          value={stop.minutes}
                          onChange={(event) => updateStop(day.id, stop.id, { minutes: Number(event.target.value) })}
                          className={`${inputClass} !w-auto`}
                        >
                          {[...new Set([...STAY_OPTIONS, stop.minutes])].sort((a, b) => a - b).map((minutes) => (
                            <option key={minutes} value={minutes}>
                              {formatMinutes(minutes)}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label={`העברת ${name} ליום אחר`}
                          value={day.id}
                          onChange={(event) => moveToDay(day, stop, event.target.value)}
                          className={`${inputClass} !w-auto`}
                        >
                          {trip.days.map((option, optionIndex) => (
                            <option key={option.id} value={option.id}>
                              יום {optionIndex + 1}
                            </option>
                          ))}
                        </select>
                        <Button variant="quiet" aria-label={`להקדים את ${name}`} disabled={stopIndex === 0} onClick={() => moveStop(day, stopIndex, stopIndex - 1)}>
                          ↑
                        </Button>
                        <Button variant="quiet" aria-label={`לאחר את ${name}`} disabled={stopIndex === day.stops.length - 1} onClick={() => moveStop(day, stopIndex, stopIndex + 1)}>
                          ↓
                        </Button>
                        <Button
                          variant="quiet"
                          aria-label={`הסרת ${name} מהיום`}
                          onClick={() =>
                            updateDay(day.id, (current) => ({ ...current, stops: current.stops.filter((item) => item.id !== stop.id) }))
                          }
                        >
                          הסרה
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            {savedPlaces.length > 0 ? (
              <select
                aria-label={`הוספת מקום שמור ליום ${index + 1}`}
                value=""
                onChange={(event) => {
                  const place = places.get(event.target.value);
                  if (place) updateDay(day.id, (current) => ({ ...current, stops: [...current.stops, createStop(place, index + current.stops.length)] }));
                }}
                className={`${inputClass} mt-3`}
              >
                <option value="">+ הוספה מהשמורים</option>
                {savedPlaces.map((place) => (
                  <option key={place.id} value={place.id}>
                    {place.name}
                  </option>
                ))}
              </select>
            ) : null}

            <p className="mt-3 text-sm text-stone-700 dark:text-stone-300">
              הגעה משוערת {schedule.end ? `ל${schedule.end.name}` : ""}: {formatClock(schedule.finish)}
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="תוכנית לגשם">
                <textarea
                  rows={2}
                  value={day.rainPlan}
                  onChange={(event) => updateDay(day.id, (current) => ({ ...current, rainPlan: event.target.value }))}
                  className={inputClass}
                />
              </Field>
              <Field label="יומן היום">
                <textarea
                  rows={2}
                  placeholder="מה היה הרגע הכי יפה?"
                  value={day.journal}
                  onChange={(event) => updateDay(day.id, (current) => ({ ...current, journal: event.target.value }))}
                  className={inputClass}
                />
              </Field>
            </div>
          </section>
        );
      })}
    </div>
  );
}
