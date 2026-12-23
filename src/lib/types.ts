export type LocaleCode = 'vi' | 'en' | 'ja';
export type ThemePreference = 'light' | 'dark' | 'system';
export type StopKind = 'visit' | 'meal' | 'rest' | 'lodging';
export type CostScope = 'person' | 'group';
export type TransportMode = 'car' | 'motorbike' | 'bus' | 'walk';

export type LocalizedText = {
  vi: string;
  en?: string;
  ja?: string;
};

export type Stop = {
  id: string;
  kind: StopKind;
  name: string;
  lat: number | null;
  lng: number | null;
  durationMin: number;
  cost: number;
  /** True until someone enters a price, so an unknown price is never shown as free. */
  costUnset?: boolean;
  costScope: CostScope;
  fixedStart: number | null;
  openMinutes: number | null;
  closeMinutes: number | null;
  indoor: boolean;
  placeId: string | null;
  arrived: boolean;
  skipped: boolean;
  bookingCode?: string;
  phone?: string;
  website?: string;
  checkoutMinutes?: number | null;
  /** Real arrival time recorded on the day, used to recalculate the rest of the day. */
  actualArrive?: number;
  privateNote?: string;
  /** Small square picture chosen by the user, as a data URI. */
  photo?: string;
};

export type Leg = {
  id: string;
  fromStopId: string;
  toStopId: string;
  durationMin: number;
  distanceKm: number;
  cost: number | null;
  costScope: CostScope;
  geometry: [number, number][];
  /** True once a routing service supplied the path; otherwise it is a straight-line estimate. */
  routed?: boolean;
};

export type TripDay = {
  id: string;
  date: string;
  startMinutes: number;
  endLimitMinutes: number;
  stops: Stop[];
  legs: Leg[];
};

export type Scenario = {
  delayMinutes: number;
  rain: boolean;
  peakFactor: number;
  bufferMinutes: number;
};

export type WarningType =
  | 'OVERLAP'
  | 'HOURS_HINT'
  | 'TOO_DENSE'
  | 'OVER_BUDGET'
  | 'NEED_REST'
  | 'NO_LODGING'
  | 'MISSING_LEG_COST';

export type SimulationWarning = {
  stopId?: string;
  type: WarningType;
  params?: Record<string, string | number>;
};

export type TimelineItem = {
  stopId: string;
  arrive: number;
  leave: number;
  costSoFar: number;
};

export type SimulationEvent = {
  type: 'DRIVE' | 'REST' | 'MEAL' | 'VISIT' | 'SLEEP';
  from: number;
  to: number;
  stopId?: string;
  legId?: string;
};

export type DaySimulation = {
  timeline: TimelineItem[];
  events: SimulationEvent[];
  warnings: SimulationWarning[];
  driveMinutes: number;
  visitMinutes: number;
  distanceKm: number;
  endsAt: number;
};

export type TripRole = 'owner' | 'editor' | 'viewer';

export type Expense = {
  id: string;
  label: string;
  amount: number;
  scope: CostScope;
  kind: StopKind | 'drive' | 'other';
  dayId: string;
  paidBy?: string;
};

export type Ticket = {
  id: string;
  title: string;
  code: string;
  filePath?: string;
};

export type Trip = {
  id: string;
  ownerId: string;
  memberIds: string[];
  roles: Record<string, TripRole>;
  title: string;
  destinationId: string | null;
  destinationName: string;
  startDate: string;
  transport: TransportMode;
  budget: number;
  partySize: number;
  timezone: string;
  visibility: 'private' | 'public';
  authorName: string;
  sourceAuthorName: string | null;
  days: TripDay[];
  packing: string[];
  updatedAt: number;
  expenses?: Expense[];
  tickets?: Ticket[];
  votes?: Record<string, string[]>;
  journal?: { id: string; text: string; createdAt: number; photoPath?: string }[];
  people?: string[];
  packed?: string[];
  shareId?: string;
  peakFactor?: number;
  bufferMinutes?: number;
  homeAddress?: string;
  /** Name of a built-in scene, or the user's own picture as a data URI. */
  cover?: string;
};

export type Destination = {
  id: string;
  name: LocalizedText;
  summary: LocalizedText;
  lat: number;
  lng: number;
  region: string;
  goodMonths: number[];
  rainyMonths: number[];
  estimatedCost: number;
  tags: string[];
  source: string;
  updatedAt: string;
  indoorTips: LocalizedText;
};

export type Activity = {
  id: string;
  destinationId: string;
  name: LocalizedText;
  kind: StopKind;
  durationMin: number;
  cost: number;
  indoor: boolean;
  openMinutes: number | null;
  closeMinutes: number | null;
  months: number[];
  /** Without coordinates the activity is placed at the centre of its destination. */
  lat?: number;
  lng?: number;
};

export type UserProfile = {
  uid: string;
  name: string;
  email: string;
  locale: LocaleCode;
  theme: ThemePreference;
  interests: string[];
  homeBase: string;
  avatarUrl: string | null;
};

export type Review = {
  id: string;
  destinationId: string;
  ownerId: string;
  authorName: string;
  rating: number;
  text: string;
  status: 'pending' | 'visible';
  createdAt: number;
};

export type ShareSnapshot = {
  id: string;
  ownerId: string;
  expiresAt: number | null;
  trip: Trip;
};

export type PublicTrip = {
  id: string;
  ownerId: string;
  authorName: string;
  status: 'visible' | 'hidden';
  createdAt: number;
  trip: Trip;
};

export type CostBreakdown = {
  total: number;
  perPerson: number;
  byDay: { dayId: string; date: string; total: number }[];
  byKind: Record<StopKind | 'drive', number>;
  budget: number;
  difference: number;
  differencePercent: number;
  overBudget: boolean;
  missingLegCosts: number;
};
