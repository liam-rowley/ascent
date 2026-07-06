import { Link } from "react-router-dom";
import { buttonClasses, type ButtonVariant, type ButtonSize } from "@ascent/ui";
import type { ReactNode } from "react";

export function ButtonLink({
  to,
  variant = "primary",
  size = "md",
  className,
  children,
}: {
  to: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link to={to} className={buttonClasses(variant, size, className)}>
      {children}
    </Link>
  );
}
