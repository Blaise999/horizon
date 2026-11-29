import type { Metadata } from "next";
import HorizonHome from "./horizon-editorial";

export const metadata: Metadata = {
  title: "Horizon Finance US | Finance, business & global perspectives",
  description: "Explore Horizon Finance US, its financial vision, U.S. economic releases, monetary policy and international trade perspectives.",
};
export default function Page() { return <HorizonHome />; }
