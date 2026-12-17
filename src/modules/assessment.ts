/* ==========================================================================
   NMF DK II Knowledge Assessment Module (15-Question Interactive Quiz)
   ========================================================================== */

interface AssessmentQuestion {
  id: string;
  section: string;
  prompt: string;
  options: Array<{ key: 'A' | 'B' | 'C' | 'D'; text: string }>;
  answer: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}

const ASSESSMENT_QUESTIONS: AssessmentQuestion[] = [
  // Section 1: Crane Introduction, Parts & Components
  {
    id: 'q1',
    section: 'Crane Introduction, Parts & Components',
    prompt: 'What is the Safe Working Load (SWL) and maximum outreach rating of the NMF DK II 45026,5/40029,5 crane?',
    options: [
      { key: 'A', text: '45.0 tonnes at 29.5 m and 40.0 tonnes at 26.5 m' },
      { key: 'B', text: '45.0 tonnes at 26.5 m and 40.0 tonnes at 29.5 m' },
      { key: 'C', text: '35.0 tonnes at 26.5 m and 45.0 tonnes at 29.5 m' },
      { key: 'D', text: '40.0 tonnes at 24.0 m and 45.0 tonnes at 26.5 m' },
    ],
    answer: 'B',
    explanation: 'Rated for 45.0 tonnes SWL up to 26.5 m outreach, and 40.0 tonnes SWL up to 29.5 m outreach.',
  },
  {
    id: 'q2',
    section: 'Crane Introduction, Parts & Components',
    prompt: 'What type of crane is the NMF DK II, and what is its main electrical power supply?',
    options: [
      { key: 'A', text: 'All-electric gantry crane; 230V / 50Hz' },
      { key: 'B', text: 'Diesel-hydraulic deck crane; 24V DC' },
      { key: 'C', text: 'Electro-hydraulic marine deck crane; 440V / 60Hz' },
      { key: 'D', text: 'Pneumatic pedestal crane; 380V / 50Hz' },
    ],
    answer: 'C',
    explanation: 'It is an electro-hydraulic marine deck crane operating on a 440V / 60Hz main supply.',
  },
  {
    id: 'q3',
    section: 'Crane Introduction, Parts & Components',
    prompt: 'What is the primary function of the Slip Ring Assembly (SR0–SR17) located in the pedestal?',
    options: [
      { key: 'A', text: "To measure the crane's slewing angle for the PLC" },
      { key: 'B', text: 'To cool the hydraulic oil during continuous operation' },
      { key: 'C', text: 'To transmit electrical power and control signals while the crane rotates continuously 360°' },
      { key: 'D', text: 'To lock the slewing platform during heavy weather' },
    ],
    answer: 'C',
    explanation: 'The slip ring assembly maintains electrical power and signal connections during continuous 360° rotation.',
  },
  {
    id: 'q4',
    section: 'Crane Introduction, Parts & Components',
    prompt: 'Why is the Access Ladder E-Stop Button (1S4.2) installed in the pedestal area?',
    options: [
      { key: 'A', text: 'To test the overload lamp before cargo operations' },
      { key: 'B', text: 'To prevent accidental or unintended crane operation while personnel access the crane for inspection or maintenance' },
      { key: 'C', text: 'To switch the crane into fast-speed hoisting mode' },
      { key: 'D', text: 'To turn on the pedestal floodlights automatically' },
    ],
    answer: 'B',
    explanation: 'Activating the ladder E-stop interlock inhibits crane operation to protect personnel during access and servicing.',
  },
  {
    id: 'q5',
    section: 'Crane Introduction, Parts & Components',
    prompt: "In the operator's control cabin, which functions are handled by the Right Operating Desk (3A1 Console)?",
    options: [
      { key: 'A', text: 'Slewing, luffing, and main motor starting' },
      { key: 'B', text: 'System initialization and general status monitoring' },
      { key: 'C', text: 'Hoisting, capacity selection, fast speed mode, working lights, and cabin accessories' },
      { key: 'D', text: 'Emergency stop reset and oil cooler breaker control' },
    ],
    answer: 'C',
    explanation: 'The Right Panel (3A1) controls hoisting, capacity selection, fast speed mode, working lights, and cabin accessories; the Left Panel (2A1) handles slewing, luffing, initialization, and motor start.',
  },
  {
    id: 'q6',
    section: 'Crane Introduction, Parts & Components',
    prompt: 'Where is the Load Pin (1B10.1) typically installed, and what is its purpose?',
    options: [
      { key: 'A', text: 'Inside the pedestal; monitors vessel heeling angle' },
      { key: 'B', text: 'On the boom sheaves; measures the weight of the cargo being lifted' },
      { key: 'C', text: 'In the hydraulic oil tank; monitors oil reservoir level' },
      { key: 'D', text: 'On the slewing ring gear; measures rotational speed' },
    ],
    answer: 'B',
    explanation: 'The load pin (1B10.1) is typically installed on the boom sheaves to measure the lifted load (0–10V signal).',
  },
  {
    id: 'q7',
    section: 'Crane Introduction, Parts & Components',
    prompt: 'What is the purpose of the Aviation Obstruction Warning Light (3S38.2) mounted on the boom/jib?',
    options: [
      { key: 'A', text: 'To illuminate the cargo hold during nighttime operations' },
      { key: 'B', text: 'To warn deck crew when the hook is lowering' },
      { key: 'C', text: 'To make the crane visible to aircraft and helicopters at night or in poor visibility' },
      { key: 'D', text: 'To indicate an active hydraulic pressure fault' },
    ],
    answer: 'C',
    explanation: 'It is a red warning light installed to make the crane visible to aircraft and helicopters at night or in poor visibility.',
  },
  {
    id: 'q8',
    section: 'Crane Introduction, Parts & Components',
    prompt: 'What information does the Heeling/Trim Sensor (1A731) provide to the crane control system?',
    options: [
      { key: 'A', text: 'Hydraulic oil viscosity and temperature' },
      { key: 'B', text: 'Vessel or crane inclination angles so operation stays within limits' },
      { key: 'C', text: 'Wire rope tension during fast hoisting' },
      { key: 'D', text: 'Wind speed at the jib head' },
    ],
    answer: 'B',
    explanation: 'It sends vessel/crane heel and trim angle data to the control system to maintain operational limits.',
  },

  // Section 2: Standard Crane Hand Signals & Operation
  {
    id: 'q9',
    section: 'Standard Crane Hand Signals & Operation',
    prompt: 'According to the standard crane hand signals chart, how do you signal "Emergency Stop"?',
    options: [
      { key: 'A', text: 'One arm extended horizontally, palm facing down, moving back and forth horizontally' },
      { key: 'B', text: 'Both arms extended horizontally, palms facing down, moving arms back and forth horizontally' },
      { key: 'C', text: 'Arm extended downward, index finger pointing down, making small circles' },
      { key: 'D', text: 'Tapping the top of the head with one hand' },
    ],
    answer: 'B',
    explanation: 'Both arms extended horizontally with palms down, moving back and forth, signals Emergency Stop (one arm is standard Stop).',
  },
  {
    id: 'q10',
    section: 'Standard Crane Hand Signals & Operation',
    prompt: 'Which hand signal indicates "Raise Boom / Jib"?',
    options: [
      { key: 'A', text: 'Arm extended horizontally, fingers closed, thumb pointing up' },
      { key: 'B', text: 'Upper arm extended sideways, forearm vertical, index finger pointing up in small circles' },
      { key: 'C', text: 'Arm extended horizontally, fingers closed, thumb pointing down' },
      { key: 'D', text: 'Arm extended horizontally, index finger pointing in the direction of movement' },
    ],
    answer: 'A',
    explanation: 'Arm extended horizontally with fingers closed and thumb up signals Raise Boom / Jib.',
  },
  {
    id: 'q11',
    section: 'Standard Crane Hand Signals & Operation',
    prompt: 'Which crane movement does NOT have a dedicated speed monitor in the lever operation feedback loop?',
    options: [
      { key: 'A', text: 'Hoisting' },
      { key: 'B', text: 'Jib luffing' },
      { key: 'C', text: 'Slewing' },
      { key: 'D', text: 'Fast-speed hoisting' },
    ],
    answer: 'C',
    explanation: 'Hoisting (1S8.1) and jib luffing (1S8.2) have speed monitors; slewing has no slewing speed monitor.',
  },
  {
    id: 'q12',
    section: 'Standard Crane Hand Signals & Operation',
    prompt: 'Under what load range is the fast hoisting mode (selector 3S18.3) designed to operate?',
    options: [
      { key: 'A', text: '0–20 tonnes' },
      { key: 'B', text: '0–35 tonnes' },
      { key: 'C', text: '0–40 tonnes' },
      { key: 'D', text: '0–45 tonnes' },
    ],
    answer: 'B',
    explanation: 'Selector 3S18.3 enables the 0–35 t fast hoisting mode.',
  },

  // Section 3: Electrical, Control & Auxiliary Systems
  {
    id: 'q13',
    section: 'Electrical, Control & Auxiliary Systems',
    prompt: 'What is the rated power of the Main Electric Motor (1.0) shown in the power circuit?',
    options: [
      { key: 'A', text: '1.1 kW (max. 2.6 kW)' },
      { key: 'B', text: '85 kW (max. 120 kW)' },
      { key: 'C', text: '185 kW (max. 280 kW)' },
      { key: 'D', text: '440 kW (max. 600 kW)' },
    ],
    answer: 'C',
    explanation: 'The main motor (1.0) is rated at 185 kW (max. 280 kW).',
  },
  {
    id: 'q14',
    section: 'Electrical, Control & Auxiliary Systems',
    prompt: 'What secondary AC voltages are supplied by Control Transformer 1T3.1 from the 440V supply?',
    options: [
      { key: 'A', text: '230V AC and 28V AC' },
      { key: 'B', text: '220V AC and 12V AC' },
      { key: 'C', text: '110V AC and 24V AC' },
      { key: 'D', text: '400V AC and 48V AC' },
    ],
    answer: 'A',
    explanation: 'Transformer 1T3.1 steps 440V down to 230V AC (control/contactors) and 28V AC (valves).',
  },
  {
    id: 'q15',
    section: 'Electrical, Control & Auxiliary Systems',
    prompt: "What is the main role of PLC 1A6.1 in the crane's electrical control system?",
    options: [
      { key: 'A', text: 'To step down 440V main power to 24V DC' },
      { key: 'B', text: 'To pump pressurized hydraulic oil to the winches' },
      { key: 'C', text: 'To read inputs such as levers and sensors, process logic, and switch outputs like brakes, valves, and relays' },
      { key: 'D', text: 'To act as the mechanical brake for the hoisting drum' },
    ],
    answer: 'C',
    explanation: 'PLC 1A6.1 (PS4-201-MM1) reads lever and sensor inputs, executes its program, and switches outputs.',
  },
];

