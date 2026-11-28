"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import type { FormState } from "@/server/actions/auth";
import { CameraIcon, XIcon } from "./icons";
import { buttonStyles, cn, Field, inputStyles } from "./ui";

type Defaults = {
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  hasWhatsapp?: boolean;
  address?: string | null;
  guardianContact?: string | null;
  birthDate?: string | null;
  invitedByName?: string | null;
  photoUrl?: string | null;
};

const TITLES = ["Foto y nombre", "Cómo contactarlo", "Unos detalles más"];

/** Text fields kept in the draft. The photo cannot be stored, so it is not. */
const DRAFT_FIELDS = ["firstName", "lastName", "phone", "address", "guardianContact", "birthDate", "invitedByName", "firstNote"];
const DRAFT_MAX_AGE_MS = 12 * 3600 * 1000;

type Draft = { at: number; step: number; hasWhatsapp: boolean; values: Record<string, string> };

const PHOTO_MAX_SIDE = 800;

/** Downscales a photo in the browser. Falls back to the original if anything fails. */
async function shrinkPhoto(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], "foto.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

function readDraft(key: string): Draft | null {
  try {
    const draft = JSON.parse(localStorage.getItem(key) ?? "null") as Draft | null;
    return draft && Date.now() - draft.at < DRAFT_MAX_AGE_MS ? draft : null;
  } catch {
    return null;
  }
}

function clearDraft(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {}
}

