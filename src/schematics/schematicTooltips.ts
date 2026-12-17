import { computePosition, flip, offset, shift } from '@floating-ui/dom';
import type { SchematicDeviceInfo } from '../types/simulator';

const DEVICE_CATALOG: Record<string, SchematicDeviceInfo> = {
  'estop-panel': {
    id: 'estop-panel',
    tag: '2S4.1',
    title: 'Control Panel Emergency Stop (NC)',
    sheet: 'Sheet 4 / 62',
    voltage: '230 V AC / 60 Hz',
    role: 'Normally-closed series contact in cabin control console feeding safety relay 1A4.1 (S12/S22).',
    check: 'Verify continuity across NC terminals with mushroom head released; opens immediately on press.',
  },
  'estop-ladder': {
    id: 'estop-ladder',
    tag: '1S4.2',
    title: 'Access Ladder Emergency Stop (NC)',
    sheet: 'Sheet 4 / 62',
    voltage: '230 V AC / 60 Hz',
    role: 'Series NC emergency stop located at crane access ladder.',
    check: 'Inspect weatherproof housing for moisture ingress and verify closed contact resistance < 1 Ω.',
  },
  'estop-board': {
    id: 'estop-board',
    tag: '1S4.3',
    title: 'Switchboard Emergency Stop (NC)',
    sheet: 'Sheet 4 / 62',
    voltage: '230 V AC / 60 Hz',
    role: 'Series NC emergency stop mounted on main switchboard cabinet.',
    check: 'Confirm latching mechanism resets cleanly and restores 230 V AC to DOLD relay inputs.',
  },
  'estop-deck': {
    id: 'estop-deck',
    tag: 'SR8 / SR9 · 1K4.1',
    title: 'Deck Emergency Stop Slip-Ring Branch',
    sheet: 'Sheet 4 / 62',
    voltage: '230 V AC / 60 Hz',
    role: 'Deck E-stop feeds coil 1K4.1 through slip rings SR8/SR9; auxiliary NO contact 13–14 feeds DOLD S33.',
    check: 'Check slip-ring brush contact on SR8/SR9 and confirm 1K4.1 coil energizes before reset.',
  },
  alarmStop: {
    id: 'alarmStop',
    tag: '1S36.1',
    title: 'Alarm Stop Pushbutton',
    sheet: 'Sheet 36 / 62',
    voltage: '24 V DC (+1A3.1)',
    role: 'Feeds terminals 68 / 51 on Fault Indication Card 1A36.1 (NMF No. 1810 PR 018) to silence/acknowledge alarms.',
    check: 'Verify 24 V DC supply on terminal 75/76 and momentary closure across 13–14.',
  },
  cooler1: {
    id: 'cooler1',
    tag: '1Q2.1',
    title: 'Oil Cooler 1 Protective Switch',
    sheet: 'Sheet 36 / 62 (Ref 2.2B)',
    voltage: '24 V DC',
    role: 'Thermal/overload trip contact 21–22 wired to 1A36.1 terminal 52.',
    check: 'Inspect cooler 1 motor starter and thermal overload setting if alarm latches.',
  },
  cooler2: {
    id: 'cooler2',
    tag: '1Q2.2',
    title: 'Oil Cooler 2 Protective Switch',
    sheet: 'Sheet 36 / 62 (Ref 2.3B)',
    voltage: '24 V DC',
    role: 'Thermal/overload trip contact 21–22 wired to 1A36.1 terminal 53.',
    check: 'Verify fan rotation, motor current balance, and overload contact 21–22.',
  },
  gearCooler: {
    id: 'gearCooler',
    tag: '1Q2.3',
    title: 'Gear Oil Cooler Protective Switch',
    sheet: 'Sheet 36 / 62 (Ref 2.5B)',
    voltage: '24 V DC',
    role: 'Gearbox oil cooler trip contact 21–22 wired to 1A36.1 terminal 54.',
    check: 'Check gearbox cooler pump/fan motor protection and verify oil flow.',
  },
  eMotor: {
    id: 'eMotor',
    tag: '1A25.1 · Q1.1.2.0.4',
    title: 'Electric Motor Fault Output',
    sheet: 'Sheet 36 / 62 (Ref 25.3C)',
    voltage: '24 V DC PLC DO',
    role: 'PLC digital output .4 driving terminal 55 on card 1A36.1 for main 185 kW motor fault.',
    check: 'Inspect main motor thermistor, overload relay, and star-delta contactors 1K8.1–1K8.3.',
  },
  oilTemp: {
    id: 'oilTemp',
    tag: '1A25.1 · Q1.1.2.0.5',
    title: 'Hydraulic Oil Temp. 85°C Output',
    sheet: 'Sheet 36 / 62 (Ref 25.3C)',
    voltage: '24 V DC PLC DO',
    role: 'PLC digital output .5 driving terminal 56 on card 1A36.1 for high oil temperature.',
    check: 'Check oil cooler operation, thermostat switch calibration, and ambient ventilation.',
  },
  oilLow: {
    id: 'oilLow',
    tag: '1A25.1 · Q1.1.2.0.6',
    title: 'Oil Level Too Low Output',
    sheet: 'Sheet 36 / 62 (Ref 25.3C)',
    voltage: '24 V DC PLC DO',
    role: 'PLC digital output .6 driving terminal 57 on card 1A36.1 for low hydraulic reservoir level.',
    check: 'Verify sight-glass oil level, inspect for hydraulic leaks, and test float level switch.',
  },
  hoseDamage: {
    id: 'hoseDamage',
    tag: '1A25.1 · Q1.1.2.0.7',
    title: 'Hydraulic Hose Rupture Output',
    sheet: 'Sheet 36 / 62 (Ref 25.3C)',
    voltage: '24 V DC PLC DO',
    role: 'PLC digital output .7 driving terminal 58 on card 1A36.1 for hose rupture protection.',
    check: 'Immediately isolate crane and inspect high-pressure hydraulic hoses and rupture valve.',
  },
  gearTemp: {
    id: 'gearTemp',
    tag: '1A25.1 · Q1.1.2.1.0',
    title: 'Gear Oil Temperature Output',
    sheet: 'Sheet 36 / 62 (Ref 25.3C)',
    voltage: '24 V DC PLC DO',
    role: 'PLC digital output .8 driving terminal 59 on card 1A36.1 for gearbox over-temperature.',
    check: 'Verify gearbox oil level, cooler circulation, and temperature sensor resistance.',
  },
  hoistBrake: {
    id: 'hoistBrake',
    tag: '1A25.1 · Q1.1.2.1.1',
    title: 'Hoist Gear Brake Fault Output',
    sheet: 'Sheet 36 / 62 (Ref 25.3C)',
    voltage: '24 V DC PLC DO',
    role: 'PLC digital output .9 driving terminal 60 on card 1A36.1 for hoisting brake monitoring.',
    check: 'Check 28 V DC brake solenoid 3.8, relay 1K24.1, and brake microswitch feedback.',
  },
  jibBrake: {
    id: 'jibBrake',
    tag: '1A25.1 · Q1.1.2.1.2',
    title: 'Jib / Boom Brake Fault Output',
    sheet: 'Sheet 36 / 62 (Ref 25.3C)',
    voltage: '24 V DC PLC DO',
    role: 'PLC digital output .10 driving terminal 61 on card 1A36.1 for luffing brake monitoring.',
    check: 'Check 28 V DC brake solenoid 4.6, relays 1K24.2/1K24.5, and brake release pressure.',
  },
  slewBrake: {
    id: 'slewBrake',
    tag: '1A25.1 · Q1.1.2.1.3',
    title: 'Slewing Gear Brake Fault Output',
    sheet: 'Sheet 36 / 62 (Ref 25.3C)',
    voltage: '24 V DC PLC DO',
    role: 'PLC digital output .11 driving terminal 62 on card 1A36.1 for turning gear brake monitoring.',
    check: 'Check 28 V DC brake solenoid 5.5 and relays 1K24.3/1K24.4.',
  },
  hoistPulse: {
    id: 'hoistPulse',
    tag: '1A25.1 · Q1.1.2.1.4',
    title: 'Hoist Pulse Counter Fault Output',
    sheet: 'Sheet 36 / 62 (Ref 25.3C)',
    voltage: '24 V DC PLC DO',
    role: 'PLC digital output .12 driving terminal 63 on card 1A36.1 for hoist encoder supervision.',
    check: 'Inspect hoist pulse counter coupling, cable shield (Sheet 50), and PLC pulse input.',
  },
  jibPulse: {
    id: 'jibPulse',
    tag: '1A25.1 · Q1.1.2.1.5',
    title: 'Jib Pulse Counter Fault Output',
    sheet: 'Sheet 36 / 62 (Ref 25.3C)',
    voltage: '24 V DC PLC DO',
    role: 'PLC digital output .13 driving terminal 64 on card 1A36.1 for jib encoder supervision.',
    check: 'Inspect jib pulse counter mechanical drive and verify pulse signals on Sheet 50.',
  },
  loadPin: {
    id: 'loadPin',
    tag: '1A25.1 · Q1.1.2.1.6',
    title: 'Load Pin Failure Output',
    sheet: 'Sheet 36 / 62 (Ref 25.3C)',
    voltage: '24 V DC PLC DO',
    role: 'PLC digital output .14 driving terminal 65 on card 1A36.1 for load-measuring pin fault.',
    check: 'Verify load-pin amplifier signal, cable continuity, and safe-load indicator calibration.',
  },
  'ctrl-1A33': {
    id: 'ctrl-1A33',
    tag: '1A33.1 · Hubwerk',
    title: 'Hoist Proportional Amplifier / Controller',
    sheet: 'Sheet 33 / 62',
    voltage: '24 V DC (+1A3_1: 87 / −1A3_1: 89, 90, 92)',
    role: 'Evaluates hoist potentiometer 3R33.1, enable 1K5.4 (82), and PLC limits (83–86) to drive PUMPE 1/2 proportional valves.',
    check: 'Verify +24 V DC at terminal 87, 0 V at 89/90/92, and PE ground at 106/116 before checking valve outputs.',
  },
  'poti-3R33': {
    id: 'poti-3R33',
    tag: '3A1-3R33.1',
    title: 'Hoist Lever Potentiometer (Control Panel)',
    sheet: 'Sheet 33 / 62',
    voltage: 'Analogue Setpoint (Liycy-o 2x2x0.75)',
    role: 'Shielded 4-core cable through strips 3X1 (25–29) and 1X5 (25–29) into 1A33.1 terminals 115 (shield) and 111–114.',
    check: 'Confirm smooth wiper resistance across pins 1–4 and intact cable shield continuity to terminal 115.',
  },
  'ready-1K54-33': {
    id: 'ready-1K54-33',
    tag: '1K5.4 (73–74)',
    title: 'Hoist Enable / Ready for Operation Contact',
    sheet: 'Sheet 33 / 62 (Ref 5.4D)',
    voltage: '24 V DC (+1A3_1)',
    role: 'Closes when safety chain and crane-ON permissive are healthy, feeding +24 V DC to 1A33.1 terminal 82.',
    check: 'Measure 24 V DC at terminal 82 with motor running; open contact inhibits all hoist valve outputs.',
  },
  'valve-hoist-ab': {
    id: 'valve-hoist-ab',
    tag: '2.1.1a / 2.1.1b · 1X4:15–18',
    title: 'Hoist UP (Heben) & Hoist DOWN (Senken) Valves',
    sheet: 'Sheet 33 / 62 (Group 3)',
    voltage: '24 V DC PWM Proportional',
    role: 'PUMPE 1 terminals 21–22 drive Hook UP coil 2.1.1a (1X4:15–16); terminals 23–24 drive Hook DOWN coil 2.1.1b (1X4:17–18).',
    check: 'Isolate power to check coil resistance at 1X4:15–16 and 17–18; inspect hydraulic proportional spool if coil is healthy.',
  },
  'valve-fast-310': {
    id: 'valve-fast-310',
    tag: '3.10 · 1K26.1 · 1X4:19–20',
    title: 'Fast-Speed Hoist Valve (Schnellgang)',
    sheet: 'Sheet 33 / 62 (Ref 26.7D / 23.3C)',
    voltage: '24 V DC via 1K26.1 & Q1.1.1.1.4',
    role: 'PUMPE 2 terminals 25–28 route through 1K26.1 contacts (12/14/11 & 22/24/21) to coil 3.10; PLC DO 1A23.1 Q1.1.1.1.4 (.12) feeds terminal 88.',
    check: 'Verify 1K26.1 changeover contacts and PLC output Q1.1.1.1.4 (.12) when fast hoisting is commanded.',
  },
  'plc-1A23-33': {
    id: 'plc-1A23-33',
    tag: '1A23.1 · Q1.1.1.1.0–4',
    title: 'Hoist PLC Digital Outputs (Limits & Speed)',
    sheet: 'Sheet 33 / 62 (Ref 23.3C)',
    voltage: '24 V DC PLC DO',
    role: 'Feeds 1A33.1 terminals 83 (Limit switch .8), 84 (Pressure high .9), 85 (Slow 1 .10), 86 (Slow 2 .11), and 88 (Fast valve .12).',
    check: 'Inspect PLC output LEDs .8–.12 on module 1A23.1 if hoist speed is restricted or motion is inhibited.',
  },
  'ctrl-1A34': {
    id: 'ctrl-1A34',
    tag: '1A34.1 · Ausleger',
    title: 'Jib / Boom Proportional Controller',
    sheet: 'Sheet 34 / 62',
    voltage: '24 V DC (+1A3_1: 127 / −1A3_1: 130)',
    role: 'Evaluates jib potentiometer 2R34.1, enable 1K5.4 (122), and PLC limits (123–126) to drive PUMPE 1 jib luffing valves.',
    check: 'Verify +24 V DC at terminal 127, 0 V at 130 (132/129/128), and PE ground at 156.',
  },
  'poti-2R34': {
    id: 'poti-2R34',
    tag: '2A1-2R34.1',
    title: 'Jib Lever Potentiometer (Control Panel)',
    sheet: 'Sheet 34 / 62',
    voltage: 'Analogue Setpoint (Liycy-o 2x2x0.75)',
    role: 'Shielded 4-core cable through strips 2X1 (27–31) and 1X6 (27–31) into 1A34.1 terminals 155 (shield) and 151–154.',
    check: 'Check neutral zero-position voltage and smooth analogue sweep across 2X1/1X6 terminals 28–31.',
  },
  'ready-1K54-34': {
    id: 'ready-1K54-34',
    tag: '1K5.4 (83–84)',
    title: 'Jib Enable / Ready for Operation Contact',
    sheet: 'Sheet 34 / 62 (Ref 5.4D)',
    voltage: '24 V DC (+1A3_1)',
    role: 'Feeds +24 V DC ready permissive to 1A34.1 terminal 122 when crane safety and start permissives are satisfied.',
    check: 'Verify 24 V DC on terminal 122; if absent, trace relay 1K5.4 (Sheet 5.4D) and emergency-stop loop.',
  },
  'valve-jib-ab': {
    id: 'valve-jib-ab',
    tag: '2.1.1a / 2.1.1b · 1X4:21–24',
    title: 'Jib UP (Auftoppen) & Jib DOWN (Abtoppen) Valves',
    sheet: 'Sheet 34 / 62 (Group 4)',
    voltage: '24 V DC PWM Proportional',
    role: 'PUMPE 1 terminals 31–32 drive Jib UP coil 2.1.1a (1X4:21–22); terminals 33–34 drive Jib DOWN coil 2.1.1b (1X4:23–24).',
    check: 'Test coil continuity at 1X4:21–22 (UP) and 23–24 (DOWN) with power isolated; confirm brake valve 4.6 releases.',
  },
  'plc-1A25-34': {
    id: 'plc-1A25-34',
    tag: '1A25.1 · Q1.1.2.0.0–3',
    title: 'Jib PLC Digital Outputs (Limits & Speed)',
    sheet: 'Sheet 34 / 62 (Ref 25.3C)',
    voltage: '24 V DC PLC DO',
    role: 'Feeds 1A34.1 terminals 123 (Limit switch .0), 124 (Pressure high .1), 125 (Slow 1 .2), and 126 (Slow 2 .3).',
    check: 'Check PLC module 1A25.1 outputs .0–.3 if jib luffing stops at upper/lower boom limit or enters slow speed.',
  },
  'ctrl-1A35': {
    id: 'ctrl-1A35',
    tag: '1A35.1 · Drehwerk',
    title: 'Slewing Gear Proportional Controller',
    sheet: 'Sheet 35 / 62',
    voltage: '24 V DC (+1A3_1: 167 / −1A3_1: 170)',
    role: 'Evaluates slewing potentiometer 2R35.1, enable 1K5.4 (162), and PLC limits (163–165) to drive PUMPE 1 slewing valves.',
    check: 'Verify +24 V DC at terminal 167, 0 V at 170 (172/169/168/166), and PE ground at 186.',
  },
  'poti-2R35': {
    id: 'poti-2R35',
    tag: '2A1-2R35.1',
    title: 'Slewing Lever Potentiometer (Control Panel)',
    sheet: 'Sheet 35 / 62',
    voltage: 'Analogue Setpoint (Liycy-o 2x2x0.75)',
    role: 'Shielded 4-core cable through strips 2X1 (32–36) and 1X6 (32–36) into 1A35.1 terminals 185 (shield) and 181–184.',
    check: 'Inspect cable shield continuity to terminal 185 and verify symmetric left/right wiper signal at 1X6:33–36.',
  },
  'ready-1K54-35': {
    id: 'ready-1K54-35',
    tag: '1K5.4 (93–94)',
    title: 'Slewing Enable / Ready for Operation Contact',
    sheet: 'Sheet 35 / 62 (Ref 5.4D)',
    voltage: '24 V DC (+1A3_1)',
    role: 'Feeds +24 V DC ready permissive to 1A35.1 terminal 162 when crane safety chain is healthy.',
    check: 'Confirm 24 V DC at terminal 162 before diagnosing slewing valve outputs or brake valve 5.5.',
  },
  'valve-slew-ab': {
    id: 'valve-slew-ab',
    tag: '2.1.1a / 2.1.1b · 1X4:25–28',
    title: 'Slew LEFT (Links drehen) & Slew RIGHT (Rechts drehen) Valves',
    sheet: 'Sheet 35 / 62 (Group 5)',
    voltage: '24 V DC PWM Proportional',
    role: 'PUMPE 1 terminals 41–42 drive Turn LEFT coil 2.1.1a (1X4:25–26); terminals 43–44 drive Turn RIGHT coil 2.1.1b (1X4:27–28).',
    check: 'Check coil resistance at 1X4:25–26 (LEFT) and 27–28 (RIGHT); verify turning-gear brake valve 5.5 on Sheet 41.',
  },
  'plc-1A23-35': {
    id: 'plc-1A23-35',
    tag: '1A23.1 · Q1.1.1.1.5–7',
    title: 'Slewing PLC Digital Outputs (Pressure, Limit, Slow)',
    sheet: 'Sheet 35 / 62 (Ref 23.3C)',
    voltage: '24 V DC PLC DO',
    role: 'Feeds 1A35.1 terminals 164 (Pressure high .13), 163 (Limit switch .14), and 165 (Slow 1 .15).',
    check: 'Verify PLC module 1A23.1 outputs .13–.15 if slewing slows or stops at a sector boundary.',
  },
  'plc24-1K24-1': {
    id: 'plc24-1K24-1',
    tag: '1A23.1 (.0) → 1K24.1',
    title: 'Brake Hoisting Gear Relay (Bremse Hubwerk)',
    sheet: 'Sheet 24 / 62 (Q1.1.1.0.0)',
    voltage: '24 V DC (+1A3_1 / −1A3_1)',
    role: 'PLC DO Q1.1.1.0.0 energizes coil 1K24.1 (A1/A2); contacts 11–12–14 feed Sheet 31.5B and 21–22–24 feed Sheet 12.7B.',
    check: 'Confirm 24 V DC across 1K24.1 A1–A2 when hoisting lever is moved; verify brake solenoid release on Sheet 31.5B.',
  },
  'plc24-1K24-2': {
    id: 'plc24-1K24-2',
    tag: '1A23.1 (.1) → 1K24.2',
    title: 'Brake Jib Relay (Bremse Ausleger)',
    sheet: 'Sheet 24 / 62 (Q1.1.1.0.1)',
    voltage: '24 V DC (+1A3_1 / −1A3_1)',
    role: 'PLC DO Q1.1.1.0.1 energizes coil 1K24.2 (A1/A2); contacts 11–12–14 feed Sheet 31.4B and 21–22–24 feed Sheet 12.8B.',
    check: 'Check 1K24.2 coil voltage and contact continuity to 31.4B if jib luffing brake fails to lift.',
  },
  'plc24-1K24-3': {
    id: 'plc24-1K24-3',
    tag: '1A23.1 (.2) → 1K24.3',
    title: 'Brake Turning Gear Relay (Bremse Drehwerk)',
    sheet: 'Sheet 24 / 62 (Q1.1.1.0.2)',
    voltage: '24 V DC (+1A3_1 / −1A3_1)',
    role: 'PLC DO Q1.1.1.0.2 energizes coil 1K24.3 (A1/A2); contacts 11–12–14 feed Sheet 31.5B and 21–22–24 feed Sheet 13.1B.',
    check: 'Verify Q1.1.1.0.2 output LED and 1K24.3 actuation when slewing left or right.',
  },
  'plc24-1K24-4': {
    id: 'plc24-1K24-4',
    tag: '1A23.1 (.3) → 1K24.4',
    title: 'Brake Hoisting Gear 2 Relay (Bremse Hubwerk 2)',
    sheet: 'Sheet 24 / 62 (Q1.1.1.0.3)',
    voltage: '24 V DC (+1A3_1 / −1A3_1)',
    role: 'PLC DO Q1.1.1.0.3 energizes secondary hoisting brake relay 1K24.4; contacts feed Sheets 31.5B (11–12–14) and 13.2B (21–22–24).',
    check: 'Both 1K24.1 and 1K24.4 must pick up together for hoisting brake release; check feedback at 13.2B.',
  },
  'plc24-1K24-5': {
    id: 'plc24-1K24-5',
    tag: '1A23.1 (.4) → 1K24.5',
    title: 'Brake Jib 2 Relay (Bremse Ausleger 2)',
    sheet: 'Sheet 24 / 62 (Q1.1.1.0.4)',
    voltage: '24 V DC (+1A3_1 / −1A3_1)',
    role: 'PLC DO Q1.1.1.0.4 energizes secondary jib brake relay 1K24.5; contacts feed Sheets 31.4B (11–12–14) and 13.3B (21–22–24).',
    check: 'Verify 1K24.5 energizes alongside 1K24.2 during jib luffing; check monitoring input at 13.3B.',
  },
  'plc24-1K24-6': {
    id: 'plc24-1K24-6',
    tag: '1A23.1 (.5) → 1K24.6',
    title: '0–16t Hoisting Range Relay (0-16t heben)',
    sheet: 'Sheet 24 / 62 (Q1.1.1.0.5)',
    voltage: '24 V DC (+1A3_1 / −1A3_1)',
    role: 'PLC DO Q1.1.1.0.5 energizes 1K24.6 when hoisting loads within the 0–16 t light-load speed range; contact 11–12–14 feeds Sheet 31.6B.',
    check: 'Inspect Q1.1.1.0.5 and 1K24.6 (31.6B) if high-speed hoisting is unavailable with an empty hook or load ≤ 16 t.',
  },
  'plc24-1K24-7': {
    id: 'plc24-1K24-7',
    tag: '1A23.1 (.6) → 1K24.7',
    title: 'Power Request Signal Relay (Startanforderung)',
    sheet: 'Sheet 24 / 62 (Q1.1.1.0.6)',
    voltage: '24 V DC (+1A3_1 / −1A3_1)',
    role: 'PLC DO Q1.1.1.0.6 energizes 1K24.7 to send the shipboard power-request / start-permission signal via contact 11–12–14 on Sheet 40.7C.',
    check: 'Press Power Request in Hard Mode and verify 24 V DC on 1K24.7 A1–A2 and contact closure to ship switchboard (40.7C).',
  },
  'plc24-1K24-8': {
    id: 'plc24-1K24-8',
    tag: '1A23.1 (.7) → 1K24.8',
    title: 'Crane in Operation Relay (Kran in Betrieb)',
    sheet: 'Sheet 24 / 62 (Q1.1.1.0.7)',
    voltage: '24 V DC (+1A3_1 / −1A3_1)',
    role: 'PLC DO Q1.1.1.0.7 energizes 1K24.8 whenever the main crane hydraulic motor is running and ready; contact 11–12–14 feeds Sheet 40.8C.',
    check: 'Verify 1K24.8 picks up once the motor star-delta start completes and sends Crane in Operation status to Sheet 40.8C.',
  },
};

