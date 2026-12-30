import type { CSSProperties } from "react";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import styles from "./HeroFluxScreen.module.css";

const plexSans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--fx-sans", display: "swap" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--fx-mono", display: "swap" });

/**
 * The FluxOS screen of the home hero, drawn in HTML after the real FluxOS
 * (side rail, top bar, KPI cards, column bar and the stage table), so its
 * text stays sharp at any size. Laid out on a 980 x 559 canvas and scaled
 * with the window: every size is in --u, 1/980 of the screen's width.
 *
 * homeMotion.ts zooms #heroImg onto the KPI cards; its frames are computed
 * from the card positions here (see the comment there before moving them).
 * All data is fictional.
 */

const KPIS = [
  { label: "Carteira ativa", meta: "153 OS", value: "R$ 4,4M", note: "valor planejado", tone: "blue" },
  { label: "A faturar", meta: "17 OS", value: "R$ 292,2k", note: "medido, ainda sem NF", tone: "amb" },
  { label: "A receber", meta: "13 OS", value: "R$ 370,3k", note: "R$ 158,3k vencido", tone: "bad" },
  { label: "Recebido no mês", meta: "32 NFs", value: "R$ 425,8k", note: "líquido creditado", tone: "ok" },
  { label: "Atrasadas", meta: "OS", value: "68", note: "3 para cobrar no órgão", tone: "bad" },
  { label: "Margem real", meta: "média", value: "65%", note: "sobre o recebido", tone: "ok" },
] as const;

const STAGES = [
  { name: "Em obra", color: "#5B5BD6" },
  { name: "Relatório", color: "#5048C7" },
  { name: "Ag. ateste", color: "#4C3FB8" },
  { name: "A faturar", color: "#4338CA" },
  { name: "A receber", color: "#3B2FAB" },
  { name: "Recebida", color: "#312E81" },
] as const;

const GROUPS = [
  { name: "Execução", span: 1 },
  { name: "Fechamento · relatório e ateste", span: 2 },
  { name: "Faturamento · NF e recebimento", span: 3 },
] as const;

/** par: obra em execução; stv: OS parada no estágio; semnf/nrec/rec: medições. */
type Cell = { stage: number; kind: "par" | "stv" | "semnf" | "nrec" | "rec"; value: number; meds?: number };
type Row = { id: number; client: string; title: string; notes?: number; late?: boolean; cells: Cell[] };

const ROWS: Row[] = [
  { id: 1860, client: "Condomínio Aurora", title: "Reforma da portaria e guarita", notes: 2, cells: [{ stage: 0, kind: "par", value: 416126 }, { stage: 4, kind: "nrec", value: 52400, meds: 1 }] },
  { id: 1857, client: "Residencial Jardins", title: "Pintura das áreas comuns", late: true, cells: [{ stage: 0, kind: "par", value: 94813 }] },
  { id: 1853, client: "Colégio Boa Vista", title: "Troca do alambrado da quadra", cells: [{ stage: 1, kind: "stv", value: 48900 }] },
  { id: 1851, client: "Clínica Vida Leve", title: "Manutenção elétrica preventiva", notes: 1, cells: [{ stage: 2, kind: "stv", value: 31180 }] },
  { id: 1846, client: "Clube Recanto", title: "Ampliação do vestiário", cells: [{ stage: 3, kind: "semnf", value: 20304, meds: 1 }] },
  { id: 1839, client: "Hotel Mirante", title: "Impermeabilização da laje", cells: [{ stage: 4, kind: "nrec", value: 236359, meds: 2 }, { stage: 5, kind: "rec", value: 61200, meds: 1 }] },
  { id: 1833, client: "Shopping Vila Nova", title: "Instalação de câmeras", notes: 3, cells: [{ stage: 4, kind: "nrec", value: 70210, meds: 1 }] },
  { id: 1828, client: "Escola Horizonte", title: "Cobertura da quadra", cells: [{ stage: 5, kind: "rec", value: 344733, meds: 3 }] },
  { id: 1822, client: "Edifício Solar", title: "Modernização do elevador", cells: [{ stage: 5, kind: "rec", value: 126243, meds: 2 }] },
];

const money = (value: number) => value.toLocaleString("pt-BR");

/** Header totals: how many OS have something in the stage, and its sum. */
const TOTALS = STAGES.map((_, stage) => {
  const cells = ROWS.flatMap((row) => row.cells.filter((cell) => cell.stage === stage));
  return `${cells.length} · ${money(cells.reduce((sum, cell) => sum + cell.value, 0))}`;
});

const ICON = {
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  tasks: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2",
  zap: "M13 2 4 14h7l-1 8 9-12h-7z",
  file: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6",
  money: "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  people: "M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 20v-1a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8",
  pin: "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  chat: "M20 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  chevron: "M9 6l6 6-6 6",
  check: "M5 12l5 5 9-10",
  pencil: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
  note: "M5 5h14v10H9l-4 4z",
  flag: "M5 21V4M5 4h11l-2 4 2 4H5",
} as const;

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const NAV = [ICON.home, ICON.tasks, ICON.zap, ICON.file, ICON.money, null, ICON.people, ICON.pin, ICON.chart, ICON.chat];

function StageCell({ cell }: { cell: Cell }) {
  const value = money(cell.value);
  if (cell.kind === "par" || cell.kind === "stv") {
    return (
      <span
        className={`${styles.pill} ${cell.kind === "par" ? styles.par : styles.stv}`}
        style={{ "--c": STAGES[cell.stage].color } as CSSProperties}
      >
        {cell.kind === "par" && <i>‹</i>}
        <b>{value}</b>
        <i>{cell.kind === "par" ? "›" : <Icon d={ICON.chevron} />}</i>
      </span>
    );
  }
  return (
    <span className={`${styles.meds} ${styles[cell.kind]}`}>
      <small>{cell.meds} med.</small>
      {value}
    </span>
  );
}

