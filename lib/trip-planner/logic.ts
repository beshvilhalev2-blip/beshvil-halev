import { getDistanceKm, type GeoPoint } from "@/lib/geo";
import type {
  BudgetKey,
  PlannerDay,
  PlannerPlace,
  PlannerPoint,
  PlannerTrip,
} from "@/lib/trip-planner/types";

export const DAY_COLORS = ["#b45309", "#0f766e", "#7c3aed", "#be123c", "#1d4ed8", "#4d7c0f", "#a21caf"];
const LUNCH_MINUTES = 45;

export type PlaceMap = Map<string, PlannerPlace>;

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function dayColor(index: number): string {
  return DAY_COLORS[index % DAY_COLORS.length];
}

export function formatMinutes(total: number): string {
  const rounded = Math.round(total);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  return hours === 0 ? `${minutes} דק׳` : `${hours}:${String(minutes).padStart(2, "0")} שע׳`;
}

export function formatClock(total: number): string {
  const rounded = Math.round(total / 5) * 5;
  return `${String(Math.floor(rounded / 60) % 24).padStart(2, "0")}:${String(rounded % 60).padStart(2, "0")}`;
}

export function parseClock(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return Number.isFinite(hours) && Number.isFinite(minutes) ? hours * 60 + minutes : 9 * 60;
}

/** Lodging for the night after day `index`; falls back to the trip's main area. */
export function getNightLodging(trip: PlannerTrip, index: number): PlannerPoint | null {
  return trip.days[index]?.lodging ?? trip.base;
}

/** Where a day starts and ends: home on the first and last day, else the night's lodging. */
export function getDayEnds(trip: PlannerTrip, index: number): { start: PlannerPoint | null; end: PlannerPoint | null } {
  const isFirst = index === 0;
  const isLast = index === trip.days.length - 1;
  const lastNight = getNightLodging(trip, Math.max(0, index - 1));
  const start = isFirst ? trip.home ?? getNightLodging(trip, 0) : getNightLodging(trip, index - 1) ?? trip.home;
  const end = isLast ? trip.home ?? lastNight : getNightLodging(trip, index) ?? trip.home;
  return { start, end };
}

/** Every distinct lodging point in the trip, for the map. */
export function getTripLodgings(trip: PlannerTrip): PlannerPoint[] {
  const seen = new Map<string, PlannerPoint>();
  trip.days.slice(0, -1).forEach((_, index) => {
    const point = getNightLodging(trip, index);
    if (point && !seen.has(point.name)) seen.set(point.name, point);
  });
  if (seen.size === 0 && trip.base) seen.set(trip.base.name, trip.base);
  return [...seen.values()];
}

export function getDayDate(trip: PlannerTrip, index: number): Date {
  const [year, month, day] = trip.startDate.split("-").map(Number);
  return new Date(year, month - 1, day + index, 12);
}

export function formatDayDate(trip: PlannerTrip, index: number): string {
  return getDayDate(trip, index).toLocaleDateString("he-IL", {
    weekday: "long",
    day: "numeric",
    month: "numeric",
  });
}

/** Road distance is estimated from the straight line; no routing service is called. */
export function estimateDrive(from: GeoPoint, to: GeoPoint): { km: number; minutes: number } {
  const km = getDistanceKm(from, to) * 1.35;
  const speed = km < 12 ? 40 : km < 45 ? 55 : 68;
  return { km, minutes: km < 0.3 ? 0 : (km / speed) * 60 + 4 };
}

/** Sunset in Israel, minutes after midnight in local standard or daylight time. */
export function getSunsetMinutes(date: Date, point: GeoPoint): number {
  const start = new Date(date.getFullYear(), 0, 0, 12);
  const dayOfYear = Math.round((date.getTime() - start.getTime()) / 86_400_000);
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const equation =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const declination =
    0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma);
  const latitude = (point.lat * Math.PI) / 180;
  const hourAngle = Math.acos(
    Math.cos((90.833 * Math.PI) / 180) / (Math.cos(latitude) * Math.cos(declination)) -
      Math.tan(latitude) * Math.tan(declination),
  );
  const utc = 720 - 4 * point.lng - equation + (hourAngle * 180 * 4) / Math.PI;
  const israelHour = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", hourCycle: "h23" })
      .format(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12)),
  );
  return utc + (israelHour - 12) * 60;
}

export type DaySchedule = {
  start: PlannerPoint | null;
  end: PlannerPoint | null;
  stops: { arrive: number; leave: number; driveMinutes: number }[];
  finish: number;
  km: number;
  driveMinutes: number;
  sunset: number;
  warnings: string[];
};

