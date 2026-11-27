import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";

export default async function Root() {
  const user = await getSessionUser();
  redirect(user ? "/sedes" : "/login");
}
