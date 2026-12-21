import { useState } from 'react';
import { Flag } from 'lucide-react';
import { ui } from '../../i18n';
import { countryFlagUrl, getCountryCode } from '../../lib/loadGeo';
import type { Language } from '../../types';

export function getPickupDisplay(location: string | null | undefined, lang: Language) {
  // Imported loads can include a valid city followed by the placeholder country code XX.
  const place = (location ?? '').trim().replace(/(?:^|,\s*)XX$/i, '').trim();
  const hasLocation = Boolean(place && !/^[-–—]+$/.test(place));
  return {
    hasLocation,
    label: hasLocation ? place : ui(lang, 'home.table.unknownPickup', 'Unknown'),
    countryCode: hasLocation ? getCountryCode(place) : '',
  };
}

export function LoadLocationFlag({ countryCode }: { countryCode: string }) {
  const [failedCode, setFailedCode] = useState<string>();
  return countryCode && countryCode !== 'XX' && countryCode !== failedCode
    ? <img src={countryFlagUrl(countryCode)} alt="" onError={() => setFailedCode(countryCode)} className="h-3 w-[18px] shrink-0 rounded-sm object-cover" />
    : <Flag aria-hidden="true" className="h-4 w-[18px] shrink-0 fill-white text-slate-400" strokeWidth={1.5} />;
}
