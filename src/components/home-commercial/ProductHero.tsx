"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useInView } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { primaryCta } from "@/lib/commercial";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import styles from "./ProductHero.module.css";

const plexSans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--fx-sans", display: "swap" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--fx-mono", display: "swap" });

/**
 * Product-led hero: the real DR TASKS screens play short stories inside an
 * app window (FluxOS → Financeiro → Solicitações → Chat). A ghost cursor aims
 * at elements marked with data-target and "clicks" at the end of each step.
 * All data is fictional (same cast as the v5 home).
 */

type Step = { dur: number; aim?: string };
type ChapterKey = "fluxos" | "financeiro" | "solicitacoes" | "chat";
type Chapter = { key: ChapterKey; label: string; path: string; caption: string; steps: Step[] };

const CHAPTERS: Chapter[] = [
  {
    key: "fluxos",
    label: "FluxOS",
    path: "fluxos",
    caption: "Cada OS no seu estágio, com responsável, prazo e próxima ação.",
    steps: [{ dur: 1000 }, { dur: 1100, aim: "new-os" }, { dur: 1700 }, { dur: 950, aim: "marco" }, { dur: 950, aim: "marco" }, { dur: 1050, aim: "expand" }, { dur: 1250, aim: "task-1" }, { dur: 2300 }],
  },
  {
    key: "financeiro",
    label: "Financeiro",
    path: "dashboard/financeiro/resultado-de-obra",
    caption: "Quanto cada obra realmente deu: receita, custo e resultado, mês a mês.",
    steps: [{ dur: 1500 }, { dur: 1500, aim: "month-3" }, { dur: 2000 }, { dur: 1800 }, { dur: 3000 }],
  },
  {
    key: "solicitacoes",
    label: "Solicitações",
    path: "dashboard/compras/minhas-solicitacoes",
    caption: "Nada sai sem aprovação. Valor, motivo e OS registrados em cada etapa.",
    steps: [{ dur: 1400 }, { dur: 1700, aim: "approve" }, { dur: 1500 }, { dur: 3000 }],
  },
  {
    key: "chat",
    label: "Chat",
    path: "dashboard/chat",
    caption: "A conversa fica na OS, não no WhatsApp de alguém.",
    steps: [{ dur: 1100 }, { dur: 1600 }, { dur: 1500 }, { dur: 1500 }, { dur: 2800 }],
  },
];

const ease = [0.22, 1, 0.36, 1] as const;

/* The closing beat of every chapter sends the cursor to the sidebar to open
   the next module, so chapter changes read as real navigation. */
function aimFor(chapters: Chapter[], chapter: number, step: number) {
  const steps = chapters[chapter].steps;
  if (step === steps.length - 1) return `nav-${chapters[(chapter + 1) % chapters.length].key}`;
  return steps[step]?.aim;
}

function brl(value: number) {
  return `R$ ${Math.round(value).toLocaleString("pt-BR")}`;
}

function Money({ value, run }: { value: number; run: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!run) {
      el.textContent = brl(0);
      return;
    }
    const controls = animate(0, value, { duration: 1.1, ease, onUpdate: (v) => { el.textContent = brl(v); } });
    return () => controls.stop();
  }, [run, value]);
  return <span ref={ref}>{brl(run ? value : 0)}</span>;
}

/* ───────────────────────── icons ───────────────────────── */

const Icon = {
  home: <path d="M3 11l9-7 9 7v9H15v-6H9v6H3z" />,
  obras: <path d="M3 18h18M5 18v-3a7 7 0 0 1 14 0v3M10 9V5h4v4M5 21h14" />,
  tasks: <path d="M10 6h10M10 12h10M10 18h10M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" />,
  flux: <path d="M13 3l-7 10h6l-1 8l7 -10h-6l1 -8" />,
  cart: <path d="M3 4h2l2 12h11l2-8H6M9 20h.01M17 20h.01" />,
  money: <path d="M4 20V11M10 20V5M16 20v-6M2 20h20" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  search: <path d="M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14ZM20 20l-4-4" />,
  clip: <path d="M9 4h6v3H9zM15 5h3v16H6V5h3M9 14l2 2 4-4" />,
  bell: <path d="M10.3 21a2 2 0 0 0 3.4 0M4 17h16l-2-3V9a6 6 0 0 0-12 0v5z" />,
  cal: <path d="M8 2v4M16 2v4M3 4h18v18H3zM3 10h18M9 16l2 2 4-4" />,
  receipt: <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1ZM14 8H8M16 12H8M13 16H8" />,
  sliders: <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4" />,
  zap: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  chevBox: <path d="M4 4h16v16H4zM9 11l3 3 3-3" />,
  plus: <path d="M12 5v14M5 12h14" />,
  moon: <path d="M21 13A8.5 8.5 0 1 1 11 3a7 7 0 0 0 10 10z" />,
  rows: <path d="M3 4h18v16H3zM3 10h18M3 15h18" />,
  img: <path d="M3 4h18v16H3zM9 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM21 16l-5-5-9 9" />,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  layers: <path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5" />,
  grid4: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  pencil: <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  spark: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8" />,
  sparkle: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />,
  clock: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M5 3 2 6M19 3l3 3" /></>,
  tag: <><path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8.5" r="1.2" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
  eyeOff: <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.4 5.2A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3 3.8M6.2 6.6C3.9 8.3 2.5 12 2.5 12S6 19 12 19a9.6 9.6 0 0 0 4.4-1.1" />,
  doc: <path d="M6 2h9l5 5v15H6zM14 2v6h6M9 13h6M9 17h6" />,
  funnel: <path d="M3 4h18l-7 9v6l-4 2v-8z" />,
  chevDown: <path d="m6 9 6 6 6-6" />,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /></>,
  calc: <><rect x="5" y="2" width="14" height="20" rx="2" /><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18h.01M12 18h.01M16 18h.01" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  list: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  pin: <><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></>,
  shield: <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />,
  headset: <path d="M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v5H4zM17 15h3v5h-3z" />,
};

const TAB_ICONS: Record<ChapterKey, ReactNode> = {
  fluxos: Icon.flux,
  financeiro: Icon.money,
  solicitacoes: Icon.clip,
  chat: Icon.chat,
};

