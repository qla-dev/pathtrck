import { Navigation2 } from 'lucide-react';
import { ui } from '../../i18n';
import type { Language, Role } from '../../types';

export function trackingNavItem(lang: Language, role: Role) {
  return {
    id: 'tracking',
    icon: Navigation2,
    label: role === 'master' || role === 'superadmin'
      ? ui(lang, 'nav.globalTracking', 'Global Tracking')
      : ui(lang, 'nav.liveTracking', 'Live tracking'),
  };
}
