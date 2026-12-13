/* Электрондук сабактардын жалпы кыймылдаткычы.
   Ар бир репозиторийде lessons.js window.COURSE'ду, runner-*.js window.RUNNER'ди берет.
   Баалоо: тапшырмалар 60 + кошумча 20 + суроолор 20 = 100 балл.
   Кийинки сабак мурдагы сабак 60 балл (баа «3») алганда гана ачылат. */
(() => {
'use strict';
/* Google Таблицанын шилтемеси (POV-1-25 сайтындагыдай эле) */
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbwr6xTxh9OaVAn_dPgkeLjcMFPmyWav1Ia20zkAVsoM6JnpdleAURWqzZl_T7kaNtQ-/exec';
const PASS = 60;               // кийинки сабакты ачуу үчүн керектүү балл
const W = {main: 60, extra: 20, quiz: 20};

const C = window.COURSE, R = window.RUNNER, M = window.M, LANG = window.I18N.L;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
const K = k => C.key + '_' + k;
const TEACHER = /[?&]mugalim\b/.test(location.search);
const ME = () => ({name: store.get('pov_name', ''), group: store.get('pov_group', 'ПОВ-1-25')});

/* ---------- баалоо ---------- */
const st = L => store.get(K(L.id), {tasks: {}, quiz: {}, quizDone: false, sent: false});
const save = (L, s) => store.set(K(L.id), s);
function score(L) {
  const s = st(L), main = L.tasks.filter(t => !t.extra), ex = L.tasks.filter(t => t.extra);
  const okN = arr => arr.filter(t => s.tasks[t.id] && s.tasks[t.id].ok).length;
  const m = main.length ? W.main * okN(main) / main.length : 0;
  const e = ex.length ? W.extra * okN(ex) / ex.length : 0;
  const qr = L.quiz.filter((q, k) => s.quiz[k] === q.a).length;
  const q = s.quizDone && L.quiz.length ? W.quiz * qr / L.quiz.length : 0;
  const total = Math.round(m + e + q);
  return {m: Math.round(m), e: Math.round(e), q: Math.round(q), total, mainOk: okN(main), mainN: main.length, exOk: okN(ex), exN: ex.length, qOk: qr, qN: L.quiz.length, quizDone: s.quizDone};
}
const grade = p => p >= 90 ? 5 : p >= 75 ? 4 : p >= PASS ? 3 : 2;
const unlocked = i => TEACHER || i === 0 || score(C.lessons[i - 1]).total >= PASS;

/* ---------- каркас ---------- */
document.title = C.title + ' · ПОВ-1-25';
document.body.innerHTML = `
${TEACHER ? `<div class="tmode">${M('Мугалим режими: бардык сабактар ачык. Студенттер үчүн шилтемени ?mugalim жок бериңиз.', 'Режим преподавателя: все уроки открыты. Студентам давайте ссылку без ?mugalim.')}</div>` : ''}
<header class="strip"><div class="wrap">
  <div class="top"><span>${M('Таш-Көмүр аймактык колледжи · ПОВ-1-25 · 209-ауд.', 'Таш-Кумырский региональный колледж · ПОВ-1-25 · ауд. 209')}</span>
    <div class="row"><button type="button" id="whoBtn" class="who"></button>
    <div class="lang" role="group" aria-label="Тил / Язык"><button type="button" data-lang="ky" aria-pressed="${LANG === 'ky'}">Кыргызча</button><button type="button" data-lang="ru" aria-pressed="${LANG === 'ru'}">Русский</button></div></div></div>
  <h1>${esc(C.title)}</h1>
  <p class="sub">${C.sub}</p>
  <div class="stats" id="stats"></div>
</div></header>
<nav class="nav" aria-label="${M('Сабактар', 'Уроки')}"><div class="scroll" id="nav"></div></nav>
<main id="main"></main>
<dialog id="who"><form method="dialog" id="whoF">
  <h2 style="font-size:24px">${M('Студент', 'Студент')}</h2>
  <p class="lead" style="margin:6px 0 14px">${M('Аты-жөнүңүздү жана тайпаңызды жазыңыз. Натыйжалар мугалимдин таблицасына ушул ат менен түшөт.', 'Напишите ФИО и группу. Результаты попадут в таблицу преподавателя под этим именем.')}</p>
  <div class="f"><label for="wName">${M('Аты-жөнү', 'ФИО')}</label><input id="wName" required autocomplete="name"></div>
  <div class="f"><label for="wGroup">${M('Тайпа', 'Группа')}</label><input id="wGroup" value="ПОВ-1-25"></div>
  <div class="row" style="justify-content:flex-end"><button type="submit" class="pri">${M('Сактоо', 'Сохранить')}</button></div>
</form></dialog>
<footer><div class="wrap"><span>© 2026 ${M('Бактыбек уулу Байэл', 'Бактыбек уулу Байэл')}</span><span>${esc(C.title)} · ${C.lessons.length} ${M('сабак · 14–18-декабрь 2026', 'урок(а) · 14–18 декабря 2026')}</span></div></footer>`;

const who = $('#who');
let whoNext = null;
function whoRender() { const m = ME(); $('#whoBtn').textContent = m.name ? `👤 ${m.name} · ${m.group}` : M('Аты-жөнүңүздү жазыңыз', 'Укажите ФИО'); }
function askWho(then) { whoNext = then || null; const m = ME(); $('#wName').value = m.name; $('#wGroup').value = m.group; try { who.showModal(); } catch (e) { who.setAttribute('open', ''); } }
$('#whoBtn').onclick = () => askWho();
$('#whoF').addEventListener('submit', () => {
  const n = $('#wName').value.trim(); if (!n) return;
  store.set('pov_name', n); store.set('pov_group', $('#wGroup').value.trim() || 'ПОВ-1-25');
  whoRender(); const f = whoNext; whoNext = null; if (f) setTimeout(f, 0);
});
document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { if (b.dataset.lang !== LANG) window.I18N.set(b.dataset.lang); });
whoRender();
if (!ME().name) setTimeout(() => askWho(), 300);

function toast(msg) {
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg;
  document.body.append(d); setTimeout(() => d.remove(), 4200);
}

function renderStats() {
  const sc = C.lessons.map(score), done = sc.filter(s => s.total >= PASS).length;
  const graded = sc.filter(s => s.total > 0);
  const avg = graded.length ? (graded.reduce((a, s) => a + grade(s.total), 0) / graded.length).toFixed(1) : '—';
  $('#stats').innerHTML = `<div><b>${done}/${C.lessons.length}</b>${M('сабак аткарылды', 'уроков выполнено')}</div><div><b>${sc.reduce((a, s) => a + s.total, 0)}</b>${M('жалпы балл', 'всего баллов')}</div><div><b>${avg}</b>${M('орточо баа', 'средняя оценка')}</div>`;
}
function renderNav() {
  const cur = curIdx();
  $('#nav').innerHTML = C.lessons.map((L, i) => {
    const u = unlocked(i), s = score(L), d = s.total >= PASS;
    return `<a href="#${L.id}" class="${u ? '' : 'locked'} ${d ? 'done' : ''}" ${i === cur ? 'aria-current="page"' : ''}>
      <span class="n">${u ? (d ? '✓' : i + 1) : '🔒'}</span><span>${esc(L.short)}<small>${esc(L.day)} · ${esc(L.date)}</small></span></a>`;
  }).join('');
}
function curIdx() { const i = C.lessons.findIndex(L => '#' + L.id === location.hash); return i < 0 ? 0 : i; }

/* ---------- сабак ---------- */
const views = {};
function lessonView(i) {
  const L = C.lessons[i];
  if (!unlocked(i)) {
    const P = C.lessons[i - 1], ps = score(P);
    const el = document.createElement('div'); el.className = 'band wrap';
    el.innerHTML = `<div class="panel lockbox"><div class="big">🔒</div>
      <h2 style="margin-top:12px">${esc(L.title)}</h2>
      <p class="lead" style="margin:8px auto">${M(`Бул сабак азырынча жабык. Алгач <b>${i}-сабактын</b> («${esc(P.short)}») тапшырмасын аткарып, жок дегенде <b>${PASS} балл</b> (баа «3») алыңыз.`, `Этот урок пока закрыт. Сначала выполните задание <b>урока ${i}</b> («${esc(P.short)}») минимум на <b>${PASS} баллов</b> (оценка «3»).`)}</p>
      <p>${M('Азыркы натыйжаңыз', 'Ваш текущий результат')}: <b>${ps.total} / 100</b></p>
      <a href="#${P.id}"><button class="pri" type="button">${M(`${i}-сабакка өтүү`, `Перейти к уроку ${i}`)}</button></a></div>`;
    return el;
  }
  if (views[L.id]) return views[L.id];
  const el = document.createElement('article'); el.className = 'band wrap';
  el.innerHTML = `
  <div class="meta"><span>${M(`${i + 1}-сабак`, `Урок ${i + 1}`)}</span><span>${esc(L.day)}, ${esc(L.date)}</span><span>${esc(L.pair)}</span><span>${esc(L.kind)}</span></div>
  <h2 style="font-size:clamp(26px,3.6vw,38px)">${esc(L.title)}</h2>
  <p class="lead"><b>${M('Максат', 'Цель')}:</b> ${L.goal}</p>
  <section class="part"><h2><span class="k">1</span>${M('Кыскача теория', 'Краткая теория')}</h2><div class="theory">${L.theory}</div></section>
  <section class="part"><h2><span class="k">2</span>${M('Тапшырма', 'Задание')}</h2>
    <p class="lead">${L.taskLead || M('Тапшырмаларды аткарып, <b>«Текшерүү»</b> баскычын басыңыз. Система ар бир кадамды өзү текшерип, туура же ката экенин көрсөтөт.', 'Выполните задания и нажмите <b>«Проверить»</b>. Система сама проверит каждый шаг и покажет, верно или нет.')}</p>
    <div class="ws">
      <div class="side">
        <div class="row" style="margin-bottom:12px"><button class="pri" type="button" data-r="check">▶ ${M('Текшерүү', 'Проверить')}</button><span class="st" data-r="chkSt"></span></div>
        <ol class="tasks" data-r="tasks"></ol>
      </div>
      <div data-r="runner"></div>
    </div>
  </section>
  <section class="part"><h2><span class="k">3</span>${M('Текшерүү суроолору', 'Контрольные вопросы')}</h2>
    <p class="lead">${M('Ар бир суроого бир жооп тандаңыз. Жоопторду бир гана жолу текшерүүгө болот.', 'Выберите один ответ на каждый вопрос. Проверить ответы можно только один раз.')}</p>
    <div data-r="quiz"></div>
    <div class="row"><button class="pri" type="button" data-r="qBtn">${M('Жоопторду текшерүү', 'Проверить ответы')}</button><span class="st" data-r="qSt"></span></div>
  </section>
  <section class="part"><h2><span class="k">4</span>${M('Баа', 'Оценка')}</h2>
    <div class="panel gcard"><div class="gbig" data-r="gbig">—</div><div>
      <table class="gt" data-r="gt"></table>
      <p class="st" style="margin-top:8px">${M(`Баалоо: 1–7-кадамдар – 60 %, кошумча тапшырма – 20 %, суроолорго жооп – 20 %. 90+ → «5», 75+ → «4», 60+ → «3». Кийинки сабак ${PASS} балл алганда ачылат.`, `Оценивание: шаги 1–7 – 60 %, доп. задание – 20 %, ответы на вопросы – 20 %. 90+ → «5», 75+ → «4», 60+ → «3». Следующий урок откроется при ${PASS} баллах.`)}</p>
      <div class="row" style="margin-top:10px"><button type="button" class="ok" data-r="send">${M('Мугалимге жөнөтүү', 'Отправить преподавателю')}</button><span class="st" data-r="sendSt"></span><span data-r="next"></span></div>
    </div></div>
  </section>`;
  const r = n => el.querySelector(`[data-r="${n}"]`);
  const ctx = {get: (k, d) => store.get(K(L.id + '_' + k), d), set: (k, v) => store.set(K(L.id + '_' + k), v), del: k => store.del(K(L.id + '_' + k))};
  const inst = R.mount(r('runner'), L, ctx);

  function renderTasks() {
    const s = st(L), main = L.tasks.filter(t => !t.extra).length;
    r('tasks').innerHTML = L.tasks.map((t, k) => {
      const res = s.tasks[t.id], cls = res ? (res.ok ? 'ok' : 'no') : '';
      const pts = t.extra ? W.extra / L.tasks.filter(x => x.extra).length : W.main / main;
      return `<li class="${cls} ${t.extra ? 'extra' : ''}"><i>${res ? (res.ok ? '✓' : '✗') : (t.extra ? '+' : k + 1)}</i><div class="tt"><b class="pts">${Math.round(pts * 10) / 10} ${M('б.', 'б.')}</b>${t.extra ? `<b>${M('Кошумча', 'Дополнительно')}:</b> ` : ''}${t.text}${res && res.msg ? `<div class="msg">${esc(res.msg)}</div>` : ''}</div></li>`;
    }).join('');
  }
  function renderQuiz() {
    const s = st(L), done = s.quizDone;
    r('quiz').innerHTML = L.quiz.map((q, k) => `<div class="panel q"><div class="qt">${k + 1}. ${q.q}</div>${q.o.map((o, j) => {
      let c = ''; if (done) { if (j === q.a) c = 'right'; else if (s.quiz[k] === j) c = 'wrong'; }
      return `<label class="${c}"><input type="radio" name="${L.id}q${k}" value="${j}" ${s.quiz[k] === j ? 'checked' : ''} ${done ? 'disabled' : ''}><span>${o}</span></label>`;
    }).join('')}${done && q.e ? `<p class="st" style="margin:6px 8px 0">💡 ${q.e}</p>` : ''}</div>`).join('');
    r('qBtn').disabled = done;
    r('qSt').textContent = done ? `${M('Натыйжа', 'Результат')}: ${score(L).qOk} / ${L.quiz.length}` : `${Object.keys(s.quiz).length} / ${L.quiz.length} ${M('жооп тандалды', 'ответов выбрано')}`;
  }
  function renderGrade() {
    const s = score(L), g = grade(s.total);
    r('gbig').textContent = s.total ? g : '—'; r('gbig').className = 'gbig' + (s.total ? ' g' + g : '');
    r('gt').innerHTML = `<tr><td>${M('Тапшырмалар', 'Задания')} (${s.mainOk}/${s.mainN})</td><td>${s.m} / ${W.main}</td></tr>
      <tr><td>${M('Кошумча тапшырма', 'Доп. задание')} (${s.exOk}/${s.exN})</td><td>${s.e} / ${W.extra}</td></tr>
      <tr><td>${M('Суроолор', 'Вопросы')} (${s.quizDone ? s.qOk + '/' + s.qN : M('жооп берилген жок', 'нет ответа')})</td><td>${s.q} / ${W.quiz}</td></tr>
      <tr class="tot"><td>${M('Жалпы', 'Итого')}</td><td>${s.total} / 100</td></tr>`;
    const nx = C.lessons[i + 1];
    r('next').innerHTML = nx ? (s.total >= PASS || TEACHER ? `<a href="#${nx.id}"><button class="pri" type="button">${M('Кийинки сабак →', 'Следующий урок →')}</button></a>` : `<span class="st">🔒 ${M(`Кийинки сабак ${PASS} баллдан кийин ачылат`, `Следующий урок откроется после ${PASS} баллов`)}</span>`) : '';
  }
  function refresh() { renderTasks(); renderGrade(); renderStats(); renderNav(); }

  r('check').onclick = async () => {
    const before = score(L).total;
    r('check').disabled = true; r('chkSt').textContent = M('Текшерилип жатат…', 'Проверяется…'); r('chkSt').classList.remove('err');
    let res;
    try { res = await inst.check(); }
    catch (e) { r('chkSt').textContent = M('Ката: ', 'Ошибка: ') + e.message; r('chkSt').classList.add('err'); r('check').disabled = false; return; }
    const s = st(L); s.tasks = {};
    for (const t of L.tasks) s.tasks[t.id] = res[t.id] || {ok: false, msg: M('Текшерилген жок', 'Не проверено')};
    save(L, s); refresh();
    const sc = score(L);
    r('check').disabled = false;
    r('chkSt').textContent = `${sc.mainOk}/${sc.mainN} ${M('тапшырма туура', 'заданий верно')}${sc.exN ? `, ${M('кошумча', 'доп.')} ${sc.exOk}/${sc.exN}` : ''}`;
    if (before < PASS && sc.total >= PASS && C.lessons[i + 1]) toast(M(`🎉 ${i + 2}-сабак ачылды!`, `🎉 Урок ${i + 2} открыт!`));
  };
  r('quiz').addEventListener('change', e => {
    const m = e.target.name && e.target.name.match(/q(\d+)$/); if (!m) return;
    const s = st(L); if (s.quizDone) return; s.quiz[+m[1]] = +e.target.value; save(L, s); renderQuiz();
  });
  r('qBtn').onclick = () => {
    const s = st(L);
    if (Object.keys(s.quiz).length < L.quiz.length) { r('qSt').textContent = M('Бардык суроолорго жооп бериңиз.', 'Ответьте на все вопросы.'); return; }
    const before = score(L).total;
    s.quizDone = true; save(L, s); renderQuiz(); refresh();
    if (before < PASS && score(L).total >= PASS && C.lessons[i + 1]) toast(M(`🎉 ${i + 2}-сабак ачылды!`, `🎉 Урок ${i + 2} открыт!`));
  };
  r('send').onclick = () => {
    const go = () => {
      const s = score(L), sx = st(L);
      const ans = L.tasks.map((t, k) => `${t.extra ? '+' : k + 1}${sx.tasks[t.id] && sx.tasks[t.id].ok ? '✓' : '✗'}`).join(' ')
        + ` | суроолор ${s.quizDone ? s.qOk + '/' + s.qN : '—'} | баа ${grade(s.total)}`;
      r('sendSt').textContent = M('Жөнөтүлүп жатат…', 'Отправляется…'); r('sendSt').classList.remove('err');
      const m = ME();
      fetch(SHEET_URL, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain;charset=utf-8'},
        body: JSON.stringify({type: 'test', name: m.name, group: m.group, topic: `${C.topic} · ${i + 1}-сабак: ${L.short}${LANG === 'ru' ? ' (RU)' : ''}`, score: s.total, total: 100, answers: ans})})
        .then(() => { r('sendSt').textContent = M(`✓ Жөнөтүлдү: ${s.total}/100, баа «${grade(s.total)}»`, `✓ Отправлено: ${s.total}/100, оценка «${grade(s.total)}»`); const x = st(L); x.sent = true; save(L, x); },
              () => { r('sendSt').textContent = M('Жөнөтүлгөн жок. Интернетти текшериңиз.', 'Не отправлено. Проверьте интернет.'); r('sendSt').classList.add('err'); });
    };
    if (!ME().name) askWho(go); else go();
  };
  renderTasks(); renderQuiz(); renderGrade();
  views[L.id] = el;
  return el;
}

function route() {
  const i = curIdx(), main = $('#main');
  main.replaceChildren(lessonView(i));
  renderNav(); renderStats();
  const a = $('#nav a[aria-current]'); if (a) a.scrollIntoView({block: 'nearest', inline: 'nearest'});
  if (R.shown) R.shown(C.lessons[i]);
}
addEventListener('hashchange', () => { route(); scrollTo({top: 0}); });
route();
})();
