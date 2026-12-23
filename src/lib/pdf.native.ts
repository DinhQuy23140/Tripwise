import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { buildPdfHtml } from './exportFiles';
import { buildMapImage } from './mapImage';
import type { LocaleCode, Trip } from './types';

/** Writes the PDF to a named file and opens the system share sheet. */
export async function savePdf(trip: Trip, locale: LocaleCode): Promise<void> {
  const html = buildPdfHtml(trip, locale, await buildMapImage(trip, locale));
  const printed = await Print.printToFileAsync({ html });
  const path = `${FileSystem.cacheDirectory}${trip.id}.pdf`;
  await FileSystem.deleteAsync(path, { idempotent: true });
  await FileSystem.moveAsync({ from: printed.uri, to: path });
  await Sharing.shareAsync(path, { mimeType: 'application/pdf', dialogTitle: `${trip.id}.pdf` });
}
