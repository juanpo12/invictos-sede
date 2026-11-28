import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export const buttonStyles = {
  primary:
    "inline-flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-ink px-6 text-[17px] font-semibold text-inverse transition active:scale-[.98] disabled:opacity-40",
  secondary:
    "inline-flex h-14 items-center justify-center gap-2 rounded-2xl border border-line bg-bg px-6 text-base font-semibold text-ink transition active:scale-[.98]",
  soft: "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-surface px-4 text-[15px] font-medium text-ink transition active:scale-[.98]",
  ghost: "inline-flex h-12 items-center justify-center rounded-xl px-4 text-[15px] font-medium text-muted",
  small:
    "inline-flex h-10 items-center justify-center rounded-xl bg-ink px-3.5 text-sm font-medium text-inverse transition active:scale-[.96]",
};

export const inputStyles =
  "h-[54px] w-full rounded-2xl border border-line bg-bg px-4 text-base text-ink outline-none transition placeholder:text-muted focus:border-ink";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-2 text-sm font-medium">
      {label}
      {children}
      {hint && <span className="text-[13px] font-normal text-muted">{hint}</span>}
    </label>
  );
}

const AVATAR_TONES = ["#E5E5E5", "#DCDCDC", "#D2D2D2", "#E8E8E8", "#DEDEDE", "#D8D8D8"];

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export function Avatar({
  name,
  src,
  size = 48,
  rounded = "full",
  dot,
}: {
  name: string;
  src?: string | null;
  size?: number;
  rounded?: "full" | "xl";
  dot?: "ok" | "off" | null;
}) {
  const tone = AVATAR_TONES[name.length % AVATAR_TONES.length];
  const radius = rounded === "full" ? "9999px" : `${Math.round(size * 0.3)}px`;
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" style={{ borderRadius: radius }} />
      ) : (
        <span
          className="flex h-full w-full items-center justify-center font-semibold text-[#0A0A0A]"
          style={{ borderRadius: radius, background: tone, fontSize: Math.max(11, size * 0.32) }}
        >
          {initials(name)}
        </span>
      )}
      {dot && (
        <span
          className={cn(
            "absolute right-0 bottom-0 rounded-full border-[2.5px] border-bg",
            dot === "ok" ? "bg-ok" : "bg-[#B5B5B5]",
          )}
          style={{ width: size * 0.27, height: size * 0.27 }}
        />
      )}
    </span>
  );
}

type Tone = "ok" | "off" | "warn" | "ink";

export function Chip({ tone, children, dot = true }: { tone: Tone; children: ReactNode; dot?: boolean }) {
  const styles: Record<Tone, string> = {
    ok: "bg-ok-bg text-ok-ink",
    off: "bg-surface text-muted",
    warn: "bg-warn-bg text-warn-ink",
    ink: "bg-ink text-inverse",
  };
  const dots: Record<Tone, string> = { ok: "bg-ok", off: "bg-icon", warn: "bg-warn", ink: "bg-inverse" };
  return (
    <span className={cn("inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium", styles[tone])}>
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", dots[tone])} />}
      {children}
    </span>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-[17px] font-semibold">{children}</h2>
      {action}
    </div>
  );
}

export function SubtleLink(props: ComponentProps<typeof Link>) {
  return <Link {...props} className={cn("py-2 text-sm text-muted", props.className)} />;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <svg width="64" height="64" viewBox="0 0 72 72" fill="none" stroke="currentColor" strokeWidth="1.4" className="text-icon" aria-hidden="true">
        <circle cx="36" cy="36" r="30" />
        <circle cx="36" cy="30" r="9" />
        <path d="M20 52c3-7 9-10 16-10s13 3 16 10" />
      </svg>
      <p className="text-[17px] font-semibold">{title}</p>
      <p className="max-w-xs text-sm text-muted">{body}</p>
      {action}
    </div>
  );
}

export function BackLink({ href, label = "Volver" }: { href: string; label?: string }) {
  return (
    <Link href={href} aria-label={label} className="-ml-2.5 flex h-11 w-11 items-center justify-center">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="m15 6-6 6 6 6" />
      </svg>
    </Link>
  );
}
