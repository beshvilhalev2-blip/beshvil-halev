import { createDay, createTrip, newId } from "@/lib/trip-planner/logic";
import type { PlannerPlace, PlannerPoint, PlannerTrip } from "@/lib/trip-planner/types";

/** The trip travels in the URL fragment, which browsers do not send to the server. */
export const SHARE_PREFIX = "#trip=";

export type SharedTrip = { trip: PlannerTrip; places: PlannerPlace[]; saved: string[] };

async function pipe(bytes: Uint8Array<ArrayBuffer>, transform: CompressionStream | DecompressionStream) {
  const stream = new Blob([bytes]).stream().pipeThrough(transform);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function encodeTrip(shared: SharedTrip): Promise<string> {
  const bytes = await pipe(new TextEncoder().encode(JSON.stringify(shared)), new CompressionStream("deflate-raw"));
  let binary = "";
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return SHARE_PREFIX + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown) => (typeof value === "string" ? value.slice(0, 2000) : "");
const amount = (value: unknown) => (typeof value === "number" && value >= 0 && value < 1e6 ? value : 0);
const list = (value: unknown) => (Array.isArray(value) ? value.filter(isObject).slice(0, 200) : []);

function point(value: unknown): PlannerPoint | null {
  if (!isObject(value) || typeof value.lat !== "number" || typeof value.lng !== "number") return null;
  return { name: text(value.name), lat: value.lat, lng: value.lng };
}

/** Links can come from anyone, so every field is rebuilt rather than trusted. */
export async function decodeTrip(hash: string): Promise<SharedTrip | null> {
  try {
    const binary = atob(hash.slice(SHARE_PREFIX.length).replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const raw: unknown = JSON.parse(new TextDecoder().decode(await pipe(bytes, new DecompressionStream("deflate-raw"))));
    if (!isObject(raw) || !isObject(raw.trip)) return null;
    const source = raw.trip;
    const days = list(source.days).slice(0, 30);
    if (days.length === 0 || !/^\d{4}-\d{2}-\d{2}$/.test(text(source.startDate))) return null;

    const trip = createTrip({
      name: text(source.name) || "טיול",
      startDate: text(source.startDate),
      home: point(source.home),
      base: point(source.base),
      adults: amount(source.adults),
      kids: Array.isArray(source.kids) ? source.kids.map(amount).slice(0, 12) : [],
      dayCount: 0,
    });
    trip.id = text(source.id) || trip.id;
    trip.stopsPerDay = amount(source.stopsPerDay) || 2;
    trip.budgetLimit = amount(source.budgetLimit);
    trip.plannedLodging = amount(source.plannedLodging);
    trip.plannedExtra = amount(source.plannedExtra);
    trip.fuelPerKm = amount(source.fuelPerKm);
    trip.passPrice = amount(source.passPrice);
    const actual = isObject(source.actual) ? source.actual : {};
    for (const key of Object.keys(trip.actual) as (keyof typeof trip.actual)[]) trip.actual[key] = amount(actual[key]);
    trip.shopping = list(source.shopping).map((item) => ({ id: newId(), text: text(item.text), done: item.done === true }));
    trip.days = days.map((item, index) => {
      const day = createDay(index);
      const meals = isObject(item.meals) ? item.meals : {};
      for (const key of ["breakfast", "lunch", "dinner"] as const) {
        const meal = meals[key];
        if (!isObject(meal)) continue;
        const kind = (["home", "picnic", "cooking", "restaurant"] as const).find((option) => option === meal.kind);
        day.meals[key] = { kind: kind ?? "home", text: text(meal.text), cost: amount(meal.cost) };
      }
      return {
        ...day,
        departAt: /^\d{2}:\d{2}$/.test(text(item.departAt)) ? text(item.departAt) : day.departAt,
        rainPlan: text(item.rainPlan),
        lodging: point(item.lodging),
        journal: text(item.journal),
        stops: list(item.stops).map((stop) => ({
          id: newId(),
          placeId: text(stop.placeId),
          minutes: amount(stop.minutes) || 90,
          mission: text(stop.mission),
          done: stop.done === true,
        })),
      };
    });

    const places = list(raw.places).flatMap((item) => {
      const location = point(item);
      const id = text(item.id);
      return location && id.startsWith("my-") ? [createCustomPlace(location, { id, price: amount(item.adultPrice) })] : [];
    });
    const saved = Array.isArray(raw.saved) ? raw.saved.map(text).filter(Boolean).slice(0, 300) : [];
    return { trip, places, saved };
  } catch {
    return null;
  }
}

export function createCustomPlace(location: PlannerPoint, options: { id?: string; price: number }): PlannerPlace {
  return {
    ...location,
    id: options.id ?? `my-${newId()}`,
    region: "שלי",
    kind: "מקום שהוספתי",
    visitedByDefault: false,
    adultPrice: options.price,
    childPrice: options.price,
    priceEstimated: false,
    nationalPark: false,
    minutes: 90,
    traits: [],
    closed: false,
    custom: true,
  };
}
