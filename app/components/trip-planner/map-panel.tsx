"use client";

import { useMemo, useState } from "react";
import PlaceCard, { priceLabel } from "@/app/components/trip-planner/place-card";
import PlannerMap, { type MapMarker, type MapRoute } from "@/app/components/trip-planner/planner-map";
import { Button, cardClass, Field, inputClass, NumberInput } from "@/app/components/trip-planner/planner-ui";
import { getDistanceKm } from "@/lib/geo";
import { dayColor, estimateDrive, formatMinutes } from "@/lib/trip-planner/logic";
import { createCustomPlace } from "@/lib/trip-planner/share";
import { updatePlanner } from "@/lib/trip-planner/storage";
import type { PlannerPlace, PlannerTrait, PlannerTrip } from "@/lib/trip-planner/types";

const COLORS = { visited: "#c98a12", planned: "", saved: "#d1345b", fresh: "#2f7d5b" };

const FILTERS: { id: string; label: string; test: (place: PlannerPlace) => boolean }[] = [
  { id: "free", label: "חינם", test: (place) => place.adultPrice === 0 },
  ...(
    [
      ["water", "מים"],
      ["animals", "חיות"],
      ["adventure", "הרפתקה"],
      ["indoor", "מתאים לגשם"],
      ["picnic", "פיקניק"],
    ] as [PlannerTrait, string][]
  ).map(([trait, label]) => ({ id: trait, label, test: (place: PlannerPlace) => place.traits.includes(trait) })),
];

type Props = {
  places: PlannerPlace[];
  trip: PlannerTrip | null;
  savedIds: string[];
  visited: Record<string, boolean>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
};

