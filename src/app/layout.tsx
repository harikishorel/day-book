import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Literata } from 'next/font/google';
import type { ReactNode } from 'react';
import { ThemeProvider } from '@/components/theme-provider';
import { DEFAULT_THEME, THEMES, THEME_STORAGE_KEY } from '@/lib/constants';
import './globals.css';

const sans = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage', display: 'swap' });
const serif = Literata({ subsets: ['latin'], variable: '--font-literata', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Daybook', template: '%s | Daybook' },
  description:
    'A private diary and an official work log in one place, with summaries for any date range.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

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
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
