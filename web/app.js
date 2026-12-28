const $ = (id) => document.getElementById(id);
const lesson = (id) => unit.lessons.find((l) => l.id === id);
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const nameOf = (id) => esc(lesson(id).title);
const budgets = [5, 10, 15, 20, 30, 45, 60];
let projecting = false;
const fresh = () => ({
  missed: [...sample.missed],
  tomorrow: sample.tomorrow,
  results: {},
  done: [],
  budget: 15,
  reasonMisses: [],
  stage: 'pick',
  problem: 0,
  steps: [],
});
const key = 'reentry-linear-v2';
// A repeatable demo never loads or overwrites a learner’s saved work.
const demoMode = new URLSearchParams(location.search).get('demo') === '1';
let s = fresh(),
  teacher = false,
  saved = true;
function save() {
  if (demoMode) return;
  try {
    localStorage.setItem(key, JSON.stringify(s));
    saved = true;
  } catch {
    saved = false;
  }
}
function restore() {
  if (demoMode) return;
  try {
    const old = JSON.parse(localStorage.getItem(key));
    if (
      !old ||
      !Array.isArray(old.done) ||
      !Array.isArray(old.missed) ||
      !Array.isArray(old.steps) ||
      !old.results ||
      !['pick', 'check', 'study'].includes(old.stage) ||
      !Number.isInteger(old.problem) ||
      !problems[old.problem]
    )
      return;
    const known = old.missed.filter((id) => old.results[id] === true);
    const path = tracePath(unit, old.missed, known, old.tomorrow);
    if (old.done.some((n, i) => n !== path.tonight[i])) return;
    if (
      Object.entries(old.results).some(
        ([k, v]) => !old.missed.includes(Number(k)) || typeof v !== 'boolean',
      )
    )
      return;
    if (
      old.stage === 'pick' &&
      (old.done.length || old.steps.length || old.passed || Object.keys(old.results).length)
    )
      return;
    old.budget = budgets.includes(old.budget) ? old.budget : 15;
    old.reasonMisses = Array.isArray(old.reasonMisses)
      ? old.reasonMisses.filter(id => old.results[id] === false) : [];
    s = old;
    const { row } = currentBoard();
    if (
      old.passed &&
      (old.done.length !== path.tonight.length || (old.tomorrow === 9 && moves(row).length))
    )
      s = fresh();
  } catch {
    s = fresh();
  }
}
restore();

const plan = () =>
  tracePath(
    unit,
    s.missed,
    s.missed.filter((id) => s.results[id] === true),
    s.tomorrow,
  );
const sum = (ids) => ids.reduce((t, id) => t + lesson(id).minutes, 0);
const line = (id, note) =>
  `<div class="item"><strong>${id}. ${nameOf(id)}</strong><small>${note}</small></div>`;
const plane = `<svg viewBox="0 0 154 86" aria-hidden="true"><path d="M1 66C59 92 94 31 63 39C37 47 76 91 110 43" stroke="#194fc9" fill="none" stroke-dasharray="5 5" stroke-width="2"/><g stroke="#1848ae" stroke-width="2" stroke-linejoin="round"><path fill="white" d="M75 24L147 6L116 56L107 39Z"/><path fill="#ffdf76" d="M99 35L147 6L107 39L100 57Z"/><path fill="#194fc9" d="M100 57L107 39L111 47Z"/></g></svg>`;
function heading(title, desc, tag = 'Linear equations') {
  return `<p class="kicker">${tag}</p><h1 tabindex="-1">${title}</h1><p>${desc}</p>`;
}
function choice(id) {
  return `<label class="option"><input type="checkbox" value="${id}" ${s.missed.includes(id) ? 'checked' : ''}><span class="num">${String(id).padStart(2, '0')}</span>${nameOf(id)}</label>`;
}
function waiting(path) {
  return path.canWait.length
    ? `<details open><summary>Can wait (${path.canWait.length})</summary>${path.canWait.map(({ id, neededBy: n }) => line(id, n ? 'Before lesson ' + n + ' · ' + nameOf(n) : 'No later lesson in this unit requires it.')).join('')}</details>`
    : '';
}
function why(id, target) {
  const passed = s.missed.filter((id) => s.results[id] === true);
  const next = unit.lessons.find(
    (l) =>
      l.id <= target &&
      l.needs.includes(id) &&
      (l.id === target || tracePath(unit, [l.id], passed, target).tonight.length),
  );
  return 'Needed for ' + nameOf(next.id) + ' (lesson ' + next.id + ')';
}
function route(path) {
  if (!path.tonight.length) return '';
  return `<ol class="route">${path.tonight.map((id) => `<li><strong>${nameOf(id)}</strong><span>${lesson(id).minutes} min</span><small>${why(id, s.tomorrow)}</small></li>`).join('')}</ol>
 ${path.canWait.length ? `<div class="comparison"><span>All missed lessons</span><s>${sum(s.missed)} min</s><strong>Tonight</strong><strong>${sum(path.tonight)} min</strong></div>` : ''}`;
}

