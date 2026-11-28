"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "./ui";

/** Form button that reacts the moment it is tapped, while the action runs. */
export function SubmitButton({ className, children, ...props }: ComponentProps<"button">) {
  const { pending } = useFormStatus();
  return (
    <button {...props} disabled={pending || props.disabled} aria-busy={pending} className={cn(className, pending && "animate-pulse opacity-60")}>
      {children}
    </button>
  );
}
