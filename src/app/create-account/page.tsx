import CreatePage from "@/components/createpage";
import { reviewEnabled } from "./availability";

export const metadata = { title: "Apply for a Horizon profile" };

export default function Page() {
  return <CreatePage canSubmit={reviewEnabled()} />;
}
