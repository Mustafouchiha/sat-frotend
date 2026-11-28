import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { JsonImportSheet } from '../../components/JsonImportSheet';
import { Page } from '../../components/Layout';
import { toast } from '../../components/Toast';
import { Badge, Button, Card, Field, inputCls, Loading, Segmented, Sheet } from '../../components/ui';
import { api, errorText } from '../../lib/api';
import { confirmDialog } from '../../lib/telegram';
import { useTaxonomy } from '../Practice';

interface TestRow {
  id: string;
  title: string;
  description: string | null;
  type: string;
  adaptive: boolean;
  isPublic: boolean;
  sections: string[];
  moduleCount: number;
  questionCount: number;
  durationMin: number;
  /** AI savol yozayotgan/yozgan test */
  ai: { running: boolean; total: number; done: number; created: number } | null;
}

type TestType = 'MOCK' | 'SECTION' | 'MODULE' | 'TOPIC' | 'HOMEWORK' | 'QUICK';

export default function AdminTests() {
  const qc = useQueryClient();
  const tax = useTaxonomy();
  const q = useQuery({
    queryKey: ['tests-all'],
    queryFn: () => api<TestRow[]>('/tests'),
    // AI savol yozayotgan bo'lsa — holat yangilanib tursin
    refetchInterval: (query) => (query.state.data?.some((t) => t.ai?.running) ? 4000 : false),
  });
  const usage = useQuery({
    queryKey: ['ai-usage'],
    queryFn: () => api<{ configured: boolean; budgetUsd: number; rwVariants: boolean; today: { totalUsd: number } }>('/ai/usage'),
  });
  const [jsonOpen, setJsonOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({
    title: '',
    type: 'MOCK' as TestType,
    sections: ['RW', 'MATH'] as Array<'RW' | 'MATH'>,
    adaptive: true,
    questionsPerModule: '',
    minutesPerModule: '',
    domainIds: [] as string[],
    difficulty: '',
    isPublic: false,
    ai: false,
  });

  const create = useMutation({
    mutationFn: () =>
      api('/tests/auto', {
        body: {
          title: f.title,
          type: f.type,
          sections: f.sections,
          adaptive: f.adaptive,
          questionsPerModule: f.questionsPerModule ? Number(f.questionsPerModule) : undefined,
          minutesPerModule: f.minutesPerModule ? Number(f.minutesPerModule) : undefined,
          domainIds: f.domainIds.length ? f.domainIds : undefined,
          difficulty: f.difficulty || null,
          isPublic: f.isPublic,
          ai: f.ai && aiAllowed,
        },
      }) as Promise<{ ai: { jobs: number; questions: number } | null }>,
    onSuccess: (r) => {
      toast(r.ai ? `Test yaratildi — AI ${r.ai.questions} ta savol yozmoqda` : 'Test yaratildi', { icon: r.ai ? '🤖' : '✅' });
      setOpen(false);
      void qc.invalidateQueries({ queryKey: ['tests-all'] });
    },
    onError: (e) => toast(errorText(e), { kind: 'error' }),
  });
  const del = useMutation({
    mutationFn: (id: string) => api(`/tests/${id}?force=true`, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['tests-all'] }),
    onError: (e) => toast(errorText(e), { kind: 'error' }),
  });

  const single = ['MODULE', 'TOPIC', 'QUICK', 'HOMEWORK'].includes(f.type);
  // AI uchun taxmin: savollar soni (buildAutoModules qoidasi), narx va vaqt
  const perModule = (sec: 'RW' | 'MATH') => (f.questionsPerModule ? Number(f.questionsPerModule) : f.type === 'QUICK' ? 10 : sec === 'RW' ? 27 : 22);
  // AI faqat English (R&W) savollarining variantini yozadi — Math'da sonlar o'zi o'zgaradi
  const aiCount = f.sections.includes('RW') ? perModule('RW') * (single ? 1 : f.adaptive ? 3 : 2) : 0;
  const aiAllowed = !!usage.data?.configured && !!usage.data?.rwVariants && aiCount > 0;
  const aiCost = [aiCount * 0.05, aiCount * 0.15];
  const aiMinutes = Math.max(2, Math.round((Math.ceil(aiCount / 5) * 1.5) / 2));
  const budget = usage.data?.budgetUsd ?? 0;
  const budgetLeft = budget > 0 ? Math.max(0, budget - (usage.data?.today.totalUsd ?? 0)) : null;
  const domains = (tax.data ?? []).filter((d) => f.sections.includes(d.section));

  return (
    <Page
      title="📝 Testlar"
      back
      wide
      actions={
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => setJsonOpen(true)}>
            📥 JSON
          </Button>
          <Button size="sm" onClick={() => setOpen(true)}>
            ⚙️ Avto
          </Button>
        </div>
      }
    >
      <Card className="mb-3 text-sm text-hint">
        Test qo'shishning ikki yo'li bor: «📥 JSON» — tayyor test (butun imtihon) yoki «⚙️ Avto» — bankdagi savollardan. Ilovada qo'lda test yasash yo'q. Hamma o'quvchi bir xil savollarni ishlaydi («Avto» testda Math sonlari har kimga o'zi, English hammaga aynan bir xil). Mock test real SAT kabi: R&W 2×27 (32 daq), Math 2×22 (35 daq), 2-modul adaptiv.
      </Card>
      {q.isLoading && <Loading />}
      <div className="grid gap-2 sm:grid-cols-2">
        {q.data?.map((t) => (
          <Card key={t.id}>
            <div className="flex items-start justify-between gap-2">
              <div className="font-semibold">{t.title}</div>
              <div className="flex gap-1">
                <Badge>{t.type}</Badge>
                {t.adaptive && <Badge color="#a855f7">adaptiv</Badge>}
                {t.isPublic && <Badge color="#16a34a">ochiq</Badge>}
              </div>
            </div>
            <div className="mt-1 text-xs text-hint">
              {t.sections.join(' + ')} · {t.moduleCount} modul · {t.questionCount} savol · {t.durationMin} daq
            </div>
            {t.ai && (
              <div className={`mt-1 text-xs ${t.ai.running ? 'text-accent' : 'text-hint'}`}>
                🤖 {t.ai.running ? `AI yozmoqda: ${t.ai.done}/${t.ai.total} · ${t.ai.created} ta tayyor` : `AI yozgan savollar: ${t.ai.created} / ${t.ai.total}`}
              </div>
            )}
            <div className="mt-2 text-right">
              <button className="text-xs text-red-500" onClick={async () => (await confirmDialog(`"${t.title}" o'chirilsinmi?`)) && del.mutate(t.id)}>
                🗑 o'chirish
              </button>
            </div>
          </Card>
        ))}
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Avtomatik test yaratish">
        <Field label="Nomi">
          <input className={inputCls} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        </Field>
        <Field label="Turi">
          <select
            className={inputCls}
            value={f.type}
            onChange={(e) => {
              const type = e.target.value as TestType;
              setF({ ...f, type, sections: type === 'MOCK' ? ['RW', 'MATH'] : f.sections.slice(0, 1).length ? [f.sections[0]] : ['MATH'] });
            }}
          >
            <option value="MOCK">To'liq SAT (mock)</option>
            <option value="SECTION">Bitta bo'lim (2 modul)</option>
            <option value="MODULE">Bitta modul</option>
            <option value="TOPIC">Mavzu bo'yicha</option>
            <option value="HOMEWORK">Uy vazifasi</option>
            <option value="QUICK">Tezkor (10 savol)</option>
          </select>
        </Field>
        {f.type !== 'MOCK' && (
          <Field label="Bo'lim">
            <Segmented
              value={f.sections[0]}
              onChange={(s) => setF({ ...f, sections: [s], domainIds: [] })}
              options={[
                { value: 'MATH', label: 'Math' },
                { value: 'RW', label: 'R&W' },
              ]}
            />
          </Field>
        )}
        {!single && (
          <label className="mb-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.adaptive} onChange={(e) => setF({ ...f, adaptive: e.target.checked })} />
            Adaptiv 2-modul (1-modul natijasiga qarab oson/qiyin)
          </label>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Field label="Savollar / modul" hint="bo'sh — SAT standarti">
            <input className={inputCls} type="number" value={f.questionsPerModule} onChange={(e) => setF({ ...f, questionsPerModule: e.target.value })} />
          </Field>
          <Field label="Daqiqa / modul">
            <input className={inputCls} type="number" value={f.minutesPerModule} onChange={(e) => setF({ ...f, minutesPerModule: e.target.value })} />
          </Field>
        </div>
        {single && (
          <>
            <Field label="Domenlar (bo'sh — hammasi, ulush bo'yicha)">
              <div className="flex flex-wrap gap-1.5">
                {domains.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setF({ ...f, domainIds: f.domainIds.includes(d.id) ? f.domainIds.filter((x) => x !== d.id) : [...f.domainIds, d.id] })}
                    className={`rounded-lg px-2 py-1 text-xs ${f.domainIds.includes(d.id) ? 'bg-accent text-accent-text' : 'bg-soft'}`}
                  >
                    {d.name}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Qiyinlik">
              <select className={inputCls} value={f.difficulty} onChange={(e) => setF({ ...f, difficulty: e.target.value })}>
                <option value="">Aralash</option>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </Field>
          </>
        )}
        <label className="mb-3 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.isPublic} onChange={(e) => setF({ ...f, isPublic: e.target.checked })} />
          Barcha o'quvchilar uchun ochiq (Testlar → Ochiq testlar)
        </label>
        <label className={`mb-1 flex items-start gap-2 rounded-xl p-2 text-sm ${f.ai ? 'bg-accent/10' : 'bg-soft'}`}>
          <input type="checkbox" className="mt-1" disabled={!aiAllowed} checked={f.ai && aiAllowed} onChange={(e) => setF({ ...f, ai: e.target.checked })} />
          <span>
            <span className="font-medium">🤖 English savollarining yangi variantini AI yozsin (bitta — hammaga bir xil)</span>
            <span className="block text-xs text-hint">
              {!usage.data?.configured
                ? "AI ulanmagan (Railway'da ANTHROPIC_API_KEY yo'q)"
                : !usage.data.rwVariants
                  ? "English variantlari AI sozlamalarida o'chirilgan"
                  : aiCount === 0
                    ? "Testda English (R&W) bo'limi yo'q — Math'da sonlar o'zi o'zgaradi"
                    : `${aiCount} ta English savol · taxminan $${aiCost[0].toFixed(1)}–${aiCost[1].toFixed(1)} · ~${aiMinutes} daqiqa. Har bir variantni ikkinchi AI tekshiradi; tayyor bo'lguncha bankdagi asl savol turadi.`}
            </span>
          </span>
        </label>
        {f.ai && aiAllowed && budgetLeft !== null && aiCost[1] > budgetLeft && (
          <p className="mb-2 rounded-lg bg-orange-500/10 p-2 text-xs text-orange-600">
            Bugungi AI byudjetidan ~${budgetLeft.toFixed(2)} qoldi — AI shunga yetganicha variant yozadi, qolganlarida bankdagi asl savol qoladi. To'liq mock uchun AI qimmat: mavzu, modul yoki tezkor testlarda ishlating yoki byudjetni oshiring.
          </p>
        )}
        <Button size="lg" disabled={!f.title.trim()} loading={create.isPending} onClick={() => create.mutate()}>
          Yaratish
        </Button>
      </Sheet>
      <JsonImportSheet open={jsonOpen} onClose={() => setJsonOpen(false)} />
    </Page>
  );
}

