import { LoaderCircle, Save } from "lucide-react";
import { CountrySelect } from "../../location/CountrySelect";
import { ImageUpload } from "../../ui/ImageUpload";
import { Label, TextField, TextareaField } from "../../modals/AddWarehouseModal/fields";
import { Button } from "../../ui/Button";
import { Notice } from "../../ui/Notice";
import { ProfileSettings } from "./ProfileSettings";
import { ProfileFooter } from "./ProfileForm";
import type { ProfileForm, ProfileState } from "./useProfile";
import type { ProfileLabels } from "./copy";

type Field = {
  key: Exclude<keyof ProfileForm, "haveFleet" | "haveWarehouse" | "trackingMode">;
  label: keyof ProfileLabels;
  type?: "email" | "tel" | "url";
  country?: boolean;
  image?: "circle" | "rect";
};

const personalFields: Field[] = [
  { key: "name", label: "fullName" },
  { key: "email", label: "email", type: "email" },
  { key: "phone", label: "phone", type: "tel" },
  { key: "countryCode", label: "country", country: true },
  { key: "avatarUrl", label: "avatar", image: "circle" },
  { key: "coverUrl", label: "cover", image: "rect" },
];

const companyFields: Field[] = [
  { key: "companyName", label: "companyName" },
  { key: "companyEmail", label: "email", type: "email" },
  { key: "companyPhone", label: "phone", type: "tel" },
  { key: "companyWebsite", label: "website", type: "url" },
  { key: "companyAddress", label: "address" },
  { key: "companyCity", label: "city" },
  { key: "companyCountryCode", label: "country", country: true },
  { key: "companyLogoUrl", label: "logo", image: "rect" },
  { key: "companyTaxNumber", label: "taxNumber" },
  { key: "companyVatNumber", label: "vatNumber" },
  { key: "companyRegistrationNumber", label: "registrationNumber" },
];

export function ProfileEditor({ profile }: { profile: ProfileState }) {
  const { text, form, activeTab, dirty, saving, setField, cancel, save } = profile;
  const company = activeTab === "company";
  if (!form || profile.readOnly) return null;
  if (company && !profile.canEditCompany) return <Notice tone="warn">{text.editRestricted}</Notice>;

  const description = company ? "companyDescription" : "bio";

  return (
    <form className="flex flex-1 flex-col" onSubmit={event => { event.preventDefault(); void save(); }}>
      {activeTab === "settings" ? (
        <div className="flex-1 p-4 sm:p-5">
          <ProfileSettings profile={profile} />
        </div>
      ) : (
        <fieldset disabled={saving} className="flex min-w-0 flex-1 flex-col gap-4 p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {(company ? companyFields : personalFields).map(({ key, label, type, country, image }) => {
              const Wrapper = image ? "div" : "label";
              return (
                <Wrapper key={key} className="min-w-0">
                  <Label>{text[label]}</Label>
                  {image ? (
                    <ImageUpload
                      id={`profile-${key}`}
                      shape={image}
                      value={form[key]}
                      onChange={url => setField(key, url)}
                      placeholder={text.imageDrop}
                      uploadingLabel={text.imageUploading}
                      errorLabel={text.imageError}
                    />
                  ) : country ? (
                    <CountrySelect
                      id={`profile-${key}`}
                      value={form[key]}
                      onChange={code => setField(key, code)}
                      placeholder={text.selectCountry}
                      searchPlaceholder={text.searchCountry}
                      noResults={text.noCountries}
                      clearLabel={company ? undefined : text.clearCountry}
                    />
                  ) : (
                    <TextField
                      id={`profile-${key}`}
                      type={type ?? "text"}
                      required={key === "name" || key === "email" || key === "companyName"}
                      placeholder={text[label]}
                      value={form[key]}
                      onChange={event => setField(key, event.target.value)}
                    />
                  )}
                </Wrapper>
              );
            })}
          </div>
          <label className="flex flex-1 flex-col">
            <Label>{company ? text.description : text.bio}</Label>
            <TextareaField
              fill
              value={form[description]}
              placeholder={company ? text.description : text.bio}
              maxLength={3000}
              onChange={next => setField(description, next)}
            />
          </label>
        </fieldset>
      )}
      <ProfileFooter>
        {dirty && (
          <Button type="button" variant="outline" className="h-10" disabled={saving} onClick={() => void cancel()}>
            {text.cancel}
          </Button>
        )}
        <Button type="submit" className="h-10 gap-2" disabled={saving || !dirty}>
          {saving ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
          {saving ? text.saving : text.save}
        </Button>
      </ProfileFooter>
    </form>
  );
}
