// 24/7 AI Doubt Solver Engine — Offline intelligent step-by-step solver
// Computes exact algebra, quadratic, derivative & arithmetic steps plus rich PCM/B concept explanations.

function fmtNum(n) {
  if (!Number.isFinite(n)) return String(n);
  if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
  return Number(n.toFixed(4)).toString();
}

function trySolveQuadratic(q) {
  const clean = q.replace(/²/g, '^2').replace(/−/g, '-').replace(/\s+/g, '');
  const m = clean.match(/([+-]?\d*(?:\.\d+)?)x\^2([+-]\d*(?:\.\d+)?x)?([+-]\d+(?:\.\d+)?)?=0/i);
  if (!m) return null;
  const aStr = m[1];
  const a = aStr === '' || aStr === '+' ? 1 : aStr === '-' ? -1 : parseFloat(aStr);
  if (!a) return null;
  let b = 0;
  if (m[2]) {
    const bStr = m[2].slice(0, -1);
    b = bStr === '' || bStr === '+' ? 1 : bStr === '-' ? -1 : parseFloat(bStr);
  }
  const c = m[3] ? parseFloat(m[3]) : 0;
  const D = b * b - 4 * a * c;

  const steps = [
    { label: 'Identify Coefficients', body: `Comparing with standard form \`ax² + bx + c = 0\`: **a = ${fmtNum(a)}**, **b = ${fmtNum(b)}**, **c = ${fmtNum(c)}**.` },
    { label: 'Compute Discriminant (D)', body: `D = b² − 4ac = (${fmtNum(b)})² − 4(${fmtNum(a)})(${fmtNum(c)}) = ${fmtNum(b * b)} − (${fmtNum(4 * a * c)}) = **${fmtNum(D)}**.` },
  ];

  let answer;
  if (D > 0) {
    const sD = Math.sqrt(D);
    const r1 = (-b + sD) / (2 * a);
    const r2 = (-b - sD) / (2 * a);
    steps.push({ label: 'Apply Quadratic Formula', body: `Since D > 0, there are two distinct real roots:\nx = (−b ± √D) / (2a) = (${fmtNum(-b)} ± √${fmtNum(D)}) / ${fmtNum(2 * a)}.` });
    steps.push({ label: 'Evaluate Both Roots', body: `x₁ = (${fmtNum(-b)} + ${fmtNum(sD)}) / ${fmtNum(2 * a)} = **${fmtNum(r1)}**\nx₂ = (${fmtNum(-b)} − ${fmtNum(sD)}) / ${fmtNum(2 * a)} = **${fmtNum(r2)}**` });
    answer = `x = ${fmtNum(r1)}  or  x = ${fmtNum(r2)}`;
  } else if (D === 0) {
    const r = -b / (2 * a);
    steps.push({ label: 'Equal Real Roots', body: `Since D = 0, both roots coincide: x = −b / (2a) = ${fmtNum(-b)} / ${fmtNum(2 * a)} = **${fmtNum(r)}**.` });
    answer = `x = ${fmtNum(r)} (repeated root)`;
  } else {
    const real = -b / (2 * a);
    const imag = Math.sqrt(-D) / (2 * a);
    steps.push({ label: 'Complex Conjugate Roots', body: `Since D < 0, there are no real roots. Taking √(${fmtNum(D)}) = i√${fmtNum(-D)}:\nx = (${fmtNum(-b)} ± i${fmtNum(Math.sqrt(-D))}) / ${fmtNum(2 * a)}.` });
    answer = `x = ${fmtNum(real)} ± ${fmtNum(Math.abs(imag))}i`;
  }

  return {
    subject: 'Mathematics',
    title: 'Quadratic Equation — Step-by-Step Solution',
    steps,
    answer,
    tip: `Verify with Vieta’s formulas: Sum of roots = −b/a = ${fmtNum(-b / a)}, Product = c/a = ${fmtNum(c / a)}.`,
  };
}

