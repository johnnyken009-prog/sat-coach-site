const TEACHER_CODE = 'SAT-ADMIN-2026';

const el = (id) => document.getElementById(id);
const setupCard = el('setupCard'), testCard = el('testCard'), resultsCard = el('resultsCard'), teacherCard = el('teacherCard');
const moduleTitle = el('moduleTitle'), qNum = el('qNum'), qTotal = el('qTotal'), topicBadge = el('topicBadge');
const moduleTimerText = el('moduleTimerText');
const flashOverlay = el('flashOverlay'), mascot = el('mascot'), mascotMood = el('mascotMood');
const questionText = el('questionText'), choicesWrap = el('choices'), nextBtn = el('nextBtn'), skipBtn = el('skipBtn');
const calcWrap = el('calcWrap'), desmosStatus = el('desmosStatus'), fallbackCalc = el('fallbackCalc');
const calcExpr = el('calcExpr'), calcEvalBtn = el('calcEvalBtn'), calcResult = el('calcResult');
const startBtn = el('startBtn'), retakeBtn = el('retakeBtn'), weakPracticeBtn = el('weakPracticeBtn'), worksheetBtn = el('worksheetBtn');
const scoreLine = el('scoreLine'), estScoreLine = el('estScoreLine'), strengths = el('strengths'), weaknesses = el('weaknesses');
const explanations = el('explanations'), studyGuide = el('studyGuide'), practiceNote = el('practiceNote');

const studentNameInput = el('studentName'), modeSelect = el('modeSelect'), questionCount = el('questionCount'), timeBudget = el('timeBudget');
const desmosApiKeyInput = el('desmosApiKey'), calcTestBtn = el('calcTestBtn');
const cloudStudentId = el('cloudStudentId'), supabaseUrl = el('supabaseUrl'), supabaseKey = el('supabaseKey');
const pushCloudBtn = el('pushCloudBtn'), pullCloudBtn = el('pullCloudBtn'), cloudStatus = el('cloudStatus');

const openTeacherBtn = el('openTeacherBtn');
const teacherCode = el('teacherCode'), teacherLoginBtn = el('teacherLoginBtn'), teacherPanel = el('teacherPanel');
const teacherSummary = el('teacherSummary'), teacherWeakTopics = el('teacherWeakTopics'), teacherHeatmap = el('teacherHeatmap');
const teacherRisk = el('teacherRisk'), studentTable = el('studentTable'), exportCsvBtn = el('exportCsvBtn'), clearDataBtn = el('clearDataBtn');

let activeStudent = '', currentFlow = 'diagnostic', currentModule = 'Module';
let test = [], idx = 0, selected = null, answers = [], lastWeakTopics = [];
let moduleSecondsLeft = 0, moduleTimer = null;
let desmos = null, desmosLoadPromise = null;
let recentlyUsedQuestionKeys = JSON.parse(localStorage.getItem('satRecentQ') || '[]');
let desmosApiKey = localStorage.getItem('satCoachDesmosKey') || '91cc1cc9b57a4c08a8c85db1e0e5323b';

desmosApiKeyInput.value = desmosApiKey;
supabaseUrl.value = localStorage.getItem('satSupabaseUrl') || '';
supabaseKey.value = localStorage.getItem('satSupabaseKey') || '';

