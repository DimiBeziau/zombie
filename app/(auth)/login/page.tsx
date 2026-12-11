import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { loginAction } from "@/lib/actions/auth";
import { getUser } from "@/lib/session";

export const metadata = { title: "Connexion" };

export default async function Page() {
  if (await getUser()) redirect("/");
  return <AuthForm mode="login" action={loginAction} registrationOpen={process.env.REGISTRATION_ENABLED !== "false"} />;
}
