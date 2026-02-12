import type { Metadata } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import "./globals.css";
import { AudioPlayerProvider } from "@/context/AudioContext";
import StickyPlayer from "@/components/StickyPlayer";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Podcraft — History Podcasts",
  description:
    "Deep-dive history podcasts that bring the past to life. Five series, 170 episodes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${playfair.variable} ${inter.variable} font-sans antialiased bg-background text-foreground pb-24`}
      >
        <AudioPlayerProvider>
          {children}
          <StickyPlayer />
        </AudioPlayerProvider>
      </body>
    </html>
  );
}