function timeBox(path, editable) {
  const { total, fits, extra } = fitReview(unit.lessons, path.tonight, s.budget);
  if (!total) return '';
  const options = budgets.map(n => `<option value="${n}" ${n === s.budget ? 'selected' : ''}>${n} min</option>`).join('');
  const title = editable
    ? `<div class="row"><label for="budget">Time for review</label><select id="budget">${options}</select></div>`
    : `<strong>Review time · ${s.budget} min available</strong>`;
  const over = total - s.budget;
  const first = fits.length ? 'Start with ' + fits.map(id => 'lesson ' + id).join(', ') + '.' : 'Try a quick check first.';
  const detail = over > 0
    ? first + ' Allow ' + over + ' more min for the full review. ' + (extra.length === 1 ? 'Lesson ' + extra[0] + ' is' : 'Lessons ' + extra.join(', ') + ' are') + ' still required.'
    : 'Your review fits. ' + (over ? -over + ' min to spare.' : 'It uses your full budget.');
  const completed = sum(s.done);
  const segments = [
    ['finished', completed],
    ['', Math.max(0, Math.min(s.budget, total) - completed)],
    ['extra', Math.max(0, total - Math.max(s.budget, completed))],
    ['empty', Math.max(0, -over)],
  ];
  return `<section class="timebox" aria-label="Review time">${title}
   <div class="meter" aria-hidden="true">${segments.filter(([, time]) => time > 0).map(([style, time]) => `<i class="${style}" style="flex:${time}"></i>`).join('')}</div>
   <div aria-live="polite"><strong>${total} min planned · ${over > 0 ? over + ' min over' : 'Within budget'}</strong>
   <p>${s.done.length ? s.done.length + ' of ' + path.tonight.length + ' lessons complete. ' + (total - completed) + ' min left to review.' : detail}</p></div>
   <small>Checks and tomorrow’s problem take extra time.</small></section>`;
}

function classNote(path) {
  const lines = ['Before lesson ' + s.tomorrow + ' · ' + lesson(s.tomorrow).title];
  const list = ids => ids.map(id => lesson(id).title).join(', ');
  if (s.missed.length) lines.push('I missed lessons ' + s.missed.join(', ') + '.');
  const passed = path.skipped.filter(id => s.results[id]);
  if (passed.length) lines.push('I passed the check for ' + list(passed) + '.');
  for (const id of path.tonight) {
    const q = lesson(id).check;
    if (s.reasonMisses.includes(id))
      lines.push('I got the answer right for “' + q.question + '” but missed the reason. Can we go over why this works? ' + q.reasons[q.correctReason] + '.');
    else if (s.results[id] === false) lines.push('I needed help with ' + lesson(id).title + '.');
  }
  if (s.done.length) lines.push('Practice complete — ' + list(s.done) + '.');
  const remaining = path.tonight.slice(s.done.length);
  if (remaining.length) lines.push('Still to review — ' + list(remaining) + ' (about ' + sum(remaining) + ' min).');
  if (s.passed) lines.push(s.tomorrow === 9 ? 'I solved ' + equation(problems[s.problem]) + ' with x = ' + solution(problems[s.problem]) + '.' : 'I solved the practice problem for lesson ' + s.tomorrow + '.');
  for (const {id, neededBy} of path.canWait)
    if (neededBy) lines.push('Before lesson ' + neededBy + ' — ' + lesson(id).title + '.');
  return lines.join('\n\n');
}

function notePanel(path) {
  return `<details class="note" ${s.passed ? 'open' : ''}><summary>My note for class</summary>
    <div id="noteText">${esc(classNote(path))}</div>
    <div class="row"><button id="download">Save as text</button><button id="print">Print note</button></div>
    <small>Nothing is sent to your teacher.</small></details>`;
}

