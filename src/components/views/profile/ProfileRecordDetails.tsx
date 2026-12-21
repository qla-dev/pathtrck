import { useState } from "react";
import { Tabs } from "../../ui/Tabs";
import {
  Activity, AtSign, BadgeCheck, Boxes, BriefcaseBusiness, Building2, CalendarDays,
  Globe2, Mail, MapPin, PackageCheck, Phone, ShieldCheck, Truck, UserRound, Warehouse,
} from "lucide-react";
import { Card } from "../../ui/Card";
import { StatusBadge } from "../../ui/StatusBadge";
import { Detail } from "./ProfileSummary";
import { value, type ProfileState } from "./useProfile";

type ProfileDetailRow = { label: string; value: unknown; icon: typeof Mail; status?: boolean };

const displayProfileValue = (input: unknown): string => {
  if (input === null || input === undefined || input === "") return "";
  if (typeof input === "boolean") return input ? "Yes" : "No";
  if (Array.isArray(input)) {
    const values = input.map((item) => {
      if (item && typeof item === "object") {
        const record = item as Record<string, unknown>;
        return value(record.label || record.name || record.title || record.code || record.value || record.type);
      }
      return value(item);
    }).filter(Boolean);
    return values.length ? values.join(", ") : "";
  }
  if (typeof input === "object") {
    const values = Object.entries(input as Record<string, unknown>)
      .filter(([, item]) => ["string", "number", "boolean"].includes(typeof item))
      .map(([key, item]) => `${key.replaceAll("_", " ")}: ${String(item)}`);
    return values.length ? values.join(" · ") : "";
  }
  return String(input);
};

