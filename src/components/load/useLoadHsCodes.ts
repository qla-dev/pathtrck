import { useEffect, useMemo, useState } from 'react';
import type { HsCodeMatch } from '../../services/api';
import type { Language, Load } from '../../types';
import { resolveHsCodes } from '../modals/scanFieldRows';

function overviewCodes(hsCodes: Load['hsCodes'], goodsType: string) {
  const codes = new Map<string, HsCodeMatch>();
  for (const item of hsCodes ?? []) {
    const code = item.code?.trim();
    if (!code) continue;
    const key = code.replace(/\s+/g, '');
    if (!codes.has(key) || item.description) {
      codes.set(key, { ...item, code, confidence: item.confidence ?? 1 });
    }
  }

  // Older loads may only have the comma-separated list in goods_type.
  if (!codes.size) {
    const parts = goodsType.split(',').map(code => code.trim());
    if (parts.every(code => /^\d{4}(?:\s?\d{2}){1,3}$/.test(code))) {
      for (const code of parts) {
        codes.set(code.replace(/\s+/g, ''), { code, description: '', confidence: 1 });
      }
    }
  }
  return [...codes.values()];
}

export function useLoadHsCodes({ hsCodes, goodsType }: Load, lang: Language) {
  const codes = useMemo(() => overviewCodes(hsCodes, goodsType), [hsCodes, goodsType]);
  const [resolved, setResolved] = useState<HsCodeMatch[]>();

  useEffect(() => {
    setResolved(undefined);
    if (!codes.some(item => !item.description)) return;
    let active = true;
    resolveHsCodes(codes, lang)
      .then(items => { if (active) setResolved(items); })
      .catch(() => { /* Keep the saved codes visible if the catalog is unavailable. */ });
    return () => { active = false; };
  }, [codes, lang]);

  return resolved ?? codes;
}