function projectWarmup() {
  const w = bestWarmup(unit, roster.map(forTarget), classTarget);
  const skill = lesson(w.lessonId);
  const q = skill.check;
  return `<div class="project"><div class="row"><strong>Re-entry · Class warm-up</strong><button id="closeProject">Exit to roster</button></div>
   <div><p class="kicker">${nameOf(skill.id)}</p><h1 tabindex="-1">${esc(q.question)}</h1>
   <p>What’s your first step? Explain your reasoning to a partner.</p>
   <details><summary>Show solution</summary><strong>${esc(q.options[q.answer])}</strong><p>${esc(q.reasons[q.correctReason])}.</p></details></div></div>`;
}


function preview() {
  const path = plan(),
    count = path.tonight.length;
  return `<div><h2>${count ? `<span class="mark">${count} ${count === 1 ? 'lesson' : 'lessons'}</span> for tonight` : 'No catch-up needed'}</h2>
 <p class="compact">${count ? `About ${sum(path.tonight)} min of study. Pass a quick check to skip a skill.` : s.missed.length ? 'Your missed lessons can wait.' : 'Select missed lessons or try tomorrow’s problem.'}</p>
 ${route(path)}</div>
 <button class="primary" id="go">${count ? 'Start quick check' : 'Try tomorrow’s problem'}</button>
 ${count ? '<button id="skip">Study without checks</button>' : ''}${waiting(path)}`;
}
function summary() {
  const path = plan(),
    minutes = sum(path.tonight);
  return (minutes ? 'Tonight · about ' + minutes + ' min' : 'No catch-up needed') + ' ↓';
}
function pick() {
  const before = unit.lessons.filter((l) => l.id < s.tomorrow);
  return (
    heading(
      'What did you miss?',
      'Choose the classes you missed. See what to study now and what can wait.',
    ) +
    `
 <div class="layout"><section class="sheet"><div class="row"><h2>Missed lessons</h2><div class="tools"><button id="demo" ${s.tomorrow === 9 && s.missed.join() === sample.missed.join() ? 'hidden' : ''}>Try example</button><button id="clear">Clear</button></div></div>
 <button class="jump" id="jump">${summary()}</button><div class="list">${before.map((l) => choice(l.id)).join('') || '<p>This is the first lesson in the unit.</p>'}</div><p class="muted" id="count">${s.missed.length} of ${before.length} selected${s.tomorrow === 9 && s.missed.join() === sample.missed.join() ? ' · Example' : ''}</p><div id="time">${timeBox(plan(), true)}</div></section>
 <aside class="picker"><div class="flight">${plane}<label for="tomorrow">Tomorrow’s lesson</label><select id="tomorrow">${unit.lessons.map((l) => `<option value="${l.id}" ${s.tomorrow === l.id ? 'selected' : ''}>${l.id}. ${nameOf(l.id)}</option>`).join('')}</select></div>
 <div class="pad" id="preview" aria-live="polite" tabindex="-1">${preview()}</div></aside></div>`
  );
}
function radios(group, prompt, options) {
  return `<fieldset><legend>${esc(prompt)}</legend>${options.map((o, i) => `<label class="option"><input type="radio" name="${group}" value="${i}" required>${esc(o)}</label>`).join('')}</fieldset>`;
}
function question(q, cta) {
  return `<form id="question">${radios('answer', q.question, q.options)}${q.reasons ? radios('reason', 'Why does that work?', q.reasons) : ''}<div id="feedback" role="status"></div><button class="primary">${cta}</button></form>`;
}
function sidebar(path) {
  return `<aside class="pad"><h2>Before lesson ${s.tomorrow}</h2><p>${nameOf(s.tomorrow)}</p>
 ${timeBox(path, false)}
 ${path.tonight.map((id) => line(id, s.done.includes(id) ? 'Practice complete' : why(id, s.tomorrow))).join('')}
 ${path.skipped.map((id) => line(id, s.results[id] ? 'Passed the check' : 'Covered by a later check')).join('')}
 ${notePanel(path)}${waiting(path)}<button class="compact" id="edit">Restart with these selections</button></aside>`;
}
function studentView() {
  if (s.stage === 'pick') return pick();
  const path = plan();
  const id = nextCheck(unit, s.missed, s.results, s.tomorrow);
  const todo = path.tonight.filter((n) => !s.done.includes(n));
  let title, desc, body;
  if (s.stage === 'check' && id !== null) {
    title = 'Quick check';
    desc = 'Choose an answer and a reason. Getting both right lets you skip this skill.';
    body = `<h2>${nameOf(id)}</h2>${question(lesson(id).check, 'Check my thinking')}<button id="unsure">I’m unsure, add this lesson</button>`;
  } else if (todo.length) {
    const l = lesson(todo[0]);
    title = l.title;
    desc = 'Lesson ' + l.id + ' · About ' + l.minutes + ' min · ' + why(l.id, s.tomorrow);
    body = `<h2>How it works</h2><p class="compact">${esc(l.explanation)}</p><div class="example">${esc(l.example)}</div><h3>Try it yourself</h3>${question(l.practice, 'Check practice')}`;
  } else {
    title = s.passed ? 'You solved it!' : 'Try tomorrow’s problem';
    desc = s.passed
      ? 'You solved one practice problem for lesson ' + s.tomorrow + '.'
      : 'Your catch-up list is clear. See how the skills fit together in lesson ' + s.tomorrow + '.';
    const l = lesson(s.tomorrow);
    if (s.tomorrow === 9) {
      desc = s.passed
        ? 'Both sides agree. Try another equation to check your method.'
        : 'Variables on both sides · Choose each step, then find x.';
      body = boardView();
    } else {
      body = `<h2>${nameOf(l.id)}</h2>${s.passed ? `<p class="feedback good">${esc(l.practice.question)}<br>${esc(l.practice.options[l.practice.answer])}</p>${finishControls()}` : question(l.practice, 'Check my answer') + `<details id="hint"><summary>See a worked example</summary><div class="example">${esc(l.example)}</div></details>`}`;
    }
  }
  return (
    heading(esc(title), desc) +
    `<div class="layout"><section class="sheet">${s.notice ? `<div role="status" class="feedback ${s.positive ? 'good' : ''}">${esc(s.notice)}</div>` : ''}${body}</section>${sidebar(path)}</div>`
  );
}
let roster = structuredClone(students);
let classTarget = 9;
let editing = null;
function forTarget(student) {
  const missed = student.missed.filter((id) => id < classTarget);
  return { ...student, missed, known: student.known.filter((id) => missed.includes(id)) };
}
function classView() {
  const group = roster.map(forTarget);
  const w = bestWarmup(unit, group, classTarget);
  const rows = group
    .map((st, idx) => {
      const p = tracePath(unit, st.missed, st.known, classTarget);
      return `<div class="pupil"><div class="row">
   <strong>${esc(st.name)}</strong><button class="edit" data-pupil="${idx}" aria-expanded="${editing === idx}">${editing === idx ? 'Done' : 'Edit ' + esc(st.name)}</button></div>
   <p>${p.tonight.length ? `${p.tonight.map(nameOf).join(' → ')} · ${sum(p.tonight)} min` : 'No catch-up tonight'}</p>
   <small>${st.missed.length ? 'Missed ' + st.missed.join(', ') : 'No absences'}${st.known.length ? ' · Passed ' + st.known.join(', ') : ''}</small>
   ${editing === idx ? editPupil(st, idx) : ''}</div>`;
    })
    .join('');
  return (
    heading(
      'Who needs a warm-up?',
      'Change an absence or check result to see how the group’s needs shift.',
      'Linear equations · Fictional class',
    ) +
    `<div class="layout"><section class="sheet"><div class="row"><h2>Returning students</h2><button id="restore">Reset class</button></div>${rows}</section>
 <aside class="picker"><div class="flight">${plane}<label for="classTarget">Class tomorrow</label>
 <select id="classTarget">${unit.lessons.map((l) => `<option value="${l.id}" ${classTarget === l.id ? 'selected' : ''}>${l.id}. ${nameOf(l.id)}</option>`).join('')}</select></div>
 <div class="pad" id="warmup" role="status">${warmup(w)}</div></aside></div>`
  );
}
function warmup(w) {
  if (!w)
    return '<h2>No shared review needed</h2><p>The class has no outstanding prerequisites for this lesson.</p>';
  const skill = lesson(w.lessonId);
  const who = new Intl.ListFormat('en').format(w.helps);
  return `<div class="kicker">Warm-up · ${w.helps.length} of ${roster.length} students</div>
 <h2>${nameOf(w.lessonId)}</h2><p class="compact">This would help ${esc(who)}. It covers the most students. Ties go to the earlier lesson.</p>
 <div class="example"><strong>Ask the class</strong><br>${esc(skill.check.question)}</div>
 <details><summary>Reveal the reasoning</summary><p>${esc(skill.check.options[skill.check.answer])}. ${esc(skill.check.reasons[skill.check.correctReason])}.</p></details>
 <button id="project" class="primary">Project warm-up</button>
 <button id="return">Return to student view</button>`;
}
function editPupil(student, idx) {
  const fields = unit.lessons
    .filter((l) => l.id < classTarget)
    .map(({ id }) => {
      const selected = student.known.includes(id)
        ? 'passed'
        : student.missed.includes(id)
          ? 'missed'
          : 'attended';
      return `<label class="edit-line">${id}. ${nameOf(id)}
   <select data-roster="${idx}" data-lesson="${id}">${[
     ['attended', 'Attended'],
     ['missed', 'Missed'],
     ['passed', 'Missed · passed check'],
   ]
     .map(
       ([value, label]) =>
         `<option value="${value}" ${value === selected ? 'selected' : ''}>${label}</option>`,
     )
     .join('')}</select></label>`;
    })
    .join('');
  return `<fieldset class="adjust"><legend>${esc(student.name)}’s record</legend>${fields || 'This is the first lesson.'}<button id="viewGroup">See warm-up</button></fieldset>`;
}
function changeRecord(el) {
  const student = roster[Number(el.dataset.roster)],
    id = Number(el.dataset.lesson);
  student.missed = student.missed.filter((n) => n !== id);
  student.known = student.known.filter((n) => n !== id);
  if (el.value !== 'attended') student.missed.push(id);
  if (el.value === 'passed') student.known.push(id);
  student.missed.sort((a, b) => a - b);
  render(false);
  document
    .querySelector(`[data-roster="${editing}"][data-lesson="${id}"]`)
    .focus({ preventScroll: true });
}

