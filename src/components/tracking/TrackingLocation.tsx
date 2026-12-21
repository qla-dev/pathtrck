import type { Language } from '../../types';
import { cn } from '../../lib/cn';
import { getPickupDisplay, LoadLocationFlag } from '../load/LoadLocationFlag';
import { TableText } from '../ui/DataTable';

export function TrackingLocation({ lang, city, countryCode, className }: {
  lang: Language; city: string; countryCode?: string; className?: string;
}) {
  const { hasLocation, label } = getPickupDisplay(city, lang);
  const code = countryCode?.trim().toUpperCase() ?? '';
  const country = hasLocation && /^[A-Z]{2}$/.test(code) && code !== 'XX' ? code : '';
  const place = country && !label.toUpperCase().endsWith(`, ${country}`) ? `${label}, ${country}` : label;
  return (
    <span className={cn('flex min-w-0 items-center gap-1.5', className)}>
      <LoadLocationFlag countryCode={country} />
      <TableText className="min-w-0 max-w-full">{place}</TableText>
    </span>
  );
}
