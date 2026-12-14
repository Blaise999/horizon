import type { Metadata } from "next";
import HorizonHome from "./homepage";

export const metadata: Metadata = {
  title: "Horizon Finance US | Accounts, virtual cards and global transfers",
  description:
    "Explore Horizon’s virtual card designs, international transfers, crypto guides and interactive savings planner.",
};
export default function Page() {
  return <HorizonHome />;
}
