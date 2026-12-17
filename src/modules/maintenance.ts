// @ts-nocheck
/* ==========================================================================
   NMF DKII Crane Electrical & Electronics Maintenance Schedules (TypeScript)
   Source: NMF Board Crane Type DK II Instruction Manual — Section 5.2
   Maintenance Schedule (pp. 4–7), cross-referenced with 5.1.2, 5.1.6.1,
   5.1.7, 5.6.10, 5.6.12, 6.4, 6.8, 6.10 and Drawing 824-0700-141 (4).
   ========================================================================== */

export function initMaintenanceModule(): void {
(() => {
  const schedules = {
    pre: {
      eyebrow: 'PRIOR TO OPERATION / AFTER ANY SEA JOURNEY · OEM 5.2 (p. 4)',
      title: 'Prior to operation – electrical & safety function checks',
      intro:
        'Required by NMF Manual Section 5.2 prior to any crane operation or after any sea journey. Confirm all electrical safety switches, limit devices, and indicators operate normally before lifting.',
      focus: [
        ['Limit switches (6.10)', 'Test-run all hoist, luff, and slew limit functions; verify automatic cut-off and brake application at end positions.'],
        ['Slack wire switch (5.6.12)', 'Verify slack-rope switch 1S12.1 deactivates lowering when the hook rests and extinguishes/triggers pilot indication properly.'],
        ['Indicators & alarms', 'Check filter service indicators, control cabin status lamps, horn, and fault indication pilot card (1A36.1).'],
        ['Visual electrical check', 'Confirm E-stops, control levers, external cables, glands, and enclosures show no sea-passage or impact damage.'],
      ],
      groups: [
        [
          'Limit switches (OEM 5.2 p. 4 · Section 6.10, p. 25)',
          [
            'Test-run all hoisting, luffing, and slewing limit switch functions at low speed without load and verify each end-position limit stops motion and applies the brake.',
            'Confirm reverse operation remains available after reaching a limit position and that the jib 0° lower limit switch functions properly.',
            'Verify jib limit cam/encoder inputs (WW0–WW7 / 1A14.1, Sheet 16) and slow-down zones respond smoothly without chatter.',
          ],
        ],
        [
          'Slack wire switch (OEM 5.2 p. 4 · Section 5.6.12, p. 29)',
          [
            'Check slack wire switch (1S12.1) function: lower hook onto deck/support and confirm the hoisting-gear "lowering" function is cleanly deactivated when slack develops.',
            'Verify the red slack-rope pilot indication responds correctly and no rope layers jump over each other on the winch drum.',
          ],
        ],
        [
          'Indicators, controls & visual electrical check (OEM 5.2 p. 4 · Section 5.1.2)',
          [
            'Check hydraulic filter service indicators and verify no active filter or temperature alarms are latched on the pilot print card (1A36.1).',
            'Inspect control cabin switches (2S7.2 crane selector, 3S38.1–3S38.3 aux switches), joysticks, emergency stops (2S4.1, 1S4.2, 1S4.3, deck E-stop), and audible horn (3S30.1 / 2H30.1).',
            'Check cabin work lights (1E38.1), jib warning light (1E38.2), jib floodlight (1E37.1), and crane floodlights (1E40.1/2) for proper illumination.',
          ],
        ],
      ],
    },

    weekly: {
      eyebrow: 'WEEKLY · ELECTRICAL & ELECTRONICS ROUTINE CHECK',
      title: 'Weekly electrical, instrumentation & cabin checks',
      intro:
        'Weekly electrical and electronic condition checks aligned with NMF Section 5.1.2 (regular checking of electrical equipment) and vessel ETO PMS routines.',
      focus: [
        ['Switchboard & enclosures', 'Check cabinets, seals, cable glands, and locks for moisture, salt buildup, or loose fittings; never wash electrical gear with water.'],
        ['Monitors & sensors', 'Verify normal readings on 1P32.1 hyd. oil temp, 1P32.2 gear oil temp, and 1A32.1 DOLD AI 898 insulation monitor.'],
        ['Pilot card & lamps', 'Verify all cabin status/loadstep lamps (Sheet 28–29) and 1A36.1 fault indication card LEDs/alarms.'],
        ['Cables & connections', 'Inspect accessible jib, cabin, and machinery-room cables for chafing, loose glands, or corrosion.'],
      ],
      groups: [
        [
          'Electrical cabinets & wiring integrity (OEM 5.1.2)',
          [
            'Inspect main switchboard cabinet, cabin console, and junction boxes (1X2, 1X5, 1X6, 1X8) externally for moisture ingress, condensation, corrosion, and intact door gaskets.',
            'Confirm switch cabinet and electrical supply units are kept locked and accessible only to authorized electrical personnel.',
            'Check accessible cable trays, jib cable routing, glands, and connectors for loose connections or damaged insulation; schedule immediate replacement of damaged cables.',
          ],
        ],
        [
          'Electronic monitors, PLC & annunciation (Sheets 7–10, 28–32, 36)',
          [
            'Check hydraulic oil temperature controller (1P32.1 / sensor 1B32.1) and gear oil temperature controller (1P32.2 / sensor 1B32.2) displays for plausible ambient/operating readings.',
            'Check DOLD AI 898 insulation monitor (1A32.1, Sheet 32) and verify isolation failure lamp (2H30.2, Sheet 30) is clear.',
            'Inspect PLC rack status LEDs (1A6.1 CPU, 1A9.1 encoder module, 1A10.1 load-pin AI, 1A14.1/1A23.1/1A25.1/1A27.1 I/O) for fault or bus indicators.',
            'Check cabin status lamps (2H28.1–2H28.8), loadstep/speed lamps (1H29.1–3H29.5), and interference pilot print card (1A36.1) for recurring fault logs.',
          ],
        ],
      ],
    },

    monthly: {
      eyebrow: 'MONTHLY · OEM 5.2 (p. 4) & ELECTRICAL SAFETY VERIFICATION',
      title: 'Monthly electrical visual inspection & safety checks',
      intro:
        'Monthly visual electrical inspection and safety-circuit verification performed by authorized electrical personnel under vessel permit-to-work procedures.',
      focus: [
        ['E-stop & safety relay', 'Verify 2S4.1, 1S4.2, 1S4.3, SR8/SR9 deck E-stop, DOLD 1A4.1 safety relay, and 1A4.2 motor protection unit.'],
        ['Solenoids & valves', 'Inspect hoist/jib/slew brake solenoids (3.8, 4.6, 5.5), bypass valve (2.2), and proportional pilot valve plugs.'],
        ['Jib & head electronics', 'Visually inspect boom-tip load pin (1B10.1) cable, floodlight fittings (1E37.1, 1E40.1/2), and aviation/warning light (1E38.2).'],
        ['Control power & earth', 'Check 24 V DC power supplies (1A3.1–1A3.4), control transformer (1T3.1), and visible protective earthing/bonding straps.'],
      ],
      groups: [
        [
          'Safety loop & protective relays (Sheet 4 & Sheet 7)',
          [
            'Function-test E-stop pushbuttons (2S4.1 control panel, 1S4.2 access ladder, 1S4.3 switchboard, and SR8/SR9 deck E-stop branch via 1K4.1) and confirm DOLD safety relay 1A4.1 drops out cleanly.',
            'Verify safety reset pushbutton (1S7.4) re-latches 1A4.1 only after all E-stops are restored and no fault is present.',
            'Inspect motor full-protection relay (1A4.2, thermistor T1/T2) and oil-cooler motor protection switches (1Q2.1, 1Q2.2, 1Q2.3) for signs of overheating or nuisance trips.',
          ],
        ],
        [
          'Hydraulic solenoids, sensors & jib-head wiring (Sheets 9–10, 24, 31)',
          [
            'Inspect brake solenoid coils and DIN plugs for hoist (3.8), jib (4.6), slew (5.5), and bypass control pressure valve (2.2) for oil seepage, cracked housings, or loose retaining screws.',
            'Inspect rotary pulse encoders (1G9.1 hoist, 1G9.2 jib), heeling sensor (1A7.1), and load-measuring bolt / load pin (1B10.1) cabling and connectors for mechanical strain or moisture.',
            'Check 24 V DC power supplies (1A3.1 PLC/relays, 1A3.2 feed/CT, 1A3.3 analog/encoders, 1A3.4 cabin lamps) and 1T3.1 control transformer (230 V / 28 V AC) output voltages and status LEDs.',
          ],
        ],
      ],
    },

    semiannual: {
      eyebrow: 'EVERY SIX MONTHS · OEM 5.2 (p. 5) & SECTION 5.6.10 (p. 27)',
      title: 'Every 6 months – slip ring assembly & oil cooler electrical check',
      intro:
        'Scheduled every six months in NMF Manual Section 5.2 (p. 5). Strictly isolate and lock out central power supply before opening the slip ring housing cover.',
      focus: [
        ['Slip ring isolation', 'Switch off voltage and lock out master switch against unauthorized activation before opening the slip ring cover.'],
        ['Dry & dust-free', 'Keep slip rings, brush holders, and insulators dry, dustless, and strictly free of grease or oil (never lubricate!).'],
        ['Carbon brush wear', 'Replace carbons worn to max 1/3 original length or with burnt spots as matched OEM pairs; bed new carbons to ring radius.'],
        ['Oil cooler motors', 'Visually inspect hydraulic oil cooler (1M2.1/2) and gear oil cooler (1M2.3) motors, terminals, and fan guards.'],
      ],
      groups: [
        [
          'Slip ring assembly – visual inspection & cleaning (OEM 5.2 p. 5 · Section 5.6.10, p. 27)',
          [
            'Isolate and lock out the central power supply before opening the slip ring assembly cover.',
            'Verify the complete slip ring assembly, brush holders, and insulating material are dry, dustless, and completely free from grease or oil. (CAUTION: Never grease or oil brush holder joints or ring surfaces.)',
            'Carefully remove carbon abrasion dust and smooth any oxidized areas on the slip ring running surfaces using fine emery cloth.',
            'Lift and inspect the jointed arms of all brush holders for smooth movement, adequate spring contact pressure, and central positioning over the slip rings; replace tight arms or weak brush holders.',
            'Check carbon brush length and surface condition: replace heavily worn carbons (worn down to max. 1/3 of original length) or carbons with burnt spots. Always replace both carbons in a holder using identical OEM carbons and bed them to the ring radius with emery cloth, then remove all dust.',
            'Check tight fit of connection cables at the rings and brush holders (SR1–SR17) and re-tighten terminal bolts where required.',
            'Inspect shaft blind flange, cable glands, and profile rubber housing seal for watertightness; replace defective seals immediately and refit the housing cover tightly.',
          ],
        ],
        [
          'Oil cooler electrical visual inspection (OEM 5.2 p. 5)',
          [
            'Visually inspect hydraulic oil cooler fan motors (1M2.1, 1M2.2) and gear oil cooler motor (1M2.3), terminal boxes, and supply cables (Sheet 2).',
            'Check cooler contactors (1K5.1, 1K5.2, 1K5.3) and motor protection breakers (1Q2.1–1Q2.3) for discoloration, loose lugs, or tripped fault contacts feeding Sheet 36.',
          ],
        ],
      ],
    },

    hours500: {
      eyebrow: 'EVERY 500 HOURS OF OPERATION · OEM 5.2 (p. 6)',
      title: 'Every 500 operating hours – electrical equipment, heaters & slip ring',
      intro:
        'Scheduled every 500 hours of operation in NMF Manual Section 5.2 (p. 6). Covers comprehensive electrical equipment inspection, heating elements, optional slack-rope switch, and optional cable drum.',
      focus: [
        ['Electrical & slip ring', 'Inspect all electrical equipment including switchboard contactors/relays and slip ring unit (SR1–SR17).'],
        ['Heating elements', 'Check motor anti-condensation (1R39.1), switchboard (1R39.2), room (1E41.1), tank (1E41.2), and cabin (1E41.3) heaters.'],
        ['Slack rope switch', 'Inspect slack rope switch (optional / 1S12.1) rollers for wear or damage and confirm smooth mechanical actuation.'],
        ['Cable drum (optional)', 'Check cable drum slip ring unit, brush holders, brake disk, and V-belt tension where fitted.'],
      ],
      groups: [
        [
          'Electrical equipment including slip ring unit (OEM 5.2 p. 6 · Section 5.1.2 & 5.6.10)',
          [
            'Inspect main switchboard contactors (1K5.1–1K5.9 including star-delta 1K5.7/1K5.8/1K5.9), PLC interface relays (1K8.1–1K8.6, 1K24.1–1K24.8, 1K38.1–1K38.4), and breakers (1F37.1, 1F38.1, 1F39.1, 1F40.1, 1F41.1–.3) for contact wear or overheating.',
            'Under full electrical isolation (LOTO), check terminal tightness across power and control terminal strips and secure any loose connections.',
            'Inspect slip ring unit brushes, rings, terminations, and enclosure seals per Section 5.6.10.',
          ],
        ],
        [
          'Heating elements (OEM 5.2 p. 6 · Section 3.10 & Sheets 39, 41)',
          [
            'Check main motor anti-condensation heater (1R39.1) and switchboard heater (1R39.2), verifying interlock contact 1K5.7 NC (21–22) cuts heaters off when the main motor runs and energizes them when stopped.',
            'Check hydraulic tank heater (1E41.2) and thermostat control (1P32.1 / 1K38.1: ON below 20 °C, OFF at approx. 22 °C) along with 1H38.1 tank heater lamp.',
            'Check crane machinery-room heater (1E41.1), room heater fan (1M41.1 / 1Q41.1), room thermostat (1B39.1), and cabin heater (1E41.3) for proper operation and insulation integrity.',
          ],
        ],
        [
          'Optional switches, cable drum & oil coolers (OEM 5.2 p. 6)',
          [
            'Slack rope switch (optional): inspect switch rollers for wear, flat spots, or damage and verify free movement.',
            'Cable drum (optional): check slip ring unit, brush holders, brake disk, and V-belt tension according to subcontractor documentation.',
            'Oil cooler: visually check and clean cooler cores as required; verify automatic cooler start at 40 °C (1P32.1 -> PLC -> 1K8.4/1K5.1–.2).',
          ],
        ],
      ],
    },

    annual: {
      eyebrow: 'YEARLY / EVERY 1,000–1,500 HOURS · OEM 5.2 (pp. 5–7) & SECTION 5.1.7',
      title: 'Yearly – function, safety & electrical specialist inspection',
      intro:
        'Scheduled yearly (and at 1,000 / 1,500 operating hours) in NMF Manual Section 5.2 (pp. 5–7) and Section 5.1.7. Perform function and safety inspection according to classification society guidelines and competent-person / NMF-Cranes requirements.',
      focus: [
        ['Function & safety (5.1.7)', 'Annual classification-guideline inspection including limit switch settings, overload protection, and safety interlocks.'],
        ['Brake monitoring (6.4/6.8)', 'Verify multiple-disc brake solenoid actuation, brake relay monitoring, and braking torque test results.'],
        ['1,000-hr inspection', 'Competent person or NMF-Cranes service inspection of crane electrical, PLC, and drive systems.'],
        ['1,500-hr / annual motor', 'Electrical LOTO & reconnection support during drive motor and gear brake disassembly for spline shaft inspection.'],
      ],
      groups: [
        [
          'Yearly function and safety inspection (OEM 5.2 p. 5 · Section 5.1.7, p. 2)',
          [
            'Verify and document settings of all hoisting, luffing, and slewing gear cam limit switches (Section 6.10, p. 25) and slack-rope switch (Section 5.6.12).',
            'Perform full end-to-end verification of E-stop circuits (1A4.1), overload/load-pin measurement (1B10.1 / 1A10.1), speed/pulse monitoring (1G9.1 / 1G9.2 / Section 6.6), heeling 5° relay (1A7.1 / 1K29.1), and PLC I/O diagnostics.',
            'Test all alarm and trip channels on the interference pilot print card (1A36.1, Sheet 36) and ship slip-ring signals (SR14–SR15 power request, SR16–SR17 crane in operation, Sheet 40).',
            'Verify multiple-disc brake release solenoids (3.8, 4.6, 5.5), brake relay monitoring (Section 6.4), and coordinated brake holding/stopping torque per Section 6.8.',
          ],
        ],
        [
          'Every 1,000 hours – competent person / NMF service (OEM 5.2 p. 6)',
          [
            'Arrange inspection of the crane electrical installation, main 440 V / 60 Hz motor (1M1.1), star-delta starter (1K5.7/1K5.8/1K5.9), and control system by a competent person or NMF-Cranes service.',
            'Record insulation resistance measurements for main motor windings, cooler motors, heaters, and slip-ring circuits (isolating PLC/electronic modules before Megger testing); verify DOLD AI 898 (1A32.1) alarm threshold.',
          ],
        ],
        [
          'Every 1,500 hours or min. once a year – drive motor & brake (OEM 5.2 p. 7)',
          [
            'Perform electrical LOTO, disconnect, and tag drive motor and brake solenoid wiring prior to disassembling motor and gear brakes (winch gear, slewing gear) for drive-side spline shaft inspection.',
            'After mechanical reassembly, verify phase rotation, insulation resistance, brake solenoid response, and no-load functional operation before returning the crane to service.',
          ],
        ],
      ],
    },

    biennial: {
      eyebrow: 'EVERY TWO YEARS · OEM 5.2 (p. 7)',
      title: 'Every 2 years – oil tank float switch & deep electrical service',
      intro:
        'Scheduled every two years in NMF Manual Section 5.2 (p. 7) during hydraulic oil tank draining and reservoir cleaning, plus biennial electrical verification.',
      focus: [
        ['Oil level float switch', 'Verify the hydraulic oil tank level float switch (2.5) operates properly when draining and cleaning the reservoir.'],
        ['Tank sensors & heater', 'Inspect tank heater (1E41.2), PT100 temp sensors (1B32.1/2), and submerged/gland seals while tank is open.'],
        ['Cabinet & LOTO audit', 'Review 2-year insulation logs, re-torque power/control bus terminations under isolation, and verify all safety interlocks.'],
        ['Subcontractor docs', 'Observe Chapter 8 subcontractor documentation for DOLD relays, PLC modules, encoders, and load-pin electronics.'],
      ],
      groups: [
        [
          'Hydraulic oil tank electrical devices (OEM 5.2 p. 7)',
          [
            'During biennial oil drain and reservoir cleaning, physically actuate and verify that the hydraulic oil level float switch (2.5, Sheet 12 / Sheet 36 terminal 57) operates freely and triggers the low-oil-level PLC input and pilot-card indication.',
            'Inspect hydraulic oil temperature sensor (1B32.1), tank heating element (1E41.2), and tank-mounted cable glands/seals for oil-tightness and insulation resistance while the reservoir is serviced.',
          ],
        ],
        [
          'Biennial electrical & electronics overhaul (OEM 5.1.2 & Chapter 8)',
          [
            'Inspect and clean all switchboard and cabin electrical assemblies using dry methods only (never water/liquids); replace aged seals, cracked indicator lenses, or fatigued flexible leads.',
            'Verify all PLC backup parameters, sensor zero/span calibrations (load pin 1B10.1, encoders 1G9.1/2, heeling 1A7.1), and Chapter 8 subcontractor component service intervals.',
            'Complete post-maintenance function test of all interlocks, limits, brakes, and alarms before releasing the crane for operation.',
          ],
        ],
      ],
    },
  };

  let current = 'pre';
  const done = {};

  function render() {
    const d = schedules[current];
    if (!d) return;
    document.getElementById('maintEyebrow').textContent = d.eyebrow;
    document.getElementById('maintTitle').textContent = d.title;
    document.getElementById('maintIntro').textContent = d.intro;
    document.getElementById('maintFocus').innerHTML = d.focus
      .map((x) => `<div class="maint-focus-card"><b>${x[0]}</b><p>${x[1]}</p></div>`)
      .join('');
    const root = document.getElementById('maintChecklist');
    root.innerHTML = '';
    d.groups.forEach((g, gi) => {
      const box = document.createElement('div');
      box.className = 'maint-group';
      const h = document.createElement('h4');
      h.textContent = g[0];
      box.appendChild(h);
      g[1].forEach((t, ii) => {
        const id = current + '_' + gi + '_' + ii;
        const label = document.createElement('label');
        label.className = 'maint-item';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = !!done[id];
        input.addEventListener('change', () => {
          done[id] = input.checked;
          renderProgress();
        });
        const span = document.createElement('span');
        span.textContent = t;
        label.append(input, span);
        box.appendChild(label);
      });
      root.appendChild(box);
    });
    document.querySelectorAll('.maint-tab').forEach((b) => b.classList.toggle('active', b.dataset.maint === current));
    renderProgress();
  }

  function renderProgress() {
    const d = schedules[current];
    let n = 0;
    let c = 0;
    d.groups.forEach((g, gi) =>
      g[1].forEach((_, ii) => {
        n++;
        if (done[current + '_' + gi + '_' + ii]) c++;
      })
    );
    document.getElementById('maintProgressText').textContent = `${c} / ${n} completed`;
    document.getElementById('maintProgressBar').style.width = (n ? (100 * c) / n : 0) + '%';
    document.getElementById('maintStatus').textContent =
      c === n
        ? 'Checklist completed. Record findings and sign off according to vessel PMS and NMF manual.'
        : `${n - c} checks remaining. Record defects separately; a tick does not certify equipment as safe.`;
  }

  document.querySelectorAll('.maint-tab').forEach((b) =>
    b.addEventListener('click', () => {
      current = b.dataset.maint;
      render();
    })
  );
  document.getElementById('maintReset').addEventListener('click', () => {
    Object.keys(done)
      .filter((k) => k.startsWith(current + '_'))
      .forEach((k) => delete done[k]);
    render();
  });
  document.getElementById('maintPrint').addEventListener('click', () => window.print());
  render();
})();
}
