import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/format";
import { sfx } from "@/lib/sound";

/**
 * Единственная реализация кнопки.
 *
 * Правило приоритета: на экране максимум ОДНА `primary` (brand).
 * `success` — только «Забрать»/cash out, `danger` — только опасные действия.
 * Статусы раунда не изображаются основной кнопкой: для них есть StatusBar.
 */
export type ButtonVariant =
  | "primary"
  | "success"
  | "secondary"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

const BASE =
  "relative inline-flex select-none items-center justify-center gap-2 rounded-sm font-semibold " +
  "transition-[background-color,border-color,box-shadow,transform] duration-150 " +
  "disabled:cursor-not-allowed disabled:opacity-45 active:translate-y-px " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/70 focus-visible:ring-offset-2 focus-visible:ring-offset-base";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-brand text-white shadow-[0_0_0_1px_rgb(var(--brand-rgb)/0.5),0_10px_26px_-14px_rgb(var(--brand-rgb)/0.9)] " +
    "hover:bg-[rgb(var(--brand-hover-rgb))] active:bg-[rgb(var(--brand-press-rgb))]",
  success:
    "bg-win/15 text-win border border-win/40 hover:bg-win/20 " +
    "shadow-[0_0_0_1px_rgb(var(--win-rgb)/0.25),0_10px_26px_-16px_rgb(var(--win-rgb)/0.8)]",
  secondary:
    "bg-raised text-text-1 border border-line-strong hover:border-[rgb(var(--line-strong-rgb))] hover:bg-overlay",
  ghost:
    "bg-transparent text-text-2 border border-transparent hover:text-text-1 hover:bg-raised",
  danger:
    "bg-loss/10 text-loss border border-loss/40 hover:bg-loss/20",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-body-sm",
  md: "h-10 px-4 text-body",
  lg: "h-12 px-5 text-title",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  /** Главное действие игры: используется в тестах и аудите доступности. */
  primaryAction?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "secondary",
      size = "md",
      loading = false,
      fullWidth = false,
      leftIcon,
      rightIcon,
      primaryAction,
      className,
      children,
      onClick,
      disabled,
      type = "button",
      ...rest
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        data-primary-action={primaryAction ? "" : undefined}
        data-variant={variant}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        onClick={(event) => {
          if (!variant || variant === "ghost") sfx.click();
          else sfx.bet();
          onClick?.(event);
        }}
        className={cn(
          BASE,
          VARIANTS[variant],
          SIZES[size],
          fullWidth && "w-full",
          className,
        )}
        {...rest}
      >
        {loading && (
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        )}
        {!loading && leftIcon}
        <span className="truncate">{children}</span>
        {!loading && rightIcon}
      </button>
    );
  },
);
