import CreatePage from "@/components/createpage";
export const metadata = { title: "Apply for a Horizon profile" };
export default function Page() {
  return process.env.NODE_ENV === "development" &&
    process.env.HORIZON_REVIEW === "true" ? (
    <CreatePage />
  ) : (
    <main>Applications are currently closed.</main>
  );
}
