/**
 * Five original vector illustrations for the DR.TASKS scroll film.
 * Scroll draws and assembles the vector parts; while a station is active,
 * independently timed CSS motion continues even with no wheel interaction.
 */
import { useId } from "react";
import styles from "./OperationalIllustrations.module.css";

export type OperationalIllustrationKind = "document" | "layers" | "person" | "receipt" | "bank";

const pathInk = { pathLength: 1, "data-draw": "" } as const;

function IllustrationArtwork({ kind, id }: { kind: OperationalIllustrationKind; id: string }) {
  switch (kind) {
    case "document":
      return <>
        <g className={styles.backPaper}>
          <path d="M180 84c-10-2-18 6-18 16v216c0 12 9 20 21 18l143-26c10-2 16-10 16-20V99c0-10-7-17-16-17Z" fill={`url(#${id}-surface)`} stroke="#45618D" strokeWidth="1.4"/>
        </g>
        <g className={styles.frontPaper}>
          <path {...pathInk} d="M206 54h131l45 44v229c0 12-9 20-20 20H206c-11 0-20-8-20-20V74c0-11 9-20 20-20Z" fill="rgba(19,30,48,.62)" stroke={`url(#${id}-ink)`} strokeWidth="2.3"/>
          <path {...pathInk} d="M337 54v35c0 7 5 12 12 12h33" stroke="#8AAAE8" strokeWidth="2.3"/>
          <path {...pathInk} d="M225 150h109M225 175h96M225 201h109" stroke="#5979A8" strokeWidth="2" strokeLinecap="round"/>
          <path {...pathInk} d="M224 279h117" stroke="#354E75" strokeWidth="7" strokeLinecap="round"/>
          <path {...pathInk} d="M224 279h74" stroke="#9FBEFF" strokeWidth="7" strokeLinecap="round"/>
          <path d="M225 91h22m-22 8h14" stroke="#AFC8F6" strokeWidth="2" strokeLinecap="round"/>
          <path d="m316 235 5 5 10-12" fill="none" stroke="#AFC8F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M224 307h35m9 0h18" stroke="#5979A8" strokeWidth="1.4" strokeLinecap="round"/>
          <text x="224" y="125" className={styles.eyebrowText}>ORDEM DE SERVIÇO</text>
          <text x="224" y="254" className={styles.valueText}>OS-128</text>
        </g>
        <g className={styles.note}>
          <path {...pathInk} d="M386 212c39 8 51 31 44 63" stroke="#87A8E5" strokeDasharray="3 8" strokeWidth="1.5"/>
          <circle className={styles.livingMark} cx="429" cy="276" r="5" fill="#D3E3FF"/>
          <text x="390" y="301" className={styles.ambientText}>ORIGEM</text>
        </g>
      </>;
    case "layers":
      return <>
        <path {...pathInk} d="M100 223C155 220 155 136 225 136H330C393 136 397 224 458 224" stroke={`url(#${id}-ink)`} strokeWidth="2.5" fill="none" strokeLinecap="round"/>
        <path className={styles.underTrace} d="M100 223C155 220 155 136 225 136H330C393 136 397 224 458 224" stroke="#314562" strokeWidth="1" fill="none"/>
        <g className={styles.firstNode}>
          <circle cx="122" cy="222" r="34" fill="rgba(20,35,58,.68)" stroke="#526F9E" strokeWidth="1.6"/>
          <path {...pathInk} d="m108 221 11 10 18-21" stroke="#BDCEFF" strokeWidth="3" strokeLinecap="round"/>
          <text className={styles.nodeLabel} x="122" y="278" textAnchor="middle">INÍCIO</text>
        </g>
        <g className={styles.midNode}>
          <circle cx="278" cy="136" r="47" fill={`url(#${id}-surface)`} stroke="#A9C5FD" strokeWidth="2"/>
          <circle {...pathInk} cx="278" cy="136" r="61" fill="none" stroke="#6B8BCB" strokeWidth="1.5" strokeDasharray="4 9"/>
          <path {...pathInk} d="M258 123h12v12h-12zM286 123h12v12h-12zM272 149h12v12h-12zM264 135v9h28v-9M278 144v5" stroke="#E0EBFF" strokeWidth="2.7" strokeLinecap="round"/>
          <text className={styles.nodeLabel} x="278" y="215" textAnchor="middle">EXECUÇÃO</text>
        </g>
        <g className={styles.lastNode}>
          <circle cx="435" cy="222" r="33" fill="rgba(19,30,50,.72)" stroke="#6D87B2" strokeWidth="1.7"/>
          <path {...pathInk} d="M421 222h29m-10-10 10 10-10 10" stroke="#B5CCFC" strokeWidth="2.4" strokeLinecap="round"/>
          <text className={styles.nodeLabel} x="435" y="278" textAnchor="middle">PRÓXIMA</text>
        </g>
        <g className={styles.movingSatellite}><circle cx="332" cy="136" r="5" fill="#D4E4FF"/><circle cx="332" cy="136" r="12" fill="none" stroke="#9AB9FC" opacity=".4"/></g>
        <text x="279" y="50" textAnchor="middle" className={styles.ambientText}>HISTÓRICO EM MOVIMENTO</text>
      </>;
    case "person":
      return <>
        <path {...pathInk} d="M280 47 398 95v97c0 78-45 132-118 173-73-41-118-95-118-173V95L280 47Z" stroke={`url(#${id}-ink)`} strokeWidth="2.8" fill="rgba(18,32,53,.20)"/>
        <path {...pathInk} d="M280 74 370 110v82c0 59-32 104-90 142-58-38-90-83-90-142v-82L280 74Z" stroke="#344B70" strokeWidth="1" fill="none"/>
        <path d="m266 98 14-6 14 6M204 117v24M356 117v24" fill="none" stroke="#6886B9" strokeWidth="1.5" strokeLinecap="round"/>
        <g className={styles.personSilhouette}>
          <circle {...pathInk} cx="280" cy="154" r="33" stroke="#AFC8F6" strokeWidth="2.6" fill="rgba(49,74,120,.18)"/>
          <path {...pathInk} d="M222 251c4-37 26-57 58-57s54 20 58 57" stroke="#AFC8F6" strokeWidth="2.6" strokeLinecap="round" fill="none"/>
        </g>
        <g className={styles.approvalSignature}>
          <path d="M311 239c14-14 37-13 52 1s15 37 1 52-38 15-53 0-14-38 0-53Z" fill={`url(#${id}-surface)`} stroke="#88ACF2" strokeWidth="1.6"/>
          <path {...pathInk} d="m319 265 14 14 26-30" stroke="#E8F1FF" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
        </g>
        <g className={styles.note}><path {...pathInk} d="M400 137h56M400 153h40" stroke="#6886B9" strokeWidth="1.7"/><text x="400" y="120" className={styles.ambientText}>ALÇADA N1</text></g>
        <text x="89" y="210" className={styles.ambientText}>DECISÃO HUMANA</text>
      </>;
    case "receipt":
      return <>
        <g className={styles.receiptBody}>
          <path {...pathInk} d="M199 64h166v241l-18-10-18 10-18-10-18 10-18-10-18 10-18-10-18 10-22-10V64Z" fill="rgba(20,37,61,.46)" stroke={`url(#${id}-ink)`} strokeWidth="2.5" strokeLinejoin="round"/>
          <text x="230" y="119" className={styles.eyebrowText}>PAGAMENTO</text>
          <text x="229" y="166" className={styles.receiptValue}>R$ 2.480</text>
          <path {...pathInk} d="M231 197h92M231 219h67" stroke="#6889BC" strokeWidth="2" strokeLinecap="round"/>
          <path d="M231 239v9m5-9v9m7-9v9m4-9v9m8-9v9m6-9v9m4-9v9m9-9v9m5-9v9m7-9v9m4-9v9m8-9v9m5-9v9m6-9v9m5-9v9" stroke="#6889BC" strokeWidth="1.5"/>
          <path {...pathInk} d="M231 263h103" stroke="#97B6F1" strokeWidth="1.6" strokeDasharray="4 6"/>
        </g>
        <g className={styles.coinOne}>
          <circle cx="392" cy="226" r="42" fill={`url(#${id}-surface)`} stroke="#9AB9F0" strokeWidth="2"/>
          <circle cx="392" cy="226" r="33" fill="none" stroke="#5579AF" strokeWidth="1"/>
          <path {...pathInk} d="M401 214c-4-7-18-8-19 1-2 12 20 5 20 19-1 10-17 12-23 4M391 203v45" stroke="#D5E7FF" strokeWidth="2.6" strokeLinecap="round" fill="none"/>
        </g>
        <g className={styles.coinTwo}><circle cx="166" cy="269" r="23" stroke="#52729D" strokeWidth="1.8" fill="rgba(19,31,51,.72)"/><path {...pathInk} d="m158 269 6 6 12-13" stroke="#B1D7F8" strokeWidth="2" fill="none"/></g>
        <path {...pathInk} d="M406 133c29-14 50-6 60 13M142 167c-14 18-16 37-6 55" stroke="#6B8DBD" strokeWidth="1.4" fill="none" strokeLinecap="round"/>
      </>;
    case "bank":
      return <>
        <g className={styles.bankArchitecture}>
          <path {...pathInk} d="m173 137 107-63 107 63H173Z" stroke={`url(#${id}-ink)`} strokeWidth="2.7" fill="rgba(36,60,99,.18)" strokeLinejoin="round"/>
          <path {...pathInk} d="M184 317h192M170 333h220M195 148v159M235 148v159M325 148v159M365 148v159" stroke="#9AB7ED" strokeWidth="2.1" strokeLinecap="round"/>
        </g>
        <path d="m207 128 73-43 73 43M187 153h56m74 0h56M187 300h56m74 0h56M204 164v123m22-123v123m108-123v123m22-123v123" fill="none" stroke="#526F9E" strokeWidth="1.2" strokeLinecap="round"/>
        <circle cx="280" cy="115" r="9" fill="none" stroke="#AFC8F6" strokeWidth="1.6"/>
        <g className={styles.matchCore}>
          <circle cx="280" cy="231" r="49" stroke="#9DC2FA" strokeWidth="2" fill={`url(#${id}-surface)`}/>
          <path {...pathInk} d="m254 231 17 17 34-37" stroke="#E9F2FF" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          <circle cx="280" cy="231" r="66" stroke="#6083BF" opacity=".7" strokeDasharray="3 11" fill="none"/>
        </g>
        <g className={styles.streamLeft}><path {...pathInk} d="M76 210h87l26 21" stroke="#84A9EB" strokeWidth="2" fill="none"/><circle cx="76" cy="210" r="6" fill="#A9C8FF"/><text x="52" y="189" className={styles.ambientText}>EXTRATO</text></g>
        <g className={styles.streamRight}><path {...pathInk} d="M483 210h-85l-27 21" stroke="#84A9EB" strokeWidth="2" fill="none"/><circle cx="483" cy="210" r="6" fill="#A9C8FF"/><text x="432" y="189" className={styles.ambientText}>PAGAMENTO</text></g>
        <text x="280" y="380" textAnchor="middle" className={styles.nodeLabel}>CONCILIAÇÃO VINCULADA</text>
      </>;
  }
}

