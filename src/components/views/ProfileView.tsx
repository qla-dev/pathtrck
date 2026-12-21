import { Building2, CreditCard, PlugZap, Settings, ShieldCheck, Star, UserRound } from "lucide-react";
import { DriverVerificationModal, DriverVerificationPanel } from "../modals/DriverVerificationModal";
import { Card } from "../ui/Card";
import { Notice } from "../ui/Notice";
import { HeaderStatCard } from "../ui/PageHeader";
import { Tabs, type TabItem } from "../ui/Tabs";
import { CompanyIntegrations } from "./CompanyIntegrations";
import { CountryVerificationPanel } from "./CountryVerificationPanel";
import { ProfileEditor } from "./profile/ProfileEditor";
import { ProfileHeader } from "./profile/ProfileHeader";
import { ProfileRecordDetails } from "./profile/ProfileRecordDetails";
import { ProfileReviews } from "./profile/ProfileReviews";
import { ProfileSummary } from "./profile/ProfileSummary";
import { useProfile, type ProfileProps, type ProfileTab } from "./profile/useProfile";

export type { ProfileRecordKind } from "./profile/useProfile";

export function ProfileView(props: ProfileProps) {
  const { lang, action, subscription, onVerificationChanged } = props;
  const profile = useProfile(props);
  const {
    user, loading, text, readOnly, companyMode, company, canEditCompany, displayedReviewCount,
    activeTab, setActiveTab, section, verificationOpen, setVerificationOpen, error, notice,
  } = profile;

  if (loading) return (
    <div aria-busy="true" className="animate-pulse space-y-3">
      <div className="h-56 rounded-2xl bg-slate-200 dark:bg-slate-800" />
      <div className="grid gap-3 xl:grid-cols-12">
        <div className="h-56 rounded-2xl bg-slate-200 dark:bg-slate-800 xl:col-span-4" />
        <div className="h-96 rounded-2xl bg-slate-200 dark:bg-slate-800 xl:col-span-8" />
      </div>
    </div>
  );
  if (!user) return <Notice tone="bad">{error || text.loadError}</Notice>;

  const tabs: TabItem<ProfileTab>[] = [
    { value: "general", label: readOnly ? text.tabGeneral : text.personal, icon: UserRound },
  ];
  if (!readOnly) tabs.push({ value: "settings", label: text.tabSettings, icon: Settings });
  if (!readOnly && companyMode) tabs.push({ value: "company", label: text.companyDetails, icon: Building2 });
  const driver = profile.detailKind === "driver";
  if (!readOnly && (driver || company)) tabs.push({ value: "country_verification", label: text.verification, icon: ShieldCheck });
  if (!readOnly && companyMode) tabs.push({ value: "integrations", label: text.tabIntegrations, icon: PlugZap });
  tabs.push({
    value: "reviews", icon: Star,
    label: displayedReviewCount ? `${text.tabReviews} (${displayedReviewCount})` : text.tabReviews,
  });

  const tab = tabs.some(item => item.value === activeTab) ? activeTab : "general";
  const verifying = tab === "country_verification";
  const showingDetails = tab === "general" || tab === "company" || tab === "settings";
  const plan = !readOnly && props.planName && subscription && (
    <HeaderStatCard
      label={profile.detailText.plan}
      value={props.planName}
      icon={CreditCard}
      className="rounded-2xl p-4 shadow-none"
      onClick={() => profile.setSection("subscription")}
    />
  );

  return (
    <div className="min-w-0 space-y-3">
      <ProfileHeader profile={profile} lang={lang} subscription={subscription} />
      {!readOnly && section === "subscription" && subscription ? subscription : (
        <div className="grid items-start gap-3 xl:grid-cols-12">
          {!verifying && <ProfileSummary profile={profile} action={action} plan={plan} />}
          <div className={verifying ? "min-w-0 xl:col-span-12" : "order-1 min-w-0 space-y-3 xl:order-2 xl:col-span-8"}>
            {!verifying && plan && <div className="xl:hidden">{plan}</div>}
            <Card className="shadow-none" contentClassName="@container space-y-5 p-4 sm:p-5">
              <Tabs<ProfileTab>
                label={profile.profileType}
                value={tab}
                items={tabs}
                onChange={setActiveTab}
                className={tabs.length > 4
                  ? "@max-3xl:justify-between @max-3xl:gap-0.5 @max-3xl:[&_svg]:hidden @max-3xl:[&>button]:px-1 @max-3xl:[&>button]:text-xs"
                  : undefined}
              />
              {error && <Notice tone="bad">{error}</Notice>}
              {notice && showingDetails && <Notice><span role="status">{notice}</span></Notice>}
              {showingDetails && (readOnly ? (
                <div>
                  <h2 className="mb-2 font-semibold">{text.about}</h2>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600 [overflow-wrap:anywhere] dark:text-slate-300">
                    {(companyMode ? company?.description : user.bio) || text.noValue}
                  </p>
                </div>
              ) : <ProfileEditor profile={profile} />)}
              {verifying && !readOnly && (driver ? (
                <DriverVerificationPanel key={user.id} userId={Number(user.id)} lang={lang} onChanged={onVerificationChanged} />
              ) : company && (
                <CountryVerificationPanel
                  key={company.id}
                  company={Number(company.id)}
                  warehouseFirst={company.warehouse_first}
                  role={props.role}
                  userId={Number(user.id)}
                  lang={lang}
                  onChanged={onVerificationChanged}
                />
              ))}
              {tab === "integrations" && companyMode && !readOnly && <CompanyIntegrations lang={lang} />}
              {tab === "reviews" && <ProfileReviews profile={profile} />}
            </Card>
            {(tab === "general" || (tab === "company" && !canEditCompany)) && <ProfileRecordDetails profile={profile} />}
          </div>
        </div>
      )}
      {verificationOpen && (
        <DriverVerificationModal
          open
          lang={lang}
          userId={Number(user.id)}
          onClose={() => {
            setVerificationOpen(false);
            onVerificationChanged?.();
          }}
          onChanged={onVerificationChanged}
        />
      )}
    </div>
  );
}
