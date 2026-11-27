import { requireUser } from "@/server/auth";
import { NewPasswordForm } from "./new-password-form";

export const metadata = { title: "Nueva contraseña · INVICTOS" };

export default async function NewPasswordPage() {
  const user = await requireUser();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-8 px-6 pt-20 pb-10">
      <p className="text-[11px] font-bold tracking-[.3em]">INVICTOS</p>
      <div className="flex flex-col gap-2.5">
        <h1 className="text-[28px] font-semibold tracking-tight">Elegí una contraseña nueva</h1>
        <p className="text-[15px] text-muted">Para {user.email}</p>
      </div>
      <NewPasswordForm />
    </main>
  );
}
