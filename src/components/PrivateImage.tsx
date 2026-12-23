import { Image } from 'expo-image';
import { useEffect, useState } from 'react';

import { tripFileUrl } from '@/services/storage';

/** Shows a file from the private bucket. The link is short-lived; the image itself is cached by its path. */
export function PrivateImage({ path, label, size, round = false }: { path: string; label: string; size: number; round?: boolean }) {
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    tripFileUrl(path)
      .then((url) => active && setUri(url))
      .catch(() => active && setUri(null));
    return () => {
      active = false;
    };
  }, [path]);
  return (
    <Image
      source={{ uri: uri ?? undefined, cacheKey: path }}
      cachePolicy="disk"
      contentFit="cover"
      accessibilityLabel={label}
      style={{ width: size, height: size, borderRadius: round ? size / 2 : 12 }}
    />
  );
}
