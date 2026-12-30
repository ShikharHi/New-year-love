import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "For Vaidehi ✨ | A Little Universe",
  description: "A little New Year universe, made with love for Vaidehi.",
  openGraph: { title: "For Vaidehi ✨", description: "A little universe, made just for you." },
};
export const viewport: Viewport = { themeColor: "#080b1b", width: "device-width", initialScale: 1, maximumScale: 1 };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}