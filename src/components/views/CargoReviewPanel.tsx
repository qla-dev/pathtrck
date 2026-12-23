import { formSubtitle } from '../../lib/formSubtitles';
import { ClipboardCheck, FileCheck2 } from 'lucide-react';
import type { Language } from '../../types';
import { Label, TextareaField, TextField } from '../modals/AddWarehouseModal/fields';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Notice } from '../ui/Notice';
import { StatusBadge, type StatusTone } from '../ui/StatusBadge';
import { DocumentReceipt, EvidenceFields, IntakeDocuments, ReceiptStatus, useDocumentCopy, type DocumentSources } from './DocumentReceipt';
import { OrderDocumentPicker } from './OrderDocumentPicker';
import { OpsLanguage, useOpsCopy } from './opsCopy';
import { useCargoReview, type CargoReviewOptions, type CargoReviewState } from './useCargoReview';

type Props = CargoReviewOptions & DocumentSources & { lang?: Language };
type Row = Record<string, any>;
const fields: Record<string, [string, string, string]> = {
  goods_type: ['Vrsta robe', 'Goods description', 'Warenart'],
  cargo_type: ['Tip tereta', 'Cargo type', 'Ladungsart'],
  weight_kg: ['Težina (kg)', 'Weight (kg)', 'Gewicht (kg)'],
  volume_m3: ['Zapremina (m³)', 'Volume (m³)', 'Volumen (m³)'],
  pallets: ['Broj paleta', 'Pallet count', 'Palettenanzahl'],
  quantity_measure: ['Količina / pakovanje', 'Quantity / packaging', 'Menge / Verpackung'],
  length_m: ['Dužina (m)', 'Length (m)', 'Länge (m)'],
  width_m: ['Širina (m)', 'Width (m)', 'Breite (m)'],
  height_m: ['Visina (m)', 'Height (m)', 'Höhe (m)'],
};

export function CargoReviewPanel(props: Props) {
  const { lang } = useOpsCopy();
  return <OpsLanguage.Provider value={props.lang || lang}><CargoReviewContent {...props} /></OpsLanguage.Provider>;
}

