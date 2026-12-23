export type FleetTrackingMode = 'both' | 'loads' | 'tours';

type TrackingProfile = {
  id: number;
  have_fleet?: boolean;
  fleet_tracking_mode?: FleetTrackingMode | null;
};

const storageKey = (id: number) => `freightbook:fleet-tracking:${id}`;

/** Older profile APIs omit the setting. Keep it per account until the server supports it. */
export function fleetTrackingMode(user: TrackingProfile): FleetTrackingMode {
  if (user.fleet_tracking_mode) return user.fleet_tracking_mode;
  try {
    const saved = localStorage.getItem(storageKey(user.id));
    if (saved === 'loads' || saved === 'tours') return saved;
  } catch { /* Browser storage may be disabled. */ }
  return 'both';
}

export function rememberTrackingMode(user: TrackingProfile, mode: FleetTrackingMode) {
  try {
    if (user.fleet_tracking_mode) localStorage.removeItem(storageKey(user.id));
    else localStorage.setItem(storageKey(user.id), mode);
  } catch { /* The saved profile still supplies the mode for this session. */ }
}

export function trackingOptions(user: TrackingProfile | null, globalTracking: boolean) {
  const visible = globalTracking || !!user?.have_fleet;
  const mode: FleetTrackingMode = user?.have_fleet ? fleetTrackingMode(user) : globalTracking ? 'both' : 'loads';
  return { visible, mode };
}
