import { redirect } from "next/navigation";

// proxy.ts already sends unauthenticated visitors to /login, so by the time
// this renders we always have a session — just land them on the dashboard.
export default function Home() {
  redirect("/dashboard");
}
