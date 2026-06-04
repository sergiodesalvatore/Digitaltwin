import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Spine Digital Twin',
  description: 'AI-powered spine X-ray analysis and 3D reconstruction',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