export function initAssessmentModule(): void {
  const container = document.getElementById('assessmentQuiz');
  const checkBtn = document.getElementById('checkAnswer');
  const resetBtn = document.getElementById('resetAssessment');
  const feedbackEl = document.getElementById('answerFeedback');
  const progressText = document.getElementById('assessmentProgressText');
  const progressBar = document.getElementById('assessmentProgressBar');
  if (!container) return;

  const sections = Array.from(new Set(ASSESSMENT_QUESTIONS.map((q) => q.section)));
  let qNum = 0;

  container.innerHTML = sections
    .map((sec) => {
      const qs = ASSESSMENT_QUESTIONS.filter((q) => q.section === sec);
      const cards = qs
        .map((q) => {
          qNum++;
          const opts = q.options
            .map(
              (o) =>
                `<label class="assessment-opt"><input type="radio" name="${q.id}" value="${o.key}"><span><b>${o.key})</b> ${o.text}</span></label>`
            )
            .join('');
          return `<div class="assessment-card" data-qid="${q.id}"><div class="assessment-q-head"><span class="assessment-q-num">Q${qNum}</span><p class="assessment-q-text">${q.prompt}</p></div><div class="assessment-options">${opts}</div><div class="assessment-q-result" id="res-${q.id}"></div></div>`;
        })
        .join('');
      return `<div class="assessment-section"><h3 class="assessment-section-title">${sec}</h3>${cards}</div>`;
    })
    .join('');

  function updateProgress(): void {
    const total = ASSESSMENT_QUESTIONS.length;
    const answered = ASSESSMENT_QUESTIONS.filter(
      (q) => container!.querySelector<HTMLInputElement>(`input[name="${q.id}"]:checked`) !== null
    ).length;
    if (progressText) progressText.textContent = `${answered} / ${total} answered`;
    if (progressBar) progressBar.style.width = `${(100 * answered) / total}%`;
  }

  container.addEventListener('change', updateProgress);

  checkBtn?.addEventListener('click', () => {
    let correct = 0;
    let unanswered = 0;
    ASSESSMENT_QUESTIONS.forEach((q) => {
      const card = container.querySelector<HTMLElement>(`.assessment-card[data-qid="${q.id}"]`);
      const resEl = document.getElementById(`res-${q.id}`);
      const selected = container.querySelector<HTMLInputElement>(`input[name="${q.id}"]:checked`)?.value;
      card?.classList.remove('is-correct', 'is-wrong');
      if (!selected) {
        unanswered++;
        card?.classList.add('is-wrong');
        if (resEl) {
          resEl.textContent = `Not answered · Correct answer: ${q.answer} — ${q.explanation}`;
          resEl.className = 'assessment-q-result wrong';
        }
      } else if (selected === q.answer) {
        correct++;
        card?.classList.add('is-correct');
        if (resEl) {
          resEl.textContent = `Correct (${q.answer}) — ${q.explanation}`;
          resEl.className = 'assessment-q-result correct';
        }
      } else {
        card?.classList.add('is-wrong');
        if (resEl) {
          resEl.textContent = `Incorrect (selected ${selected}) · Correct answer: ${q.answer} — ${q.explanation}`;
          resEl.className = 'assessment-q-result wrong';
        }
      }
    });
    const total = ASSESSMENT_QUESTIONS.length;
    const pct = Math.round((100 * correct) / total);
    if (feedbackEl) {
      feedbackEl.textContent =
        correct === total
          ? `Score: ${correct} / ${total} (${pct}%) — All answers correct!`
          : `Score: ${correct} / ${total} (${pct}%)${unanswered ? ` · ${unanswered} unanswered` : ''} — Review the highlighted questions above.`;
    }
  });

  resetBtn?.addEventListener('click', () => {
    container.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach((i) => {
      i.checked = false;
    });
    container.querySelectorAll('.assessment-card').forEach((c) => {
      c.classList.remove('is-correct', 'is-wrong');
    });
    container.querySelectorAll('.assessment-q-result').forEach((r) => {
      r.textContent = '';
      r.className = 'assessment-q-result';
    });
    if (feedbackEl) feedbackEl.textContent = '';
    updateProgress();
  });

  updateProgress();
}