function CargoReviewContent(props: Props) {
  const { lang } = useOpsCopy();
  const { company, order, files, orderDocuments, source, documentIntake } = props;
  const state = useCargoReview(props);
  const { busy, error, data, load, expanded, setExpanded, reason, setReason, run } = state;
  const c = useDocumentCopy();
  const review = data?.review || {};
  const { canReceive } = state;
  const pending = ['pending_customer', 'rejected', 'review_required'].includes(review.status);

  return (
    <>
      {documentIntake && <IntakeDocuments state={state} company={company} order={order}
        files={files} orderDocuments={orderDocuments} source={source} />}
      {error && <Notice tone="bad">{error}</Notice>}
      {data?.available && (
        <Card className="@container/review min-w-0 shadow-none" contentClassName="space-y-3 p-3"
          icon={ClipboardCheck}
        subtitle={formSubtitle(lang, documentIntake ? 'receipt' : 'priceReview')}
          title={
            <h3 className="font-bold">
              {documentIntake ? c('Prijem i provjera', 'Receipt and review', 'Empfang und Prüfung')
                : c('Provjera robe i cijene', 'Cargo and price review', 'Waren- und Preisprüfung')}
            </h3>
          }
          headerAction={documentIntake ? <ReceiptStatus state={state} /> : (
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void load()}>
              {c('Osvježi', 'Refresh', 'Aktualisieren')}
            </Button>
          )}
        >
          {pending && (
            <Notice tone="bad">
              {c('Operacije su zaustavljene do prihvatanja podataka i cijene.',
                'Operations are on hold until the customer accepts the cargo data and price.',
                'Die Abläufe sind bis zur Annahme der Angaben und des Preises ausgesetzt.')}
              {review.status === 'rejected' && ' ' + c('Kupac je odbio prijedlog. Potreban je novi prijedlog.',
                'The customer rejected the proposal. A revised proposal is required.',
                'Der Kunde hat den Vorschlag abgelehnt. Ein neuer Vorschlag ist erforderlich.')}
            </Notice>
          )}
          {documentIntake && <DocumentReceipt state={state} />}
          {review.revision > 0 && <ReviewSummary review={review} docs={state.docs} />}
          {(data.agreed_total != null || data.can_report || canReceive) && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              {data.agreed_total != null && (
                <p>{c('Ugovorena cijena', 'Agreed total', 'Vereinbarter Preis')}
                  <strong className="ml-2 text-sm text-slate-800 dark:text-white">{data.agreed_total} {data.currency}</strong>
                </p>
              )}
              {canReceive && (
                <Button type="button" size="sm" className="gap-1.5 shadow-none" disabled={busy || !state.validPair} onClick={() => void run('receive')}>
                  <FileCheck2 className="h-4 w-4" />
                  {c('Potvrdi prijem', 'Confirm receipt', 'Empfang bestätigen')}
                </Button>
              )}
              {data.can_report && (
                <Button type="button" size="sm" variant="outline" aria-expanded={expanded} disabled={busy} onClick={() => setExpanded(!expanded)}>
                  {expanded ? c('Zatvori provjeru', 'Close review', 'Prüfung schließen')
                    : c('Provjeri robu i cijenu', 'Review cargo and price', 'Waren und Preis prüfen')}
                </Button>
              )}
            </div>
          )}
          {data.can_confirm && (
            <div className="space-y-2">
              <label className="block">
                <Label>{c('Napomena uz odluku', 'Decision note', 'Anmerkung zur Entscheidung')}</Label>
                <TextareaField value={reason} onChange={setReason} maxLength={2000} />
              </label>
              <div className="flex flex-wrap gap-2">
                <Button type="button" disabled={busy || reason.trim().length < 5} onClick={() => void run('approve')}>
                  {c('Prihvati podatke i ukupnu cijenu', 'Accept cargo data and total price', 'Angaben und Gesamtpreis akzeptieren')}
                </Button>
                <Button type="button" variant="outline" disabled={busy || reason.trim().length < 5} onClick={() => void run('reject')}>
                  {c('Odbij prijedlog', 'Reject proposal', 'Vorschlag ablehnen')}
                </Button>
              </div>
            </div>
          )}
          {data.can_report && expanded && <ReviewForm state={state} options={props} />}
          {((data.can_report && expanded) || data.can_confirm || review.revision > 0) && (
            <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
              {c('Kupac potvrđuje promjenu ugovorene cijene. Izvorna ponuda ostaje u historiji, a fakturisanje i knjiženje u Računovodstvu.',
                'The customer must accept price changes. The original offer stays in the history. Invoicing and posting remain in Accounting.',
                'Preisänderungen erfordern die Zustimmung des Kunden. Das ursprüngliche Angebot bleibt im Verlauf. Rechnungen und Buchungen bleiben in der Buchhaltung.')}
            </p>
          )}
        </Card>
      )}
    </>
  );
}

function ReviewSummary({ review, docs }: { review: Row; docs: Row[] }) {
  const c = useDocumentCopy();
  const statuses: Record<string, [StatusTone, string]> = {
    pending_customer: ['warn', c('Čeka kupca', 'Awaiting customer', 'Wartet auf Kunden')],
    accepted: ['ok', c('Prihvaćeno', 'Accepted', 'Akzeptiert')],
    rejected: ['bad', c('Odbijeno', 'Rejected', 'Abgelehnt')],
    verified: ['ok', c('Dokumenti odgovaraju', 'Documents match', 'Dokumente stimmen überein')],
    review_required: ['warn', c('Ponoviti provjeru', 'Review again', 'Erneut prüfen')],
  };
  const status = statuses[review.status];
  return (
    <div className="space-y-1.5 text-sm [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center gap-2 font-semibold">
        {c('Prijedlog', 'Proposal', 'Vorschlag')} #{review.revision}
        {status && <StatusBadge tone={status[0]}>{status[1]}</StatusBadge>}
      </div>
      <p>{c('Prethodna i predložena cijena', 'Previous and proposed totals', 'Bisheriger und vorgeschlagener Preis')} · <strong>{review.previous_total} → {review.proposed_total} {review.currency}</strong></p>
      <p>{c('Osnov obračuna', 'Pricing basis', 'Preisgrundlage')} · {review.pricing_basis}</p>
      <p>{c('Razlog', 'Reason', 'Grund')} · {review.reason}</p>
      {Object.entries<Row>(review.changes || {}).map(([key, change]) => (
        <p key={key}>{fields[key] ? c(...fields[key]) : key} · <strong>{String(change.before ?? '—')} → {String(change.after ?? '—')}</strong></p>
      ))}
      <p className="text-xs text-slate-500">
        {c('Dokazi', 'Evidence', 'Nachweise')} · {(review.document_ids || []).map((id: number) => docs.find(doc => Number(doc.id) === id)?.name || '#' + id).join(' · ')}
      </p>
      <p className="text-xs text-slate-500">
        {c('Prijavio korisnik', 'Reported by user', 'Gemeldet von Benutzer')} #{review.reported_by} · {review.reported_at}
        {review.decided_by && ` · ${c('Odluka korisnika', 'Decision by user', 'Entscheidung von Benutzer')} #${review.decided_by} · ${review.decided_at}`}
      </p>
    </div>
  );
}

