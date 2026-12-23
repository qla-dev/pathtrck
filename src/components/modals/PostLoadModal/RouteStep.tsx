import { formSubtitle } from '../../../lib/formSubtitles';
import { Clock3, Loader2, Map as MapGlyphIcon, MapPin, Route, Ship, TrainFront } from 'lucide-react';
import { RoutePreviewMap } from '../../maps/RoutePreviewMap';
import { Button } from '../../ui/Button';
import { Label, SectionCard, TextField } from '../AddWarehouseModal/fields';
import { RouteStopsColumn } from './RouteStopsColumn';
import { RouteStopTimeline } from './RouteStopTimeline';
import { VerticalRoutePoint } from './VerticalRoutePoint';
import { WarehouseLocationFields } from './WarehouseFormFields';
import { withMovedStop } from './routeStops';
import { isContainerTransport } from './types';
import type { PostLoadForm } from './usePostLoad';

export function RouteStep({ form }: { form: PostLoadForm }) {
  const {
    draft,
    setDraft,
    setField,
    lang,
    u,
    invalidClass,
    setAreaMapOpen,
    fieldExample,
    routeStops,
    routeStopName,
    pickupStops,
    deliveryStops,
    removeStop,
    routeDistanceKm,
    measuringRoute,
    routeMapStops,
    drivenRoute,
    setRouteMapOpen,
  } = form;
  const rail = draft.transportType === 'rail';
  if (draft.transportType === 'warehouse')
    return (
      <WarehouseLocationFields
        draft={draft}
        setField={setField}
        setDraft={setDraft}
        u={u}
        lang={lang}
        invalidClass={invalidClass}
        onOpenWarehouseArea={() => setAreaMapOpen(true)}
      />
    );

  return (
    <div className="grid items-stretch gap-3 lg:grid-cols-[1fr_1fr_minmax(17rem,0.8fr)]">
      <RouteStopsColumn form={form} side="pickup" />
      <RouteStopsColumn form={form} side="delivery" />
      <SectionCard
        icon={Route}
        title={u('postLoadModal.routeSummaryTitle', '')}
        subtitle={formSubtitle(lang, 'route')}
        className="min-w-0 h-full" fill
      >
        {isContainerTransport(draft.transportType) ? (
          <div className="flex min-w-0 flex-1 flex-col">
            {draft.pickupPlaceType !== 'Port to Port' && (
              <VerticalRoutePoint
                icon={MapPin}
                iconClassName="bg-emerald-500 shadow-emerald-500/20"
                label={u('postLoadModal.origin', '')}
                value={draft.pickupAddress || draft.pickupCity || '—'}
              />
            )}
            <VerticalRoutePoint
              icon={rail ? TrainFront : Ship}
              iconClassName="bg-primary shadow-sky-500/20"
              label={rail ? u('postLoadModal.railTerminalOfLoading', '') : 'POL'}
              value={draft.pickupPort || '—'}
            />
            <VerticalRoutePoint
              icon={rail ? TrainFront : Ship}
              iconClassName="bg-primary shadow-sky-500/20"
              label={rail ? u('postLoadModal.railTerminalOfDelivery', '') : 'POD'}
              value={draft.deliveryPort || '—'}
              last={draft.deliveryPlaceType === 'Port to Port'}
            />
            {draft.deliveryPlaceType !== 'Port to Port' && (
              <VerticalRoutePoint
                icon={MapPin}
                iconClassName="bg-blue-500 shadow-blue-500/20"
                label={u('postLoadModal.destination', '')}
                value={draft.deliveryAddress || draft.deliveryCity || '—'}
                last
              />
            )}
          </div>
        ) : (
          /* Every stop of the route, in the order it is driven - the pickups first,
             then the deliveries, each keeping the number its card carries, and each
             carrying the controls that change that order. */
          <RouteStopTimeline
            stops={routeStops}
            editable={draft.transportType === 'road'}
            nameOf={routeStopName}
            countOf={(side) => (side === 'pickup' ? pickupStops.length : deliveryStops.length)}
            onMoveStop={(from, target, placeAfter) => setDraft((current) => withMovedStop(current, from, target, placeAfter))}
            onRemove={removeStop}
            u={u}
          />
        )}

        {isContainerTransport(draft.transportType) ? (
          <div className="mt-3">
            <Label>
              {u(rail ? 'postLoadModal.railTransitTime' : 'postLoadModal.transitTime', '')} ({u('postLoadModal.transitDays', '')})
            </Label>
            <TextField
              icon={Clock3}
              inputMode="numeric"
              invalid={form.invalidFields.has('transitDays')}
              value={draft.transitDays}
              onChange={(event) => setField('transitDays', event.target.value.replace(/\D/g, '').slice(0, 3))}
              placeholder={fieldExample('transitDays')}
            />
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>{u('landing.distance', '')}</span>
              <span className="text-primary">
                {measuringRoute ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                ) : routeDistanceKm === null ? (
                  '—'
                ) : (
                  `${routeDistanceKm.toLocaleString()} km`
                )}
              </span>
            </div>
            {routeMapStops.length >= 2 && <RoutePreviewMap stops={routeMapStops} legs={drivenRoute.legs} />}
            <Button
              type="button"
              disabled={!routeDistanceKm}
              onClick={() => setRouteMapOpen(true)}
              className="w-full gap-2 disabled:cursor-not-allowed disabled:bg-sky-300 disabled:text-white disabled:opacity-100 disabled:shadow-none dark:disabled:bg-sky-800"
            >
              <MapGlyphIcon className="h-4 w-4" />
              {u('postLoadModal.showRouteMap', '')}
            </Button>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
