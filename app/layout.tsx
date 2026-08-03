import type { Metadata, Viewport } from 'next';
import '@fontsource/assistant/400.css';
import '@fontsource/assistant/500.css';
import '@fontsource/assistant/600.css';
import '@fontsource/assistant/700.css';
import ThemeController from '@/components/ThemeController';
import ActiveCookingTimer from '@/components/ActiveCookingTimer';
import './globals.css';

export const metadata: Metadata = {
  title: 'Recipe OS - עוזר הבישול שלך',
  description:
    'אפליקציית מתכונים חכמה עם מצב בישול אינטראקטיבי, טיימרים ושליטה קולית',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Recipe OS',
  },
  icons: {
    icon: [
      {
        url: '/icons/icon-192.svg',
        sizes: '192x192',
        type: 'image/svg+xml',
      },
      {
        url: '/icons/icon-512.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
      },
    ],
    apple: [{ url: '/icons/apple-touch-icon.svg', sizes: '180x180' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0a0d0c',
};

const initialThemeScript = `
  try {
    const preference =
      localStorage.getItem('recipe-os:theme-preference') || 'dark';
    const resolved =
      preference === 'system'
        ? matchMedia('(prefers-color-scheme: light)').matches
          ? 'light'
          : 'dark'
        : preference;
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themePreference = preference;
    document.documentElement.style.colorScheme = resolved;
  } catch {}
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang='he' dir='rtl' suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initialThemeScript }} />
        <link rel='apple-touch-icon' href='/icons/apple-touch-icon.svg' />
        <meta name='apple-mobile-web-app-capable' content='yes' />
      </head>
      <body>
        <ThemeController />
        <ActiveCookingTimer />
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                  navigator.serviceWorker.register('/sw.js');
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