export default function MapPanel({ places, trip, savedIds, visited, selectedId, onSelect }: Props) {
  const [region, setRegion] = useState(trip?.base ? "near" : "all");
  const [show, setShow] = useState("all");
  const [active, setActive] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);

  const base = trip?.base ?? null;
  const activeRegion = region === "near" && !base ? "all" : region;
  const regions = [...new Set(places.map((place) => place.region))];
  const isVisited = (place: PlannerPlace) => visited[place.id] ?? place.visitedByDefault;

  const filtered = places.filter((place) => {
    if (activeRegion === "near" ? getDistanceKm(base!, place) > 75 : activeRegion !== "all" && place.region !== activeRegion) return false;
    if (show === "saved" && !savedIds.includes(place.id)) return false;
    if (show === "visited" && !isVisited(place)) return false;
    if (show === "new" && isVisited(place)) return false;
    return active.every((id) => FILTERS.find((filter) => filter.id === id)?.test(place));
  });
  if (base) filtered.sort((a, b) => getDistanceKm(base, a) - getDistanceKm(base, b));

  const planned = new Map<string, number>();
  trip?.days.forEach((day, index) => day.stops.forEach((stop) => planned.has(stop.placeId) || planned.set(stop.placeId, index)));

  const selected = places.find((place) => place.id === selectedId) ?? null;
  // Places in the plan, and the open one, stay on the map whatever the filters say.
  const onMap = [...filtered, ...places.filter((place) => !filtered.includes(place) && (planned.has(place.id) || place.id === selectedId))];

  const markers: MapMarker[] = onMap.map((place) => {
    const dayIndex = planned.get(place.id);
    const been = isVisited(place);
    const saved = savedIds.includes(place.id);
    const base = { id: place.id, name: place.name, lat: place.lat, lng: place.lng };
    if (dayIndex !== undefined) return { ...base, color: dayColor(dayIndex), symbol: String(dayIndex + 1), large: true, status: `יום ${dayIndex + 1}` };
    if (saved) return { ...base, color: COLORS.saved, symbol: "♥", large: true, status: "שמור" };
    return { ...base, color: been ? COLORS.visited : COLORS.fresh, symbol: "", large: false, status: been ? "כבר היינו" : "עוד לא היינו" };
  });

  const routes = useMemo<MapRoute[]>(() => {
    if (!trip) return [];
    const byId = new Map(places.map((place) => [place.id, place]));
    return trip.days.flatMap((day, index) => {
      const stops = day.stops.flatMap((stop) => byId.get(stop.placeId) ?? []);
      if (stops.length === 0) return [];
      const start = index === 0 ? (trip.home ?? trip.base) : trip.base;
      const end = index === trip.days.length - 1 ? (trip.home ?? trip.base) : trip.base;
      return [{ color: dayColor(index), points: [...(start ? [start] : []), ...stops, ...(end ? [end] : [])] }];
    });
  }, [trip, places]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="אזור" value={activeRegion} onChange={(event) => setRegion(event.target.value)} className={`${inputClass} !w-auto`}>
          <option value="all">כל הארץ</option>
          {base ? <option value="near">סביב {base.name}</option> : null}
          {regions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select aria-label="אילו מקומות להציג" value={show} onChange={(event) => setShow(event.target.value)} className={`${inputClass} !w-auto`}>
          <option value="all">כל המקומות</option>
          <option value="saved">השמורים שלי</option>
          <option value="visited">כבר היינו</option>
          <option value="new">עוד לא היינו</option>
        </select>
        <div className="-mx-4 flex w-screen gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:p-0">
        {FILTERS.map((filter) => {
          const on = active.includes(filter.id);
          return (
            <Button
              key={filter.id}
              variant={on ? "primary" : "secondary"}
              aria-pressed={on}
              className="shrink-0"
              onClick={() => setActive(on ? active.filter((id) => id !== filter.id) : [...active, filter.id])}
            >
              {filter.label}
            </Button>
          );
        })}
        <Button className="shrink-0" onClick={() => setAdding(!adding)} aria-expanded={adding}>
          + מקום משלי
        </Button>
        </div>
      </div>

      {adding ? (
        <AddPlace
          onDone={(id) => {
            setAdding(false);
            if (id) onSelect(id);
          }}
        />
      ) : null}

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_380px]">
        <div>
          <PlannerMap
            markers={markers}
            routes={routes}
            base={base}
            selectedId={selectedId}
            fitKey={activeRegion}
            onSelect={onSelect}
          />
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-700 dark:text-stone-300">
            {[
              [COLORS.visited, "כבר היינו"],
              [COLORS.fresh, "עוד לא היינו"],
              [COLORS.saved, "שמור"],
            ].map(([color, label]) => (
              <li key={label} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="size-3 rounded-full" style={{ backgroundColor: color }} />
                {label}
              </li>
            ))}
            {trip ? <li>מספר: היום בתוכנית. הקו מראה סדר, לא מסלול נסיעה.</li> : null}
          </ul>
        </div>

        {selected ? (
          <PlaceCard
            key={selected.id}
            place={selected}
            trip={trip}
            allPlaces={places}
            saved={savedIds.includes(selected.id)}
            visited={isVisited(selected)}
            onSelect={onSelect}
          />
        ) : (
          <section className={`${cardClass} lg:max-h-[640px] lg:overflow-y-auto`}>
            <h2 className="mb-2 font-bold text-stone-900 dark:text-stone-50">
              {filtered.length === 1 ? "מקום אחד" : `${filtered.length} מקומות`}
            </h2>
            {filtered.length === 0 ? (
              <p className="text-sm text-stone-600 dark:text-stone-400">אין מקום שמתאים לכל הסינונים. נסו להסיר אחד.</p>
            ) : null}
            <ul className="divide-y divide-stone-200 dark:divide-stone-700">
              {filtered.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(place.id)}
                    className="min-h-14 w-full py-2 text-start hover:bg-stone-50 dark:hover:bg-stone-800"
                  >
                    <span className="block font-semibold text-stone-900 dark:text-stone-50">
                      {savedIds.includes(place.id) ? "♥ " : ""}
                      {place.name}
                    </span>
                    <span className="block text-sm text-stone-600 dark:text-stone-400">
                      {priceLabel(place, trip)}
                      {base ? ` · ${formatMinutes(estimateDrive(base, place).minutes)} נסיעה` : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function AddPlace({ onDone }: { onDone: (id: string | null) => void }) {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [price, setPrice] = useState(0);
  const [error, setError] = useState("");

  const submit = () => {
    // Accepts "32.5, 35.4" as copied from Google Maps, or a full link that contains the coordinates.
    const match = location.match(/(-?\d{2}\.\d+)\s*(?:,|%2C)\s*(-?\d{2}\.\d+)/i);
    if (!match) {
      setError("לא מצאנו מיקום. ב-Google Maps לחצו לחיצה ארוכה על המקום והעתיקו את שני המספרים שמופיעים.");
      return;
    }
    const place = createCustomPlace({ name: name.trim(), lat: Number(match[1]), lng: Number(match[2]) }, { price });
    if (place.lat < 29 || place.lat > 34 || place.lng < 34 || place.lng > 36) {
      setError("המיקום הזה לא נראה בישראל. בדקו את המספרים.");
      return;
    }
    updatePlanner((state) => ({ ...state, customPlaces: [...state.customPlaces, place] }));
    onDone(place.id);
  };

  return (
    <form
      className={`${cardClass} space-y-3`}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_140px]">
        <Field label="שם המקום">
          <input required value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
        </Field>
        <Field label="מיקום מ-Google Maps">
          <input required dir="ltr" placeholder="32.7052, 35.5895" value={location} onChange={(event) => setLocation(event.target.value)} className={inputClass} />
        </Field>
        <Field label="כניסה לאדם">
          <NumberInput value={price} onChange={setPrice} />
        </Field>
      </div>
      {error ? (
        <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button type="submit" variant="primary">
          הוספה למפה
        </Button>
        <Button variant="quiet" onClick={() => onDone(null)}>
          ביטול
        </Button>
      </div>
    </form>
  );
}
