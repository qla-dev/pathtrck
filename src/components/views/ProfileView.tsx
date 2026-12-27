import { Building2, ClipboardList, CreditCard, PlugZap, Settings, Star, UserRound } from "lucide-react";
import type { Language } from "../../types";
import { DriverVerificationModal } from "../modals/DriverVerificationModal";
import { OperationalSettings } from "./OperationalSettings";
import { OpsLanguage } from "./opsCopy";
import { InlineDataState } from "../ui/InlineDataState";
import { useAccounting } from "./accounting/shared";
import { Card } from "../ui/Card";
import { Notice } from "../ui/Notice";
import { HeaderStatCard } from "../ui/PageHeader";
import { Tabs, type TabItem } from "../ui/Tabs";
import { CompanyIntegrations } from "./CompanyIntegrations";
import { CompanyVerificationModal } from "./CountryVerificationPanel";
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
    user, loading, text, readOnly, companyMode, company, displayedReviewCount,
    activeTab, setActiveTab, section, verificationOpen, setVerificationOpen, error, notice,
  } = profile;

  if (loading) return (
    <div aria-busy="true" className="animate-pulse space-y-3">
      <div className="h-56 rounded-2xl bg-slate-200 dark:bg-slate-800" />
      <div className="grid gap-3 xl:grid-cols-12">
        <div className="h-56 rounded-2xl bg-slate-200 dark:bg-slate-800 xl:col-span-3" />
        <div className="h-96 rounded-2xl bg-slate-200 dark:bg-slate-800 xl:col-span-9" />
      </div>
    </div>
  );
  if (!user) return <Notice tone="bad">{error || text.loadError}</Notice>;

  const driver = profile.detailKind === "driver";
  const record = profile.detailRecord;
  const hasRecord = !!record && Object.keys(record).length > 0;
  // "Organizacija" / the record detail now lives in the left sidebar, not as a top tab.
  const recordPanel = hasRecord ? <ProfileRecordDetails profile={profile} compact /> : null;
  const tabs: TabItem<ProfileTab>[] = [
    { value: "general", label: readOnly ? text.tabGeneral : text.personal, icon: UserRound },
  ];
  if (!readOnly && companyMode) tabs.push({ value: "company", label: text.companyDetails, icon: Building2 });
  if (!readOnly) tabs.push({ value: "settings", label: text.tabSettings, icon: Settings });
  if (!readOnly && companyMode) tabs.push({ value: "integrations", label: text.tabIntegrations, icon: PlugZap });
  if (!readOnly && companyMode) tabs.push({ value: "operations", label: text.tabAccountSettings, icon: ClipboardList });
  tabs.push({
    value: "reviews", icon: Star,
    label: displayedReviewCount ? `${text.tabReviews} (${displayedReviewCount})` : text.tabReviews,
  });

  const tab = tabs.some(item => item.value === activeTab) ? activeTab : "general";
  const showingDetails = tab === "general" || tab === "company" || tab === "settings";
  const editing = showingDetails && !readOnly;
  const closeVerification = () => {
    setVerificationOpen(false);
    onVerificationChanged?.();
  };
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
        <div className="grid items-stretch gap-3 xl:grid-cols-12">
          <ProfileSummary profile={profile} action={action} plan={plan} record={recordPanel} />
          <div className="order-1 flex min-w-0 flex-col gap-3 xl:order-2 xl:col-span-9">
            {plan && <div className="xl:hidden">{plan}</div>}
            <Tabs<ProfileTab>
              variant="pills"
              label={profile.profileType}
              value={tab}
              items={tabs}
              onChange={setActiveTab}
            />
            {error && <Notice tone="bad">{error}</Notice>}
            {tab === "integrations" ? <CompanyIntegrations lang={lang} /> :
             tab === "operations" ? <ProfileOperationsTab lang={lang} /> : (
              <Card
                className={`flex flex-1 flex-col shadow-none ${editing ? "overflow-clip" : ""}`}
                contentClassName={`@container flex flex-1 flex-col ${editing ? "p-0" : "space-y-5 p-4 sm:p-5"}`}
              >
                {notice && showingDetails && <Notice><span role="status">{notice}</span></Notice>}
                {showingDetails && (readOnly ? (
                  <div>
                    <h2 className="mb-2 font-semibold">{text.about}</h2>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600 [overflow-wrap:anywhere] dark:text-slate-300">
                      {(companyMode ? company?.description : user.bio) || text.noValue}
                    </p>
                  </div>
                ) : <ProfileEditor profile={profile} />)}
                {tab === "reviews" && <ProfileReviews profile={profile} />}
              </Card>
            )}
          </div>
        </div>
      )}
      {verificationOpen && (driver ? (
        <DriverVerificationModal
          open
          lang={lang}
          userId={Number(user.id)}
          onClose={closeVerification}
          onChanged={onVerificationChanged}
        />
      ) : company && (
        <CompanyVerificationModal
          open
          lang={lang}
          company={Number(company.id)}
          companyDetails={company}
          warehouseFirst={company.warehouse_first}
          role={props.role}
          userId={Number(user.id)}
          onClose={closeVerification}
          onChanged={onVerificationChanged}
        />
      ))}
    </div>
  );
}

function ProfileOperationsTab({ lang }: { lang: Language }) {
  const acc = useAccounting(lang);
  if (!acc.company) return <Notice static tone="warn">{acc.t("noCompany")}</Notice>;
  if (acc.error) return <Notice static tone="bad">{acc.error}</Notice>;
  if (acc.loading) return <InlineDataState loading empty="" />;
  return <OpsLanguage.Provider value={lang}>
    <OperationalSettings key={acc.company} company={acc.company} canSetup={acc.can("setup")} />
  </OpsLanguage.Provider>;
}
