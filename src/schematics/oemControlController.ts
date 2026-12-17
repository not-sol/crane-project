import { initSchematicTooltips } from './schematicTooltips';

export type OemControlSheetKey = 'hoist' | 'jib' | 'slew' | 'plc1a23';

interface OemSheetGeometry {
  src: string;
  alt: string;
  sheetNumber: number;
  controllerTag: string;
  readyX: number;
  supplyRail: string;
  returnRail: string;
  readyBranch: string;
  posDrops: string[];
  negDrops: string[];
  leverPath: string;
  valveA: string;
  valveB: string;
  fastPath: string;
  limitPath: string;
  translation: string;
  supplyNote: string;
  inspectorChips: Array<{ id: string; label: string }>;
}

const SHEET_GEOMETRY: Record<OemControlSheetKey, OemSheetGeometry> = {
  hoist: {
    src: 'assets/images/oem-sheet33-hoist-control.svg',
    alt: 'NMF OEM hoisting control schematic sheet 33 (Hubwerk 1A33.1)',
    sheetNumber: 33,
    controllerTag: '1A33.1',
    readyX: 604,
    supplyRail: 'M172 92 H1910',
    returnRail: 'M172 128 H1910',
    readyBranch: 'M604 92 V716',
    posDrops: ['M266 92 V180 H72 V1024 H248 V862'],
    negDrops: [
      'M1730 128 V716',
      'M1730 556 H1906 V716',
      'M1730 556 H1960 V716',
    ],
    leverPath:
      'M214 286 V656 H236 V716 M284 286 V656 H306 V716 M390 286 V656 H372 V716 M478 234 V656 H440 V716',
    valveA: 'M494 862 V1218 H618 V862',
    valveB: 'M742 862 V1218 H866 V862',
    fastPath:
      'M1130 862 V1218 H1290 V1034 M1254 862 V994 H1276 L1290 1034 M1678 862 V1082',
    limitPath: 'M813 394 V716',
    translation:
      '<b>English reference (Sheet 33 · Hubwerk 1A33.1):</b> Hubwerk = Hoist · Poti Steuerpult = Potentiometer control panel (3A1-3R33.1) · Digitaler Ausgang = Digital output (1A23.1) · Endschalter = Limit switch (Q1.1.1.1.0) · Druckkontakt = Pressure high (Q1.1.1.1.1) · Schleichgang 1/2 = Slow 1/2 · Heben = Hook UP (2.1.1a · 1X4:15–16) · Senken = Hook DOWN (2.1.1b · 1X4:17–18) · Ventil Schnellgang = Fast-speed valve (3.10 · Q1.1.1.1.4 via 1K26.1).',
    supplyNote:
      '<b>Sheet 33 supply &amp; enable terminals:</b> +24 VDC (+1A3_1) → terminal 87 · 0 V (−1A3_1) → terminals 89 / 90 / 92 · Ready contact 1K5.4 (73–74) → terminal 82 · PE → 106/116.',
    inspectorChips: [
      { id: 'ctrl-1A33', label: '1A33.1 · Hoist Controller' },
      { id: 'poti-3R33', label: '3R33.1 · Hoist Lever Poti' },
      { id: 'ready-1K54-33', label: '1K5.4 (73–74) · Ready' },
      { id: 'valve-hoist-ab', label: '2.1.1a/b · Hook UP/DOWN' },
      { id: 'valve-fast-310', label: '3.10 / 1K26.1 · Fast Hoist' },
      { id: 'plc-1A23-33', label: '1A23.1 · Q1.1.1.1.0–4' },
    ],
  },
  jib: {
    src: 'assets/images/oem-sheet34-jib-control.svg',
    alt: 'NMF OEM jib control schematic sheet 34 (Ausleger 1A34.1)',
    sheetNumber: 34,
    controllerTag: '1A34.1',
    readyX: 742,
    supplyRail: 'M172 92 H1910',
    returnRail: 'M172 128 H1910',
    readyBranch: 'M742 92 V716',
    posDrops: ['M1784 92 V1038 H1626 V930'],
    negDrops: ['M1660 128 V164 H1766 V1002 H1712 V930'],
    leverPath:
      'M232 286 V656 H254 V716 M302 286 V656 H324 V716 M408 286 V656 H390 V716 M496 234 V656 H458 V716',
    valveA: 'M548 930 V1218 H672 V930',
    valveB: 'M796 930 V1218 H920 V930',
    fastPath: '',
    limitPath: 'M919 394 V716',
    translation:
      '<b>English reference (Sheet 34 · Ausleger 1A34.1):</b> Ausleger = Jib / boom · Poti Steuerpult = Potentiometer control panel (2A1-2R34.1) · Digitaler Ausgang = Digital output (1A25.1) · Endschalter = Limit switch (Q1.1.2.0.0) · Druckkontakt = Pressure high (Q1.1.2.0.1) · Schleichgang 1/2 = Slow 1/2 · Auftoppen = Jib UP (2.1.1a · 1X4:21–22) · Abtoppen = Jib DOWN (2.1.1b · 1X4:23–24).',
    supplyNote:
      '<b>Sheet 34 supply &amp; enable terminals:</b> +24 VDC (+1A3_1) → terminal 127 · 0 V (−1A3_1) → terminals 130 (132/129/128) · Ready contact 1K5.4 (83–84) → terminal 122 · PE → 156.',
    inspectorChips: [
      { id: 'ctrl-1A34', label: '1A34.1 · Jib Controller' },
      { id: 'poti-2R34', label: '2R34.1 · Jib Lever Poti' },
      { id: 'ready-1K54-34', label: '1K5.4 (83–84) · Ready' },
      { id: 'valve-jib-ab', label: '2.1.1a/b · Jib UP/DOWN' },
      { id: 'plc-1A25-34', label: '1A25.1 · Q1.1.2.0.0–3' },
    ],
  },
  slew: {
    src: 'assets/images/oem-sheet35-slew-control.svg',
    alt: 'NMF OEM slewing control schematic sheet 35 (Drehwerk 1A35.1)',
    sheetNumber: 35,
    controllerTag: '1A35.1',
    readyX: 742,
    supplyRail: 'M172 92 H1910',
    returnRail: 'M172 128 H1910',
    readyBranch: 'M742 92 V716',
    posDrops: ['M1538 92 V716'],
    negDrops: ['M1626 128 V716'],
    leverPath:
      'M232 286 V656 H254 V716 M302 286 V656 H324 V716 M408 286 V656 H390 V716 M496 234 V656 H458 V716',
    valveA: 'M548 930 V1218 H672 V930',
    valveB: 'M796 930 V1218 H920 V930',
    fastPath: '',
    limitPath: 'M1149 394 V716',
    translation:
      '<b>English reference (Sheet 35 · Drehwerk 1A35.1):</b> Drehwerk = Slewing · Poti Steuerpult = Potentiometer control panel (2A1-2R35.1) · Digitaler Ausgang = Digital output (1A23.1) · Druckkontakt = Pressure high (Q1.1.1.1.5) · Endschalter = Limit switch (Q1.1.1.1.6) · Schleichgang 1 = Slow 1 (Q1.1.1.1.7) · Links drehen = Turn LEFT (2.1.1a · 1X4:25–26) · Rechts drehen = Turn RIGHT (2.1.1b · 1X4:27–28).',
    supplyNote:
      '<b>Sheet 35 supply &amp; enable terminals:</b> +24 VDC (+1A3_1) → terminal 167 · 0 V (−1A3_1) → terminals 170 (172/169/168/166) · Ready contact 1K5.4 (93–94) → terminal 162 · PE → 186.',
    inspectorChips: [
      { id: 'ctrl-1A35', label: '1A35.1 · Slew Controller' },
      { id: 'poti-2R35', label: '2R35.1 · Slew Lever Poti' },
      { id: 'ready-1K54-35', label: '1K5.4 (93–94) · Ready' },
      { id: 'valve-slew-ab', label: '2.1.1a/b · Turn L/R' },
      { id: 'plc-1A23-35', label: '1A23.1 · Q1.1.1.1.5–7' },
    ],
  },
  plc1a23: {
    src: 'assets/images/oem-sheet24-plc-output-1a23.svg',
    alt: 'NMF OEM Sheet 24 PLC Digital Output module 1A23.1 (Q1.1.1.0.0–Q1.1.1.0.7 to relays 1K24.1–1K24.8)',
    sheetNumber: 24,
    controllerTag: '1A23.1',
    readyX: 604,
    supplyRail: 'M172 92 H1910',
    returnRail: 'M172 128 H1910',
    readyBranch: '',
    posDrops: [],
    negDrops: ['M1812 128 V198 H1988 V898 H242'],
    leverPath: '',
    valveA: '',
    valveB: '',
    fastPath: '',
    limitPath: '',
    translation:
      '<b>English reference (Sheet 24 · 1A23.1 PLC Output):</b> Digitaler Ausgang = Digital Output · Q1.1.1.0.0 Bremse Hubwerk = Brake hoisting gear (1K24.1) · Q1.1.1.0.1 Bremse Ausleger = Brake jib (1K24.2) · Q1.1.1.0.2 Bremse Drehwerk = Brake turning gear (1K24.3) · Q1.1.1.0.3 Bremse Hubwerk 2 = Brake hoisting gear 2 (1K24.4) · Q1.1.1.0.4 Bremse Ausleger 2 = Brake jib 2 (1K24.5) · Q1.1.1.0.5 0-16t heben = 0-16t hoisting (1K24.6) · Q1.1.1.0.6 Startanforderung = Power request signal (1K24.7) · Q1.1.1.0.7 Kran in Betrieb = Crane in operation (1K24.8).',
    supplyNote:
      '<b>Sheet 24 supply &amp; relay coils:</b> +24 VDC (+1A3_1) &amp; 0 V (−1A3_1) rails run 23.8A → 25.1A · PLC outputs 1A23.1 (.0–.7, ref 23.3C) drive interposing relay coils 1K24.1–1K24.8 (A1/A2) with common 0 V (−1A3_1) return bus.',
    inspectorChips: [
      { id: 'plc24-1K24-1', label: '1K24.1 · Brake Hoist (.0)' },
      { id: 'plc24-1K24-2', label: '1K24.2 · Brake Jib (.1)' },
      { id: 'plc24-1K24-3', label: '1K24.3 · Brake Slew (.2)' },
      { id: 'plc24-1K24-4', label: '1K24.4 · Brake Hoist 2 (.3)' },
      { id: 'plc24-1K24-5', label: '1K24.5 · Brake Jib 2 (.4)' },
      { id: 'plc24-1K24-6', label: '1K24.6 · 0–16t Hoist (.5)' },
      { id: 'plc24-1K24-7', label: '1K24.7 · Power Req (.6)' },
      { id: 'plc24-1K24-8', label: '1K24.8 · Crane In Op (.7)' },
    ],
  },
};