function ReviewForm({ state, options }: { state: CargoReviewState; options: CargoReviewOptions }) {
  const { documentIntake, company, order } = options;
  const { data, docs, busy, setBusy, actual, setActual, total, setTotal, basis, setBasis,
    reason, setReason, received, setReceived, validPair, updateDocuments, run } = state;
  const c = useDocumentCopy();
  return (
    <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
      {!documentIntake && company && order && (
        <OrderDocumentPicker company={company} order={order} documents={docs} value={[]} selectable={false}
          onChange={() => {}} onDocuments={updateDocuments} onBusy={setBusy} disabled={busy} />
      )}
      <EvidenceFields state={state} />
      <p className="text-xs text-slate-500">
        {c('Ručno unesite podatke iz komercijalne fakture i pakirne liste. Izmjena ugovorenih uslova traži potvrdu kupca.',
          'Enter the actual invoice and packing list details manually. Changes to agreed terms require customer acceptance.',
          'Angaben aus Handelsrechnung und Packliste manuell eingeben. Änderungen erfordern die Zustimmung des Kunden.')}
      </p>
      <div className="grid gap-3 @sm/review:grid-cols-2 @2xl/review:grid-cols-3">
        {Object.entries(fields).map(([key, labels]) => (
          <label key={key} className="min-w-0">
            <Label>{c(...labels)}</Label>
            <TextField disabled={busy} type={['goods_type', 'cargo_type', 'quantity_measure'].includes(key) ? 'text' : 'number'}
              min="0" step={key === 'pallets' ? '1' : 'any'} value={actual[key] ?? ''}
              onChange={event => setActual({ ...actual, [key]: event.target.value })} />
          </label>
        ))}
      </div>
      <div className="grid gap-3 @lg/review:grid-cols-2">
        <label>
          <Label>{c('Predložena ukupna cijena', 'Proposed total price', 'Vorgeschlagener Gesamtpreis')} ({data?.currency})</Label>
          <TextField type="number" min="0.01" step="0.01" value={total} onChange={event => setTotal(event.target.value)} />
        </label>
        <label>
          <Label>{c('Osnov obračuna / promjene cijene', 'Pricing basis / reason for the price change', 'Preisgrundlage / Änderungsgrund')}</Label>
          <TextField value={basis} onChange={event => setBasis(event.target.value)}
            placeholder={c('npr. stvarna težina × ugovorena tarifa', 'e.g., actual weight × agreed rate', 'z. B. Gewicht × vereinbarter Tarif')} />
        </label>
      </div>
      <label className="block">
        <Label>{c('Razlog provjere ili korekcije', 'Reason for the review or amendment', 'Grund für Prüfung oder Korrektur')}</Label>
        <TextareaField value={reason} onChange={setReason} maxLength={2000} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={received} onChange={event => setReceived(event.target.checked)} />
        {c('Potvrđujem prijem i provjeru komercijalne fakture i pakirne liste.',
          'I confirm that the commercial invoice and packing list have been received and reviewed.',
          'Ich bestätige Empfang und Prüfung der Handelsrechnung und Packliste.')}
      </label>
      <Button type="button" disabled={busy || !received || !validPair || reason.trim().length < 5 || basis.trim().length < 3 || !(Number(total) > 0)}
        onClick={() => void run('report')}>
        {c('Potvrdi provjeru / pošalji prijedlog kupcu', 'Confirm review / send proposal to customer', 'Prüfung bestätigen / Vorschlag senden')}
      </Button>
    </div>
  );
}
