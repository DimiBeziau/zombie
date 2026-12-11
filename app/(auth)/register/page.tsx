import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { registerAction } from "@/lib/actions/auth";
import { getUser } from "@/lib/session";

export const metadata = { title: "Inscription" };

export default async function Page() {
  if (await getUser()) redirect("/");
  if (process.env.REGISTRATION_ENABLED === "false") redirect("/login");
  return <AuthForm mode="register" action={registerAction} />;
}
