/* =====================================================================
   DIGITAL CROSS TRAINING (Forms #1 to #4)
   Loaded by index.html; reuses its signature pad, styles, admin login and
   report tools. Holds no personal data. Edit the two lists below as needed.
   ===================================================================== */
const CT_MIN_HOURS = 90;
/* Roles colleagues can choose. "Another role" is always offered as well. */
const CT_ROLES = [
  {dept:'Housekeeping', first:true, roles:['Housekeeping Attendant','Housekeeping Coordinator','Housekeeping Supervisor','Assistant Housekeeping Manager']},
  {dept:'Front Office', first:true, roles:['Bellman','Front Office Associate','Rooms Controller']},
  {dept:'Executive Lounge (Nest)', first:true, roles:['Food and Beverage Associate','Front Office Associate','Butler']},
  {dept:'Spa and Wellness', first:true, roles:['Wellness Experience Agent','Wellness and Spa Attendant']},
  {dept:'Ciel Connect', first:true, roles:['Ciel Connect Agent','Ciel Connect Runner']},
  {dept:'Guest Laundry', first:true, roles:['Laundry Attendant','Uniform Room Attendant']},
  {dept:'Kitchens', roles:['Commis III','Commis II','Commis I']},
  {dept:'Restaurants, bars and room service', roles:['Food and Beverage Associate','Hostess','Barista']},
  {dept:'Engineering', roles:['Rooms Technician','Painter/Polisher']},
  {dept:'Security', roles:['Security Officer']},
  {dept:'Human Resources and Training', roles:['Human Resources Support Specialist','Training and Quality Support Specialist']},
  {dept:'Sales', roles:['Sales Coordinator']},
  {dept:'Finance', roles:['Receiving Associate']},
  {dept:'IT', roles:['IT Specialist']},
  {dept:'Marketing', roles:[]},
  {dept:'Reservations', roles:[]},
];
const CT_EVAL = [
  ['Job Knowledge','Demonstrates understanding of procedures, responsibilities, and tasks in the new department.'],
  ['Task Execution','Completes assigned tasks accurately, efficiently, and with minimal supervision.'],
  ['Adaptability','Adjusts quickly to new environment, work demands, and departmental culture.'],
  ['Initiative & Willingness to Learn','Shows eagerness to learn and takes proactive steps in understanding new responsibilities.'],
  ['Communication Skills','Effectively communicates with colleagues, supervisors, and guests (if applicable).'],
  ['Teamwork','Cooperates with team players and contributes positively to the team dynamic.'],
  ['Overall Performance','General assessment of the trainee\'s readiness and ability to support the department when needed.'],
];
const CT_SCALE = ['Below Expectations','Needs Improvement','Meets Expectations','Exceeds Expectations','Outstanding'];
const CT_FEEDBACK = [
  ['skills','Share the most important skills or lessons you gained from cross-training',true],
  ['techniques','Mention any useful techniques or standards you picked up during training',true],
  ['apply','What new things would you like to apply in your daily work?',true],
  ['comments','General comments and feedback',false],
];
const CT_STATUS = {
  sending:'Waiting for own HOD', hosting:'Waiting for hosting HOD', hr:'Waiting for HR', training:'In training',
  review:'Hours met: evaluation due', completed:'Ready for certificate', certified:'Certified',
  declined:'Not approved', postponed:'Postponed by HR', cancelled:'Cancelled',
};
const CT_LINKS = {applicant:'Colleague', sending:'Own HOD', hosting:'Hosting HOD', hr:'HR'};
const ctBase = () => location.origin + location.pathname;
const ctLink = t => ctBase() + '#/ct/' + t;
const ctApplyLink = () => ctBase() + '#/crosstraining';
const ctKey = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const ctD = iso => iso ? fmtDateShort(String(iso).slice(0, 10)) : '–';
const ctH = n => String(Number(Number(n || 0).toFixed(2)));
const ctPill = s => `<span class="pill ${['certified','completed','training','review'].includes(s) ? 'open' : 'closed'}">${esc(CT_STATUS[s] || s)}</span>`;

/* ---------------------------------------------------- shared form pieces */
function ctField(id, label, control, err, optional){
  return `<div class="field" id="w-${id}"><label for="${id}" id="l-${id}">${label}${optional ? ' <span class="hint">(optional)</span>' : ''}</label>${control}<div class="err-msg">${err || 'Please complete this field.'}</div></div>`;
}
const ctInput = (id, max = 120, extra = '') => `<input class="input" id="${id}" maxlength="${max}" ${extra}>`;
const ctArea = (id, max = 1000) => `<textarea class="input" id="${id}" maxlength="${max}" rows="3"></textarea>`;
const ctSigField = (id, label) => `<div class="field" id="w-${id}"><label id="l-${id}">${label} <span class="hint">· sign with your finger</span></label>
  <div class="sig-box" id="${id}-box" role="img" aria-labelledby="l-${id}"><div class="sig-line"></div><div class="sig-placeholder" id="${id}-ph">Sign here</div><canvas id="${id}"></canvas></div>
  <div class="sig-tools"><span></span><button type="button" class="link-btn" id="${id}-clear">Clear</button></div><div class="err-msg">Please sign in the box above.</div></div>`;