function Svg({ children, size = 16 }: { children: ReactNode; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

/* ───────────────────────── screens ───────────────────────── */

/* FluxOS grid in "Estágios: Pontos" mode, as the real system shows it:
   identification block + obra columns, milestones and cycle per OS.
   All names and values are fictional. */

type Tone = "ok" | "late";
type FlRow = {
  n: number; inst: string; reg: string; title: string; done: number; open: number;
  prio: "A" | "M" | "B"; who: [string, string]; marcos: number; nd: string; ciclo: string; tone: Tone; cron: boolean;
};

const FL_ROWS: FlRow[] = [
  { n: 1, inst: "Condomínio Aurora", reg: "Bloco A", title: "Reforma da portaria", done: 0, open: 2, prio: "A", who: ["AR", "PN"], marcos: 2, nd: "37d", ciclo: "37d", tone: "ok", cron: false },
  { n: 2, inst: "Colégio Boa Vista", reg: "Sede", title: "Troca do alambrado", done: 0, open: 2, prio: "M", who: ["LC", "PN"], marcos: 2, nd: "55d", ciclo: "55d", tone: "late", cron: false },
  { n: 3, inst: "Clínica Vida Leve", reg: "Unidade Centro", title: "Manutenção elétrica preventiva", done: 0, open: 2, prio: "A", who: ["AR", "JS"], marcos: 1, nd: "55d", ciclo: "55d", tone: "late", cron: true },
  { n: 4, inst: "Residencial Jardins", reg: "Torre 2", title: "Impermeabilização da laje", done: 0, open: 2, prio: "M", who: ["MT", "PN"], marcos: 1, nd: "55d", ciclo: "55d", tone: "late", cron: false },
  { n: 5, inst: "Hotel Mirante", reg: "Bloco Adm.", title: "Climatização do salão de eventos", done: 1, open: 7, prio: "A", who: ["AR", "PN"], marcos: 3, nd: "53d", ciclo: "53d", tone: "ok", cron: false },
  { n: 6, inst: "Condomínio Aurora", reg: "Bloco C", title: "Pintura externa do bloco C", done: 1, open: 7, prio: "M", who: ["LC", "JS"], marcos: 2, nd: "55d", ciclo: "55d", tone: "ok", cron: false },
  { n: 7, inst: "Colégio Boa Vista", reg: "Polo Norte", title: "Instalação de câmeras", done: 1, open: 7, prio: "B", who: ["MT", "PN"], marcos: 2, nd: "55d", ciclo: "55d", tone: "ok", cron: false },
  { n: 8, inst: "Residencial Jardins", reg: "Polo Sul", title: "Troca de piso do hall", done: 1, open: 7, prio: "A", who: ["AR", "JS"], marcos: 2, nd: "55d", ciclo: "55d", tone: "late", cron: false },
  { n: 9, inst: "Hotel Mirante", reg: "Unidade Leste", title: "Reforma dos banheiros", done: 1, open: 7, prio: "M", who: ["LC", "PN"], marcos: 2, nd: "55d", ciclo: "55d", tone: "late", cron: false },
  { n: 10, inst: "Clínica Vida Leve", reg: "Unidade Oeste", title: "Revitalização da recepção", done: 2, open: 6, prio: "B", who: ["MT", "JS"], marcos: 2, nd: "55d", ciclo: "55d", tone: "late", cron: false },
  { n: 11, inst: "Condomínio Aurora", reg: "Complexo", title: "Projeto hidráulico da cobertura", done: 2, open: 6, prio: "A", who: ["AR", "PN"], marcos: 2, nd: "55d", ciclo: "55d", tone: "late", cron: false },
  { n: 12, inst: "Colégio Boa Vista", reg: "Sede", title: "Gerenciamento de contrato anual", done: 1, open: 7, prio: "M", who: ["LC", "JS"], marcos: 3, nd: "55d", ciclo: "55d", tone: "late", cron: false },
  { n: 13, inst: "Residencial Jardins", reg: "Bloco Adm.", title: "Reparo na fachada", done: 1, open: 7, prio: "B", who: ["MT", "PN"], marcos: 3, nd: "55d", ciclo: "55d", tone: "ok", cron: false },
];

const MARCOS = ["I", "C", "N", "$"];
const NEW_OS_TITLE = "Ampliação do vestiário";

/* Types the text one character at a time while `run` is on. */
function Typed({ text, run }: { text: string; run: boolean }) {
  const [count, setCount] = useState(run ? 0 : text.length);
  useEffect(() => {
    if (!run) {
      setCount(text.length);
      return;
    }
    setCount(0);
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setCount(i);
      if (i >= text.length) window.clearInterval(id);
    }, 28);
    return () => window.clearInterval(id);
  }, [text, run]);
  return (
    <>
      {text.slice(0, count)}
      <i className={styles.caretType} style={{ opacity: run ? 1 : 0 }} aria-hidden="true" />
    </>
  );
}

function Marcos({ level, target }: { level: number; target?: string }) {
  return (
    <span className={styles.flMarcos}>
      {MARCOS.map((m, i) => (
        <motion.i
          key={m}
          className={i < level ? styles.flMarcoOn : undefined}
          data-target={i === level ? target : undefined}
          initial={false}
          animate={i === level - 1 ? { scale: [1, 1.35, 1] } : { scale: 1 }}
          transition={{ duration: 0.45, ease }}
        >
          {m}
        </motion.i>
      ))}
    </span>
  );
}

function Tasks({ done, open }: { done: number; open: number }) {
  return (
    <span className={styles.flTasks}>
      <i className={done ? styles.flDone : styles.flZero}>{done}</i>
      <i className={open ? styles.flOpen : styles.flZero}>{open}</i>
    </span>
  );
}

function Cron({ ok }: { ok: boolean }) {
  return (
    <span className={`${styles.flCron} ${ok ? styles.flCronOk : ""}`}>
      <Svg size={10}>{ok ? Icon.cal : Icon.clock}</Svg>Definir
    </span>
  );
}

function FlCells({ row, title, expand, target }: { row: FlRow; title: ReactNode; expand?: ReactNode; target?: string }) {
  return (
    <>
      <span className={styles.flCk}><i /></span>
      <span className={styles.flNum}>{row.n}</span>
      <span className={styles.flInst}>{row.inst}</span>
      <span><i className={styles.flReg}>{row.reg}</i></span>
      <span className={styles.flObra}>{expand ?? <i className={styles.flPlus}>+</i>}<span>{title}</span></span>
      <span className={styles.flC}><Tasks done={row.done} open={row.open} /></span>
      <span className={`${styles.flC} ${styles.flMu}`}>–</span>
      <span className={styles.flC}><i className={styles.flTipo}>Serviço</i></span>
      <span className={styles.flC}><span className={styles.flWho}><i>{row.who[0]}</i><i>{row.who[1]}</i></span></span>
      <span className={styles.flTag}><Svg size={10}>{Icon.tag}</Svg>Adicionar</span>
      <span className={styles.flC}><i className={`${styles.flPrio} ${styles[`flPrio${row.prio}`]}`}>{row.prio}</i></span>
      <span className={`${styles.flC} ${styles.flAdd}`}>+</span>
      <span className={styles.flC}><Marcos level={row.marcos} target={target} /></span>
      <span className={`${styles.flC} ${styles.flN} ${row.tone === "late" ? styles.flLate : ""}`}>{row.nd}</span>
      <span className={`${styles.flC} ${styles.flMu}`}>{row.ciclo}</span>
      <span className={styles.flC}><Cron ok={row.cron} /></span>
    </>
  );
}

