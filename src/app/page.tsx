import type { Metadata } from "next";
import HorizonHome from "./homepage";

export const metadata: Metadata = {
  title: "Horizon Finance US | Explore checking, savings and transfers",
  description:
    "Try a sample Horizon account, track a transfer request and plan your savings with interactive tools.",
};
export default function Page() {
  return <HorizonHome />;
}
