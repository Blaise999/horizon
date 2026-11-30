import type { Metadata } from "next";
import HorizonHome from "./horizon-editorial";

export const metadata: Metadata = {
  title: "Horizon Finance US | Account access and financial news",
  description: "Sign in to Horizon, manage account requests, or read financial news from U.S. companies.",
};
export default function Page() { return <HorizonHome />; }
