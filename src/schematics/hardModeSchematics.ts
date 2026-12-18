export type HardSheetGroupKey =
  | 'hardPower'
  | 'hardPlcCore'
  | 'hardPlcIn'
  | 'hardBrakes'
  | 'hardMonitors'
  | 'hardAux';

interface LiveCraneSnapshot {
  powered: boolean;
  starting: boolean;
  estop: boolean;
  fault: string | null;
  latched: boolean;
  craneOn: boolean;
  powerRequested: boolean;
  startPermitted: boolean;
  powerRequestOff: boolean;
  powerRequestPending: boolean;
  powerReqPressed: boolean;
  roomThermostat: boolean;
  roomFanTimerDone: boolean;
  roomFanTimerRemaining: number;
  ready: boolean;
  highSpeed: boolean;
  loadT: number;
  radiusM: number;
  luffDeg: number;
  hookHeightM: number;
  hw: { HW1: number; HW2: number; HW3: number; HW4: number; HW5: number; HW6: number };
  oilTemp: number;
  hoistMoving: boolean;
  hoistUp: boolean;
  hoistDown: boolean;
  fastBypass: boolean;
  jibMoving: boolean;
  slewMoving: boolean;
  jibUp: boolean;
  jibDown: boolean;
  slewLeft: boolean;
  slewRight: boolean;
  park: boolean;
  overload: boolean;
  floodLight: boolean;
  cabinLight: boolean;
  jibWarn: boolean;
  wiper: boolean;
  horn: boolean;
  brakeActive: boolean;
  loadStep45: boolean;
  seaWave: number;
  heelDeg: number;
  heel3: boolean;
  heel5: boolean;
  cooler1Fault: boolean;
  cooler2Fault: boolean;
  gearCoolerFault: boolean;
}

interface LiveCard {
  label: string;
  value: string;
  state: 'ok' | 'warn' | 'trip' | 'idle';
}

interface HardSheetSpec {
  blatt: number;
  shortLabel: string;
  title: string;
  voltage: string;
  railEnergized: (c: LiveCraneSnapshot) => boolean;
  englishRef: string;
  cards: (c: LiveCraneSnapshot) => LiveCard[];
}

export const HARD_SHEET_GROUPS: Record<
  HardSheetGroupKey,
  { title: string; sheets: HardSheetSpec[] }
