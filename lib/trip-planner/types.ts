export type PlannerPoint = { name: string; lat: number; lng: number };

export type PlannerPlace = PlannerPoint & {
  id: string;
  region: string;
  kind: string;
  /** Trip page on the site. Missing for extra and personal places. */
  href?: string;
  image?: string;
  summary?: string;
  wazeUrl?: string;
  visitedByDefault: boolean;
  /** Entry price per person in NIS. null = paid or unknown, price not available. */
  adultPrice: number | null;
  childPrice: number | null;
  priceEstimated: boolean;
  nationalPark: boolean;
  minutes: number;
  traits: PlannerTrait[];
  note?: string;
  closed: boolean;
  custom?: boolean;
};

export type PlannerTrait = "water" | "animals" | "adventure" | "indoor" | "picnic";

export type PlannerStop = {
  id: string;
  placeId: string;
  minutes: number;
  mission: string;
  done: boolean;
};

export type MealKey = "breakfast" | "lunch" | "dinner";
export type MealKind = "home" | "picnic" | "cooking" | "restaurant";
export type PlannerMeal = { kind: MealKind; text: string; cost: number };

export type PlannerDay = {
  id: string;
  departAt: string;
  stops: PlannerStop[];
  meals: Record<MealKey, PlannerMeal>;
  rainPlan: string;
  journal: string;
  /** Where the family sleeps after this day. Missing = the trip's main lodging area. */
  lodging?: PlannerPoint | null;
};

export type BudgetKey = "entries" | "fuel" | "food" | "lodging" | "extra";

export type PlannerTrip = {
  id: string;
  name: string;
  startDate: string;
  home: PlannerPoint | null;
  base: PlannerPoint | null;
  adults: number;
  kids: number[];
  stopsPerDay: number;
  days: PlannerDay[];
  budgetLimit: number;
  plannedLodging: number;
  plannedExtra: number;
  fuelPerKm: number;
  passPrice: number;
  actual: Record<BudgetKey, number>;
  shopping: { id: string; text: string; done: boolean }[];
};

export type PlannerState = {
  version: 1;
  trips: PlannerTrip[];
  activeTripId: string | null;
  /** Personal "we have been here" corrections, by place id. */
  visited: Record<string, boolean>;
  customPlaces: PlannerPlace[];
};
