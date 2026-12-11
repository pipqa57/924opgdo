import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/format";

/**
 * Карточка: сплошной фон и тонкая рамка, без backdrop-blur (он остаётся
 * только у шапки, модалок и bottom-sheet — иначе просаживается FPS на canvas).
 */
export function Card({
  variant = "flat",
  as: Tag = "div",
  className,
  children,
  ...rest
}: {
  variant?: "flat" | "raised" | "interactive";
  as?: "div" | "section" | "article" | "li";
  className?: string;
  children?: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, "children">) {
  return (
    <Tag
      className={cn(
        "rounded-md border border-line-subtle",
        variant === "flat" && "bg-surface",
        variant === "raised" && "bg-raised shadow-e1",
        variant === "interactive" &&
          "bg-surface transition-colors hover:border-line-strong",
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  icon,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 border-b border-line-subtle px-4 py-3",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {icon && <span className="text-brand">{icon}</span>}
        <div className="min-w-0">
          <h3 className="truncate text-title font-bold text-text-1">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 truncate text-body-sm text-text-2">{subtitle}</p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}
