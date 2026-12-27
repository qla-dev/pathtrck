import { useWorkspace } from '../../workspace/useWorkspace';
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Activity, Boxes, BriefcaseBusiness, PackageCheck, ShieldCheck, Truck, UserRound, Warehouse } from "lucide-react";
import { useFormRecovery } from "../../../hooks/useFormRecovery";
import { useApiList } from "../../../hooks/useApiList";
import { flatpickrI18n } from "../../../i18n";
import { isCompanyOperationsRole } from "../../../lib/roles";
import { fleetTrackingMode, rememberTrackingMode, type FleetTrackingMode } from "../../../lib/fleetTracking";
import { api, type ApiUser } from "../../../services/api";
import type { Language, Role } from "../../../types";
import { COPY, DETAIL_COPY } from "./copy";
import { useProfileAccounting } from "./useProfileAccounting";

type CompanyProfile = {
  id: number;
  owner_user_id?: number;
  name?: string;
  email?: string | null;
  phone?: string | null;
  tax_number?: string | null;
  vat_number?: string | null;
  registration_number?: string | null;
  country_code?: string | null;
  city?: string | null;
  address?: string | null;
  website?: string | null;
  logo_url?: string | null;
  description?: string | null;
  status?: string | null;
  verified_at?: string | null;
  created_at?: string | null;
  warehouse_first?: boolean;
  pivot?: { status?: string };
};

export type ProfileForm = {
  name: string;
  email: string;
  phone: string;
  countryCode: string;
  avatarUrl: string;
  coverUrl: string;
  bio: string;
  haveFleet: boolean;
  trackingMode: FleetTrackingMode;
  haveWarehouse: boolean;
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  companyCountryCode: string;
  companyCity: string;
  companyAddress: string;
  companyWebsite: string;
  companyLogoUrl: string;
  companyDescription: string;
  companyTaxNumber: string;
  companyVatNumber: string;
  companyRegistrationNumber: string;
};

export const value = (input: unknown) =>
  typeof input === "string" || typeof input === "number" ? String(input) : "";
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "FB";

export type ProfileRecordKind = "customer" | "company" | "warehouse" | "driver";
export type ProfileTab = "company" | "general" | "settings" | "operations" | "record" | "reviews" | "integrations" | "country_verification";

const userFromRecord = (
  record: Record<string, unknown>,
  kind: ProfileRecordKind,
): ApiUser => {
  const linked = (
    kind === "company" || kind === "warehouse"
      ? record.owner || {}
      : record.user || {}
  ) as Record<string, unknown>;
  const name = String(
    record.name ||
      record.company_name ||
      linked.name ||
      (kind === "driver"
        ? "Driver"
        : kind === "customer"
          ? "Customer"
          : "Company"),
  );
  const email = String(
    record.email || record.billing_email || linked.email || "",
  );
  return {
    ...linked,
    id: Number(linked.id || record.user_id || record.id || 0),
    role_id: Number(linked.role_id || 0),
    name,
    email,
    username: String(record.username || linked.username || ""),
    phone: String(record.phone || linked.phone || ""),
    language: String(record.language || linked.language || "en"),
    country_code: String(record.country_code || linked.country_code || ""),
    avatar_url: String(record.avatar_url || linked.avatar_url || ""),
    cover_url: String(record.cover_url || linked.cover_url || ""),
    headline: String(
      record.headline || record.customer_type || linked.headline || "",
    ),
    bio: String(record.bio || record.description || linked.bio || ""),
    is_active: Boolean(record.is_active ?? linked.is_active ?? true),
    email_verified_at: String(linked.email_verified_at || ""),
    last_login_at: String(linked.last_login_at || ""),
    created_at: String(record.created_at || linked.created_at || ""),
    role: linked.role as ApiUser["role"],
    companies:
      kind === "company" || kind === "warehouse"
        ? [record]
        : (linked.companies as ApiUser["companies"]),
    driver: kind === "driver" ? record : (linked.driver as ApiUser["driver"]),
  };
};

const formFrom = (user: ApiUser, company?: CompanyProfile): ProfileForm => ({
  name: user.name || "",
  email: user.email || "",
  phone: user.phone || "",
  countryCode: user.country_code || "",
  avatarUrl: user.avatar_url || "",
  coverUrl: user.cover_url || "",
  bio: user.bio || "",
  haveFleet: Boolean(user.have_fleet),
  trackingMode: fleetTrackingMode(user),
  haveWarehouse: Boolean(user.have_warehouse),
  companyName: company?.name || "",
  companyEmail: company?.email || "",
  companyPhone: company?.phone || "",
  companyCountryCode: company?.country_code || "",
  companyCity: company?.city || "",
  companyAddress: company?.address || "",
  companyWebsite: company?.website || "",
  companyLogoUrl: company?.logo_url || "",
  companyDescription: company?.description || "",
  companyTaxNumber: company?.tax_number || "",
  companyVatNumber: company?.vat_number || "",
  companyRegistrationNumber: company?.registration_number || "",
});

