import { formSubtitle } from '../../../lib/formSubtitles';
import { Box, Boxes, Package, Weight } from 'lucide-react';
import { Label, SectionCard, TextField } from '../../modals/AddWarehouseModal/fields';
import { useOrderCopy } from './useOrderCopy';
import type { IntakeDraft, OrderIntake } from './useOrderIntake';

export function OrderCargo({ cargo, patch }: { cargo: IntakeDraft['cargo']; patch: OrderIntake['patch'] }) {
  const { lang, label, copy } = useOrderCopy();
  const measures = [
    ['weight_kg', label('Težina (kg)', 'Gewicht (kg)'), Weight],
    ['volume_m3', label('Zapremina (m³)', 'Volumen (m³)'), Box],
    ['pallets', label('Broj paleta', 'Palettenanzahl'), Boxes],
  ] as const;
  return (
    <SectionCard
      icon={Package}
      title={copy('Specifikacije robe', 'Cargo details', 'Warendetails')}
      subtitle={formSubtitle(lang, 'orderCargo')}
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <label className="col-span-full">
          <Label>{label('Roba', 'Ware')}</Label>
          <TextField
            icon={Package}
            placeholder={copy('Naziv ili opis robe', 'Cargo name or description', 'Warenbezeichnung oder Beschreibung')}
            value={cargo.goods_type ?? ''}
            maxLength={255}
            onChange={(event) => patch({ cargo: { ...cargo, goods_type: event.target.value } })}
          />
        </label>
        {measures.map(([key, text, icon]) => (
          <label key={key} className={key === 'pallets' ? 'col-span-2 min-w-0 sm:col-span-1' : 'min-w-0'}>
            <Label>{text}</Label>
            <TextField
              type="number"
              min={0}
              step={key === 'pallets' ? 1 : 'any'}
              icon={icon}
              value={cargo[key] ?? ''}
              onChange={(event) => patch({ cargo: { ...cargo, [key]: event.target.value } })}
            />
          </label>
        ))}
      </div>
    </SectionCard>
  );
}
