import { useState, type ReactNode } from "react";
import { BadgeCheck, CalendarDays, CreditCard, MapPin, Pencil, UserRound } from "lucide-react";
import type { Language } from "../../../types";
import { ui } from "../../../i18n";
import { getCountryCode } from "../../../lib/loadGeo";
import { LoadLocationFlag } from "../../load/LoadLocationFlag";
import { PageHeader } from "../../ui/PageHeader";
import { ReportButton } from "../../ui/ReportButton";
import { SegmentedControl } from "../../ui/SegmentedControl";
import { initials, type ProfileState } from "./useProfile";

type Props = { profile: ProfileState; lang: Language; subscription?: ReactNode };

export function ProfileHeader({ profile, lang, subscription }: Props) {
  const {
    user, readOnly, text, detailText, detailKind, profileType, displayName, imageUrl, companyMode, company, contactEmail,
    profileTaxNumber, location, profileRating, displayedReviewCount, stats, formatFullDate,
    section, setSection, setActiveTab, setVerificationOpen,
  } = profile;
  const [failedImage, setFailedImage] = useState("");
  if (!user) return null;

  const name = readOnly ? displayName : user.name;
  const avatar = readOnly ? imageUrl : user.avatar_url;
  // On the user's own driver/company profile the mark reflects document verification;
  // when not yet verified it becomes a LinkedIn-style "Verify now" pill that opens the modal.
  const canVerify = !readOnly && (detailKind === "driver" || companyMode);
  const ownVerified = detailKind === "driver"
    ? Boolean((user.driver as { verified_at?: string | null } | null | undefined)?.verified_at)
    : Boolean(company?.verified_at);
  const verified = canVerify ? ownVerified : (readOnly && companyMode ? company?.verified_at : user.email_verified_at);
  const memberSince = readOnly && companyMode ? company?.created_at : user.created_at;
  const place = companyMode ? [company?.city, company?.country_code || user.country_code].filter(Boolean).join(", ") : location;
  const countryCode = getCountryCode(place);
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
          <img src={user.cover_url || "/profile-cover-logistics.png?v=2"} alt=""
            onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = "/profile-cover-logistics.png?v=2"; }}
            className="h-full w-full object-cover" />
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
      title={<span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="min-w-0">{name}</span>
        {verified ? (
          canVerify ? (
            <button type="button" onClick={() => setVerificationOpen(true)} aria-label={detailText.verified} title={detailText.verified}
              className="shrink-0 cursor-pointer rounded-full transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              <BadgeCheck size={19} className="fill-primary text-white dark:text-slate-900" />
            </button>
          ) : <BadgeCheck size={19} aria-label={detailText.verified} className="shrink-0 fill-primary text-white dark:text-slate-900" />
        ) : canVerify && (
          <button type="button" onClick={() => setVerificationOpen(true)} title={detailText.verifyNow}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700 transition-colors hover:bg-sky-100 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300">
            <BadgeCheck size={14} className="shrink-0 fill-sky-500 text-white dark:text-slate-900" />
            {detailText.verifyNow}
          </button>
        )}
      </span>}
      subtitle={<>
        {place && (
          <span className="inline-flex min-w-0 items-center gap-1.5 [overflow-wrap:anywhere]">
            {countryCode && countryCode !== "XX"
              ? <LoadLocationFlag countryCode={countryCode} />
              : <MapPin size={13} className="shrink-0" />}
            {place}
          </span>
        )}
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
            { value: "overview", icon: UserRound, label: lang === "en" ? "My account" : lang === "de" ? "Mein Konto" : "Moj nalog" },
            { value: "subscription", icon: CreditCard, label: ui(lang, "pricing.mySubscription", "My subscription") },
          ]}
        />
      )}
    />
  );
}
