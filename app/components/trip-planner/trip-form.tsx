"use client";

import { useState } from "react";
import { Button, cardClass, Field, inputClass, NumberInput } from "@/app/components/trip-planner/planner-ui";
import { CITY_POINTS, LODGING_AREAS } from "@/lib/trip-planner/towns";
import { createDay, createTrip } from "@/lib/trip-planner/logic";
import { updatePlanner } from "@/lib/trip-planner/storage";
import type { PlannerPoint, PlannerTrip } from "@/lib/trip-planner/types";

function toInputDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return toInputDate(new Date(year, month - 1, day + days, 12));
}

/** Days from start to end, both included. */
function countDays(start: string, end: string): number {
  const toTime = (date: string) => {
    const [year, month, day] = date.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((toTime(end) - toTime(start)) / 86_400_000) + 1;
}

function TownSelect({
  value,
  onChange,
  points = CITY_POINTS,
  placeholder = "לבחור יישוב",
}: {
  value: PlannerPoint | null;
  onChange: (point: PlannerPoint | null) => void;
  points?: PlannerPoint[];
  placeholder?: string;
}) {
  const options = value && !points.some((town) => town.name === value.name) ? [value, ...points] : points;
  return (
    <select
      value={value?.name ?? ""}
      onChange={(event) => onChange(options.find((town) => town.name === event.target.value) ?? null)}
      className={inputClass}
    >
      <option value="">{placeholder}</option>
      {options.map((town) => (
        <option key={town.name} value={town.name}>
          {town.name}
        </option>
      ))}
    </select>
  );
}

export default function TripForm({ trip, onClose }: { trip: PlannerTrip | null; onClose: () => void }) {
  const [name, setName] = useState(trip?.name ?? "");
  const [startDate, setStartDate] = useState(trip?.startDate ?? toInputDate(new Date()));
  const [endDate, setEndDate] = useState(() => addDays(trip?.startDate ?? toInputDate(new Date()), (trip?.days.length ?? 3) - 1));
  const dayCount = countDays(startDate, endDate);
  const [home, setHome] = useState(trip?.home ?? null);
  const [base, setBase] = useState(trip?.base ?? null);
  const [adults, setAdults] = useState(trip?.adults ?? 2);
  const [kids, setKids] = useState(trip?.kids.join(", ") ?? "");

  const submit = () => {
    const values = {
      name: name.trim() || "הטיול שלנו",
      startDate,
      home,
      base,
      adults,
      kids: kids.split(/[^\d.]+/).filter(Boolean).map(Number),
    };
    if (dayCount < 1) return;
    const count = Math.min(30, dayCount);
    if (trip) {
      const removed = trip.days.slice(count);
      if (removed.some((day) => day.stops.length > 0) && !window.confirm("הימים האחרונים והעצירות שבהם יימחקו. להמשיך?")) return;
      updatePlanner((state) => ({
        ...state,
        trips: state.trips.map((item) =>
          item.id === trip.id
            ? {
                ...item,
                ...values,
                days: Array.from({ length: count }, (_, index) => item.days[index] ?? createDay(index)),
              }
            : item,
        ),
      }));
    } else {
      const created = createTrip({ ...values, dayCount: count });
      updatePlanner((state) => ({ ...state, trips: [...state.trips, created], activeTripId: created.id }));
    }
    onClose();
  };

  return (
    <form
      className={`${cardClass} space-y-4`}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <h2 className="text-xl font-bold text-stone-900 dark:text-stone-50">{trip ? "פרטי הטיול" : "טיול חדש"}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="שם הטיול">
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="חמישה ימים בצפון" className={inputClass} />
        </Field>
        <Field label="יוצאים בתאריך">
          <input
            type="date"
            required
            value={startDate}
            onChange={(event) => {
              const next = event.target.value;
              if (!next) return;
              // Keep the trip length when the start moves.
              setEndDate(addDays(next, Math.max(0, dayCount - 1)));
              setStartDate(next);
            }}
            className={inputClass}
          />
        </Field>
        <Field
          label="חוזרים בתאריך"
          hint={dayCount < 1 ? "תאריך החזרה לפני היציאה" : dayCount > 30 ? "עד 30 ימים בטיול" : dayCount === 1 ? "טיול של יום אחד" : `${dayCount} ימים`}
        >
          <input
            type="date"
            required
            min={startDate}
            max={addDays(startDate, 29)}
            value={endDate}
            onChange={(event) => event.target.value && setEndDate(event.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="יוצאים מ">
          <TownSelect value={home} onChange={setHome} />
        </Field>
        <Field label="אזור הלינה" hint="עוברים אזור באמצע? משנים לכל לילה בלשונית ימים">
          <TownSelect value={base} onChange={setBase} points={LODGING_AREAS} placeholder="לבחור אזור" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="מבוגרים">
            <NumberInput value={adults} onChange={setAdults} />
          </Field>
          <Field label="גילאי הילדים">
            <input value={kids} onChange={(event) => setKids(event.target.value)} placeholder="4, 9" className={inputClass} />
          </Field>
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" variant="primary">
          {trip ? "שמירה" : "יאללה, מתכננים"}
        </Button>
        <Button variant="quiet" onClick={onClose}>
          ביטול
        </Button>
      </div>
    </form>
  );
}
