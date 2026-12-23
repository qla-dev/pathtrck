import {useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react';
import {attachDraft,observeDraft,draftSubscribe,draftVersion,draftSession,flushDraft,finishDraft,type DraftContext,type DraftEntry} from '../services/formDrafts';

export function restoreFormValue(current:any,recovered:any):any {
 if(recovered===undefined)return current;
 if(current&&recovered&&typeof current==='object'&&typeof recovered==='object'&&!Array.isArray(current)&&!Array.isArray(recovered)&&!(current instanceof File)&&!(current instanceof Date)&&!(current instanceof Set))return {...current,...Object.fromEntries(Object.entries(recovered).map(([key,value])=>[key,restoreFormValue(current[key],value)]))};
 return recovered;
}

type RecoveryOptions = {
  active?: boolean;
  scopeReady?: boolean;
  /** An already visible editor (e.g. an empty POS basket) can recover before it starts saving. */
  restoreOnMount?: boolean;
};

export function useFormRecovery<T>(context:DraftContext,values:T,restore:(values:T)=>void,{active=true,scopeReady=true,restoreOnMount=false}:RecoveryOptions={}) {
 useSyncExternalStore(draftSubscribe,draftVersion,draftVersion);const user=draftSession();
 const callback=useRef(restore);
 useLayoutEffect(() => { callback.current = restore; });
 const [binding,setBinding]=useState<{identity:string;entry:DraftEntry}|null>(null);
 const identity=JSON.stringify([user,context.module,context.formKey,context.companyId||0,context.recordKey||'new']);
 const entry=binding?.identity===identity ? binding.entry : null;
 // Only an open editor can request a draft. Detach on close or record change
 // before a pending response can populate a different editor or reopen this one.
 useLayoutEffect(() => {
   if (!user || !scopeReady || (!active && !restoreOnMount)) {
     setBinding(null);
     return;
   }
   // An editor that has just been emptied must stay empty.
   if (!active && entry) return;
   let attached = true;
   const next = attachDraft(context, values, value => {
     if (attached && user === draftSession()) callback.current(value);
   });
   setBinding({ identity, entry: next });
   return () => {
     attached = false;
     next.active = false;
   };
   // The identity selects the draft. Edits to its fields are observed separately below.
 }, [identity, scopeReady, active, restoreOnMount]);
 useEffect(() => {
   if (entry?.active) observeDraft(entry, values, active, context);
 });
 return {
   entry,
   ready: !!entry?.ready,
   status: entry?.filesMissing ? 'Save failed — reselect files unavailable on this device' : entry?.status || 'Loading…',
   flush: async () => {
     if (!entry) throw new Error('Draft is not ready.');
     await flushDraft(entry);
     return entry.id;
   },
   complete: async () => { if (entry) await finishDraft(entry); },
   discard: async () => { if (entry) await finishDraft(entry, true); },
   retry: () => { if (entry) void flushDraft(entry).catch(() => {}); },
 };
}
