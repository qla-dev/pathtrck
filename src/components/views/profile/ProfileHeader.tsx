import { useState, type ReactNode } from "react";
import { BadgeCheck, CalendarDays, CreditCard, MapPin, Pencil, UserRound } from "lucide-react";
import type { Language } from "../../../types";
import { ui } from "../../../i18n";
import { PageHeader } from "../../ui/PageHeader";
import { ReportButton } from "../../ui/ReportButton";
import { SegmentedControl } from "../../ui/SegmentedControl";
import { initials, type ProfileState } from "./useProfile";

type Props = { profile: ProfileState; lang: Language; subscription?: ReactNode };

export function ProfileHeader({ profile, lang, subscription }: Props) {
  const {
    user, readOnly, text, profileType, displayName, imageUrl, companyMode, company, contactEmail,
    profileTaxNumber, location, profileRating, displayedReviewCount, stats, formatFullDate,
    section, setSection, setActiveTab,
  } = profile;
  const [failedImage, setFailedImage] = useState("");
  if (!user) return null;

  const name = readOnly ? displayName : user.name;
  const avatar = readOnly ? imageUrl : user.avatar_url;
  const verified = readOnly && companyMode ? company?.verified_at : user.email_verified_at;
  const memberSince = readOnly && companyMode ? company?.created_at : user.created_at;
  const place = companyMode ? [company?.city, company?.country_code || user.country_code].filter(Boolean).join(", ") : location;
  const editAvatar = () => {
    setSection("overview");
    setActiveTab("general");
    requestAnimationFrame(() => document.getElementById("profile-avatarUrl")?.focus());
  };
  const picture = avatar && avatar !== failedImage
    ? <img className="h-full w-full object-cover" src={avatar} alt="" onError={() => setFailedImage(avatar)} />
    : initials(name);
  const avatarClass = "group relative grid size-20 place-items-center overflow-hidden rounded-full border-4 border-white bg-primary text-3xl font-black text-white shadow-lg dark:border-slate-900";

  return (
    <PageHeader
      cover={
        <div className="relative h-36 bg-slate-200 dark:bg-slate-800">
          <img src="/profile-cover-logistics.png?v=2" alt="" className="h-full w-full object-cover" />
          <div className="absolute right-3 top-3">
            <ReportButton lang={lang} report={{
              title: displayName,
              subtitle: profileType,
              fields: [
                { label: text.address, value: location },
                { label: text.email, value: contactEmail },
                { label: text.phone, value: companyMode ? company?.phone : user.phone },
                { label: text.taxNumber, value: profileTaxNumber },
                { label: companyMode ? text.description : text.bio, value: companyMode ? company?.description : user.bio },
                { label: text.rating, value: `${Number.isFinite(profileRating) ? profileRating.toFixed(1) : "—"} (${displayedReviewCount})` },
                ...(profile.detailPlan ? [{ label: profile.detailText.plan, value: profile.detailPlan }] : []),
                ...stats.map(stat => ({ label: stat.label, value: stat.number })),
              ],
            }} />
          </div>
        </div>
      }
      leading={readOnly ? <div className={avatarClass}>{picture}</div> : (
        <button type="button" aria-label={text.avatar} title={text.avatar} onClick={editAvatar}
          className={`${avatarClass} cursor-pointer focus-visible:outline-2 focus-visible:outline-primary`}>
          {picture}
          <span className="absolute inset-0 grid place-items-center bg-slate-900/50 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            <Pencil size={20} />
          </span>
        </button>
      )}
      title={<>{name}{verified && <BadgeCheck size={19} aria-label={profile.detailText.verified} className="ml-1 inline fill-primary text-white dark:text-slate-900" />}</>}
      subtitle={<>
        {place && <span className="inline-flex min-w-0 items-center gap-1 [overflow-wrap:anywhere]"><MapPin size={13} className="shrink-0" />{place}</span>}
        {memberSince && (
          <span className="inline-flex items-center gap-1"><CalendarDays size={13} className="shrink-0" />{text.memberSince} · {formatFullDate(memberSince)}</span>
        )}
      </>}
      actions={!readOnly && subscription && (
        <SegmentedControl<typeof section>
          label={text.personalProfile}
          value={section}
          onChange={setSection}
          options={[
            { value: "overview", icon: UserRound, label: text.overview },
            { value: "subscription", icon: CreditCard, label: ui(lang, "pricing.mySubscription", "My subscription") },
          ]}
        />
      )}
    />
  );
}
