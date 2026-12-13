import type { Metadata, Viewport } from "next";
import { Providers } from "@/app/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "CarePilot — AI Healthcare Navigator",
  description:
    "From 'I feel something' to care I can afford. Non-clinical healthcare navigation prototype for India.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/assets/icon.svg",
    apple: "/assets/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#087F73",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className="min-h-screen bg-bg font-sans text-text antialiased"
        suppressHydrationWarning
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