> = {
  hardPower: {
    title: 'POWER SUPPLY, OIL COOLERS, CONTACTOR COILS & SLIP RING · BLATT 2, 3, 5, 58',
    sheets: [
      {
        blatt: 2,
        shortLabel: 'BLATT 2 · OIL COOLERS',
        title: 'OIL COOLER 1 / 2 & GEAR OIL COOLER · SHEET 2',
        voltage: '440 V AC / 60 Hz · 1Q2.1–1Q2.3 · 1K5.1–1K5.3',
        railEnergized: (c) => c.powerRequested && !c.estop,
        englishRef:
          'Ölkühler 1/2 = Hydraulic Oil Cooler 1/2 (1.1 kW each, 1Q2.1/1Q2.2, 1K5.1/1K5.2) · Getriebeölkühler = Gear Oil Cooler (0.37 kW, 1Q2.3, 1K5.3).',
        cards: (c) => [
          { label: '1Q2.1 / 1Q2.2 / 1Q2.3', value: c.powerRequested ? 'CLOSED (440 V TO 1K5.1–3)' : 'OPEN', state: c.powerRequested ? 'ok' : 'idle' },
          { label: 'OIL COOLER 1 (1K5.1)', value: c.powered && !c.estop && !c.fault ? 'RUNNING (1.1 kW)' : 'STOPPED (1K5.1 OPEN)', state: c.powered && !c.estop && !c.fault ? 'ok' : 'idle' },
          { label: 'OIL COOLER 2 (1K5.2)', value: c.powered && !c.estop && !c.fault ? 'RUNNING (1.1 kW)' : 'STOPPED (1K5.2 OPEN)', state: c.powered && !c.estop && !c.fault ? 'ok' : 'idle' },
          { label: 'GEAR OIL COOLER (1K5.3)', value: c.powered && !c.estop && !c.fault ? 'RUNNING (0.37 kW)' : 'STOPPED (1K5.3 OPEN)', state: c.powered && !c.estop && !c.fault ? 'ok' : 'idle' },
          { label: 'OIL COOLER LAMP', value: c.powered && !c.estop && !c.fault ? 'LIT (RUNNING)' : 'OFF', state: c.powered && !c.estop && !c.fault ? 'ok' : 'idle' },
        ],
      },
      {
        blatt: 3,
        shortLabel: 'BLATT 3 · 24V PSUs',
        title: 'CONTROL TRANSFORMER 1T3.1 & 24 VDC PSUs · SHEET 3',
        voltage: '440 V → 230 V AC / 28 V AC & 4× 24 VDC (1A3.1–1A3.4)',
        railEnergized: (c) => c.powerRequested && !c.powerRequestOff,
        englishRef:
          '1T3.1 = Control transformer (230 V AC contactors 1L1/1L2-1T3; 28 V AC valves 2L1/2L2-1T3) · 1A3.1 = PLC/Relays 24 VDC · 1A3.2 = Feed/CT · 1A3.3 = Analog/Encoders · 1A3.4 = Cabin lamps.',
        cards: (c) => {
          const pwr = c.powerRequested && !c.powerRequestOff;
          return [
            { label: '1Q3.1 / 1T3.1 (440 V)', value: pwr ? 'CLOSED · ENERGIZED' : 'OFF (NO POWER)', state: pwr ? 'ok' : 'idle' },
            { label: '1F3.2 · 230 V AC RAIL', value: pwr ? 'LIVE · CONTACTORS & PSUs' : 'DE-ENERGIZED', state: pwr ? 'ok' : 'idle' },
            { label: '1F3.1 · 28 V AC RAIL', value: pwr ? 'LIVE · VALVE RECTIFIER' : 'DE-ENERGIZED', state: pwr ? 'ok' : 'idle' },
            { label: '1A3.1 / 1F3.3 (+24 VDC)', value: pwr ? '24.0 V · PLC & RELAYS' : '0 V · OFF', state: pwr ? 'ok' : 'idle' },
            { label: '1A3.2–1A3.4 (+24 VDC)', value: pwr ? '24.0 V · CT / ANALOG / CABIN' : '0 V · OFF', state: pwr ? 'ok' : 'idle' },
          ];
        },
      },
      {
        blatt: 5,
        shortLabel: 'BLATT 5 · CONTACTORS',
        title: '230 V AC CONTACTOR & SLIP-RING COILS · SHEET 5',
        voltage: '230 V AC (1L1/1L2-1T3) · 1K5.1–1K5.9 · SR10–SR13',
        railEnergized: (c) => !c.estop && !c.latched,
        englishRef:
          '1K5.4 = Ready for operation · 1K5.5 = Power available signal (SR10–11) · 1K5.6 = Ready for start (SR12–13) · 1K5.7 = Main contactor · 1K5.8 = Delta · 1K5.9 = Star (interlocked via DOLD 1A4.1).',
        cards: (c) => [
          { label: 'SR10–11 / SR12–13', value: c.powerRequested ? 'CLOSED (POWER GRANTED)' : 'OPEN', state: c.powerRequested ? 'ok' : 'idle' },
          { label: '1K5.5 / 1K5.6 COILS', value: c.powerRequested ? 'ENERGIZED (230 V)' : 'DE-ENERGIZED', state: c.powerRequested ? 'ok' : 'idle' },
          { label: '1K8.6 → 1K5.4 READY', value: c.powerRequested && !c.estop && !c.fault ? '1K5.4 ENERGIZED (READY)' : 'DE-ENERGIZED', state: c.powerRequested && !c.estop && !c.fault ? 'ok' : 'idle' },
          { label: '1A4.1 SAFETY CONTACT', value: !c.estop && !c.latched ? 'CLOSED' : 'OPEN / TRIPPED', state: !c.estop && !c.latched ? 'ok' : 'trip' },
          { label: '1K5.7 / 1K5.8 / 1K5.9', value: c.starting ? 'MAIN + STAR (Y)' : c.powered ? 'MAIN + DELTA (Δ)' : 'OPEN', state: c.powered ? 'ok' : 'idle' },
        ],
      },
      {
        blatt: 58,
        shortLabel: 'BLATT 58 · SLIP RING',
        title: 'SLIP RING · POWER REQUEST, READY FOR START & POWER AVAILABLE · SHEET 58',
        voltage: 'SR0–SR17 · SR10–11 Power Available · SR12–13 Ready for Start · SR14–15 Power Request',
        railEnergized: (c) => c.powerRequested || c.powerReqPressed || c.powerRequestPending,
        englishRef:
          'Schleifring = Slip ring · SR10–SR11 = Power available signal indicator lamp (1K5.5) · SR12–SR13 = Ready for start contactor A1–A2 (1K5.6) · SR14–SR15 = Non-latching Power request signal push button (1K24.7) · SR16–SR17 = After starting closed (1K24.8).',
        cards: (c) => [
          {
            label: 'SR14–15 POWER REQ BTN',
            value: c.powerReqPressed
              ? 'PRESSED (CLOSED)'
              : c.powerRequestPending
                ? 'PULSE SENT (1s DELAY)'
                : c.powerRequested
                  ? 'RELEASED (GRANTED)'
                  : 'OPEN',
            state: c.powerReqPressed || c.powerRequested ? 'ok' : c.powerRequestPending ? 'warn' : 'idle',
          },
          {
            label: '1S18.5 POWER REQ OFF',
            value: c.powerRequestOff ? 'LATCHED OFF (CUT)' : 'RELEASED (NORMAL)',
            state: c.powerRequestOff ? 'trip' : 'ok',
          },
          {
            label: 'SR12–13 READY FOR START',
            value:
              c.powerRequested && !c.powerRequestOff
                ? 'ENERGIZED (A1–A2 LIVE)'
                : c.powerRequestPending
                  ? 'WAITING 1s DELAY…'
                  : 'DE-ENERGIZED',
            state: c.powerRequested && !c.powerRequestOff ? 'ok' : c.powerRequestPending ? 'warn' : 'idle',
          },
          {
            label: 'SR10–11 POWER AVAILABLE',
            value: c.powerRequested && !c.powerRequestOff ? 'LIT (POWER AVAILABLE)' : 'OFF (NOT AVAILABLE)',
            state: c.powerRequested && !c.powerRequestOff ? 'ok' : 'idle',
          },
          {
            label: 'SR16–17 AFTER STARTING',
            value: c.powered && !c.estop && !c.fault ? 'CLOSED (MOTOR RUNNING)' : 'OPEN',
            state: c.powered && !c.estop && !c.fault ? 'ok' : 'idle',
          },
        ],
      },
    ],
  },

  hardPlcCore: {
    title: 'PLC CORE I/O, ENCODERS & LOAD PIN · BLATT 7, 8, 9, 10',
    sheets: [
      {
        blatt: 7,
        shortLabel: 'BLATT 7 · PLC INPUTS',
        title: 'COMPACT PLC 1A6.1 CORE INPUTS · SHEET 7',
        voltage: '24 VDC (+1A3_1) & 0–10 V (+1A3_3) · I0.0–I0.5 · U0/U1',
        railEnergized: () => true,
        englishRef:
          'U0 = Hoist Pressure (3.15) · U1 = Heeling 0–10 V (1A7.1) · I0.0 = Crane Off (2S7.1) · I0.1 = Crane On (2S7.2) · I0.2 = Reset (1S7.4) · I0.3 = Test (1S7.5) · I0.4 = Pressure Bridge (1S7.6) · I0.5 = 1A4.1.',
        cards: (c) => [
          { label: '1A4.1 (13–14) → I0.1', value: c.powerRequested && !c.estop ? 'CLOSED (1A4.1 ACTIVE)' : 'OPEN (E-STOP / OFF)', state: c.powerRequested && !c.estop ? 'ok' : 'trip' },
          { label: 'I0.2 CRANE ON (2S7.2)', value: c.craneOn ? '1 · CRANE ON' : '0 · CRANE OFF', state: c.craneOn ? 'ok' : 'idle' },
          { label: 'I0.3 RESET (1S7.4)', value: !c.latched ? 'RESET COMPLETE' : 'RESET REQUIRED', state: !c.latched ? 'ok' : 'warn' },
          { label: 'U0 HOIST PRESSURE', value: `${(0.8 + c.loadT * 0.18).toFixed(1)} V`, state: c.overload ? 'trip' : 'ok' },
          {
            label: 'U1 HEELING (1A7.1)',
            value: `${c.heelDeg.toFixed(1)}° (${Math.min(10, c.heelDeg).toFixed(1)} V)${c.heel5 ? ' · 5° ALARM' : c.heel3 ? ' · 3° WARN' : ''}`,
            state: c.heel5 ? 'trip' : c.heel3 ? 'warn' : 'ok',
          },
        ],
      },
      {
        blatt: 8,
        shortLabel: 'BLATT 8 · PLC OUTPUTS',
        title: 'PLC 1A6.1 SPEED DEFECT & CORE OUTPUTS · SHEET 8',
        voltage: '24 VDC (+1A3_1) · I0.6–I0.7 · Q0.0–Q0.5 → 1K8.1–1K8.6',
        railEnergized: () => true,
        englishRef:
          'I0.6 = Hoist Speed Defect (1S8.1) · I0.7 = Jib Speed Defect (1S8.2) · Q0.0–Q0.5 drive interposing relays 1K8.1 (Main), 1K8.2 (Delta), 1K8.3 (Star), 1K8.4 (Oil Cooler), 1K8.5 (Gear Cooler), 1K8.6 (Ready).',
        cards: (c) => [
          { label: 'I0.6 / I0.7 SPEED MON', value: c.fault === 'hoist-overspeed' || c.fault === 'jib-overspeed' ? 'FAULT' : 'HEALTHY', state: c.fault === 'hoist-overspeed' || c.fault === 'jib-overspeed' ? 'trip' : 'ok' },
          { label: 'Q0.0 / 1K8.1 MAIN', value: c.powered ? '1 · ENERGIZED' : '0 · OFF', state: c.powered ? 'ok' : 'idle' },
          { label: 'Q0.1 / 1K8.2 DELTA', value: c.powered && !c.starting ? '1 · DELTA' : '0 · OFF', state: c.powered && !c.starting ? 'ok' : 'idle' },
          { label: 'Q0.2 / 1K8.3 STAR', value: c.starting ? '1 · STAR' : '0 · OFF', state: c.starting ? 'warn' : 'idle' },
          { label: 'Q0.5 / 1K8.6 READY', value: c.powerRequested && !c.estop && !c.fault ? '1 · 1K8.6 ENERGIZED' : '0 · OFF', state: c.powerRequested && !c.estop && !c.fault ? 'ok' : 'idle' },
        ],
      },
      {
        blatt: 9,
        shortLabel: 'BLATT 9 · ENCODERS',
        title: 'COUNTER MODULE 1A9.1 & ROTARY ENCODERS · SHEET 9',
        voltage: '24 VDC (+1A3_3) · LE4-622-CX1 · 1G9.1 (Hoist) · 1G9.2 (Jib)',
        railEnergized: () => true,
        englishRef:
          'Drehgeber = Rotary position transducer · 1G9.1 = Hoisting winch encoder (CH0, 1X3:21–24) · 1G9.2 = Jib winch encoder (CH1, 1X3:25–28) for speed control.',
        cards: (c) => [
          { label: '1A9.1 SUPPLY (+1A3_3)', value: '24 VDC · OK', state: 'ok' },
          { label: 'CH0 · 1G9.1 HOIST', value: c.hoistMoving ? 'PULSING (ACTIVE)' : 'STATIC', state: c.hoistMoving ? 'ok' : 'idle' },
          { label: 'CH1 · 1G9.2 JIB', value: c.jibMoving ? `PULSING (${c.luffDeg.toFixed(1)}°)` : `STATIC (${c.luffDeg.toFixed(1)}°)`, state: c.jibMoving ? 'ok' : 'idle' },
          { label: 'OVERSPEED CHECK', value: c.fault === 'hoist-overspeed' || c.fault === 'jib-overspeed' ? 'TRIPPED' : 'NORMAL', state: c.fault === 'hoist-overspeed' || c.fault === 'jib-overspeed' ? 'trip' : 'ok' },
        ],
      },
      {
        blatt: 10,
        shortLabel: 'BLATT 10 · LOAD PIN',
        title: 'LOAD PIN 1B10.1 & ANALOG MODULE 1A10.1 · SHEET 10',
        voltage: '24 VDC (+1A3_3) · 0–10 V → LE4-206-AA1 (AI0.0)',
        railEnergized: () => true,
        englishRef:
          'Lastmessbolzen = Load pin (1B10.1, 1670LW024, 0–10 V) · Lastüberwachung = Load control · Wired via 1X3:32–35 into 1A10.1 AI0.0.',
        cards: (c) => [
          { label: '1B10.1 LOAD PIN', value: c.fault === 'load-pin-failure' ? 'SENSOR FAULT' : `${c.loadT.toFixed(1)} t`, state: c.fault === 'load-pin-failure' || c.overload ? 'trip' : 'ok' },
          { label: 'AI0.0 SIGNAL', value: c.fault === 'load-pin-failure' ? '0.00 V (OPEN)' : `${Math.min(10, (c.loadT / 50) * 10).toFixed(2)} V`, state: c.fault === 'load-pin-failure' ? 'trip' : 'ok' },
          { label: 'ACTIVE RADIUS', value: `${c.radiusM.toFixed(1)} m`, state: 'ok' },
          { label: 'OVERLOAD MONITOR', value: c.overload ? 'OVERLOAD TRIP' : 'WITHIN SWL', state: c.overload ? 'trip' : 'ok' },
        ],
      },
    ],
  },

  hardPlcIn: {
    title: 'PLC DIGITAL INPUTS · INTERLOCKS, LIMITS & PANEL · BLATT 12–22',
    sheets: [
      {
        blatt: 12,
        shortLabel: 'BLATT 12 · 1A11.1 (0–7)',
        title: 'PLC INPUTS 1A11.1 · TEMP, SLACK ROPE, MOTOR PROT · SHEET 12',
        voltage: '24 VDC (+1A3_1) · I0.0.3.0.0–.7',
        railEnergized: () => true,
        englishRef:
          'I0.0.3.0.0 = Oil Temp 40°C · .1 = Oil Temp 85°C (1P32.1) · .2 = Tank Heater (1K38.1) · .3 = Slack Rope (1S12.1) · .4 = Motor Protection (1A4.2) · .5 = Oil Level (2.5) · .6/.7 = Hoist/Jib Brake 1.',
        cards: (c) => [
          { label: 'I0.0.3.0.1 TEMP 85°C', value: c.fault === 'oil-temp-85' || c.oilTemp >= 85 ? 'TRIPPED (85°C)' : `OK (${c.oilTemp.toFixed(0)}°C)`, state: c.fault === 'oil-temp-85' || c.oilTemp >= 85 ? 'trip' : 'ok' },
          { label: 'I0.0.3.0.4 MOTOR PROT', value: c.fault === 'motor-overload' ? '1A4.2 TRIPPED' : 'HEALTHY', state: c.fault === 'motor-overload' ? 'trip' : 'ok' },
          { label: 'I0.0.3.0.6 BRAKE HOIST', value: c.hoistMoving ? 'RELEASED' : 'APPLIED', state: c.hoistMoving ? 'ok' : 'idle' },
          { label: 'I0.0.3.0.7 BRAKE JIB', value: c.jibMoving ? 'RELEASED' : 'APPLIED', state: c.jibMoving ? 'ok' : 'idle' },
        ],
      },
      {
        blatt: 13,
        shortLabel: 'BLATT 13 · 1A11.1 (8–15)',
        title: 'PLC INPUTS 1A11.1 · BRAKE 2 & LIMIT BRIDGES · SHEET 13',
        voltage: '24 VDC (+1A3_1) · I0.0.3.1.0–.7',
        railEnergized: () => true,
        englishRef:
          'I0.0.3.1.0 = Brake Slew (1K24.3) · .1/.2 = Brake Hoist 2 / Jib 2 (1K24.4/5) · .3/.4 = Bridge Limit Switch Hoist / Jib · .5 = Gear Oil Cooler (1Q2.3/1K5.3).',
        cards: (c) => {
          const motorActive = c.powered && !c.estop && !c.fault;
          const brkOn = motorActive && c.brakeActive;
          const q23On = c.powerRequested && !c.gearCoolerFault;
          const k53On = motorActive && !c.gearCoolerFault;
          return [
            { label: '1K24.3 BRAKE SLEW', value: brkOn ? '1 · CLOSED (LEVER REL.)' : '0 · OPEN', state: brkOn ? 'ok' : 'idle' },
            { label: '1K24.4/5 BRAKE 2', value: brkOn ? '1 · CLOSED (LEVER REL.)' : '0 · OPEN', state: brkOn ? 'ok' : 'idle' },
            { label: '1Q2.3 / 1K5.3 GEAR COOL', value: q23On && k53On ? '1 · RUNNING (BOTH CLOSED)' : q23On ? '1Q2.3 CLOSED · 1K5.3 OPEN' : '0 · OPEN', state: q23On && k53On ? 'ok' : q23On ? 'warn' : 'idle' },
            { label: 'I0.0.3.1.3/4 BRIDGES', value: 'NORMAL (OFF)', state: 'ok' },
          ];
        },
      },
      {
        blatt: 15,
        shortLabel: 'BLATT 15 · HW1–HW6',
        title: 'PLC INPUTS 1A14.1 · HOIST LIMITS HW1–HW6 & START PERM · SHEET 15',
        voltage: '24 VDC (+1A3_1) · I0.0.4.0.0–.7 · 1X3:1–7',
        railEnergized: () => true,
        englishRef:
          'HW1 = Stop 29.5 m · HW2 = 1° after HW1 · HW3 = Stop 26.5 m · HW4 = Stop 24.0 m · HW5 = Hoist limit · HW6 = Bottom · I0.0.4.0.6 = Power available (1K5.5) · I0.0.4.0.7 = Ready for start (1K5.6).',
        cards: (c) => [
          { label: 'HW1 · I0.0.4.0.0 (29.5 m)', value: c.hw.HW1 ? '1 · CLOSED (< 29.5 m)' : '0 · ACTUATED (≥ 29.5 m)', state: c.hw.HW1 ? 'ok' : 'warn' },
          { label: 'HW2 · I0.0.4.0.1 (1° AFTER HW1)', value: c.hw.HW2 ? '1 · CLOSED' : '0 · ACTUATED (1° PAST)', state: c.hw.HW2 ? 'ok' : 'trip' },
          { label: 'HW3 · I0.0.4.0.2 (26.5 m)', value: c.hw.HW3 ? '1 · CLOSED (< 26.5 m)' : '0 · ACTUATED (≥ 26.5 m)', state: c.hw.HW3 ? 'ok' : 'warn' },
          { label: 'HW4 · I0.0.4.0.3 (24.0 m)', value: c.hw.HW4 ? '1 · CLOSED (< 24.0 m)' : '0 · ACTUATED (≥ 24.0 m)', state: c.hw.HW4 ? 'ok' : 'warn' },
          { label: 'HW5 · I0.0.4.0.4 (HOIST LIMIT)', value: c.hw.HW5 ? '1 · CLOSED' : '0 · UPPER LIMIT', state: c.hw.HW5 ? 'ok' : 'warn' },
          { label: 'HW6 · I0.0.4.0.5 (BOTTOM)', value: c.hw.HW6 ? '1 · CLOSED (ABOVE)' : '0 · BOTTOM / PARK', state: c.hw.HW6 ? 'ok' : 'warn' },
          { label: '1K5.5 → I0.0.4.0.6', value: c.powerRequested ? '1 · POWER AVAILABLE' : '0 · OPEN', state: c.powerRequested ? 'ok' : 'idle' },
          { label: '1K5.6 → I0.0.4.0.7', value: c.powerRequested ? '1 · READY FOR START' : '0 · OPEN', state: c.powerRequested ? 'ok' : 'idle' },
        ],
      },
      {
        blatt: 18,
        shortLabel: 'BLATT 18 · PANEL KEYS',
        title: 'PLC INPUTS 1A17.1 · HOIST & CONTROL PANEL KEYS · SHEET 18',
        voltage: '24 VDC (+1A3_1) · I0.0.5.0.0–.7',
        railEnergized: () => true,
        englishRef:
          '3S18.1 = Hook Up/Down · 3S18.2 = Lever Pushbutton Fast By-Pass · 3S18.3 = Key 0–35t Fast · 3S18.4 = Key 0=40t / 1=45t (I0.0.5.0.4) · 1S18.5 = Power Request Off · 2S18.6 = Permission to Start · 1P32.2 = Gear Oil Temp.',
        cards: (c) => [
          { label: '3S18.1 HOOK UP / DN', value: c.hoistUp ? '1 · HOOK UP (I0.0.5.0.0)' : c.hoistDown ? '1 · HOOK DOWN (I0.0.5.0.1)' : '0 · NEUTRAL', state: c.hoistUp || c.hoistDown ? 'ok' : 'idle' },
          { label: '3S18.2 FAST BYPASS', value: c.fastBypass ? '1 · HELD (I0.0.5.0.2)' : '0 · OPEN', state: c.fastBypass ? 'ok' : 'idle' },
          { label: '3S18.3 0–35t FAST', value: c.highSpeed ? '1 · HIGH SPEED' : '0 · LOW SPEED', state: c.highSpeed ? 'ok' : 'idle' },
          { label: '3S18.4 0=40t / 1=45t', value: c.powerRequested && c.loadStep45 ? '1 · 45 t (CLOSED)' : '0 · 40 t (OPEN)', state: c.powerRequested && c.loadStep45 ? 'ok' : 'idle' },
          { label: '1S18.5 POWER REQ OFF', value: c.powerRequestOff ? '1 · LATCHED OFF' : '0 · RELEASED', state: c.powerRequestOff ? 'trip' : 'ok' },
          { label: '2S18.6 START PERM', value: c.startPermitted ? '1 · PERMITTED (I0.0.5.0.6)' : c.powerRequested ? '0 · PRESS START PERM' : '0 · POWER REQ OFF', state: c.startPermitted ? 'ok' : 'warn' },
        ],
      },
      {
        blatt: 19,
        shortLabel: 'BLATT 19 · JIB/SLEW',
        title: 'PLC INPUTS 1A17.1 · JIB, SLEW, BYPASS & PARK · SHEET 19',
        voltage: '24 VDC (+1A3_1) · I0.0.5.1.0–.7',
        railEnergized: () => true,
        englishRef:
          '2S19.1 = Jib Up/Down (Auftoppen/Abtoppen) · 2S19.2 = Slew Left/Right (Links/Rechts) · 2S19.3 = Bypass · I0.0.5.1.5 = Park/Stow (Ablegen) · Pilot Card 1A36.1 feedback.',
        cards: (c) => [
          { label: '2S19.1 JIB UP / DOWN', value: c.jibUp ? 'I0.0.5.1.0 · JIB UP' : c.jibDown ? 'I0.0.5.1.1 · JIB DOWN' : 'NEUTRAL (OPEN)', state: c.jibUp || c.jibDown ? 'ok' : 'idle' },
          { label: '2S19.2 SLEW L / R', value: c.slewLeft ? 'I0.0.5.1.2 · LEFT' : c.slewRight ? 'I0.0.5.1.3 · RIGHT' : 'NEUTRAL (OPEN)', state: c.slewLeft || c.slewRight ? 'ok' : 'idle' },
          { label: '2S19.3 BYPASS', value: c.fastBypass ? '1 · HELD (I0.0.5.1.4)' : '0 · OPEN', state: c.fastBypass ? 'ok' : 'idle' },
          { label: '3S19.4 PARKPOSITION', value: c.park ? '1 · STOW JIB ON (I0.0.5.1.5)' : '0 · OPERATING', state: c.park ? 'warn' : 'idle' },
          { label: '1A36.1 FAILURE', value: c.fault || c.estop ? '1 · FAULT ACTIVE' : '0 · HEALTHY', state: c.fault || c.estop ? 'trip' : 'ok' },
        ],
      },
      {
        blatt: 21,
        shortLabel: 'BLATT 21 · HYD PRESS',
        title: 'PLC INPUTS 1A20.1 · HYDRAULIC PRESSURE SWITCHES · SHEET 21',
        voltage: '24 VDC (+1A3_1) · I1.1.0.0.0–.7 · 1X2:1–14',
        railEnergized: () => true,
        englishRef:
          '3.4 = Feed Pressure Hook · 4.4 = Feed Pressure Jib · 5.4 = Feed Pressure Slew · 3.5 = Pressure 45 t · 3.6 = Pressure 0–40 t · Br. LMB / Br. LMP = Overload Bridges.',
        cards: (c) => [
          { label: '3.4/4.4/5.4 FEED PRESS', value: '0 · OPEN (CUT AT SWITCH)', state: 'idle' },
          { label: '3.5 PRESS 45 t (21–22)', value: c.loadT > 40 ? '0 · CUT OFF (≥ 45 t)' : '1 · CLOSED (CONTINUOUS)', state: c.loadT > 40 ? 'warn' : 'ok' },
          { label: '3.6 PRESS 0–40 t (21–22)', value: c.loadT > 0 ? '0 · CUT OFF (CARGO ON)' : '1 · CLOSED (CONTINUOUS)', state: c.loadT > 0 ? 'warn' : 'ok' },
          { label: 'LMB / LMP BRIDGES', value: 'NORMAL (OFF)', state: 'ok' },
        ],
      },
      {
        blatt: 22,
        shortLabel: 'BLATT 22 · COOLER FB',
        title: 'PLC INPUTS 1A20.1 · OIL COOLER RUNNING FEEDBACK · SHEET 22',
        voltage: '24 VDC (+1A3_1) · I1.1.0.1.0–.7 · 1K5.1/1K5.2',
        railEnergized: () => true,
        englishRef:
          'I1.1.0.1.0 = Oil Cooler in Operation (1K5.1 & 1K5.2 auxiliary contacts 13–14) · I1.1.0.1.1–.7 spare inputs.',
        cards: (c) => {
          const motorActive = c.powered && !c.estop && !c.fault;
          const k51On = motorActive && !c.cooler1Fault;
          const k52On = motorActive && !c.cooler2Fault;
          return [
            { label: '1K5.1 (OIL COOLER 1)', value: k51On ? 'CLOSED (RUNNING)' : 'OPEN', state: k51On ? 'ok' : 'idle' },
            { label: '1K5.2 (OIL COOLER 2)', value: k52On ? 'CLOSED (RUNNING)' : 'OPEN', state: k52On ? 'ok' : 'idle' },
            { label: 'I1.1.0.1.0 FEEDBACK', value: k51On || k52On ? '1 · OIL COOLER IN OPER.' : '0 · IDLE', state: k51On || k52On ? 'ok' : 'idle' },
            { label: 'HYDRAULIC OIL TEMP', value: `${c.oilTemp.toFixed(0)} °C`, state: c.oilTemp >= 85 ? 'trip' : 'ok' },
          ];
        },
      },
    ],
  },

  hardBrakes: {
    title: 'PLC OUTPUTS, BRAKES & HYDRAULIC VALVES · BLATT 24, 26, 31',
    sheets: [
      {
        blatt: 24,
        shortLabel: 'BLATT 24 · BRAKE RELAYS',
        title: 'PLC OUTPUTS 1A23.1 · BRAKE & SHIP SIGNAL RELAYS · SHEET 24',
        voltage: '24 VDC (+1A3_1) · Q1.1.1.0.0–.7 → 1K24.1–1K24.8',
        railEnergized: (c) => c.ready,
        englishRef:
          '1K24.1/4 = Hoist Brakes 1/2 · 1K24.2/5 = Jib Brakes 1/2 · 1K24.3 = Slew Brake · 1K24.6 = 0–16t Hoisting · 1K24.7 = Power Request Signal · 1K24.8 = Crane in Operation.',
        cards: (c) => [
          { label: '1K24.1/4 HOIST BRAKE', value: c.powered && c.brakeActive ? 'ENERGIZED (BRAKE ACTIVE)' : 'DE-ENERGIZED', state: c.powered && c.brakeActive ? 'ok' : 'idle' },
          { label: '1K24.2/5 JIB BRAKE', value: c.powered && c.brakeActive ? 'ENERGIZED (BRAKE ACTIVE)' : 'DE-ENERGIZED', state: c.powered && c.brakeActive ? 'ok' : 'idle' },
          { label: '1K24.3 SLEW BRAKE', value: c.powered && c.brakeActive ? 'ENERGIZED (BRAKE ACTIVE)' : 'DE-ENERGIZED', state: c.powered && c.brakeActive ? 'ok' : 'idle' },
          { label: '1K24.7 POWER REQ SIG', value: c.powerRequested ? 'ENERGIZED' : 'OFF', state: c.powerRequested ? 'ok' : 'idle' },
          { label: '1K24.8 CRANE IN OPER', value: c.powered ? 'ENERGIZED' : 'OFF', state: c.powered ? 'ok' : 'idle' },
        ],
      },
      {
        blatt: 26,
        shortLabel: 'BLATT 26 · FAST RELAY',
        title: 'PLC OUTPUT 1A25.1 · FAST-SPEED RELAY 1K26.1 · SHEET 26',
        voltage: '24 VDC (+1A3_1) · Q1.1.2.1.7 → 1K26.1',
        railEnergized: (c) => c.highSpeed && c.loadT < 35,
        englishRef:
          'Q1.1.2.1.7 (Heben/Senken) energizes interposing relay 1K26.1 (Schnellgang geregelt), whose contacts 11–14 / 21–24 feed fast-speed valve 3.10 on Sheet 33 when load < 35 t.',
        cards: (c) => [
          { label: 'Q1.1.2.1.7 OUTPUT', value: c.powerRequested && c.highSpeed && c.loadT < 35 ? '1 · ACTIVE' : '0 · OFF', state: c.powerRequested && c.highSpeed && c.loadT < 35 ? 'ok' : 'idle' },
          { label: '1K26.1 COIL', value: c.powerRequested && c.highSpeed && c.loadT < 35 ? 'ENERGIZED (3.10 READY)' : 'DE-ENERGIZED', state: c.powerRequested && c.highSpeed && c.loadT < 35 ? 'ok' : 'idle' },
          { label: 'LOAD CHECK (< 35 t)', value: `${c.loadT.toFixed(1)} t`, state: c.loadT < 35 ? 'ok' : 'warn' },
        ],
      },
      {
        blatt: 31,
        shortLabel: 'BLATT 31 · SOLENOIDS',
        title: 'BRAKE SOLENOIDS, BYPASS VALVE & CABIN FAN/WIPER · SHEET 31',
        voltage: '28 V AC → Rectifier 1V31.1 (24 VDC) · 1F31.1 (16A)',
        railEnergized: (c) => c.powered,
        englishRef:
          '1V31.1 = Bridge rectifier · 3.8 = Brake Hoist · 4.6 = Brake Jib · 5.5 = Brake Slew · 2.2 = Bypass Control Pressure · 3.13 = 0–35t Hoisting · 1M31.1 = Cabin Fan · 1M31.2 = Windscreen Wiper (3S31.1).',
        cards: (c) => [
          { label: '1V31.1 DC BUS', value: c.powered ? '24 VDC LIVE' : 'STANDBY', state: c.powered ? 'ok' : 'idle' },
          { label: '3.8 HOIST BRAKE COIL', value: c.powered && c.brakeActive ? 'ENERGIZED (1K24.1/4)' : 'DE-ENERGIZED', state: c.powered && c.brakeActive ? 'ok' : 'idle' },
          { label: '4.6 JIB BRAKE COIL', value: c.powered && c.brakeActive ? 'ENERGIZED (1K24.2/5)' : 'DE-ENERGIZED', state: c.powered && c.brakeActive ? 'ok' : 'idle' },
          { label: '5.5 SLEW BRAKE COIL', value: c.powered && c.brakeActive ? 'ENERGIZED (1K24.3)' : 'DE-ENERGIZED', state: c.powered && c.brakeActive ? 'ok' : 'idle' },
          { label: '2.2 BYPASS VALVE', value: c.powered ? 'ENERGIZED (1K5.7)' : 'DE-ENERGIZED', state: c.powered ? 'ok' : 'idle' },
          { label: '3S31.1 WIPER SWITCH', value: c.wiper ? 'CLOSED (LATCHED)' : 'OPEN', state: c.wiper ? 'ok' : 'idle' },
          { label: '1M31.1 & 1M31.2 WIPER', value: c.powerRequested && c.wiper ? 'RUNNING (ENERGIZED)' : 'OFF', state: c.powerRequested && c.wiper ? 'ok' : 'idle' },
        ],
      },
    ],
  },

  hardMonitors: {
    title: 'CABIN LAMPS, HORN & TEMP / INSULATION MONITORS · BLATT 28–32',
    sheets: [
      {
        blatt: 28,
        shortLabel: 'BLATT 28 · CABIN LAMPS',
        title: 'PLC OUTPUTS 1A27.1 · CABIN STATUS LAMPS 2H28.1–.8 · SHEET 28',
        voltage: '24 VDC (+1A3_4) · Q1.1.3.0.0–.7',
        railEnergized: () => true,
        englishRef:
          '2H28.1 = Ready · 2H28.2 = Failure · 2H28.3 = Heeling 3° · 2H28.4 = Overload · 2H28.5 = Oil Cooler Running · 2H28.6 = Wait for Start Permission · 2H28.7 = Permission to Start.',
        cards: (c) => {
          const motorActive = c.powered && !c.estop && !c.fault;
          const waitStart = c.powerRequestPending || (c.powerRequested && !c.startPermitted);
          return [
            { label: '2H28.1 READY LAMP', value: c.powerRequested && !c.estop && !c.fault ? 'LIT' : 'OFF', state: c.powerRequested && !c.estop && !c.fault ? 'ok' : 'idle' },
            { label: '2H28.2 FAILURE LAMP', value: c.fault || c.estop ? 'LIT (ALARM)' : 'OFF', state: c.fault || c.estop ? 'trip' : 'ok' },
            { label: '2H28.3 HEELING 3°', value: c.heel3 ? `BLINKING (${c.heelDeg.toFixed(1)}°)` : `OFF (${c.heelDeg.toFixed(1)}°)`, state: c.heel3 ? 'warn' : 'idle' },
            { label: '2H28.5 OVERLOAD LAMP', value: c.overload ? 'LIT (OVERLOAD)' : 'OFF', state: c.overload ? 'trip' : 'ok' },
            { label: '2H28.6 OIL COOLER', value: motorActive ? 'LIT (RUNNING)' : 'OFF', state: motorActive ? 'ok' : 'idle' },
            { label: '2H28.7 WAIT START', value: waitStart ? 'LIT (WAIT PERM)' : 'OFF', state: waitStart ? 'warn' : 'idle' },
            { label: '2H28.8 START PERM', value: c.startPermitted ? 'LIT (PERMITTED)' : 'OFF', state: c.startPermitted ? 'ok' : 'idle' },
          ];
        },
      },
      {
        blatt: 29,
        shortLabel: 'BLATT 29 · LOAD LAMPS',
        title: 'PLC OUTPUTS 1A27.1 · LOADSTEP & SPEED LAMPS · SHEET 29',
        voltage: '24 VDC (+1A3_4) · Q1.1.3.1.0–.7',
        railEnergized: () => true,
        englishRef:
          '1K29.1 = Heeling 5° relay · 1H29.1/2 = Hoist/Jib Pulse Counter lamps · 3H29.3 = 0–35t Fast Speed lamp · 3H29.4 = Loadstep 40t lamp · 3H29.5 = Loadstep 45t lamp.',
        cards: (c) => [
          { label: '1K29.1 HEELING 5°', value: c.heel5 ? `ENERGIZED (${c.heelDeg.toFixed(1)}°)` : `DE-ENERGIZED (${c.heelDeg.toFixed(1)}°)`, state: c.heel5 ? 'trip' : 'idle' },
          { label: '3H29.3 0–35t FAST', value: c.powerRequested && (c.highSpeed || c.fastBypass) ? 'LIT' : 'OFF', state: c.powerRequested && (c.highSpeed || c.fastBypass) ? 'ok' : 'idle' },
          { label: '3H29.4 LOADSTEP 40t', value: c.powerRequested && !c.loadStep45 ? 'LIT (40 t SELECTED)' : 'OFF', state: c.powerRequested && !c.loadStep45 ? 'warn' : 'idle' },
          { label: '3H29.5 LOADSTEP 45t', value: c.powerRequested && c.loadStep45 ? 'LIT (45 t SELECTED)' : 'OFF', state: c.powerRequested && c.loadStep45 ? 'ok' : 'idle' },
        ],
      },
      {
        blatt: 30,
        shortLabel: 'BLATT 30 · HORN & CT',
        title: 'HORN, ISOLATION ALARM & TRANSDUCER BLOCK · SHEET 30',
        voltage: '24 VDC (+1A3_2 / +1A3_4) · 3S30.1 · 2H30.1–.2 · 1A30.1',
        railEnergized: () => true,
        englishRef:
          '1K29.1 (11–14) = Heeling 5° relay contact → 2H30.1 blinking warning lamp & 2H30.2 siren · 1H30.3 = Isolation Failure lamp (from 1A32.1) · 3S30.1 = Horn pushbutton → 1H30.4 Signalhorn · 1A30.1 = Current transducer block (from CT 1T1).',
        cards: (c) => [
          { label: '1K29.1 → 2H30.1 LAMP', value: c.heel5 ? `BLINKING (${c.heelDeg.toFixed(1)}°)` : `OFF (${c.heelDeg.toFixed(1)}°)`, state: c.heel5 ? 'trip' : 'ok' },
          { label: '1K29.1 → 2H30.2 SIREN', value: c.heel5 ? 'SOUNDING (5° ALARM)' : 'OFF', state: c.heel5 ? 'trip' : 'ok' },
          { label: '1H30.4 HORN (3S30.1)', value: c.powerRequested && c.horn ? 'SOUNDING (24 VDC)' : c.powerRequested ? 'READY (24 VDC)' : 'OFF', state: c.powerRequested && c.horn ? 'warn' : c.powerRequested ? 'ok' : 'idle' },
          { label: '1A30.1 CT BLOCK', value: c.powered ? 'SENSING MOTOR A' : c.powerRequested ? 'ENERGIZED (24 VDC)' : 'OFF', state: c.powerRequested ? 'ok' : 'idle' },
        ],
      },
      {
        blatt: 32,
        shortLabel: 'BLATT 32 · TEMP & ISO',
        title: 'TEMP CONTROLLERS 1P32.1/2 & INSULATION MONITOR 1A32.1 · SHEET 32',
        voltage: '24 VDC (+1A3_1) & 230 V AC · DOLD AI 898',
        railEnergized: () => true,
        englishRef:
          '1P32.1 = Hydraulic Oil Temp Controller (40°C cooler start / 85°C trip, sensor 1B32.1) · 1P32.2 = Gear Oil Temp Controller (sensor 1B32.2) · 1A32.1 = DOLD AI 898 Insulation Monitor.',
        cards: (c) => [
          { label: '1P32.1 HYD OIL TEMP', value: `${c.oilTemp.toFixed(1)} °C`, state: c.oilTemp >= 85 ? 'trip' : c.oilTemp >= 65 ? 'warn' : 'ok' },
          { label: '1P32.2 GEAR OIL TEMP', value: '36.0 °C (OK)', state: 'ok' },
          { label: '1A32.1 DOLD AI 898', value: 'INSULATION OK (>10 MΩ)', state: 'ok' },
        ],
      },
    ],
  },

  hardAux: {
    title: 'AUXILIARY LIGHTING, HEATERS & SHIP SIGNALS · BLATT 37–41',
    sheets: [
      {
        blatt: 37,
        shortLabel: 'BLATT 37 · ROOM LIGHTS',
        title: 'AUXILIARY SUPPLY & MACHINERY ROOM / JIB LIGHTS · SHEET 37',
        voltage: '230 V AC / 60 Hz (1L1/1L2-Aux via SR4/SR5) · 1F37.1 (C16A)',
        railEnergized: () => true,
        englishRef:
          'Hilfseinspeisung = Auxiliary supply (SR4/SR5) · Leuchte Maschinenraum = Machinery room lamps (1E37.1–1E37.4) · Lichtschalter = Light switch (1S37.1) · Scheinwerfer Ausleger = Jib floodlight (1K38.4).',
        cards: (c) => [
          { label: 'SR4/SR5 AUX SUPPLY', value: c.powerRequested ? '230 V AC LIVE' : 'OFF', state: c.powerRequested ? 'ok' : 'idle' },
          { label: '1K38.4 (13-14 / 33-34)', value: c.powerRequested && c.floodLight ? 'CLOSED (FLOODLIGHT ON)' : 'OPEN', state: c.powerRequested && c.floodLight ? 'ok' : 'idle' },
          { label: '1E37.1 JIB FLOODLIGHT', value: c.powerRequested && c.floodLight ? 'LIT (1000 W)' : 'OFF', state: c.powerRequested && c.floodLight ? 'ok' : 'idle' },
        ],
      },
      {
        blatt: 38,
        shortLabel: 'BLATT 38 · CABIN AUX',
        title: 'CABIN AUX SWITCHES & JIB WARNING LIGHT · SHEET 38',
        voltage: '230 V AC (1L1/1L2-Aux) · 3S38.1–.3 · 1K38.1–.4 · 1H38.1',
        railEnergized: () => true,
        englishRef:
          '3S38.1–3S38.3 = Cabin Light, Floodlight, Warning Light Jib switches · 1K38.1–1K38.4 = Aux relays · 1E38.1 = Cabin lamp · 1H38.1 = Jib warning light (60W).',
        cards: (c) => [
          { label: '3S38.3 FLOOD SWITCH', value: c.floodLight ? 'LATCHED ON (13–14)' : 'OFF', state: c.floodLight ? 'ok' : 'idle' },
          { label: '1K38.4 FLOOD RELAY', value: c.powerRequested && c.floodLight ? 'ENERGIZED (230 V)' : 'DE-ENERGIZED', state: c.powerRequested && c.floodLight ? 'ok' : 'idle' },
          { label: '3S38.2 / 1K38.3 CABIN', value: c.powerRequested && c.cabinLight ? 'ON (1E38.1 60W)' : 'OFF', state: c.powerRequested && c.cabinLight ? 'ok' : 'idle' },
          { label: '3S38.1 / 1K38.2 JIB WARN', value: c.powerRequested && c.jibWarn ? 'ON (1E38.2 60W)' : 'OFF', state: c.powerRequested && c.jibWarn ? 'ok' : 'idle' },
        ],
      },
      {
        blatt: 39,
        shortLabel: 'BLATT 39 · HEATER CTRL',
        title: 'HEATER CONTROL & ANTI-CONDENSATION HEATERS · SHEET 39',
        voltage: '230 V AC (1L1/1L2-Aux) · 1F39.1 (C4A) · 1K39.1–.3 · 1R39.1/2',
        railEnergized: (c) => c.powerRequested && !c.powerRequestOff,
        englishRef:
          '1F39.1 (C4A) closes on Power Available, feeding all open contacts & energizing timer 1K39.3 (A1–A2). Thermostat 1B39.1 + 1Q41.1 energizes 1K39.1 (1H39.1 lamp, Sheet 41 1E41.1 Room Heater, and 5 s timer 1K39.3 B1). After 5 s, 1K39.3 (18–15) closes -> 1K39.2 -> Sheet 41 Fan 1M41.1.',
        cards: (c) => {
          const pwr = c.powerRequested && !c.powerRequestOff;
          const k391 = pwr && c.roomThermostat;
          const k392 = k391 && c.roomFanTimerDone;
          return [
            { label: '1F39.1 / 1Q41.1', value: pwr ? 'CLOSED (230 V LIVE)' : 'OPEN', state: pwr ? 'ok' : 'idle' },
            { label: '1B39.1 THERMOSTAT', value: c.roomThermostat ? 'CLOSED (TEMP CHANGE)' : 'OPEN (NORMAL)', state: c.roomThermostat ? 'warn' : 'idle' },
            { label: '1K39.1 / 1H39.1 LAMP', value: k391 ? 'ENERGIZED · 1H39.1 LIT' : 'OFF', state: k391 ? 'ok' : 'idle' },
            {
              label: '1K39.3 TIMER (5s)',
              value: !pwr
                ? 'OFF'
                : k392
                  ? '18–15 CLOSED (DONE)'
                  : k391
                    ? `COUNTING (${c.roomFanTimerRemaining.toFixed(1)}s)`
                    : 'A1–A2 LIVE (WAITING 1B39.1)',
              state: k392 ? 'ok' : k391 ? 'warn' : pwr ? 'ok' : 'idle',
            },
            { label: '1K39.2 FAN COIL', value: k392 ? 'ENERGIZED (1M41.1 ON)' : 'DE-ENERGIZED', state: k392 ? 'ok' : 'idle' },
            { label: '1R39.1/2 MOTOR HTR', value: pwr && !c.powered ? 'ENERGIZED (1K5.7 NC)' : 'OFF (OPEN)', state: pwr && !c.powered ? 'ok' : 'idle' },
          ];
        },
      },
      {
        blatt: 40,
        shortLabel: 'BLATT 40 · SHIP SIGNALS',
        title: 'CRANE FLOODLIGHTS, SOCKETS & SHIP SLIP-RING SIGNALS · SHEET 40',
        voltage: '230 V AC · 1E40.1/2 (1000W) · SR14–SR17 (1K24.7 / 1K24.8)',
        railEnergized: (c) => c.powerRequested || c.powered,
        englishRef:
          'Scheinwerfer Kran = Crane floodlights (1E40.1/2, 1000W) · Steckdose = Switchboard/Panel sockets · SR14–SR15 = Power request signal to ship (1K24.7) · SR16–SR17 = Crane in operation to ship (1K24.8).',
        cards: (c) => [
          { label: '2X40.1 / 1H40.1 SOCKETS', value: c.powerRequested && !c.powerRequestOff ? 'ENERGIZED · 1H40.1 LIT (230 V)' : 'OFF', state: c.powerRequested && !c.powerRequestOff ? 'ok' : 'idle' },
          { label: 'SR14–15 POWER REQ', value: c.powerRequested ? '1K24.7 CLOSED (SIGNAL SENT)' : 'OPEN', state: c.powerRequested ? 'ok' : 'idle' },
          { label: 'SR16–17 CRANE IN OP', value: c.powered ? '1K24.8 CLOSED (RUNNING)' : 'OPEN', state: c.powered ? 'ok' : 'idle' },
          { label: '1E40.1/2 FLOODLIGHTS', value: c.powerRequested ? 'LIT (2× 1000 W)' : 'OFF', state: c.powerRequested ? 'ok' : 'idle' },
        ],
      },
      {
        blatt: 41,
        shortLabel: 'BLATT 41 · HEATER LOADS',
        title: 'HEATER POWER LOADS & ROOM HEATER FAN · SHEET 41',
        voltage: '230 V AC (1L1/1L2-Aux) · 1Q41.1 · 1F41.1–.3',
        railEnergized: (c) => c.powerRequested && !c.powerRequestOff,
        englishRef:
          '1Q41.1, 1F41.1, 1F41.2 & 1F41.3 close on Power Available. 1K39.1 energizes Room Heater 1E41.1 (3 kW) when 1B39.1 closes; after 5 s timer 1K39.3, 1K39.2 energizes Fan Room Heater 1M41.1 (0.12 kW).',
        cards: (c) => {
          const pwr = c.powerRequested && !c.powerRequestOff;
          const k391 = pwr && c.roomThermostat;
          const k392 = k391 && c.roomFanTimerDone;
          return [
            { label: '1Q41.1 / 1F41.1–.3', value: pwr ? 'ALL CLOSED (230 V LIVE)' : 'OPEN', state: pwr ? 'ok' : 'idle' },
            { label: '1M41.1 FAN HEATER', value: k392 ? 'RUNNING (1K39.2 CLOSED)' : k391 ? `WAIT 1K39.3 (${c.roomFanTimerRemaining.toFixed(1)}s)` : 'STANDBY (1K39.2 OPEN)', state: k392 ? 'ok' : k391 ? 'warn' : 'idle' },
            { label: '1E41.1 ROOM HEATER', value: k391 ? 'HEATING 3 kW (1K39.1 ON)' : 'STANDBY (1K39.1 OPEN)', state: k391 ? 'ok' : 'idle' },
            { label: '1E41.2 TANK HEATER', value: pwr && c.oilTemp < 25 ? '3 kW · HEATING' : pwr ? 'LINE LIVE (1F41.2 ON)' : 'OFF', state: pwr ? 'ok' : 'idle' },
            { label: '1E41.3 CABIN HEATER', value: pwr ? '2 kW · LIVE (1F41.3 ON)' : 'OFF', state: pwr ? 'ok' : 'idle' },
          ];
        },
      },
    ],
  },
};

