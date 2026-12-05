import { redirect } from "next/navigation";

/** Old sign-in address from the temporary shell; sign-in now lives in /start. */
export default function LegacySignIn() {
  redirect("/start/telefon");
}