const FL_KPIS = [
  { label: "Carteira ativa", side: "OS", value: "R$ 1,8M", note: "valor planejado", tone: "", accent: "#2B4C9B" },
  { label: "A faturar", value: "R$ 186,4k", note: "Planejado menos NF emitida", tone: "amb", accent: "#C98A1E" },
  { label: "A receber", value: "R$ 94,2k", note: "NF em aberto", tone: "", accent: "#2B4C9B" },
  { label: "Recebido", value: "R$ 214,7k", note: "Total acumulado nas OS", tone: "ok", accent: "#1F7A4D" },
  { label: "Atrasadas", value: "3", note: "OS com estágio em atraso", tone: "bad", accent: "#B42318" },
  { label: "Margem real", value: "31%", note: "Média por caixa das OS faturadas", tone: "", accent: "#2B4C9B" },
];

function FluxScreen({ step }: { step: number }) {
  const showNew = step >= 2;
  const typing = step === 2;
  const level = step >= 5 ? 3 : step >= 4 ? 2 : 1;
  const showTasks = step >= 6;
  const taskDone = step >= 7;
  const total = showNew ? 129 : 128;
  const newRow: FlRow = { n: 14, inst: "Colégio Boa Vista", reg: "Sede", title: NEW_OS_TITLE, done: taskDone ? 1 : 0, open: showTasks ? (taskDone ? 1 : 2) : 0, prio: "M", who: ["AR", "PN"], marcos: level, nd: "0d", ciclo: "0d", tone: "ok", cron: false };

  const tasks = [
    { id: "task-1", name: "Levantar materiais e medidas", who: "AR", due: "Esta semana", done: taskDone },
    { id: "task-2", name: "Contratar equipe de instalação", who: "PN", due: "12/12", done: false },
  ];

  return (
    <div className={`${styles.screen} ${styles.flScreen}`}>
      <div className={styles.flHead}>
        <div className={styles.flTtl}>
          <strong>FluxOS</strong>
          <small>Visão clara da operação, do andamento aos resultados.</small>
        </div>
        <div className={styles.flActions}>
          {[Icon.compass, Icon.eyeOff, Icon.cal, Icon.doc, Icon.funnel, Icon.sliders].map((ic, i) => (
            <i key={i} className={i === 4 ? styles.flDim : undefined}><Svg size={14}>{ic}</Svg></i>
          ))}
          <span className={styles.flNova} data-target="new-os"><Svg size={13}>{Icon.plus}</Svg>Nova OS</span>
        </div>
      </div>

      <div className={styles.flKpis}>
        {FL_KPIS.map((k, i) => (
          <motion.div
            key={k.label}
            style={{ ["--a" as string]: k.accent } as React.CSSProperties}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease, delay: 0.1 + i * 0.07 }}
          >
            <span className={styles.flKt}>
              <b>{k.label}</b>
              {i === 0 && (
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.em key={total} initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -6, opacity: 0 }} transition={{ duration: 0.3, ease }}>{total} OS</motion.em>
                </AnimatePresence>
              )}
            </span>
            {i < 2 ? (
              <strong className={`${k.tone ? styles[`flKv_${k.tone}`] : ""} ${styles.flRoll}`}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={`${i}-${showNew}`}
                    initial={{ y: "100%", opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: "-100%", opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 26, delay: i * 0.12 }}
                  >
                    {showNew ? (i === 0 ? "R$ 1,9M" : "R$ 211,4k") : k.value}
                  </motion.span>
                </AnimatePresence>
                {showNew && <motion.em key="up" className={styles.flUp} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + i * 0.12 }}>{i === 0 ? "+82k" : "+25k"}</motion.em>}
              </strong>
            ) : (
              <strong className={k.tone ? styles[`flKv_${k.tone}`] : undefined}>{k.value}</strong>
            )}
            <small>{k.note}</small>
          </motion.div>
        ))}
      </div>

      <div className={styles.flBar}>
        <span className={styles.flLab}>Colunas</span>
        <span className={styles.flSeg}>
          {["G1", "G2", "G3", "G4", "G5"].map((g) => <i key={g} className={g === "G3" || g === "G4" ? undefined : styles.flSegOn}>{g}</i>)}
        </span>
        <span className={styles.flBtn}>Minhas colunas</span>
        <span className={`${styles.flBtn} ${styles.flSq}`}><Svg size={12}>{Icon.pencil}</Svg></span>
        <span className={`${styles.flBtn} ${styles.flFixas}`}><Svg size={11}>{Icon.lock}</Svg>Fixas<Svg size={10}>{Icon.chevDown}</Svg></span>
        <span className={`${styles.flBtn} ${styles.flPontos}`}><Svg size={11}>{Icon.target}</Svg>Estágios: Pontos<Svg size={10}>{Icon.chevDown}</Svg></span>
        <span className={`${styles.flBtn} ${styles.flSq}`}><Svg size={12}>{Icon.layers}</Svg></span>
        <span className={styles.flBtn}><Svg size={11}>{Icon.calc}</Svg>Calculadora</span>
        <span className={styles.flBtn}><Svg size={11}>{Icon.cal}</Svg>Agenda</span>
        <span className={styles.flLab}>Densidade</span>
        <span className={`${styles.flBtn} ${styles.flSelect}`}>Compacto</span>
        <span className={styles.flBtn}><Svg size={11}>{Icon.sliders}</Svg>Filtros</span>
      </div>

      <div className={styles.flGrid} role="presentation">
        <div className={`${styles.flRow} ${styles.flBands}`}>
          <span className={styles.flBandFix}>Fixo · Identificação</span>
          <span className={styles.flBandObra}>Grupo 1 · Obra</span>
        </div>
        <div className={`${styles.flRow} ${styles.flHeadRow}`}>
          <span className={styles.flCk}><i /></span>
          <span>Nº</span>
          <span>Instituição<small>2.130.480</small></span>
          <span>Região</span>
          <span>Obra<small>Σ {total} OS</small></span>
          <span>Tarefas<small>{showTasks ? 778 : 776}</small></span>
          <span>Ordem de S…</span>
          <span>T.</span>
          <span>C…</span>
          <span>Etiquetas</span>
          <span>P</span>
          <span>Empreit…</span>
          <span>Mar…</span>
          <span>N</span>
          <span>Ciclo</span>
          <span>Cronog…</span>
        </div>

        <AnimatePresence initial={false}>
          {showNew && (
            <motion.div
              key="new"
              className={`${styles.flRow} ${styles.flNew}`}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              transition={{ duration: 0.45, ease }}
            >
              <motion.span
                key={`pulse-${level}-${taskDone}`}
                className={styles.flPulse}
                aria-hidden="true"
                initial={{ opacity: level > 1 || taskDone ? 0.85 : 0 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 1.1, ease: "easeOut" }}
              />
              <FlCells
                row={newRow}
                title={<span className={styles.typed}><Typed text={NEW_OS_TITLE} run={typing} /></span>}
                expand={<i className={`${styles.flPlus} ${showTasks ? styles.flPlusOn : ""}`} data-target={step === 5 ? "expand" : undefined}>{showTasks ? "−" : "+"}</i>}
                target={step === 3 || step === 4 ? "marco" : undefined}
              />
            </motion.div>
          )}
          {showTasks && tasks.map((task, i) => (
            <motion.div
              key={task.id}
              className={`${styles.flRow} ${styles.flTask}`}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              transition={{ duration: 0.4, delay: i * 0.12, ease }}
            >
              <span className={styles.flTaskName}>
                <i className={`${styles.check} ${task.done ? styles.checkOn : ""}`} data-target={task.id}>
                  <svg viewBox="0 0 12 12"><motion.path d="M2 6.5l2.6 2.6L10 3.6" initial={false} animate={{ pathLength: task.done ? 1 : 0 }} transition={{ duration: 0.35 }} /></svg>
                </i>
                <span className={task.done ? styles.struck : ""}>{task.name}</span>
                <span className={styles.flWho}><i>{task.who}</i></span>
                <motion.em initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.35 + i * 0.12 }}>{task.due}</motion.em>
              </span>
            </motion.div>
          ))}
        </AnimatePresence>

        {FL_ROWS.map((row, i) => (
          <motion.div
            key={row.n}
            className={styles.flRow}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease, delay: 0.3 + i * 0.04 }}
          >
            <FlCells row={row} title={row.title} />
          </motion.div>
        ))}
      </div>

      <div className={styles.flPager}>
        <span>Exibindo 100 de {total}</span>
        <span className={styles.flPer}>Itens por página <i>100</i></span>
        <span className={styles.flPg}><i>‹ Anterior</i><i className={styles.flPgOn}>Página <b>1</b> de 2</i><i>Próxima ›</i></span>
      </div>

      <AnimatePresence>
        {(step === 2 || step === 3 || step === 7) && (
          <motion.div
            key={step === 7 ? "done" : "new"}
            className={styles.toast}
            initial={{ opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
          >
            <span className={`${styles.toastDot} ${styles.toastOk}`} />
            {step === 7
              ? <span><b>Tarefa concluída na OS #14</b><small>Levantar materiais e medidas · AR</small></span>
              : <span><b>OS #14 criada</b><small>Colégio Boa Vista · Sede · responsável AR</small></span>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Financeiro → Resultado de Obra: receita, custo e resultado por cliente,
   mês a mês. Every name and value is fictional. */

type Month = [bruto: number, saida: number] | null;
type ResRow = { name: string; os: number; ini: string; contrato: number; m: [Month, Month, Month]; alert?: boolean };

const RS_ROWS: ResRow[] = [
  { name: "Condomínio Aurora", os: 8, ini: "15/01/2025", contrato: 1876000, m: [[126784, 110302], [0, 155356], [337336, 263122]] },
  { name: "Colégio Boa Vista", os: 2, ini: "14/01/2026", contrato: 806000, m: [[353410, 371081], [112498, 78748], [654267, 466146]], alert: true },
  { name: "Clínica Vida Leve", os: 2, ini: "14/05/2025", contrato: 435000, m: [null, null, [155579, 74678]], alert: true },
  { name: "Clube Recanto", os: 3, ini: "09/02/2026", contrato: 665000, m: [null, [318827, 306074], [305813, 351685]] },
  { name: "Residencial Jardins", os: 3, ini: "15/11/2024", contrato: 1201000, m: [null, [11929, 9066], null] },
  { name: "Hotel Mirante", os: 2, ini: "15/02/2025", contrato: 606000, m: [null, null, [342225, 205335]] },
  { name: "Edifício Atlântico", os: 2, ini: "12/06/2025", contrato: 992000, m: [[94257, 85774], [227326, 197774], [288637, 156873]] },
  { name: "Shopping Vila Nova", os: 4, ini: "07/06/2025", contrato: 1121000, m: [null, null, [243356, 194685]] },
  { name: "Escola Horizonte", os: 2, ini: "15/04/2025", contrato: 735000, m: [[158182, 90164], [150273, 168305], [92273, 43368]], alert: true },
  { name: "Galpão Logístico Sul", os: 3, ini: "15/06/2025", contrato: 515000, m: [[110700, 78597], [96032, 0], [69700, 65518]] },
];

const RS_MONTHS = ["Janeiro 2026", "Fevereiro 2026", "Março 2026"];
const RS_TABS = ["Receitas", "Despesas", "Bancos", "Fluxo de caixa", "Resultado de Obra", "Overhead", "Notas fiscais"];
const nf = (n: number) => Math.round(n).toLocaleString("pt-BR");

function monthTotals(i: number) {
  let bruto = 0;
  let saida = 0;
  for (const r of RS_ROWS) {
    const m = r.m[i];
    if (m) { bruto += m[0]; saida += m[1]; }
  }
  return { bruto, saida, res: bruto - saida };
}

function Count({ value, run }: { value: number; run: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!run) { el.textContent = nf(value); return; }
    const controls = animate(0, value, { duration: 1.1, ease, onUpdate: (v) => { el.textContent = nf(v); } });
    return () => controls.stop();
  }, [run, value]);
  return <span ref={ref}>{nf(value)}</span>;
}

function ResCells({ m, fresh, row }: { m: Month; fresh: boolean; row: number }) {
  const delay = fresh ? 0.15 + row * 0.07 : 0;
  const cell = (content: ReactNode, cls = "") => (
    <motion.span
      className={`${styles.rsNum} ${cls}`}
      initial={fresh ? { opacity: 0, y: 6 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease, delay }}
    >
      {content}
    </motion.span>
  );
  if (!m) return <>{cell("")}{cell("")}{cell("", styles.rsResCell)}</>;
  const res = m[0] - m[1];
  return (
    <>
      {cell(m[0] ? nf(m[0]) : "")}
      {cell(m[1] ? nf(m[1]) : "")}
      {cell(nf(res), `${styles.rsResCell} ${res < 0 ? styles.rsNeg : styles.rsPos}`)}
    </>
  );
}

function ResultScreen({ step }: { step: number }) {
  const march = step >= 2;
  const flagged = step >= 3;
  const shown = march ? 3 : 2;
  const totals = [0, 1, 2].map(monthTotals);
  const period = totals.slice(0, shown).reduce((acc, t) => acc + t.res, 0);
  const bruto = totals.slice(0, shown).reduce((acc, t) => acc + t.bruto, 0);
  const contract = RS_ROWS.reduce((acc, r) => acc + r.contrato, 0);
  const worst = 3; // Clube Recanto: março fecha no vermelho

  return (
    <div className={`${styles.screen} ${styles.rsScreen}`}>
      <div className={styles.rsHead}>
        <strong>Financeiro</strong>
        <nav className={styles.rsTabs}>
          {RS_TABS.map((t) => <span key={t} className={t === "Resultado de Obra" ? styles.rsTabOn : undefined}>{t}</span>)}
        </nav>
        <span className={styles.rsIcons}>
          {[Icon.eyeOff, Icon.doc, Icon.funnel].map((ic, i) => <i key={i}><Svg size={13}>{ic}</Svg></i>)}
        </span>
      </div>

      <div className={styles.rsKpis}>
        {[
          { label: "Clientes", value: <>{RS_ROWS.length}</>, note: "6 em andamento · 2 parados há +90 dias", accent: "#2D4A94" },
          { label: "Valor em contrato", value: <>{nf(contract)}</>, note: "A faturar 3.412.880 · 3 com alerta", accent: "#C98A1E", tone: styles.rsAmb },
          { label: "Receita bruta", value: <Count value={bruto} run={march} />, note: `Jan–${march ? "Mar" : "Fev"} 2026`, accent: "#2D4A94" },
          { label: "Resultado das obras", value: <Count value={period} run={march} />, note: "Margem = resultado ÷ entrada líquida", accent: "#1F7A4D", tone: period >= 0 ? styles.rsOk : styles.rsBad },
        ].map((k, i) => (
          <motion.div key={k.label} style={{ ["--a" as string]: k.accent } as React.CSSProperties} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease, delay: 0.1 + i * 0.07 }}>
            <small>{k.label}</small>
            <strong className={k.tone}>{k.value}</strong>
            <em>{k.note}</em>
          </motion.div>
        ))}
      </div>

      <div className={styles.rsBar}>
        <span className={styles.rsLab}>Colunas</span>
        <span className={styles.rsSeg}>{["Datas", "Contrato", "Resumo do ano", "Geral"].map((g) => <i key={g}>{g}</i>)}</span>
        <span className={styles.rsLab}>Meses:</span>
        <span className={styles.rsMonths}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <i key={m} className={m <= shown ? styles.rsMonthOn : undefined} data-target={m === 3 && step === 1 ? "month-3" : undefined}>{m}</i>
          ))}
        </span>
        <span className={styles.rsLab}>Ano:</span>
        <span className={styles.rsYears}><i>2025</i><i className={styles.rsMonthOn}>2026</i></span>
      </div>

      <div className={styles.rsGrid} style={{ ["--rs-months" as string]: shown } as React.CSSProperties} role="presentation">
        <div className={`${styles.rsRow} ${styles.rsMonthHead}`}>
          <span className={styles.rsFix}>Resultado no período</span>
          <AnimatePresence initial={false}>
            {RS_MONTHS.slice(0, shown).map((label, i) => (
              <motion.span key={label} className={styles.rsMonth} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45, ease }}>
                <b>{label}</b>
                <small>Res. <em className={totals[i].res < 0 ? styles.rsNegTxt : styles.rsPosTxt}>{nf(totals[i].res)}</em> · Receber {nf(totals[i].bruto * 0.32)}</small>
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
        <div className={`${styles.rsRow} ${styles.rsColHead}`}>
          <span>Cliente</span><span>OS</span><span>Início</span><span>Contrato</span>
          {RS_MONTHS.slice(0, shown).map((label) => (
            <Fragment key={label}><span>Bruto</span><span>Saída</span><span>Res.</span></Fragment>
          ))}
        </div>
        <div className={`${styles.rsRow} ${styles.rsTotal}`}>
          <span>Σ {RS_ROWS.length} clientes</span><span>{RS_ROWS.reduce((a, r) => a + r.os, 0)}</span><span /><span className={styles.rsNum}>{nf(contract)}</span>
          {totals.slice(0, shown).map((t, i) => (
            <Fragment key={i}>
              <span className={styles.rsNum}>{nf(t.bruto)}</span>
              <span className={styles.rsNum}>{nf(t.saida)}</span>
              <span className={`${styles.rsNum} ${t.res < 0 ? styles.rsNegTxt : styles.rsPosTxt}`}>{nf(t.res)}</span>
            </Fragment>
          ))}
        </div>
        {RS_ROWS.map((r, ri) => (
          <motion.div
            key={r.name}
            className={`${styles.rsRow} ${flagged && ri === worst ? styles.rsFlag : ""}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease, delay: 0.3 + ri * 0.04 }}
          >
            <span className={styles.rsName}><i>#</i>{r.name}{r.alert ? <u /> : null}</span>
            <span className={styles.rsC}>{r.os}</span>
            <span className={styles.rsMu}>{r.ini}</span>
            <span className={styles.rsNum}>{nf(r.contrato)}</span>
            {r.m.slice(0, shown).map((m, mi) => <ResCells key={mi} m={m} fresh={mi === 2} row={ri} />)}
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {flagged && (
          <motion.div className={styles.toast} initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease }}>
            <span className={styles.toastDot} />
            <span><b>Clube Recanto no vermelho em março</b><small>Resultado −45.872 · saída maior que a receita</small></span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RequestScreen({ step }: { step: number }) {
  const approved = step >= 2;
  const paid = step >= 3;
  const nodes = [
    { label: "Colaborador", on: true },
    { label: "Gestor", on: approved },
    { label: "Financeiro", on: paid },
  ];
  return (
    <div className={styles.screen}>
      <div className={styles.screenHead}>
        <div>
          <strong>Solicitação de pagamento</strong>
          <span>SOL-031 · OS #0132 · Reforma da portaria</span>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {approved ? (
            <motion.span key="ok" className={`${styles.status} ${styles.statusOk}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <svg viewBox="0 0 24 24" width="13" height="13"><motion.path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.15 }} /></svg>
              Aprovado
            </motion.span>
          ) : (
            <motion.span key="wait" className={styles.status} exit={{ opacity: 0, y: -8 }}>
              <i className={styles.pulse} />Em análise
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className={styles.request}>
        <dl>
          <div><dt>Solicitante</dt><dd>Paulo Neves</dd></div>
          <div><dt>Valor</dt><dd className={styles.monoStrong}>R$ 1.850,00</dd></div>
          <div><dt>Motivo</dt><dd>Fechadura digital e acessórios</dd></div>
          <div><dt>Obra / OS</dt><dd>Condomínio Aurora · #0132</dd></div>
          <div><dt>Aprovador</dt><dd>Marcos Lima · alçada até R$ 5.000</dd></div>
        </dl>
        <motion.button type="button" tabIndex={-1} className={styles.approve} data-target="approve" animate={{ opacity: approved ? 0.4 : 1 }}>
          Aprovar solicitação
        </motion.button>
      </div>
      <div className={styles.timeline}>
        {nodes.map((node, i) => (
          <div key={node.label} className={styles.node}>
            {i > 0 && (
              <span className={styles.bar}><motion.i initial={false} animate={{ scaleX: node.on ? 1 : 0 }} transition={{ duration: 0.5, ease }} /></span>
            )}
            <motion.span className={styles.dot} initial={false} animate={node.on ? { backgroundColor: "#1c55c9", borderColor: "#1c55c9", color: "#fff" } : { backgroundColor: "#fff", borderColor: "#cbd5e1", color: "#94a3b8" }} transition={{ duration: 0.35, delay: node.on && i > 0 ? 0.35 : 0 }}>
              {i + 1}
            </motion.span>
            <small>{node.label}</small>
          </div>
        ))}
      </div>
      <AnimatePresence>
        {paid && (
          <motion.div className={styles.toast} initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease, delay: 0.5 }}>
            <span className={`${styles.toastDot} ${styles.toastOk}`} />
            <span><b>Pagamento programado · 05/12</b><small>Lançado no custo da OS #0132</small></span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ChatScreen({ step }: { step: number }) {
  const bubble = (on: boolean) => ({
    initial: false as const,
    animate: on ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 10, scale: 0.98 },
    transition: { duration: 0.4, ease },
  });
  return (
    <div className={styles.screen}>
      <div className={styles.screenHead}>
        <div>
          <strong>Chat da OS</strong>
          <span>#0132 · Reforma da portaria · 3 pessoas</span>
        </div>
        <span className={styles.ctxChip}>Vinculado à OS</span>
      </div>
      <div className={styles.chat}>
        <motion.div className={styles.msgIn} {...bubble(step >= 1)}>
          <b>Ana Ribeiro</b>A porta chegou com 2,10 m. Confirma o vão antes de instalar?
        </motion.div>
        <motion.div className={styles.msgOut} {...bubble(step >= 2)}>
          <b>Paulo Neves</b>Confirmo hoje à tarde e mando a foto aqui.
        </motion.div>
        <motion.div className={styles.attach} {...bubble(step >= 3)}>
          <span className={styles.thumb} />
          <span><b>medidas_vao.jpg</b><small>Anexado à OS #0132</small></span>
        </motion.div>
        <AnimatePresence>
          {step < 1 && (
            <motion.div className={styles.typing} exit={{ opacity: 0 }}>
              <i /><i /><i />
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div className={styles.memo} {...bubble(step >= 4)}>
          Seis meses depois, a medida continua aqui — na OS, com quem disse e quando.
        </motion.div>
      </div>
    </div>
  );
}

/* ───────────────────────── proof numbers ───────────────────────── */

const PROOF = [
  { value: "2.000+", label: "notas fiscais cadastradas" },
  { value: "300+", label: "ordens de serviço gerenciadas" },
  { value: "13", label: "módulos integrados em um sistema só" },
];

/* Counts up to "2.000+" style values, keeping the thousands dot and suffix.
 * After the first count it keeps re-counting from ~60% on a slow loop while on screen. */
const PROOF_LOOP_S = 6;
function CountUp({ text, run, live, delay }: { text: string; run: boolean; live: boolean; delay: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const counted = useRef(false);
  const target = Number(text.replace(/\D/g, ""));
  const suffix = text.replace(/[\d.]/g, "");
  useEffect(() => {
    const el = ref.current;
    if (!el || !run || !live) return;
    const write = (v: number) => { el.textContent = Math.round(v).toLocaleString("pt-BR") + suffix; };
    let controls: ReturnType<typeof animate> | null = null;
    let timer = 0;
    const count = (from: number, wait: number) => {
      controls = animate(from, target, {
        duration: 1.6,
        delay: wait,
        ease: [0.16, 1, 0.3, 1],
        onUpdate: write,
        onComplete: () => {
          counted.current = true;
          timer = window.setTimeout(() => count(Math.round(target * 0.6), 0), (PROOF_LOOP_S - 1.6) * 1000);
        },
      });
    };
    count(counted.current ? Math.round(target * 0.6) : 0, delay);
    return () => { controls?.stop(); window.clearTimeout(timer); write(target); };
  }, [run, live, target, suffix, delay]);
  return <span ref={ref}>{run ? `0${suffix}` : text}</span>;
}

function Proof() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const live = useInView(ref, { amount: 0.2 });
  const reduce = useReducedMotion();
  const run = inView && !reduce;
  return (
    <div ref={ref} className={styles.proof}>
      <motion.i
        className={styles.proofLine}
        aria-hidden="true"
        initial={reduce ? false : { scaleX: 0 }}
        animate={inView ? { scaleX: 1 } : undefined}
        transition={{ duration: 1.2, ease: [0.65, 0, 0.35, 1] }}
      />
      {PROOF.map((item, i) => (
        <motion.div
          key={item.label}
          initial={reduce ? false : { opacity: 0, y: 28, filter: "blur(8px)" }}
          animate={inView ? { opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } } : undefined}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.2 + i * 0.15 }}
        >
          <b aria-label={item.value}>{reduce ? item.value : <CountUp text={item.value} run={run} live={live} delay={0.2 + i * 0.15} />}</b>
          <span>{item.label}</span>
        </motion.div>
      ))}
    </div>
  );
}