function currentBoard() {
  const start = problems[s.problem];
  const history = [{ row: start }];
  for (const i of s.steps) {
    const row = history.at(-1).row;
    const move = moves(row)[i];
    if (!move || !sameSolution(row, move.row)) throw Error('Invalid saved step');
    history.push(move);
  }
  return { start, history, row: history.at(-1).row };
}

function boardView() {
  const { start, history, row } = currentBoard();
  const options = moves(row).map((move, i) => ({ ...move, i }));
  options.push(...options.splice(0, s.problem));
  const n = history.length;
  const lead = s.passed
    ? 'Check your solution'
    : n === 1
      ? 'Collect the x terms'
      : n === 2
        ? 'Isolate the x term'
        : 'What is x?';
  const hint =
    n === 1
      ? 'Try removing the x term on either side. Remember to make the same change to both sides.'
      : n === 2
        ? 'Look at the number next to the x term. Undo it on both sides.'
        : 'Divide both sides by ' + String(row[0] || row[2]).replace('-', '−') + '.';
  const steps = history
    .map(({ row, work }) => `${work ? `<p>${work}</p>` : ''}<div class="math">${equation(row)}</div>`)
    .join('');
  const value = solution(start);
  const [left, right] = substitution(start, value);
  return `<div class="row"><h2>${lead}</h2><small>${s.passed ? 'Complete' : 'Step ' + n + ' of 3'}</small></div>
  <div class="working">${steps}${s.passed ? `<div class="math answer">x = ${value}</div>` : ''}</div>
  ${
    s.passed
      ? `<div class="feedback good">Substitute ${value} into the original equation. Both sides match at ${left} = ${right}.</div>
    <button id="another" class="primary">Try a different equation</button>${finishControls()}`
      : `<div id="feedback" role="status"></div>
   ${
     options.length
       ? `<p class="ask">Which line keeps the equation balanced?${n === 1 ? ' Either side can hold the x terms.' : ''}</p>
    <div class="choices">${options.map(({ row, i }) => `<button data-choice="${i}">${equation(row)}</button>`).join('')}</div>`
       : `<form id="solve"><label for="value">Divide to find the value of x.</label>
    <div class="numeric"><span aria-hidden="true">x = </span><input autocomplete="off" id="value" name="value" inputmode="decimal" maxlength="12" required><button class="primary">Check answer</button></div></form>`
   }
   <div class="row"><details id="hint"><summary>Show a hint</summary><p>${hint}</p></details>${s.steps.length ? '<button id="undo">Undo step</button>' : ''}</div>`
  }`;
}
function tryMove(index) {
  const { row } = currentBoard();
  const move = moves(row)[index];
  if (!move) return;
  if (!sameSolution(row, move.row)) {
    showError(move.work);
    return;
  }
  s.steps.push(index);
  s.notice = '';
  render();
}
function showError(text) {
  $('feedback').className = 'feedback';
  $('feedback').textContent = text;
  $('feedback').scrollIntoView({ block: 'nearest' });
}
function nextTarget(wait) {
  return unit.lessons.find((l) => wait.some((w) => w.neededBy === l.id))?.id;
}
function finishControls() {
  const wait = plan().canWait;
  const next = nextTarget(wait);
  return `${next ? `<button id="carry" class="carry">Plan for lesson ${next} with my waiting list</button>` : ''}<button id="reset">Start another plan</button>`;
}
function carry() {
  const wait = plan().canWait;
  const next = nextTarget(wait);
  if (!next) return;
  s = { ...fresh(), budget: s.budget, tomorrow: next, missed: wait.map((l) => l.id) };
}

