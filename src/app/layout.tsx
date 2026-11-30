import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FarmaImport | Facturación",
  description: "Sistema de gestión y facturación de FarmaImport.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
