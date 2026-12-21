import React from "react";
import { cn } from "../../lib/cn";

type CardProps = {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  title?: React.ReactNode;
  headerAction?: React.ReactNode;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'title'>;

export const Card = ({
  children,
  className,
  contentClassName,
  title,
  headerAction,
  ...props
}: CardProps) => (
  <div
    className={cn(
      "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden",
      className,
    )}
    {...props}
  >
    {title && (
      <div className="flex-wrap gap-2 px-3 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div className="min-w-0 text-sm font-semibold text-slate-800 dark:text-slate-100">
          {title}
        </div>
        {headerAction}
      </div>
    )}
    <div className={cn("p-3", contentClassName)}>{children}</div>
  </div>
);