function trySolveLinear(q) {
  const clean = q.replace(/−/g, '-').replace(/\s+/g, '');
  const m = clean.match(/([+-]?\d*(?:\.\d+)?)x([+-]\d+(?:\.\d+)?)?=([+-]?\d+(?:\.\d+)?)/i);
  if (!m || clean.includes('^2') || clean.includes('²')) return null;
  const aStr = m[1];
  const a = aStr === '' || aStr === '+' ? 1 : aStr === '-' ? -1 : parseFloat(aStr);
  if (!a) return null;
  const b = m[2] ? parseFloat(m[2]) : 0;
  const c = parseFloat(m[3]);
  const rhs = c - b;
  const x = rhs / a;
  return {
    subject: 'Mathematics',
    title: 'Linear Equation — Step-by-Step Solution',
    steps: [
      { label: 'Write the Equation', body: `\`${fmtNum(a)}x ${b >= 0 ? '+' : '−'} ${fmtNum(Math.abs(b))} = ${fmtNum(c)}\`` },
      { label: 'Isolate the x-Term', body: `Subtract ${fmtNum(b)} from both sides: \`${fmtNum(a)}x = ${fmtNum(c)} − (${fmtNum(b)}) = ${fmtNum(rhs)}\`.` },
      { label: 'Divide by Coefficient of x', body: `Divide both sides by ${fmtNum(a)}: \`x = ${fmtNum(rhs)} / ${fmtNum(a)} = ${fmtNum(x)}\`.` },
    ],
    answer: `x = ${fmtNum(x)}`,
    tip: `Plug back into LHS: ${fmtNum(a)}(${fmtNum(x)}) + (${fmtNum(b)}) = ${fmtNum(a * x + b)} ✓`,
  };
}

function trySolvePowerDerivative(q) {
  const m = q.match(/(?:derivative|differentiate|d\/dx)\s*(?:of)?\s*([+-]?\d*)?\s*x\s*\^\s*([+-]?\d+)/i);
  if (!m) return null;
  const k = m[1] === '' || m[1] === '+' || !m[1] ? 1 : m[1] === '-' ? -1 : parseFloat(m[1]);
  const n = parseFloat(m[2]);
  const newK = k * n;
  const newN = n - 1;
  const expr = newN === 0 ? `${fmtNum(newK)}` : newN === 1 ? `${fmtNum(newK)}x` : `${fmtNum(newK)}x^${fmtNum(newN)}`;
  return {
    subject: 'Mathematics',
    title: 'Differentiation — Power Rule Solution',
    steps: [
      { label: 'Identify Function & Rule', body: `We need \`d/dx [${fmtNum(k)}x^${fmtNum(n)}]\`. Use the **Power Rule**: \`d/dx (k·xⁿ) = k·n·xⁿ⁻¹\`.` },
      { label: 'Multiply Coefficient by Exponent', body: `New coefficient = ${fmtNum(k)} × ${fmtNum(n)} = **${fmtNum(newK)}**.` },
      { label: 'Decrease Exponent by 1', body: `New exponent = ${fmtNum(n)} − 1 = **${fmtNum(newN)}**.` },
    ],
    answer: `d/dx = ${expr}`,
    tip: 'Remember: the derivative of a constant is always 0, and if the function is composite (like (2x+1)³), apply the **Chain Rule**.',
  };
}

