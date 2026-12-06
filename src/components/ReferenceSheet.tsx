import type { ReactNode } from 'react';
import { MathText } from './MathText';

/**
 * Math formulalar varag'i — Digital SAT'dagi «Reference» kabi: har bir shakl chizmasi va ostida formula.
 * Chizmalar matn rangida (currentColor), shuning uchun yorug' va qorong'i rejimda ham ko'rinadi.
 */

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' as const };
const dash = { ...line, strokeDasharray: '4 3', strokeWidth: 1.2 };
const thin = { ...line, strokeWidth: 1.2 };

function V({ x, y, children, anchor = 'middle' }: { x: number; y: number; children: ReactNode; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fill="currentColor" fontFamily="Georgia, 'Times New Roman', serif" fontStyle="italic" fontSize={13}>
      {children}
    </text>
  );
}

function Fig({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mx-auto h-24 w-full max-w-[150px]" aria-hidden>
      {children}
    </svg>
  );
}

const Dot = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r={2.2} fill="currentColor" />;

const FIGURES: Array<{ fig: ReactNode; formula: string; wide?: boolean; caption?: string }> = [
  {
    fig: (
      <Fig w={100} h={90}>
        <circle cx={50} cy={45} r={32} {...line} />
        <Dot x={50} y={45} />
        <line x1={50} y1={45} x2={73} y2={23} {...line} />
        <V x={67} y={40}>r</V>
      </Fig>
    ),
    formula: '$A = \\pi r^{2}$ \n $C = 2\\pi r$',
  },
  {
    fig: (
      <Fig w={120} h={90}>
        <rect x={15} y={24} width={80} height={46} {...line} />
        <V x={55} y={17}>ℓ</V>
        <V x={104} y={51} anchor="start">w</V>
      </Fig>
    ),
    formula: '$A = \\ell w$',
  },
  {
    fig: (
      <Fig w={110} h={90}>
        <polygon points="10,74 100,74 62,12" {...line} />
        <line x1={62} y1={12} x2={62} y2={74} {...dash} />
        <polyline points="62,67 69,67 69,74" {...thin} />
        <V x={56} y={48} anchor="end">h</V>
        <V x={55} y={88}>b</V>
      </Fig>
    ),
    formula: '$A = \\frac{1}{2}bh$',
  },
  {
    fig: (
      <Fig w={110} h={90}>
        <polygon points="22,74 96,74 22,14" {...line} />
        <polyline points="22,66 30,66 30,74" {...thin} />
        <V x={13} y={48} anchor="end">b</V>
        <V x={59} y={88}>a</V>
        <V x={64} y={39} anchor="start">c</V>
      </Fig>
    ),
    formula: '$c^{2} = a^{2} + b^{2}$',
  },
  {
    wide: true,
    caption: 'Special Right Triangles',
    fig: (
      <svg viewBox="0 0 255 100" className="mx-auto h-24 w-full max-w-[330px]" aria-hidden>
        {/* 30°-60°-90°: qisqa katet x, uzun katet x√3, gipotenuza 2x */}
        <polygon points="10,82 105,82 105,27" {...line} />
        <polyline points="97,82 97,74 105,74" {...thin} />
        <V x={50} y={48} anchor="end">2x</V>
        <V x={111} y={58} anchor="start">x</V>
        <V x={57} y={96}>x√3</V>
        <text x={26} y={78} fill="currentColor" fontSize={10}>30°</text>
        <text x={88} y={44} fill="currentColor" fontSize={10}>60°</text>
        {/* 45°-45°-90°: katetlar s, gipotenuza s√2 */}
        <polygon points="165,82 165,22 225,82" {...line} />
        <polyline points="165,74 173,74 173,82" {...thin} />
        <V x={158} y={56} anchor="end">s</V>
        <V x={195} y={96}>s</V>
        <V x={201} y={46} anchor="start">s√2</V>
        <text x={168} y={40} fill="currentColor" fontSize={10}>45°</text>
        <text x={201} y={78} fill="currentColor" fontSize={10}>45°</text>
      </svg>
    ),
    formula: '',
  },
  {
    fig: (
      <Fig w={130} h={95}>
        <rect x={15} y={40} width={70} height={40} {...line} />
        <polyline points="15,40 37,22 107,22 85,40" {...line} />
        <polyline points="107,22 107,62 85,80" {...line} />
        <polyline points="15,80 37,62 107,62" {...dash} />
        <line x1={37} y1={22} x2={37} y2={62} {...dash} />
        <V x={50} y={93}>ℓ</V>
        <V x={101} y={80} anchor="start">w</V>
        <V x={112} y={46} anchor="start">h</V>
      </Fig>
    ),
    formula: '$V = \\ell wh$',
  },
  {
    fig: (
      <Fig w={100} h={100}>
        <ellipse cx={50} cy={20} rx={30} ry={8} {...line} />
        <line x1={20} y1={20} x2={20} y2={80} {...line} />
        <line x1={80} y1={20} x2={80} y2={80} {...line} />
        <path d="M20 80 A30 8 0 0 0 80 80" {...line} />
        <path d="M20 80 A30 8 0 0 1 80 80" {...dash} />
        <Dot x={50} y={20} />
        <line x1={50} y1={20} x2={80} y2={20} {...line} />
        <V x={65} y={16}>r</V>
        <V x={86} y={55} anchor="start">h</V>
      </Fig>
    ),
    formula: '$V = \\pi r^{2}h$',
  },
  {
    fig: (
      <Fig w={100} h={90}>
        <circle cx={50} cy={45} r={32} {...line} />
        <path d="M18 45 A32 9 0 0 0 82 45" {...thin} />
        <path d="M18 45 A32 9 0 0 1 82 45" {...dash} />
        <Dot x={50} y={45} />
        <line x1={50} y1={45} x2={80} y2={34} {...line} />
        <V x={64} y={34}>r</V>
      </Fig>
    ),
    formula: '$V = \\frac{4}{3}\\pi r^{3}$',
  },
  {
    fig: (
      <Fig w={100} h={100}>
        <line x1={50} y1={12} x2={20} y2={80} {...line} />
        <line x1={50} y1={12} x2={80} y2={80} {...line} />
        <path d="M20 80 A30 8 0 0 0 80 80" {...line} />
        <path d="M20 80 A30 8 0 0 1 80 80" {...dash} />
        <line x1={50} y1={12} x2={50} y2={80} {...dash} />
        <line x1={50} y1={80} x2={80} y2={80} {...line} />
        <polyline points="50,73 57,73 57,80" {...thin} />
        <V x={45} y={52} anchor="end">h</V>
        <V x={68} y={77}>r</V>
      </Fig>
    ),
    formula: '$V = \\frac{1}{3}\\pi r^{2}h$',
  },
  {
    fig: (
      <Fig w={120} h={100}>
        <polyline points="15,84 85,84 105,68" {...line} />
        <polyline points="15,84 35,68 105,68" {...dash} />
        <line x1={60} y1={12} x2={15} y2={84} {...line} />
        <line x1={60} y1={12} x2={85} y2={84} {...line} />
        <line x1={60} y1={12} x2={105} y2={68} {...line} />
        <line x1={60} y1={12} x2={35} y2={68} {...dash} />
        <line x1={60} y1={12} x2={60} y2={76} {...dash} />
        <polyline points="60,70 66,70 66,76" {...thin} />
        <V x={55} y={46} anchor="end">h</V>
        <V x={50} y={97}>ℓ</V>
        <V x={99} y={84} anchor="start">w</V>
      </Fig>
    ),
    formula: '$V = \\frac{1}{3}\\ell wh$',
  },
];

const FACTS = [
  'The number of degrees of arc in a circle is 360.',
  'The number of radians of arc in a circle is $2\\pi$.',
  'The sum of the measures in degrees of the angles of a triangle is 180.',
];

export function ReferenceSheet() {
  return (
    <div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {FIGURES.map((f, i) => (
          <div key={i} className={`rounded-xl bg-soft p-2 text-center ${f.wide ? 'col-span-2' : ''}`}>
            {f.fig}
            {f.caption && <div className="mt-1 text-sm">{f.caption}</div>}
            {f.formula && (
              <div className="mt-1 flex flex-col items-center gap-0.5 text-sm">
                {f.formula.split('\n').map((part) => (
                  <MathText key={part} text={part.trim()} />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-1 rounded-xl bg-soft p-3 text-sm">
        {FACTS.map((fact) => (
          <MathText key={fact} text={fact} />
        ))}
      </div>
    </div>
  );
}