/** `bare` drops the halo and orbit arcs, leaving only the icon itself. */
export function OperationalIllustration({ kind, bare = false }: { kind: OperationalIllustrationKind; bare?: boolean }) {
  const id = `illustration-${useId().replace(/:/g, "")}`;
  return <svg className={styles.artwork} data-bare={bare || undefined} fill="none" strokeLinejoin="round" viewBox="0 0 560 400" role="img" aria-label={{document:"Ordem de serviço sendo desenhada",layers:"Etapas conectadas em movimento",person:"Responsável e aprovação registrada",receipt:"Pagamento com vínculo à solicitação",bank:"Conciliação ligando extrato e pagamento"}[kind]}>
    <defs>
      <linearGradient id={`${id}-ink`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#4D6EA8"/><stop offset="54%" stopColor="#B5CDF9"/><stop offset="100%" stopColor="#6B8EC7"/></linearGradient>
      <linearGradient id={`${id}-surface`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#233B62"/><stop offset="100%" stopColor="#0E1727"/></linearGradient>
      <radialGradient id={`${id}-glow`}><stop offset="0%" stopColor="#547BBE" stopOpacity=".15"/><stop offset="80%" stopColor="#182944" stopOpacity=".05"/><stop offset="100%" stopColor="#0D131E" stopOpacity="0"/></radialGradient>
    </defs>
    {bare ? null : <>
      <ellipse className={styles.aura} cx="280" cy="205" rx="236" ry="188" fill={`url(#${id}-glow)`}/>
      <path className={styles.arcA} d="M73 122C135 15 384 10 493 108" fill="none" stroke="#385278" strokeWidth="1" opacity=".36"/>
      <path className={styles.arcB} d="M53 292c79 101 331 117 449-7" fill="none" stroke="#4F6C9B" strokeWidth="1" opacity=".30"/>
    </>}
    <IllustrationArtwork kind={kind} id={id}/>
  </svg>;
}
