import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import AppShell from "@/components/AppShell";
import MotionProvider from "@/components/MotionProvider";
import "./globals.css";

// System font stacks only (see --sans / --mono in globals.css): no font CDN
// request, so the site renders identically on locked-down networks.

export const metadata: Metadata = {
  title: "AFA — Autonomous Fraud Adversary",
  description:
    "An autonomous adversary that attacks a sanctioned replica of the customer journey, finds tomorrow's scam today, and shields every subscriber before it launches.",
};

export const viewport: Viewport = {
  themeColor: "#05070c",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh">
        <MotionProvider>
          <AppShell>{children}</AppShell>
        </MotionProvider>
      </body>
    </html>
  );
}