export function getDaySchedule(trip: PlannerTrip, index: number, places: PlaceMap): DaySchedule {
  const day = trip.days[index];
  const { start, end } = getDayEnds(trip, index);
  const result: DaySchedule = {
    start, end, stops: [], finish: 0, km: 0, driveMinutes: 0, sunset: 0, warnings: [],
  };

  let clock = parseClock(day.departAt);
  let here: GeoPoint | null = start;
  let hadLunch = false;
  let lastStop: GeoPoint | null = null;

  const driveTo = (target: GeoPoint) => {
    const drive = here ? estimateDrive(here, target) : { km: 0, minutes: 0 };
    result.km += drive.km;
    result.driveMinutes += drive.minutes;
    clock += drive.minutes;
    here = target;
    return drive.minutes;
  };

  for (const stop of day.stops) {
    const place = places.get(stop.placeId);
    if (!place) {
      result.stops.push({ arrive: clock, leave: clock, driveMinutes: 0 });
      continue;
    }
    const driveMinutes = driveTo(place);
    const arrive = clock;
    clock += stop.minutes;
    if (!hadLunch && clock >= 12 * 60) {
      clock += LUNCH_MINUTES;
      hadLunch = true;
    }
    lastStop = place;
    result.stops.push({ arrive, leave: clock, driveMinutes });
    if (place.nationalPark && arrive > 15 * 60) {
      result.warnings.push(`ההגעה אל ${place.name} אחרי 15:00. בחורף הכניסה לשמורות וגנים לאומיים נסגרת מוקדם.`);
    }
    if (place.closed) result.warnings.push(`${place.name}: ${place.note ?? "המקום סגור"}`);
  }

  const daylightPoint = lastStop ?? trip.base ?? trip.home ?? { lat: 32, lng: 35 };
  result.sunset = getSunsetMinutes(getDayDate(trip, index), daylightPoint);
  if (lastStop && clock > result.sunset) {
    result.warnings.push("העצירה האחרונה מסתיימת אחרי השקיעה. כדאי לצאת מוקדם יותר או לקצר.");
  }
  if (end) driveTo(end);
  result.finish = clock;

  if (day.stops.length > trip.stopsPerDay) result.warnings.push("יש היום יותר עצירות מהקצב שבחרתם.");
  if (result.driveMinutes > 180) result.warnings.push("יותר משלוש שעות נסיעה ביום. הרבה לילדים.");
  return result;
}

export function getEntryCost(place: PlannerPlace, trip: PlannerTrip): number | null {
  if (place.adultPrice === null || place.childPrice === null) return null;
  const payingKids = trip.kids.filter((age) => age >= 3).length;
  return place.adultPrice * trip.adults + place.childPrice * payingKids;
}

export function getPlannedBudget(trip: PlannerTrip, places: PlaceMap) {
  let entries = 0;
  let nationalParks = 0;
  let nationalParkCount = 0;
  let km = 0;
  const unknownPrices: string[] = [];
  trip.days.forEach((day, index) => {
    km += getDaySchedule(trip, index, places).km;
    for (const stop of day.stops) {
      const place = places.get(stop.placeId);
      if (!place) continue;
      const cost = getEntryCost(place, trip);
      if (cost === null) {
        unknownPrices.push(place.name);
        continue;
      }
      entries += cost;
      if (place.nationalPark && cost > 0) {
        nationalParks += cost;
        nationalParkCount += 1;
      }
    }
  });
  const planned: Record<BudgetKey, number> = {
    entries,
    fuel: Math.round(km * trip.fuelPerKm),
    food: trip.days.reduce((sum, day) => sum + Object.values(day.meals).reduce((n, meal) => n + meal.cost, 0), 0),
    lodging: trip.plannedLodging,
    extra: trip.plannedExtra,
  };
  return {
    planned,
    total: Object.values(planned).reduce((sum, value) => sum + value, 0),
    km: Math.round(km),
    nationalParks,
    nationalParkCount,
    unknownPrices,
  };
}

const MISSIONS: Record<string, string[]> = {
  animals: ["לספור כמה מינים שונים של חיות ראינו", "לחקות קול של חיה אחת ולתת לאחרים לנחש"],
  adventure: ["למצוא את הנקודה הכי גבוהה ולצלם ממנה", "לדמיין מי גר או עבר כאן פעם ולספר סיפור"],
  water: ["למצוא שלוש אבנים בצבעים שונים", "להשיט עלה ולראות לאן הוא מגיע"],
  indoor: ["לבחור מוצג אחד ולהסביר אותו לשאר המשפחה"],
  other: ["למצוא משהו בצורת לב", "לעצום עיניים לדקה ולספור צלילים"],
};

