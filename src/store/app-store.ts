import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { detectLocale } from '@/i18n';
import { LEGAL_VERSION } from '@/lib/flags';
import { mergeTrips } from '@/lib/firestoreTrip';
import { isPublicTripId, publicTripId, toPublication } from '@/lib/library';
import { toPublicTrip } from '@/lib/privacy';
import type { AccentName } from '@/theme/tokens';
import type {
  Activity,
  Destination,
  LocaleCode,
  PublicTrip,
  ThemePreference,
  Trip,
  TripRole,
  UserProfile,
} from '@/lib/types';
import { acceptInvites, deleteRemoteAccount, loadRemoteFavorites, loadRemoteProfile, saveRemoteConsent, saveRemoteFavorite, saveRemoteProfile, sendInvite } from '@/services/account';
import { loadCatalog, loadPublicTrip, publishTrip, saveRemoteDestination, sendReport, unpublishTrip } from '@/services/community';
import { firebaseEnabled } from '@/services/firebase';
import { deleteRemoteShare, deleteRemoteTrip, loadMyTrips, loadRemoteShare, saveRemoteShare, saveRemoteTrip } from '@/services/trips';
import { sampleActivities, sampleDestination, sampleItinerary, sampleTrip } from '../../tests/fixtures/sample';

const STORAGE_KEY = 'tripwise-state-v1';

export type ConsentEvent = {
  id: string;
  purpose: string;
  granted: boolean;
  version: string;
  at: number;
};

type AppState = {
  ready: boolean;
  syncFailed: boolean;
  locale: LocaleCode;
  theme: ThemePreference;
  accent: AccentName;
  user: UserProfile | null;
  emailVerified: boolean;
  destinations: Destination[];
  activities: Activity[];
  itineraries: Trip[];
  trips: Trip[];
  shares: Record<string, Trip>;
  /** Library posts opened in this session; never stored on the device. */
  publicTrips: Record<string, PublicTrip>;
  favorites: string[];
  consents: ConsentEvent[];
  reports: { id: string; target: string; reason: string; at: number }[];
  blocked: string[];
  hydrate: () => Promise<void>;
  syncAccount: () => Promise<void>;
  refreshCatalog: () => Promise<void>;
  setLocale: (locale: LocaleCode) => Promise<void>;
  setTheme: (theme: ThemePreference) => Promise<void>;
  setAccent: (accent: AccentName) => Promise<void>;
  setUser: (user: UserProfile | null, emailVerified?: boolean) => Promise<void>;
  signInLocal: (email: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  saveTrip: (trip: Trip) => Promise<void>;
  deleteTrip: (tripId: string) => Promise<void>;
  saveShare: (shareId: string, trip: Trip, expiresAt?: number | null) => Promise<void>;
  revokeShare: (shareId: string) => Promise<void>;
  loadShare: (shareId: string) => Promise<void>;
  setPublished: (trip: Trip, published: boolean) => Promise<Trip>;
  toggleFavorite: (id: string) => Promise<void>;
  recordConsent: (purpose: string, granted: boolean) => Promise<void>;
  addReport: (target: string, reason: string) => Promise<void>;
  blockUser: (uid: string) => Promise<void>;
  saveDestination: (destination: Destination) => Promise<void>;
  deleteAccountData: () => Promise<void>;
  inviteMember: (tripId: string, email: string, role: TripRole) => Promise<void>;
};

type PersistShape = Pick<
  AppState,
  'activities' | 'locale' | 'theme' | 'accent' | 'user' | 'emailVerified' | 'trips' | 'shares' | 'favorites' | 'consents' | 'reports' | 'blocked' | 'destinations'
>;

async function persist(state: PersistShape) {
  const raw = JSON.stringify(state);
  await AsyncStorage.setItem(STORAGE_KEY, raw);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, raw);
  }
}

/** Profile, language and theme follow the account; a failed write shows the sync message. */
async function pushProfile(get: () => AppState, set: (patch: Partial<AppState>) => void) {
  const user = get().user;
  if (user) await saveRemoteProfile(user).catch(() => set({ syncFailed: true }));
}

/** A trip made before signing in becomes the user's own on the first save after signing in. */
function claimGuestTrip(trip: Trip, user: UserProfile | null): Trip {
  if (trip.ownerId !== 'guest' || !user) return trip;
  return { ...trip, ownerId: user.uid, memberIds: [user.uid], roles: { [user.uid]: 'owner' }, authorName: user.name };
}

