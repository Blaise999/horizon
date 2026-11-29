import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Providers from "./providers";

export const metadata: Metadata = {
  title: "Horizon Finance US — Financial perspectives and demo workspace",
  description: "Explore sourced U.S. economic briefings, independent financial education, and a simulated account workspace. Horizon is not a bank and does not process real payments.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className="dark"><body className="antialiased min-h-screen"><Providers><Suspense fallback={null}>{children}</Suspense></Providers></body></html>;
}