function evidence() {
  return `<details class="evidence">
  <summary>How we estimated study time</summary>
  <p>We add the assigned minutes for each lesson in tonight’s plan. Quick checks take extra time. Deferred lessons still need attention later.</p>
  <h2>Before lesson 9</h2>
  <p>We simulated all 255 ways to miss at least one of the first eight lessons, with no check results. Each pattern counted equally. We compared each plan with the prerequisites we traced by hand for lesson 9.</p>
  <table><caption>Average planned time and coverage across the simulation</caption>
  <thead><tr><th scope="col">Plan</th><th scope="col">Minutes</th><th scope="col">Required lessons included</th></tr></thead>
  <tbody>${stats.map(([name, time, hits]) => `<tr><th scope="row">${esc(name)}</th><td>${esc(time)}</td><td>${esc(hits.split(' ')[0])}</td></tr>`).join('')}</tbody></table>
  <p>Five prerequisite lessons each appear in 128 absence patterns. That makes 640 instances to cover. This tests the plan against one lesson map. We still need classroom evidence to measure time spent and learning.</p>
 </details>`;
}

function render(focus = true) {
  save();
  $('student').setAttribute('aria-pressed', !teacher);
  $('teacher').setAttribute('aria-pressed', teacher);
  document.querySelector('header').hidden = projecting;
  if (projecting) {
    $('app').innerHTML = projectWarmup();
    document.querySelector('h1').focus();
    window.scrollTo(0, 0);
    return;
  }
  $('app').innerHTML =
    (teacher ? classView() : studentView()) +
    `<footer>${demoMode ? 'Example session. Reload to reset.' : teacher ? 'Fictional records reset on reload.' : saved ? 'Progress saved in this browser.' : 'Storage unavailable. Keep this page open.'} Times are estimates from the lesson map.${teacher || s.stage === 'pick' ? evidence() : ''}</footer>`;
  if (focus) {
    document.querySelector('h1').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}
function check(id, correct, reasonMiss = false) {
  s.results[id] = correct;
  if (reasonMiss && !correct) s.reasonMisses.push(id);
  s.positive = correct;
  s.notice = correct
    ? 'Answer and reason correct. You can skip lesson ' + id + '.'
    : reasonMiss
      ? 'Your answer was right. Let’s review the reasoning in lesson ' + id + '.'
      : 'Lesson ' + id + ' stays in your plan.';
  if (!correct) {
    const q = lesson(id).check;
    s.notice += ' ' + q.question + ' ' + q.options[q.answer] + '. ' + q.reasons[q.correctReason] + '.';
  }
  render();
}
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'budget') {
    s.budget = Number(el.value);
    $('time').innerHTML = timeBox(plan(), true);
    $('budget').focus({preventScroll: true});
    save();
    return;
  }
  if (el.id === 'classTarget') {
    classTarget = Number(el.value);
    editing = null;
    render(false);
    $('classTarget').focus();
    return;
  }
  if (el.dataset.roster !== undefined) return changeRecord(el);

  if (el.id === 'tomorrow') {
    const t = Number(el.value);
    s = { ...fresh(), budget: s.budget, tomorrow: t, missed: s.missed.filter((i) => i < t) };
    render(false);
    $('tomorrow').focus();
  } else if (el.type === 'checkbox') {
    s.missed = [...document.querySelectorAll('input:checked')].map((input) => Number(input.value));
    $('preview').innerHTML = preview();
    $('time').innerHTML = timeBox(plan(), true);
    $('jump').textContent = summary();
    $('demo').hidden = s.tomorrow === 9 && s.missed.join() === sample.missed.join();
    $('count').textContent =
      s.missed.length + ' of ' + (s.tomorrow - 1) + ' selected' + ($('demo').hidden ? ' · Example' : '');
    save();
  }
});
document.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  if (button.dataset.choice !== undefined) return tryMove(Number(button.dataset.choice));
  if (button.dataset.pupil !== undefined) {
    const i = Number(button.dataset.pupil);
    editing = editing === i ? null : i;
    render(false);
    document.querySelector(`[data-pupil="${i}"]`).focus();
    return;
  }
  switch (button.id) {
    case 'project':
      projecting = true;
      break;
    case 'closeProject':
      projecting = false;
      render(false);
      $('project').focus();
      return;
    case 'print':
      window.print();
      return;
    case 'download': {
      const link = document.createElement('a');
      link.download = 'Re-entry-lesson-' + s.tomorrow + '.txt';
      link.href = URL.createObjectURL(new Blob([classNote(plan())], {type: 'text/plain;charset=utf-8'}));
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      return;
    }
    case 'restore':
      roster = structuredClone(students);
      classTarget = 9;
      editing = null;
      break;
    case 'viewGroup':
      $('warmup').setAttribute('tabindex', '-1');
      $('warmup').focus();
      $('warmup').scrollIntoView({ block: 'center' });
      return;
    case 'undo':
      s.steps.pop();
      break;
    case 'carry':
      carry();
      break;
    case 'another':
      s.steps = [];
      s.passed = false;
      s.problem = (s.problem + 1) % problems.length;
      break;

    case 'jump':
      $('go').focus();
      $('preview').scrollIntoView({ block: 'start' });
      return;
    case 'teacher':
      if (teacher) return;
      teacher = true;
      break;
    case 'student':
    case 'return':
      if (!teacher) return;
      teacher = false;
      break;
    case 'clear':
      s = { ...fresh(), budget: s.budget, tomorrow: s.tomorrow, missed: [] };
      break;
    case 'reset':
      s = { ...fresh(), tomorrow: s.tomorrow, missed: [] };
      break;
    case 'demo':
      s = fresh();
      break;
    case 'edit':
      s = { ...fresh(), budget: s.budget, tomorrow: s.tomorrow, missed: s.missed };
      break;
    case 'go':
      s.stage = 'check';
      break;
    case 'skip':
      s.stage = 'study';
      break;
    case 'unsure':
      return check(nextCheck(unit, s.missed, s.results, s.tomorrow), false);
    default:
      return;
  }
  render();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && projecting) $('closeProject').click();
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(e.target);
  if (e.target.id === 'solve') {
    const { start, row } = currentBoard();
    if (moves(row).length) return;
    const result = evaluateLine(start, data.get('value'));
    if (!result.correct) {
      showError(result.feedback + ' Try again.');
      $('value').select();
      return;
    }
    s.passed = true;
    s.notice = '';
    render();
    return;
  }

  const id = nextCheck(unit, s.missed, s.results, s.tomorrow);
  if (s.stage === 'check' && id !== null) {
    const q = lesson(id).check;
    return check(
      id,
      +data.get('answer') === q.answer && +data.get('reason') === q.correctReason,
      +data.get('answer') === q.answer,
    );
  }
  const current = plan().tonight.find((n) => !s.done.includes(n)) ?? s.tomorrow;
  if (+data.get('answer') !== lesson(current).practice.answer) {
    $('feedback').className = 'feedback';
    $('feedback').textContent = 'Try again. Compare your steps with the worked example.';
    if ($('hint')) $('hint').open = true;
    return;
  }
  s.notice = '';
  if (current === s.tomorrow) s.passed = true;
  else {
    s.done.push(current);
    s.positive = true;
    s.notice = 'Practice correct. Lesson ' + current + ' is complete.';
  }
  render();
});
render(false);
