import { Document, Font, Image, Page, StyleSheet, Text, View, pdf } from '@react-pdf/renderer';
import { createElement } from 'react';

import { themeColors } from '../theme/tokens';
import { pdfContent } from './exportFiles';
import { buildMapImage } from './mapImage';
import { saveFile } from './saveFile.web';
import type { LocaleCode, Trip } from './types';

Font.register({ family: 'Noto', src: '/fonts/NotoSans-Regular.ttf' });
Font.register({ family: 'NotoJP', src: '/fonts/NotoSansJP-Regular.otf' });

const JAPANESE = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/;

const colors = themeColors('light');
const styles = StyleSheet.create({
  page: { backgroundColor: colors.card, color: colors.text, padding: 28, fontSize: 11 },
  heading: { marginTop: 10, marginBottom: 4, fontSize: 13 },
  title: { fontSize: 18, marginBottom: 8 },
  map: { width: '100%', marginTop: 8, borderRadius: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 4 },
  time: { width: 90 },
  name: { flex: 1 },
  note: { marginTop: 6, fontSize: 9 },
});

export async function savePdf(trip: Trip, locale: LocaleCode): Promise<void> {
  const content = pdfContent(trip, locale);
  const map = await buildMapImage(trip, locale);
  // The Japanese font is about 16 MB, so it is fetched only when the document needs it.
  const needsJapanese = JAPANESE.test(JSON.stringify(content));
  const fontFamily = (needsJapanese ? ['Noto', 'NotoJP'] : 'Noto') as string;
  const heading = (key: string, text: string) => createElement(Text, { key, style: styles.heading, minPresenceAhead: 30 }, text);
  const rows = (prefix: string, items: [string, string][]) =>
    items.map(([label, value], index) =>
      createElement(View, { key: `${prefix}-${index}`, style: styles.row, wrap: false }, createElement(Text, null, label), createElement(Text, null, value)),
    );
  const doc = createElement(
    Document,
    { title: content.title, language: locale },
    createElement(
      Page,
      { size: 'A4', style: [styles.page, { fontFamily }] },
      createElement(Text, { style: styles.title }, content.title),
      createElement(Text, null, content.disclaimer),
      map ? createElement(Image, { style: styles.map, src: map }) : null,
      ...content.days.flatMap((day) => [
        heading(day.id, day.heading),
        ...day.stops.map((stop) =>
          createElement(
            View,
            { key: stop.id, style: styles.row, wrap: false },
            createElement(Text, { style: styles.time }, stop.time),
            createElement(Text, { style: styles.name }, stop.name),
            createElement(Text, null, stop.detail),
          ),
        ),
      ]),
      heading('cost', content.costHeading),
      ...rows('total', content.totals),
      heading('by-day', content.byDayHeading),
      ...rows('day', content.byDay),
      heading('by-kind', content.byKindHeading),
      ...rows('kind', content.byKind),
      ...content.notes.map((note, index) => createElement(Text, { key: `note-${index}`, style: styles.note }, note)),
    ),
  );
  await saveFile(`${trip.id}.pdf`, await pdf(doc).toBlob(), 'application/pdf');
}