function ctSig(id){
  const pad = SignaturePad($('#' + id), $(`#${id}-box`), () => { $(`#${id}-ph`).classList.add('hidden'); ctClear(id); });
  onLeave(() => pad.destroy());
  $(`#${id}-clear`).onclick = () => { pad.clear(); $(`#${id}-ph`).classList.remove('hidden'); };
  return pad;
}
function ctMark(id, msg){ const w = $('#w-' + id); w.classList.add('has-error'); if(msg) w.querySelector('.err-msg').textContent = msg; w.querySelectorAll('.input,.select,.sig-box').forEach(x => x.classList.add('invalid')); return w; }
function ctClear(id){ const w = $('#w-' + id); if(!w) return; w.classList.remove('has-error'); w.querySelectorAll('.invalid').forEach(x => x.classList.remove('invalid')); }
function ctWatch(form){ form.addEventListener('input', e => { const w = e.target.closest('.field'); if(w && w.id) ctClear(w.id.slice(2)); }); }
/* checks required fields; returns true when all are filled */
function ctCheck(ids, pads = []){
  let bad = null;
  ids.forEach(id => { if(!$('#' + id).value.trim()){ const w = ctMark(id); bad = bad || w; } });
  pads.forEach(([id, pad]) => { if(pad.isEmpty()){ const w = ctMark(id); bad = bad || w; } });
  if(bad) bad.scrollIntoView({behavior:'smooth', block:'center'});
  return !bad;
}
/* two or more choice buttons; returns a getter */
function ctChoice(id, onPick){
  let v = null; const box = $('#' + id);
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-v]'); if(!b) return; v = b.dataset.v; ctClear(id);
    box.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-checked', String(x === b))); onPick && onPick(v);
  });
  return () => v;
}
const ctChoiceHtml = (id, opts) => `<div class="choice-row" id="${id}" role="radiogroup" aria-labelledby="l-${id}">${opts.map(([v, t]) => `<button type="button" class="day-btn" role="radio" aria-checked="false" data-v="${v}">${t}</button>`).join('')}</div>`;
async function ctSend(btn, label, fn, args, messages, onOk){
  const banner = $('#ct-banner'); banner.innerHTML = ''; btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Sending…';
  let msg;
  try{
    const r = await rpc(fn, args, {retries:3, timeout:20000});
    if(r && r.status === 'ok') return onOk(r);
    const m = messages[r && r.status]; msg = typeof m === 'function' ? m(r) : m || 'Some details could not be accepted. Please check each field and try again.';
  }catch(e){ msg = '<strong>Not sent yet.</strong> We could not reach the server. Your details are still here. Check your connection and tap the button again.'; }
  banner.innerHTML = `<div class="banner err">${msg}</div>`; banner.scrollIntoView({behavior:'smooth', block:'center'});
  btn.disabled = false; btn.textContent = label;
}
const ctCard = (eyebrow, title, meta, body) => photoShell(`<main class="card fade"><div class="session-head"><div class="eyebrow">${eyebrow}</div><h1>${title}</h1>${meta ? `<div class="meta">${meta}</div>` : ''}</div>${body}</main>`);
const ctRow = (k, v) => v ? `<p style="margin:0 0 10px"><span class="small muted">${k}</span><br><span style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(v)}</span></p>` : '';
const ctTick = () => `<svg class="check" viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="40"/><path d="M27 45l12 12 23-25"/></svg>`;
const ctNoNet = () => statusCard(ICON.info, 'Connection problem', 'Please check your Wi-Fi or mobile data and try again.', `<div style="margin-top:22px"><button class="btn btn-primary" onclick="route()">Try again</button></div>`);
async function ctCopy(text, msg){
  try{ await navigator.clipboard.writeText(text); }
  catch(e){ const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
  toast(msg);
}

/* ==================================================== Form #1: apply */
async function renderCTApply(){
  document.title = 'Cross Training application · Ciel Dubai Marina';
  $('#app').innerHTML = photoShell('<main class="card"><div class="loading"><div class="spinner"></div>Loading…</div></main>');
  const here = location.hash;
  let depts = [];
  try{ depts = await rpc('public_get_departments', {}, {retries:2}) || []; }catch(e){ if(location.hash === here) $('#app').innerHTML = ctNoNet(); return; }
  if(location.hash !== here) return;
  const group = (t, l) => `<optgroup label="${t}">${l.map(d => `<option>${esc(d.dept)}</option>`).join('')}</optgroup>`;
  $('#app').innerHTML = ctCard('It could be you', 'Cross Training', '', `
    <form class="card-body" id="ctf" novalidate autocomplete="off">
      <p class="fb-intro">Learn another role at Ciel, guided by the team that does it, and earn a certificate.</p>
      <ul class="small" style="padding-left:18px;margin:0 0 20px">
        <li>A minimum of ${CT_MIN_HOURS} recorded training hours, over up to 3 months</li>
        <li>Outside your working hours</li>
        <li>You need 6 months of service, a completed probation and no active disciplinary record</li>
      </ul>
      <div id="ct-banner" aria-live="assertive"></div>
      <h2 style="font-size:24px;margin:0 0 14px">About you</h2>
      ${ctField('emp', 'Team Player ID', ctInput('emp', 20, 'inputmode="numeric" placeholder="e.g. 19119"') + '<div id="emp-s" aria-live="polite"></div>', 'Please enter your Team Player ID.')}
      ${ctField('nm', 'Full name', ctInput('nm', 120, 'autocapitalize="words"'))}
      ${ctField('ps', 'Current job title', ctInput('ps', 120, 'autocapitalize="words"'))}
      ${ctField('dp', 'Department', `<input class="input" id="dp" maxlength="120" list="dpl"><datalist id="dpl">${depts.map(d => `<option value="${esc(d.department)}">`).join('')}</datalist>`)}
      ${ctField('jn', 'Date of joining', ctInput('jn', 10, `type="date" max="${todayDubai()}"`))}
      ${ctField('sh', 'Name of your Head of Department', ctInput('sh', 120, 'autocapitalize="words"'))}
      <h2 style="font-size:24px;margin:24px 0 14px">The role you want to learn</h2>
      ${ctField('hd', 'Hosting department', `<select class="select" id="hd"><option value="">Select department</option>${group('First intake', CT_ROLES.filter(d => d.first))}${group('Later intake', CT_ROLES.filter(d => !d.first))}</select>`, 'Please choose a department.')}
      ${ctField('rl', 'Role', '<select class="select" id="rl" disabled><option value="">Select department first</option></select><input class="input hidden" id="rlo" maxlength="120" placeholder="Type the role" aria-label="Type the role" style="margin-top:8px">', 'Please choose a role.')}
      ${ctField('sc', 'Section', ctInput('sc'), '', true)}
      ${ctField('hh', 'Name of the hosting Head of Department', ctInput('hh', 120, 'autocapitalize="words"'), '', true)}
      ${ctField('sd', 'When would you like to start?', ctInput('sd', 10, `type="date" min="${todayDubai()}"`) + '<p class="small muted" style="margin:6px 0 0">Training starts only after all approvals. You then have 3 months to finish.</p>', 'Please choose a date from today.')}
      ${ctField('wy', 'Why do you want to do this training?', ctArea('wy'))}
      ${ctField('gl', 'What do you want to achieve at the end of the training?', ctArea('gl'))}
      ${ctField('cs', 'Computer skills', ctInput('cs', 300), '', true)}
      ${ctField('ls', 'Language skills', ctInput('ls', 300), '', true)}
      <div class="field" id="w-ag"><label class="switch" for="ag" style="display:flex;margin:0"><input type="checkbox" id="ag"><span style="font-size:13px;color:var(--text);font-weight:400">I understand that this training depends on my suitability for the position and on training time being available. It does not guarantee or promise that the next vacancy in this department or position is secured for me. I have read and understood the Cross Training SOP/Policy.</span></label><div class="err-msg">Please read and tick this box.</div></div>
      ${ctSigField('sg', 'Your signature')}
      <button class="btn btn-primary btn-block" id="go" type="submit">Send my application</button>
      <p class="privacy">Your details are used only for your Cross Training application and record. They are seen by the approving HODs, HR and Training &amp; Quality.</p>
    </form>`);
  const key = ctKey(), pad = ctSig('sg'), form = $('#ctf'); ctWatch(form);
  let seq = 0, timer, auto = {};
  const chip = (k, t) => { $('#emp-s').innerHTML = t ? `<span class="chip ${k}">${t}</span>` : ''; };
  $('#emp').addEventListener('input', () => {
    clearTimeout(timer); const v = $('#emp').value.toUpperCase().replace(/[^A-Z0-9-]/g, ''); $('#emp').value = v; const n = ++seq; chip();
    Object.entries(auto).forEach(([id, x]) => { if($('#' + id).value === x) $('#' + id).value = ''; }); auto = {};
    if(v.length < 4) return;
    timer = setTimeout(async () => {
      try{
        const e = await rpc('public_lookup_employee', {p_emp_id:v}, {retries:1, timeout:10000}); if(n !== seq || !$('#emp')) return;
        if(!e) return chip('warn', 'ID not found. Please complete your details.');
        auto = {nm:e.full_name || '', ps:e.position || '', dp:e.department || ''};
        Object.entries(auto).forEach(([id, x]) => { $('#' + id).value = x; ctClear(id); }); chip('ok', 'Found. Please check your details below.');
      }catch(err){ if(n === seq && $('#emp')) chip('warn', 'Could not check your ID. Please complete your details.'); }
    }, 400);
  });
  $('#hd').onchange = () => {
    const d = CT_ROLES.find(x => x.dept === $('#hd').value), s = $('#rl');
    s.disabled = !d; s.innerHTML = d ? `<option value="">Select role</option>${d.roles.map(r => `<option>${esc(r)}</option>`).join('')}<option value="${OTHER}">Another role</option>` : '<option value="">Select department first</option>';
    if(d && !d.roles.length) s.value = OTHER; $('#rlo').classList.toggle('hidden', s.value !== OTHER);
  };
  $('#rl').onchange = () => $('#rlo').classList.toggle('hidden', $('#rl').value !== OTHER);
  form.onsubmit = e => {
    e.preventDefault();
    const role = $('#rl').value === OTHER ? $('#rlo').value.trim() : $('#rl').value;
    let ok = ctCheck(['emp','nm','ps','dp','jn','sh','hd','sd','wy','gl'], [['sg', pad]]);
    if(!role){ const w = ctMark('rl'); if(ok) w.scrollIntoView({behavior:'smooth', block:'center'}); ok = false; }
    if($('#sd').value && $('#sd').value < todayDubai()){ const w = ctMark('sd'); if(ok) w.scrollIntoView({behavior:'smooth', block:'center'}); ok = false; }
    if(!$('#ag').checked){ const w = ctMark('ag'); if(ok) w.scrollIntoView({behavior:'smooth', block:'center'}); ok = false; }
    if(!ok) return;
    const v = id => $('#' + id).value.trim();
    ctSend($('#go'), 'Send my application', 'public_ct_apply', {p:{request_key:key, emp_id:v('emp'), full_name:v('nm'), position:v('ps'), department:v('dp'), joined_on:v('jn'),
      sending_hod:v('sh'), hosting_hod:v('hh'), host_department:v('hd'), target_role:role, section:v('sc'), start_date:v('sd'), why:v('wy'), goal:v('gl'),
      computer_skills:v('cs'), language_skills:v('ls'), agreed:true, signature:pad.toTrimmedPNG()}}, {
      too_early:r => `You can apply from <strong>${esc(ctD(r.from))}</strong>, when you complete 6 months of service. We look forward to hearing from you then.`,
      duplicate:'You already have an open Cross Training application. Please use your personal link, or ask Training &amp; Quality to send it to you again.',
    }, r => {
      const link = ctLink(r.token);
      $('#app').innerHTML = statusCard(ctTick(), 'Application sent', `Your reference is <strong>${esc(r.ref)}</strong>. Training &amp; Quality will now ask your HOD, the hosting HOD and HR to approve it.`,
        `<div class="banner warn" style="text-align:left;margin-top:20px"><strong>Save your personal link now.</strong> You need it to follow your application and record your training hours. Keep it private.</div>
         <div class="stack"><button class="btn btn-gold" id="cpl">Copy my link</button><a class="btn btn-ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('My Cross Training ' + r.ref + ': ' + link)}">Save it in WhatsApp</a><a class="btn btn-ghost" href="${esc(link)}">Open my page</a></div>`);
      $('.status-icon').style.background = 'none'; window.scrollTo(0, 0);
      $('#cpl').onclick = () => ctCopy(link, 'Link copied');
    });
  };
}

/* ==================================================== private links */
async function renderCTLink(token){
  document.title = 'Cross Training · Ciel Dubai Marina';
  $('#app').innerHTML = photoShell('<main class="card"><div class="loading"><div class="spinner"></div>Loading…</div></main>');
  const here = location.hash; let a;
  try{ a = await rpc('public_ct_get', {p_token:token}, {retries:2}); }catch(e){ if(location.hash === here) $('#app').innerHTML = ctNoNet(); return; }
  if(location.hash !== here) return;
  if(!a) return void ($('#app').innerHTML = statusCard(ICON.link, 'Link not recognised', 'This link is not valid or has been replaced. Please ask Training &amp; Quality for a new one.'));
  if(a.role === 'applicant') return ctTrainee(a, token);
  const mine = {sending:'sending', hosting:'hosting', hr:'hr'}[a.role];
  if(a.status === mine) return ctApprove(a, token);
  if(a.role === 'hosting' && a.status === 'review' && !a.eval_done) return ctEvaluate(a, token);
  const done = a[a.role + '_at'];
  $('#app').innerHTML = statusCard(done ? ICON.ok : ICON.clock, done ? 'Thank you' : 'Nothing to sign yet',
    done ? `Your response for <strong>${esc(a.full_name)}</strong> (${esc(a.ref)}) has been recorded.${a.role === 'hosting' && a.status === 'training' ? ` They have recorded <strong>${ctH(a.hours)} of ${CT_MIN_HOURS} hours</strong>. When they reach ${CT_MIN_HOURS}, use this same link to complete the evaluation.` : ''}`
         : `The application from <strong>${esc(a.full_name)}</strong> (${esc(a.ref)}) is not waiting for you at the moment.`);
}
const ctMeta = a => `<span>${ICON.user}${esc(a.position)}, ${esc(a.department)}</span><span>${ICON.pin}${esc(a.host_department)}${a.section ? ', ' + esc(a.section) : ''}</span>`;

function ctApprove(a, token){
  const hr = a.role === 'hr', host = a.role === 'hosting';
  $('#app').innerHTML = ctCard(`${esc(a.ref)} · ${hr ? 'HR check' : host ? 'Hosting department' : 'Own department'}`, esc(a.full_name), ctMeta(a), `
    <form class="card-body" id="ctf" novalidate autocomplete="off">
      ${ctRow('Wants to learn', a.target_role + ' in ' + a.host_department)}
      ${hr ? ctRow('Team Player ID', a.emp_id) + ctRow('Date of joining', ctD(a.joined_on)) : ''}
      ${ctRow('Preferred start', ctD(a.start_date))}${ctRow('Why they want to do this training', a.why)}${ctRow('What they want to achieve', a.goal)}
      ${ctRow('Computer skills', a.computer_skills)}${ctRow('Language skills', a.language_skills)}
      ${a.sending_at ? ctRow('Approved by own HOD', `${a.sending_name}, ${fmtDateTime(a.sending_at)}`) : ''}${hr && a.hosting_at ? ctRow('Approved by hosting HOD', `${a.hosting_name}, ${fmtDateTime(a.hosting_at)}`) : ''}
      <p class="small muted" style="border-top:1px solid var(--line);padding-top:14px">A minimum of ${CT_MIN_HOURS} recorded training hours, over up to 3 months, outside working hours.${host ? ' If you approve, please agree the schedule with the trainee and choose a trainer.' : ''}</p>
      <div id="ct-banner" aria-live="assertive"></div>
      ${hr ? ctField('c1', 'Has passed probation and completed 6 months of service', ctChoiceHtml('c1', [['true','Yes'],['false','No']]), 'Please choose Yes or No.')
            + ctField('c2', 'Has no active disciplinary records', ctChoiceHtml('c2', [['true','Yes'],['false','No']]), 'Please choose Yes or No.')
            + '<p class="small muted">If either answer is No, the application is postponed. The colleague sees only that it is postponed.</p>'
           : ctField('c1', 'Your decision', ctChoiceHtml('c1', [['true','Approve'],['false','Not now']]), 'Please choose one.')
            + ctField('nt', 'Note for Training &amp; Quality', ctArea('nt', 500), '', true)}
      ${ctField('nm', 'Your full name', ctInput('nm', 120, 'autocapitalize="words"'))}${ctSigField('sg', 'Your signature')}
      <button class="btn btn-primary btn-block" id="go" type="submit">Sign and send</button>
    </form>`);
  const g1 = ctChoice('c1'), g2 = hr ? ctChoice('c2') : null, pad = ctSig('sg'); ctWatch($('#ctf'));
  $('#ctf').onsubmit = e => {
    e.preventDefault(); let ok = ctCheck(['nm'], [['sg', pad]]);
    [['c1', g1], ['c2', g2]].forEach(([id, g]) => { if(g && g() === null){ ctMark(id).scrollIntoView({behavior:'smooth', block:'center'}); ok = false; } });
    if(!ok) return;
    const p = {name:$('#nm').value.trim(), signature:pad.toTrimmedPNG(), ...(hr ? {service_ok:g1(), record_ok:g2()} : {approve:g1(), note:$('#nt').value.trim()})};
    ctSend($('#go'), 'Sign and send', 'public_ct_decide', {p_token:token, p}, {already:'This application has already been signed. Please refresh the page.', not_ready:'This application is no longer waiting for you. Please refresh the page.'}, route);
  };
}

/* ---------------- Form #3 */
function ctEvaluate(a, token){
  $('#app').innerHTML = ctCard(`${esc(a.ref)} · Post-training evaluation`, esc(a.full_name), ctMeta(a), `
    <form class="card-body" id="ctf" novalidate autocomplete="off">
      <p class="fb-intro">${esc(a.full_name)} has recorded <strong>${ctH(a.hours)} hours</strong> as ${esc(a.target_role)}. Please meet with them, then rate each area from 1 to 5.</p>
      <details style="margin-bottom:16px"><summary class="link-btn" style="padding-top:12px">See the training log (${a.sessions.length})</summary>${ctLog(a.sessions)}</details>
      <div id="ct-banner" aria-live="assertive"></div>
      ${CT_EVAL.map(([t, d], i) => `<div class="field fb-q" id="w-q${i}"><div class="fb-label" id="l-q${i}"><span class="fb-n">${i + 1}</span><span>${esc(t)}<br><span class="small muted" style="font-weight:400">${esc(d)}</span></span></div>
        <div id="q${i}" role="radiogroup" aria-labelledby="l-q${i}" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">${CT_SCALE.map((s, k) => `<button type="button" class="day-btn" style="text-align:center;min-height:50px;padding:4px" role="radio" aria-checked="false" data-v="${k + 1}" aria-label="${k + 1}, ${s}"><b>${k + 1}</b></button>`).join('')}</div>
        <div class="star-label" style="margin-left:0" id="s-q${i}">1 = Below Expectations · 5 = Outstanding</div><div class="err-msg" style="margin-left:0">Please choose a rating.</div></div>`).join('')}
      ${ctField('cm', 'Comments', ctArea('cm'), '', true)}${ctField('nm', 'Your full name (hosting HOD)', ctInput('nm', 120, 'autocapitalize="words"'))}${ctSigField('sg', 'Your signature')}
      <button class="btn btn-primary btn-block" id="go" type="submit">Sign and send evaluation</button>
    </form>`);
  const g = CT_EVAL.map((_, i) => ctChoice('q' + i, v => { $('#s-q' + i).textContent = `${v} = ${CT_SCALE[v - 1]}`; $('#s-q' + i).classList.add('set'); })), pad = ctSig('sg'); ctWatch($('#ctf'));
  $('#ctf').onsubmit = e => {
    e.preventDefault(); let ok = ctCheck(['nm'], [['sg', pad]]); const miss = g.map((f, i) => f() === null ? i : -1).filter(i => i >= 0);
    miss.forEach(i => ctMark('q' + i)); if(miss.length){ $('#w-q' + miss[0]).scrollIntoView({behavior:'smooth', block:'center'}); ok = false; }
    if(ok) ctSend($('#go'), 'Sign and send evaluation', 'public_ct_evaluate', {p_token:token, p:{ratings:g.map(f => Number(f())), comments:$('#cm').value.trim(), name:$('#nm').value.trim(), signature:pad.toTrimmedPNG()}}, {already:'This evaluation has already been sent.'}, route);
  };
}
const ctLog = list => list.length ? `<div class="table-wrap"><table class="att"><thead><tr><th>Date</th><th>Topic and trainer</th><th>Hours</th></tr></thead><tbody>${list.map(s => `<tr><td style="white-space:nowrap">${esc(ctD(s.session_date))}</td><td>${esc(s.topic)}<br><span class="small muted">${esc(s.trainer_name)}</span></td><td>${ctH(s.hours)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted small">No sessions recorded yet.</p>';

/* ---------------- colleague's own page: progress, Form #2 and Form #4 */
function ctTrainee(a, token){
  const stopped = ['declined','postponed','cancelled'].includes(a.status), active = ['training','review'].includes(a.status);
  const steps = [['Application sent', ctD(a.created_at && dubaiISO(a.created_at)), true], ['Own HOD', a.sending_at && a.status !== 'sending' ? 'Signed' : '', !!a.sending_at], ['Hosting HOD', a.hosting_at ? 'Signed' : '', !!a.hosting_at],
    ['HR check', a.hr_at ? 'Done' : '', !!a.hr_at], [`${CT_MIN_HOURS} recorded hours`, a.approved_start ? `${ctH(a.hours)} hours` : '', Number(a.hours) >= CT_MIN_HOURS], ['HOD evaluation', '', a.eval_done], ['Your feedback', '', a.feedback_done], ['Certificate', a.certificate_no || '', a.status === 'certified']];
  const text = {declined:'Your application was not approved this time. Please speak to your HOD or Training &amp; Quality about other options.', postponed:'Your application is postponed. Please speak to HR about when you can start.', cancelled:'This application was cancelled. Please contact Training &amp; Quality if you have questions.'}[a.status];
  $('#app').innerHTML = ctCard(`${esc(a.ref)} · My Cross Training`, esc(a.target_role), `<span>${ICON.pin}${esc(a.host_department)}</span>${a.approved_start ? `<span>${ICON.cal}${esc(ctD(a.approved_start))} to ${esc(ctD(a.deadline))}</span>` : ''}`, `
    <div class="card-body">
      ${stopped ? `<div class="banner warn">${text}</div>` : ''}
      ${a.approved_start ? `<div style="margin-bottom:20px"><div class="fb-bar-l"><span>Recorded hours</span><b>${ctH(a.hours)} of ${CT_MIN_HOURS}</b></div><div class="fb-track" role="progressbar" aria-label="Recorded hours" aria-valuemin="0" aria-valuemax="${CT_MIN_HOURS}" aria-valuenow="${Math.min(CT_MIN_HOURS, Number(a.hours))}"><div class="fb-fill" style="width:${Math.min(100, Number(a.hours) / CT_MIN_HOURS * 100)}%"></div></div></div>` : ''}
      ${stopped ? '' : `<div class="small" style="margin-bottom:20px">${steps.map(([t, d, ok]) => `<div style="display:flex;gap:10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)"><span class="fb-n" style="${ok ? 'background:var(--ok)' : 'background:var(--surface);border:1.5px solid var(--muted)'};margin:0" aria-label="${ok ? 'Done' : 'To do'}">${ok ? '✓' : ''}</span><span style="flex:1">${esc(t)}</span><span class="muted">${esc(d)}</span></div>`).join('')}</div>`}
      <div class="stack" id="acts" style="margin-bottom:20px">
        ${active && !a.eval_done ? '<button class="btn btn-primary btn-block" id="add">Add a training session</button>' : ''}
        ${a.status === 'review' && !a.feedback_done ? '<button class="btn btn-gold btn-block" id="fbk">Give my feedback</button>' : ''}
      </div><div id="panel"></div>
      ${a.approved_start ? `<h2 style="font-size:22px;margin-bottom:8px">Training log</h2>${ctLog(a.sessions)}` : ''}
      <p class="privacy">This page is personal. Please do not share its link.</p>
    </div>`);
  if($('#add')) $('#add').onclick = () => {
    const key = ctKey(), t = todayDubai();
    $('#acts').classList.add('hidden');
    $('#panel').innerHTML = `<form id="ctf" novalidate autocomplete="off" style="margin-bottom:24px"><h2 style="font-size:24px;margin-bottom:12px">New training session</h2><div id="ct-banner" aria-live="assertive"></div>
      ${ctField('dt', 'Date', ctInput('dt', 10, `type="date" value="${t}" min="${esc(a.approved_start)}" max="${t < a.deadline ? t : esc(a.deadline)}"`))}${ctField('tp', 'Training topic', ctInput('tp', 200))}
      ${ctField('hr', 'Hours', ctInput('hr', 5, 'type="number" inputmode="decimal" min="0.25" max="12" step="0.25"'), 'Please enter the hours, for example 2.5.')}${ctField('tn', 'Trainer name', ctInput('tn', 120, 'autocapitalize="words"'))}
      <div class="banner warn">Please hand your phone to your trainer to check these details and sign.</div>${ctSigField('sg', 'Trainer signature')}
      <button class="btn btn-primary btn-block" id="go" type="submit">Save session</button><button class="link-btn" type="button" id="cx" style="width:100%">Cancel</button></form>`;
    const pad = ctSig('sg'); ctWatch($('#ctf')); $('#cx').onclick = route; $('#panel').scrollIntoView({behavior:'smooth'});
    $('#ctf').onsubmit = e => {
      e.preventDefault(); if(!ctCheck(['dt','tp','hr','tn'], [['sg', pad]])) return;
      const h = Number($('#hr').value); if(!(h > 0 && h <= 12)) return void ctMark('hr').scrollIntoView({behavior:'smooth', block:'center'});
      ctSend($('#go'), 'Save session', 'public_ct_add_session', {p_token:token, p:{request_key:key, session_date:$('#dt').value, topic:$('#tp').value.trim(), hours:h, trainer_name:$('#tn').value.trim(), signature:pad.toTrimmedPNG()}},
        {bad_date:`Please choose a date between ${esc(ctD(a.approved_start))} and ${esc(ctD(a.deadline))}, not in the future.`, too_many_hours:'The total for that day is more than 12 hours. Please check the hours.', not_ready:'Sessions can no longer be added. Please refresh the page.'}, () => { toast('Session saved'); route(); });
    };
  };
  if($('#fbk')) $('#fbk').onclick = () => {
    $('#acts').classList.add('hidden');
    $('#panel').innerHTML = `<form id="ctf" novalidate autocomplete="off" style="margin-bottom:24px"><h2 style="font-size:24px;margin-bottom:12px">Post cross-training feedback</h2><div id="ct-banner" aria-live="assertive"></div>
      ${CT_FEEDBACK.map(([k, q, req]) => ctField('f-' + k, esc(q), ctArea('f-' + k, 1500), '', !req)).join('')}${ctSigField('sg', 'Your signature')}
      <button class="btn btn-primary btn-block" id="go" type="submit">Send my feedback</button><button class="link-btn" type="button" id="cx" style="width:100%">Cancel</button></form>`;
    const pad = ctSig('sg'); ctWatch($('#ctf')); $('#cx').onclick = route; $('#panel').scrollIntoView({behavior:'smooth'});
    $('#ctf').onsubmit = e => {
      e.preventDefault(); if(!ctCheck(CT_FEEDBACK.filter(x => x[2]).map(x => 'f-' + x[0]), [['sg', pad]])) return;
      const p = {signature:pad.toTrimmedPNG()}; CT_FEEDBACK.forEach(([k]) => p[k] = $('#f-' + k).value.trim());
      ctSend($('#go'), 'Send my feedback', 'public_ct_feedback', {p_token:token, p}, {already:'Your feedback has already been sent.'}, () => { toast('Thank you. Feedback sent'); route(); });
    };
  };
}
const dubaiISO = ts => { const o = dubaiParts(ts); return `${o.year}-${o.month}-${o.day}`; };

/* ==================================================== admin */
async function renderCTAdmin(){
  document.title = 'Cross Training · Admin';
  const link = ctApplyLink();
  $('#app').innerHTML = `<div class="admin">${topbar()}<div class="wrap"><button class="back" id="bk">${ICON.back} Training sessions</button><h1 style="font-size:38px;margin-bottom:20px">Cross Training</h1>
    <div class="grid-admin"><section class="panel fade"><div class="panel-h"><h2>Application QR</h2></div><div class="panel-b"><div class="qr-box"><canvas id="qr" width="10" height="10" aria-label="QR code for the Cross Training application"></canvas></div>
      <div class="link-row"><input class="input" id="lnk" readonly value="${esc(link)}" aria-label="Application link"><button class="btn btn-ghost btn-sm" id="cp">Copy</button></div>
      <div class="stack"><button class="btn btn-gold" id="dq">Download QR (PNG)</button><a class="btn btn-ghost" href="${esc(link)}" target="_blank" rel="noopener">Open application form</a></div></div></section>
    <section class="panel fade"><div class="panel-h"><h2>Applications</h2><button class="btn btn-ghost btn-sm" id="xl">Download Excel</button></div><div class="panel-b"><div class="tabs" id="tabs"></div><input class="input search" id="q" type="search" placeholder="Search name, ID, department…" aria-label="Search applications"></div><div class="s-list" id="list"><div class="loading"><div class="spinner"></div>Loading…</div></div></section></div></div></div>`;
  bindTopbar(); $('#bk').onclick = () => go('#/admin'); $('#cp').onclick = () => ctCopy(link, 'Link copied');
  loadScript(LIBS.qrcode).then(() => { if($('#qr')) drawQR($('#qr'), link, 10); }).catch(() => toast('QR code could not be drawn. Please refresh.', true));
  $('#dq').onclick = async () => { try{ await loadScript(LIBS.qrcode); }catch(e){ return; } const c = document.createElement('canvas'); drawQR(c, link, 24); const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'Ciel_Cross_Training_QR.png'; a.click(); };
  let rows = null, tab = 'open', alive = true; onLeave(() => alive = false);
  const sets = {open:['sending','hosting','hr'], training:['training','review','completed'], certified:['certified'], other:['declined','postponed','cancelled']}, names = {open:'Approvals', training:'Training', certified:'Certified', other:'Stopped'};
  function paint(){
    $('#tabs').innerHTML = Object.keys(sets).map(k => `<button class="tab" aria-selected="${k === tab}" data-k="${k}">${names[k]} (${rows.filter(r => sets[k].includes(r.status)).length})</button>`).join('');
    const t = $('#q').value.trim().toLowerCase(), l = rows.filter(r => sets[tab].includes(r.status) && (!t || Object.values(r).join(' ').toLowerCase().includes(t)));
    $('#list').innerHTML = l.map(r => { const late = r.status === 'training' && r.deadline < todayDubai(); return `<div class="s-item"><div><button class="s-title" data-id="${esc(r.id)}">${esc(r.full_name)}</button><div class="s-meta"><span>${esc(r.ref)}</span><span>${esc(r.department)} → ${esc(r.host_department)}</span><span>${esc(r.target_role)}</span>${ctPill(r.status)}${late ? '<span class="flag">Past the 3-month deadline</span>' : ''}</div></div><div class="count">${ctH(r.hours)}<small>of ${CT_MIN_HOURS} hours</small></div></div>`; }).join('') || '<div class="empty">Nothing here yet.</div>';
  }
  async function load(){ try{ const d = await Admin.call('admin_ct_list'); if(alive){ rows = d; paint(); } }catch(e){ if(alive && !rows && e.status !== 401) $('#list').innerHTML = '<div class="empty">Could not load applications. Check that the Cross Training database setup has been run, then refresh.</div>'; } }
  $('#tabs').onclick = e => { const b = e.target.closest('[data-k]'); if(b){ tab = b.dataset.k; paint(); } }; $('#q').oninput = () => rows && paint();
  $('#list').onclick = e => { const b = e.target.closest('[data-id]'); if(b) go('#/admin/ct/' + b.dataset.id); };
  $('#xl').onclick = () => rows && withBusy($('#xl'), () => ctExcel(rows));
  await load(); const iv = setInterval(() => { if(!document.hidden) load(); }, 20000); onLeave(() => clearInterval(iv));
}
async function renderCTDetail(id){
  document.title = 'Cross Training application · Admin';
  $('#app').innerHTML = `<div class="admin">${topbar()}<div class="wrap"><button class="back" id="bk">${ICON.back} Cross Training</button><div id="dv"><div class="loading"><div class="spinner"></div>Loading…</div></div></div></div>`;
  bindTopbar(); $('#bk').onclick = () => go('#/admin/ct'); const here = location.hash; let d;
  try{ d = await Admin.call('admin_ct_get', {p_id:id}, {retries:2}); }catch(e){ if(e.status !== 401 && $('#dv')) $('#dv').innerHTML = '<div class="empty">Could not load this application. Please refresh.</div>'; return; }
  if(location.hash !== here) return;
  const a = d.app; if(!a) return void ($('#dv').innerHTML = '<div class="empty">Application not found.</div>');
  const next = {sending:'sending', hosting:'hosting', hr:'hr', training:'applicant', review:a.eval ? 'applicant' : 'hosting'}[a.status], first = firstName(a.full_name);
  const words = {sending:`Please review and sign the Cross Training application from ${a.full_name} (${a.ref}).`, hosting:a.status === 'review' ? `${a.full_name} has completed the Cross Training hours in your team. Please complete the evaluation (${a.ref}).` : `${a.full_name} would like to cross-train in your team as ${a.target_role}. Please review and sign (${a.ref}).`,
    hr:`Please complete the HR check for the Cross Training application from ${a.full_name} (${a.ref}).`, applicant:`Hi ${first}, this is your personal Cross Training page (${a.ref}).`};
  const sig = s => s ? `<img class="sig-thumb" src="${esc(s)}" alt="Signature">` : '';
  const yn = v => v === true ? 'Yes' : v === false ? 'No' : '–';
  const appr = (t, ok, n, s, at, note) => `<tr><td><strong>${t}</strong></td><td>${at ? (ok ? 'Approved' : 'Not approved') : 'Waiting'}</td><td>${esc(n || '–')}${note ? `<br><span class="small muted">${esc(note)}</span>` : ''}</td><td>${sig(s)}</td><td>${at ? esc(fmtDateTime(at)) : ''}</td></tr>`;
  $('#dv').innerHTML = `<div class="detail-head fade"><div><div class="eyebrow">${esc(a.ref)}</div><h1>${esc(a.full_name)}</h1><div class="meta">${ctMeta(a)}</div><div class="toolbar" style="margin-top:16px">${ctPill(a.status)}<button class="btn btn-primary btn-sm" id="pdf">Download record (PDF)</button>${['certified','cancelled'].includes(a.status) ? '' : '<button class="btn btn-danger btn-sm" id="cn">Cancel application</button>'}${a.status === 'cancelled' ? '<button class="btn btn-danger btn-sm" id="rm">Delete permanently</button>' : ''}</div></div>
      <div class="big-count"><b>${ctH(a.hours)}</b><span>of ${CT_MIN_HOURS} hours</span></div></div>
    <div class="grid-admin"><section class="panel fade"><div class="panel-h"><h2>Send links</h2></div><div class="panel-b">
      <p class="small muted" style="margin-top:0">Send each link only to the named person. Whoever has it can sign.</p>
      ${Object.entries(CT_LINKS).map(([k, t]) => { const l = ctLink(a[k + '_token']), m = `${words[k]} ${l}`, who = {sending:a.sending_hod, hosting:a.hosting_hod}[k]; return `<div style="padding:12px 0;border-top:1px solid var(--line)"><strong>${t}</strong>${who ? ` <span class="small muted">${esc(who)}</span>` : ''}${k === next ? ' <span class="flag">Send now</span>' : ''}<div class="toolbar" style="margin-top:8px;gap:6px"><a class="btn ${k === next ? 'btn-gold' : 'btn-ghost'} btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(m)}">WhatsApp</a><a class="btn btn-ghost btn-sm" href="mailto:?subject=${encodeURIComponent('Cross Training ' + a.ref)}&body=${encodeURIComponent(m)}">Email</a><button class="btn btn-ghost btn-sm" data-cp="${k}">Copy</button><button class="btn btn-ghost btn-sm" data-new="${k}">Replace</button></div></div>`; }).join('')}
      ${a.status === 'completed' ? `<div style="padding-top:16px;border-top:1px solid var(--line)">${ctField('cert', 'Certificate number', ctInput('cert', 40, 'placeholder="e.g. DXBMA-CT1.4"'))}<button class="btn btn-primary btn-block" id="cf">Mark as certified</button></div>` : ''}</div></section>
    <div><section class="panel fade" style="margin-bottom:20px"><div class="panel-h"><h2>Application</h2></div><div class="panel-b">
      ${ctRow('Team Player ID', a.emp_id)}${ctRow('Date of joining', ctD(a.joined_on))}${ctRow('Wants to learn', `${a.target_role} in ${a.host_department}${a.section ? ', ' + a.section : ''}`)}${ctRow('Preferred start', ctD(a.start_date))}${a.approved_start ? ctRow('Training window', `${ctD(a.approved_start)} to ${ctD(a.deadline)}`) : ''}${ctRow('Why', a.why)}${ctRow('Goal', a.goal)}${ctRow('Computer skills', a.computer_skills)}${ctRow('Language skills', a.language_skills)}${sig(a.applicant_signature)}</div></section>
    <section class="panel fade" style="margin-bottom:20px"><div class="panel-h"><h2>Approvals</h2></div><div class="panel-b table-wrap"><table class="att"><tbody>${appr('Own HOD', a.sending_ok, a.sending_name, a.sending_signature, a.sending_at, a.sending_note)}${appr('Hosting HOD', a.hosting_ok, a.hosting_name, a.hosting_signature, a.hosting_at, a.hosting_note)}${appr('HR', a.hr_service_ok && a.hr_record_ok, a.hr_name, a.hr_signature, a.hr_at, a.hr_at ? `Service and probation: ${yn(a.hr_service_ok)} · No active record: ${yn(a.hr_record_ok)}` : '')}</tbody></table></div></section>
    <section class="panel fade" style="margin-bottom:20px"><div class="panel-h"><h2>Training log</h2></div><div class="panel-b table-wrap"><table class="att"><thead><tr><th>Date</th><th>Topic</th><th>Trainer</th><th>Signature</th><th>Hours</th><th></th></tr></thead><tbody>${d.sessions.map(s => `<tr><td>${esc(ctD(s.session_date))}</td><td>${esc(s.topic)}</td><td>${esc(s.trainer_name)}</td><td>${sig(s.trainer_signature)}</td><td>${ctH(s.hours)}</td><td>${!a.eval && ['training','review'].includes(a.status) ? `<button class="x-btn" data-del="${esc(s.id)}" aria-label="Remove session">${ICON.x}</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No sessions yet.</td></tr>'}</tbody></table></div></section>
    ${a.eval ? `<section class="panel fade" style="margin-bottom:20px"><div class="panel-h"><h2>Evaluation</h2><strong>${fmtAvg(avg(a.eval.ratings.map(Number)))} / 5</strong></div><div class="panel-b">${CT_EVAL.map(([t], i) => `<div class="fb-bar-l"><span>${esc(t)}</span><b>${Number(a.eval.ratings[i])}</b></div>`).join('')}${ctRow('Comments', a.eval.comments)}<p class="small muted">${esc(a.eval_name)}, ${esc(fmtDateTime(a.eval_at))}</p>${sig(a.eval_signature)}</div></section>` : ''}
    ${a.feedback ? `<section class="panel fade"><div class="panel-h"><h2>Trainee feedback</h2></div><div class="panel-b">${CT_FEEDBACK.map(([k, q]) => ctRow(q, a.feedback[k])).join('')}${sig(a.feedback_signature)}</div></section>` : ''}</div></div>`;
  const act = async (action, p, msg, after = route) => { try{ const r = await Admin.call('admin_ct_update', {p_id:id, p_action:action, p}); if(r.status !== 'ok') return toast('That could not be done. Please refresh and try again.', true); toast(msg); after(); }catch(e){ if(e.status !== 401) toast('Could not save. Please try again.', true); } };
  $('#dv').onclick = async e => {
    const c = e.target.closest('[data-cp]'), n = e.target.closest('[data-new]'), x = e.target.closest('[data-del]');
    if(c) return ctCopy(ctLink(a[c.dataset.cp + '_token']), 'Link copied');
    if(n && await confirmBox({title:'Replace this link?', text:'The current link stops working at once. Use this if it was sent to the wrong person.', ok:'Replace link', danger:false})) return act('new_link', {role:n.dataset.new}, 'New link ready');
    if(x && await confirmBox({title:'Remove this session?', text:'The hours and the trainer signature for this session will be permanently deleted.', ok:'Remove session'})) return act('delete_session', {session_id:x.dataset.del}, 'Session removed');
  };
  if($('#cn')) $('#cn').onclick = async () => { if(await confirmBox({title:'Cancel this application?', text:'No one will be able to sign or add hours any more. The record is kept.', ok:'Cancel application'})) act('cancel', {}, 'Application cancelled'); };
  if($('#rm')) $('#rm').onclick = async () => { if(await confirmBox({title:'Delete permanently?', text:'The application, training log and all signatures will be deleted. This cannot be undone. Use this only for test entries.', ok:'Delete permanently'})) act('delete', {}, 'Application deleted', () => go('#/admin/ct')); };
  if($('#cf')) $('#cf').onclick = () => { if(ctCheck(['cert'])) act('certify', {certificate_no:$('#cert').value.trim()}, 'Marked as certified'); };
  $('#pdf').onclick = () => withBusy($('#pdf'), async () => { try{ await loadScript(LIBS.jspdf); await loadScript(LIBS.autotable); await ctPDF(a, d.sessions); toast('PDF downloaded'); }catch(e){ console.error(e); toast('The PDF could not be created. Please try again.', true); } });
}

/* ==================================================== reports */
async function ctPDF(a, sessions){
  const {jsPDF} = window.jspdf, doc = new jsPDF({unit:'mm', format:'a4', compress:true}), W = 210, H = 297, M = 14;
  const INK = hex('#00030C'), MARINA = hex('#124769'), GOLD = hex('#EEAE5E'), GREY = hex('#5C6670'), LINE = hex('#E3DED4');
  const logo = await loadImage(ASSETS.cielWhite), lh = 9, lw = lh * logo.naturalWidth / logo.naturalHeight, img = {};
  for(const s of [a.applicant_signature, a.sending_signature, a.hosting_signature, a.hr_signature, a.eval_signature, a.feedback_signature, ...sessions.map(x => x.trainer_signature)]) if(s && !img[s]) try{ img[s] = await loadImage(s); }catch(e){}
  const header = () => { doc.setFillColor(...INK); doc.rect(0, 0, W, 24, 'F'); doc.setFillColor(...GOLD); doc.rect(0, 24, W, .9, 'F'); doc.addImage(ASSETS.cielWhite, 'PNG', M, 7.5, lw, lh, 'cielw', 'FAST'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text('Cross Training Record', W - M, 12.5, {align:'right'}); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...GOLD); doc.text(a.ref, W - M, 17.5, {align:'right'}); };
  let y = 32;
  const table = (title, body, head, cols = {0:{cellWidth:55, fontStyle:'bold', textColor:GREY}}, sigCol = 1) => {
    if(y > H - 50){ doc.addPage(); y = 32; }
    doc.autoTable({startY:y, margin:{left:M, right:M, top:32, bottom:18}, head:[[{content:title, colSpan:head ? head.length : 2, styles:{fillColor:INK, fontSize:9.5}}], ...(head ? [head] : [])], body, theme:'plain',
      styles:{font:'helvetica', fontSize:8.8, textColor:INK, cellPadding:2.2, overflow:'linebreak', lineColor:LINE, lineWidth:{bottom:.2}, valign:'middle'}, headStyles:{fillColor:MARINA, textColor:255, fontStyle:'bold'}, columnStyles:cols, rowPageBreak:'avoid',
      didParseCell:d => { if(d.section === 'body' && d.cell.raw && d.cell.raw.sig !== undefined){ d.cell.text = []; d.cell.styles.minCellHeight = 13; } },
      didDrawCell:d => { const s = d.section === 'body' && d.cell.raw && d.cell.raw.sig, i = s && img[s]; if(!i) return; const k = Math.min((d.cell.width - 4) / i.naturalWidth, (d.cell.height - 2) / i.naturalHeight); doc.addImage(s, 'PNG', d.cell.x + 2, d.cell.y + 1, i.naturalWidth * k, i.naturalHeight * k); },
      didDrawPage:header});
    y = doc.lastAutoTable.finalY + 6;
  };
  const S = s => ({content:'', sig:s || ''}), T = t => t ? fmtDateTime(t) : '–', yn = v => v === true ? 'Yes' : v === false ? 'No' : '–';
  header();
  table('Form #1  Application', [['Team Player', `${a.full_name}  (ID ${a.emp_id})`], ['Current job title', a.position], ['Department', a.department], ['Date of joining', ctD(a.joined_on)], ['Hosting department', a.host_department + (a.section ? ', ' + a.section : '')], ['Cross train as', a.target_role], ['Duration', `Minimum ${CT_MIN_HOURS} recorded training hours, over up to 3 months, outside working hours`], ['Training window', a.approved_start ? `${ctD(a.approved_start)} to ${ctD(a.deadline)}` : `Preferred start ${ctD(a.start_date)}`], ['Why', a.why], ['Goal', a.goal], ['Computer skills', a.computer_skills || '–'], ['Language skills', a.language_skills || '–'], ['Declaration', 'Accepted: no vacancy is guaranteed; Cross Training SOP/Policy read and understood'], ['Signature', S(a.applicant_signature)], ['Submitted', T(a.created_at)]]);
  table('Form #1  Approvals', [['Own HOD', a.sending_at ? (a.sending_ok ? 'Approved' : 'Not approved') : 'Waiting', a.sending_name || '–', S(a.sending_signature), T(a.sending_at)], ['Hosting HOD', a.hosting_at ? (a.hosting_ok ? 'Approved' : 'Not approved') : 'Waiting', a.hosting_name || '–', S(a.hosting_signature), T(a.hosting_at)], ['HR', a.hr_at ? `Probation and 6 months: ${yn(a.hr_service_ok)}\nNo active record: ${yn(a.hr_record_ok)}` : 'Waiting', a.hr_name || '–', S(a.hr_signature), T(a.hr_at)]], ['Approver', 'Decision', 'Name', 'Signature', 'Date'], {3:{cellWidth:40}});
  table(`Form #2  Training log  (${ctH(a.hours)} hours)`, sessions.length ? sessions.map((s, i) => [i + 1, ctD(s.session_date), s.topic, s.trainer_name, S(s.trainer_signature), ctH(s.hours)]) : [['', '', 'No sessions recorded', '', '', '']], ['#', 'Date', 'Topic', 'Trainer', 'Trainer signature', 'Hours'], {0:{cellWidth:9}, 1:{cellWidth:22}, 4:{cellWidth:36}, 5:{cellWidth:15}});
  if(a.eval) table('Form #3  Post cross-training evaluation', [...CT_EVAL.map(([t], i) => [t, `${a.eval.ratings[i]}  ${CT_SCALE[a.eval.ratings[i] - 1]}`]), ['Average', fmtAvg(avg(a.eval.ratings.map(Number))) + ' / 5'], ['Comments', a.eval.comments || '–'], ['Hosting HOD', a.eval_name], ['Signature', S(a.eval_signature)], ['Date', T(a.eval_at)]]);
  if(a.feedback) table('Form #4  Trainee feedback', [...CT_FEEDBACK.map(([k, q]) => [q, a.feedback[k] || '–']), ['Signature', S(a.feedback_signature)], ['Date', T(a.feedback_at)]]);
  if(a.certificate_no) table('Certificate', [['Certificate number', a.certificate_no], ['Date', T(a.certified_at)]]);
  const n = doc.getNumberOfPages(); for(let i = 1; i <= n; i++){ doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.2); doc.setTextColor(...GREY); doc.text(`${HOTEL} – ${DEPT}`, M, H - 7.5); doc.text('Confidential – internal training record', W / 2, H - 7.5, {align:'center'}); doc.text(`Page ${i} of ${n}`, W - M, H - 7.5, {align:'right'}); }
  doc.save(`Ciel_Cross_Training_${a.ref}_${safeName(a.full_name)}.pdf`);
}
async function ctExcel(rows){
  try{ await loadScript(LIBS.exceljs); }catch(e){ return toast('The report tools could not load. Check your internet connection.', true); }
  const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Cross Training', {views:[{state:'frozen', ySplit:1}]}), dt = iso => iso ? new Date(iso + 'T00:00:00Z') : null;
  ws.columns = [['Reference', 16], ['Status', 26], ['Team Player ID', 15], ['Name', 28], ['Current job title', 28], ['Department', 22], ['Hosting department', 28], ['Cross train as', 30], ['Applied', 12], ['Start', 12], ['Deadline', 12], ['Recorded hours', 15], ['Evaluation', 12], ['Feedback', 12], ['Certificate no.', 18]].map(([header, width]) => ({header, width}));
  rows.forEach(r => ws.addRow([r.ref, CT_STATUS[r.status], r.emp_id, r.full_name, r.position, r.department, r.host_department, r.target_role, dt(dubaiISO(r.created_at)), dt(r.start_date), dt(r.deadline), Number(r.hours), r.eval_done ? 'Received' : 'Pending', r.feedback_done ? 'Received' : 'Pending', r.certificate_no || '']));
  ws.getRow(1).eachCell(c => { c.font = {bold:true, color:{argb:'FFFFFFFF'}}; c.fill = {type:'pattern', pattern:'solid', fgColor:{argb:'FF124769'}}; });
  [9, 10, 11].forEach(c => ws.getColumn(c).numFmt = 'dd.mm.yyyy'); ws.autoFilter = {from:{row:1, column:1}, to:{row:1, column:15}};
  const url = URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()])), a = document.createElement('a'); a.href = url; a.download = `Ciel_Cross_Training_${todayDubai()}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000); toast('Excel downloaded');
}