const KNOWLEDGE_BASE = [
  {
    keys: ['gauss', 'flux', 'electric field', 'electrostatic', 'coulomb', 'dipole'],
    subject: 'Physics',
    title: 'Electrostatics & Gauss’s Law — Explained Step by Step',
    steps: [
      { label: 'Core Principle', body: `**Gauss’s Law** states that total electric flux through any closed Gaussian surface equals enclosed charge divided by ε₀: \`Φ = ∮ E · dA = q_in / ε₀\`.` },
      { label: 'Choose the Right Gaussian Surface', body: 'Use symmetry so E is constant and either parallel (θ = 0°) or perpendicular (θ = 90°) to dA:\n• Point/spherical charge → **Sphere**\n• Infinite line charge → **Coaxial cylinder**\n• Infinite charged sheet → **Pillbox cylinder**' },
      { label: 'Compute Flux & Field', body: 'Write \`E · A = q_in / ε₀\`, substitute enclosed charge (using λL, σA, or ρV), and isolate E.' },
      { label: 'Common Applications', body: '• Line charge: \`E = λ / (2πε₀r)\`\n• Thin sheet: \`E = σ / (2ε₀)\`\n• Solid sphere (inside r < R): \`E = kQr / R³\`' },
    ],
    answer: '∮ E · dA = q_enclosed / ε₀',
    tip: 'Charges *outside* the Gaussian surface still affect **E** at individual points, even though their net contribution to total **flux** is zero!',
  },
  {
    keys: ['projectile', 'range', 'max height', 'time of flight', 'trajectory'],
    subject: 'Physics',
    title: 'Projectile Motion — Complete Breakdown',
    steps: [
      { label: 'Resolve Initial Velocity', body: 'Split launch velocity u (at angle θ with horizontal) into two independent axes:\n• Horizontal: \`u_x = u cosθ\` (constant, a_x = 0)\n• Vertical: \`u_y = u sinθ\` (acceleration a_y = −g)' },
      { label: 'Time of Flight (T)', body: 'At landing, vertical displacement y = 0: \`0 = (u sinθ)T − ½gT²\` ⇒ **T = 2u sinθ / g**.' },
      { label: 'Maximum Height (H)', body: 'At the peak, v_y = 0: \`0 = u²sin²θ − 2gH\` ⇒ **H = u² sin²θ / (2g)**.' },
      { label: 'Horizontal Range (R)', body: 'Multiply u_x × T: \`R = u² sin(2θ) / g\`. Range is maximum at **θ = 45°** (`R_max = u²/g`).' },
    ],
    answer: 'T = 2u sinθ/g  |  H = u² sin²θ/2g  |  R = u² sin2θ/g',
    tip: 'Complementary angles θ and (90° − θ) give the **exact same horizontal range R** for the same launch speed!',
  },
  {
    keys: ['ohm', 'kirchhoff', 'resistor', 'circuit', 'current', 'voltage', 'resistance', 'parallel', 'series'],
    subject: 'Physics',
    title: 'Current Electricity & Circuit Analysis',
    steps: [
      { label: 'Ohm’s Law', body: 'For ohmic conductors at constant temperature: **V = I · R**, and electrical power is **P = VI = I²R = V²/R**.' },
      { label: 'Simplify Resistor Networks', body: '• **Series** (same current): \`R_eq = R₁ + R₂ + ...\`\n• **Parallel** (same voltage): \`1/R_eq = 1/R₁ + 1/R₂ + ...\`' },
      { label: 'Apply Kirchhoff’s Laws (if complex)', body: '• **KCL (Junction)**: Σ I_in = Σ I_out (charge conservation)\n• **KVL (Loop)**: Σ ΔV = 0 around any closed loop (energy conservation)' },
    ],
    answer: 'V = IR  |  ΣI_in = ΣI_out  |  ΣΔV = 0',
    tip: 'For two resistors in parallel, use the quick shortcut: **R_eq = (R₁ · R₂) / (R₁ + R₂)**.',
  },
  {
    keys: ['sn1', 'sn2', 'substitution', 'nucleophilic', 'carbocation', 'organic'],
    subject: 'Chemistry',
    title: 'SN1 vs SN2 Reaction Mechanisms — Clear Comparison',
    steps: [
      { label: 'Check the Substrate (Alkyl Halide)', body: '• **SN2** needs low steric hindrance: **CH₃ > 1° > 2° ≫ 3°**\n• **SN1** needs a stable carbocation: **3° > 2° > 1°** (allylic/benzylic very fast!)' },
      { label: 'Check Nucleophile & Solvent', body: '• **SN2**: Strong nucleophile (CN⁻, I⁻, RO⁻) + **polar aprotic solvent** (DMSO, Acetone, DMF).\n• **SN1**: Weak nucleophile (H₂O, ROH) + **polar protic solvent** (stabilizes ions).' },
      { label: 'Stereochemistry & Rearrangement', body: '• **SN2**: Concerted 1-step backside attack → **100% Walden inversion**, NO rearrangement.\n• **SN1**: 2-step via planar carbocation → **racemization**, **1,2-hydride/methyl shift possible**!' },
    ],
    answer: '3° + weak Nu + protic = SN1  |  1° + strong Nu + aprotic = SN2',
    tip: 'In **2° alkyl halides**, let the nucleophile strength and solvent be the tie-breaker!',
  },
  {
    keys: ['ph', 'buffer', 'molarity', 'mole', 'equilibrium', 'kp', 'kc', 'acid', 'base'],
    subject: 'Chemistry',
    title: 'Ionic Equilibrium, pH & Buffer Calculations',
    steps: [
      { label: 'Identify Acid/Base Type', body: 'Determine whether the species is a **strong electrolyte** (100% ionized), **weak acid/base** (partial α), or a **buffer mixture** (weak acid + conjugate base salt).' },
      { label: 'Choose the Exact Formula', body: '• Strong acid: \`pH = −log₁₀[H⁺]\`\n• Weak acid: \`[H⁺] = √(Ka · C)\` ⇒ \`pH = ½(pKa − log C)\`\n• Acidic buffer (Henderson): \`pH = pKa + log([Salt]/[Acid])\`' },
      { label: 'Cross-Check with pOH', body: 'At 25°C, always verify \`pH + pOH = 14\`. For a base, calculate **pOH first**, then subtract from 14.' },
    ],
    answer: 'pH = −log₁₀[H⁺]   |   pH + pOH = 14 (at 25°C)',
    tip: 'Trap alert for NEET/JEE: **10⁻⁸ M HCl** does NOT have pH 8! You must add water’s H⁺ (10⁻⁷ M), giving `[H⁺] = 1.1 × 10⁻⁷ M` ⇒ **pH ≈ 6.96**.',
  },
  {
    keys: ['photosynthesis', 'calvin', 'light reaction', 'chlorophyll', 'atp', 'nadph'],
    subject: 'Biology',
    title: 'Photosynthesis — Light vs Dark Reaction Summary',
    steps: [
      { label: 'Overall Balanced Equation', body: '\`6CO₂ + 12H₂O → C₆H₁₂O₆ + 6O₂ + 6H₂O\` (in presence of light & chlorophyll).' },
      { label: 'Light Reaction (Thylakoid Membrane)', body: 'Light energy splits water (**photolysis** via PS II), releasing O₂ and producing **ATP** and **NADPH** through non-cyclic/cyclic photophosphorylation.' },
      { label: 'Calvin Cycle / Dark Reaction (Stroma)', body: 'Three stages: **1. Carboxylation** (RuBP + CO₂ catalyzed by **RuBisCO** → 3-PGA), **2. Reduction** (uses ATP + NADPH → G3P), **3. Regeneration** of RuBP.' },
      { label: 'Energy Cost per Glucose', body: 'Fixing 6 CO₂ (1 glucose) requires **18 ATP** and **12 NADPH** in C3 plants.' },
    ],
    answer: '1 Glucose = 6 CO₂ + 18 ATP + 12 NADPH (C3 Cycle)',
    tip: 'NEET favorite: **RuBisCO** is the most abundant enzyme in the world, and O₂ released in photosynthesis comes strictly from **H₂O**, not CO₂!',
  },
  {
    keys: ['mitosis', 'meiosis', 'dna', 'rna', 'genetics', 'mendel', 'chromosome', 'operon'],
    subject: 'Biology',
    title: 'Cell Division & Genetics — Key Concept Walkthrough',
    steps: [
      { label: 'Mitosis vs Meiosis', body: '• **Mitosis (Equational)**: 2n → two **2n** identical daughter cells (growth & repair).\n• **Meiosis (Reductional)**: 2n → four **n** genetically distinct gametes.' },
      { label: 'Crossing Over (Must Know!)', body: 'Occurs during **Pachytene** of Prophase I (Meiosis I), mediated by the enzyme **recombinase**.' },
      { label: 'Genetics Quick Ratios', body: '• Monohybrid F₂: Phenotypic **3:1**, Genotypic **1:2:1**\n• Dihybrid F₂: Phenotypic **9:3:3:1**' },
    ],
    answer: 'Crossing over = Pachytene (Prophase I)  |  Dihybrid ratio = 9:3:3:1',
    tip: 'Remember the Prophase I sequence mnemonic: **L**azy **Z**ebras **P**lay **D**uring **D**awn (Leptotene, Zygotene, Pachytene, Diplotene, Diakinesis).',
  },
  {
    keys: ['integration', 'integral', 'king', 'calculus', 'limit', 'continuity'],
    subject: 'Mathematics',
    title: 'Definite Integration & King’s Property Strategy',
    steps: [
      { label: 'Check Symmetry First', body: 'If limits are **−a to a**, test whether f(−x) = −f(x) (odd → answer **0**) or f(−x) = f(x) (even → **2 ∫[0 to a] f(x) dx**).' },
      { label: 'Apply King’s Property', body: 'Let `I = ∫[a to b] f(x) dx`. Replace `x` with `(a + b − x)`:\n`I = ∫[a to b] f(a + b − x) dx`.' },
      { label: 'Add Both Forms', body: 'Usually the denominators match, so `2I = ∫[a to b] 1 dx = (b − a)` ⇒ **I = (b − a) / 2**.' },
    ],
    answer: 'I = ∫[a to b] f(a + b − x) dx',
    tip: 'For limits `[0 to π/2]` with `sin(x)` and `cos(x)` in symmetric form, King’s rule almost always yields **π/4** in two lines!',
  },
  {
    keys: ['newton', 'friction', 'tension', 'pulley', 'force', 'f=ma', 'acceleration', 'momentum'],
    subject: 'Physics',
    title: 'Newton’s Laws & Free-Body Diagram (FBD) Method',
    steps: [
      { label: 'Isolate Each Object (FBD)', body: 'Draw every real force acting *on* the body: weight **mg** (downward), Normal **N** (perpendicular to surface), Tension **T** (away from body along string), and Friction **f** (opposes relative motion).' },
      { label: 'Choose Convenient Axes', body: 'On an incline of angle θ, choose x-axis along the plane (`mg sinθ` downslope) and y-axis perpendicular (`N = mg cosθ`).' },
      { label: 'Apply ΣF = ma', body: 'Write force balance for each axis separately. Solve simultaneous equations for acceleration **a** and tension **T**.' },
    ],
    answer: 'ΣF_net = m · a   |   f_max = μ_s · N',
    tip: 'Always check whether the object actually slips: compare driving force against **maximum static friction (μ_s N)** before using kinetic friction (μ_k N)!',
  },
  {
    keys: ['time management', 'schedule', 'revision', 'strategy', 'study plan', 'exam tip', 'mock test', 'stress'],
    subject: 'Exam Strategy',
    title: 'Smart Preparation & Revision Plan for Coaching Students',
    steps: [
      { label: 'Daily 3-Block Study Split', body: '• **40%** Concept revision & formula recall (use Vault Formula Sheets)\n• **45%** Timed PYQ & DPP problem solving\n• **15%** Error-log review (mistakes you made in mocks/DPPs)' },
      { label: 'Mock Test Attempt Strategy', body: 'Solve in **3 rounds**: (1) Direct formula/memory questions first, (2) Moderate calculations second, (3) Lengthy/tricky questions last. Never get stuck > 2.5 minutes on a single question.' },
      { label: 'Active Doubt Resolution', body: 'Solve a doubt the same day — test it here in AI Doubt Solver first, and escalate tricky edge cases to your batch teacher in **Ask Sir**!' },
    ],
    answer: 'Consistent 20–30 PYQs/day + Same-day Error Log = Guaranteed Rank Jump',
    tip: 'Keep a separate thin notebook called **"Mistake Register"** — reviewing only that 2 days before an exam beats re-reading whole chapters.',
  },
];