let tooltipEl: HTMLElement | null = null;
let hideTimer: number | null = null;

function ensureTooltip(): HTMLElement {
  if (tooltipEl) return tooltipEl;
  const el = document.createElement('div');
  el.id = 'nmfFloatingInspector';
  el.className = 'nmf-floating-popover';
  el.setAttribute('role', 'tooltip');
  el.hidden = true;
  document.body.appendChild(el);
  tooltipEl = el;
  return el;
}

async function showInspector(anchor: HTMLElement, info: SchematicDeviceInfo): Promise<void> {
  if (hideTimer !== null) {
    window.clearTimeout(hideTimer);
    hideTimer = null;
  }
  const el = ensureTooltip();
  el.innerHTML = `
    <div class="nmf-pop-head">
      <span class="nmf-pop-tag">${info.tag}</span>
      <span class="nmf-pop-sheet">${info.sheet}</span>
    </div>
    <div class="nmf-pop-title">${info.title}</div>
    <div class="nmf-pop-meta">Nominal: ${info.voltage}</div>
    <p class="nmf-pop-role">${info.role}</p>
    <div class="nmf-pop-check"><b>ETO Check:</b> ${info.check}</div>
  `;
  el.hidden = false;

  const { x, y } = await computePosition(anchor, el, {
    placement: 'top',
    middleware: [offset(10), flip(), shift({ padding: 12 })],
  });
  Object.assign(el.style, {
    left: `${x}px`,
    top: `${y}px`,
  });
}

function scheduleHide(): void {
  if (hideTimer !== null) window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => {
    if (tooltipEl) tooltipEl.hidden = true;
  }, 120);
}

/**
 * Binds @floating-ui/dom interactive engineering popovers to safety-fault
 * and Sheet 36 pilot-card controls for instant IEC device inspection.
 */
export function initSchematicTooltips(): void {
  const bindButtons = (selector: string, attr: string): void => {
    document.querySelectorAll<HTMLElement>(selector).forEach((btn) => {
      const key = btn.getAttribute(attr);
      if (!key || !DEVICE_CATALOG[key] || btn.dataset.fuiBound === '1') return;
      btn.dataset.fuiBound = '1';
      const info = DEVICE_CATALOG[key];
      btn.addEventListener('mouseenter', () => {
        void showInspector(btn, info);
      });
      btn.addEventListener('focus', () => {
        void showInspector(btn, info);
      });
      btn.addEventListener('mouseleave', scheduleHide);
      btn.addEventListener('blur', scheduleHide);
    });
  };

  bindButtons('[data-safety-fault]', 'data-safety-fault');
  bindButtons('[data-pilot-fault]', 'data-pilot-fault');
  bindButtons('[data-control-device]', 'data-control-device');
}
