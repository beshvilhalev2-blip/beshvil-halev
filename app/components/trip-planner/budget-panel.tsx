"use client";

import { cardClass, Field, NumberInput, shekels } from "@/app/components/trip-planner/planner-ui";
import { getPlannedBudget, type PlaceMap } from "@/lib/trip-planner/logic";
import { updateTrip } from "@/lib/trip-planner/storage";
import type { BudgetKey, PlannerTrip } from "@/lib/trip-planner/types";

const LABELS: Record<BudgetKey, string> = {
  entries: "כניסות",
  fuel: "דלק",
  food: "אוכל",
  lodging: "לינה",
  extra: "עוד הוצאות",
};

export default function BudgetPanel({ trip, places }: { trip: PlannerTrip; places: PlaceMap }) {
  const budget = getPlannedBudget(trip, places);
  const actualTotal = Object.values(trip.actual).reduce((sum, value) => sum + value, 0);
  const set = (change: Partial<PlannerTrip>) => updateTrip(trip.id, (current) => ({ ...current, ...change }));
  const left = trip.budgetLimit - budget.total;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
      <section className={cardClass}>
        <h2 className="text-lg font-bold text-stone-900 dark:text-stone-50">תכנון מול מציאות</h2>
        <p className="mb-4 mt-1 text-sm text-stone-600 dark:text-stone-400">
          כניסות, דלק ואוכל מתעדכנים לבד מתוך התוכנית. בטיול ממלאים כמה יצא בפועל.
        </p>
        <table className="w-full text-start text-stone-800 dark:text-stone-100">
          <thead>
            <tr className="text-sm text-stone-600 dark:text-stone-400">
              <th scope="col" className="pb-2 text-start font-semibold">סעיף</th>
              <th scope="col" className="pb-2 text-start font-semibold">מתוכנן</th>
              <th scope="col" className="w-28 pb-2 text-start font-semibold">בפועל</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(LABELS) as BudgetKey[]).map((key) => (
              <tr key={key} className="border-t border-stone-200 dark:border-stone-700">
                <th scope="row" className="py-2 text-start font-semibold">{LABELS[key]}</th>
                <td className="py-2 pe-3">
                  {key === "lodging" || key === "extra" ? (
                    <div className="w-28">
                      <NumberInput
                        label={`${LABELS[key]}, מתוכנן`}
                        value={key === "lodging" ? trip.plannedLodging : trip.plannedExtra}
                        onChange={(value) => set(key === "lodging" ? { plannedLodging: value } : { plannedExtra: value })}
                      />
                    </div>
                  ) : (
                    shekels(budget.planned[key])
                  )}
                </td>
                <td className="py-2">
                  <NumberInput
                    label={`${LABELS[key]}, בפועל`}
                    value={trip.actual[key]}
                    onChange={(value) => set({ actual: { ...trip.actual, [key]: value } })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-stone-400 text-lg font-bold">
              <th scope="row" className="pt-3 text-start">סה״כ</th>
              <td className="pt-3">{shekels(budget.total)}</td>
              <td className="pt-3">{shekels(actualTotal)}</td>
            </tr>
          </tfoot>
        </table>
        {budget.unknownPrices.length > 0 ? (
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
            לא נכלל בסכום, כי המחיר עוד לא ידוע: {budget.unknownPrices.join(", ")}.
          </p>
        ) : null}
      </section>

      <aside className={`${cardClass} space-y-4`}>
        <Field label="כמה רוצים להוציא בסך הכול?">
          <NumberInput value={trip.budgetLimit} onChange={(budgetLimit) => set({ budgetLimit })} />
        </Field>
        {trip.budgetLimit > 0 ? (
          <p role="status" className={`font-semibold ${left < 0 ? "text-red-700 dark:text-red-300" : "text-emerald-800 dark:text-emerald-300"}`}>
            {left < 0 ? `התוכנית חורגת ב-${shekels(-left)}` : `נשארו ${shekels(left)} פנויים`}
          </p>
        ) : null}
        <Field label="עלות דלק לק״מ" hint={`כ-${budget.km} ק״מ בטיול, לפי הערכת מרחק`}>
          <NumberInput step={0.1} value={trip.fuelPerKm} onChange={(fuelPerKm) => set({ fuelPerKm })} />
        </Field>
        {budget.nationalParkCount > 0 ? (
          <div className="space-y-3 border-t border-stone-200 pt-4 dark:border-stone-700">
            <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
              {budget.nationalParkCount === 1 ? "שמורה או גן לאומי אחד" : `${budget.nationalParkCount} שמורות וגנים לאומיים`} בתוכנית, בעלות{" "}
              {shekels(budget.nationalParks)}. בדקו מחיר מנוי{" "}
              <a href="https://www.parks.org.il/" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
                באתר רשות הטבע והגנים
              </a>
              .
            </p>
            <Field label="מחיר המנוי">
              <NumberInput value={trip.passPrice} onChange={(passPrice) => set({ passPrice })} />
            </Field>
            {trip.passPrice > 0 ? (
              <p role="status" className="text-sm font-semibold text-stone-800 dark:text-stone-100">
                {trip.passPrice < budget.nationalParks
                  ? `המנוי חוסך ${shekels(budget.nationalParks - trip.passPrice)} כבר בטיול הזה.`
                  : `בטיול הזה כניסות רגילות זולות ב-${shekels(trip.passPrice - budget.nationalParks)}.`}
              </p>
            ) : null}
          </div>
        ) : null}
      </aside>
    </div>
  );
}
