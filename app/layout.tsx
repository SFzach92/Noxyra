import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Noxiyra — Your space, in flow",
  description: "The all-in-one workspace for ideas, projects and everyday life."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}