export function HeroFluxScreen() {
  return (
    <div
      className={`${styles.screen} ${plexSans.variable} ${plexMono.variable}`}
      role="img"
      aria-label="Tela do FluxOS com dados fictícios: carteira ativa, valores a faturar, a receber e recebidos, e as obras por estágio"
    >
      <div id="heroImg" className={styles.camera}>
        <div className={styles.side} aria-hidden="true">
          <span className={styles.logo}>DT</span>
          {NAV.map((d, index) =>
            d === null ? (
              <span key={`sep-${index}`} className={styles.sep} />
            ) : (
              <span key={d} className={`${styles.nav} ${d === ICON.zap ? styles.navOn : ""}`}>
                <Icon d={d} />
              </span>
            ),
          )}
          <span className={styles.sideFoot}>
            <span className={styles.nav}><Icon d={ICON.gear} /></span>
          </span>
        </div>

        <div className={styles.app}>
          <div className={styles.topbar}>
            <span className={styles.toggle}><i /></span>
            <span className={styles.search}><Icon d={ICON.search} />Pesquise aqui</span>
            <span className={styles.spacer} />
            <span className={`${styles.ticon} ${styles.tasks}`}><Icon d={ICON.tasks} /><b>5</b></span>
            <span className={styles.ticon}><Icon d={ICON.calendar} /></span>
            <span className={styles.ticon}><Icon d={ICON.bell} /><b>9+</b></span>
            <span className={styles.ticon}><Icon d={ICON.image} /></span>
            <span className={styles.ticon}><Icon d={ICON.spark} /></span>
            <span className={styles.ticon}><Icon d={ICON.sun} /></span>
            <span className={styles.avatar}>AL</span>
          </div>

          <div className={styles.page}>
            <div className={styles.phead}>
              <div className={styles.ttl}>
                <strong>FluxOS</strong>
                <span>Visão clara da operação, do andamento aos resultados.</span>
              </div>
              <div className={styles.acts}>
                <span className={styles.hbtn}><Icon d={ICON.calendar} />Meu dia</span>
                <span className={`${styles.hbtn} ${styles.hbtnOn}`}><Icon d={ICON.receipt} />NF-e a emitir<b>6</b></span>
                <span className={styles.newos}>+ Nova OS</span>
              </div>
            </div>

            <div className={styles.kpis}>
              {KPIS.map((kpi) => (
                <div key={kpi.label} className={`${styles.kpi} ${styles[kpi.tone]}`}>
                  <span className={styles.kpiTop}><b>{kpi.label}</b><span>{kpi.meta}</span></span>
                  <strong>{kpi.value}</strong>
                  <small>{kpi.note}</small>
                </div>
              ))}
            </div>

            <div className={styles.tbar}>
              <span className={styles.lab}>Colunas</span>
              <span className={styles.segs}>
                <i><u />G1</i><i className={styles.segOn}><u />G2</i><i className={styles.segPart}><u />G3</i><i><u />G4</i><i><u />G5</i>
              </span>
              <span className={styles.pers}>Minhas colunas <Icon d={ICON.pencil} /></span>
              <span className={styles.tsep} />
              <span className={`${styles.pers} ${styles.persOn}`}><Icon d={ICON.check} />Fixas</span>
              <span className={styles.tsep} />
              <span className={styles.lab}>Estágios</span>
              <span className={styles.segs}>
                <i className={styles.segOn}>Completo</i><i>Pontos</i>
              </span>
              <span className={styles.spacer} />
              <span className={styles.lab}>30 de 62 colunas · dados fictícios</span>
            </div>

            <div className={styles.table}>
              <div className={`${styles.grid} ${styles.band}`}>
                <span className={styles.fixSpan}>Fixo · identificação</span>
                <span className={styles.stageSpan}>Grupo 2 · estágios</span>
              </div>
              <div className={`${styles.grid} ${styles.groups}`}>
                <span className={styles.fixSpan} />
                {GROUPS.map((group) => (
                  <span key={group.name} style={{ gridColumn: `span ${group.span}` }}>{group.name}</span>
                ))}
              </div>
              <div className={`${styles.grid} ${styles.heads}`}>
                <span className={styles.ckCell}><i className={styles.ck} /></span>
                <span>Nº</span>
                <span>Cliente</span>
                <span>Obra</span>
                {STAGES.map((stage, index) => (
                  <span key={stage.name} className={styles.sth} style={{ "--c": stage.color } as CSSProperties}>
                    <b><i />{stage.name}</b>
                    <small>{TOTALS[index]}</small>
                  </span>
                ))}
              </div>
              {ROWS.map((row) => (
                <div key={row.id} className={`${styles.grid} ${styles.row}`}>
                  <span className={styles.ckCell}><i className={styles.ck} /></span>
                  <span className={styles.osn}>{row.id}</span>
                  <span className={styles.client}>{row.client}</span>
                  <span className={styles.obra}>
                    <b>{row.title}</b>
                    {row.late && <em className={styles.flag}><Icon d={ICON.flag} />atrasada</em>}
                    {row.notes && <em className={styles.notes}><Icon d={ICON.note} />{row.notes}</em>}
                  </span>
                  {STAGES.map((stage, index) => {
                    const cell = row.cells.find((item) => item.stage === index);
                    return <span key={stage.name} className={styles.st}>{cell && <StageCell cell={cell} />}</span>;
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
