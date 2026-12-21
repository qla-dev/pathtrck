import { HeaderButton } from './HeaderButton';
import { FileText } from 'lucide-react';
import type { Language } from '../../types';
import { openReportPreview, type Report } from '../../lib/reportPreview';
import { showError } from '../../lib/swal';

export const ReportButton = ({ report, lang }: { report: Report; lang: Language }) => <HeaderButton
  variant="outline" className="rounded-lg bg-white hover:bg-white hover:text-primary dark:bg-slate-900 dark:hover:bg-slate-900"
  onClick={() => {
    try { openReportPreview(report, lang); }
    catch (error) { void showError(lang === 'bs' ? 'Pregled nije dostupan' : lang === 'de' ? 'Vorschau nicht verfügbar' : 'Preview unavailable', error instanceof Error ? error.message : undefined); }
  }}><FileText className="h-4 w-4" />{lang === 'bs' ? 'PDF izvještaj' : lang === 'de' ? 'PDF-Bericht' : 'PDF report'}</HeaderButton>;
