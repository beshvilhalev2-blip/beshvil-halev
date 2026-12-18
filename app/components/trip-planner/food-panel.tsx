"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, cardClass, inputClass, NumberInput } from "@/app/components/trip-planner/planner-ui";
import { formatDayDate, newId } from "@/lib/trip-planner/logic";
import { updateTrip } from "@/lib/trip-planner/storage";
import type { MealKey, MealKind, PlannerMeal, PlannerTrip } from "@/lib/trip-planner/types";

export const MEAL_LABELS: Record<MealKey, string> = { breakfast: "בוקר", lunch: "צהריים", dinner: "ערב" };
export const MEAL_KIND_LABELS: Record<MealKind, string> = {
  home: "בבית",
  picnic: "פיקניק",
  cooking: "בישול שטח",
  restaurant: "מסעדה",
};

const PICNIC_BASICS = ["מים", "לחם או פיתות", "ממרחים וגבינות", "ירקות חתוכים", "פירות", "חטיפים לדרך", "מגבונים ושקית אשפה"];

export default function FoodPanel({ trip }: { trip: PlannerTrip }) {
  const [item, setItem] = useState("");

  const updateMeal = (dayId: string, key: MealKey, change: Partial<PlannerMeal>) =>
    updateTrip(trip.id, (current) => ({
      ...current,
      days: current.days.map((day) =>
        day.id === dayId ? { ...day, meals: { ...day.meals, [key]: { ...day.meals[key], ...change } } } : day,
      ),
    }));

  const addItems = (texts: string[]) =>
    updateTrip(trip.id, (current) => {
      const existing = new Set(current.shopping.map((entry) => entry.text));
      return {
        ...current,
        shopping: [
          ...current.shopping,
          ...texts.filter((text) => !existing.has(text)).map((text) => ({ id: newId(), text, done: false })),
        ],
      };
    });

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <section className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}><div><h2 className="font-bold text-stone-900 dark:text-stone-50">מה מבשלים בטיול?</h2><p className="text-sm text-stone-600 dark:text-stone-400">רעיונות למשפחה, פיקניקים ומתכונים קלים.</p></div><Link href="/cooking" className="min-h-11 rounded-xl bg-emerald-900 px-4 py-3 text-sm font-semibold text-white">למתכונים בשטח</Link></section>
        {trip.days.map((day, index) => (
          <section key={day.id} className={cardClass}>
            <h2 className="mb-3 text-lg font-bold text-stone-900 dark:text-stone-50">
              יום {index + 1}, {formatDayDate(trip, index)}
            </h2>
            <div className="space-y-3">
              {(Object.keys(MEAL_LABELS) as MealKey[]).map((key) => {
                const label = `ארוחת ${MEAL_LABELS[key]}, יום ${index + 1}`;
                return (
                  <div key={key} className="grid grid-cols-[1fr_96px] gap-2 sm:grid-cols-[64px_140px_1fr_96px] sm:items-center">
                    <span className="col-span-2 text-sm font-semibold text-stone-700 dark:text-stone-200 sm:col-span-1">
                      {MEAL_LABELS[key]}
                    </span>
                    <select
                      aria-label={`סוג ${label}`}
                      value={day.meals[key].kind}
                      onChange={(event) => updateMeal(day.id, key, { kind: event.target.value as MealKind })}
                      className={inputClass}
                    >
                      {Object.entries(MEAL_KIND_LABELS).map(([kind, text]) => (
                        <option key={kind} value={kind}>
                          {text}
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label={`מה אוכלים, ${label}`}
                      placeholder="מה אוכלים?"
                      value={day.meals[key].text}
                      onChange={(event) => updateMeal(day.id, key, { text: event.target.value })}
                      className={`${inputClass} order-last col-span-2 sm:order-none sm:col-span-1`}
                    />
                    <NumberInput
                      label={`עלות בשקלים, ${label}`}
                      value={day.meals[key].cost}
                      onChange={(cost) => updateMeal(day.id, key, { cost })}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <aside className={`${cardClass} space-y-4`}>
        <h2 className="text-lg font-bold text-stone-900 dark:text-stone-50">רשימת קניות</h2>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (item.trim()) addItems([item.trim()]);
            setItem("");
          }}
        >
          <input aria-label="פריט לקנייה" value={item} onChange={(event) => setItem(event.target.value)} className={inputClass} />
          <Button type="submit" variant="primary">
            הוספה
          </Button>
        </form>
        <ul>
          {trip.shopping.map((entry) => (
            <li key={entry.id} className="flex items-center justify-between gap-2">
              <label className={`flex min-h-11 flex-1 items-center gap-3 ${entry.done ? "text-stone-400 line-through" : "text-stone-800 dark:text-stone-100"}`}>
                <input
                  type="checkbox"
                  checked={entry.done}
                  className="size-5 accent-emerald-800"
                  onChange={() =>
                    updateTrip(trip.id, (current) => ({
                      ...current,
                      shopping: current.shopping.map((other) => (other.id === entry.id ? { ...other, done: !other.done } : other)),
                    }))
                  }
                />
                {entry.text}
              </label>
              <Button
                variant="quiet"
                aria-label={`מחיקת ${entry.text}`}
                onClick={() =>
                  updateTrip(trip.id, (current) => ({ ...current, shopping: current.shopping.filter((other) => other.id !== entry.id) }))
                }
              >
                ✕
              </Button>
            </li>
          ))}
        </ul>
        <Button className="w-full" onClick={() => addItems(PICNIC_BASICS)}>
          הוספת בסיס לפיקניק
        </Button>
        <Link href="/gear" className="block text-sm font-semibold text-emerald-800 underline underline-offset-4 dark:text-emerald-300">
          לרשימת הציוד של בשביל הלב
        </Link>
      </aside>
    </div>
  );
}