declare global {
  interface Window {
    __nmfShowHardSheetGroup?: (groupKey: HardSheetGroupKey) => void;
    getSafetyModel?: () => {
      fault?: string | null;
      latched?: boolean;
      craneOn?: boolean;
      relayLatched?: boolean;
      powerRequested?: boolean;
      startPermitted?: boolean;
      powerRequestOff?: boolean;
      powerRequestPending?: boolean;
      powerReqPressed?: boolean;
      roomThermostat?: boolean;
      roomFanTimerDone?: boolean;
      roomFanTimerRemaining?: number;
    };
  }
}

function readLiveSnapshot(): LiveCraneSnapshot {
  const S = (window as unknown as {
    S?: {
      power?: boolean;
      start?: number;
      es?: boolean;
      hs?: boolean;
      fastBypass?: boolean;
      a?: number;
      z?: number;
      oil?: number;
      c?: { m: number } | null;
      v?: { l: number; s: number; h: number };
      cmd?: { l: number; s: number; h: number };
      park?: boolean;
      floodLight?: boolean;
      cabinLight?: boolean;
      jibWarn?: boolean;
      wiper?: boolean;
      horn?: boolean;
      brakeActive?: boolean;
      loadStep45?: boolean;
      seaWave?: number;
      heel?: number;
    };
  }).S;
  const sm = window.getSafetyModel?.();
  const a = S?.a ?? 55;
  const z = S?.z ?? 8;
  const r = 2.2 + 27.8 * Math.cos((a * Math.PI) / 180);
  const tipZ = 11 + 27.8 * Math.sin((a * Math.PI) / 180);
  const aAt295 = (Math.acos((29.5 - 2.2) / 27.8) * 180) / Math.PI;
  const hw = {
    HW1: r < 29.5 - 0.02 ? 1 : 0,
    HW2: a > aAt295 - 1.0 + 0.02 ? 1 : 0,
    HW3: r < 26.5 - 0.02 ? 1 : 0,
    HW4: r < 24.0 - 0.02 ? 1 : 0,
    HW5: z < tipZ - 2.55 ? 1 : 0,
    HW6: z > 0.6 && a > 0.5 ? 1 : 0,
  };
  const loadT = S?.c?.m ?? 0;
  const swl = r >= 3.98 && r <= 26.52 ? 45 : 40;
  const powered = Boolean(S?.power);
  const starting = Boolean(S?.power && (S?.start ?? 0) > 0);
  const estop = Boolean(S?.es);
  const fault = sm?.fault ?? null;
  const latched = sm ? Boolean(sm.latched) : true;
  const powerRequested = sm ? Boolean(sm.powerRequested) : false;
  const startPermitted = sm ? Boolean(sm.startPermitted) : false;
  const powerRequestOff = sm ? Boolean(sm.powerRequestOff) : false;
  const powerRequestPending = sm ? Boolean(sm.powerRequestPending) : false;
  const powerReqPressed = sm ? Boolean(sm.powerReqPressed) : false;
  const roomThermostat = sm ? Boolean(sm.roomThermostat) : false;
  const roomFanTimerDone = sm ? Boolean(sm.roomFanTimerDone) : false;
  const roomFanTimerRemaining = sm ? Number(sm.roomFanTimerRemaining ?? 0) : 0;
  const craneOn = powerRequested && !powerRequestOff;
  const ready = !fault && !estop && !latched && powerRequested && startPermitted && !powerRequestOff;
  const activeMotion = (window as unknown as { activeMotion?: () => string | null }).activeMotion?.() ?? null;
  const hoistV = S?.v?.h ?? 0;
  const hoistUp = hoistV > 0.01 || activeMotion === 'hu' || activeMotion === 'hf';
  const hoistDown = hoistV < -0.01 || activeMotion === 'hd';
  return {
    powered,
    starting,
    estop,
    fault,
    latched,
    craneOn,
    powerRequested,
    startPermitted,
    powerRequestOff,
    powerRequestPending,
    powerReqPressed,
    roomThermostat,
    roomFanTimerDone,
    roomFanTimerRemaining,
    ready,
    highSpeed: S?.hs ?? true,
    loadT,
    radiusM: r,
    luffDeg: a,
    hookHeightM: z,
    hw,
    oilTemp: S?.oil ?? 38,
    hoistMoving: Math.abs(hoistV) > 0.01 || hoistUp || hoistDown,
    hoistUp,
    hoistDown,
    fastBypass: Boolean(S?.fastBypass),
    jibMoving: Math.abs(S?.v?.l ?? 0) > 0.01 || Math.abs(S?.cmd?.l ?? 0) > 0.05,
    slewMoving: Math.abs(S?.v?.s ?? 0) > 0.01 || Math.abs(S?.cmd?.s ?? 0) > 0.05,
    jibUp: (S?.cmd?.l ?? 0) > 0.05 || (S?.v?.l ?? 0) > 0.01 || activeMotion === 'ju',
    jibDown: (S?.cmd?.l ?? 0) < -0.05 || (S?.v?.l ?? 0) < -0.01 || activeMotion === 'jd',
    slewLeft: (S?.cmd?.s ?? 0) < -0.05 || (S?.v?.s ?? 0) < -0.01 || activeMotion === 'sl',
    slewRight: (S?.cmd?.s ?? 0) > 0.05 || (S?.v?.s ?? 0) > 0.01 || activeMotion === 'sr',
    park: Boolean(S?.park),
    overload: loadT > swl,
    floodLight: Boolean(S?.floodLight),
    cabinLight: Boolean(S?.cabinLight),
    jibWarn: Boolean(S?.jibWarn),
    wiper: Boolean(S?.wiper),
    horn: Boolean(S?.horn),
    brakeActive: Boolean(S?.brakeActive),
    loadStep45: S?.loadStep45 ?? true,
    seaWave: S?.seaWave ?? 0,
    heelDeg: Math.abs(S?.heel ?? 0),
    heel3: powerRequested && !powerRequestOff && Math.abs(S?.heel ?? 0) >= 3.0 && Math.abs(S?.heel ?? 0) < 5.0,
    heel5: powerRequested && !powerRequestOff && Math.abs(S?.heel ?? 0) >= 5.0,
    cooler1Fault: Boolean(document.querySelector('[data-pilot-fault="cooler1"].active')),
    cooler2Fault: Boolean(document.querySelector('[data-pilot-fault="cooler2"].active')),
    gearCoolerFault: Boolean(document.querySelector('[data-pilot-fault="gearCooler"].active')),
  };
}