export function solveDoubt(question) {
  const q = String(question || '').trim();
  const low = q.toLowerCase();

  // 1. Exact math solvers
  const quad = trySolveQuadratic(q);
  if (quad) return quad;

  const deriv = trySolvePowerDerivative(q);
  if (deriv) return deriv;

  const lin = trySolveLinear(q);
  if (lin) return lin;

  // 2. Knowledge base match
  let best = null;
  let bestScore = 0;
  for (const entry of KNOWLEDGE_BASE) {
    let score = 0;
    for (const k of entry.keys) {
      if (low.includes(k)) score += k.length > 5 ? 3 : 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }
  if (best && bestScore >= 2) {
    return {
      subject: best.subject,
      title: best.title,
      steps: best.steps,
      answer: best.answer,
      tip: best.tip,
    };
  }

  // 3. Detect simple subject from words for structured framework response
  let subject = 'General';
  if (/velocity|force|energy|wave|optic|lens|mirror|charge|magnet|heat|thermo|torque|momentum/.test(low)) subject = 'Physics';
  else if (/atom|bond|mole|reaction|alkane|alkene|benzene|acid|base|salt|gas|solution|enthalpy/.test(low)) subject = 'Chemistry';
  else if (/matrix|vector|probab|trig|sin|cos|tan|log|series|sequence|circle|parabola|triangle|solve/.test(low)) subject = 'Mathematics';
  else if (/cell|blood|heart|kidney|plant|hormone|enzyme|protein|gene|brain|nerve|lung/.test(low)) subject = 'Biology';

  return {
    subject,
    title: `${subject} Doubt — Structured Problem-Solving Framework`,
    steps: [
      { label: 'Step 1: Parse Given Information', body: `Read **"${q.slice(0, 120)}${q.length > 120 ? '…' : ''}"** carefully. List all known values with SI units and identify the exact unknown quantity or concept being asked.` },
      { label: 'Step 2: Recall Core Law / Formula', body: `Identify which chapter this belongs to in **${subject}** and check the matching Formula Sheet or PYQ notes in your **Batch Notes & PYQ Vault**.` },
      { label: 'Step 3: Break Into Sub-Steps', body: 'Simplify algebraically before substituting numbers. Watch for sign conventions, unit conversions (cm → m, °C → K, μC → C), and limiting cases.' },
      { label: 'Step 4: Sanity Check', body: 'Verify dimensions/units of your final answer and check if the magnitude makes physical or logical sense.' },
    ],
    answer: `Need a verified teacher solution? Click "Escalate to Ask Sir" below to send this directly to your ${subject} faculty!`,
    tip: 'Tip: Include exact numbers or equations (like `2x^2 - 7x + 3 = 0`, `derivative of x^4`, or keywords like `Gauss law`, `SN1 vs SN2`, `projectile motion`) for instant worked calculations.',
  };
}

export const QUICK_DOUBT_PROMPTS = [
  { subject: 'Mathematics', text: 'Solve 2x^2 - 7x + 3 = 0 step by step' },
  { subject: 'Physics', text: 'Explain Gauss Law and its key applications' },
  { subject: 'Chemistry', text: 'Compare SN1 vs SN2 reaction mechanisms' },
  { subject: 'Physics', text: 'Derive Projectile Motion formulas (T, H, R)' },
  { subject: 'Biology', text: 'Explain Calvin cycle & light reaction in photosynthesis' },
  { subject: 'Mathematics', text: 'Find derivative of 5x^3' },
  { subject: 'Chemistry', text: 'How to calculate pH of an acidic buffer?' },
  { subject: 'Exam Strategy', text: 'Best daily revision & mock test strategy' },
];