export function suggestMission(place: PlannerPlace, seed: number): string {
  const key = ["animals", "adventure", "indoor", "water"].find((trait) =>
    (place.traits as string[]).includes(trait),
  );
  const list = MISSIONS[key ?? "other"];
  return list[seed % list.length];
}

export function createDay(index: number): PlannerDay {
  return {
    id: newId(),
    departAt: index === 0 ? "09:30" : "09:00",
    stops: [],
    meals: {
      breakfast: { kind: "home", text: "", cost: 0 },
      lunch: { kind: "picnic", text: "", cost: 0 },
      dinner: { kind: "home", text: "", cost: 0 },
    },
    rainPlan: "",
    journal: "",
  };
}

export function createTrip(input: Pick<PlannerTrip, "name" | "startDate" | "home" | "base" | "adults" | "kids"> & { dayCount: number }): PlannerTrip {
  const { dayCount, ...rest } = input;
  return {
    ...rest,
    id: newId(),
    stopsPerDay: 2,
    days: Array.from({ length: dayCount }, (_, index) => createDay(index)),
    budgetLimit: 0,
    plannedLodging: 0,
    plannedExtra: 0,
    fuelPerKm: 0.7,
    passPrice: 0,
    actual: { entries: 0, fuel: 0, food: 0, lodging: 0, extra: 0 },
    shopping: [],
  };
}

export function createStop(place: PlannerPlace, seed: number) {
  return { id: newId(), placeId: place.id, minutes: place.minutes, mission: suggestMission(place, seed), done: false };
}

/**
 * Adds the chosen places to the days: places on the way go to the first and last
 * day, the rest are grouped by direction from the base so each day stays in one area.
 */
export function arrangeTrip(trip: PlannerTrip, chosen: PlannerPlace[], places: PlaceMap): PlannerTrip {
  const used = new Set(trip.days.flatMap((day) => day.stops.map((stop) => stop.placeId)));
  const base = trip.base ?? trip.home;
  if (!base) return trip;
  let pool = chosen.filter((place) => !used.has(place.id) && !place.closed);
  const days = trip.days.map((day) => ({ ...day, stops: [...day.stops] }));
  const hasRoom = (index: number) => days[index].stops.length < trip.stopsPerDay;
  const put = (index: number, place: PlannerPlace) => {
    days[index].stops.push(createStop(place, index + days[index].stops.length));
    pool = pool.filter((item) => item.id !== place.id);
  };

  const home = trip.home;
  // Hearts cover the whole country; only places near one of the nights belong in this trip.
  const lodgings = getTripLodgings(trip);
  const anchors = lodgings.length > 0 ? lodgings : [base];
  pool = pool.filter((place) => anchors.some((point) => getDistanceKm(point, place) < 90));
  if (home && days.length > 1) {
    const detour = (place: PlannerPlace) =>
      getDistanceKm(home, place) + getDistanceKm(place, base) - getDistanceKm(home, base);
    for (const index of [0, days.length - 1]) {
      const onTheWay = pool.filter((place) => detour(place) < 20).sort((a, b) => detour(a) - detour(b))[0];
      if (onTheWay && hasRoom(index) && days[index].stops.length === 0) put(index, onTheWay);
    }
  }

  const angle = (place: PlannerPlace) => Math.atan2(place.lat - base.lat, place.lng - base.lng);
  const order = days.length > 2 ? [...days.keys()].slice(1, -1) : [...days.keys()];
  for (const index of [...order, ...[...days.keys()].filter((i) => !order.includes(i))]) {
    while (hasRoom(index) && pool.length > 0) {
      const first = places.get(days[index].stops[0]?.placeId ?? "");
      // A day without stops starts near where the family sleeps that night.
      const dayBase = getNightLodging(trip, Math.min(index, days.length - 2)) ?? base;
      const near = pool.filter((place) => getDistanceKm(place, dayBase) < 45);
      const next = first
        ? pool.filter((place) => getDistanceKm(place, first) < 30).sort((a, b) => getDistanceKm(a, first) - getDistanceKm(b, first))[0]
        : dayBase === base
          ? [...pool].sort((a, b) => angle(b) - angle(a))[0]
          : [...near].sort((a, b) => getDistanceKm(a, dayBase) - getDistanceKm(b, dayBase))[0];
      if (!next) break;
      put(index, next);
    }
  }
  return { ...trip, days };
}
