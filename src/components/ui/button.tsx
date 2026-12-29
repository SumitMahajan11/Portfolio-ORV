import React from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost";

const BASE_CLASSES =
  "inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg font-mono font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-star focus-visible:ring-offset-2 focus-visible:ring-offset-void disabled:cursor-not-allowed disabled:opacity-50";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "border border-star bg-star text-ink hover:bg-star/90 shadow-lg",
  secondary:
    "border border-star/50 bg-star/10 text-star hover:border-star hover:bg-star/20 shadow-lg",
  ghost:
    "border border-line bg-ink-2/80 text-feather hover:border-star/60 hover:text-star",
};

export function buttonClasses(variant: ButtonVariant = "secondary", extra = ""): string {
  return `${BASE_CLASSES} ${VARIANT_CLASSES[variant]}${extra ? ` ${extra}` : ""}`;
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({
  variant = "secondary",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, className)}
      {...props}
    />
  );
}
