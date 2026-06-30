import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ClimateTwin AI — North India Climate Digital Twin",
  description: "AI-powered Digital Twin for Climate Risk Prediction, Scenario Simulation, and Adaptation in North India (Uttarakhand, Delhi NCR, Uttar Pradesh, Bihar, Haryana, Punjab).",
  keywords: "Climate Change, Digital Twin, India Climate, AI, Landslides, Floods, Water Resources, Agriculture",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable} dark`}>
      <body className="antialiased font-sans bg-[#0a0e27] text-slate-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}
