import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Cadeau De Rose Admin",
    template: "%s — Cadeau De Rose Admin",
  },
  description: "Cadeau De Rose back office",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
