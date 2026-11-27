"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { savePushSubscription, sendTestNotification, updateNotificationPreferences } from "@/server/actions/notifications";
import { BellIcon } from "@/components/icons";
import { buttonStyles, cn } from "@/components/ui";
import { isPushSupported, subscribeToPush } from "@/lib/push-client";

type Prefs = {
  birthdays: boolean;
  birthdayLeadDays: 0 | 1 | 3 | 7;
  absences: boolean;
  assignedAlerts: boolean;
  invitations: boolean;
  meetingReminder: boolean;
  mutedSiteIds: string[];
};

const TYPES: { key: "birthdays" | "absences" | "assignedAlerts" | "invitations" | "meetingReminder"; label: string; hint: string }[] = [
  { key: "birthdays", label: "Cumpleaños", hint: "El día y con anticipación, para saludar a tiempo." },
  { key: "absences", label: "Ausencias", hint: "Cuando alguien falta 3 encuentros seguidos." },
  { key: "assignedAlerts", label: "Alertas asignadas a mí", hint: "Seguimientos y chicos que te toca acompañar." },
  { key: "invitations", label: "Invitaciones a sedes", hint: "Cuando te suman a otra sede." },
  { key: "meetingReminder", label: "Recordatorio de encuentro", hint: "A la mañana, los días que hay encuentro." },
];

const LEADS: { value: Prefs["birthdayLeadDays"]; label: string }[] = [
  { value: 1, label: "1 día" },
  { value: 3, label: "3 días" },
  { value: 7, label: "1 semana" },
  { value: 0, label: "Solo el día" },
];

const noop = () => () => {};
function permissionSnapshot() {
  return typeof Notification === "undefined" ? "unsupported" : Notification.permission;
}

export function NotificationSettings({ initial, sites }: { initial: Prefs; sites: { id: string; name: string }[] }) {
  const [prefs, setPrefs] = useState(initial);
  const [, start] = useTransition();
  const permission = useSyncExternalStore(noop, permissionSnapshot, () => "default");
  const [deviceState, setDeviceState] = useState<"idle" | "working" | "on" | "error">("idle");
  const [testSent, setTestSent] = useState<number | null>(null);

  function update(patch: Partial<Prefs>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    start(() => updateNotificationPreferences(next));
  }

  async function enableDevice() {
    if (!isPushSupported()) return setDeviceState("error");
    setDeviceState("working");
    const sub = await subscribeToPush().catch(() => null);
    if (!sub) return setDeviceState("error");
    await savePushSubscription(sub, navigator.userAgent);
    setDeviceState("on");
  }

  const deviceOn = deviceState === "on" || permission === "granted";

  return (
    <div className="flex flex-col gap-5">
      <section className="flex items-center gap-3.5 rounded-[18px] bg-surface p-4">
        <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full", deviceOn ? "bg-ok-bg text-ok-ink" : "bg-bg")}>
          <BellIcon size={22} />
        </span>
        <div className="flex-1">
          <p className="text-[15px] font-semibold">{deviceOn ? "Avisos activos en este dispositivo" : "Este dispositivo no recibe avisos"}</p>
          <p className="text-[13px] text-muted">
            {deviceState === "error"
              ? "No se pudieron activar. En iPhone, abrí la app desde la pantalla de inicio."
              : deviceOn
                ? "Podés probar que lleguen bien."
                : "Activalos para que te lleguen al celular."}
          </p>
        </div>
        {deviceOn ? (
          <button
            onClick={async () => setTestSent((await sendTestNotification()).sent)}
            className="h-10 shrink-0 rounded-xl border border-line bg-bg px-3 text-sm font-medium"
          >
            {testSent === null ? "Probar" : testSent > 0 ? "Enviado" : "Reintentar"}
          </button>
        ) : (
          <button onClick={enableDevice} disabled={deviceState === "working"} className={cn(buttonStyles.small, "shrink-0")}>
            Activar
          </button>
        )}
      </section>

      <section className="flex flex-col divide-y divide-line rounded-[18px] border border-line">
        {TYPES.map((t) => (
          <div key={t.key} className="flex items-center gap-3.5 px-4 py-3.5">
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="text-base font-medium">{t.label}</span>
              <span className="text-[13px] leading-snug text-muted">{t.hint}</span>
            </span>
            <Switch checked={prefs[t.key]} label={t.label} onChange={(v) => update({ [t.key]: v })} />
          </div>
        ))}
      </section>

      <section className={cn("flex flex-col gap-2.5", !prefs.birthdays && "opacity-40")}>
        <h2 className="text-[15px] font-semibold">Avisarme de los cumpleaños</h2>
        <div className="grid grid-cols-4 rounded-[14px] bg-surface p-1">
          {LEADS.map((l) => (
            <button
              key={l.value}
              disabled={!prefs.birthdays}
              onClick={() => update({ birthdayLeadDays: l.value })}
              className={cn("h-10 rounded-[10px] text-[13px] font-medium", prefs.birthdayLeadDays === l.value && "bg-bg shadow-[0_1px_2px_rgba(0,0,0,.06)]")}
            >
              {l.label}
            </button>
          ))}
        </div>
        <p className="text-[13px] text-muted">Antes del cumpleaños. El mismo día siempre te avisamos.</p>
      </section>

      {sites.length > 1 && (
        <section className="flex flex-col gap-2.5">
          <h2 className="text-[15px] font-semibold">Sedes</h2>
          <div className="flex flex-col divide-y divide-line rounded-[18px] border border-line">
            {sites.map((s) => {
              const on = !prefs.mutedSiteIds.includes(s.id);
              return (
                <div key={s.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-surface text-[13px] font-semibold">{s.name[0]}</span>
                  <span className="flex-1 text-base font-medium">{s.name}</span>
                  <Switch
                    checked={on}
                    label={`Avisos de ${s.name}`}
                    onChange={(v) =>
                      update({ mutedSiteIds: v ? prefs.mutedSiteIds.filter((id) => id !== s.id) : [...prefs.mutedSiteIds, s.id] })
                    }
                  />
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative h-8 w-[52px] shrink-0 rounded-full transition-colors", checked ? "bg-ink" : "bg-line")}
    >
      <span
        className={cn(
          "absolute top-[3px] h-[26px] w-[26px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,.18)] transition-[left] duration-250 ease-soft",
          checked ? "left-[23px]" : "left-[3px]",
          checked && "dark:bg-[#0A0A0A]",
        )}
      />
    </button>
  );
}
