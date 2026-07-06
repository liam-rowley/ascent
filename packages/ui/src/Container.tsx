import type { HTMLAttributes } from "react";
import { cn } from "./cn";

/** Centered page container: one max-width + consistent responsive gutters. */
export function Container({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("mx-auto w-full max-w-5xl px-6 sm:px-8", className)}
      {...props}
    />
  );
}