export function initHardModeSchematics(): void {
  const panel = document.getElementById('dbHardSheets');
  if (!panel || panel.dataset.bound === '1') return;
  panel.dataset.bound = '1';

  const subtabsEl = document.getElementById('dbHardSubtabs');
  const titleEl = document.getElementById('dbHardSheetTitle');
  const metaEl = document.getElementById('dbHardSheetMeta');
  const imgEl = document.getElementById('dbHardSheetImg') as HTMLImageElement | null;
  const topRail = document.getElementById('dbHardTopRail');
  const botRail = document.getElementById('dbHardBotRail');
  const detailGroup = document.getElementById('dbHardDetailGroup');
  const gridEl = document.getElementById('dbHardLiveGrid');
  const refEl = document.getElementById('dbHardEnglishRef');

  let activeGroup: HardSheetGroupKey = 'hardPower';
  const activeSheetByGroup: Record<HardSheetGroupKey, number> = {
    hardPower: 2,
    hardPlcCore: 7,
    hardPlcIn: 12,
    hardBrakes: 24,
    hardMonitors: 28,
    hardAux: 37,
  };

  function getActiveSpec(): HardSheetSpec {
    const group = HARD_SHEET_GROUPS[activeGroup];
    const blatt = activeSheetByGroup[activeGroup];
    return group.sheets.find((s) => s.blatt === blatt) ?? group.sheets[0];
  }

  let lastDetailHtml = '';

  function setDetailHtml(html: string): void {
    if (!detailGroup || html === lastDetailHtml) return;
    lastDetailHtml = html;
    detailGroup.innerHTML = html;
  }

  function buildSheetDetailHtml(blatt: number, snap: LiveCraneSnapshot): string {
    const motorActive = snap.powered && !snap.estop && !snap.fault;
    const floodLampGlow = (id: string, cx: number, cy: number, on: boolean, blink = false) => `
      <g id="${id}" class="db-es-lamp-glow ${on ? (blink ? 'live blink' : 'live') : 'off'}">
        <path d="M${cx} ${cy - 7.5} L${cx + 75} ${cy - 37.5} A64 64 0 0 1 ${cx + 75} ${cy + 37.5} L${cx} ${cy + 7.5} Z" fill="url(#dbHardLampBeam)"/>
        <circle cx="${cx}" cy="${cy}" r="42" fill="url(#dbHardLampAura)"/>
        <g filter="url(#dbHardLampGlow)">
          <circle class="db-es-lamp-core" cx="${cx}" cy="${cy}" r="8.5"/>
          <path class="db-es-lamp-rays" d="M${cx} ${cy - 14.5} V${cy - 21.5} M${cx} ${cy + 14.5} V${cy + 21.5} M${cx + 15} ${cy} H${cx + 22} M${cx + 10.5} ${cy - 10.5} L${cx + 15.5} ${cy - 15.5} M${cx + 10.5} ${cy + 10.5} L${cx + 15.5} ${cy + 15.5} M${cx - 10.5} ${cy - 10.5} L${cx - 15} ${cy - 15} M${cx - 10.5} ${cy + 10.5} L${cx - 15} ${cy + 15}"/>
        </g>
      </g>`;

    if (blatt === 58) {
      // Sheet 58 (Schleifring / Slip Ring):
      // SR14-15: Non-latching Power Request Signal push button (x=82, y=642..654)
      // SR12-13: Contactor Ready for Start (A1-A2, box x=70..94, y=572..586) — energized after 1s delay
      // SR10-11: Indicator light Power Available Signal (center 148, 493) — lit together with Controller indicator
      // SR16-17: After Starting Closed contact (x=82, y=727..738) — closes when main motor is running
      const reqBtnClosed = snap.powerReqPressed && !snap.powerRequestOff;
      const reqPulseLive = (snap.powerReqPressed || snap.powerRequestPending) && !snap.powerRequestOff;
      const powerAvail = snap.powerRequested && !snap.powerRequestOff;
      const readyCoilLive = powerAvail;
      const afterStartClosed = powerAvail && motorActive;
      const shipBusLive = reqPulseLive || powerAvail;
      const reqBladeD = reqBtnClosed ? 'M82 642 V654' : 'M82 654 L75 642';
      const afterBladeD = afterStartClosed ? 'M82 727 V738' : 'M82 738 L75 726';
      return `
        <g filter="url(#dbHardGlow)">
          <!-- SR10–SR11 Power Available Signal indicator light circuit -->
          <path id="dbB58PowerAvailFlow" class="db-es-flow ${powerAvail ? 'live' : 'dead'}" d="M306 493 H157 M139 493 H59 M306 518 H59 M566 493 H600 M566 518 H600"/>
          <!-- SR12–SR13 Ready for Start contactor A1–A2 circuit -->
          <path id="dbB58ReadyStartFlow" class="db-es-flow ${readyCoilLive ? 'live' : 'dead'}" d="M306 542 H59 M306 566 H118 V553 H82 V572 M82 586 V608 H59 M566 542 H600 M566 566 H600"/>
          <rect id="dbB58ReadyStartCoil" class="db-es-flow ${readyCoilLive ? 'live' : 'dead'}" x="70" y="572" width="24" height="14" rx="2" fill="none"/>
          <!-- SR14–SR15 Power Request Signal non-latching push button circuit -->
          <path id="dbB58PowerReqFlow" class="db-es-flow ${reqPulseLive ? 'live' : 'dead'}" d="M306 590 H164 V620 H82 V642 M82 654 V680 H188 V614 H306 M566 590 H600 M566 614 H600"/>
          <!-- SR16–SR17 After Starting Closed contact circuit -->
          <path id="dbB58AfterStartFlow" class="db-es-flow ${afterStartClosed ? 'live' : 'dead'}" d="M306 637 H212 V703 H82 V727 M82 738 V763 H248 V662 H306 M566 637 H600 M566 662 H600"/>
          <!-- Shipboard cable bus for SR10–SR17 -->
          <path id="dbB58ShipBusFlow" class="db-es-flow ${shipBusLive ? 'live' : 'dead'}" d="M600 493 V662 M600 581 H1300"/>
        </g>
        ${floodLampGlow('dbB58PowerAvailLampGlow', 148, 493, powerAvail)}
        <path id="dbB58PowerReqBlade" class="db-es-contact-blade ${reqBtnClosed ? 'closed' : 'open'}" d="${reqBladeD}"/>
        <path id="dbB58AfterStartBlade" class="db-es-contact-blade ${afterStartClosed ? 'closed' : 'open'}" d="${afterBladeD}"/>
      `;
    }

    if (!snap.powerRequested) {
      return '';
    }
    const k86On = snap.powerRequested && !snap.estop && !snap.fault;
    const starOn = motorActive && snap.starting;
    const deltaOn = motorActive && !snap.starting;
    const k81On = motorActive;
    const k82On = deltaOn;
    const k83On = starOn;
    const k84On = motorActive;
    const k85On = motorActive;
    const anyEstop = snap.estop || Boolean(snap.fault && snap.fault.startsWith('estop-'));
    const a41Active = snap.powerRequested && !anyEstop;
    const safe1A41 = a41Active && !snap.fault;

    if (blatt === 2) {
      // Sheet 2: 440 V L1/L2/L3 -> 1Q2.1/2/3 (close on powerGranted, feed down to 1K5.1/2/3 line side) -> 1K5.1/2/3 (close on motorActive -> cooler motors)
      const qOn = snap.powerRequested;
      const blade = (x: number, y0: number, y1: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} ${y0} V${y1}` : `M${x} ${y1} L${x - 8} ${y0 - 1}`}"/>`;
      const feeders: Array<{ tag: string; xs: [number, number, number]; on: boolean }> = [
        { tag: '1', xs: [259, 282, 306], on: motorActive && !snap.cooler1Fault },
        { tag: '2', xs: [507, 530, 554], on: motorActive && !snap.cooler2Fault },
        { tag: '3', xs: [742, 766, 790], on: motorActive && !snap.gearCoolerFault },
      ];
      const railsY = [59, 83, 107];
      const upperPaths = feeders
        .map((f) =>
          f.xs
            .map((x, idx) => `M${x} ${railsY[idx]} V202 M${x} 210 V334`)
            .join(' ')
        )
        .join(' ');
      const lowerFlowHtml = feeders
        .map(
          (f) =>
            `<path id="dbB2MotorFlow${f.tag}" class="db-es-flow ${f.on ? 'live' : 'dead'}" d="${f.xs.map((x) => `M${x} 345 V528`).join(' ')}"/>`
        )
        .join('');
      const qBlades = feeders
        .flatMap((f) =>
          f.xs.map((x, idx) => blade(x, 202, 210, qOn, `dbB2Q2${f.tag}P${idx + 1}`))
        )
        .join('');
      const kBlades = feeders
        .flatMap((f) =>
          f.xs.map((x, idx) => blade(x, 334, 345, f.on, `dbB2K5${f.tag}P${idx + 1}`))
        )
        .join('');
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB2Rails" class="db-es-flow live" d="M120 59 H1270 M120 83 H1270 M120 107 H790"/>
          <path id="dbB2UpperFlow" class="db-es-flow ${qOn ? 'live' : 'dead'}" d="${upperPaths}"/>
          ${lowerFlowHtml}
        </g>
        ${qBlades}
        ${kBlades}
      `;
    }
    if (blatt === 3) {
      // Sheet 3: Full diagram immediately energized when Power Available indicator light lights up:
      // 440V L1/L2 -> 1Q3.1 -> 1T3.1 -> 28V (1F3.1 -> 2L1/2L2-1T3) & 230V (1F3.2 -> 1L1/1L2-1T3 & 230V bus -> 1A3.1..1A3.4 -> 1F3.3 -> 4x 24VDC outputs)
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB3PrimaryFlow" class="db-es-flow live" d="M115 59 H306 V214 M306 243 V373 M115 83 H330 V214 M330 243 V286 H353 V243 M353 214 V179 H412 V373"/>
          <path id="dbB3Sec28Flow" class="db-es-flow live" d="M306 387 V442 H224 V537 M224 549 V716 M353 387 V489 H271 V537 M271 548 V716"/>
          <path id="dbB3Sec230Flow" class="db-es-flow live" d="M365 387 V537 M365 548 V609 H448 V716 M412 387 V537 M412 547 V585 H495 V716 M448 609 V179 H1155 M589 179 V370 M778 179 V370 M966 179 V370 M1155 179 V370 M495 585 V250 H1226 M660 250 V370 M848 250 V370 M1037 250 V370 M1226 250 V370"/>
          <path id="dbB3Psu1Flow" class="db-es-flow live" d="M589 453 V537 M589 548 V716 M660 453 V501 H636 V537 M636 547 V716 M613 370 V310 H636 V370"/>
          <path id="dbB3Psu2Flow" class="db-es-flow live" d="M778 453 V716 M848 453 V716"/>
          <path id="dbB3Psu3Flow" class="db-es-flow live" d="M966 453 V716 M1037 453 V716 M990 370 V310 H1014 V370"/>
          <path id="dbB3Psu4Flow" class="db-es-flow live" d="M1155 453 V716 M1226 453 V716 M1179 370 V334 H1202 V370"/>
        </g>
        <path id="dbB3Q31P1" class="db-es-contact-blade closed" d="M306 214 V243"/>
        <path id="dbB3Q31P2" class="db-es-contact-blade closed" d="M330 214 V243"/>
        <path id="dbB3Q31P3" class="db-es-contact-blade closed" d="M353 214 V243"/>
        <path id="dbB3F31P1" class="db-es-contact-blade closed" d="M224 537 V549"/>
        <path id="dbB3F31P2" class="db-es-contact-blade closed" d="M271 537 V548"/>
        <path id="dbB3F32P1" class="db-es-contact-blade closed" d="M365 537 V548"/>
        <path id="dbB3F32P2" class="db-es-contact-blade closed" d="M412 537 V547"/>
        <path id="dbB3F33P1" class="db-es-contact-blade closed" d="M589 537 V548"/>
        <path id="dbB3F33P2" class="db-es-contact-blade closed" d="M636 537 V547"/>
      `;
    }
    if (blatt === 5) {
      // Sheet 5: Complete 230 V AC contactor coils (1K5.1..1K5.9) & Star-Delta interlocks (1K5.9 NC / 1K5.8 NC)
      const on = snap.powerRequested;
      const blade = (x: number, y0: number, y1: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} ${y0} V${y1}` : `M${x} ${y1} L${x - 10} ${y0 - 1}`}"/>`;
      const k59NcClosed = !starOn;   // 1K5.9 NC (21-22) opens while 1K5.9 is energized (0-1s), closes after 1s
      const k58NcClosed = !deltaOn;  // 1K5.8 NC (21-22) closed during 0-1s, opens once 1K5.8 energizes
      const k57On = safe1A41 && k81On;
      const k58On = safe1A41 && k82On && k59NcClosed;
      const k59On = safe1A41 && k83On && k58NcClosed;
      const k51On = k84On;
      const k53On = k85On;
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB5TopRail" class="db-es-flow live" d="M120 59 H1270"/>
          <path id="dbB5BotRail" class="db-es-flow live" d="M120 561 H1270"/>
          <!-- 1K8.4 -> 1K5.1 / 1K5.2 (Oil Coolers) -->
          <path class="db-es-flow live" d="M176 59 V190"/>
          <path id="dbB5Coil12Flow" class="db-es-flow ${k51On ? 'live' : 'dead'}" d="M176 202 V346 M176 356 V489 M176 501 V561 M176 286 H318 V346 M318 356 V489 M318 501 V561"/>
          <!-- 1K8.5 -> 1K5.3 (Gear Oil Cooler) -->
          <path class="db-es-flow live" d="M459 59 V190"/>
          <path id="dbB5Coil3Flow" class="db-es-flow ${k53On ? 'live' : 'dead'}" d="M459 202 V489 M459 501 V561"/>
          <!-- 1K8.6 -> 1K5.4 (Ready for operation) -->
          <path id="dbB5K86Feed" class="db-es-flow live" d="M601 59 V190"/>
          <path id="dbB5Coil4Flow" class="db-es-flow ${k86On ? 'live' : 'dead'}" d="M601 202 V489 M601 501 V561"/>
          <!-- SR10/11 -> 1K5.5 & SR12/13 -> 1K5.6 (Power Granted) -->
          <path id="dbB5Sr5Feed" class="db-es-flow live" d="M731 59 V286"/>
          <path id="dbB5Sr6Feed" class="db-es-flow live" d="M825 59 V286"/>
          <path id="dbB5Coil5Flow" class="db-es-flow ${on ? 'live' : 'dead'}" d="M731 298 V489 M731 501 V561"/>
          <path id="dbB5Coil6Flow" class="db-es-flow ${on ? 'live' : 'dead'}" d="M825 298 V489 M825 501 V561"/>
          <!-- 1A4.1 -> 1K8.1 (1K5.7 Main), 1K8.2 + 1K5.9 NC (1K5.8 Delta), 1K8.3 + 1K5.8 NC (1K5.9 Star) -->
          <path class="db-es-flow live" d="M931 59 V179"/>
          <path id="dbB5SafeBus" class="db-es-flow ${safe1A41 ? 'live' : 'dead'}" d="M931 190 V334 M931 250 H1131 V334 M1037 250 V334"/>
          <path id="dbB5Coil7Flow" class="db-es-flow ${k57On ? 'live' : 'dead'}" d="M931 345 V489 M931 501 V561"/>
          <path id="dbB5K82Mid" class="db-es-flow ${safe1A41 && k82On ? 'live' : 'dead'}" d="M1037 345 V418"/>
          <path id="dbB5Coil8Flow" class="db-es-flow ${k58On ? 'live' : 'dead'}" d="M1037 429 V489 M1037 501 V561"/>
          <path id="dbB5K83Mid" class="db-es-flow ${safe1A41 && k83On ? 'live' : 'dead'}" d="M1131 345 V418"/>
          <path id="dbB5Coil9Flow" class="db-es-flow ${k59On ? 'live' : 'dead'}" d="M1131 429 V489 M1131 501 V561"/>
        </g>
        ${blade(176, 190, 202, k84On, 'dbB5K84Blade')}
        ${blade(176, 346, 356, true, 'dbB5Q21Blade')}
        ${blade(318, 346, 356, true, 'dbB5Q22Blade')}
        ${blade(459, 190, 202, k85On, 'dbB5K85Blade')}
        ${blade(601, 190, 202, k86On, 'dbB5K86Blade')}
        ${blade(731, 286, 298, on, 'dbB5Sr5Blade')}
        ${blade(825, 286, 298, on, 'dbB5Sr6Blade')}
        ${blade(931, 179, 190, safe1A41, 'dbB5A41Blade')}
        ${blade(931, 334, 345, k81On, 'dbB5K81Blade')}
        ${blade(1037, 334, 345, k82On, 'dbB5K82Blade')}
        ${blade(1037, 418, 429, k59NcClosed, 'dbB5K59NcBlade')}
        ${blade(1131, 334, 345, k83On, 'dbB5K83Blade')}
        ${blade(1131, 418, 429, k58NcClosed, 'dbB5K58NcBlade')}
      `;
    }
    if (blatt === 7) {
      // Sheet 7: +1A3_1 (y=59) -> 1X6:5 -> 2X1:5 -> 2S7.1 (x=589) -> 1A4.1 (13-14, y=453..464) -> I0.1 (y=537); 2S7.2 (x=742) -> I0.2 (y=537)
      const blade = (x: number, y0: number, y1: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} ${y0} V${y1}` : `M${x} ${y1} L${x - 10} ${y0 - 1}`}"/>`;
      const i02On = snap.craneOn;
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB7TopRail" class="db-es-flow live" d="M120 59 H1270"/>
          <path id="dbB7AnalogRails" class="db-es-flow live" d="M112 107 H370 M112 131 H370"/>
          <!-- 3.15 Hubwerk/Hook (0-10V -> U0) constant flow -->
          <path id="dbB7HubwerkFlow" class="db-es-flow live" d="M247 107 V155 H94 V322 M282 131 V179 H129 V322 M165 322 V226 H200 V442 H129 V537"/>
          <!-- 1A7.1 Heeling (0-10V -> U1) constant flow -->
          <path id="dbB7HeelingFlow" class="db-es-flow live" d="M247 107 V322 M282 131 V322 M318 322 V226 H353 V442 H282 V537"/>
          <path id="dbB7Feed4" class="db-es-flow live" d="M589 59 V262 M589 273 V453"/>
          <path id="dbB7A41Out" class="db-es-flow ${a41Active ? 'live' : 'dead'}" d="M589 464 V537"/>
          <path id="dbB7Feed5" class="db-es-flow live" d="M589 225 H742 V262"/>
          <path id="dbB7CraneOnOut" class="db-es-flow ${i02On ? 'live' : 'dead'}" d="M742 272 V537"/>
        </g>
        ${blade(589, 262, 273, true, 'dbB7S71Blade')}
        ${blade(589, 453, 464, a41Active, 'dbB7A41Blade')}
        ${blade(742, 262, 272, i02On, 'dbB7S72Blade')}
        <circle id="dbB7U0Term" class="db-es-terminal live" cx="129" cy="537" r="5"/>
        <circle id="dbB7U1Term" class="db-es-terminal live" cx="282" cy="537" r="5"/>
        <circle id="dbB7I01Term" class="db-es-terminal ${a41Active ? 'live' : 'dead'}" cx="589" cy="537" r="5"/>
        <circle id="dbB7I02Term" class="db-es-terminal ${i02On ? 'live' : 'dead'}" cx="742" cy="537" r="5"/>
      `;
    }
    if (blatt === 8) {
      // Sheet 8: PLC 1A6.1 Q0.0..Q0.5 -> 1K8.1 (Main), 1K8.2 (Delta +1s), 1K8.3 (Star 0-1s), 1K8.4 (Oil Cooler), 1K8.5 (Gear Cooler), 1K8.6 (Ready)
      const cols: Array<{ id: string; termId: string; x: number; on: boolean }> = [
        { id: 'dbB8K81Flow', termId: 'dbB8Q00Term', x: 483, on: k81On },
        { id: 'dbB8K82Flow', termId: 'dbB8Q01Term', x: 636, on: k82On },
        { id: 'dbB8K83Flow', termId: 'dbB8Q02Term', x: 790, on: k83On },
        { id: 'dbB8K84Flow', termId: 'dbB8Q03Term', x: 943, on: k84On },
        { id: 'dbB8K85Flow', termId: 'dbB8Q04Term', x: 1096, on: k85On },
        { id: 'dbB8K86Flow', termId: 'dbB8Q05Term', x: 1249, on: k86On },
      ];
      const anyOn = cols.some((c) => c.on);
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB8TopRail" class="db-es-flow live" d="M120 71 H1270"/>
          <path id="dbB8NegRail" class="db-es-flow ${anyOn ? 'live' : 'dead'}" d="M120 95 H1270"/>
          ${cols
            .map(
              (c) =>
                `<path id="${c.id}" class="db-es-flow ${c.on ? 'live' : 'dead'}" d="M${c.x} 300 V525 M${c.x} 537 V621 H389 V95"/>`
            )
            .join('')}
        </g>
        ${cols
          .map(
            (c) =>
              `<circle id="${c.termId}" class="db-es-terminal ${c.on ? 'live' : 'dead'}" cx="${c.x}" cy="297" r="5"/>`
          )
          .join('')}
      `;
    }
    if (blatt === 9) {
      // Sheet 9: +1A3_3 / -1A3_3 constant flow through 1A9.1, 1G9.1 (Hoist encoder), and 1G9.2 (Jib encoder)
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB9Rails" class="db-es-flow live" d="M112 59 H1270 M112 83 H1270"/>
          <path id="dbB9Gnd" class="db-es-flow live" d="M212 83 V215 H94 V322 M459 83 V322"/>
          <path id="dbB9Enc1Flow" class="db-es-flow live" d="M801 59 V477 M848 83 V477 M707 477 V238 H566 V334 M754 477 V382"/>
          <path id="dbB9Enc2Flow" class="db-es-flow live" d="M1214 59 V477 M1261 83 V477 M1120 477 V238 H990 V334 M1167 477 V382"/>
        </g>
        <circle id="dbB9Ch0Term" class="db-es-terminal live" cx="566" cy="334" r="4.5"/>
        <circle id="dbB9Ch1Term" class="db-es-terminal live" cx="990" cy="334" r="4.5"/>
      `;
    }
    if (blatt === 10) {
      // Sheet 10: +1A3_3 / -1A3_3 constant flow through 1B10.1 Load Pin (brown/blue/black) -> 1A10.1 U0 (AI0.0)
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB10Rails" class="db-es-flow live" d="M112 59 H813 M112 83 H790"/>
          <path id="dbB10ModRef" class="db-es-flow live" d="M247 83 V215 H141 V394 H165"/>
          <path id="dbB10LoadPinFlow" class="db-es-flow live" d="M813 59 V382 H884 V190 M790 83 V406 H943 V190 M1002 190 V452"/>
        </g>
        <circle id="dbB10U0Term" class="db-es-terminal live" cx="1002" cy="452" r="5"/>
      `;
    }
    if (blatt === 12) {
      // Sheet 12 (1A11.1 · I0.0.3.0.0–.7): All 8 contacts open — electrical flow goes from +1A3_1 down to each contact and stops there
      const cols = [153, 306, 459, 613, 766, 919, 1073, 1226];
      const blades = cols
        .map(
          (x, i) =>
            `<path id="dbB12Blade${i}" class="db-es-contact-blade open" d="M${x} 238 L${x - 10} 225"/>`
        )
        .join('');
      const outs = cols
        .map((x, i) => `<path id="dbB12Out${i}" class="db-es-flow dead" d="M${x} 238 V501"/>`)
        .join('');
      const terms = cols
        .map((x, i) => `<circle id="dbB12T${i}" class="db-es-terminal dead" cx="${x}" cy="501" r="5"/>`)
        .join('');
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB12Rails" class="db-es-flow live" d="M115 59 H1273 M115 83 H1273"/>
          <path id="dbB12Feeds" class="db-es-flow live" d="M188 59 V107 H153 V226 M306 59 V226 M459 59 V226 M613 59 V226 M766 59 V226 M919 59 V226 M1073 59 V226 M1190 59 V107 H1226 V226"/>
          ${outs}
        </g>
        ${blades}
        ${terms}
      `;
    }
    if (blatt === 13) {
      // Sheet 13 (1A11.1 · I0.0.3.1.0–.7):
      // 1K24.3 (Brake turning gear, x=153), 1K24.4 (Brake hoisting gear 2, x=306), 1K24.5 (Brake jib 2, x=459) close when crane lever is released after moving
      // 1Q2.3 (x=919, y=190..201) & 1K5.3 (x=919, y=274..285) actuate for Gear Oil Cooler -> I0.0.3.1.5
      const brkOn = motorActive && snap.brakeActive;
      const q23On = snap.powerRequested && !snap.gearCoolerFault;
      const k53On = motorActive && !snap.gearCoolerFault;
      const gearOn = q23On && k53On;
      const blade = (x: number, y0: number, y1: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} ${y0} V${y1}` : `M${x} ${y1} L${x - 10} ${y0 - 1}`}"/>`;
      const term = (x: number, on: boolean, id: string) =>
        `<circle id="${id}" class="db-es-terminal ${on ? 'live' : 'dead'}" cx="${x}" cy="501" r="5"/>`;
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB13Rails" class="db-es-flow live" d="M115 59 H1273 M115 83 H1273"/>
          <path id="dbB13Feeds" class="db-es-flow live" d="M200 59 V131 H153 V226 M306 59 V226 M459 59 V226 M613 59 V128 M766 59 V128 M919 59 V190 M1073 59 V128 M1190 59 V107 H1226 V128"/>
          <path id="dbB13K243Out" class="db-es-flow ${brkOn ? 'live' : 'dead'}" d="M153 238 V501"/>
          <path id="dbB13K244Out" class="db-es-flow ${brkOn ? 'live' : 'dead'}" d="M306 238 V501"/>
          <path id="dbB13K245Out" class="db-es-flow ${brkOn ? 'live' : 'dead'}" d="M459 238 V501"/>
          <path id="dbB13Q23Mid" class="db-es-flow ${q23On ? 'live' : 'dead'}" d="M919 201 V274"/>
          <path id="dbB13GearOut" class="db-es-flow ${gearOn ? 'live' : 'dead'}" d="M919 285 V501"/>
        </g>
        ${blade(153, 226, 238, brkOn, 'dbB13K243Blade')}
        ${blade(306, 226, 238, brkOn, 'dbB13K244Blade')}
        ${blade(459, 226, 238, brkOn, 'dbB13K245Blade')}
        ${blade(919, 190, 201, q23On, 'dbB13Q23Blade')}
        ${blade(919, 274, 285, k53On, 'dbB13K53Blade')}
        ${term(153, brkOn, 'dbB13T8')}
        ${term(306, brkOn, 'dbB13T9')}
        ${term(459, brkOn, 'dbB13T10')}
        ${term(919, gearOn, 'dbB13T13')}
      `;
    }
    if (blatt === 15) {
      // Sheet 15: +1A3_1 (y=59) -> 1X3:1 -> common bus (y=215) -> HW1–HW6 (x=153,306,459,613,766,919) -> 1X3:2–7 -> I0.0.4.0.0–.5 (y=501)
      // and 1K5.5 (x=1073) -> I0.0.4.0.6 (y=501), 1K5.6 (x=1190->1226) -> I0.0.4.0.7 (y=501)
      const hwCols: Array<{ key: keyof LiveCraneSnapshot['hw']; num: number; x: number }> = [
        { key: 'HW1', num: 1, x: 153 },
        { key: 'HW2', num: 2, x: 306 },
        { key: 'HW3', num: 3, x: 459 },
        { key: 'HW4', num: 4, x: 613 },
        { key: 'HW5', num: 5, x: 766 },
        { key: 'HW6', num: 6, x: 919 },
      ];
      const hwFeeds = hwCols.map(({ x }) => `M${x} 215 V262`).join(' ');
      const hwOuts = hwCols
        .map(({ key, num, x }) => {
          const closed = snap.hw[key] === 1;
          const hCls = closed ? 'live' : 'dead';
          return `<path id="dbB15Hw${num}Out" class="db-es-flow ${hCls}" d="M${x} 274 V501"/>`;
        })
        .join('');
      const hwBlades = hwCols
        .map(({ key, num, x }) => {
          const closed = snap.hw[key] === 1;
          const bCls = closed ? 'closed' : 'open';
          const d = closed ? `M${x} 262 V274` : `M${x} 274 L${x - 13} 262`;
          return `<path id="dbB15Hw${num}Blade" class="db-es-contact-blade ${bCls}" d="${d}"/>`;
        })
        .join('');
      const hwTerms = hwCols
        .map(({ key, num, x }) => {
          const closed = snap.hw[key] === 1;
          const hCls = closed ? 'live' : 'dead';
          return `<circle id="dbB15Hw${num}Term" class="db-es-terminal ${hCls}" cx="${x}" cy="501" r="5.5"/>`;
        })
        .join('');
      const on = snap.powerRequested;
      const cls = on ? 'live' : 'dead';
      const bCls = on ? 'closed' : 'open';
      const b5 = on ? 'M1073 262 V274' : 'M1073 274 L1060 262';
      const b6 = on ? 'M1226 262 V274' : 'M1226 274 L1213 262';
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB15TopRail" class="db-es-flow live" d="M120 59 H1270"/>
          <path id="dbB15HwBus" class="db-es-flow live" d="M200 59 V131 H153 V215 H919 ${hwFeeds}"/>
          ${hwOuts}
          <path id="dbB15K55Feed" class="db-es-flow live" d="M1073 59 V262"/>
          <path id="dbB15K56Feed" class="db-es-flow live" d="M1190 59 V107 H1226 V262"/>
          <path id="dbB15K55Out" class="db-es-flow ${cls}" d="M1073 274 V501"/>
          <path id="dbB15K56Out" class="db-es-flow ${cls}" d="M1226 274 V501"/>
        </g>
        ${hwBlades}
        ${hwTerms}
        <path id="dbB15K55Blade" class="db-es-contact-blade ${bCls}" d="${b5}"/>
        <path id="dbB15K56Blade" class="db-es-contact-blade ${bCls}" d="${b6}"/>
        <circle id="dbB15Term5" class="db-es-terminal ${cls}" cx="1073" cy="501" r="5.5"/>
        <circle id="dbB15Term6" class="db-es-terminal ${cls}" cx="1226" cy="501" r="5.5"/>
      `;
    }
    if (blatt === 18) {
      // Sheet 18 (1A17.1 PLC Inputs I0.0.5.0.0–.7):
      // .0 = 3S18.1 Hook Up (x=153) · .1 = 3S18.1 Hook Down (x=224 -> 306) · .2 = 3S18.2 Fast By-Pass (x=459)
      // .3 = 3S18.3 0-35t Fast (x=613) · .4 = 3S18.4 0=40t / 1=45t (x=766)
      // .5 = 1S18.5 Power Request Off (x=919) · .6 = 2S18.6 Start Permission (x=1073) · .7 = 1P32.2 Gear Oil Temp (x=1226)
      const isHookUp = snap.hoistUp;
      const isHookDn = snap.hoistDown;
      const isBypass = snap.fastBypass;
      const isFast = snap.highSpeed;
      const is45t = snap.loadStep45;
      const isPwrOff = snap.powerRequestOff;
      const isStartPerm = snap.startPermitted;
      const isGearOk = snap.fault !== 'oil-temp-85';
      const blade = (x: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} 286 V297` : `M${x} 297 L${x - 10} 285`}"/>`;
      const term = (x: number, on: boolean, id: string) =>
        `<circle id="${id}" class="db-es-terminal ${on ? 'live' : 'dead'}" cx="${x}" cy="501" r="5.5"/>`;
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB18Rails" class="db-es-flow live" d="M112 59 H1270 M112 83 H1270"/>
          <path id="dbB18S184Feed" class="db-es-flow live" d="M188 59 V107 H153 V286 M153 238 H766 V286 M224 238 V286 M459 238 V286 M613 238 V286 M919 59 V286 M1073 59 V286 M1190 59 V107 H1226 V286"/>
          <path id="dbB18HookUpOut" class="db-es-flow ${isHookUp ? 'live' : 'dead'}" d="M153 297 V501"/>
          <path id="dbB18HookDnOut" class="db-es-flow ${isHookDn ? 'live' : 'dead'}" d="M224 297 V334 H306 V501"/>
          <path id="dbB18BypassOut" class="db-es-flow ${isBypass ? 'live' : 'dead'}" d="M459 297 V501"/>
          <path id="dbB18S183Out" class="db-es-flow ${isFast ? 'live' : 'dead'}" d="M613 297 V501"/>
          <path id="dbB18S184Out" class="db-es-flow ${is45t ? 'live' : 'dead'}" d="M766 297 V501"/>
          <path id="dbB18PwrOffOut" class="db-es-flow ${isPwrOff ? 'live' : 'dead'}" d="M919 297 V501"/>
          <path id="dbB18StartPermOut" class="db-es-flow ${isStartPerm ? 'live' : 'dead'}" d="M1073 297 V501"/>
          <path id="dbB18GearTempOut" class="db-es-flow ${isGearOk ? 'live' : 'dead'}" d="M1226 297 V501"/>
        </g>
        ${blade(153, isHookUp, 'dbB18HookUpBlade')}
        ${blade(224, isHookDn, 'dbB18HookDnBlade')}
        ${blade(459, isBypass, 'dbB18BypassBlade')}
        ${blade(613, isFast, 'dbB18S183Blade')}
        ${blade(766, is45t, 'dbB18S184Blade')}
        ${blade(919, isPwrOff, 'dbB18PwrOffBlade')}
        ${blade(1073, isStartPerm, 'dbB18StartPermBlade')}
        ${blade(1226, isGearOk, 'dbB18GearTempBlade')}
        ${term(153, isHookUp, 'dbB18I00Term')}
        ${term(306, isHookDn, 'dbB18I01Term')}
        ${term(459, isBypass, 'dbB18I02Term')}
        ${term(613, isFast, 'dbB18I03Term')}
        ${term(766, is45t, 'dbB18I04Term')}
        ${term(919, isPwrOff, 'dbB18I05Term')}
        ${term(1073, isStartPerm, 'dbB18I06Term')}
        ${term(1226, isGearOk, 'dbB18I07Term')}
      `;
    }
    if (blatt === 19) {
      // Sheet 19 (1A17.1 PLC Inputs I0.0.5.1.0–.7):
      // .0 = 2S19.1 Jib Up (x=153) · .1 = 2S19.1 Jib Down (x=224 -> 306)
      // .2 = 2S19.2 Slew Left (x=459) · .3 = 2S19.2 Slew Right (x=530 -> 613)
      // .4 = 2S19.3 Bypass (x=766) · .5 = 3S19.4 Parkposition / Stow Jib (x=919) · .7 = 1A36.1 Failure (x=1226)
      const blade = (x: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} 286 V298` : `M${x} 298 L${x - 10} 285`}"/>`;
      const term = (x: number, on: boolean, id: string) =>
        `<circle id="${id}" class="db-es-terminal ${on ? 'live' : 'dead'}" cx="${x}" cy="501" r="5.5"/>`;
      const failOn = Boolean(snap.fault || snap.estop);
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB19Rails" class="db-es-flow live" d="M115 59 H1273 M115 83 H1273"/>
          <path id="dbB19LeftBus" class="db-es-flow live" d="M188 59 V107 H153 V286 M153 238 H766 M224 238 V286 M459 238 V286 M530 238 V286 M766 238 V286"/>
          <path id="dbB19ParkFeed" class="db-es-flow live" d="M919 59 V286"/>
          <path id="dbB19FailFeed" class="db-es-flow live" d="M1179 59 V107 H1226 V286"/>
          <path id="dbB19JibUpOut" class="db-es-flow ${snap.jibUp ? 'live' : 'dead'}" d="M153 298 V501"/>
          <path id="dbB19JibDnOut" class="db-es-flow ${snap.jibDown ? 'live' : 'dead'}" d="M224 298 V334 H306 V501"/>
          <path id="dbB19SlewLOut" class="db-es-flow ${snap.slewLeft ? 'live' : 'dead'}" d="M459 298 V501"/>
          <path id="dbB19SlewROut" class="db-es-flow ${snap.slewRight ? 'live' : 'dead'}" d="M530 298 V334 H613 V501"/>
          <path id="dbB19BypassOut" class="db-es-flow ${snap.fastBypass ? 'live' : 'dead'}" d="M766 298 V501"/>
          <path id="dbB19ParkOut" class="db-es-flow ${snap.park ? 'live' : 'dead'}" d="M919 298 V501"/>
          <path id="dbB19FailOut" class="db-es-flow ${failOn ? 'live' : 'dead'}" d="M1226 298 V501"/>
        </g>
        ${blade(153, snap.jibUp, 'dbB19JibUpBlade')}
        ${blade(224, snap.jibDown, 'dbB19JibDnBlade')}
        ${blade(459, snap.slewLeft, 'dbB19SlewLBlade')}
        ${blade(530, snap.slewRight, 'dbB19SlewRBlade')}
        ${blade(766, snap.fastBypass, 'dbB19BypassBlade')}
        ${blade(919, snap.park, 'dbB19ParkBlade')}
        ${blade(1226, failOn, 'dbB19FailBlade')}
        ${term(153, snap.jibUp, 'dbB19JibUpTerm')}
        ${term(306, snap.jibDown, 'dbB19JibDnTerm')}
        ${term(459, snap.slewLeft, 'dbB19SlewLTerm')}
        ${term(613, snap.slewRight, 'dbB19SlewRTerm')}
        ${term(766, snap.fastBypass, 'dbB19BypassTerm')}
        ${term(919, snap.park, 'dbB19ParkTerm')}
        ${term(1226, failOn, 'dbB19FailTerm')}
      `;
    }
    if (blatt === 21) {
      // Sheet 21 (1A20.1 · Hydraulic Pressure Switches I1.1.0.0.0–.4):
      // 3.4 (x=153), 4.4 (x=306), 5.4 (x=459): NO contacts (13-14) — supply cut off at pressure switches
      // 3.5 (x=613, 45t NC 21-22): continuous supply when load <= 40t; cuts off at >= 45t (load > 40t)
      // 3.6 (x=766, 0-40t NC 21-22): continuous supply when unloaded (0t); cuts off when cargo > 0t (0-40t or 45t)
      const p35Closed = snap.loadT <= 40;
      const p36Closed = snap.loadT <= 0;
      const blade = (x: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} 286 V298` : `M${x} 298 L${x - 10} 285`}"/>`;
      const term = (x: number, on: boolean, id: string) =>
        `<circle id="${id}" class="db-es-terminal ${on ? 'live' : 'dead'}" cx="${x}" cy="501" r="5.5"/>`;
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB21Rails" class="db-es-flow live" d="M115 59 H1273 M115 83 H1273"/>
          <path id="dbB21Feeds" class="db-es-flow live" d="M188 59 V107 H153 V286 M306 59 V286 M459 59 V286 M613 59 V286 M766 59 V286 M919 59 V200 M1073 59 V200"/>
          <path id="dbB21P34Out" class="db-es-flow dead" d="M153 298 V501"/>
          <path id="dbB21P44Out" class="db-es-flow dead" d="M306 298 V501"/>
          <path id="dbB21P54Out" class="db-es-flow dead" d="M459 298 V501"/>
          <path id="dbB21P35Out" class="db-es-flow ${p35Closed ? 'live' : 'dead'}" d="M613 298 V501"/>
          <path id="dbB21P36Out" class="db-es-flow ${p36Closed ? 'live' : 'dead'}" d="M766 298 V501"/>
        </g>
        ${blade(153, false, 'dbB21P34Blade')}
        ${blade(306, false, 'dbB21P44Blade')}
        ${blade(459, false, 'dbB21P54Blade')}
        ${blade(613, p35Closed, 'dbB21P35Blade')}
        ${blade(766, p36Closed, 'dbB21P36Blade')}
        ${term(153, false, 'dbB21T0')}
        ${term(306, false, 'dbB21T1')}
        ${term(459, false, 'dbB21T2')}
        ${term(613, p35Closed, 'dbB21T3')}
        ${term(766, p36Closed, 'dbB21T4')}
      `;
    }
    if (blatt === 22) {
      // Sheet 22 (1A20.1 · Oil Cooler Running Feedback I1.1.0.1.0):
      // 1K5.1 (Oil Cooler 1, x=106) and 1K5.2 (Oil Cooler 2, x=200) parallel NO contacts (13-14) -> I1.1.0.1.0 (x=153, y=501)
      const k51On = motorActive && !snap.cooler1Fault;
      const k52On = motorActive && !snap.cooler2Fault;
      const anyCoolerOn = k51On || k52On;
      const blade = (x: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} 262 V274` : `M${x} 274 L${x - 10} 261`}"/>`;
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB22Rails" class="db-es-flow live" d="M115 59 H1273 M115 83 H1273"/>
          <path id="dbB22Feed" class="db-es-flow live" d="M188 59 V107 H153 V215 M106 215 H200 M106 215 V262 M200 215 V262"/>
          <path id="dbB22K51Out" class="db-es-flow ${k51On ? 'live' : 'dead'}" d="M106 274 V322 H153"/>
          <path id="dbB22K52Out" class="db-es-flow ${k52On ? 'live' : 'dead'}" d="M200 274 V322 H153"/>
          <path id="dbB22CoolerOut" class="db-es-flow ${anyCoolerOn ? 'live' : 'dead'}" d="M153 322 V501"/>
        </g>
        ${blade(106, k51On, 'dbB22K51Blade')}
        ${blade(200, k52On, 'dbB22K52Blade')}
        <circle id="dbB22T8" class="db-es-terminal ${anyCoolerOn ? 'live' : 'dead'}" cx="153" cy="501" r="5.5"/>
      `;
    }
    if (blatt === 24) {
      // Sheet 24: 1A23.1 Q1.1.1.0.0..7 -> 1K24.1..1K24.8 (1K24.1..1K24.5 energize when brake activates on lever release after moving)
      const brkOn = motorActive && snap.brakeActive;
      const cols: Array<{ id: string; termId: string; x: number; on: boolean }> = [
        { id: 'dbB24K1', termId: 'dbB24T0', x: 153, on: brkOn },
        { id: 'dbB24K2', termId: 'dbB24T1', x: 306, on: brkOn },
        { id: 'dbB24K3', termId: 'dbB24T2', x: 459, on: brkOn },
        { id: 'dbB24K4', termId: 'dbB24T3', x: 613, on: brkOn },
        { id: 'dbB24K5', termId: 'dbB24T4', x: 766, on: brkOn },
        { id: 'dbB24K6', termId: 'dbB24T5', x: 919, on: motorActive && snap.hoistMoving && snap.loadT <= 16 },
        { id: 'dbB24K7', termId: 'dbB24T6', x: 1073, on: snap.powerRequested },
        { id: 'dbB24K8', termId: 'dbB24T7', x: 1226, on: motorActive },
      ];
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB24TopRail" class="db-es-flow live" d="M120 59 H1270"/>
          <path id="dbB24NegRail" class="db-es-flow live" d="M120 83 H1270"/>
          ${cols
            .map(
              (c) =>
                `<path id="${c.id}" class="db-es-flow ${c.on ? 'live' : 'dead'}" d="M${c.x} 288 V513 M${c.x} 525 V597 H1320 V131 H1202 V83"/>`
            )
            .join('')}
        </g>
        ${cols
          .map(
            (c) =>
              `<circle id="${c.termId}" class="db-es-terminal ${c.on ? 'live' : 'dead'}" cx="${c.x}" cy="285" r="5"/>`
          )
          .join('')}
      `;
    }
    if (blatt === 26) {
      // Sheet 26: 1A25.1 Q1.1.2.1.7 (.15, x=1073, y=285) -> 1K26.1 (Schnellgang geregelt, contacts on Sheet 33 -> 3.10)
      const k261On = snap.highSpeed && snap.loadT < 35;
      const cls = k261On ? 'live' : 'dead';
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB26Rails" class="db-es-flow live" d="M112 59 H1270 M112 83 H1270"/>
          <path id="dbB26K261Flow" class="db-es-flow ${cls}" d="M1073 288 V513 M1073 525 V597 H1320 V131 H1202 V83"/>
        </g>
        <circle id="dbB26Q15Term" class="db-es-terminal ${cls}" cx="1073" cy="285" r="5"/>
      `;
    }
    if (blatt === 28) {
      // Sheet 28 (1A27.1 · Q1.1.3.0.0–.7): Cabin status lamps 2H28.1–2H28.8 (2H28.3 Heeling 3° blinks when |heel| >= 3°)
      const lamps: Array<{ id: string; glowId: string; termId: string; x: number; on: boolean; blink?: boolean }> = [
        { id: 'dbB28H1Flow', glowId: 'dbB28H1Glow', termId: 'dbB28T0', x: 129, on: snap.powerRequested && !snap.estop && !snap.fault },
        { id: 'dbB28H2Flow', glowId: 'dbB28H2Glow', termId: 'dbB28T1', x: 282, on: Boolean(snap.fault || snap.estop) },
        { id: 'dbB28H3Flow', glowId: 'dbB28H3Glow', termId: 'dbB28T2', x: 436, on: snap.heel3, blink: true },
        { id: 'dbB28H5Flow', glowId: 'dbB28H5Glow', termId: 'dbB28T4', x: 742, on: snap.overload },
        { id: 'dbB28H6Flow', glowId: 'dbB28H6Glow', termId: 'dbB28T5', x: 896, on: motorActive },
        { id: 'dbB28H7Flow', glowId: 'dbB28H7Glow', termId: 'dbB28T6', x: 1049, on: snap.powerRequestPending || (snap.powerRequested && !snap.startPermitted) },
        { id: 'dbB28H8Flow', glowId: 'dbB28H8Glow', termId: 'dbB28T7', x: 1202, on: snap.startPermitted },
      ];
      const anyLit = lamps.some((l) => l.on);
      const minLitX = anyLit ? Math.min(...lamps.filter((l) => l.on).map((l) => l.x)) : 1202;
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB28Rails" class="db-es-flow live" d="M112 59 H1270 M112 83 H1270"/>
          <path id="dbB28ReturnBus" class="db-es-flow ${anyLit ? 'live' : 'dead'}" d="M${minLitX} 597 H1308 V131 H1155 V83"/>
          ${lamps
            .map(
              (l) =>
                `<path id="${l.id}" class="db-es-flow ${l.on ? 'live' : 'dead'}" d="M${l.x} 289 V499 M${l.x} 515 V597"/>`
            )
            .join('')}
        </g>
        ${lamps.map((l) => floodLampGlow(l.glowId, l.x, 507, l.on, Boolean(l.blink))).join('')}
        ${lamps
          .map(
            (l) =>
              `<circle id="${l.termId}" class="db-es-terminal ${l.on ? 'live' : 'dead'}" cx="${l.x}" cy="285" r="5"/>`
          )
          .join('')}
      `;
    }
    if (blatt === 29) {
      // Sheet 29 (1A27.1 · Q1.1.3.1.0–.7): 1K29.1 Heeling 5° contactor (x=153) & Loadstep / Speed lamps 3H29.3–3H29.5
      const k291On = snap.heel5;
      const lamps: Array<{ id: string; glowId: string; termId: string; x: number; on: boolean }> = [
        { id: 'dbB29H3Flow', glowId: 'dbB29H3Glow', termId: 'dbB29T13', x: 919, on: snap.highSpeed || snap.fastBypass },
        { id: 'dbB29H4Flow', glowId: 'dbB29H4Glow', termId: 'dbB29T14', x: 1073, on: !snap.loadStep45 },
        { id: 'dbB29H5Flow', glowId: 'dbB29H5Glow', termId: 'dbB29T15', x: 1226, on: snap.loadStep45 },
      ];
      const anyLit = lamps.some((l) => l.on);
      const minLitX = anyLit ? Math.min(...lamps.filter((l) => l.on).map((l) => l.x)) : 1226;
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB29Rails" class="db-es-flow live" d="M112 59 H1270 M112 83 H1270"/>
          <path id="dbB29K291Flow" class="db-es-flow ${k291On ? 'live' : 'dead'}" d="M153 289 V501 M153 513 V597 H58 V131 H200 V83"/>
          <rect id="dbB29K291Coil" class="db-es-flow ${k291On ? 'live' : 'dead'}" x="141" y="501" width="24" height="12" rx="2" fill="none"/>
          <path id="dbB29ReturnBus" class="db-es-flow ${anyLit ? 'live' : 'dead'}" d="M${minLitX} 597 H1332 V131 H1155 V83"/>
          ${lamps
            .map(
              (l) =>
                `<path id="${l.id}" class="db-es-flow ${l.on ? 'live' : 'dead'}" d="M${l.x} 289 V499 M${l.x} 515 V597"/>`
            )
            .join('')}
        </g>
        ${lamps.map((l) => floodLampGlow(l.glowId, l.x, 507, l.on)).join('')}
        <circle id="dbB29T8" class="db-es-terminal ${k291On ? 'live' : 'dead'}" cx="153" cy="285" r="5"/>
        ${lamps
          .map(
            (l) =>
              `<circle id="${l.termId}" class="db-es-terminal ${l.on ? 'live' : 'dead'}" cx="${l.x}" cy="285" r="5"/>`
          )
          .join('')}
      `;
    }
    if (blatt === 30) {
      // Sheet 30: +1A3_2/-1A3_2 -> 1A30.1 Wandlerblock; +1A3_4 -> 1K29.1 (x=330) -> 2H30.1 blinking lamp (330,436) & 2H30.2 siren (424,436); 3S30.1 -> 1H30.4 Signalhorn
      const hornOn = snap.horn;
      const heel5On = snap.heel5;
      const bladeD = hornOn ? 'M790 262 V274' : 'M790 274 L781 261';
      const k291BladeD = heel5On ? 'M330 202 V215' : 'M330 215 L320 201';
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB30WandlerSupply" class="db-es-flow live" d="M112 59 H1120 V298 M112 83 H1049 V298"/>
          <path id="dbB30WandlerCt" class="db-es-flow live" d="M950 573 H1049 V442 M950 597 H1120 V442"/>
          <path id="dbB30LampRails" class="db-es-flow live" d="M112 107 H790 M112 597 H790"/>
          <path id="dbB30K291Feed" class="db-es-flow live" d="M330 107 V202"/>
          <path id="dbB30Heel5Flow" class="db-es-flow ${heel5On ? 'live' : 'dead'}" d="M330 215 V427 M330 445 V477 H282 V597 M330 406 H424 V427 M424 445 V477 H330"/>
          <path id="dbB30S301Feed" class="db-es-flow live" d="M790 107 V262"/>
          <path id="dbB30HornFlow" class="db-es-flow ${hornOn ? 'live' : 'dead'}" d="M790 274 V511 M790 528 V597"/>
        </g>
        ${floodLampGlow('dbB30Heel5LampGlow', 330, 436, heel5On, true)}
        <path id="dbB30K291Blade" class="db-es-contact-blade ${heel5On ? 'closed' : 'open'}" d="${k291BladeD}"/>
        <g id="dbB30Heel5SirenWave" class="db-es-horn-wave ${heel5On ? 'live' : 'off'}">
          <path d="M462 425 A16 16 0 0 1 462 446"/>
          <path d="M472 418 A26 26 0 0 1 472 453"/>
          <path d="M482 411 A36 36 0 0 1 482 460"/>
        </g>
        <path id="dbB30S301Blade" class="db-es-contact-blade ${hornOn ? 'closed' : 'open'}" d="${bladeD}"/>
        <g id="dbB30HornWave" class="db-es-horn-wave ${hornOn ? 'live' : 'off'}">
          <path d="M838 509 A16 16 0 0 1 838 530"/>
          <path d="M848 502 A26 26 0 0 1 848 537"/>
          <path d="M858 495 A36 36 0 0 1 858 544"/>
        </g>
      `;
    }
    if (blatt === 31) {
      // Sheet 31: 28V AC -> 1V31.1 -> 1F31.1 -> +24V bus (y=179) -> 1K5.7 (x=554 -> 2.2), 1K24.2/1K24.5 (x=660 -> 4.6 Brake Jib), 1K24.3 (x=766 -> 5.5 Brake Turning Gear), 1K24.1/1K24.4 (x=872 -> 3.8 Brake Hoisting Gear) -> -bus (y=597)
      // Right branch: 1F31.2 -> 3S31.1 latching wiper switch (x=1167, y=322..333) -> 1M31.1 (x=1167..1214) & 1M31.2 (x=1261..1308)
      const k57On = motorActive;
      const blade = (x: number, y0: number, y1: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} ${y0} V${y1}` : `M${x} ${y1} L${x - 10} ${y0 - 1}`}"/>`;
      const brkOn = motorActive && snap.brakeActive;
      const wiperOn = snap.powerRequested && snap.wiper;
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB31AcRail" class="db-es-flow live" d="M120 59 H1167 M120 83 H1214"/>
          <path id="dbB31DcBus" class="db-es-flow live" d="M330 179 H978 M554 179 V262 M660 179 V262 M766 179 V262 M872 179 V262"/>
          <path id="dbB31K57Flow" class="db-es-flow ${k57On ? 'live' : 'dead'}" d="M554 274 V453 M554 465 V597 H377 V83"/>
          <path id="dbB31JibBrk" class="db-es-flow ${brkOn ? 'live' : 'dead'}" d="M660 274 V322 M660 334 V453 M660 465 V597"/>
          <path id="dbB31SlewBrk" class="db-es-flow ${brkOn ? 'live' : 'dead'}" d="M766 274 V453 M766 465 V597"/>
          <path id="dbB31HoistBrk" class="db-es-flow ${brkOn ? 'live' : 'dead'}" d="M872 274 V322 M872 334 V453 M872 465 V597"/>
          <path id="dbB31BrkReturn" class="db-es-flow ${brkOn ? 'live' : 'dead'}" d="M554 597 H872"/>
          <path id="dbB31WiperFeed" class="db-es-flow live" d="M1167 59 V322"/>
          <path id="dbB31M311Flow" class="db-es-flow ${wiperOn ? 'live' : 'dead'}" d="M1167 333 V573 M1214 573 V83"/>
          <path id="dbB31M312Flow" class="db-es-flow ${wiperOn ? 'live' : 'dead'}" d="M1167 190 H1261 V573 M1308 573 V167 H1214"/>
          <circle id="dbB31M311Ring" class="db-es-flow ${wiperOn ? 'live' : 'dead'}" cx="1190.5" cy="573" r="21"/>
          <circle id="dbB31M312Ring" class="db-es-flow ${wiperOn ? 'live' : 'dead'}" cx="1284.5" cy="573" r="21"/>
        </g>
        ${blade(554, 262, 274, k57On, 'dbB31K57Blade')}
        ${blade(660, 262, 274, brkOn, 'dbB31K242Blade')}
        ${blade(660, 322, 334, brkOn, 'dbB31K245Blade')}
        ${blade(766, 262, 274, brkOn, 'dbB31K243Blade')}
        ${blade(872, 262, 274, brkOn, 'dbB31K241Blade')}
        ${blade(872, 322, 334, brkOn, 'dbB31K244Blade')}
        ${blade(1167, 322, 333, wiperOn, 'dbB31S311Blade')}
      `;
    }
    if (blatt === 32) {
      // Sheet 32: Whole circuit energized after power request is granted:
      // 1L1/1L2-1T3, +1A3_1/-1A3_1, 3L1/3L2-Aux, 1K32.1 coil & contacts (11-14/21-24), 1P32.1 + 1B32.1, 1P32.2 + 1B32.2, 1A32.1 DOLD AI 898
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB32SupplyRails" class="db-es-flow live" d="M112 59 H919 M112 83 H966 M112 107 H1270 M112 131 H1270"/>
          <path id="dbB32AuxRails" class="db-es-flow live" d="M1270 203 H341 V286 M1270 226 H412 V286"/>
          <path id="dbB32K321Coil" class="db-es-flow live" d="M176 59 V586 M176 597 V633 H212 V83"/>
          <path id="dbB32P321Flow" class="db-es-flow live" d="M365 59 V286 M365 298 V358 M436 83 V286 M436 298 V358 M365 442 V633 H459 V442 M412 442 V633"/>
          <path id="dbB32P322Flow" class="db-es-flow live" d="M648 59 V358 M719 83 V358 M648 442 V633 H742 V442 M695 442 V633"/>
          <path id="dbB32A321Flow" class="db-es-flow live" d="M919 59 V358 M966 83 V358 M1061 107 V358 M1108 131 V358"/>
        </g>
        <path id="dbB32K321A" class="db-es-contact-blade closed" d="M365 286 V298"/>
        <path id="dbB32K321B" class="db-es-contact-blade closed" d="M436 286 V298"/>
      `;
    }
    if (blatt === 37) {
      // Sheet 37: SR4/SR5 Slip Ring -> 1X8:1/2 -> 1L1/1L2-Aux -> 1F37.1 (C16A, x=212/259) -> 2L1/2L2-Aux
      // -> 1K38.4 (13-14/23-24/33-34/43-44) -> 1E37.1 Jib Floodlight (x=341, y=441.5) & 1S37.1 Room Light switch feed
      const flOn = snap.floodLight;
      const blade = (x: number, y0: number, y1: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} ${y0} V${y1}` : `M${x} ${y1} L${x - 9} ${y0 - 1}`}"/>`;
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB37SlipRingFlow" class="db-es-flow live" d="M82 665 V59 H1273 M129 665 V83 H1273"/>
          <path id="dbB37F371Flow" class="db-es-flow live" d="M212 59 V142 M212 154 V215 H1273 M259 83 V142 M259 153 V657 H1273"/>
          <path id="dbB37Feed" class="db-es-flow live" d="M341 215 V262 M448 215 V262 M672 215 V417 M530 657 V286 H624 V417"/>
          <path id="dbB37FloodFlow" class="db-es-flow ${flOn ? 'live' : 'dead'}" d="M341 272 V597 M341 607 V657 M448 272 V356 M448 515 V597 M448 607 V657"/>
        </g>
        ${floodLampGlow('dbB37LampGlow', 341, 441.5, flOn)}
        ${blade(212, 142, 154, true, 'dbB37F371P1')}
        ${blade(259, 142, 153, true, 'dbB37F371P2')}
        ${blade(341, 262, 272, flOn, 'dbB37K384A')}
        ${blade(448, 262, 272, flOn, 'dbB37K384B')}
        ${blade(341, 597, 607, flOn, 'dbB37K384C')}
        ${blade(448, 597, 607, flOn, 'dbB37K384D')}
      `;
    }
    if (blatt === 38) {
      // Sheet 38: 2L1-Aux (y=155) -> 3S38.1 (x=707 -> 1K38.2), 3S38.2 (x=825 -> 1K38.3), 3S38.3 (x=943 -> 1K38.4 Floodlight) -> 2L2-Aux (y=657)
      // Current flows up to open contacts 1K38.3 (x=1061, y=214 & y=596) and 1K38.2 (x=1179, y=214 & y=596) and stops there until closed.
      // 1E38.2 (1179, 417.5) blinks red when Jib Warning Light (3S38.1 / 1K38.2) is ON.
      const flOn = snap.floodLight;
      const cabOn = snap.cabinLight;
      const warnOn = snap.jibWarn;
      const warnBlink = warnOn && Math.sin((performance.now() / 1000) * 6) > 0;
      const blade = (x: number, y0: number, y1: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} ${y0} V${y1}` : `M${x} ${y1} L${x - 9} ${y0 - 1}`}"/>`;
      const redBlinkLampGlow = (id: string, cx: number, cy: number, on: boolean) => `
        <g id="${id}" class="db-es-lamp-glow ${on ? 'live' : 'off'}" style="opacity:${on ? 1 : 0}">
          <circle cx="${cx}" cy="${cy}" r="38" fill="rgba(255,34,51,0.34)"/>
          <circle cx="${cx}" cy="${cy}" r="22" fill="rgba(255,34,51,0.52)"/>
          <g filter="url(#dbHardLampGlow)">
            <circle cx="${cx}" cy="${cy}" r="9.5" fill="#ff2436" stroke="#ffd4d8" stroke-width="1.5"/>
            <path stroke="#ff4d5a" stroke-width="2.4" stroke-linecap="round" d="M${cx} ${cy - 14.5} V${cy - 22} M${cx} ${cy + 14.5} V${cy + 22} M${cx - 15} ${cy} H${cx - 22.5} M${cx + 15} ${cy} H${cx + 22.5} M${cx + 10.5} ${cy - 10.5} L${cx + 16} ${cy - 16} M${cx + 10.5} ${cy + 10.5} L${cx + 16} ${cy + 16} M${cx - 10.5} ${cy - 10.5} L${cx - 16} ${cy - 16} M${cx - 10.5} ${cy + 10.5} L${cx - 16} ${cy + 16}"/>
          </g>
        </g>`;
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB38AuxRails" class="db-es-flow live" d="M120 59 H1270 M120 83 H1270 M565 155 H1179 M565 657 H1179"/>
          <!-- Feed up to switches 3S38.1–.3 and up to open contacts 1K38.3 (x=1061) & 1K38.2 (x=1179) -->
          <path id="dbB38SwBus" class="db-es-flow live" d="M707 155 V358 M707 274 H943 V358 M825 274 V358 M1061 155 V214 M1061 596 V657 M1179 155 V214 M1179 596 V657"/>
          <path id="dbB38K382Flow" class="db-es-flow ${warnOn ? 'live' : 'dead'}" d="M707 369 V597 M707 609 V657 M1179 226 V585"/>
          <path id="dbB38K383Flow" class="db-es-flow ${cabOn ? 'live' : 'dead'}" d="M825 369 V597 M825 609 V657 M1061 226 V585"/>
          <path id="dbB38K384Flow" class="db-es-flow ${flOn ? 'live' : 'dead'}" d="M943 369 V597 M943 609 V657"/>
        </g>
        ${floodLampGlow('dbB38CabinLampGlow', 1061, 417.5, cabOn)}
        ${redBlinkLampGlow('dbB38JibWarnLampGlow', 1179, 417.5, warnBlink)}
        ${blade(707, 358, 369, warnOn, 'dbB38S1Blade')}
        ${blade(825, 358, 369, cabOn, 'dbB38S2Blade')}
        ${blade(943, 358, 369, flOn, 'dbB38S3Blade')}
        ${blade(1061, 214, 226, cabOn, 'dbB38K383Top')}
        ${blade(1061, 585, 596, cabOn, 'dbB38K383Bot')}
        ${blade(1179, 214, 226, warnOn, 'dbB38K382Top')}
        ${blade(1179, 585, 596, warnOn, 'dbB38K382Bot')}
      `;
    }
    if (blatt === 39) {
      // Sheet 39 (Heater Control):
      // Power Available closes 1F39.1 (x=176/224), feeds upper bus (y=131) up to all open contacts, closes 1Q41.1 (13-14), and energizes timer coil 1K39.3 (A1-A2, x=1096).
      // Ambient temp change closes thermostat 1B39.1 (x=318, y=346..357) -> 1Q41.1 -> 1K39.1 coil -> closes 1K39.1 (13-14 -> 1H39.1 lamp) & 1K39.1 (23-24 -> 1K39.3 B1, 5 s timer).
      // After 5 s, 1K39.3 (18-15, x=884, y=477..488) closes -> energizes 1K39.2 coil -> Sheet 41 Fan Room Heater 1M41.1!
      const pwr = snap.powerRequested && !snap.powerRequestOff;
      const thermoClosed = snap.roomThermostat;
      const k391On = pwr && thermoClosed;
      const k393ContactClosed = k391On && snap.roomFanTimerDone;
      const k392On = k393ContactClosed;
      const heatersOn = pwr && !motorActive; // 1K5.7 NC closes when main motor is stopped
      const blade = (x: number, y0: number, y1: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} ${y0} V${y1}` : `M${x} ${y1} L${x - 10} ${y0 - 1}`}"/>`;
      return `
        <g filter="url(#dbHardGlow)">
          <!-- Supply rails 1L1-Aux / 1L2-Aux -->
          <path id="dbB39TopRail" class="db-es-flow live" d="M120 59 H1270 M120 83 H1270"/>
          <!-- 1F39.1 closed -> upper bus (y=131) feeding all open contacts + lower neutral bus (y=621) + 1K39.3 timer coil A1-A2 -->
          <path id="dbB39Feed" class="db-es-flow live" d="M176 59 V215 H318 V131 H1096 M318 215 V346 M424 131 V203 M554 131 V203 M884 131 V477 M1025 131 V465 M224 83 V621 H1096"/>
          <!-- Timer coil 1K39.3 (A1-A2) energized immediately on Power Available -->
          <path id="dbB39K393CoilFlow" class="db-es-flow live" d="M1096 131 V573 M1096 585 V621"/>
          <!-- Thermostat 1B39.1 -> 1Q41.1 -> 1K39.1 coil -->
          <path id="dbB39K391Flow" class="db-es-flow ${k391On ? 'live' : 'dead'}" d="M318 357 V477 M318 488 V573 M318 585 V621"/>
          <!-- 1K39.1 (13-14) -> 1H39.1 Room Heater in Operation lamp -->
          <path id="dbB39H391Flow" class="db-es-flow ${k391On ? 'live' : 'dead'}" d="M424 213 V354 M424 375 V621"/>
          <!-- 1K39.1 (23-24) -> 1K39.3 B1 timer trigger (starts 5 s delay) -->
          <path id="dbB39TimerB1Flow" class="db-es-flow ${k391On ? 'live' : 'dead'}" d="M1025 475 V525 H1084 V573"/>
          <!-- 1K39.3 (18-15, after 5 s) -> 1K39.2 Fan Room Heater coil -->
          <path id="dbB39K392Flow" class="db-es-flow ${k392On ? 'live' : 'dead'}" d="M884 488 V573 M884 585 V621"/>
          <!-- 1K5.7 NC (21-22) -> 1R39.1, 1R39.2, 1H39.2 -->
          <path id="dbB39HeaterFlow" class="db-es-flow ${heatersOn ? 'live' : 'dead'}" d="M554 213 V621 M554 250 H790 M672 250 V621 M790 250 V621"/>
        </g>
        ${floodLampGlow('dbB39RoomHtrLampGlow', 424, 364.5, k391On)}
        ${blade(176, 155, 165, pwr, 'dbB39F391P1Blade')}
        ${blade(224, 155, 165, pwr, 'dbB39F391P2Blade')}
        ${blade(318, 346, 357, thermoClosed, 'dbB39B391Blade')}
        ${blade(318, 477, 488, pwr, 'dbB39Q411Blade')}
        ${blade(424, 203, 213, k391On, 'dbB39K391LampBlade')}
        ${blade(554, 203, 213, heatersOn, 'dbB39K57NcBlade')}
        ${blade(884, 477, 488, k393ContactClosed, 'dbB39K393TimerBlade')}
        ${blade(1025, 465, 475, k391On, 'dbB39K391B1Blade')}
      `;
    }
    if (blatt === 40) {
      // Sheet 40:
      // 1L1-Aux / 1L2-Aux -> 1F40.1 (C16A) -> 2X40.1 Control Panel Socket & Switchboard Socket + 1H40.1 Lamp (436, 430)
      // SR6/SR7 -> 1E40.1 (x=719, y=310) & 1E40.2 (x=837, y=310) Crane Floodlights; 1K24.7 (x=1061 -> SR14/15) & 1K24.8 (x=1226 -> SR16/17)
      const socketsOn = snap.powerRequested && !snap.powerRequestOff;
      const craneFloodOn = snap.powerRequested;
      const k247On = snap.powerRequested;
      const k248On = motorActive;
      const b7 = k247On ? 'M1061 346 V358' : 'M1061 358 L1051 345';
      const b8 = k248On ? 'M1226 346 V358' : 'M1226 358 L1216 345';
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB40TopRail" class="db-es-flow live" d="M120 59 H1270 M120 83 H1270"/>
          <!-- 1F40.1 -> 2X40.1 Socket Control Panel & Switchboard Socket + 1H40.1 Lamp -->
          <path id="dbB40SocketsFlow" class="db-es-flow ${socketsOn ? 'live' : 'dead'}" d="M188 59 V406 H252 M188 286 H341 V406 H383 M341 310 H436 V411 M436 448 V489 H341 M383 453 H341 V561 M252 453 H188 V561 H542 V250 H235 V83"/>
          <path id="dbB40FloodFlow" class="db-es-flow ${craneFloodOn ? 'live' : 'dead'}" d="M636 515 V250 H837 V370 H695 V515 M719 250 V370"/>
          <path id="dbB40K247Flow" class="db-es-flow ${k247On ? 'live' : 'dead'}" d="M1061 515 V358 M1061 346 V298 H1120 V515"/>
          <path id="dbB40K248Flow" class="db-es-flow ${k248On ? 'live' : 'dead'}" d="M1226 515 V358 M1226 346 V298 H1285 V515"/>
        </g>
        ${floodLampGlow('dbB40SwitchboardLampGlow', 436, 430, socketsOn)}
        ${floodLampGlow('dbB40Lamp1Glow', 719, 310, craneFloodOn)}
        ${floodLampGlow('dbB40Lamp2Glow', 837, 310, craneFloodOn)}
        <path id="dbB40F401P1Blade" class="db-es-contact-blade ${socketsOn ? 'closed' : 'open'}" d="${socketsOn ? 'M188 190 V200' : 'M188 200 L179 189'}"/>
        <path id="dbB40F401P2Blade" class="db-es-contact-blade ${socketsOn ? 'closed' : 'open'}" d="${socketsOn ? 'M235 190 V200' : 'M235 200 L226 189'}"/>
        <path id="dbB40DoorSwBlade" class="db-es-contact-blade ${socketsOn ? 'closed' : 'open'}" d="${socketsOn ? 'M436 358 V369' : 'M436 369 L427 357'}"/>
        <path id="dbB40K247Blade" class="db-es-contact-blade ${k247On ? 'closed' : 'open'}" d="${b7}"/>
        <path id="dbB40K248Blade" class="db-es-contact-blade ${k248On ? 'closed' : 'open'}" d="${b8}"/>
      `;
    }
    if (blatt === 41) {
      // Sheet 41 (Heater Power Loads):
      // 1Q41.1, 1F41.1, 1F41.2, 1F41.3 all close immediately when Power Available is ON.
      // 1K39.1 closes when 1B39.1 closes -> energizes Room Heater 1E41.1 (3 kW).
      // 1K39.2 closes after 5 s timer 1K39.3 -> energizes Fan Room Heater 1M41.1 (0.12 kW).
      // 1E41.3 Cabin Heater (2 kW) is fed directly through 1F41.3.
      const pwr = snap.powerRequested && !snap.powerRequestOff;
      const k391On = pwr && snap.roomThermostat;
      const k392On = k391On && snap.roomFanTimerDone;
      const tankOn = pwr && snap.oilTemp < 25;
      const blade = (x: number, y0: number, y1: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} ${y0} V${y1}` : `M${x} ${y1} L${x - 9} ${y0 - 1}`}"/>`;
      return `
        <g filter="url(#dbHardGlow)">
          <!-- Supply rails 1L1-Aux / 1L2-Aux -->
          <path id="dbB41TopRails" class="db-es-flow live" d="M120 59 H1037 M120 83 H1061"/>
          <!-- All breakers 1Q41.1, 1F41.1, 1F41.2, 1F41.3 closed -> live down to contactors (y=418) and full 1E41.3 Cabin Heater -->
          <path id="dbB41BreakersFeed" class="db-es-flow live" d="M330 59 V418 M353 83 V346 H377 V250 H412 V370 H353 V418 M565 59 V418 M589 83 V418 M801 59 V418 M825 83 V418"/>
          <!-- 1F41.3 -> 1E41.3 Cabin Heater (directly energized on Power Available) -->
          <path id="dbB41CabinHtrFlow" class="db-es-flow live" d="M1037 59 V657 H1061 V83"/>
          <!-- 1K39.1 -> 1E41.1 Room Heater 3 kW (energized when 1B39.1 closes) -->
          <path id="dbB41RoomHtrFlow" class="db-es-flow ${k391On ? 'live' : 'dead'}" d="M565 429 V657 H589 V429"/>
          <!-- 1K39.2 -> 1M41.1 Fan Room Heater 0.12 kW (energized after 5 s timer 1K39.3) -->
          <path id="dbB41FanFlow" class="db-es-flow ${k392On ? 'live' : 'dead'}" d="M330 429 V613 M353 429 V573 H377 V613"/>
          <circle id="dbB41FanRing" class="db-es-flow ${k392On ? 'live' : 'dead'}" cx="353.5" cy="633" r="21"/>
          <!-- 1K38.1 -> 1E41.2 Tank Heater 3 kW -->
          <path id="dbB41TankHtrFlow" class="db-es-flow ${tankOn ? 'live' : 'dead'}" d="M801 429 V657 H825 V429"/>
        </g>
        ${blade(330, 286, 297, pwr, 'dbB41Q411P1')}
        ${blade(353, 286, 297, pwr, 'dbB41Q411P2')}
        ${blade(377, 286, 297, pwr, 'dbB41Q411P3')}
        ${blade(565, 286, 297, pwr, 'dbB41F411P1')}
        ${blade(589, 286, 297, pwr, 'dbB41F411P2')}
        ${blade(801, 286, 297, pwr, 'dbB41F412P1')}
        ${blade(825, 286, 297, pwr, 'dbB41F412P2')}
        ${blade(1037, 286, 297, pwr, 'dbB41F413P1')}
        ${blade(1061, 286, 297, pwr, 'dbB41F413P2')}
        ${blade(330, 418, 429, k392On, 'dbB41K392P1')}
        ${blade(353, 418, 429, k392On, 'dbB41K392P2')}
        ${blade(565, 418, 429, k391On, 'dbB41K391P1')}
        ${blade(589, 418, 429, k391On, 'dbB41K391P2')}
        ${blade(801, 418, 429, tankOn, 'dbB41K381P1')}
        ${blade(825, 418, 429, tankOn, 'dbB41K381P2')}
      `;
    }
    return '';
  }

  function renderSheetDetail(blatt: number, snap: LiveCraneSnapshot): void {
    if (!detailGroup) return;
    setDetailHtml(buildSheetDetailHtml(blatt, snap));
  }

  function renderLive(): void {
    if (panel!.classList.contains('hidden')) return;
    const spec = getActiveSpec();
    const snap = readLiveSnapshot();
    const hasCustomRails = spec.blatt === 2 || spec.blatt === 3 || spec.blatt === 5 || spec.blatt === 7 || spec.blatt === 8 || spec.blatt === 9 || spec.blatt === 10 || spec.blatt === 12 || spec.blatt === 13 || spec.blatt === 15 || spec.blatt === 18 || spec.blatt === 19 || spec.blatt === 21 || spec.blatt === 22 || spec.blatt === 24 || spec.blatt === 26 || spec.blatt === 28 || spec.blatt === 29 || spec.blatt === 30 || spec.blatt === 31 || spec.blatt === 32 || spec.blatt === 37 || spec.blatt === 38 || spec.blatt === 39 || spec.blatt === 40 || spec.blatt === 41 || spec.blatt === 58;
    const live = snap.powerRequested && spec.railEnergized(snap);
    if (topRail) {
      topRail.style.display = hasCustomRails || !snap.powerRequested ? 'none' : '';
      topRail.classList.toggle('live', live);
      topRail.classList.toggle('dead', snap.powerRequested && !live);
    }
    if (botRail) {
      botRail.style.display = hasCustomRails || !snap.powerRequested ? 'none' : '';
      botRail.classList.toggle('live', live);
      botRail.classList.toggle('dead', snap.powerRequested && !live);
    }
    renderSheetDetail(spec.blatt, snap);
    if (gridEl) {
      const cards = spec.cards(snap);
      gridEl.innerHTML = cards
        .map(
          (c) =>
            `<div class="db-safety-live-card"><b>${c.label}</b><span class="hard-card-${c.state}">${c.value}</span></div>`
        )
        .join('');
    }
  }

  function selectSheet(blatt: number): void {
    activeSheetByGroup[activeGroup] = blatt;
    const spec = getActiveSpec();
    if (titleEl) titleEl.textContent = `${spec.title} · OEM DRAWING 824-0700-141 (4)`;
    if (metaEl) metaEl.textContent = spec.voltage;
    if (imgEl) {
      imgEl.src = `assets/images/hard-sheets/blatt-${String(spec.blatt).padStart(2, '0')}.png`;
      imgEl.alt = `NMF OEM Sheet ${spec.blatt} — ${spec.title}`;
      imgEl.style.display = 'block';
      imgEl.style.visibility = 'visible';
      imgEl.style.opacity = '1';
    }
    if (refEl) {
      refEl.innerHTML = `<b>English reference (Blatt ${spec.blatt} / 62):</b> ${spec.englishRef}`;
    }
    subtabsEl?.querySelectorAll<HTMLButtonElement>('[data-hard-blatt]').forEach((btn) => {
      const on = Number(btn.dataset.hardBlatt) === spec.blatt;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    renderLive();
  }

  function showGroup(groupKey: HardSheetGroupKey): void {
    if (!(groupKey in HARD_SHEET_GROUPS)) return;
    activeGroup = groupKey;
    const group = HARD_SHEET_GROUPS[groupKey];
    if (subtabsEl) {
      subtabsEl.innerHTML = group.sheets
        .map(
          (s) =>
            `<button type="button" role="tab" data-hard-blatt="${s.blatt}">${s.shortLabel}</button>`
        )
        .join('');
      subtabsEl.querySelectorAll<HTMLButtonElement>('[data-hard-blatt]').forEach((btn) => {
        btn.addEventListener('click', () => selectSheet(Number(btn.dataset.hardBlatt)));
      });
    }
    selectSheet(activeSheetByGroup[groupKey]);
  }

  window.__nmfShowHardSheetGroup = showGroup;
  showGroup(activeGroup);
  window.setInterval(renderLive, 100);
}
