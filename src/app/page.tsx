import type { Metadata } from "next";
import HorizonHome from "./homepage";

export const metadata: Metadata = {
  title: "Horizon Finance US | Explore checking, savings and transfers",
  description:
    "Explore checking and savings, understand transfer requests and plan a savings goal with Horizon Finance US.",
};
export default function Page() {
  return <HorizonHome />;
}
