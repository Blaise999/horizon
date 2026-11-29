import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Providers from "./providers";

export const metadata: Metadata = {
  title: "Horizon Finance US — Account access and financial resources",
  description: "Sign in to review account records, track requests and read messages. Explore U.S. economic releases and practical guides to managing your records.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className="dark" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html: `(()=>{let t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";try{t=localStorage.getItem("horizon-appearance")||t}catch{}document.documentElement.dataset.appearance=t})()`}}/></head><body className="antialiased min-h-screen"><Providers><Suspense fallback={null}>{children}</Suspense></Providers></body></html>;
}
