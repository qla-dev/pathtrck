import type { ReactNode } from "react";
import {
  AtSign, BriefcaseBusiness, Building2, CalendarDays, ChevronRight,
  Globe2, Mail, Phone, ShieldCheck, Star, type LucideIcon,
} from "lucide-react";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { HeaderStatCard } from "../../ui/PageHeader";
import { StatusBadge } from "../../ui/StatusBadge";
import type { ProfileState } from "./useProfile";

export function Detail({ icon: Icon, label, value }: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
}) {
  if (!value) return null;
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <Icon size={16} className="mt-0.5 shrink-0 text-slate-400" />
      <div className="min-w-0">
        <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
        <dd className="mt-0.5 text-[13px] font-semibold text-slate-800 [overflow-wrap:anywhere] dark:text-slate-100">
          {value}
        </dd>
      </div>
    </div>
  );
}

export function ProfileSummary({ profile, action, plan }: {
  profile: ProfileState;
  action?: ReactNode;
  plan?: ReactNode;
}) {
  const {
    text, user, company, companyMode, detailKind, profileType, formatFullDate, readOnly,
    profileRating, displayedReviewCount, stats, setVerificationOpen,
  } = profile;
  if (!user) return null;

  return (
    <aside className="order-2 min-w-0 space-y-3 xl:order-1 xl:col-span-4">
      {action}
      {plan && <div className="hidden xl:block">{plan}</div>}
      <Card
        className="shadow-none"
        title={readOnly ? profileType : text.personalSection}
        headerAction={<StatusBadge tone={user.is_active ? "ok" : "muted"} icon={ShieldCheck}>
          {user.is_active ? text.active : text.inactive}
        </StatusBadge>}
        contentClassName="space-y-4 p-4"
      >
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
          <Detail icon={BriefcaseBusiness} label={text.role} value={user.role?.label || (!readOnly && profileType)} />
          <Detail icon={AtSign} label={text.username} value={user.username} />
          {readOnly && <Detail icon={Mail} label={text.email} value={user.email} />}
          {readOnly && <Detail icon={Phone} label={text.phone} value={user.phone} />}
          {readOnly && companyMode && <Detail icon={Globe2} label={text.website} value={company?.website} />}
          {readOnly && detailKind === "company" && <Detail icon={BriefcaseBusiness} label={profile.detailText.plan} value={profile.detailPlan} />}
          <Detail icon={CalendarDays} label={text.lastLogin} value={user.last_login_at && formatFullDate(user.last_login_at)} />
        </dl>
        {!readOnly && detailKind === "driver" && (
          <Button variant="secondary" className="w-full gap-2 p-3 text-left" onClick={() => setVerificationOpen(true)}>
            <ShieldCheck size={17} className="shrink-0 text-primary" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{text.driverVerification}</span>
              <span className="block text-xs text-slate-500">{text.driverVerificationHint}</span>
            </span>
            <ChevronRight size={16} className="shrink-0 text-slate-400" />
          </Button>
        )}
      </Card>
      {!readOnly && companyMode && company && (
        <Card className="shadow-none" contentClassName="p-4" title={
          <span className="flex items-center gap-2">
            {company.logo_url
              ? <img className="size-8 shrink-0 rounded-md object-contain" src={company.logo_url} alt="" />
              : <Building2 className="size-4 shrink-0 text-primary" />}
            <span className="[overflow-wrap:anywhere]">{company.name || text.companyDetails}</span>
          </span>
        }>
          <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            <Detail icon={Mail} label={text.email} value={company.email || user.email} />
            <Detail icon={Phone} label={text.phone} value={company.phone} />
            <Detail icon={Globe2} label={text.website} value={company.website} />
          </dl>
        </Card>
      )}
      {stats.length > 0 && <Card
        className="shadow-none"
        title={text.activity}
        headerAction={displayedReviewCount > 0 && (
          <StatusBadge tone="warn" icon={Star}>
            {Number.isFinite(profileRating) ? profileRating.toFixed(1) : "—"} ({displayedReviewCount})
          </StatusBadge>
        )}
        contentClassName="grid gap-2 sm:grid-cols-3 xl:grid-cols-1"
      >
        {stats.map(({ label, number, icon }) => (
          <HeaderStatCard className="shadow-none" key={label} label={label} value={number} icon={icon} />
        ))}
      </Card>}
    </aside>
  );
}
