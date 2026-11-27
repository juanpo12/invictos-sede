"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "../auth";
import { createSupabaseServerClient } from "../supabase";
import type { FormState } from "./auth";

async function appUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
}

export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = z.email().safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return { error: "Escribí un email válido." };

  const supabase = await createSupabaseServerClient();
  await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${await appUrl()}/auth/confirm?next=/nueva-contrasena`,
  });
  // Same answer whether or not the email exists, so nobody can probe accounts.
  return { ok: true, message: `Si ${parsed.data} tiene cuenta, te llega un email con un link para elegir una contraseña nueva.` };
}

const passwordSchema = z
  .object({ password: z.string().min(8, "La contraseña tiene que tener al menos 8 caracteres."), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Las contraseñas no coinciden.", path: ["confirm"] });

export async function setNewPassword(_: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const parsed = passwordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return { error: error.message.includes("different") ? "Elegí una contraseña distinta a la anterior." : "No pudimos cambiar la contraseña. Pedí un link nuevo." };
  }
  redirect("/sedes");
}
