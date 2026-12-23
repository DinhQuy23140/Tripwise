import * as DocumentPicker from 'expo-document-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/**
 * Lets the user choose a picture and returns it cropped to the ratio and compressed, small enough to be
 * stored inside the trip. Returns null when the user cancels.
 */
export async function pickPicture(width: number, height: number): Promise<string | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: ['image/jpeg', 'image/png', 'image/webp'], copyToCacheDirectory: true });
  if (picked.canceled) return null;
  const original = await ImageManipulator.manipulate(picked.assets[0].uri).renderAsync();
  const scale = Math.max(width / original.width, height / original.height);
  const resized = { width: Math.ceil(original.width * scale), height: Math.ceil(original.height * scale) };
  const image = await ImageManipulator.manipulate(original)
    .resize(resized)
    .crop({ originX: Math.floor((resized.width - width) / 2), originY: Math.floor((resized.height - height) / 2), width, height })
    .renderAsync();
  const { base64 } = await image.saveAsync({ base64: true, compress: 0.65, format: SaveFormat.JPEG });
  if (!base64) throw new Error('image_failed');
  return base64.startsWith('data:') ? base64 : `data:image/jpeg;base64,${base64}`;
}
