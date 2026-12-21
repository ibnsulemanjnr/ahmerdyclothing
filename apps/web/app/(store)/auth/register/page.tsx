// Accounts are created automatically on first Google / email-link sign-in.
import { redirect } from "next/navigation";

export default function RegisterPage() {
  redirect("/auth/login");
}
