import { formSubtitle } from '../../../lib/formSubtitles';
import { CalendarDays, Flag, MapPin, Route } from 'lucide-react';
import { Label, SectionCard, TextField } from '../../modals/AddWarehouseModal/fields';
import { useOrderCopy } from './useOrderCopy';
import type { IntakeDraft, OrderIntake } from './useOrderIntake';

export function OrderRoute({ draft, patch }: { draft: IntakeDraft; patch: OrderIntake['patch'] }) {
  const { lang, label, copy } = useOrderCopy();
  return (
    <SectionCard
      icon={Route}
      title={copy('Ruta i termini', 'Route and dates', 'Route und Termine')}
      subtitle={formSubtitle(lang, 'orderRoute')}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="min-w-0">
          <Label>{label('Polazište', 'Startort')}</Label>
          <TextField
            icon={MapPin}
            maxLength={255}
            value={draft.route.from ?? ''}
            onChange={(event) => patch({ route: { ...draft.route, from: event.target.value } })}
          />
        </label>
        <label className="min-w-0">
          <Label>{label('Odredište', 'Zielort')}</Label>
          <TextField
            icon={Flag}
            maxLength={255}
            value={draft.route.to ?? ''}
            onChange={(event) => patch({ route: { ...draft.route, to: event.target.value } })}
          />
        </label>
        <label className="min-w-0">
          <Label>{label('Planirani početak', 'Geplanter Beginn')}</Label>
          <TextField
            icon={CalendarDays}
            type="date"
            className="min-w-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:left-2 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0 dark:[color-scheme:dark]"
            value={draft.planned_start_at}
            max={draft.planned_end_at || undefined}
            onChange={(event) => patch({ planned_start_at: event.target.value })}
          />
        </label>
        <label className="min-w-0">
          <Label>{label('Planirani završetak', 'Geplantes Ende')}</Label>
          <TextField
            icon={CalendarDays}
            type="date"
            className="min-w-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:left-2 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0 dark:[color-scheme:dark]"
            value={draft.planned_end_at}
            min={draft.planned_start_at || undefined}
            onChange={(event) => patch({ planned_end_at: event.target.value })}
          />
        </label>
      </div>
    </SectionCard>
  );
}
