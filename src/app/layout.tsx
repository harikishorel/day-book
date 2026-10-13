import type { Metadata, Viewport } from 'next';
import { Inter, Literata } from 'next/font/google';
import NextTopLoader from 'nextjs-toploader';
import type { ReactNode } from 'react';
import { CookieConsent } from '@/components/cookie-consent';
import { InstallPrompt } from '@/components/InstallPrompt';
import { ThemeProvider } from '@/components/theme-provider';
import { DEFAULT_THEME, THEMES, THEME_STORAGE_KEY } from '@/lib/constants';
import './globals.css';

const sans = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const serif = Literata({ subsets: ['latin'], variable: '--font-literata', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'ReflectHQ', template: '%s | ReflectHQ' },
  applicationName: 'ReflectHQ',
  description:
    'A private diary and an official work log in one place, with summaries for any date range.',
  // /manifest.webmanifest is linked automatically from src/app/manifest.ts.
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'ReflectHQ' },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  // Safari on iOS reads this older name for "launch without browser chrome".
  other: { 'apple-mobile-web-app-capable': 'yes' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  // Draw under the notch and home indicator; the header and bottom bar add safe-area padding.
  viewportFit: 'cover',
  colorScheme: 'dark',
  themeColor: '#0a0f0d',
};

// Runs before first paint so a saved theme never flashes the default one.
const themeScript = `(function(){var d=document.documentElement;try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});d.setAttribute('data-theme',${JSON.stringify(THEMES)}.indexOf(t)>-1?t:${JSON.stringify(
  DEFAULT_THEME,
)})}catch(e){d.setAttribute('data-theme',${JSON.stringify(DEFAULT_THEME)})}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME}
      className={`${sans.variable} ${serif.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh font-sans antialiased">
        <NextTopLoader
          color="#34d399"
          height={2}
          showSpinner={false}
          shadow="0 0 10px #34d399, 0 0 5px #34d399"
          easing="ease"
          speed={200}
          crawlSpeed={200}
        />
        <ThemeProvider>{children}</ThemeProvider>
        <CookieConsent />
        <InstallPrompt />
      </body>
    </html>
  );
}