export function YouthForm({
  action,
  cancelHref,
  defaults = {},
  mode,
  draftKey,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  cancelHref: string;
  defaults?: Defaults;
  mode: "create" | "edit";
  /** Where the half-filled form is kept, so nothing is lost if the phone reloads the app. */
  draftKey: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [step, setStep] = useState(0);
  const [preview, setPreview] = useState<string | null>(defaults.photoUrl ?? null);
  const formRef = useRef<HTMLFormElement>(null);
  const pendingRef = useRef(false);

  // Brings back what was typed if the app was reloaded or closed mid-form.
  useEffect(() => {
    const draft = readDraft(draftKey);
    const form = formRef.current;
    if (!draft || !form) return;
    for (const name of DRAFT_FIELDS) {
      const el = form.elements.namedItem(name);
      if ((el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && draft.values[name] !== undefined) el.value = draft.values[name];
    }
    const whatsapp = form.elements.namedItem("hasWhatsapp");
    if (whatsapp instanceof HTMLInputElement) whatsapp.checked = draft.hasWhatsapp;
    setStep(Math.min(Math.max(draft.step, 0), 2));
  }, [draftKey]);

  // Saved successfully (the action redirects while still pending): drop the draft.
  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);
  useEffect(() => () => void (pendingRef.current && clearDraft(draftKey)), [draftKey]);

  function saveDraft(atStep = step) {
    const form = formRef.current;
    if (!form) return;
    const data = new FormData(form);
    const values: Record<string, string> = {};
    for (const name of DRAFT_FIELDS) {
      const v = data.get(name);
      if (typeof v === "string") values[name] = v;
    }
    const draft: Draft = { at: Date.now(), step: atStep, hasWhatsapp: data.get("hasWhatsapp") === "on", values };
    try {
      localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {}
  }

  function goTo(nextStep: number) {
    setStep(nextStep);
    saveDraft(nextStep);
  }

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    // Phone cameras produce photos of several MB; the app never shows them
    // larger than a profile picture, so send (and later download) a small one.
    const small = await shrinkPhoto(file);
    if (small !== file && input.files?.[0] === file) {
      const transfer = new DataTransfer();
      transfer.items.add(small);
      input.files = transfer.files;
    }
  }

  function next(e: React.MouseEvent<HTMLButtonElement>) {
    const form = e.currentTarget.form!;
    const section = form.querySelector<HTMLElement>(`[data-step="${step}"]`);
    const invalid = section?.querySelector<HTMLInputElement>(":invalid");
    if (invalid) {
      invalid.reportValidity();
      return;
    }
    goTo(step + 1);
  }

  return (
    <form ref={formRef} action={formAction} onChange={() => saveDraft()} className="mx-auto flex min-h-[calc(100dvh-7rem)] max-w-lg flex-col px-5 pt-12 lg:min-h-0 lg:pt-10">
      <div className="flex items-center justify-between">
        <Link href={cancelHref} aria-label="Cerrar" onClick={() => clearDraft(draftKey)} className="-ml-2.5 flex h-11 w-11 items-center justify-center">
          <XIcon size={22} />
        </Link>
        <span className="text-sm text-muted">Paso {step + 1} de 3</span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-1.5">
        {TITLES.map((t, i) => (
          <span key={t} className={cn("h-1 rounded-full transition-colors", i <= step ? "bg-ink" : "bg-line")} />
        ))}
      </div>
      <h1 className="mt-6 text-[28px] font-semibold tracking-tight">
        {mode === "edit" && step === 0 ? "Editar datos" : TITLES[step]}
      </h1>

      <section data-step="0" className={cn("flex flex-col gap-5 pt-6", step !== 0 && "hidden")}>
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-[132px] w-[132px] items-center justify-center overflow-hidden rounded-[44px] border-[1.5px] border-dashed border-[#C8C8C8] bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <CameraIcon size={36} className="text-icon" />}
          </div>
          <div className="flex gap-2.5">
            <label className="flex h-11 cursor-pointer items-center rounded-xl bg-ink px-4 text-[15px] font-medium text-inverse">
              Sacar foto
              <input type="file" name="photo" accept="image/*" capture="environment" onChange={onPhoto} className="sr-only" />
            </label>
            <label className="flex h-11 cursor-pointer items-center rounded-xl border border-line px-4 text-[15px] font-medium">
              Elegir de galería
              <input type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/heic" onChange={onPhoto} className="sr-only" />
            </label>
          </div>
        </div>
        <Field label="Nombre">
          <input name="firstName" required defaultValue={defaults.firstName} placeholder="Ej.: Martina" className={inputStyles} />
        </Field>
        <Field label="Apellido (opcional)">
          <input name="lastName" defaultValue={defaults.lastName} placeholder="Ej.: Herrera" className={inputStyles} />
        </Field>
      </section>

      <section data-step="1" className={cn("flex flex-col gap-5 pt-6", step !== 1 && "hidden")}>
        <p className="text-[15px] leading-relaxed text-muted">Para poder llamarlo o escribirle si falta.</p>
        <Field label="Teléfono (opcional)">
          <input name="phone" type="tel" inputMode="tel" defaultValue={defaults.phone ?? ""} placeholder="11 2345-6789" className={inputStyles} />
        </Field>
        <label className="flex min-h-12 items-center justify-between text-[15px]">
          Tiene WhatsApp en este número
          <input type="checkbox" name="hasWhatsapp" defaultChecked={defaults.hasWhatsapp ?? true} className="h-[22px] w-[22px] accent-[#0A0A0A]" />
        </label>
        <Field label="Dirección (opcional)">
          <input name="address" defaultValue={defaults.address ?? ""} placeholder="Calle, número y barrio" className={inputStyles} />
        </Field>
        <Field label="Contacto de un adulto (opcional)">
          <input name="guardianContact" defaultValue={defaults.guardianContact ?? ""} placeholder="Nombre y teléfono" className={inputStyles} />
        </Field>
      </section>

      <section data-step="2" className={cn("flex flex-col gap-5 pt-6", step !== 2 && "hidden")}>
        <Field label="Fecha de nacimiento (opcional)">
          <input name="birthDate" type="date" defaultValue={defaults.birthDate ?? ""} className={inputStyles} />
        </Field>
        <Field label="¿Quién lo invitó? (opcional)">
          <input name="invitedByName" defaultValue={defaults.invitedByName ?? ""} placeholder="Ej.: Mateo Giménez" className={inputStyles} />
        </Field>
        {mode === "create" && (
          <Field label="Primera nota (opcional)">
            <textarea
              name="firstNote"
              rows={3}
              placeholder="Algo que el equipo deba saber"
              className="resize-none rounded-2xl border border-line bg-bg px-4 py-3.5 text-base outline-none focus:border-ink"
            />
          </Field>
        )}
      </section>

      {state?.error && (
        <p role="alert" className="mt-5 rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn-ink">
          {state.error}
        </p>
      )}

      <div className="sticky bottom-[84px] mt-auto flex gap-2.5 bg-bg pt-6 pb-4 lg:bottom-0">
        {step > 0 && (
          <button type="button" onClick={() => goTo(step - 1)} className={cn(buttonStyles.secondary, "px-5")}>
            Atrás
          </button>
        )}
        {step < 2 ? (
          // Distinct keys: otherwise React turns this same button into the submit
          // one mid-tap, and "Siguiente" on step 2 saves without showing step 3.
          <button key="next" type="button" onClick={next} className={cn(buttonStyles.primary, "flex-1")}>
            Siguiente
          </button>
        ) : (
          <button key="save" type="submit" disabled={pending} className={cn(buttonStyles.primary, "flex-1")}>
            {pending ? "Guardando…" : mode === "create" ? "Guardar joven" : "Guardar cambios"}
          </button>
        )}
      </div>
    </form>
  );
}