/* ───────────────────────── player ───────────────────────── */

function offsetWithin(el: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return node === root ? { x, y } : null;
}

/* The animated system window. `only` pins it to one module (used on that
   module's own page): no tabs, the chapter simply loops. */
function ProductStage({ only }: { only?: ChapterKey }) {
  const chapters = only ? CHAPTERS.filter((c) => c.key === only) : CHAPTERS;
  const motionOff = useReducedMotion();
  // Pinned previews enter with their host page, so the window skips its own intro.
  const intro = !motionOff && !only;
  const reduce = motionOff;
  const stageRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, { amount: 0.3 });
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 760px)");
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const [chapter, setChapter] = useState(0);
  const [step, setStep] = useState(0);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [focus, setFocus] = useState<{ x: number; y: number; ax: number; ay: number } | null>(null);
  const appRef = useRef<HTMLDivElement>(null);
  const [clicks, setClicks] = useState(0);

  const current = chapters[chapter];
  const steps = current.steps;
  const lastStep = steps.length - 1;
  const shownStep = reduce ? lastStep : step;
  const totalMs = steps.reduce((sum, s) => sum + s.dur, 0);

  const goTo = useCallback((index: number) => {
    setChapter(index);
    setStep(0);
    setFocus(null);
  }, []);

  // Advance through steps; the cursor clicks just before each aimed step
  // ends, and the element under it gets a short press.
  useEffect(() => {
    if (reduce || !inView) return;
    const { dur } = steps[step];
    const aim = aimFor(chapters, chapter, step);
    const timers: number[] = [];
    if (aim) {
      timers.push(window.setTimeout(() => {
        setClicks((c) => c + 1);
        const el = appRef.current?.querySelector<HTMLElement>(`[data-target="${aim}"]`);
        if (el) {
          el.dataset.pressed = "1";
          timers.push(window.setTimeout(() => { delete el.dataset.pressed; }, 220));
        }
      }, Math.max(dur - 300, 0)));
    }
    timers.push(window.setTimeout(() => {
      if (step < lastStep) setStep(step + 1);
      else goTo((chapter + 1) % chapters.length);
    }, dur));
    return () => timers.forEach(window.clearTimeout);
  }, [chapter, step, steps, lastStep, inView, reduce, goTo]);

  // Aim the cursor at the current target. Positions come from the offset
  // chain (immune to the camera's scale); the cursor lives at app level so
  // it can travel from the screen to the sidebar.
  useLayoutEffect(() => {
    if (reduce) return;
    const aim = aimFor(chapters, chapter, step);
    const app = appRef.current;
    const cam = cameraRef.current;
    if (!aim || !app || !cam) {
      if (!aim && !steps[step - 1]?.aim) setFocus(null);
      return;
    }
    const measure = () => {
      const target = app.querySelector<HTMLElement>(`[data-target="${aim}"]`);
      if (!target) return;
      const inCamera = cam.contains(target);
      const local = offsetWithin(target, inCamera ? cam : app);
      const camOrigin = offsetWithin(cam, app);
      if (!local || !camOrigin) return;
      const cx = local.x + target.offsetWidth / 2;
      const cy = local.y + target.offsetHeight / 2;
      if (inCamera) {
        // Repeated clicks on the same control (advancing stages) keep the
        // camera still, so only the cursor and the OS move.
        const sameAsBefore = step > 0 && aimFor(chapters, chapter, step - 1) === aim;
        setFocus((prev) => (sameAsBefore && prev ? prev : { x: cx, y: cy, ax: camOrigin.x + cx, ay: camOrigin.y + cy }));
        setCursor({ x: camOrigin.x + cx, y: camOrigin.y + cy });
      } else {
        setFocus(null);
        setCursor({ x: cx, y: cy });
      }
    };
    const timers = [window.setTimeout(measure, 80), window.setTimeout(measure, 520)];
    return () => timers.forEach(window.clearTimeout);
  }, [chapter, step, steps, reduce]);

  // Camera: the whole platform (sidebar, top bar and screen) pushes in
  // towards whatever the cursor works on; it eases back out whenever the
  // cursor leaves for the sidebar. The cursor lives inside the zoomed app,
  // so its unscaled offsets stay correct.
  const zoomed = !reduce && focus !== null && step !== lastStep;
  const zoom = zoomed ? (narrow ? 1.12 : 1.26) : 1;
  const camera = focus && zoomed
    ? { scale: zoom, x: (1 - zoom) * focus.ax, y: (1 - zoom) * focus.ay }
    : { scale: 1, x: 0, y: 0 };

  return (
      <div id={only ? undefined : "tour-produto"} ref={stageRef} className={styles.stage}>
        <motion.div
          className={styles.glow}
          aria-hidden="true"
          initial={!intro ? false : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.8, ease, delay: 0.4 }}
        />
        <motion.div className={styles.tiltWrap}>
          <motion.div
            className={styles.frame}
            initial={!intro ? false : { opacity: 0, y: 140, rotateX: 32, scale: 0.86, filter: "blur(12px)" }}
            animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none", transform: "none" } }}
            transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
          >
            <div className={`${styles.window} ${plexSans.variable} ${plexMono.variable}`} aria-label={`Demonstração do Dr. Tasks: ${current.label}. ${current.caption}`} role="img">
              <div className={styles.chrome}>
                <span className={styles.dots}><i /><i /><i /></span>
                <motion.span
                  className={styles.url}
                  initial={!intro ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease, delay: 1.1 }}
                >
                  drtasks.com.br/<b>{current.path}</b>
                </motion.span>
              </div>
              <div className={styles.appClip}>
              <motion.div
                ref={appRef}
                className={styles.app}
                initial={false}
                animate={camera}
                transition={{ duration: 1.05, ease: [0.65, 0, 0.35, 1] }}
              >
                <nav className={styles.side} aria-hidden="true">
                  <span className={styles.sideMenu}><Svg size={15}>{Icon.menu}</Svg></span>
                  {[
                    ["chat", Icon.chat, "Chat"],
                    ["painel", Icon.home, "Painel"],
                    ["obras", Icon.obras, "Obras"],
                    ["alertas", Icon.bell, "Alertas"],
                    ["tarefas", Icon.tasks, "Tarefas"],
                    ["fluxos", Icon.flux, "FluxOS"],
                    ["suporte", Icon.headset, "Suporte"],
                    ["mapa", Icon.pin, "Mapa"],
                    ["seguranca", Icon.shield, "Segurança"],
                    ["solicitacoes", Icon.cart, "Solicit."],
                    ["docs", Icon.doc, "Docs"],
                    ["financeiro", Icon.money, "Financ."],
                  ].map(([key, icon, label], i) => (
                    <motion.span
                      key={key as string}
                      className={`${styles.sideItem} ${key === current.key ? styles.sideOn : ""}`}
                      data-target={`nav-${key as string}`}
                      initial={!intro ? false : { opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.45, ease, delay: 0.9 + i * 0.05 }}
                    >
                      {key === current.key && (
                        <motion.i layoutId="side-active" className={styles.sidePill} transition={{ type: "spring", stiffness: 420, damping: 36 }} aria-hidden="true" />
                      )}
                      <Svg>{icon as ReactNode}</Svg>
                      <small>{label as string}</small>
                    </motion.span>
                  ))}
                </nav>
                <div className={styles.main}>
                  <div className={styles.topbar} aria-hidden="true">
                    <span className={styles.tgl} />
                    <span className={styles.search}><Svg size={14}>{Icon.search}</Svg>Pesquise aqui<em><Svg size={10}>{Icon.target}</Svg>Nesta tela</em></span>
                    <span className={`${styles.topIcons} ${styles.topRight}`}>
                      <i className={styles.tiBox}><Svg size={15}>{Icon.list}</Svg></i>
                      <i className={styles.tiWarn}><Svg size={15}>{Icon.clip}</Svg><b>35</b></i>
                      <i><Svg size={15}>{Icon.bell}</Svg><b>1</b></i>
                      <i><Svg size={15}>{Icon.img}</Svg></i>
                      <i><Svg size={15}>{Icon.sparkle}</Svg></i>
                    </span>
                    <span className={styles.people}><i /><Svg size={12}>{Icon.chevDown}</Svg></span>
                  </div>
                  <div className={styles.screenWrap}>
                    <div ref={cameraRef} className={styles.camera}>
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={current.key}
                          className={styles.screenMotion}
                          initial={reduce ? false : { opacity: 0, scale: 1.03, filter: "blur(6px)" }}
                          animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
                          exit={{ opacity: 0, scale: 0.97, filter: "blur(6px)" }}
                          transition={{ duration: 0.5, ease }}
                        >
                          {current.key === "fluxos" && <FluxScreen step={shownStep} />}
                          {current.key === "financeiro" && <ResultScreen step={shownStep} />}
                          {current.key === "solicitacoes" && <RequestScreen step={shownStep} />}
                          {current.key === "chat" && <ChatScreen step={shownStep} />}
                        </motion.div>
                      </AnimatePresence>
                    </div>
                    {!reduce && (
                      <motion.div
                        className={styles.spotlight}
                        aria-hidden="true"
                        initial={false}
                        animate={{ opacity: zoomed ? 1 : 0 }}
                        transition={{ duration: 0.9, ease }}
                      >
                        <span style={focus ? { left: focus.x, top: focus.y } : undefined} />
                      </motion.div>
                    )}
                  </div>
                </div>
                <span className={styles.aiFab} aria-hidden="true"><Svg size={20}>{Icon.sparkle}</Svg></span>
                <AnimatePresence>
                  {cursor && !reduce && (
                    <motion.span
                      className={styles.cursor}
                      initial={{ opacity: 0, x: cursor.x + 60, y: cursor.y + 70 }}
                      animate={{ opacity: 1, x: cursor.x, y: cursor.y }}
                      exit={{ opacity: 0 }}
                      transition={{
                        x: { duration: 0.7, ease: [0.45, 0, 0.2, 1] },
                        y: { duration: 0.7, ease: [0.2, 0.75, 0.25, 1] },
                        opacity: { duration: 0.3 },
                      }}
                      aria-hidden="true"
                    >
                      <motion.span key={`r${clicks}`} className={styles.ripple} initial={{ scale: 0.2, opacity: clicks ? 0.85 : 0 }} animate={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.6, ease: [0.2, 0.7, 0.3, 1] }} />
                      <motion.svg
                        key={`c${clicks}`}
                        viewBox="0 0 24 24" width="22" height="22"
                        initial={{ scale: clicks ? 0.78 : 1 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 520, damping: 14 }}
                      >
                        <path d="M5 3l14 8.5-6.2 1.6L9.5 19z" fill="#1c55c9" stroke="#fff" strokeWidth="1.4" />
                      </motion.svg>
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
              </div>
            </div>
          </motion.div>

        </motion.div>

        {chapters.length > 1 && (
        <div className={styles.tabs} role="tablist" aria-label="Partes do sistema">
          {chapters.map((ch, i) => (
            <button
              key={ch.key}
              type="button"
              role="tab"
              aria-selected={i === chapter}
              className={`${styles.tab} ${i === chapter ? styles.tabOn : ""}`}
              onClick={() => goTo(i)}
            >
              {i === chapter && (
                <motion.i layoutId="tab-active" className={styles.tabPill} transition={{ type: "spring", stiffness: 380, damping: 34 }} aria-hidden="true">
                  <i className={styles.progress}>
                    {!reduce && (
                      <b key={`${ch.key}-${chapter}`} style={{ animationDuration: `${totalMs}ms`, animationPlayState: inView ? "running" : "paused" }} />
                    )}
                  </i>
                </motion.i>
              )}
              <span className={styles.tabIcon}><Svg size={13}>{TAB_ICONS[ch.key]}</Svg></span>
              <span className={styles.tabLabel}>{ch.label}</span>
            </button>
          ))}
        </div>
        )}
        <AnimatePresence mode="wait">
          <motion.p key={current.key} className={styles.caption} initial={{ opacity: 0, y: 6, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.35 }}>
            {current.caption}
          </motion.p>
        </AnimatePresence>
      </div>
  );
}