function snapshot(get: () => AppState): PersistShape {
  const state = get();
  return {
    locale: state.locale,
    theme: state.theme,
    accent: state.accent,
    user: state.user,
    emailVerified: state.emailVerified,
    trips: state.trips,
    shares: state.shares,
    favorites: state.favorites,
    consents: state.consents,
    reports: state.reports,
    blocked: state.blocked,
    destinations: state.destinations,
    activities: state.activities,
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  syncFailed: false,
  locale: 'vi',
  theme: 'system',
  accent: 'forest',
  user: null,
  emailVerified: false,
  destinations: [sampleDestination],
  activities: sampleActivities,
  itineraries: [sampleItinerary()],
  trips: [],
  shares: {},
  publicTrips: {},
  favorites: [],
  consents: [],
  reports: [],
  blocked: [],
  hydrate: async () => {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      set({ ready: true, locale: detectLocale() });
      return;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    set({
      ready: true,
      locale: parsed.locale ?? detectLocale(),
      theme: parsed.theme ?? 'system',
      accent: parsed.accent ?? 'forest',
      user: parsed.user ?? null,
      emailVerified: parsed.emailVerified ?? false,
      trips: parsed.trips ?? [],
      shares: parsed.shares ?? {},
      favorites: parsed.favorites ?? [],
      consents: parsed.consents ?? [],
      reports: parsed.reports ?? [],
      blocked: parsed.blocked ?? [],
      activities: parsed.activities?.length ? parsed.activities : sampleActivities,
      destinations: parsed.destinations?.length ? parsed.destinations : [sampleDestination],
    });
  },
  syncAccount: async () => {
    const user = get().user;
    if (!firebaseEnabled || !user) return;
    try {
      await acceptInvites().catch(() => undefined);
      const profile = await loadRemoteProfile(user.uid);
      if (profile) {
        const merged = { ...user, ...profile, uid: user.uid, email: user.email };
        set({ user: merged, locale: merged.locale, theme: merged.theme });
      } else {
        await saveRemoteProfile(user);
      }
      const known = await loadRemoteFavorites(user.uid);
      // Favourites picked before signing in are added to the account.
      await Promise.all(get().favorites.filter((id) => !known.includes(id)).map((id) => saveRemoteFavorite(id, true)));
      set({ favorites: [...new Set([...known, ...get().favorites])] });
      const remote = await loadMyTrips(user.uid);
      set({ trips: mergeTrips(get().trips, remote), syncFailed: false });
      await persist(snapshot(get));
    } catch {
      set({ syncFailed: true });
    }
  },
  refreshCatalog: async () => {
    const catalog = await loadCatalog();
    // An empty catalogue means the data-generation phase has not run, so the bundled sample stays.
    if (!catalog?.destinations.length) return;
    set(catalog);
    await persist(snapshot(get));
  },
  setLocale: async (locale) => {
    set({ locale, user: get().user ? { ...get().user!, locale } : null });
    await persist(snapshot(get));
    await pushProfile(get, set);
  },
  setTheme: async (theme) => {
    set({ theme, user: get().user ? { ...get().user!, theme } : null });
    await persist(snapshot(get));
    await pushProfile(get, set);
  },
  setAccent: async (accent) => {
    set({ accent });
    await persist(snapshot(get));
  },
  setUser: async (user, emailVerified = false) => {
    set({ user, emailVerified });
    await persist(snapshot(get));
  },
  signInLocal: async (email, name) => {
    const user: UserProfile = {
      uid: `local-${email}`,
      name,
      email,
      locale: get().locale,
      theme: get().theme,
      interests: [],
      homeBase: '',
      avatarUrl: null,
    };
    set({ user, emailVerified: true });
    await persist(snapshot(get));
  },
  signOut: async () => {
    set({ user: null, emailVerified: false });
    await persist(snapshot(get));
  },
  updateProfile: async (patch) => {
    const user = get().user;
    if (!user) return;
    set({ user: { ...user, ...patch } });
    await persist(snapshot(get));
    await pushProfile(get, set);
  },
  saveTrip: async (input) => {
    const trip = { ...claimGuestTrip(input, get().user), updatedAt: Date.now() };
    const trips = [...get().trips.filter((item) => item.id !== trip.id), trip];
    set({ trips });
    await persist(snapshot(get));
    await saveRemoteTrip(trip).then(
      () => set({ syncFailed: false }),
      () => set({ syncFailed: true }),
    );
  },
  deleteTrip: async (tripId) => {
    const trip = get().trips.find((item) => item.id === tripId);
    // It leaves the list at once and comes back if the server copy could not be deleted.
    set({ trips: get().trips.filter((item) => item.id !== tripId) });
    await persist(snapshot(get));
    if (!trip || trip.ownerId !== get().user?.uid) return;
    try {
      if (trip.visibility === 'public') await unpublishTrip(publicTripId(tripId)).catch(() => undefined);
      if (trip.shareId) await deleteRemoteShare(trip.shareId);
      await deleteRemoteTrip(tripId);
    } catch (error) {
      set({ trips: [...get().trips, trip] });
      await persist(snapshot(get));
      throw error;
    }
  },
  saveShare: async (shareId, trip, expiresAt = null) => {
    const publicTrip = toPublicTrip(trip);
    set({ shares: { ...get().shares, [shareId]: publicTrip } });
    await persist(snapshot(get));
    await saveRemoteShare({ id: shareId, ownerId: claimGuestTrip(trip, get().user).ownerId, expiresAt, trip: publicTrip });
  },
  revokeShare: async (shareId) => {
    await deleteRemoteShare(shareId);
    const shares = { ...get().shares };
    delete shares[shareId];
    set({ shares });
    const trip = get().trips.find((item) => item.shareId === shareId);
    if (!trip) return persist(snapshot(get));
    const { shareId: _revoked, ...rest } = trip;
    await get().saveTrip(rest);
  },
  setPublished: async (trip, published) => {
    const next: Trip = { ...claimGuestTrip(trip, get().user), visibility: published ? 'public' : 'private' };
    if (published) await publishTrip(toPublication(next));
    else await unpublishTrip(publicTripId(next.id));
    await get().saveTrip(next);
    return next;
  },
  loadShare: async (shareId) => {
    if (isPublicTripId(shareId)) {
      const local = firebaseEnabled ? undefined : get().trips.find((trip) => trip.visibility === 'public' && publicTripId(trip.id) === shareId);
      const post = local ? toPublication(local) : await loadPublicTrip(shareId);
      if (post) set({ publicTrips: { ...get().publicTrips, [shareId]: post } });
      return;
    }
    const remote = await loadRemoteShare(shareId);
    if (!remote) return;
    set({ shares: { ...get().shares, [shareId]: remote.trip } });
  },
  toggleFavorite: async (id) => {
    const favorites = get().favorites.includes(id) ? get().favorites.filter((item) => item !== id) : [...get().favorites, id];
    set({ favorites });
    await persist(snapshot(get));
    await saveRemoteFavorite(id, favorites.includes(id)).catch(() => set({ syncFailed: true }));
  },
  recordConsent: async (purpose, granted) => {
    const event = { id: `consent-${purpose}-${Date.now()}`, purpose, granted, version: LEGAL_VERSION, at: Date.now() };
    set({ consents: [...get().consents, event] });
    await persist(snapshot(get));
    await saveRemoteConsent(event);
  },
  addReport: async (target, reason) => {
    const entry = { id: `report-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, target, reason, at: Date.now() };
    set({ reports: [...get().reports, entry] });
    await persist(snapshot(get));
    await sendReport(entry);
  },
  blockUser: async (uid) => {
    set({ blocked: [...new Set([...get().blocked, uid])] });
    await persist(snapshot(get));
  },
  saveDestination: async (destination) => {
    await saveRemoteDestination(destination);
    const destinations = [...get().destinations.filter((item) => item.id !== destination.id), destination];
    set({ destinations });
    await persist(snapshot(get));
  },
  deleteAccountData: async () => {
    // The server copy goes first; on failure the account and local data stay so the user can retry.
    if (firebaseEnabled && get().user) await deleteRemoteAccount();
    set({ user: null, emailVerified: false, trips: [], shares: {}, favorites: [], consents: [], reports: [] });
    await persist(snapshot(get));
  },
  inviteMember: async (tripId, email, role) => {
    if (!firebaseEnabled || !get().user) throw new Error('auth_unconfigured');
    await sendInvite(tripId, email, role);
  },
}));

export function createEmptyTrip(ownerId: string, authorName: string): Trip {
  const base = sampleTrip();
  return {
    ...base,
    id: `trip-${Date.now()}`,
    ownerId,
    memberIds: [ownerId],
    roles: { [ownerId]: 'owner' },
    authorName,
    title: '',
    days: [
      {
        ...base.days[0],
        id: `day-${Date.now()}`,
        stops: [],
        legs: [],
      },
    ],
    expenses: [],
    tickets: [],
    votes: {},
    journal: [],
    peakFactor: 1,
    bufferMinutes: 10,
  };
}
