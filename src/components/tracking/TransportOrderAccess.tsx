import { FileText, UserRound, X } from 'lucide-react';
import { formSubtitle } from '../../lib/formSubtitles';
import { useEffect, useState } from 'react';
import { useFormRecovery, restoreFormValue } from '../../hooks/useFormRecovery';
import { api } from '../../services/api';
import { Label, SelectField, TextareaField, TextField } from '../modals/AddWarehouseModal/fields';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Notice } from '../ui/Notice';
import { OrderDocumentPicker } from '../views/OrderDocumentPicker';
import { documentCopy, useOpsCopy } from '../views/opsCopy';
import { WorkforceDateField } from '../views/workforce/WorkforceDateField';

type Row = Record<string, any>;

export function CustomerOrderAccess({company,order,onChange}:{company:number;order:Row;onChange:()=>void}){
 const {lang}=useOpsCopy(),bs=['bs','hr','sr'].includes(lang),c=(a:string,b:string)=>bs?a:b;
 const [participants,setParticipants]=useState<Row[]>([]),[search,setSearch]=useState(''),[options,setOptions]=useState<Row[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const load=()=>api.transportOrders.participants(order.id).then(r=>setParticipants(r.data));
 useEffect(()=>{void load().catch(()=>{});},[order.id]);
 useEffect(()=>{if(search.trim().length<2){setOptions([]);return;}const timer=setTimeout(()=>{void api.accounting.get<Row>(company,`ops/intake-options?search=${encodeURIComponent(search)}`).then(r=>setOptions(r.data.customers)).catch(e=>setError(e.message));},250);return()=>clearTimeout(timer);},[search,company]);
 const run=async(action:string,body:Row={})=>{setBusy(true);setError('');try{await api.transportOrders.action(order.id,action,body);await load();setSearch('');onChange();}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const current=participants.find(x=>['active','invited'].includes(x.status));
 return <details className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700"><summary className="cursor-pointer font-semibold">{c('Pristup kupca nalogu','Customer access to this order')}</summary><p className="my-2 text-slate-500">{c('Kupac se ne pridružuje timu vaše firme. Pristup važi samo za ovaj nalog.','The customer does not join your team. Access applies to this order only.')}</p>{error&&<Notice tone="bad">{error}</Notice>}{current?<div className="flex flex-wrap items-center gap-3"><p>{current.status==='active'?c('Pristup prihvaćen','Access accepted'):c('Poziv čeka prihvatanje','Invitation awaiting acceptance')}</p><Button size="sm" variant="outline" disabled={busy} onClick={()=>void run('revoke',{revision:current.revision})}>{c('Opozovi pristup','Revoke access')}</Button></div>:<div className="space-y-2"><p>{c('Povezani kupac','Linked customer')}: {order.customer_name||'—'}</p><TextField type="search" value={search} placeholder={c('Pretraži postojećeg kupca ili firmu','Search existing customers or companies')} onChange={e=>setSearch(e.target.value)}/>{options.map(x=><button type="button" key={`${x.type}-${x.id}`} className="block w-full rounded-lg border border-slate-200 p-2 text-left" disabled={busy} onClick={()=>void run('link-customer',{type:x.type,id:x.id})}>{x.name}</button>)}<Button size="sm" disabled={busy||!order.intake?.customer_link} onClick={()=>void run('invite')}>{c('Pozovi kupca na ovaj nalog','Invite customer to this order')}</Button></div>}</details>;
}

export function SupplyChainAccess({ order }: { order: number }) {
  const { lang } = useOpsCopy();
  const regional = ['bs', 'hr', 'sr'].includes(lang);
  const c = (local: string, english: string) => regional ? local : english;
  const [data, setData] = useState<Row | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState({
    company: '', name: '', email: '', phone: '', role: 'exporter',
    required_documents: ['ci', 'pl'], due_date: '', request_note: '',
  });
  const [updates, setUpdates] = useState<Record<string, Row>>({});
  const [roles, setRoles] = useState<Record<string, string>>({});

  useFormRecovery({
    module: 'orders', formKey: 'SupplyChainAccess', recordKey: String(order),
    submitPaths: [`^/transport-orders/${order}/supply-chain$`],
  }, { draft, updates }, recovered => {
    setDraft(previous => restoreFormValue(previous, recovered.draft));
    setUpdates(previous => restoreFormValue(previous, recovered.updates));
  }, { active: true, scopeReady: true });

  const load = async () => {
    setData((await api.transportOrders.supplyChain(order)).data);
  };
  useEffect(() => {
    void load().catch(error => setError(error.message));
  }, [order]);

  const run = async (body: Row) => {
    setBusy(true);
    setError('');
    try {
      setData((await api.transportOrders.action(order, 'supply-chain', body)).data);
      if (body.action === 'invite') {
        setDraft(previous => ({ ...previous, company: '', name: '', email: '', phone: '' }));
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  const documentNames: Record<string, string> = {
    ci: 'Commercial invoice (CI)', pl: 'Packing list (PL)', cmr: 'CMR',
    other: c('Dodatna dokumentacija', 'Additional documentation'),
  };
  const contactFields = [
    { key: 'company', label: c('Firma dobavljača / izvoznika', 'Supplier / exporter company'), type: 'text', maxLength: 255 },
    { key: 'name', label: c('Odgovorna osoba', 'Contact person'), type: 'text', maxLength: 255 },
    { key: 'email', label: 'Email', type: 'email', maxLength: 255 },
    { key: 'phone', label: c('Telefon', 'Phone'), type: 'tel', maxLength: 80 },
  ] as const;
  const roleLabel = c('Uloga', 'Role');
  const clearDueDate = documentCopy(lang)('Ukloni rok za dokumente', 'Clear document due date', 'Dokumentenfrist entfernen');
  const setContactEdit = (id: string, patch: Row) => setUpdates(previous => ({ ...previous, [id]: { ...previous[id], ...patch } }));

  if (!data) return error ? <Notice tone="bad">{error}</Notice> : null;

  return (
    <Card className="shadow-none" contentClassName="p-0">
      <details open={!data.can_manage}>
        <summary className="cursor-pointer px-3 py-3 text-sm font-semibold leading-5">
          {c('Učesnici pošiljke i zahtjevi za dokumente', 'Shipment contacts and document requests')}
        </summary>
        <div className="space-y-3 px-3 pb-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {c('Pristup važi samo za ovaj nalog. Dobavljač ne vidi cijenu transporta ili interne operacije.', 'Access applies to this order only. Suppliers cannot see the transport price or internal operations.')}
          </p>
          {error && <Notice tone="bad">{error}</Notice>}

          {data.can_manage && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                {contactFields.map(({ key, label, type, maxLength }) => (
                  <label key={key} className="min-w-0">
                    <Label>{label}</Label>
                    <TextField type={type} maxLength={maxLength} value={draft[key]}
                      onChange={event => setDraft({ ...draft, [key]: event.target.value })} />
                  </label>
                ))}
                <div className="min-w-0">
                  <Label>{roleLabel}</Label>
                  <SelectField icon={UserRound} aria-label={roleLabel} value={draft.role}
                    onChange={event => setDraft({ ...draft, role: event.target.value })}>
                    <option value="supplier">{c('Dobavljač / prodavac', 'Supplier / seller')}</option>
                    <option value="exporter">{c('Izvoznik', 'Exporter')}</option>
                    <option value="shipper">{c('Pošiljalac', 'Shipper')}</option>
                  </SelectField>
                </div>
                <div className="flex min-w-0 items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <WorkforceDateField lang={lang} label={c('Rok za dokumente', 'Documents due')}
                      value={draft.due_date} onChange={due_date => setDraft(previous => ({ ...previous, due_date }))} />
                  </div>
                  {draft.due_date && (
                    <Button type="button" size="icon" variant="outline" className="rounded-field"
                      aria-label={clearDueDate} onClick={() => setDraft(previous => ({ ...previous, due_date: '' }))}>
                      <X className="size-4" />
                    </Button>
                  )}
                </div>
              </div>

              <fieldset className="min-w-0 space-y-2">
                <legend><Label>{c('Tražena dokumentacija', 'Required documents')}</Label></legend>
                <p className="text-xs text-slate-500 dark:text-slate-400">{formSubtitle(lang, 'requiredDocs')}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {Object.entries(documentNames).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-xs font-semibold">
                      <input type="checkbox" className="size-3.5 accent-primary" checked={draft.required_documents.includes(key)}
                        onChange={event => {
                          const checked = event.target.checked;
                          setDraft(previous => ({
                            ...previous,
                            required_documents: checked
                              ? [...previous.required_documents, key]
                              : previous.required_documents.filter(document => document !== key),
                          }));
                        }} />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="block">
                <Label>{c('Zahtjev / posebne upute', 'Request / special instructions')}</Label>
                <TextareaField value={draft.request_note} maxLength={2000}
                  onChange={request_note => setDraft(previous => ({ ...previous, request_note }))} />
              </label>
              <Button type="button" size="sm"
                disabled={busy || !draft.company.trim() || !draft.name.trim() || !draft.email.trim() || !draft.required_documents.length}
                onClick={() => void run({ action: 'invite', ...draft, due_date: draft.due_date || null })}>
                {c('Pozovi na ovu pošiljku', 'Invite to this shipment')}
              </Button>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {c('Postojeći korisnik dobija poziv u svojim nalozima. Za novog korisnika podijelite link; nakon registracije i potvrde e-maila može prihvatiti poziv.', 'Existing users receive an invitation in their orders. Share the link with new users; they can accept after signing up and verifying their email.')}
              </p>
            </div>
          )}

          {data.contacts.map((contact: Row) => {
            const edits = updates[contact.id] || {};
            const role = roles[contact.id] || contact.required_documents[0];
            const docs = contact.requirements.flatMap((requirement: Row) => requirement.documents);
            const contactAction = { contact_id: contact.id, revision: contact.revision };
            const documentLabel = c('Dostavljam dokument', 'Document to supply');
            return (
              <section key={contact.id} className="space-y-3 border-t border-slate-200 pt-3 dark:border-slate-700">
                <div className="flex flex-wrap justify-between gap-2">
                  <div className="min-w-0 break-words text-sm">
                    <h4 className="font-semibold">{contact.company} · {contact.name}</h4>
                    <p>{contact.role} · {contact.email} · {contact.phone}</p>
                    <p className="text-xs text-slate-500">
                      {contact.status === 'revoked' ? c('Pristup opozvan', 'Access revoked')
                        : contact.access === 'active' ? c('Pristup prihvaćen', 'Access accepted') : c('Poziv na čekanju', 'Invitation pending')}
                      {contact.due_date && ` · ${contact.due_date}`}
                    </p>
                  </div>
                  {data.can_manage && contact.status !== 'revoked' && (
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" size="sm" variant="outline"
                        onClick={() => void navigator.clipboard.writeText(`${window.location.origin}/?supply_order=${order}`).catch(error => setError(error.message))}>
                        {c('Kopiraj pozivni link', 'Copy invitation link')}
                      </Button>
                      <Button type="button" size="sm" variant="outline" disabled={busy}
                        onClick={() => void run({ action: 'revoke', ...contactAction })}>
                        {c('Opozovi pristup', 'Revoke access')}
                      </Button>
                    </div>
                  )}
                </div>

                {contact.request_note && <Notice tone="info">{contact.request_note}</Notice>}
                <ul className="space-y-1 text-sm">
                  {contact.requirements.map((requirement: Row) => (
                    <li key={requirement.role}>
                      {documentNames[requirement.role]} · {requirement.status === 'reviewed' ? c('Provjereno', 'Reviewed')
                        : requirement.status === 'supplied' ? c('Dostavljeno — čeka pregled', 'Supplied — awaiting review') : c('Traži se', 'Requested')}
                      {requirement.documents.map((doc: Row) => (
                        <button type="button" key={doc.id} className="ml-2 text-sky-700 underline dark:text-sky-300"
                          onClick={() => void api.transportOrders.document(order, doc.id, doc.name).catch(error => setError(error.message))}>
                          {doc.name}
                        </button>
                      ))}
                    </li>
                  ))}
                </ul>

                {data.can_manage && !contact.required_documents.includes('other') && contact.status !== 'revoked' && (
                  <Button type="button" size="sm" variant="outline" disabled={busy}
                    onClick={() => void run({ action: 'update', ...contactAction, required_documents: [...contact.required_documents, 'other'] })}>
                    {c('Zatraži dodatni dokument', 'Request an additional document')}
                  </Button>
                )}

                {!data.can_manage && contact.status !== 'revoked' && (
                  <>
                    <div>
                      <Label>{documentLabel}</Label>
                      <SelectField icon={FileText} aria-label={documentLabel} value={role}
                        onChange={event => setRoles({ ...roles, [contact.id]: event.target.value })}>
                        {contact.required_documents.map((key: string) => <option key={key} value={key}>{documentNames[key]}</option>)}
                      </SelectField>
                    </div>
                    <OrderDocumentPicker company={0} order={order} portalOrder={order}
                      documentRole={role as 'ci' | 'pl' | 'cmr' | 'other'} documents={docs} value={[]} selectable={false}
                      onChange={() => {}} onDocuments={() => void load()} onBusy={setBusy} disabled={busy} />
                    <label className="flex items-center gap-2 text-xs font-semibold">
                      <input type="checkbox" className="size-3.5 accent-primary" checked={edits.cargo_ready ?? contact.cargo_ready}
                        onChange={event => setContactEdit(contact.id, { cargo_ready: event.target.checked })} />
                      {c('Roba je spremna za preuzimanje', 'Cargo is ready for pickup')}
                    </label>
                    {[
                      { key: 'pickup_address', label: c('Adresa preuzimanja', 'Pickup address'), type: 'text', maxLength: 500 },
                      { key: 'phone', label: c('Telefon odgovorne osobe', 'Contact phone'), type: 'tel', maxLength: 80 },
                      { key: 'pickup_note', label: c('Napomena za preuzimanje', 'Pickup instructions'), type: 'text', maxLength: 2000 },
                    ].map(({ key, label, type, maxLength }) => (
                      <label className="block" key={key}>
                        <Label>{label}</Label>
                        <TextField type={type} maxLength={maxLength} value={edits[key] ?? contact[key] ?? ''}
                          onChange={event => setContactEdit(contact.id, { [key]: event.target.value })} />
                      </label>
                    ))}
                    <Button type="button" size="sm" disabled={busy}
                      onClick={() => void run({ action: 'update', ...contactAction, ...edits })}>
                      {c('Potvrdi podatke za preuzimanje', 'Confirm pickup details')}
                    </Button>
                  </>
                )}

                {data.can_manage && (
                  <p className="text-sm">
                    {contact.cargo_ready ? c('Roba spremna', 'Cargo ready') : c('Čeka se potvrda spremnosti robe', 'Awaiting cargo readiness')} · {contact.pickup_address || '—'} · {contact.pickup_note || '—'}
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </details>
    </Card>
  );
}
