import { IconTile } from "./IconTile";
import { FormHeading } from "./FormHeading";
import React, { isValidElement } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "../../lib/cn";

type CardProps = {
  children: React.ReactNode;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Leading header icon: a lucide icon component, or any node (e.g. a logo <img>), shown in a small tinted tile. */
  icon?: LucideIcon | React.ReactNode;
  headerAction?: React.ReactNode;
  /** Tabs variant: a Tabs nav rendered as the card header instead of a title. Its own underline is the separator. */
  tabs?: React.ReactNode;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'title'>;

function renderIcon(icon: CardProps["icon"]): React.ReactNode {
  if (!icon) return null;
  if (isValidElement(icon)) return icon;
  const Icon = icon as LucideIcon;
  return <Icon size={15} />;
}

/** A full-width title row. Keep the separator below both the title and any actions. */
export function CardHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn(
      "flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-3 py-2.5 dark:border-slate-800",
      className,
    )}>
      {children}
    </div>
  );
}

export const Card = ({
  children,
  className,
  headerClassName,
  contentClassName,
  title,
  subtitle,
  icon,
  headerAction,
  tabs,
  ...props
}: CardProps) => (
  <div
    className={cn(
      "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden",
      className,
    )}
    {...props}
  >
    {tabs ? (
      <div className="px-1.5 pt-1.5">{tabs}</div>
    ) : title ? (
      <CardHeader className={headerClassName}>
        <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
          {icon && (
            <IconTile className="size-7 overflow-hidden">
              {renderIcon(icon)}
            </IconTile>
          )}
          <FormHeading subtitle={subtitle}>{title}</FormHeading>
        </div>
        {headerAction}
      </CardHeader>
    ) : null}
    <div data-card-content className={cn("p-3", contentClassName)}>{children}</div>
  </div>
);
