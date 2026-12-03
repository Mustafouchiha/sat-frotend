import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { JsonImportSheet } from '../../components/JsonImportSheet';
import { Page } from '../../components/Layout';
import { toast } from '../../components/Toast';
import { Badge, Button, Card, Field, inputCls, Loading, Sheet } from '../../components/ui';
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
  const [jsonOpen, setJsonOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({
    title: '',
    type: 'MOCK' as TestType,
    adaptive: true,
    questionsPerModule: '',
    minutesPerModule: '',
    domainIds: [] as string[],
    difficulty: '',
    isPublic: false,
  });

  const create = useMutation({
    mutationFn: () =>
      api('/tests/auto', {
        body: {
          title: f.title,
          type: f.type,
          // ilovada faqat Math (ingliz tili bo'limi olib tashlangan)
          sections: ['MATH'],
          adaptive: f.adaptive,
          questionsPerModule: f.questionsPerModule ? Number(f.questionsPerModule) : undefined,
          minutesPerModule: f.minutesPerModule ? Number(f.minutesPerModule) : undefined,
          domainIds: f.domainIds.length ? f.domainIds : undefined,
          difficulty: f.difficulty || null,
          isPublic: f.isPublic,
        },
      }),
    onSuccess: () => {
      toast('Test yaratildi', { icon: '✅' });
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
  const domains = (tax.data ?? []).filter((d) => d.section === 'MATH');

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
        Ilovada faqat Math. Test qo'shishning ikki yo'li bor: «📥 JSON» — tayyor test yoki «⚙️ Avto» — bankdagi savollardan. Ilovada qo'lda test yasash yo'q. Hamma o'quvchi bir xil savollarni ishlaydi («Avto» testda sonlar har kimga o'zi). Mock — real SAT Math bo'limi kabi: 2×22 savol (35 daq), 2-modul adaptiv. Ingliz tili (R&W) bo'limi bor eski testlar o'quvchilarga ko'rinmaydi.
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
                {t.sections.includes('RW') && <Badge color="#94a3b8">R&W — yopiq</Badge>}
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
            onChange={(e) => setF({ ...f, type: e.target.value as TestType })}
          >
            <option value="MOCK">To'liq Math (mock: 2 modul)</option>
            <option value="MODULE">Bitta modul</option>
            <option value="TOPIC">Mavzu bo'yicha</option>
            <option value="HOMEWORK">Uy vazifasi</option>
            <option value="QUICK">Tezkor (10 savol)</option>
          </select>
        </Field>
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
        <Button size="lg" disabled={!f.title.trim()} loading={create.isPending} onClick={() => create.mutate()}>
          Yaratish
        </Button>
      </Sheet>
      <JsonImportSheet open={jsonOpen} onClose={() => setJsonOpen(false)} />
    </Page>
  );
}

