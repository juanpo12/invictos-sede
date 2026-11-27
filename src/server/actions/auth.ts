"use server";

import { and, eq, gt, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "../auth";
import { db, schema } from "../db";
import { sendPushToUsers } from "../push";
import { createSupabaseServerClient } from "../supabase";

export type FormState = { error?: string; ok?: boolean; message?: string } | undefined;

const loginSchema = z.object({ email: z.email(), password: z.string().min(6), next: z.string().optional() });

export async function signIn(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Revisá el email y la contraseña." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
  });
  if (error) return { error: "El email o la contraseña no coinciden." };

  const next = parsed.data.next;
  redirect(next && next.startsWith("/") && !next.startsWith("//") ? next : "/sedes");
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}

async function findOpenInvitation(token: string) {
  const [inv] = await db
    .select()
    .from(schema.invitations)
    .where(
      and(
        eq(schema.invitations.token, token),
        isNull(schema.invitations.acceptedAt),
        isNull(schema.invitations.declinedAt),
        gt(schema.invitations.expiresAt, new Date()),
      ),
    );
  return inv ?? null;
}

const signUpSchema = z.object({
  token: z.string().min(10),
  fullName: z.string().trim().min(2, "Escribí tu nombre."),
  password: z.string().min(8, "La contraseña tiene que tener al menos 8 caracteres."),
});

/** Creates the account for someone invited, then accepts the invitation. */
export async function signUpWithInvitation(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const inv = await findOpenInvitation(parsed.data.token);
  if (!inv) return { error: "Esta invitación ya no es válida. Pedí una nueva." };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email: inv.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.fullName } },
  });
  if (error || !data.user) {
    return { error: error?.message.includes("registered") ? "Ya tenés cuenta con este email: iniciá sesión." : "No pudimos crear la cuenta." };
  }
  if (!data.session) {
    return { ok: true, message: "Te mandamos un email para confirmar la cuenta. Después volvé a abrir este link." };
  }

  await db
    .insert(schema.profiles)
    .values({ id: data.user.id, email: inv.email, fullName: parsed.data.fullName })
    .onConflictDoNothing();
  await joinSite(inv.id, data.user.id);
  redirect("/instalar");
}

async function joinSite(invitationId: string, userId: string) {
  const [inv] = await db
    .update(schema.invitations)
    .set({ acceptedAt: new Date() })
    .where(eq(schema.invitations.id, invitationId))
    .returning();
  if (!inv) return;
  await db
    .insert(schema.memberships)
    .values({ siteId: inv.siteId, userId, role: inv.role, lastSeenAt: new Date() })
    .onConflictDoNothing();
  if (inv.invitedBy) {
    const [profile] = await db.select().from(schema.profiles).where(eq(schema.profiles.id, userId));
    await sendPushToUsers([inv.invitedBy], {
      title: "Aceptaron tu invitación",
      body: `${profile?.fullName ?? "Un servidor"} ya es parte de la sede.`,
      url: `/s/${inv.siteId}/servidores`,
    });
  }
}

export async function acceptInvitation(token: string) {
  const user = await requireUser();
  const inv = await findOpenInvitation(token);
  if (!inv || inv.email !== user.email) redirect("/sedes");
  await joinSite(inv.id, user.id);
  redirect(`/s/${inv.siteId}`);
}

export async function declineInvitation(token: string) {
  const user = await requireUser();
  const inv = await findOpenInvitation(token);
  if (inv && inv.email === user.email) {
    await db.update(schema.invitations).set({ declinedAt: new Date() }).where(eq(schema.invitations.id, inv.id));
  }
  redirect("/sedes");
}
