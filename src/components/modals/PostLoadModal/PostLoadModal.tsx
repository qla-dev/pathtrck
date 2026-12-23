import { IconTile } from '../../ui/IconTile';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, FileText, Loader2, Package, Plus, RotateCcw, Save, Send, Sparkles, Truck, X } from 'lucide-react';
import { cn } from '../../../lib/cn';
import { Button } from '../../ui/Button';
import { Notice } from '../../ui/Notice';
import { CargoStep } from './CargoStep';
import { ContactStep } from './ContactStep';
import { RouteStep } from './RouteStep';
import { ReviewStep } from './ReviewStep';
import { LoadDialogs } from './LoadDialogs';
import { STEPS, usePostLoad, type PostLoadForm } from './usePostLoad';
import type { PostLoadModalProps } from './types';

function LoadHeader({ form }: { form: PostLoadForm }) {
  const {
    u,
    lang,
    draft,
    stepIndex,
    step,
    setStep,
    stepCompletion,
    editLoadId,
    opsCompanyId,
    activeTransportOption,
    crmDocumentId,
    crmCompanyId,
    crmQuoteVersionId,
    aiFieldCount,
    aiFieldCountByStep,
    scannedDocuments,
    setViewingDocId,
    onOpenLenaAI,
    setDropzoneOpen,
    onClose,
  } = form;
  const orderTitle = lang === 'de' ? 'Neuer Auftrag / Anfrage' : ['bs', 'hr', 'sr'].includes(lang) ? 'Novi nalog / upit' : 'New order / inquiry';
  const title = editLoadId ? u('postLoadModal.editTitle', '') : opsCompanyId ? orderTitle : u('common.postLoad', '');
  const subtitle = opsCompanyId
    ? ['bs', 'hr', 'sr'].includes(lang)
      ? 'Interni nalog / upit · podaci ostaju u operativi'
      : lang === 'de'
        ? 'Interner Auftrag / Anfrage'
        : 'Internal order / inquiry'
    : u('postLoadModal.subtitle', '');

  return (
    <>
      <header className="flex min-h-16 py-2 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900 md:px-7">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <IconTile className="size-9 rounded-2xl">
            <Package className="h-4 w-4" />
          </IconTile>
          <div className="min-w-0">
            <h2 id="post-load-title" className="truncate text-base font-black leading-tight text-slate-900 dark:text-white md:text-lg">
              {draft.loadTitle.trim() || title}
            </h2>
            <p className="mt-0.5 text-[11px] leading-tight text-slate-500 dark:text-slate-400 sm:text-xs">{subtitle}</p>
          </div>
        </div>
        {crmDocumentId && (
          <span className="max-w-[30%] truncate text-xs font-semibold text-slate-500">
            CRM #{crmDocumentId} · #{crmCompanyId}
            {crmQuoteVersionId ? ` · #${crmQuoteVersionId}` : null}
          </span>
        )}
        {aiFieldCount > 0 && (
          <span className="hidden items-center gap-1 text-xs text-primary lg:inline-flex">
            <Sparkles className="h-3.5 w-3.5" />
            {aiFieldCount} {u('postLoadModal.aiFilledCount', '')}
          </span>
        )}
        {scannedDocuments.length > 0 && (
          <div className="flex max-w-[32%] items-center gap-1.5 overflow-x-auto">
            {scannedDocuments.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setViewingDocId(doc.id)}
                title={u('postLoadModal.scannedDocument', '')}
                className="relative h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 border-primary/40 hover:border-primary transition-colors"
              >
                {doc.imageDataUrl ? (
                  <img src={doc.imageDataUrl} alt="Scanned document" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-primary/10">
                    <FileText className="h-4 w-4 text-primary" />
                  </div>
                )}
                <span className="absolute bottom-0 right-0 flex h-4 w-4 items-center justify-center rounded-tl-md bg-primary">
                  <Sparkles className="h-2.5 w-2.5 text-white" />
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={onOpenLenaAI ?? (() => setDropzoneOpen(true))}
              title={u('postLoadModal.addScannedDocument', '')}
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-slate-300 text-slate-400 hover:border-primary hover:text-primary transition-colors dark:border-slate-700"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        )}
        <span className="hidden text-xs font-semibold text-slate-500 lg:block">
          {activeTransportOption?.label} · {u('postLoadModal.stepLabel', '')} {stepIndex + 1} / {STEPS.length}
        </span>
        <Button
          variant="outline"
          className="h-10 w-10 shrink-0 p-0 text-slate-500"
          onClick={onClose}
          aria-label={u('common.cancel', '')}
        >
          <X className="h-5 w-5" />
        </Button>
      </header>
      <nav className="shrink-0 border-b border-slate-100 px-2 py-3 dark:border-slate-800 sm:px-6">
        <div className="relative flex items-start">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 h-px bg-slate-200 dark:bg-slate-700"
            style={{ left: `${50 / STEPS.length}%`, right: `${50 / STEPS.length}%` }}
          />
          {STEPS.map(({ id, icon: Icon }) => {
            const active = id === step;
            const done = !active && id !== 'review' && stepCompletion[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => setStep(id)}
                aria-current={active ? 'step' : undefined}
                className="relative flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1.5 px-1"
              >
                <span
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                    active
                      ? 'bg-primary text-white'
                      : done
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-200 text-slate-500 dark:bg-slate-800'
                  )}
                >
                  {done ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </span>
                <span
                  className={cn(
                    'text-balance text-[11px] font-bold leading-tight',
                    active ? 'text-primary' : done ? 'text-emerald-600' : 'text-slate-500 dark:text-slate-400'
                  )}
                >
                  {u('postLoadModal.step.' + id, '')}
                  {aiFieldCountByStep[id] > 0 && (
                    <span className="ml-1 inline-flex items-center gap-0.5 text-primary" title={u('postLoadModal.aiFilledCount', '')}>
                      <Sparkles className="h-3 w-3" />
                      {aiFieldCountByStep[id]}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}

function LoadFooter({ form }: { form: PostLoadForm }) {
  const {
    u,
    draft,
    submitError,
    invalidFields,
    startOver,
    isSubmitting,
    onOpenLenaAI,
    setDropzoneOpen,
    savingDraft,
    saveDraft,
    draftSavedAt,
    opsCompanyId,
    opsLabel,
    editLoadId,
    isLastMileEligible,
    openPublication,
    submit,
  } = form;
  const action = opsCompanyId
    ? opsLabel
    : editLoadId
      ? u('common.save', '')
      : u(draft.transportType === 'warehouse' ? 'common.postWarehouse' : 'common.postLoad', '');
  const lastMile = isLastMileEligible && !editLoadId && !opsCompanyId;
  return (
    <footer className="relative z-20 shrink-0 border-t border-slate-100 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900 md:px-7">
      {submitError && (
        <Notice static tone="bad" className="mb-2 max-h-[20dvh] overflow-y-auto text-xs">
          {submitError} {invalidFields.size > 0 && u('postLoadModal.checkHighlightedFields', '')}
        </Notice>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          className="h-10 gap-2 px-3"
          title={u('postLoadModal.startOver', '')}
          aria-label={u('postLoadModal.startOver', '')}
          onClick={() => void startOver()}
          disabled={isSubmitting}
        >
          <RotateCcw className="h-4 w-4" />
          <span className="hidden sm:inline">{u('postLoadModal.startOver', '')}</span>
        </Button>
        {!opsCompanyId && (
          <Button
            variant="outline"
            className="h-10 gap-2 px-3"
            disabled={isSubmitting || savingDraft}
            aria-label={u('postLoadModal.saveDraft', '')}
            title={u('postLoadModal.saveDraft', '')}
            onClick={() => void saveDraft()}
          >
            {savingDraft ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span className="hidden sm:inline">
              {savingDraft ? u('postLoadModal.savingDraft', '') : u('postLoadModal.saveDraft', '')}
              {draftSavedAt && ` · ${draftSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
            </span>
          </Button>
        )}
        <div className="ml-auto flex min-w-0 flex-wrap justify-end gap-2">
          <Button
            variant="secondary"
            className="h-10 gap-2 px-3 text-primary"
            title={u('postLoadModal.fillWithLenaAI', '')}
            aria-label={u('postLoadModal.fillWithLenaAI', '')}
            onClick={onOpenLenaAI ?? (() => setDropzoneOpen(true))}
            disabled={isSubmitting}
          >
            <Sparkles className="h-4 w-4" />
            <span className="hidden sm:inline">{u('postLoadModal.fillWithLenaAI', '')}</span>
          </Button>
          <Button className="h-10 gap-2 px-3" onClick={() => void submit()} disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {isSubmitting ? u('postLoadModal.publishing', '') : action}
          </Button>
        </div>
        {lastMile && (
          <Button
            variant="outline"
            className="min-h-10 w-full gap-2 text-primary lg:w-auto"
            onClick={() => openPublication(true)}
            disabled={isSubmitting}
          >
            <Truck className="h-4 w-4" />
            {u('postLoadModal.publishLastMileButton', '')}
          </Button>
        )}
      </div>
    </footer>
  );
}

// This full-screen editor stays mounted underneath LenaAI, the map pickers and the registration screens.
export function PostLoadModal(props: PostLoadModalProps) {
  const form = usePostLoad(props);
  const { step, contentScrollRef, isLoadingExisting, u } = form;

  return (
    <AnimatePresence>
      {props.isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="post-load-title"
          className="fixed inset-0 z-[200] flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {isLoadingExisting ? (
            <p id="post-load-title" role="status" className="m-auto flex items-center gap-2 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              {u('common.loading', '')}
            </p>
          ) : (
            <>
              <LoadHeader form={form} />
              <div ref={contentScrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-0 sm:px-6 sm:pb-6 sm:pt-0">
                <motion.div key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
                  {step === 'cargo' && <CargoStep form={form} />}
                  {step === 'route' && <RouteStep form={form} />}
                  {step === 'contact' && <ContactStep form={form} />}
                  {step === 'review' && <ReviewStep form={form} />}
                </motion.div>
              </div>
              <LoadFooter form={form} />
              <LoadDialogs form={form} />
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
