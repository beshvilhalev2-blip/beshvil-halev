import { getSiteVisibleTrips, type Trip } from "@/data/trips";
import type { PlannerPlace, PlannerTrait } from "@/lib/trip-planner/types";

const ANIMAL_SLUGS = new Set([
  "gmvn-hchvlh",
  "lgt-bchyvt",
  "gn-hchyvt-htnky",
  "kvvryvm-yshrl",
  "yzh-pzyzh",
  "mshk-bgbh-gdrh",
  "mdbryvm",
  "nchl-lksndr",
  "shmvrt-tb-gml",
]);

const ADVENTURE_SLUGS = new Set([
  "shmvrt-tb-bnys",
  "rvb-rvy",
  "rsh-hnkrh",
  "chrmvn",
  "klchym-vmbvkym",
  "byt-gvbryn",
  "btrvnvt-rvchmh",
  "nchl-dvd",
  "tl-pk",
  "gn-lvmy-mgdl-tzdk",
  "nchl-hkybvtzym",
]);

const INDOOR_SLUGS = new Set(["kvvryvm-yshrl", "mvzyvn-hyldym-chvlvn"]);

/** Public places that do not have a trip page yet. Prices are left empty until verified. */
const EXTRA_PLACES: PlannerPlace[] = [
  extra("x-gan-garoo", "גן גורו", 32.5075, 35.447, "חיות", 120, ["animals"], "קנגורו וציפורים בניר דוד, ליד נחל האסי.", "כדאי לאמת שעות ומחיר לפני שמגיעים."),
  extra("x-beit-alon", "בית יגאל אלון", 32.8444, 35.5252, "מוזיאון", 90, ["indoor"], "הסירה העתיקה מהכנרת ותצוגות למשפחות. חלופה טובה לגשם.", "כדאי לאמת שעות ומחיר לפני שמגיעים."),
  extra("x-beit-shean", "גן לאומי בית שאן", 32.5075, 35.5023, "עתיקות", 120, ["adventure"], "עיר רומית שלמה להסתובב בה: תיאטרון, עמודים ורחובות.", "כדאי להזמין מקום ולאמת מחיר באתר רשות הטבע והגנים.", true),
  extra("x-belvoir", "כוכב הירדן", 32.5956, 35.5215, "מבצר", 90, ["adventure"], "מבצר צלבני עם תצפית לעמק הירדן.", "כדאי להזמין מקום ולאמת מחיר באתר רשות הטבע והגנים.", true),
  extra("x-naharayim", "נהריים בגשר", 32.6231, 35.5634, "היסטוריה", 90, ["indoor"], "החצר הישנה והגשרים העתיקים על הירדן.", "כדאי לתאם ולאמת שעות מראש."),
  extra("x-katzrin", "קצרין העתיקה", 32.9885, 35.7045, "עתיקות", 90, ["adventure"], "כפר עתיק משוחזר בגולן.", "כדאי לאמת שעות ומחיר לפני שמגיעים."),
];

function extra(
  id: string,
  name: string,
  lat: number,
  lng: number,
  kind: string,
  minutes: number,
  traits: PlannerTrait[],
  summary: string,
  note: string,
  nationalPark = false,
): PlannerPlace {
  return {
    id, name, lat, lng, kind, minutes, traits, summary, note, nationalPark,
    region: "צפון",
    visitedByDefault: false,
    adultPrice: null,
    childPrice: null,
    priceEstimated: true,
    closed: false,
  };
}

function firstNumber(text: string, pattern: RegExp): number | null {
  const match = text.match(pattern);
  return match ? Number(match[1]) : null;
}

function getPrices(trip: Trip) {
  const entry = trip.cost.find((item) => item.label.startsWith("כניסה"))?.value ?? "";
  const adult = firstNumber(entry, /₪\s?(\d+)\s*ל?(?:מבוגר|אורח)/);

  if (adult !== null) {
    const child = firstNumber(entry, /₪\s?(\d+)\s*ל?ילד/);
    return { adultPrice: adult, childPrice: child ?? adult, priceEstimated: child === null && !entry.includes("אורח") };
  }

  if (/חינם|ללא תשלום|ללא עלות|חופשית/.test(entry)) {
    return { adultPrice: 0, childPrice: 0, priceEstimated: false };
  }

  const estimate = trip.matcher?.estimatedCostNis;
  if (typeof estimate === "number" && estimate > 0) {
    return { adultPrice: estimate, childPrice: estimate, priceEstimated: true };
  }

  return { adultPrice: null, childPrice: null, priceEstimated: true };
}

function getMinutes(trip: Trip): number {
  const text = trip.cost.find((item) => item.label.startsWith("משך"))?.value ?? "";
  if (/^\s*(30|20|כמה דקות|עצירה|חצי שעה)/.test(text)) return 45;
  if (/^\s*(חצי יום|2-4|שעתיים עד יום)/.test(text)) return 180;
  if (/^\s*(2-3|שעתיים|כשעתיים)/.test(text)) return 120;
  if (/^\s*כשעה\s*$/.test(text)) return 60;
  return 90;
}

function toPlannerPlace(trip: Trip): PlannerPlace | null {
  if (!trip.location) return null;

  const traits: PlannerTrait[] = [];
  const activities: string[] = trip.matcher?.activities ?? [];
  if (activities.includes("water")) traits.push("water");
  if (activities.includes("picnic")) traits.push("picnic");
  if (ANIMAL_SLUGS.has(trip.slug)) traits.push("animals");
  if (ADVENTURE_SLUGS.has(trip.slug)) traits.push("adventure");
  if (INDOOR_SLUGS.has(trip.slug)) traits.push("indoor");

  return {
    id: trip.slug,
    name: trip.title,
    lat: trip.location.lat,
    lng: trip.location.lng,
    region: trip.region,
    kind: trip.category,
    href: `/trips/${trip.slug}`,
    image: trip.heroImage,
    summary: trip.subtitle,
    wazeUrl: trip.location.wazeUrl ?? trip.wazeUrl,
    visitedByDefault: trip.visitedByMilana === true,
    ...getPrices(trip),
    nationalPark: trip.cost.some((item) => /parks\.org\.il|רשות הטבע והגנים/.test(item.value)),
    minutes: getMinutes(trip),
    traits,
    note: trip.visitNote,
    closed: trip.visitNote?.includes("סגור") ?? false,
  };
}

/** Runs on the server so the full trip texts never reach the planner's bundle. */
export function getPlannerPlaces(): PlannerPlace[] {
  return [
    ...getSiteVisibleTrips().map(toPlannerPlace).filter((place) => place !== null),
    ...EXTRA_PLACES,
  ];
}