export function ProfileRecordDetails({ profile }: { profile: ProfileState }) {
  const { detailKind: kind, detailRecord: record, detailText: labels, formatFullDate: formatDate, text } = profile;
  const [selected, setSelected] = useState("0");
  if (!kind || !record) return null;
  const owner = (record.owner || record.user || {}) as Record<string, unknown>;
  const primaryCompany = (record.primary_company || {}) as Record<string, unknown>;
  const status = { label: labels.status, value: record.status, icon: ShieldCheck, status: true };
  const legal = [
    { label: labels.taxNumber, value: record.tax_number, icon: BriefcaseBusiness },
    { label: labels.vatNumber, value: record.vat_number, icon: BadgeCheck },
    { label: text.registrationNumber, value: record.registration_number, icon: ShieldCheck },
  ];
  const sections: Array<{ title: string; icon: typeof Mail; rows: ProfileDetailRow[] }> = kind === "customer"
    ? [
        { title: labels.businessBilling, icon: Building2, rows: [
          { label: labels.companyName, value: record.company_name || record.name, icon: Building2 },
          { label: labels.customerType, value: record.customer_type, icon: UserRound },
          { label: labels.billingEmail, value: record.billing_email || record.email, icon: Mail },
          { label: labels.billingAddress, value: record.billing_address, icon: MapPin },
          { label: labels.city, value: record.city, icon: MapPin },
          { label: labels.country, value: record.country_code, icon: Globe2 },
          ...legal,
        ]},
        { title: labels.accountRecord, icon: ShieldCheck, rows: [
          status,
          { label: labels.authorized, value: formatDate(record.profile_authorized_at), icon: BadgeCheck },
          { label: labels.source, value: record.source, icon: Globe2 },
          { label: labels.sourceId, value: record.source_id, icon: AtSign },
          { label: labels.created, value: formatDate(record.created_at), icon: CalendarDays },
          { label: labels.updated, value: formatDate(record.updated_at), icon: CalendarDays },
        ]},
      ]
    : kind === "company"
      ? [
          { title: labels.organization, icon: Building2, rows: [
            { label: labels.owner, value: owner.name, icon: UserRound },
            { label: labels.address, value: record.address, icon: MapPin },
            { label: labels.city, value: record.city, icon: MapPin },
            { label: labels.country, value: record.country_code, icon: Globe2 },
            ...legal,
            status,
          ]},
          { title: labels.network, icon: Truck, rows: [
            { label: labels.fleet, value: Array.isArray(record.vehicles) ? record.vehicles.length : record.vehicles_count, icon: Truck },
            { label: labels.members, value: Array.isArray(record.users) ? record.users.length : record.users_count, icon: UserRound },
            { label: labels.slug, value: record.slug, icon: AtSign },
            { label: labels.verified, value: formatDate(record.verified_at), icon: BadgeCheck },
            { label: labels.created, value: formatDate(record.created_at), icon: CalendarDays },
            { label: labels.updated, value: formatDate(record.updated_at), icon: CalendarDays },
          ]},
        ]
      : kind === "driver"
        ? [
            { title: labels.driverCredentials, icon: Truck, rows: [
              { label: labels.licenseNumber, value: record.license_number, icon: BadgeCheck },
              { label: labels.licenseCountry, value: record.license_country_code, icon: Globe2 },
              { label: labels.licenseExpires, value: formatDate(record.license_expires_at), icon: CalendarDays },
              { label: labels.company, value: primaryCompany.name, icon: Building2 },
              { label: labels.availability, value: record.availability_status, icon: Activity },
              { label: labels.certifications, value: record.certifications, icon: ShieldCheck },
              { label: labels.authorized, value: formatDate(record.profile_authorized_at), icon: BadgeCheck },
              { label: labels.created, value: formatDate(record.created_at), icon: CalendarDays },
            ]},
          ]
        : [
            { title: labels.facility, icon: Warehouse, rows: [
              { label: labels.code, value: record.code, icon: AtSign },
              { label: labels.type, value: record.warehouse_type, icon: Warehouse },
              { label: labels.address, value: record.address, icon: MapPin },
              { label: labels.address2, value: record.address_line_2, icon: MapPin },
              { label: labels.city, value: record.city, icon: MapPin },
              { label: labels.state, value: record.state_province, icon: MapPin },
              { label: labels.postalCode, value: record.postal_code, icon: AtSign },
              { label: labels.country, value: record.country_code, icon: Globe2 },
              { label: labels.coordinates, value: record.latitude && record.longitude ? `${record.latitude}, ${record.longitude}` : null, icon: Globe2 },
              ...legal,
              status,
            ]},
            { title: labels.capacity, icon: Boxes, rows: [
              { label: labels.pallets, value: record.total_capacity_pallets, icon: Boxes },
              { label: labels.volume, value: record.total_capacity_cbm ? `${record.total_capacity_cbm} m³` : null, icon: Boxes },
              { label: labels.area, value: record.storage_area_sqm ? `${record.storage_area_sqm} m²` : null, icon: Warehouse },
              { label: labels.docks, value: record.dock_doors, icon: PackageCheck },
              { label: labels.storageTypes, value: record.storage_types, icon: Warehouse },
              { label: labels.certifications, value: record.certifications, icon: ShieldCheck },
              { label: labels.operationalNotes, value: record.operational_notes, icon: BriefcaseBusiness },
              { label: labels.capabilities, value: record.capabilities || record.handling_capabilities, icon: PackageCheck },
              { label: labels.equipment, value: record.equipment, icon: Truck },
              { label: labels.technology, value: record.technology, icon: Activity },
              { label: labels.compliance, value: record.compliance, icon: ShieldCheck },
              { label: labels.standards, value: record.standards, icon: BadgeCheck },
            ]},
            { title: labels.contact, icon: Mail, rows: [
              { label: labels.contactName, value: record.contact_name, icon: UserRound },
              { label: labels.billingEmail, value: record.contact_email || record.email, icon: Mail },
              { label: labels.department, value: record.department, icon: Building2 },
              { label: labels.preferredContact, value: record.preferred_contact_method, icon: Phone },
              { label: labels.alternatePhone, value: record.contact_alternate_phone || record.contact_phone || record.phone, icon: Phone },
            ]},
            { title: labels.management, icon: UserRound, rows: [
              { label: labels.manager, value: record.manager_name || owner.name, icon: UserRound },
              { label: labels.billingEmail, value: record.manager_email || owner.email, icon: Mail },
              { label: labels.alternatePhone, value: record.manager_phone || owner.phone, icon: Phone },
              { label: labels.plan, value: profile.detailPlan, icon: PackageCheck },
              { label: labels.verified, value: formatDate(record.verified_at), icon: BadgeCheck },
              { label: labels.updated, value: formatDate(record.updated_at), icon: CalendarDays },
            ]},
          ];

  const visibleSections = sections.map(section => ({
    ...section,
    rows: section.rows
      .map(row => ({ ...row, value: displayProfileValue(row.value) }))
      .filter(row => row.value && row.value !== text.noValue),
  })).filter(section => section.rows.length > 0);

  const current = visibleSections[Number(selected)] ?? visibleSections[0];
  if (!current) return null;
  const items = visibleSections.map(({ title, icon }, index) => ({ label: title, icon, value: String(index) }));

  return (
    <Card className="shadow-none" contentClassName="space-y-4 p-4 sm:p-5">
      {items.length > 1 ? (
        <Tabs
          label={text.tabOrganization}
          items={items}
          onChange={setSelected}
          value={visibleSections[Number(selected)] ? selected : "0"}
        />
      ) : (
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <current.icon size={16} className="text-primary" />{current.title}
        </h2>
      )}
      <dl className="grid gap-4 sm:grid-cols-2">
        {current.rows.map(row => (
          <Detail
            key={row.label}
            icon={row.icon}
            label={row.label}
            value={row.status ? (
              <StatusBadge tone={row.value === "active" ? "ok" : "muted"}>
                {row.value === "active" ? text.active : row.value === "inactive" ? text.inactive : row.value}
              </StatusBadge>
            ) : row.value}
          />
        ))}
      </dl>
    </Card>
  );
}
