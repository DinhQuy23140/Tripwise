import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

import { font, themeColors, webFontStack } from '@/theme/tokens';

const weights = [400, 600, 700];
const css = `${weights
  .map((weight) => `@font-face{font-family:'${font.family}';font-weight:${weight};font-display:swap;src:url(/fonts/be-vietnam-pro-${weight}.woff2) format('woff2')}`)
  .join('')}
body{font-family:${webFontStack}}
#root{height:var(--app-height,100dvh)!important;flex:none!important}
:focus-visible{outline:2px solid currentColor;outline-offset:2px}
input,textarea,[tabindex="-1"]{outline:none}
.tw-theme *{transition:background-color 250ms ease,color 250ms ease,border-color 250ms ease!important}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}`;

/** Paints the right background before the app has loaded. */
const firstPaint = `try{var s=JSON.parse(localStorage.getItem('tripwise-state-v1')||'{}');var p=s.theme||'system';var d=p==='dark'||(p==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.style.background=d?'${themeColors('dark').bg}':'${themeColors('light').bg}';r.style.colorScheme=d?'dark':'light';if(s.locale)r.lang=s.locale}catch(e){}`;

export default function Root({ children }: PropsWithChildren) {
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();
  return (
    <html lang="vi" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content" />
        <link rel="preload" href="/fonts/be-vietnam-pro-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/be-vietnam-pro-700.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <script dangerouslySetInnerHTML={{ __html: firstPaint }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