declare global {
  interface Window {
    S?: {
      power?: boolean;
      es?: boolean;
      start?: number;
      hs?: boolean;
      fastBypass?: boolean;
      block?: string | null;
      c?: { m?: number } | null;
    };
    elecStopped?: boolean;
    activeMotion?: () => string | null;
    getSafetyModel?: () => {
      fault?: string | null;
      latched?: boolean;
      craneOn?: boolean;
      relayLatched?: boolean;
      powerRequested?: boolean;
    };
  }
}

let initialized = false;

export function initOemControlSheets(): void {
  if (initialized) return;
  const root = document.getElementById('dbOemControl');
  if (!root) return;
  initialized = true;

  const $ = (id: string): HTMLElement | null => document.getElementById(id);
  const img = $('dbOemControlImage') as HTMLImageElement | null;
  const read = $('dbControlReadout');
  const trans = $('dbControlTranslation');
  const supplyNote = $('dbControlSupplyNote');
  const inspectorBar = $('dbOemControlInspectorBar');

  let activeSheet: OemControlSheetKey = 'hoist';
  let lastAutoMotion: string | null = null;

  const setPathState = (id: string, live: boolean, blocked: boolean): void => {
    const el = $(id);
    if (!el) return;
    el.classList.toggle('live', live && !blocked);
    el.classList.toggle('blocked', blocked);
  };

  const renderInspectorChips = (spec: OemSheetGeometry): void => {
    if (!inspectorBar) return;
    inspectorBar.innerHTML = spec.inspectorChips
      .map(
        (c) =>
          `<button type="button" class="oem-iec-chip" data-control-device="${c.id}">${c.label}</button>`
      )
      .join('');
    initSchematicTooltips();
  };

  const setSheet = (key: OemControlSheetKey): void => {
    activeSheet = key;
    const spec = SHEET_GEOMETRY[key];
    if (!spec) return;

    if (img) {
      img.src = spec.src;
      img.alt = spec.alt;
    }
    if (trans) trans.innerHTML = spec.translation;
    if (supplyNote) supplyNote.innerHTML = spec.supplyNote;

    $('dbControlSupplyFlow')?.setAttribute('d', spec.supplyRail);
    $('dbControlReturnFlow')?.setAttribute('d', spec.returnRail);
    $('dbControlReadyFlow')?.setAttribute('d', spec.readyBranch);
    $('dbControlPosDropFlow')?.setAttribute('d', spec.posDrops.join(' '));
    $('dbControlNegDropFlow')?.setAttribute('d', spec.negDrops.join(' '));
    $('dbControlLeverFlow')?.setAttribute('d', spec.leverPath);
    $('dbControlValveA')?.setAttribute('d', spec.valveA);
    $('dbControlValveB')?.setAttribute('d', spec.valveB);
    $('dbControlFast')?.setAttribute('d', spec.fastPath);
    $('dbControlLimitFlow')?.setAttribute('d', spec.limitPath);

    // Position 1K5.4 contact terminal markers on the active sheet's ready conductor
    const isPlc24 = key === 'plc1a23';
    $('dbControlReadyContactMark')?.classList.toggle('hidden', isPlc24);
    $('dbControlPlc24Group')?.classList.toggle('hidden', !isPlc24);

    const headTitle = root.querySelector('.db-oem-sheet-head b');
    if (headTitle) {
      headTitle.textContent = isPlc24
        ? 'OEM PLC DIGITAL OUTPUTS · DRAWING 824-0700-141 (4) · SHEET 24 (1A23.1)'
        : 'OEM CONTROL CIRCUIT · DRAWING 824-0700-141 (4) · SHEETS 33–35';
    }

    $('dbControlReadyTermTop')?.setAttribute('cx', String(spec.readyX));
    $('dbControlReadyTermTop')?.setAttribute('cy', '258');
    $('dbControlReadyTermBot')?.setAttribute('cx', String(spec.readyX));
    $('dbControlReadyTermBot')?.setAttribute('cy', '304');
    $('dbControlReadyContactClosed')?.setAttribute('cx', String(spec.readyX));
    $('dbControlReadyContactClosed')?.setAttribute('cy', '281');

    root.querySelectorAll<HTMLButtonElement>('[data-oem-control]').forEach((btn) => {
      const isSelected = btn.dataset.oemControl === key;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });

    renderInspectorChips(spec);
    refresh();
  };

  const refresh = (): void => {
    const board = $('nmfDraftingBoard');
    const isHardMode = board?.dataset.boardMode === 'hard';
    if (activeSheet === 'plc1a23' && !isHardMode) {
      setSheet('hoist');
      return;
    }

    let motion: string | null = null;
    try {
      motion = typeof window.activeMotion === 'function' ? window.activeMotion() : null;
    } catch {
      motion = null;
    }

    // Auto-switch sheet when a new crane lever motion starts (keep user on 1A23.1 PLC Output when selected)
    if (motion && motion !== lastAutoMotion && activeSheet !== 'plc1a23') {
      if (motion === 'hu' || motion === 'hd' || motion === 'hf') {
        if (activeSheet !== 'hoist') setSheet('hoist');
      } else if (motion === 'ju' || motion === 'jd') {
        if (activeSheet !== 'jib') setSheet('jib');
      } else if (motion === 'sl' || motion === 'sr') {
        if (activeSheet !== 'slew') setSheet('slew');
      }
    }
    lastAutoMotion = motion;

    const state = window.S ?? {};
    const sm = window.getSafetyModel?.();
    const stopped = Boolean(window.elecStopped);
    const safetyFault = Boolean(
      sm?.fault || document.querySelector('[data-safety-fault].active')
    );
    const limitInhibit = Boolean(
      state.block && String(state.block).toLowerCase().includes('limit')
    );
    // In Hard Mode, Power Available energizes 1K8.6 (Sheet 8) -> 1K5.4 (Sheet 5),
    // closing all 1K5.4 Ready contacts across Hoist (33), Jib (34), and Slew (35).
    // In Easy Mode, Crane Selector ON closes 1K5.4.
    const craneSelectorOn = Boolean(sm?.craneOn);
    const ready = isHardMode
      ? Boolean(sm?.powerRequested && !state.es && !safetyFault && !stopped)
      : Boolean(craneSelectorOn && !state.es && !safetyFault && !stopped);
    const blocked = !ready;

    const spec = SHEET_GEOMETRY[activeSheet];

    const hardPowerOff = isHardMode && !sm?.powerRequested;

    if (activeSheet === 'plc1a23') {
      const busLive = Boolean(!hardPowerOff && !state.es && !stopped);
      const busBlocked = Boolean(!hardPowerOff && !busLive);
      setPathState('dbControlSupplyFlow', busLive, busBlocked);
      setPathState('dbControlReturnFlow', busLive, busBlocked);
      setPathState('dbControlNegDropFlow', busLive, busBlocked);
      setPathState('dbControlReadyFlow', false, false);
      setPathState('dbControlPosDropFlow', false, false);
      ['dbControlLeverFlow', 'dbControlValveA', 'dbControlValveB', 'dbControlFast', 'dbControlLimitFlow'].forEach(
        (id) => setPathState(id, false, false)
      );

      const running = Boolean(state.power && !state.es && (state.start ?? 0) <= 0 && !stopped && ready);
      const hoistCmd = motion === 'hu' || motion === 'hd' || motion === 'hf';
      const jibCmd = motion === 'ju' || motion === 'jd';
      const slewCmd = motion === 'sl' || motion === 'sr';
      const cmdBlocked = !running || limitInhibit;

      const brkActive = running && Boolean((state as { brakeActive?: boolean }).brakeActive);
      const chLive = [
        brkActive && !cmdBlocked,
        brkActive && !cmdBlocked,
        brkActive && !cmdBlocked,
        brkActive && !cmdBlocked,
        brkActive && !cmdBlocked,
        hoistCmd &&
          !cmdBlocked &&
          ((!state.c || (state.c.m ?? 0) <= 16) ||
            (Boolean(state.fastBypass) && (!state.c || (state.c.m ?? 0) <= 35))),
        Boolean(sm?.powerRequested && busLive),
        running,
      ];
      const chBlocked = [
        hoistCmd && cmdBlocked,
        jibCmd && cmdBlocked,
        slewCmd && cmdBlocked,
        hoistCmd && cmdBlocked,
        jibCmd && cmdBlocked,
        false,
        false,
        false,
      ];
      const relayNames = [
        '1K24.1 (Brake Hoist)',
        '1K24.2 (Brake Jib)',
        '1K24.3 (Brake Slew)',
        '1K24.4 (Brake Hoist 2)',
        '1K24.5 (Brake Jib 2)',
        '1K24.6 (0–16t Hoist)',
        '1K24.7 (Power Request)',
        '1K24.8 (Crane in Op)',
      ];
      const activeRelays: string[] = [];
      for (let i = 0; i < 8; i++) {
        setPathState(`dbPlc24Ch${i}`, chLive[i], chBlocked[i]);
        setPathState(`dbPlc24Coil${i}`, chLive[i], chBlocked[i]);
        if (chLive[i]) activeRelays.push(relayNames[i]);
      }

      const readyBadge = $('dbControlReadyStatus');
      if (readyBadge) {
        readyBadge.classList.toggle('inhibited', !busLive);
        const span = readyBadge.querySelector('span');
        if (span) {
          span.textContent = busLive
            ? `SHEET 24 · 1A23.1 PLC OUTPUT · 24 VDC LIVE · ${activeRelays.length}/8 RELAYS ENERGIZED`
            : 'SHEET 24 · 1A23.1 PLC OUTPUT · 24 VDC SUPPLY INHIBITED (E-STOP / STOPPED)';
        }
      }
      if (read) {
        if (!busLive) {
          read.textContent =
            '24 VDC supply (+1A3_1 / −1A3_1) is inhibited by E-stop or circuit stop. All 1K24.1–1K24.8 relay coils are de-energized.';
        } else if (activeRelays.length === 0) {
          read.textContent =
            '1A23.1 PLC Output (Sheet 24) 24 VDC supply LIVE. No outputs energized — press Power Request (1K24.7), start the motor (1K24.8), or move a crane lever to energize brake relays 1K24.1–1K24.6.';
        } else {
          read.textContent = `Energized 1A23.1 PLC outputs: ${activeRelays.join(' · ')}. Click any relay chip below to inspect terminal & cross-reference sheets.`;
        }
      }
      return;
    }

    // Supply rails & drops (absent in Hard Mode until Power Request is granted)
    const showBlocked = !hardPowerOff && blocked;
    setPathState('dbControlSupplyFlow', ready, showBlocked);
    setPathState('dbControlReturnFlow', ready, showBlocked);
    setPathState('dbControlReadyFlow', ready, showBlocked);
    setPathState('dbControlPosDropFlow', ready, showBlocked);
    setPathState('dbControlNegDropFlow', ready, showBlocked);

    // 1K5.4 contact blade & terminals
    const readyCircle = $('dbControlReadyContactClosed');
    const readyBlade = $('dbControlReadyContactBridge');
    if (readyCircle) {
      readyCircle.classList.toggle('closed', ready);
      readyCircle.classList.toggle('open', !ready);
    }
    if (readyBlade) {
      readyBlade.setAttribute(
        'd',
        ready
          ? `M${spec.readyX} 258 V304`
          : `M${spec.readyX} 304 L${spec.readyX - 18} 260`
      );
      readyBlade.classList.toggle('closed', ready);
      readyBlade.classList.toggle('open', !ready);
    }

    // Reset command paths
    ['dbControlLeverFlow', 'dbControlValveA', 'dbControlValveB', 'dbControlFast'].forEach(
      (id) => setPathState(id, false, false)
    );
    setPathState('dbControlLimitFlow', false, limitInhibit);

    let direction: 'up' | 'down' | 'left' | 'right' | null = null;
    if (activeSheet === 'hoist') {
      direction = motion === 'hu' || motion === 'hf' ? 'up' : motion === 'hd' ? 'down' : null;
    } else if (activeSheet === 'jib') {
      direction = motion === 'ju' ? 'up' : motion === 'jd' ? 'down' : null;
    } else if (activeSheet === 'slew') {
      direction = motion === 'sl' ? 'left' : motion === 'sr' ? 'right' : null;
    }

    const active = Boolean(direction);
    const cmdBlocked = blocked || limitInhibit;
    const loadT = state.c?.m ?? 0;
    const hardFastOn =
      isHardMode &&
      activeSheet === 'hoist' &&
      !hardPowerOff &&
      !cmdBlocked &&
      (Boolean(state.hs) || Boolean(state.fastBypass)) &&
      loadT < 35;
    if (hardFastOn) {
      setPathState('dbControlFast', true, false);
    }
    if (active) {
      const outputA = direction === 'up' || direction === 'left';
      setPathState('dbControlLeverFlow', !cmdBlocked, cmdBlocked);
      setPathState(outputA ? 'dbControlValveA' : 'dbControlValveB', !cmdBlocked, cmdBlocked);
      if (
        activeSheet === 'hoist' &&
        direction === 'up' &&
        (motion === 'hf' || Boolean(state.hs) || Boolean(state.fastBypass)) &&
        (!isHardMode || loadT < 35)
      ) {
        setPathState('dbControlFast', !cmdBlocked, cmdBlocked);
      }
    }

    const readyBadge = $('dbControlReadyStatus');
    if (readyBadge) {
      readyBadge.classList.toggle('inhibited', !ready);
      const span = readyBadge.querySelector('span');
      if (span) {
        span.textContent = ready
          ? `SHEET ${spec.sheetNumber} · 24 VDC LIVE · READY CONTACT 1K5.4 CLOSED`
          : `SHEET ${spec.sheetNumber} · SUPPLY / READY PERMISSIVE OPEN · 1K5.4 OPEN`;
      }
    }

    if (read) {
      const names: Record<string, string> = {
        hu: 'HOIST UP (HEBEN)',
        hd: 'HOIST DOWN (SENKEN)',
        hf: 'FAST HOIST UP (SCHNELLGANG)',
        ju: 'JIB UP (AUFTOPPEN)',
        jd: 'JIB DOWN (ABTOPPEN)',
        sl: 'SLEW LEFT (LINKS DREHEN)',
        sr: 'SLEW RIGHT (RECHTS DREHEN)',
      };
      const readyText = ready
        ? '24 VDC SUPPLY (+1A3_1): LIVE · ENABLE CONTACT 1K5.4: CLOSED'
        : '24 VDC SUPPLY / ENABLE: INHIBITED · 1K5.4 CONTACT: OPEN';
      if (!active) {
        read.textContent = `${readyText}. Neutral lever: no directional solenoid output on ${spec.controllerTag}. Move a crane lever or inspect any IEC component below.`;
      } else if (cmdBlocked) {
        read.textContent = `${names[motion ?? ''] ?? 'Motion command'} requested on ${spec.controllerTag}, but output is inhibited (${limitInhibit ? 'end limit switch active' : 'check motor power, E-stop chain and safety reset'}). ${readyText}.`;
      } else {
        read.textContent = `${names[motion ?? ''] ?? 'Motion command'} active on ${spec.controllerTag}. ${readyText}. Blue animated trace follows the potentiometer setpoint and energized solenoid valve loop.${activeSheet === 'hoist' && (motion === 'hf' || state.hs) && direction === 'up' ? ' Fast-speed valve 3.10 (1K26.1) and PLC DO 1A23.1 Q1.1.1.1.4 are also energized.' : ''}`;
      }
    }
  };

  root.querySelectorAll<HTMLButtonElement>('[data-oem-control]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.oemControl as OemControlSheetKey | undefined;
      if (target && target in SHEET_GEOMETRY) setSheet(target);
    });
  });

  document
    .querySelector('#nmfDraftingBoard [data-dbtab="control"]')
    ?.addEventListener('click', () => setTimeout(refresh, 40));

  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (
      target?.closest(
        '#craneSelector,#safetyReset,#safetyRestore,[data-safety-fault],#bPow,#bEs,#bRst,#hardCraneSelector,#hardSafetyReset,#hardSafetyRestore,[data-hard-safety-fault],#hardPow,#hardMotorOff,#hardStartPermBtn,#hardFastBypass,#hardHs,#hardMode,#hardStowJib,#hardEs,#hardRst,[data-op-mode-btn]'
      )
    ) {
      setTimeout(refresh, 0);
    }
  });

  setSheet('hoist');
  window.setInterval(refresh, 120);
}
