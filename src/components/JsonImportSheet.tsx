import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, errorText } from '../lib/api';
import { useTaxonomy } from '../pages/Practice';
import { toast } from './Toast';
import { Button, inputCls, Sheet } from './ui';

export interface ImportReport {
  kind: 'test' | 'questions';
  dryRun: boolean;
  total: number;
  created: number;
  reused: number;
  errors: Array<{ path: string; reason: string }>;
  test: { id: string; title: string; questions: number } | null;
}

// Joylangan JSON oyna tasodifan yopilsa ham yo'qolmasin (sahifa ochiq turguncha saqlanadi)
let draft = '';

/**
 * Tayyor test (butun imtihon) yoki savollar — yagona JSON format: tekshirish va import (POST /tests/import).
 * Ilovada savol yoki testni qo'lda yaratish yo'q: bankka ham, testlarga ham faqat shu yo'l bilan qo'shiladi.
 */
export function JsonImportPanel() {
  const qc = useQueryClient();
  const tax = useTaxonomy();
  const [text, setText] = useState(draft);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [busy, setBusy] = useState<'check' | 'import' | null>(null);

  const edit = (t: string) => {
    draft = t;
    setText(t);
    setReport(null);
  };

  const run = async (dryRun: boolean) => {
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch (e) {
      toast(`JSON xato: ${(e as Error).message}`, { kind: 'error' });
      return;
    }
    setBusy(dryRun ? 'check' : 'import');
    try {
      const r = await api<ImportReport>('/tests/import', { body: { json, dryRun } });
      setReport(r);
      if (!dryRun && (r.test || r.created + r.reused > 0)) {
        void qc.invalidateQueries({ queryKey: ['tests-all'] });
        void qc.invalidateQueries({ queryKey: ['templates'] });
      }
      if (!dryRun && !r.errors.length) toast(r.test ? `Test yaratildi: ${r.test.title}` : `${r.created} ta savol qo'shildi`, { icon: '✅' });
    } catch (e) {
      toast(errorText(e), { kind: 'error' });
    } finally {
      setBusy(null);
    }
  };
  const example = async () => {
    try {
      edit(JSON.stringify(await api('/tests/import/example'), null, 2));
    } catch (e) {
      toast(errorText(e), { kind: 'error' });
    }
  };

  return (
    <>
      <p className="mb-2 text-sm text-hint">
        Savol va testlar faqat shu yagona format orqali qo'shiladi — ilovada qo'lda yaratish yo'q. To'liq test:{' '}
        <code>{'{ "title", "modules": [ { "section", "minutes", "questions": [ … ] } ] }'}</code>. Faqat savollar (bankka):{' '}
        <code>{'{ "questions": [ … ] }'}</code>. Savol: <code>skill</code>, <code>difficulty</code>, <code>passage</code>, <code>question</code>,{' '}
        <code>choices</code> (4 ta; Math'da yozma javobda yo'q), <code>answer</code> (A–D yoki son), <code>explanation</code>, <code>figure</code> (SVG). Test
        faqat hamma savol to'g'ri bo'lsa yaratiladi; hamma o'quvchi bir xil savollarni oladi.
      </p>
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <input
          type="file"
          accept=".json,application/json,.txt"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void f.text().then(edit);
          }}
        />
        <button className="text-sm text-link" onClick={() => void example()}>
          Namuna
        </button>
      </div>
      <textarea
        className={`${inputCls} font-mono text-xs`}
        rows={12}
        value={text}
        onChange={(e) => edit(e.target.value)}
        spellCheck={false}
        placeholder='{ "title": "SAT Practice Test 1", "modules": [ … ] }'
      />
      <div className="mt-2 flex gap-2">
        <Button variant="secondary" disabled={!text.trim()} loading={busy === 'check'} onClick={() => void run(true)}>
          🔍 Tekshirish
        </Button>
        <Button disabled={!text.trim()} loading={busy === 'import'} onClick={() => void run(false)}>
          📥 Import
        </Button>
      </div>
      {report && (
        <div className="mt-3 text-sm">
          <div className="mb-1 font-semibold">
            {report.errors.length
              ? `${report.errors.length} ta xato — ${report.kind === 'test' ? 'test yaratilmadi' : "to'g'ri savollar qo'shildi"}`
              : report.dryRun
                ? `✅ Hammasi to'g'ri — ${report.total} ta savol`
                : report.test
                  ? `✅ Test yaratildi: «${report.test.title}» — ${report.test.questions} ta savol`
                  : `✅ ${report.created} ta yangi savol qo'shildi`}
          </div>
          {!report.dryRun && (report.created > 0 || report.reused > 0) && (
            <div className="mb-1 text-xs text-hint">
              Yangi: {report.created} · bankda bor edi (qayta ishlatildi): {report.reused}
            </div>
          )}
          {report.errors.map((e, i) => (
            <div key={i} className="mb-1 rounded-lg bg-red-500/10 p-2 text-xs">
              <b>{e.path || 'JSON'}</b>: {e.reason}
            </div>
          ))}
        </div>
      )}
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer text-hint">Ko'nikmalar (skill) ro'yxati</summary>
        <div className="mt-2 grid gap-1 sm:grid-cols-2">
          {(tax.data ?? []).flatMap((d) =>
            d.skills.map((sk) => (
              <div key={sk.id}>
                <code>{sk.id}</code> — {sk.name} <span className="text-hint">({d.section === 'MATH' ? 'Math' : 'R&W'})</span>
              </div>
            )),
          )}
        </div>
      </details>
    </>
  );
}

export function JsonImportSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="📥 Tayyor test yoki savollar (JSON)" wide>
      <JsonImportPanel />
    </Sheet>
  );
}