export type ProfileProps = {
  role: Role;
  lang: Language;
  initialUser?: ApiUser | null;
  onUserUpdated?: (user: ApiUser) => void;
  profileRecord?: Record<string, unknown> | null;
  profileKind?: ProfileRecordKind;
  action?: ReactNode;
  subscription?: ReactNode;
  planName?: string;
  navigation?: { page: ProfileTab | 'subscription'; open: (page: ProfileTab | 'subscription') => void };
  onVerificationChanged?: () => void;
};

export const useProfile = ({
  role, lang, initialUser, onUserUpdated, profileRecord, profileKind, planName, navigation,
}: ProfileProps) => {
  const locale = lang === "hr" || lang === "sr" ? "bs" : lang === "de" || lang === "bs" ? lang : "en";
  const text = COPY[locale];
  const detailText = DETAIL_COPY[locale];
  const { companyId, workspaceId, active, hrEnabled, setHrEnabled } = useWorkspace();
  const profileLoadScope = useMemo<Record<string, number>>(() => {
    if (!profileRecord || !profileKind) {
      return isCompanyOperationsRole(role) || role === 'warehouse' || role === 'finance'
        ? { business_workspace_id: workspaceId } : {};
    }
    const linkedUser = (profileRecord.user || profileRecord.owner || {}) as Record<string, unknown>;
    if (profileKind === "customer") {
      return { profile_customer_id: Number(profileRecord.id) };
    }
    if (profileKind === "company") {
      return { profile_company_id: Number(profileRecord.id) };
    }
    if (profileKind === "driver") {
      const driverUserId = Number(profileRecord.user_id || linkedUser.id || 0);
      return driverUserId ? { profile_driver_user_id: driverUserId } : {};
    }
    return {};
  }, [profileKind, profileRecord, role, workspaceId]);
  const loadStatusCounts = useApiList(api.loads.profileStatusCounts, profileLoadScope);
  const [user, setUser] = useState<ApiUser | null>(() =>
    profileRecord && profileKind
      ? userFromRecord(profileRecord, profileKind)
      : initialUser || null,
  );
  const [draft, setDraft] = useState<Partial<ProfileForm> | null>(null);
  const [hrDraft, setHrDraft] = useState<boolean>();
  const [localTab, setLocalTab] = useState<ProfileTab>("general");
  const [localSection, setLocalSection] = useState<"overview" | "subscription">("overview");
  const activeTab = navigation && navigation.page !== "subscription" ? navigation.page : localTab;
  const section = navigation ? navigation.page === "subscription" ? "subscription" : "overview" : localSection;
  const setActiveTab = (tab: ProfileTab) => navigation ? navigation.open(tab) : setLocalTab(tab);
  const setSection = (next: "overview" | "subscription") => {
    if (!navigation) setLocalSection(next);
    else if (next !== section) navigation.open(next === "subscription" ? "subscription" : "general");
  };
  const [loading, setLoading] = useState(!profileRecord && !initialUser);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [verificationOpen, setVerificationOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (profileRecord && profileKind) {
      setUser(userFromRecord(profileRecord, profileKind));
      setLoading(false);
      return undefined;
    }
    if (initialUser) setUser(initialUser);
    let active = true;
    api.auth
      .me()
      .then((record) => {
        if (active) setUser(record);
      })
      .catch(() => {
        if (active) setError(text.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialUser, profileKind, profileRecord, text.loadError]);

  const effectiveRole: Role = profileKind === "driver" ? "driver" : profileKind === "warehouse" ? "warehouse" : profileKind === "company" ? "company" : profileKind === "customer" ? "user" : role;
  const detailKind: ProfileRecordKind | null = profileKind || (effectiveRole === "driver" ? "driver" : effectiveRole === "warehouse" ? "warehouse" : isCompanyOperationsRole(effectiveRole) || effectiveRole === "finance" ? "company" : effectiveRole === "user" ? "customer" : null);
  const company = (profileRecord
    ? user?.companies?.find(c => Number(c.owner_user_id) === Number(user.id)) ?? user?.companies?.[0]
    : user?.companies?.find(c => Number(c.id) === companyId)) as CompanyProfile | undefined;
  const companyMode = Boolean(
    company &&
    (isCompanyOperationsRole(effectiveRole) ||
      effectiveRole === "finance" ||
      effectiveRole === "warehouse" ||
      profileKind === "company" ||
      profileKind === "warehouse"),
  );
  const canEditCompany = Boolean(
    company &&
    (Number(company.owner_user_id) === user?.id || effectiveRole === "manager"),
  );
  const finance = effectiveRole === "finance";
  const accounting = useProfileAccounting(lang, companyMode && !profileRecord ? company?.id : undefined);
  const accountingDirty = activeTab === "settings" && accounting.dirty;
  const canConfigureHr = Boolean(companyId && active?.can_manage_team && !profileRecord);
  const hrDirty = activeTab === "settings" && canConfigureHr && hrDraft !== undefined && hrDraft !== hrEnabled;
  const saveHr = () => {
    if (hrDirty) setHrEnabled(hrDraft);
    if (activeTab === "settings") setHrDraft(undefined);
  };
  const customer = (profileKind === "customer" ? profileRecord : user?.customer_profile || {}) as Record<string, unknown>;
  const driver = (profileKind === "driver" ? profileRecord : user?.driver || {}) as Record<string, unknown>;
  const detailRecord = (profileRecord || (detailKind === "customer" ? customer : detailKind === "driver" ? driver : company) || null) as Record<string, unknown> | null;
  const detailOwner = (detailRecord?.owner || detailRecord?.user || {}) as Record<string, unknown>;
  const detailSubscription = (detailOwner.subscription || {}) as Record<string, unknown>;
  const detailSubscriptionPackage = (detailSubscription.subscription_package || {}) as Record<string, unknown>;
  const detailPlan = (!profileRecord && planName) || value(detailSubscriptionPackage.name);
  const profileRating = Number(detailRecord?.rating ?? detailRecord?.average_rating ?? driver.rating ?? 0);
  const profileReviewCount = Number(detailRecord?.reviews_count ?? detailRecord?.review_count ?? detailRecord?.ratings_count ?? 0);
  const profileReviews = (Array.isArray(detailRecord?.reviews) ? detailRecord.reviews : []) as Array<Record<string, unknown>>;
  const displayedReviewCount = Math.max(profileReviewCount, profileReviews.length);
  const displayName = companyMode
    ? company?.name || user?.name || ""
    : user?.name || "";
  const imageUrl = companyMode
    ? company?.logo_url || ""
    : user?.avatar_url || "";
  const location = companyMode
    ? [company?.address, company?.city, company?.country_code].filter(Boolean).join(", ")
    : detailKind === "customer"
      ? [customer.billing_address, customer.city, customer.country_code || user?.country_code].filter(Boolean).join(", ")
      : user?.country_code || "";
  const contactEmail = companyMode
    ? company?.email || user?.email || ""
    : user?.email || "";
  const profileTaxNumber = value(detailRecord?.tax_number || company?.tax_number || customer.tax_number);
  const statusCount = (statuses: string[]) => loadStatusCounts.items.reduce(
    (sum, item) => statuses.includes(value(item.status).toLowerCase()) ? sum + Number(item.count || 0) : sum,
    0,
  );
  const totalLoads = loadStatusCounts.items.reduce((sum, item) => sum + Number(item.count || 0), 0);
  const activeLoads = statusCount(["posted", "booked", "opened", "in_delivery", "received", "pending"]);
  const completedLoads = statusCount(["finished"]);

  const getStats = () => {
    if (detailKind === "company" && detailRecord) {
      const fleet = Array.isArray(detailRecord.vehicles) ? detailRecord.vehicles.length : detailRecord.vehicles_count;
      const members = Array.isArray(detailRecord.users) ? detailRecord.users.length : detailRecord.users_count;
      return [
        { label: detailText.fleet, number: value(fleet), icon: Truck },
        { label: detailText.members, number: value(members), icon: UserRound },
      ];
    }
    if (detailKind === "warehouse" && detailRecord) {
      const area = detailRecord.storage_area_sqm;
      const pallets = detailRecord.total_capacity_pallets;
      return [
        { label: detailText.pallets, number: pallets == null ? "" : Number(pallets).toLocaleString(), icon: Boxes },
        { label: detailText.area, number: area == null ? "" : `${Number(area).toLocaleString()} m²`, icon: Warehouse },
        { label: detailText.docks, number: value(detailRecord.dock_doors), icon: PackageCheck },
      ];
    }
    const count = (total: number) => loadStatusCounts.loading || loadStatusCounts.error ? "" : String(total);
    if (effectiveRole === "driver") return [
      { label: text.completedTrips, number: value(driver.completed_trips) || count(completedLoads), icon: Truck },
      { label: text.activeLoads, number: count(activeLoads), icon: Activity },
      { label: text.rating, number: driver.rating ? `${Number(driver.rating).toFixed(2)} / 5` : "", icon: ShieldCheck },
    ];
    return [
      { label: text.totalLoads, number: count(totalLoads), icon: BriefcaseBusiness },
      { label: text.activeLoads, number: count(activeLoads), icon: Activity },
      { label: text.completedLoads, number: count(completedLoads), icon: PackageCheck },
    ];
  };
  const stats = getStats().filter(stat => stat.number !== "");

  const formatFullDate = (dateValue: unknown) => {
    if (!dateValue) return text.noValue;
    const parsed = new Date(String(dateValue));
    if (Number.isNaN(parsed.getTime())) return text.noValue;
    const month = flatpickrI18n(lang).months.longhand[parsed.getMonth()];
    return lang === "en" ? `${month} ${parsed.getDate()}, ${parsed.getFullYear()}` : `${parsed.getDate()}. ${month} ${parsed.getFullYear()}`;
  };

  const initial = user ? formFrom(user, company) : null;
  // The full account can arrive after the first keystroke when the session supplied a cached user.
  const form = initial && { ...initial, ...draft };
  const recovery = useFormRecovery(
    {
      module: "profile", formKey: "ProfileView", recordKey: String(user?.id || "self"),
      submitPaths: ["^/auth/profile$"],
    },
    { form, editing: Boolean(draft), activeTab },
    (recovered) => {
      if (!recovered.editing || !recovered.form) return;
      setDraft({ ...initial, ...recovered.form });
      if (!navigation) setLocalTab(recovered.activeTab ?? "general");
    },
    { active: Boolean(draft), scopeReady: !profileRecord && !!initial && !loading },
  );

  const setField = <K extends keyof ProfileForm>(field: K, next: ProfileForm[K]) => {
    if (!form || profileRecord || saving) return;
    setNotice("");
    setDraft(current => ({ ...current, [field]: next }));
  };

  const cancel = async () => {
    if (saving) return;
    setSaving(true);
    try {
      if (draft) await recovery.discard();
      if (activeTab === "settings") {
        accounting.cancel();
        setHrDraft(undefined);
      }
      setDraft(null);
      setError("");
      setNotice("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : text.saveError);
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    if (!user || (!draft && !accountingDirty && !hrDirty) || !initial || !form || saving || profileRecord) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      if (accountingDirty && !(await accounting.save())) return;
      if (!draft) {
        saveHr();
        setNotice(text.saved);
        return;
      }
      const companyChanged = (Object.keys(form) as (keyof ProfileForm)[]).some(
        key => key.startsWith("company") && form[key] !== initial[key],
      );
      const payload: Record<string, unknown> = {
        name: form.name,
        email: form.email,
        phone: form.phone || null,
        country_code: form.countryCode || null,
        avatar_url: form.avatarUrl || null,
        cover_url: form.coverUrl || null,
        bio: form.bio || null,
        have_fleet: finance ? false : form.haveFleet,
        ...(!finance && 'fleet_tracking_mode' in user ? { fleet_tracking_mode: form.trackingMode } : {}),
        have_warehouse: finance ? false : form.haveWarehouse,
      };
      if (companyMode && company && canEditCompany && companyChanged)
        payload.company = {
          id: company.id,
          name: form.companyName,
          email: form.companyEmail || null,
          phone: form.companyPhone || null,
          country_code: form.companyCountryCode || undefined,
          city: form.companyCity || null,
          address: form.companyAddress || null,
          website: form.companyWebsite || null,
          logo_url: form.companyLogoUrl || null,
          description: form.companyDescription || null,
          tax_number: form.companyTaxNumber || null,
          vat_number: form.companyVatNumber || null,
          registration_number: form.companyRegistrationNumber || null,
        };
      const updated = await api.auth.updateProfile(payload);
      saveHr();
      if (!finance) {
        rememberTrackingMode(updated, form.trackingMode);
        updated.fleet_tracking_mode ??= form.trackingMode;
      }
      setUser(updated);
      onUserUpdated?.(updated);
      setDraft(null);
      setNotice(text.saved);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : text.saveError);
    } finally {
      setSaving(false);
    }
  };

  const profileType = detailKind === "company" ? text.companyProfile
    : detailKind === "warehouse" ? text.warehouseProfile
    : detailKind === "driver" ? text.driverProfile
    : detailKind === "customer" ? text.customerProfile
    : user?.role?.label || text.personalProfile;

  return {
    user, company, companyMode, canEditCompany, finance, readOnly: !!profileRecord,
    detailKind, detailRecord, detailPlan, profileType, displayName, imageUrl, location, contactEmail,
    profileTaxNumber, profileRating, displayedReviewCount, profileReviews, stats,
    loading, saving, error, notice, text, detailText, formatFullDate,
    form, accounting, dirty: !!draft || accountingDirty || hrDirty, setField, save, cancel, activeTab, setActiveTab, section, setSection,
    hr: { available: canConfigureHr, enabled: hrDraft ?? hrEnabled, setEnabled: setHrDraft }, lang,
    verificationOpen, setVerificationOpen,
  };
};

export type ProfileState = ReturnType<typeof useProfile>;
