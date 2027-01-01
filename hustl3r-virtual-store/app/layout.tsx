import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'HUSTL3R Virtual Store',
  description: 'Look around the HUSTL3R University store, pick a wall, and shop it.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f4f1ec' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,400..900;1,62..125,400..900&display=swap" precedence="default" />
      </head>
      <body>{children}</body>
    </html>
  );
}
