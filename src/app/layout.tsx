import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Our Little Universe ✨",
  description: "A little New Year story, made with love just for you.",
  openGraph: { title: "Our Little Universe ✨", description: "A little story for my favourite person." },
};
export const viewport: Viewport = { themeColor: "#111126", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
