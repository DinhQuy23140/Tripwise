import type { Destination, Stop, Trip } from './types';

/** Drawn for this app by scripts/assets/illustrations.py, so no licence or credit is needed. */
export const scenes = {
  hills: require('../../assets/images/scenes/hills.webp'),
  sea: require('../../assets/images/scenes/sea.webp'),
  town: require('../../assets/images/scenes/town.webp'),
  terraces: require('../../assets/images/scenes/terraces.webp'),
  lake: require('../../assets/images/scenes/lake.webp'),
  road: require('../../assets/images/scenes/road.webp'),
  night: require('../../assets/images/scenes/night.webp'),
};
export type SceneName = keyof typeof scenes;
export const sceneNames = Object.keys(scenes) as SceneName[];

const kindImages = {
  visit: require('../../assets/images/scenes/kind-visit.webp'),
  meal: require('../../assets/images/scenes/kind-meal.webp'),
  rest: require('../../assets/images/scenes/kind-rest.webp'),
  lodging: require('../../assets/images/scenes/kind-lodging.webp'),
  drive: require('../../assets/images/scenes/kind-drive.webp'),
};

const byTag: [string, SceneName][] = [
  ['beach', 'sea'],
  ['adventure', 'hills'],
  ['nature', 'terraces'],
  ['relax', 'lake'],
  ['culture', 'town'],
  ['history', 'town'],
  ['food', 'town'],
];

export function destinationScene(destination: Pick<Destination, 'tags'> | undefined): SceneName {
  return byTag.find(([tag]) => destination?.tags.includes(tag))?.[1] ?? 'hills';
}

/** The user's own picture first, then the scene that suits the destination. */
export function coverSource(trip: Pick<Trip, 'cover'>, destination?: Pick<Destination, 'tags'>) {
  if (trip.cover?.startsWith('data:image/')) return { uri: trip.cover };
  return scenes[trip.cover as SceneName] ?? scenes[destinationScene(destination)];
}

export function stopImage(stop: Pick<Stop, 'photo' | 'kind'>) {
  return stop.photo?.startsWith('data:image/') ? { uri: stop.photo } : kindImages[stop.kind];
}
