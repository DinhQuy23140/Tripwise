import i18next from 'i18next';

import { summarizeCosts } from './costs';
import { themeColors } from '../theme/tokens';
import { formatMinutes, formatMoney } from './format';
import { simulateTrip } from './simulate';
import type { LocaleCode, StopKind, Trip } from './types';

export type Translate = (key: string) => string;

const translate: Translate = (key) => i18next.t(key) ?? key;
const KINDS = ['visit', 'meal', 'rest', 'lodging', 'drive'] as const;
export const ISLANDS_NOTE = 'Quần đảo Hoàng Sa · Quần đảo Trường Sa';
export const OSM_CREDIT = '© OpenStreetMap contributors';

const kindLabel = (t: Translate, kind: StopKind | 'drive') => t(kind === 'drive' ? 'cost.drive' : `stop.${kind}`);

function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Exported files describe the plan as written, so they use no delay and no rain. */
function planSimulation(trip: Trip) {
  const scenario = { delayMinutes: 0, rain: false, peakFactor: trip.peakFactor ?? 1, bufferMinutes: trip.bufferMinutes ?? 0 };
  return simulateTrip(trip.days, scenario, trip.budget, trip.partySize);
}

/** Local wall time in ICS form. Minutes past midnight roll into the next date. */
function icsStamp(date: string, minutes: number): string {
  const at = new Date(Date.parse(`${date}T00:00:00Z`) + Math.round(minutes) * 60_000);
  return at.toISOString().slice(0, 19).replace(/[-:]/g, '');
}

export function buildIcs(trip: Trip, _locale: LocaleCode, t: Translate = translate): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tripwise//Trip//EN', `X-WR-CALNAME:${escapeText(trip.title || trip.destinationName)}`];
  const created = `${new Date().toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
  const simulation = planSimulation(trip);
  trip.days.forEach((day, index) => {
    if (!day.date) return;
    for (const stop of day.stops) {
      if (stop.skipped) continue;
      const item = simulation.days[index].timeline.find((entry) => entry.stopId === stop.id);
      const start = item?.arrive ?? day.startMinutes;
      const end = item?.leave ?? start + stop.durationMin;
      lines.push(
        'BEGIN:VEVENT',
        `UID:${trip.id}-${stop.id}@tripwise`,
        `DTSTAMP:${created}`,
        `DTSTART;TZID=${trip.timezone}:${icsStamp(day.date, start)}`,
        `DTEND;TZID=${trip.timezone}:${icsStamp(day.date, end)}`,
        `SUMMARY:${escapeText(stop.name)}`,
        `DESCRIPTION:${escapeText(`${kindLabel(t, stop.kind)}. ${t('sim.disclaimer')}`)}`,
      );
      if (stop.lat != null && stop.lng != null) lines.push(`GEO:${stop.lat};${stop.lng}`);
      lines.push('END:VEVENT');
    }
  });
  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export function buildGpx(trip: Trip): string {
  const points = trip.days.flatMap((day) =>
    day.stops
      .filter((stop) => stop.lat != null && stop.lng != null)
      .map((stop) => `<wpt lat="${stop.lat}" lon="${stop.lng}"><name>${escapeXml(stop.name)}</name></wpt>`),
  );
  const tracks = trip.days
    .map((day) => day.legs.flatMap((leg) => leg.geometry))
    .filter((path) => path.length > 1)
    .map((path) => `<trk><trkseg>${path.map(([lng, lat]) => `<trkpt lat="${lat}" lon="${lng}"/>`).join('')}</trkseg></trk>`);
  return `<?xml version="1.0" encoding="UTF-8"?><gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1" creator="Tripwise">${points.join('')}${tracks.join('')}</gpx>`;
}

export function buildKml(trip: Trip): string {
  const placemarks = trip.days.flatMap((day) =>
    day.stops
      .filter((stop) => stop.lat != null && stop.lng != null)
      .map(
        (stop) =>
          `<Placemark><name>${escapeXml(stop.name)}</name><Point><coordinates>${stop.lng},${stop.lat}</coordinates></Point></Placemark>`,
      ),
  );
  return `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>${placemarks.join('')}</Document></kml>`;
}