const randInt = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = randInt(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const levelFor = (i, total) => (i / total < 0.34 ? 'easy' : i / total < 0.74 ? 'medium' : 'hard');
const makeMCQ = (section, topic, calculator, q, correct, wrong, difficulty='medium') => {
  const choices = shuffle([correct, ...wrong.slice(0, 3)]);
  return { section, topic, calculator, q, choices, answer: choices.indexOf(correct), difficulty };
};

function triggerFeedback(isCorrect){
  flashOverlay.classList.remove('good','bad');
  mascot.classList.remove('good','bad','neutral');
  if (isCorrect){
    flashOverlay.classList.add('good');
    mascot.classList.add('good');
    mascot.textContent = '😄';
    mascotMood.textContent = 'Nice! Mascot is happy.';
  } else {
    flashOverlay.classList.add('bad');
    mascot.classList.add('bad');
    mascot.textContent = '😵';
    mascotMood.textContent = 'Oops. Mascot took a hit — lock back in.';
  }
  setTimeout(()=>{
    flashOverlay.classList.remove('good','bad');
    mascot.classList.remove('good','bad');
    mascot.classList.add('neutral');
    mascot.textContent = '🤖';
    mascotMood.textContent = 'Mascot is focused.';
  }, 420);
}

function genBank() {
  const out = [];
  for (let i=0;i<40;i++){ const a=randInt(2,8),b=randInt(-9,9),c=randInt(2,8),x=randInt(-8,8),d=a*x+b-c*x; out.push(makeMCQ('Math','Linear Equations',false,`Solve for x: ${a}(x ${b>=0?'+':'-'} ${Math.abs(b)}) = ${c}x ${d>=0?'+':'-'} ${Math.abs(d)}`,`${x}`,[`${x+1}`,`${x-1}`,`${-x}`],levelFor(i,40))); }

  for (let i=0;i<26;i++){
    const m=randInt(-9,9), n=randInt(2,7), x=randInt(-6,8);
    const rhs = n*x + m;
    const correct = (rhs - m) / n;
    const signTrap = (rhs + m) / n;
    const distTrap = (rhs - m);
    out.push(makeMCQ('Math','Algebra Traps',false,
      `Solve for x: ${n}(x ${m>=0?'+':'-'} ${Math.abs(m)}) = ${rhs}`,
      `${correct}`,
      [`${signTrap}`,`${distTrap}`,`${-correct}`],levelFor(i,26)
    ));
  }
  for (let i=0;i<30;i++){ const p=randInt(-6,6),q=randInt(-6,6),x=randInt(-4,6),y=x*x+p*x+q; out.push(makeMCQ('Math','Functions',false,`If f(x)=x^2 ${p>=0?'+':'-'} ${Math.abs(p)}x ${q>=0?'+':'-'} ${Math.abs(q)}, what is f(${x})?`,`${y}`,[`${y+2}`,`${y-2}`,`${x*x+p+q}`],levelFor(i,30))); }
  for (let i=0;i<26;i++){ const x1=randInt(-5,5),y1=randInt(-6,12),dx=randInt(1,6),m=randInt(-4,5)||2,x2=x1+dx,y2=y1+m*dx; out.push(makeMCQ('Math','Slope',false,`A line passes through (${x1}, ${y1}) and (${x2}, ${y2}). What is the slope?`,`${m}`,[`${m+1}`,`${m-1}`,`${dx}`],levelFor(i,26))); }
  for (let i=0;i<30;i++){ const r1=randInt(1,9),r2=randInt(1,9),b=-(r1+r2),c=r1*r2; out.push(makeMCQ('Math','Quadratics',true,`x^2 ${b>=0?'+':'-'} ${Math.abs(b)}x ${c>=0?'+':'-'} ${Math.abs(c)} = 0 has roots:`,`${r1} and ${r2}`,[`${r1+1} and ${r2-1}`,`${r1+r2} and 1`,`${-r1} and ${-r2}`],levelFor(i,30))); }
  for (let i=0;i<24;i++){ const l=randInt(4,18),w=randInt(3,14),p=2*(l+w); out.push(makeMCQ('Math','Word Problems',true,`A rectangle has perimeter ${p}. If length is ${l}, what is width?`,`${w}`,[`${w+1}`,`${p-l}`,`${w-1}`],levelFor(i,24))); }

  for (let i=0;i<22;i++){
    const miles=randInt(12,90), hrs=randInt(2,9);
    const rate = +(miles/hrs).toFixed(2);
    const unitTrap = +(hrs/miles).toFixed(2);
    out.push(makeMCQ('Math','Rate & Units',true,
      `A car travels ${miles} miles in ${hrs} hours. What is the average speed in miles per hour?`,
      `${rate}`,
      [`${unitTrap}`,`${miles-hrs}`,`${miles+hrs}`],levelFor(i,22)
    ));
  }

  const gp=[['The team is winning because it practiced hard.','The team are winning because it practiced hard.'],['Each of the students has a laptop.','Each of the students have a laptop.'],['Neither option is ideal.','Neither options are ideal.']];
  for (let i=0;i<34;i++){ const g=gp[i%gp.length]; out.push(makeMCQ('RW','Grammar Agreement',false,'Choose the grammatically correct sentence.',g[0],[g[1],'The writer have improved.','The sentence are clear.'],levelFor(i,34))); }
  const ts=[['consequently','however','for example','meanwhile'],['therefore','nevertheless','for instance','similarly']];
  for (let i=0;i<28;i++){ const t=ts[i%ts.length]; out.push(makeMCQ('RW','Transitions',false,'Lena studied for weeks; ___, she felt calm on test day.',t[0],[t[1],t[2],t[3]],levelFor(i,28))); }
  const cs=[['Because it was raining, the game was canceled.','Due to the fact that it was raining, the game was canceled.','It was raining, and for that reason, the game was canceled.','The game was canceled on account of rain occurring.']];
  for (let i=0;i<24;i++){ const c=cs[0]; out.push(makeMCQ('RW','Concision',false,'Which choice is most concise and clear?',c[0],[c[1],c[2],c[3]],levelFor(i,24))); }
  const vs=[['reliable','ambiguous','inconsistent','tentative'],['precise','vague','uncertain','contradictory']];
  for (let i=0;i<24;i++){ const v=vs[i%vs.length]; out.push(makeMCQ('RW','Vocab in Context',false,'The scientist\'s results were so ___ that other labs reproduced them exactly.',v[0],[v[1],v[2],v[3]],levelFor(i,24))); }
  for (let i=0;i<20;i++){ out.push(makeMCQ('RW','Rhetorical Purpose',false,'Which sentence best introduces evidence?','For example, a 2024 study found a 20% increase.',['This proves everything.','People think many things.','That is interesting to note.'],levelFor(i,20))); }

  const passages = [
    'Passage: A city replaced diesel buses with electric buses and measured air quality for one year. Pollution dropped most near high-traffic schools.',
    'Passage: A researcher tested two study methods. Students who spaced practice over several days remembered more than students who crammed.',
    'Passage: A museum changed labels to simpler language. Visitor surveys later showed higher comprehension and longer time spent at exhibits.'
  ];
  for (let i=0;i<24;i++){
    const psg = passages[i%passages.length];
    out.push(makeMCQ('RW','Inference',false,`${psg} Which conclusion is best supported?`,
      'The intervention likely improved the measured outcome.',
      ['The intervention solved every related problem.','No other factors could affect the outcome.','The results are irrelevant outside the study.'],levelFor(i,24)));
  }
  for (let i=0;i<24;i++){
    const psg = passages[i%passages.length];
    out.push(makeMCQ('RW','Command of Evidence',false,`${psg} Which quote would best support the claim that changes were effective?`,
      '“After the change, the measured metric improved compared with baseline.”',
      ['“Many people have opinions about this issue.”','“The topic is complicated and has a long history.”','“Some participants were interviewed before data collection.”'],levelFor(i,24)));
  }
  return out;
}
const BANK = genBank();

function explainFor(q) {
  const map = {
    'Linear Equations':'Isolate x by distributing then combining like terms on each side.',
    'Functions':'Substitute the given x carefully, then follow order of operations.',
    'Slope':'Use slope = (y2 - y1)/(x2 - x1), often called rise/run.',
    'Quadratics':'Factor the quadratic and set each factor equal to zero.',
    'Word Problems':'Translate words to an equation first; solve after setup.',
    'Algebra Traps':'Watch sign flips and distribute carefully before isolating x.',
    'Rate & Units':'Use rate = distance/time and confirm units in final answer.',
    'Grammar Agreement':'Match subject and verb number (singular/plural).',
    'Transitions':'Pick a connector that matches the sentence relationship.',
    'Concision':'Choose the shortest grammatically correct option with same meaning.',
    'Vocab in Context':'Use nearby context clues, not just dictionary feeling.',
    'Rhetorical Purpose':'Select the choice that directly supports the claim with evidence.',
    'Inference':'Pick only what the passage supports; avoid extreme overclaims.',
    'Command of Evidence':'Choose the evidence that directly matches the exact claim wording.'
  };
  return map[q.topic] || 'Use elimination and verify the exact wording before selecting.';
}

function markRecent(qs){ qs.forEach(q=>recentlyUsedQuestionKeys.push(`${q.topic}|${q.q}`)); recentlyUsedQuestionKeys=recentlyUsedQuestionKeys.slice(-220); localStorage.setItem('satRecentQ',JSON.stringify(recentlyUsedQuestionKeys)); }

function pickFromPool(pool, n){
  const fresh=pool.filter(q=>!recentlyUsedQuestionKeys.includes(`${q.topic}|${q.q}`));
  let out=shuffle(fresh).slice(0,Math.min(n,fresh.length));
  if(out.length<n) out=[...out,...shuffle(pool.filter(q=>!out.includes(q))).slice(0,n-out.length)];
  out=shuffle(out); markRecent(out); return out;
}

function pickAdaptive(pool, n){
  const p = pool.filter(q=>!recentlyUsedQuestionKeys.includes(`${q.topic}|${q.q}`));
  const work = p.length>=n ? p : pool;
  const e=shuffle(work.filter(x=>x.difficulty==='easy')).slice(0,Math.round(n*.35));
  const m=shuffle(work.filter(x=>x.difficulty==='medium')).slice(0,Math.round(n*.4));
  const h=shuffle(work.filter(x=>x.difficulty==='hard')).slice(0,n-e.length-m.length);
  const out=shuffle([...e,...m,...h]); markRecent(out); return out;
}

function pickByBlueprint(section, total) {
  const blueprints = {
    RW: [
      ['Inference', 0.18], ['Command of Evidence', 0.16], ['Grammar Agreement', 0.2],
      ['Transitions', 0.16], ['Concision', 0.15], ['Vocab in Context', 0.15]
    ],
    Math: [
      ['Linear Equations', 0.2], ['Functions', 0.18], ['Algebra Traps', 0.12],
      ['Quadratics', 0.18], ['Rate & Units', 0.14], ['Word Problems', 0.1], ['Slope', 0.08]
    ]
  };
  const sectionPool = BANK.filter(q => q.section === section);
  let out = [];
  for (const [topic, weight] of blueprints[section]) {
    const target = Math.max(1, Math.round(total * weight));
    const topicPool = sectionPool.filter(q => q.topic === topic);
    out.push(...pickAdaptive(topicPool, Math.min(target, topicPool.length)));
  }
  if (out.length > total) out = shuffle(out).slice(0, total);
  if (out.length < total) out.push(...pickAdaptive(sectionPool.filter(q => !out.includes(q)), total - out.length));
  return shuffle(out.slice(0, total));
}

function estimateSectionScore(pct){ return Math.max(200, Math.min(800, Math.round(200 + (pct/100)*600))); }
function topicRows(ans){
  const o={}; ans.forEach(a=>{ const t=a.q.topic; o[t]??={section:a.q.section,topic:t,total:0,correct:0}; o[t].total++; if(a.correct) o[t].correct++; });
  return Object.values(o).map(r=>({...r,rate:r.correct/r.total}));
}

function startModuleTimer(seconds) {
  if (moduleTimer) clearInterval(moduleTimer);
  moduleSecondsLeft = seconds;
  const render = () => {
    const mm = String(Math.floor(moduleSecondsLeft / 60)).padStart(2,'0');
    const ss = String(moduleSecondsLeft % 60).padStart(2,'0');
    moduleTimerText.textContent = `Time: ${mm}:${ss}`;
  };
  render();
  moduleTimer = setInterval(() => {
    moduleSecondsLeft -= 1;
    if (moduleSecondsLeft <= 0) {
      clearInterval(moduleTimer);
      moduleTimer = null;
      moduleTimerText.textContent = 'Time: 00:00';
      testCard.classList.add('hidden');
      resultsCard.classList.remove('hidden');
      showResults();
      if(finishResolver){ const r=finishResolver; finishResolver=null; r(); }
      return;
    }
    render();
  }, 1000);
}

function startCustomTest(questions, flow='diagnostic', mod='Module', seconds=1800){
  test=questions; idx=0; answers=[]; selected=null; currentFlow=flow; currentModule=mod;
  setupCard.classList.add('hidden'); resultsCard.classList.add('hidden'); testCard.classList.remove('hidden');
  startModuleTimer(seconds);
  renderQ();
}

async function runFullSatAdaptive(){
  const rwPool = BANK.filter(q=>q.section==='RW');
  const mPool = BANK.filter(q=>q.section==='Math');

  startCustomTest(pickByBlueprint('RW', 18), 'fullsat', 'RW Module 1', 32*60);
  await waitForFinish();
  const rw1 = answers.filter(a=>a.q.section==='RW'); const rw1Pct = Math.round(rw1.filter(a=>a.correct).length / rw1.length * 100);
  const rw2Pool = rwPool.filter(q=> rw1Pct>=65 ? q.difficulty!=='easy' : q.difficulty!=='hard');

  startCustomTest(pickAdaptive(rw2Pool, 18), 'fullsat', 'RW Module 2', 32*60);
  await waitForFinish();

  startCustomTest(pickByBlueprint('Math', 22), 'fullsat', 'Math Module 1', 35*60);
  await waitForFinish();
  const m1 = answers.filter(a=>a.q.section==='Math'); const m1Pct = Math.round(m1.filter(a=>a.correct).length / m1.length * 100);
  const m2Pool = mPool.filter(q=> m1Pct>=65 ? q.difficulty!=='easy' : q.difficulty!=='hard');

  startCustomTest(pickAdaptive(m2Pool, 22), 'fullsat', 'Math Module 2', 35*60);
}

let finishResolver = null;
const waitForFinish = () => new Promise(res => finishResolver = res);

function renderQ(){
  const q=test[idx]; moduleTitle.textContent = currentModule;
  qNum.textContent = idx+1; qTotal.textContent = test.length; topicBadge.textContent = `${q.section} • ${q.topic} • ${q.difficulty}`;
  questionText.textContent = q.q; choicesWrap.innerHTML=''; selected=null; nextBtn.disabled=true;
  q.choices.forEach((c,i)=>{ const b=document.createElement('button'); b.className='choice'; b.textContent=`${String.fromCharCode(65+i)}) ${c}`; b.onclick=()=>{ [...document.querySelectorAll('.choice')].forEach(x=>x.classList.remove('selected')); b.classList.add('selected'); selected=i; nextBtn.disabled=false;}; choicesWrap.appendChild(b); });

  if(q.calculator){ calcWrap.classList.remove('hidden'); loadDesmosScript().then(()=>{ if(ensureDesmos()){ desmos.setBlank(); setTimeout(()=>desmos.resize(),25);} }); }
  else { calcWrap.classList.add('hidden'); fallbackCalc.classList.add('hidden'); }
}

function next(){
  const q=test[idx];
  const correct = selected===q.answer;
  triggerFeedback(correct);
  answers.push({q,selected,correct,skipped:selected===null,module:currentModule});
  idx++;
  if(idx>=test.length){ if(moduleTimer){ clearInterval(moduleTimer); moduleTimer=null; } testCard.classList.add('hidden'); resultsCard.classList.remove('hidden'); showResults(); if(finishResolver){ const r=finishResolver; finishResolver=null; r(); } return; }
  renderQ();
}

function showResults(){
  const correct = answers.filter(a=>a.correct).length, pct=Math.round(correct/answers.length*100);
  scoreLine.textContent = `${activeStudent}, you got ${correct}/${answers.length} (${pct}%).`;
  const rw = answers.filter(a=>a.q.section==='RW'), m = answers.filter(a=>a.q.section==='Math');
  const rwPct = rw.length?Math.round(rw.filter(a=>a.correct).length/rw.length*100):pct;
  const mPct = m.length?Math.round(m.filter(a=>a.correct).length/m.length*100):pct;
  estScoreLine.textContent = `Estimated SAT: RW ${estimateSectionScore(rwPct)} + Math ${estimateSectionScore(mPct)} = ${estimateSectionScore(rwPct)+estimateSectionScore(mPct)}`;

  const rows=topicRows(answers).sort((a,b)=>b.rate-a.rate);
  const strong=rows.filter(r=>r.rate>=.7).slice(0,5), weak=rows.filter(r=>r.rate<.7).slice(0,8);
  strengths.innerHTML = `<h3>Strengths</h3><ul>${(strong.length?strong:rows.slice(0,2)).map(r=>`<li>${r.section} - ${r.topic} (${Math.round(r.rate*100)}%)</li>`).join('')}</ul>`;
  weaknesses.innerHTML = `<h3>Weaknesses</h3><ul>${(weak.length?weak:rows.slice(-2)).map(r=>`<li>${r.section} - ${r.topic} (${Math.round(r.rate*100)}%)</li>`).join('')}</ul>`;
  lastWeakTopics=[...new Set(weak.map(w=>w.topic))];

  const misses=answers.filter(a=>!a.correct).slice(0,20);
  explanations.innerHTML = misses.length ? misses.map((a,i)=>`<div class="explain"><b>${i+1}) ${a.q.topic}</b><br/>Q: ${a.q.q}<br/>Correct: ${String.fromCharCode(65+a.q.answer)}) ${a.q.choices[a.q.answer]}<br/>How to solve: ${explainFor(a.q)}</div>`).join('') : '<p class="muted">Great job — no missed questions in this set.</p>';

  const t=Number(timeBudget.value);
  const formulaByTopic = {
    'Linear Equations': 'ax + b = c  =>  x = (c - b)/a',
    'Slope': 'm = (y2 - y1) / (x2 - x1)',
    'Quadratics': 'x = [-b ± sqrt(b^2 - 4ac)] / (2a)',
    'Functions': 'f(a) means substitute a into the expression',
    'Word Problems': 'Perimeter rectangle: P = 2L + 2W | Percent: part = rate * whole',
    'Algebra Traps': 'a(x+b)=c => x = c/a - b (be careful with signs)',
    'Rate & Units': 'rate = distance / time; keep units consistent'
  };
  const missedTopics = [...new Set(misses.map(m => m.q.topic))];
  const neededFormulas = missedTopics
    .filter(tpc => formulaByTopic[tpc])
    .map(tpc => `<li><b>${tpc}:</b> ${formulaByTopic[tpc]}</li>`)
    .join('') || '<li>No formula-based misses this round.</li>';

  studyGuide.innerHTML = `<ol>
    <li><b>Daily ${t} min block:</b> 60% weak topics, 20% timed mixed, 20% review.</li>
    <li><b>Weakness set:</b> 30 adaptive questions from ${lastWeakTopics.slice(0,4).join(', ') || 'mixed topics'}.</li>
    <li><b>Exit ticket:</b> 5 questions/topic; mastery = 80%+.</li>
    <li><b>Retest cadence:</b> full adaptive test every 3rd study day.</li>
  </ol>
  <h4>Formulas to review from your missed questions</h4>
  <ul>${neededFormulas}</ul>
  <h4>High-value formulas NOT given on SAT (memorize)</h4>
  <ul>
    <li>Distance between points: d = sqrt((x2 - x1)^2 + (y2 - y1)^2)</li>
    <li>Midpoint: ((x1 + x2)/2, (y1 + y2)/2)</li>
    <li>Exponential growth/decay: y = a(1 ± r)^t</li>
    <li>Circle equation form: (x - h)^2 + (y - k)^2 = r^2</li>
    <li>Special right triangles: 45-45-90 and 30-60-90 side ratios</li>
  </ul>`;

  practiceNote.textContent = 'Next: run weakness practice, then exit ticket for mastery checks.';
  saveAttempt(pct, rwPct, mPct, rows);
  renderTeacherDashboard();
}

function startWeakPracticeSet(){ if(!lastWeakTopics.length) return; const pool=BANK.filter(q=>lastWeakTopics.includes(q.topic)); startCustomTest(pickAdaptive(pool,30),'practice','Weakness Practice'); }
function startExitTicket(){ if(!lastWeakTopics.length) return; const qs=[]; lastWeakTopics.slice(0,3).forEach(t=>qs.push(...pickFromPool(BANK.filter(q=>q.topic===t),5))); startCustomTest(shuffle(qs),'exit','Exit Ticket'); }

function buildWorksheetQuestions(){ return pickAdaptive(lastWeakTopics.length?BANK.filter(q=>lastWeakTopics.includes(q.topic)):BANK,20); }
function generatePrintableWorksheet(){
  const qs=buildWorksheetQuestions();
  const qHtml=qs.map((q,i)=>`<div><p><b>${i+1})</b> [${q.section} • ${q.topic}] ${q.q}</p><ol type="A">${q.choices.map(c=>`<li>${c}</li>`).join('')}</ol></div><hr/>`).join('');
  const aHtml=qs.map((q,i)=>`<li>${i+1}) ${String.fromCharCode(65+q.answer)}</li>`).join('');
  const w=window.open('','_blank'); w.document.write(`<html><body style="font-family:Arial;padding:24px"><h1>SAT Worksheet</h1><p>${activeStudent} | ${new Date().toLocaleString()}</p>${qHtml}<h2>Answer Key</h2><ol>${aHtml}</ol><script>window.print()</script></body></html>`); w.document.close();
}

function progress(){ return JSON.parse(localStorage.getItem('satCoachProgress')||'{}'); }
function saveProgress(p){ localStorage.setItem('satCoachProgress',JSON.stringify(p)); }
function saveAttempt(scorePct,rwPct,mPct,rows){
  const p=progress(); p[activeStudent]??={attempts:[]};
  p[activeStudent].attempts.push({date:new Date().toISOString(),scorePct,rwPct,mPct,weakTopics:rows.filter(r=>r.rate<.7).map(r=>`${r.section}:${r.topic}`),topicRates:rows});
  saveProgress(p);
}

function renderTeacherDashboard(){
  const p=progress(), students=Object.entries(p).map(([name,v])=>({name,attempts:v.attempts||[]}));
  const all=students.flatMap(s=>s.attempts); const avg=all.length?Math.round(all.reduce((n,a)=>n+a.scorePct,0)/all.length):0;
  teacherSummary.innerHTML = `<span class="kpi">Students: <b>${students.length}</b></span><span class="kpi">Attempts: <b>${all.length}</b></span><span class="kpi">Class Avg: <b>${avg}%</b></span>`;

  const weak={}; all.forEach(a=>a.weakTopics.forEach(t=>weak[t]=(weak[t]||0)+1));
  teacherWeakTopics.innerHTML = `<h4>Common Weak Topics</h4><ul>${Object.entries(weak).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([t,c])=>`<li>${t} (${c})</li>`).join('') || '<li>No data</li>'}</ul>`;

  const heat={}; all.forEach(a=>a.topicRates.forEach(t=>{ heat[t.topic]??={section:t.section,sum:0,count:0}; heat[t.topic].sum+=t.rate; heat[t.topic].count++; }));
  teacherHeatmap.innerHTML = `<h4>Skill Heatmap (avg accuracy)</h4><table class="table"><thead><tr><th>Topic</th><th>Section</th><th>Accuracy</th></tr></thead><tbody>${Object.entries(heat).map(([topic,v])=>`<tr><td>${topic}</td><td>${v.section}</td><td>${Math.round((v.sum/v.count)*100)}%</td></tr>`).join('')}</tbody></table>`;

  const risks=students.filter(s=>{
    const a=s.attempts.slice(-3); if(a.length<2) return false;
    const avg3=Math.round(a.reduce((n,x)=>n+x.scorePct,0)/a.length);
    const trend=(a[a.length-1].scorePct - a[0].scorePct);
    return avg3<55 || trend<=0;
  });
  teacherRisk.innerHTML = `<h4>At-Risk Flags</h4><ul>${risks.length?risks.map(r=>`<li>${r.name} (plateau/low avg in recent attempts)</li>`).join(''):'<li>No flags</li>'}</ul>`;

  studentTable.innerHTML = `<table class="table"><thead><tr><th>Student</th><th>Attempts</th><th>Latest</th><th>Best</th><th>Latest Date</th></tr></thead><tbody>${students.map(s=>{const l=s.attempts[s.attempts.length-1];const best=s.attempts.length?Math.max(...s.attempts.map(a=>a.scorePct)):0;return `<tr><td>${s.name}</td><td>${s.attempts.length}</td><td>${l?l.scorePct+'%':'-'}</td><td>${best?best+'%':'-'}</td><td>${l?new Date(l.date).toLocaleString():'-'}</td></tr>`;}).join('')}</tbody></table>`;
}

function exportCsv(){
  const p=progress(); const rows=['student,date,scorePct,rwPct,mathPct,weakTopics'];
  Object.entries(p).forEach(([name,v])=>v.attempts.forEach(a=>rows.push(`${name},${a.date},${a.scorePct},${a.rwPct||''},${a.mPct||''},"${(a.weakTopics||[]).join(';')}"`)));
  const blob=new Blob([rows.join('\n')],{type:'text/csv'}); const url=URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download='sat-dashboard-export.csv'; a.click(); URL.revokeObjectURL(url);
}

function evalExpression(expr){ const cleaned=expr.replace(/\^/g,'**').replace(/[^0-9+\-*/().*\s]/g,''); try{ return String(Function(`"use strict"; return (${cleaned});`)()); }catch{return 'Invalid expression';}}
function loadDesmosScript(){
  if(window.Desmos) return Promise.resolve(true);
  if(!desmosApiKey) return Promise.resolve(false);
  if(desmosLoadPromise) return desmosLoadPromise;
  desmosLoadPromise = new Promise(res=>{ const s=document.createElement('script'); s.src=`https://www.desmos.com/api/v1.11/calculator.js?apiKey=${encodeURIComponent(desmosApiKey)}`; s.onload=()=>res(!!window.Desmos); s.onerror=()=>res(false); document.head.appendChild(s); });
  return desmosLoadPromise;
}
function ensureDesmos(){
  if(window.Desmos){ if(!desmos) desmos=Desmos.GraphingCalculator(el('desmosCalc'),{expressions:true,keypad:true}); desmosStatus.textContent=''; fallbackCalc.classList.add('hidden'); return true; }
  desmosStatus.innerHTML = desmosApiKey ? 'Desmos blocked or key invalid. Using built-in fallback calculator.' : 'Add a Desmos API key to enable embed. Fallback enabled.';
  fallbackCalc.classList.remove('hidden'); return false;
}

async function pushCloud(){
  const url=supabaseUrl.value.trim(), key=supabaseKey.value.trim(), id=cloudStudentId.value.trim();
  if(!url||!key||!id) return cloudStatus.textContent='Cloud push: add Supabase URL, key, and Cloud Student ID.';
  localStorage.setItem('satSupabaseUrl',url); localStorage.setItem('satSupabaseKey',key);
  try{
    const body={student_id:id,payload:progress(),updated_at:new Date().toISOString()};
    const r=await fetch(`${url}/rest/v1/sat_progress?student_id=eq.${encodeURIComponent(id)}`,{method:'PATCH',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify(body)});
    if(!r.ok){ await fetch(`${url}/rest/v1/sat_progress`,{method:'POST',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(body)}); }
    cloudStatus.textContent='Cloud push complete.';
  }catch{ cloudStatus.textContent='Cloud push failed. Check Supabase table/policies.'; }
}
async function pullCloud(){
  const url=supabaseUrl.value.trim(), key=supabaseKey.value.trim(), id=cloudStudentId.value.trim();
  if(!url||!key||!id) return cloudStatus.textContent='Cloud pull: add Supabase URL, key, and Cloud Student ID.';
  try{
    const r=await fetch(`${url}/rest/v1/sat_progress?student_id=eq.${encodeURIComponent(id)}&select=payload`,{headers:{apikey:key,Authorization:`Bearer ${key}`}});
    const j=await r.json(); if(j?.[0]?.payload){ saveProgress(j[0].payload); renderTeacherDashboard(); cloudStatus.textContent='Cloud pull complete.'; } else cloudStatus.textContent='No cloud record found.';
  }catch{ cloudStatus.textContent='Cloud pull failed.'; }
}

startBtn.onclick = async ()=>{
  activeStudent = studentNameInput.value.trim(); if(!activeStudent) return alert('Enter student name.');
  desmosApiKey = desmosApiKeyInput.value.trim(); localStorage.setItem('satCoachDesmosKey',desmosApiKey); desmosLoadPromise=null;

  const mode=modeSelect.value, n=Math.max(5,Math.min(200,Number(questionCount.value)||30));
  if(mode==='fullsat') await runFullSatAdaptive();
  else {
    const pool = mode==='math' ? BANK.filter(q=>q.section==='Math') : mode==='rw' ? BANK.filter(q=>q.section==='RW') : BANK;
    startCustomTest(pickFromPool(pool,n),'diagnostic',mode==='mixed'?'Mixed Module':mode.toUpperCase(), 30*60);
  }
};

nextBtn.onclick = next;
skipBtn.onclick = ()=>{ selected=null; next(); };
retakeBtn.onclick = ()=>{ if(moduleTimer){ clearInterval(moduleTimer); moduleTimer=null; } resultsCard.classList.add('hidden'); setupCard.classList.remove('hidden'); };
weakPracticeBtn.onclick = ()=> weakPracticeBtn.textContent.includes('Exit') ? startExitTicket() : (weakPracticeBtn.textContent='Run Exit Ticket (5/topic)', startWeakPracticeSet());
worksheetBtn.onclick = generatePrintableWorksheet;
calcEvalBtn.onclick = ()=> calcResult.textContent = `Result: ${evalExpression(calcExpr.value)}`;
calcExpr.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); calcEvalBtn.click(); }});
calcTestBtn.onclick = async ()=>{ desmosStatus.textContent='Testing...'; await loadDesmosScript(); if(ensureDesmos()) desmosStatus.textContent='Desmos loaded successfully.'; };

openTeacherBtn.onclick = ()=>{ teacherCard.classList.remove('hidden'); teacherCard.scrollIntoView({behavior:'smooth', block:'start'}); };
teacherLoginBtn.onclick = ()=>{ if(teacherCode.value!==TEACHER_CODE) return alert('Invalid teacher code.'); teacherPanel.classList.remove('hidden'); renderTeacherDashboard(); };
exportCsvBtn.onclick = exportCsv;
clearDataBtn.onclick = ()=>{ if(confirm('Clear all local data?')){ localStorage.removeItem('satCoachProgress'); renderTeacherDashboard(); } };
pushCloudBtn.onclick = pushCloud; pullCloudBtn.onclick = pullCloud;

renderTeacherDashboard();