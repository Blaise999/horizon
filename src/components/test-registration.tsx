import CreatePage from "@/components/createpage";

// Keep the development entry point on the same form and validation as signup.
export default function TestRegistration() {
  return <CreatePage allowTestRegistration={process.env.NODE_ENV === "development"} />;
}
