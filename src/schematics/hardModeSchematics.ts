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
  ready: boolean;
  highSpeed: boolean;
  loadT: number;
  radiusM: number;
  luffDeg: number;
  oilTemp: number;
  hoistMoving: boolean;
  jibMoving: boolean;
  slewMoving: boolean;
  overload: boolean;
  floodLight: boolean;
  cabinLight: boolean;
  jibWarn: boolean;
  wiper: boolean;
  horn: boolean;
  brakeActive: boolean;
  loadStep45: boolean;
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
    title: 'POWER SUPPLY, OIL COOLERS & CONTACTOR COILS · BLATT 2, 3, 5',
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
        railEnergized: (c) => !c.estop,
        englishRef:
          '1T3.1 = Control transformer (230 V AC contactors 1L1/1L2-1T3; 28 V AC valves 2L1/2L2-1T3) · 1A3.1 = PLC/Relays 24 VDC · 1A3.2 = Feed/CT · 1A3.3 = Analog/Encoders · 1A3.4 = Cabin lamps.',
        cards: (c) => [
          { label: '1T3.1 (230 V AC)', value: 'LIVE · CONTACTOR RAIL', state: 'ok' },
          { label: '1T3.1 (28 V AC)', value: 'LIVE · VALVE RECTIFIER', state: 'ok' },
          { label: '1A3.1 (+24 VDC PLC)', value: '24.0 V · HEALTHY', state: 'ok' },
          { label: '1A3.3 (+24 VDC ANALOG)', value: '24.0 V · ENCODERS/LOAD', state: 'ok' },
          { label: '1A3.4 (+24 VDC CABIN)', value: c.craneOn ? '24.0 V · ACTIVE' : '24.0 V · STANDBY', state: 'ok' },
        ],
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
          { label: 'U1 HEELING (1A7.1)', value: '0.0° (0.0 V)', state: 'ok' },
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
        cards: (c) => [
          { label: 'I0.0.3.1.0 BRAKE SLEW', value: c.slewMoving ? 'RELEASED' : 'APPLIED', state: c.slewMoving ? 'ok' : 'idle' },
          { label: 'I0.0.3.1.1/2 BRAKE 2', value: c.hoistMoving || c.jibMoving ? 'RELEASED' : 'APPLIED', state: c.hoistMoving || c.jibMoving ? 'ok' : 'idle' },
          { label: 'I0.0.3.1.3/4 BRIDGES', value: 'NORMAL (OFF)', state: 'ok' },
          { label: 'I0.0.3.1.5 GEAR COOLER', value: c.powered ? 'RUNNING' : 'STOPPED', state: c.powered ? 'ok' : 'idle' },
        ],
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
          { label: '1K5.5 → I0.0.4.0.6', value: c.powerRequested ? '1 · POWER AVAILABLE' : '0 · OPEN', state: c.powerRequested ? 'ok' : 'idle' },
          { label: '1K5.6 → I0.0.4.0.7', value: c.powerRequested ? '1 · READY FOR START' : '0 · OPEN', state: c.powerRequested ? 'ok' : 'idle' },
          { label: 'CONTROLLER: POWER', value: c.powerRequested ? 'LIT (1K5.5 ON)' : 'OFF', state: c.powerRequested ? 'ok' : 'idle' },
          { label: 'CONTROLLER: START REL', value: c.powerRequested ? 'LIT (1K5.6 ON)' : 'OFF', state: c.powerRequested ? 'ok' : 'idle' },
          { label: 'HW1–HW6 HOIST LIMITS', value: `RADIUS ${c.radiusM.toFixed(1)} m`, state: 'ok' },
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
          { label: '3S18.1 HOIST DIR', value: c.hoistMoving ? 'ACTIVE' : 'NEUTRAL', state: c.hoistMoving ? 'ok' : 'idle' },
          { label: '3S18.3 0–35t FAST', value: c.highSpeed ? '1 · HIGH SPEED' : '0 · LOW SPEED', state: c.highSpeed ? 'ok' : 'idle' },
          { label: '3S18.4 0=40t / 1=45t', value: c.powerRequested && c.loadStep45 ? '1 · 45 t (CLOSED)' : '0 · 40 t (OPEN)', state: c.powerRequested && c.loadStep45 ? 'ok' : 'idle' },
          { label: 'I0.0.5.0.6 START PERM', value: c.powerRequested ? '1 · PERMITTED' : '0 · POWER REQ OFF', state: c.powerRequested ? 'ok' : 'warn' },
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
          { label: '2S19.1 JIB CMD', value: c.jibMoving ? 'ACTIVE' : 'NEUTRAL', state: c.jibMoving ? 'ok' : 'idle' },
          { label: '2S19.2 SLEW CMD', value: c.slewMoving ? 'ACTIVE' : 'NEUTRAL', state: c.slewMoving ? 'ok' : 'idle' },
          { label: 'I0.0.5.1.5 PARK (WW0)', value: c.luffDeg <= 0.5 ? '1 · PARKED (0°)' : '0 · OPERATING', state: c.luffDeg <= 0.5 ? 'warn' : 'ok' },
          { label: '1A36.1 PILOT CARD', value: c.fault ? 'FAULT ACTIVE' : 'HEALTHY', state: c.fault ? 'trip' : 'ok' },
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
          { label: '3.4/4.4/5.4 FEED PRESS', value: c.powered ? '1 · PRESSURIZED' : '0 · MOTOR OFF', state: c.powered ? 'ok' : 'idle' },
          { label: '3.5 PRESS 45 t', value: c.loadT > 40 ? 'ACTIVE (>40 t)' : 'NORMAL', state: c.loadT > 40 ? 'warn' : 'ok' },
          { label: '3.6 PRESS 0–40 t', value: c.loadT > 0 && c.loadT <= 40 ? 'ACTIVE' : 'STANDBY', state: 'ok' },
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
        cards: (c) => [
          { label: '1K5.1 / 1K5.2 AUX', value: c.powered && c.oilTemp >= 40 ? 'CLOSED (RUNNING)' : 'OPEN (STANDBY)', state: c.powered && c.oilTemp >= 40 ? 'ok' : 'idle' },
          { label: 'I1.1.0.1.0 FEEDBACK', value: c.powered && c.oilTemp >= 40 ? '1 · COOLING' : '0 · IDLE', state: c.powered && c.oilTemp >= 40 ? 'ok' : 'idle' },
          { label: 'HYDRAULIC OIL TEMP', value: `${c.oilTemp.toFixed(0)} °C`, state: c.oilTemp >= 85 ? 'trip' : 'ok' },
        ],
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
        cards: (c) => [
          { label: '2H28.1 READY LAMP', value: c.ready ? 'LIT' : 'OFF', state: c.ready ? 'ok' : 'idle' },
          { label: '2H28.2 FAILURE LAMP', value: c.fault || c.estop ? 'LIT (ALARM)' : 'OFF', state: c.fault || c.estop ? 'trip' : 'ok' },
          { label: '2H28.4 OVERLOAD LAMP', value: c.overload ? 'LIT (OVERLOAD)' : 'OFF', state: c.overload ? 'trip' : 'ok' },
          { label: '2H28.6/7 START PERM', value: c.powerRequested ? 'PERMISSION GRANTED' : 'WAITING PERMISSION', state: c.powerRequested ? 'ok' : 'warn' },
        ],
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
          { label: '3H29.3 0–35t FAST', value: c.highSpeed ? 'LIT' : 'OFF', state: c.highSpeed ? 'ok' : 'idle' },
          { label: '3H29.4 LOADSTEP 40t', value: c.radiusM > 26.5 || c.radiusM < 4.0 ? 'LIT (40 t ZONE)' : 'OFF', state: c.radiusM > 26.5 || c.radiusM < 4.0 ? 'warn' : 'idle' },
          { label: '3H29.5 LOADSTEP 45t', value: c.radiusM >= 4.0 && c.radiusM <= 26.5 ? 'LIT (45 t ZONE)' : 'OFF', state: c.radiusM >= 4.0 && c.radiusM <= 26.5 ? 'ok' : 'idle' },
          { label: '1H29.1/2 PULSE LAMPS', value: c.hoistMoving || c.jibMoving ? 'BLINKING' : 'STEADY', state: 'ok' },
        ],
      },
      {
        blatt: 30,
        shortLabel: 'BLATT 30 · HORN & CT',
        title: 'HORN, ISOLATION ALARM & TRANSDUCER BLOCK · SHEET 30',
        voltage: '24 VDC (+1A3_2 / +1A3_4) · 3S30.1 · 2H30.1–.2 · 1A30.1',
        railEnergized: () => true,
        englishRef:
          '3S30.1 = Horn pushbutton → 2H30.1 Signalhorn · 2H30.2 = Isolation Failure lamp (from 1A32.1) · 1H30.3 = Heeling 5° lamp (from 1K29.1) · 1A30.1 = Current transducer block (from CT 1T1).',
        cards: (c) => [
          { label: '1H30.4 HORN (3S30.1)', value: c.powerRequested && c.horn ? 'SOUNDING (24 VDC)' : c.powerRequested ? 'READY (24 VDC)' : 'OFF', state: c.powerRequested && c.horn ? 'warn' : c.powerRequested ? 'ok' : 'idle' },
          { label: '2H30.2 ISOLATION FAIL', value: 'OFF (HEALTHY)', state: 'ok' },
          { label: '1H30.3 HEEL 5°', value: 'OFF (0.0°)', state: 'ok' },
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
        railEnergized: (c) => !c.powered,
        englishRef:
          'Raumthermostat = Room thermostat (1B39.1) · Heizung Schrank = Switchboard heater (1R39.1) · Heizung Hauptmotor = Main motor anti-condensation heater (1R39.2, interlocked via 1K5.7 NC 21–22).',
        cards: (c) => [
          { label: '1K5.7 NC (21–22)', value: c.powered ? 'OPEN (CUT BY 1K5.7)' : 'CLOSED (MOTOR STOPPED)', state: c.powered ? 'idle' : 'ok' },
          { label: '1R39.1 MAIN MOTOR HTR', value: c.powerRequested && !c.powered ? 'ENERGIZED (ON)' : 'OFF (OPEN)', state: c.powerRequested && !c.powered ? 'ok' : 'idle' },
          { label: '1R39.2 SWITCHBOARD HTR', value: c.powerRequested && !c.powered ? 'ENERGIZED (ON)' : 'OFF (OPEN)', state: c.powerRequested && !c.powered ? 'ok' : 'idle' },
          { label: '1H39.2 HEATERS LAMP', value: c.powerRequested && !c.powered ? 'LIT (24V)' : 'OFF', state: c.powerRequested && !c.powered ? 'ok' : 'idle' },
        ],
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
        railEnergized: (c) => !c.powered,
        englishRef:
          '1M41.1 = Room heater fan (0.12 kW, 1Q41.1) · 1E41.1 = Room heater (3 kW, 1F41.1) · 1E41.2 = Tank heater (3 kW, 1F41.2) · 1E41.3 = Cabin heater (2 kW, 1F41.3).',
        cards: (c) => [
          { label: '1M41.1 HEATER FAN', value: '0.12 kW · 1Q41.1 OK', state: 'ok' },
          { label: '1E41.1 ROOM HEATER', value: '3 kW · AUTO', state: 'ok' },
          { label: '1E41.2 TANK HEATER', value: c.oilTemp < 25 ? '3 kW · HEATING' : '3 kW · STANDBY', state: 'ok' },
          { label: '1E41.3 CABIN HEATER', value: '2 kW · READY', state: 'ok' },
        ],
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
      a?: number;
      oil?: number;
      c?: { m: number } | null;
      v?: { l: number; s: number; h: number };
      floodLight?: boolean;
      cabinLight?: boolean;
      jibWarn?: boolean;
      wiper?: boolean;
      horn?: boolean;
      brakeActive?: boolean;
      loadStep45?: boolean;
    };
  }).S;
  const sm = window.getSafetyModel?.();
  const a = S?.a ?? 55;
  const r = 2.2 + 27.8 * Math.cos((a * Math.PI) / 180);
  const loadT = S?.c?.m ?? 0;
  const swl = r >= 3.98 && r <= 26.52 ? 45 : 40;
  const powered = Boolean(S?.power);
  const starting = Boolean(S?.power && (S?.start ?? 0) > 0);
  const estop = Boolean(S?.es);
  const fault = sm?.fault ?? null;
  const latched = sm ? Boolean(sm.latched) : true;
  const craneOn = sm ? Boolean(sm.craneOn) : false;
  const powerRequested = sm ? Boolean(sm.powerRequested) : false;
  const ready = !fault && !estop && !latched && craneOn && powerRequested;
  return {
    powered,
    starting,
    estop,
    fault,
    latched,
    craneOn,
    powerRequested,
    ready,
    highSpeed: S?.hs ?? true,
    loadT,
    radiusM: r,
    luffDeg: a,
    oilTemp: S?.oil ?? 38,
    hoistMoving: Math.abs(S?.v?.h ?? 0) > 0.01,
    jibMoving: Math.abs(S?.v?.l ?? 0) > 0.01,
    slewMoving: Math.abs(S?.v?.s ?? 0) > 0.01,
    overload: loadT > swl,
    floodLight: Boolean(S?.floodLight),
    cabinLight: Boolean(S?.cabinLight),
    jibWarn: Boolean(S?.jibWarn),
    wiper: Boolean(S?.wiper),
    horn: Boolean(S?.horn),
    brakeActive: Boolean(S?.brakeActive),
    loadStep45: S?.loadStep45 ?? true,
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
    if (!snap.powerRequested) {
      return '';
    }
    const k86On = snap.powerRequested && !snap.estop && !snap.fault;
    const motorActive = snap.powered && !snap.estop && !snap.fault;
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
    const floodLampGlow = (id: string, cx: number, cy: number, on: boolean) => `
      <g id="${id}" class="db-es-lamp-glow ${on ? 'live' : 'off'}">
        <path d="M${cx} ${cy - 7.5} L${cx + 75} ${cy - 37.5} A64 64 0 0 1 ${cx + 75} ${cy + 37.5} L${cx} ${cy + 7.5} Z" fill="url(#dbHardLampBeam)"/>
        <circle cx="${cx}" cy="${cy}" r="42" fill="url(#dbHardLampAura)"/>
        <g filter="url(#dbHardLampGlow)">
          <circle class="db-es-lamp-core" cx="${cx}" cy="${cy}" r="8.5"/>
          <path class="db-es-lamp-rays" d="M${cx} ${cy - 14.5} V${cy - 21.5} M${cx} ${cy + 14.5} V${cy + 21.5} M${cx + 15} ${cy} H${cx + 22} M${cx + 10.5} ${cy - 10.5} L${cx + 15.5} ${cy - 15.5} M${cx + 10.5} ${cy + 10.5} L${cx + 15.5} ${cy + 15.5} M${cx - 10.5} ${cy - 10.5} L${cx - 15} ${cy - 15} M${cx - 10.5} ${cy + 10.5} L${cx - 15} ${cy + 15}"/>
        </g>
      </g>`;

    if (blatt === 2) {
      // Sheet 2: 440 V L1/L2/L3 -> 1Q2.1/2/3 (close on powerGranted, feed down to 1K5.1/2/3 line side) -> 1K5.1/2/3 (close on motorActive -> cooler motors)
      const qOn = snap.powerRequested;
      const kOn = motorActive;
      const blade = (x: number, y0: number, y1: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} ${y0} V${y1}` : `M${x} ${y1} L${x - 8} ${y0 - 1}`}"/>`;
      const feeders: Array<{ tag: string; xs: [number, number, number] }> = [
        { tag: '1', xs: [259, 282, 306] },
        { tag: '2', xs: [507, 530, 554] },
        { tag: '3', xs: [742, 766, 790] },
      ];
      const railsY = [59, 83, 107];
      const upperPaths = feeders
        .map((f) =>
          f.xs
            .map((x, idx) => `M${x} ${railsY[idx]} V202 M${x} 210 V334`)
            .join(' ')
        )
        .join(' ');
      const lowerPaths = feeders
        .map((f) => f.xs.map((x) => `M${x} 345 V528`).join(' '))
        .join(' ');
      const qBlades = feeders
        .flatMap((f) =>
          f.xs.map((x, idx) => blade(x, 202, 210, qOn, `dbB2Q2${f.tag}P${idx + 1}`))
        )
        .join('');
      const kBlades = feeders
        .flatMap((f) =>
          f.xs.map((x, idx) => blade(x, 334, 345, kOn, `dbB2K5${f.tag}P${idx + 1}`))
        )
        .join('');
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB2Rails" class="db-es-flow live" d="M120 59 H1270 M120 83 H1270 M120 107 H790"/>
          <path id="dbB2UpperFlow" class="db-es-flow ${qOn ? 'live' : 'dead'}" d="${upperPaths}"/>
          <path id="dbB2MotorFlow" class="db-es-flow ${kOn ? 'live' : 'dead'}" d="${lowerPaths}"/>
        </g>
        ${qBlades}
        ${kBlades}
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
    if (blatt === 15) {
      // Sheet 15: +1A3_1 (y=59) -> 1K5.5 (x=1073) -> I0.0.4.0.6 (y=501) and 1K5.6 (x=1190->1226) -> I0.0.4.0.7 (y=501)
      const on = snap.powerRequested;
      const cls = on ? 'live' : 'dead';
      const bCls = on ? 'closed' : 'open';
      const b5 = on ? 'M1073 262 V274' : 'M1073 274 L1060 262';
      const b6 = on ? 'M1226 262 V274' : 'M1226 274 L1213 262';
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB15TopRail" class="db-es-flow live" d="M120 59 H1270"/>
          <path id="dbB15K55Feed" class="db-es-flow live" d="M1073 59 V262"/>
          <path id="dbB15K56Feed" class="db-es-flow live" d="M1190 59 V107 H1226 V262"/>
          <path id="dbB15K55Out" class="db-es-flow ${cls}" d="M1073 274 V501"/>
          <path id="dbB15K56Out" class="db-es-flow ${cls}" d="M1226 274 V501"/>
        </g>
        <path id="dbB15K55Blade" class="db-es-contact-blade ${bCls}" d="${b5}"/>
        <path id="dbB15K56Blade" class="db-es-contact-blade ${bCls}" d="${b6}"/>
        <circle id="dbB15Term5" class="db-es-terminal ${cls}" cx="1073" cy="501" r="5.5"/>
        <circle id="dbB15Term6" class="db-es-terminal ${cls}" cx="1226" cy="501" r="5.5"/>
      `;
    }
    if (blatt === 18) {
      // Sheet 18: +1A3_1 (y=59) -> 1X5:5 -> 3X1:5 -> bus (y=238) -> 3S18.3 (x=613, 0-35t Fast -> I0.0.5.0.3) & 3S18.4 (x=766, 0=40t / 1=45t -> I0.0.5.0.4)
      const isFast = snap.highSpeed;
      const is45t = snap.loadStep45;
      const fCls = isFast ? 'live' : 'dead';
      const lCls = is45t ? 'live' : 'dead';
      const b3 = isFast ? 'M613 286 V297' : 'M613 297 L603 285';
      const b4 = is45t ? 'M766 286 V297' : 'M766 297 L756 285';
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB18Rails" class="db-es-flow live" d="M112 59 H1270 M112 83 H1270"/>
          <path id="dbB18S184Feed" class="db-es-flow live" d="M188 59 V107 H153 V238 H766 V286 M613 238 V286"/>
          <path id="dbB18S183Out" class="db-es-flow ${fCls}" d="M613 297 V501"/>
          <path id="dbB18S184Out" class="db-es-flow ${lCls}" d="M766 297 V501"/>
        </g>
        <path id="dbB18S183Blade" class="db-es-contact-blade ${isFast ? 'closed' : 'open'}" d="${b3}"/>
        <path id="dbB18S184Blade" class="db-es-contact-blade ${is45t ? 'closed' : 'open'}" d="${b4}"/>
        <circle id="dbB18I03Term" class="db-es-terminal ${fCls}" cx="613" cy="501" r="5.5"/>
        <circle id="dbB18I04Term" class="db-es-terminal ${lCls}" cx="766" cy="501" r="5.5"/>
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
    if (blatt === 30) {
      // Sheet 30: +1A3_2 / -1A3_2 -> 1A30.1 Einspeiseblock / Wandlerblock (terminals 1, 2) & 1T1_k / 1T1_l (terminals 11, 12) + 1A3_4 rails + 3S30.1 -> 1H30.4 Signalhorn
      const hornOn = snap.horn;
      const bladeD = hornOn ? 'M790 262 V274' : 'M790 274 L781 261';
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB30WandlerSupply" class="db-es-flow live" d="M112 59 H1120 V298 M112 83 H1049 V298"/>
          <path id="dbB30WandlerCt" class="db-es-flow live" d="M950 573 H1049 V442 M950 597 H1120 V442"/>
          <path id="dbB30LampRails" class="db-es-flow live" d="M112 107 H790 M112 597 H790"/>
          <path id="dbB30S301Feed" class="db-es-flow live" d="M790 107 V262"/>
          <path id="dbB30HornFlow" class="db-es-flow ${hornOn ? 'live' : 'dead'}" d="M790 274 V511 M790 528 V597"/>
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
      // Sheet 37: 2L1-Aux (y=215) -> 1K38.4 (13-14/23-24) -> 1E37.1 Jib Floodlight (x=341, y=441.5) -> 1K38.4 (33-34/43-44) -> 2L2-Aux (y=657)
      const flOn = snap.floodLight;
      const blade = (x: number, y0: number, y1: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} ${y0} V${y1}` : `M${x} ${y1} L${x - 9} ${y0 - 1}`}"/>`;
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB37AuxRails" class="db-es-flow live" d="M82 59 H1270 M129 83 H1270 M212 215 H1270 M259 657 H1270"/>
          <path id="dbB37Feed" class="db-es-flow live" d="M341 215 V262 M448 215 V262"/>
          <path id="dbB37FloodFlow" class="db-es-flow ${flOn ? 'live' : 'dead'}" d="M341 272 V597 M341 607 V657 M448 272 V356 M448 515 V597 M448 607 V657"/>
        </g>
        ${floodLampGlow('dbB37LampGlow', 341, 441.5, flOn)}
        ${blade(341, 262, 272, flOn, 'dbB37K384A')}
        ${blade(448, 262, 272, flOn, 'dbB37K384B')}
        ${blade(341, 597, 607, flOn, 'dbB37K384C')}
        ${blade(448, 597, 607, flOn, 'dbB37K384D')}
      `;
    }
    if (blatt === 38) {
      // Sheet 38: 2L1-Aux (y=155) -> 3S38.1 (x=707 -> 1K38.2), 3S38.2 (x=825 -> 1K38.3), 3S38.3 (x=943 -> 1K38.4 Floodlight) -> 2L2-Aux (y=657)
      const flOn = snap.floodLight;
      const cabOn = snap.cabinLight;
      const warnOn = snap.jibWarn;
      const blade = (x: number, y0: number, y1: number, closed: boolean, id: string) =>
        `<path id="${id}" class="db-es-contact-blade ${closed ? 'closed' : 'open'}" d="${closed ? `M${x} ${y0} V${y1}` : `M${x} ${y1} L${x - 9} ${y0 - 1}`}"/>`;
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB38AuxRails" class="db-es-flow live" d="M120 59 H1270 M120 83 H1270 M565 155 H1179 M565 657 H1179"/>
          <path id="dbB38SwBus" class="db-es-flow live" d="M707 155 V358 M707 274 H943 V358 M825 274 V358"/>
          <path id="dbB38K382Flow" class="db-es-flow ${warnOn ? 'live' : 'dead'}" d="M707 369 V597 M707 609 V657 M1179 155 V214 M1179 226 V585 M1179 596 V657"/>
          <path id="dbB38K383Flow" class="db-es-flow ${cabOn ? 'live' : 'dead'}" d="M825 369 V597 M825 609 V657 M1061 155 V214 M1061 226 V585 M1061 596 V657"/>
          <path id="dbB38K384Flow" class="db-es-flow ${flOn ? 'live' : 'dead'}" d="M943 369 V597 M943 609 V657"/>
        </g>
        ${floodLampGlow('dbB38CabinLampGlow', 1061, 417.5, cabOn)}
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
      // Sheet 39: 1L1/1L2-Aux -> 1F39.1 -> upper rail (y=131) -> 1K5.7 NC (21-22, x=554) -> 1R39.1 (x=554), 1R39.2 (x=672), 1H39.2 (x=790) -> return (y=621)
      const heatersOn = !motorActive; // 1K5.7 NC closes when main motor is stopped, opens when 1K5.7 activates
      const hCls = heatersOn ? 'live' : 'dead';
      const bladeD = heatersOn ? 'M554 203 V213' : 'M554 213 L544 202';
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB39TopRail" class="db-es-flow live" d="M120 59 H1270 M120 83 H1270"/>
          <path id="dbB39Feed" class="db-es-flow live" d="M318 131 H1096 M554 131 V203"/>
          <path id="dbB39HeaterFlow" class="db-es-flow ${hCls}" d="M554 213 V621 M554 250 H672 V621 M672 250 H790 V621 M224 621 H790"/>
        </g>
        <path id="dbB39K57NcBlade" class="db-es-contact-blade ${heatersOn ? 'closed' : 'open'}" d="${bladeD}"/>
      `;
    }
    if (blatt === 40) {
      // Sheet 40: SR6/SR7 -> 1E40.1 (x=719, y=310) & 1E40.2 (x=837, y=310) Crane Floodlights; 1K24.7 (x=1061 -> SR14/15) & 1K24.8 (x=1226 -> SR16/17)
      const craneFloodOn = snap.powerRequested;
      const k247On = snap.powerRequested;
      const k248On = motorActive;
      const b7 = k247On ? 'M1061 346 V358' : 'M1061 358 L1051 345';
      const b8 = k248On ? 'M1226 346 V358' : 'M1226 358 L1216 345';
      return `
        <g filter="url(#dbHardGlow)">
          <path id="dbB40TopRail" class="db-es-flow live" d="M120 59 H1270 M120 83 H1270"/>
          <path id="dbB40FloodFlow" class="db-es-flow ${craneFloodOn ? 'live' : 'dead'}" d="M636 515 V250 H837 V370 H695 V515 M719 250 V370"/>
          <path id="dbB40K247Flow" class="db-es-flow ${k247On ? 'live' : 'dead'}" d="M1061 515 V358 M1061 346 V298 H1120 V515"/>
          <path id="dbB40K248Flow" class="db-es-flow ${k248On ? 'live' : 'dead'}" d="M1226 515 V358 M1226 346 V298 H1285 V515"/>
        </g>
        ${floodLampGlow('dbB40Lamp1Glow', 719, 310, craneFloodOn)}
        ${floodLampGlow('dbB40Lamp2Glow', 837, 310, craneFloodOn)}
        <path id="dbB40K247Blade" class="db-es-contact-blade ${k247On ? 'closed' : 'open'}" d="${b7}"/>
        <path id="dbB40K248Blade" class="db-es-contact-blade ${k248On ? 'closed' : 'open'}" d="${b8}"/>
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
    const hasCustomRails = spec.blatt === 2 || spec.blatt === 5 || spec.blatt === 7 || spec.blatt === 8 || spec.blatt === 9 || spec.blatt === 10 || spec.blatt === 15 || spec.blatt === 18 || spec.blatt === 24 || spec.blatt === 26 || spec.blatt === 30 || spec.blatt === 31 || spec.blatt === 32 || spec.blatt === 37 || spec.blatt === 38 || spec.blatt === 39 || spec.blatt === 40;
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
