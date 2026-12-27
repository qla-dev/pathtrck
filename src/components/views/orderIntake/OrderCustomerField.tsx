import { useId, useState } from 'react';
import { Building2, Check, UserRound } from 'lucide-react';
import { Label, TextField } from '../../modals/AddWarehouseModal/fields';
import { useOrderCopy } from './useOrderCopy';
import type { CustomerOption, IntakeDraft, OrderIntake } from './useOrderIntake';

export function OrderCustomerField({
  draft,
  options,
  patch,
}: {
  draft: IntakeDraft;
  options: CustomerOption[];
  patch: OrderIntake['patch'];
}) {
  const { label } = useOrderCopy();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const expanded = open && !draft.customer_link_id && options.length > 0;
  const customer = label('Klijent', 'Kunde');
  const types = {
    partner: label('Kupci', 'Geschäftspartner'),
    customer: label('Kupac', 'Kunde'),
    company: label('Kompanija', 'Unternehmen'),
  };
  const choose = (option: CustomerOption) => {
    patch({ customer_name: option.name, customer_link_id: option.id, customer_link_type: option.type });
    setOpen(false);
  };

  return (
    <div className="relative min-w-0">
      <Label>{customer}</Label>
      <TextField
        icon={draft.customer_link_id ? Check : Building2}
        role="combobox"
        aria-label={customer}
        aria-autocomplete="list"
        autoComplete="off"
        maxLength={255}
        aria-expanded={expanded}
        aria-controls={expanded ? listId : undefined}
        aria-activedescendant={expanded && active >= 0 ? `${listId}-${active}` : undefined}
        value={draft.customer_name}
        placeholder={label('Počnite unositi ime kupca ili kompanije', 'Kunden- oder Firmennamen eingeben')}
        onFocus={() => {
          setActive(-1);
          setOpen(true);
        }}
        onBlur={() => setOpen(false)}
        onChange={(event) => {
          setOpen(true);
          setActive(-1);
          patch({ customer_name: event.target.value, customer_link_id: null, customer_link_type: undefined });
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && expanded) {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
          } else if (event.key === 'Enter' && expanded && options[active]) {
            event.preventDefault();
            choose(options[active]);
          } else if (options.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault();
            setOpen(true);
            const next = event.key === 'ArrowDown' ? (active + 1) % options.length : (active <= 0 ? options.length : active) - 1;
            setActive(next);
            document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' });
          }
        }}
      />
      {expanded && (
        <div
          role="listbox"
          id={listId}
          aria-label={customer}
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-52 overflow-y-auto rounded-field border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          {options.map((option, index) => (
            <button
              type="button"
              key={`${option.type}-${option.id}`}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              tabIndex={-1}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold hover:bg-slate-50 aria-selected:bg-primary/10 aria-selected:text-primary dark:hover:bg-slate-800"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(option)}
            >
              <UserRound className="size-3.5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 break-words">{option.name}</span>
              <span className="text-[11px] font-normal text-slate-500">{types[option.type]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
