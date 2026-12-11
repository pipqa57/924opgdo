import type { ReactNode } from "react";
import { cn } from "@/lib/format";

/** Один заголовок страницы на все 9 экранов вместо копипасты h1. */
export function PageHeader({
  icon,
  title,
  subtitle,
  actions,
  className,
}: {
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mt-4 flex flex-wrap items-center justify-between gap-3",
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="flex items-center gap-2 text-h2 font-bold tracking-tight text-text-1 sm:text-h1">
          {icon && <span className="text-brand">{icon}</span>}
          <span className="truncate">{title}</span>
        </h1>
        {subtitle && (
          <p className="mt-1 text-body-sm text-text-2">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Заголовок секции — один стиль, без UPPERCASE с трекингом. */
export function SectionHeader({
  title,
  action,
  subtitle,
  className,
}: {
  title: ReactNode;
  action?: ReactNode;
  subtitle?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-end justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 className="text-h3 font-bold text-text-1">{title}</h2>
        {subtitle && (
          <p className="mt-0.5 text-body-sm text-text-2">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}