export function ProductHero() {
  const reduce = useReducedMotion();
  return (
    <section className={styles.hero} data-header-tone="dark" aria-labelledby="product-hero-title">
      <div className={styles.copy}>
        <h1 id="product-hero-title">
          <motion.span className={styles.headLine} initial={reduce ? false : { opacity: 0, y: 28, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.9, ease, delay: 0.05 }}>
            Feito por quem constrói.
          </motion.span>
          <motion.span initial={reduce ? false : { opacity: 0, y: 28, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.9, ease, delay: 0.18 }}>
            Pensado para quem decide.
          </motion.span>
        </h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 0.12 }}>
          Tecnologia de gestão desenvolvida a partir da realidade da engenharia e da construção civil.
        </motion.p>
        <motion.div className={styles.ctas} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 0.18 }}>
          <Link className="button button-primary" href={primaryCta.href}>{primaryCta.label}</Link>
          <a className={`button button-secondary ${styles.secondary}`} href="#tour-produto">Ver o sistema em ação</a>
        </motion.div>
      </div>

      <ProductStage />
      <Proof />
    </section>
  );
}

/** The same live system window, pinned to one module, for that module's page. */
const PREVIEW_BASE = 1120;
export function ProductPreview({ only }: { only: ChapterKey }) {
  // The window is laid out at the home's width and scaled down to fit the
  // column, so the grid keeps all its columns instead of being cut off.
  // Under 700px the mobile layout of the window takes over instead.
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ scale: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const sync = () => {
      const width = outer.clientWidth;
      if (width < 700) return setFit(null);
      const scale = Math.min(1, width / PREVIEW_BASE);
      setFit({ scale, height: inner.offsetHeight * scale });
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(outer);
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={outerRef} className={styles.previewOnly} style={fit ? { height: fit.height } : undefined}>
      <div
        ref={innerRef}
        className={styles.previewFit}
        style={fit ? { width: PREVIEW_BASE, transform: `scale(${fit.scale})` } : undefined}
      >
        <ProductStage only={only} />
      </div>
    </div>
  );
}