export type PdfContent = {
  title: string;
  disclaimer: string;
  days: { id: string; heading: string; stops: { id: string; time: string; name: string; detail: string }[] }[];
  costHeading: string;
  totals: [string, string][];
  byDayHeading: string;
  byDay: [string, string][];
  byKindHeading: string;
  byKind: [string, string][];
  notes: string[];
};

/** One source for the web and native PDF, so both show the same content in the chosen language. */
export function pdfContent(trip: Trip, locale: LocaleCode, t: Translate = translate): PdfContent {
  const costs = summarizeCosts(trip);
  const simulation = planSimulation(trip);
  const money = (amount: number) => formatMoney(amount, locale);
  const dayName = (date: string, index: number) => date || `${t('sim.day')} ${index + 1}`;
  return {
    title: trip.title || trip.destinationName,
    disclaimer: t('sim.disclaimer'),
    days: trip.days.map((day, index) => ({
      id: day.id,
      heading: dayName(day.date, index),
      stops: day.stops
        .filter((stop) => !stop.skipped)
        .map((stop) => {
          const item = simulation.days[index].timeline.find((entry) => entry.stopId === stop.id);
          return {
            id: stop.id,
            time: item ? `${formatMinutes(item.arrive, locale)} – ${formatMinutes(item.leave, locale)}` : '',
            name: stop.name,
            detail: `${kindLabel(t, stop.kind)} · ${stop.costUnset ? t('stop.noPrice') : money(stop.cost)}`,
          };
        }),
    })),
    costHeading: t('stop.cost'),
    totals: [
      [t('cost.total'), money(costs.total)],
      [t('cost.perPerson'), money(costs.perPerson)],
      [t('cost.budget'), money(costs.budget)],
      [t('cost.difference'), `${money(costs.difference)} (${costs.differencePercent}%)`],
    ],
    byDayHeading: t('cost.byDay'),
    byDay: costs.byDay.map((day, index) => [dayName(day.date, index), money(day.total)]),
    byKindHeading: t('cost.byKind'),
    byKind: KINDS.map((kind) => [kindLabel(t, kind), money(costs.byKind[kind])]),
    notes: [...(costs.missingLegCosts > 0 ? [t('cost.missing')] : []), ISLANDS_NOTE, OSM_CREDIT],
  };
}

export function buildPdfHtml(trip: Trip, locale: LocaleCode, mapImage?: string | null, t: Translate = translate): string {
  const content = pdfContent(trip, locale, t);
  const table = (rows: [string, string][]) =>
    `<table>${rows.map(([label, value]) => `<tr><td>${escapeXml(label)}</td><td class="n">${escapeXml(value)}</td></tr>`).join('')}</table>`;
  const days = content.days
    .map((day) => {
      const stops = day.stops
        .map((stop) => `<tr><td class="t">${escapeXml(stop.time)}</td><td>${escapeXml(stop.name)}</td><td class="n">${escapeXml(stop.detail)}</td></tr>`)
        .join('');
      return `<h2>${escapeXml(day.heading)}</h2><table>${stops}</table>`;
    })
    .join('');
  const map = mapImage ? `<img src="${mapImage}">` : '';
  const colors = themeColors('light');
  const style =
    `body{font-family:'Noto Sans','Noto Sans JP',sans-serif;background:${colors.card};color:${colors.text};padding:24px;font-size:12px}` +
    'img{width:100%;border-radius:8px}table{border-collapse:collapse;width:100%}tr{page-break-inside:avoid}h2{page-break-after:avoid;font-size:15px}' +
    `td{border-bottom:1px solid ${colors.border};padding:6px;text-align:left}.n{text-align:right}.t{white-space:nowrap;width:110px}`;
  return (
    `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><style>${style}</style></head><body>` +
    `<h1>${escapeXml(content.title)}</h1><p>${escapeXml(content.disclaimer)}</p>${map}${days}` +
    `<h2>${escapeXml(content.costHeading)}</h2>${table(content.totals)}` +
    `<h2>${escapeXml(content.byDayHeading)}</h2>${table(content.byDay)}` +
    `<h2>${escapeXml(content.byKindHeading)}</h2>${table(content.byKind)}` +
    `${content.notes.map((note) => `<p>${escapeXml(note)}</p>`).join('')}</body></html>`
  );
}
