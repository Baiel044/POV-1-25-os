/* Терминал симуляторунун интерфейси. Тапшырмалар L.tasks[].check(T) аркылуу
   системанын акыркы абалы боюнча текшерилет (T = TermCore.create(state)). */
(() => {
const M = window.M;
const esc = s => String(s).replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]));

window.RUNNER = {
  mount(el, L, ctx) {
    el.innerHTML = `<div class="panel"><div class="ph"><span data-r="title">${M('Ubuntu (WSL) терминалы', 'Терминал Ubuntu (WSL)')}</span><div class="row">
        <button type="button" class="sm" data-a="clear">${M('Тазалоо', 'Очистить')}</button>
        <button type="button" class="sm" data-a="reset">${M('Кайра баштоо', 'Начать заново')}</button></div></div>
      <div class="term" role="log" aria-label="${M('Терминал', 'Терминал')}"><div data-r="lines"></div>
        <div class="inrow"><span class="pr" data-r="pr"></span>&nbsp;<input data-r="in" aria-label="${M('Буйрук', 'Команда')}" autocomplete="off" autocapitalize="off" spellcheck="false"></div></div></div>
      ${L.ws.cheat ? `<details class="hint panel" style="padding:10px 14px"><summary>📋 ${M('Буйруктардын шпаргалкасы', 'Шпаргалка по командам')}</summary><div class="cheat">${L.ws.cheat}</div></details>` : ''}`;
    const q = n => el.querySelector(`[data-r="${n}"]`);
    const term = el.querySelector('.term'), lines = q('lines'), inp = q('in');
    let S = ctx.get('state', null) || TermCore.freshState(L.ws.setup);
    let T = TermCore.create(S);
    let screen = ctx.get('screen', []);
    let hi = S.hist.length;
    const save = () => { ctx.set('state', S); ctx.set('screen', screen.slice(-250)); };
    const prHtml = () => { const p = T.prompt(); return `<span class="pr">${p.user}:<b>${esc(p.path)}</b>$</span>`; };
    const add = html => { screen.push(html); const d = document.createElement('div'); d.className = 'ln'; d.innerHTML = html; lines.append(d); };
    const paint = () => { lines.innerHTML = screen.map(h => `<div class="ln">${h}</div>`).join(''); q('pr').innerHTML = prHtml(); term.scrollTop = term.scrollHeight; };
    if (!screen.length) screen = [esc(L.ws.motd || M('Ubuntu 24.04 LTS (WSL). "help" – буйруктардын тизмеси.', 'Ubuntu 24.04 LTS (WSL). "help" – список команд.'))];
    paint();

    function exec(line) {
      add(prHtml() + ' ' + esc(line));
      const res = T.run(line);
      let nano = null;
      for (const r of res) {
        if (r.t === 'clear') { screen = []; lines.innerHTML = ''; }
        else if (r.t === 'nano') nano = r.s;
        else if (r.t === 'err') add(`<span class="e">${esc(r.s)}</span>`);
        else if (r.t === 'html') add(r.s);
        else add(esc(r.s.replace(/\n$/, '')));
      }
      hi = S.hist.length;
      q('pr').innerHTML = prHtml(); save();
      term.scrollTop = term.scrollHeight;
      if (nano) openNano(nano);
    }
    function openNano(p) {
      const n = T.api.get(p), name = p.split('/').pop();
      const box = document.createElement('div'); box.className = 'nano';
      box.innerHTML = `<div class="box" role="dialog" aria-label="nano"><div class="hd">GNU nano 7.2 &nbsp; ${esc(T.api.short(p))}${n ? '' : M(' (жаңы файл)', ' (новый файл)')}</div>
        <textarea spellcheck="false" aria-label="${M('Файлдын мазмуну', 'Содержимое файла')}"></textarea>
        <div class="ft"><span><b>^O</b> ${M('Сактоо', 'Сохранить')}</span><span><b>^X</b> ${M('Чыгуу', 'Выход')}</span><button type="button" class="sm" data-a="s">${M('Сактоо жана чыгуу', 'Сохранить и выйти')}</button><button type="button" class="sm" data-a="x">${M('Сактабай чыгуу', 'Выйти без сохранения')}</button></div></div>`;
      document.body.append(box);
      const ta = box.querySelector('textarea'); ta.value = n ? n.d : ''; ta.focus();
      let saved = !!n, dirty = false;
      const doSave = () => { T.nanoSave(p, ta.value.endsWith('\n') || !ta.value ? ta.value : ta.value + '\n'); saved = true; dirty = false; save(); add(`<span class="g">[ ${esc(name)}: ${M('сакталды', 'сохранено')} ]</span>`); };
      const close = () => { box.remove(); inp.focus(); term.scrollTop = term.scrollHeight; };
      ta.addEventListener('input', () => { dirty = true; });
      ta.addEventListener('keydown', e => {
        if (e.ctrlKey && (e.key === 'o' || e.key === 'O' || e.key === 's' || e.key === 'S')) { e.preventDefault(); doSave(); }
        if (e.ctrlKey && (e.key === 'x' || e.key === 'X')) { e.preventDefault(); if (dirty && confirm(M('Өзгөртүүлөрдү сактайсызбы?', 'Сохранить изменения?'))) doSave(); close(); }
        if (e.key === 'Tab') { e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); }
      });
      box.querySelector('[data-a=s]').onclick = () => { doSave(); close(); };
      box.querySelector('[data-a=x]').onclick = close;
    }
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const v = inp.value; inp.value = ''; exec(v); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) { hi--; inp.value = S.hist[hi] || ''; } }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (hi < S.hist.length) { hi++; inp.value = S.hist[hi] || ''; } }
      else if (e.key === 'Tab') {
        e.preventDefault();
        const m = inp.value.match(/(\S*)$/), w = m[1], opts = T.complete(w);
        if (opts.length === 1) inp.value = inp.value.slice(0, inp.value.length - w.length) + opts[0];
        else if (opts.length > 1) {
          let pre = opts[0]; for (const o of opts) while (!o.startsWith(pre)) pre = pre.slice(0, -1);
          if (pre.length > w.length) inp.value = inp.value.slice(0, inp.value.length - w.length) + pre;
          else { add(prHtml() + ' ' + esc(inp.value)); add(opts.map(o => esc(o.split('/').filter(Boolean).pop() + (o.endsWith('/') ? '/' : ''))).join('  ')); term.scrollTop = term.scrollHeight; }
        }
      }
      else if (e.ctrlKey && (e.key === 'l' || e.key === 'L')) { e.preventDefault(); screen = []; lines.innerHTML = ''; save(); }
      else if (e.ctrlKey && (e.key === 'c' || e.key === 'C') && !getSelection().toString()) { e.preventDefault(); add(prHtml() + ' ' + esc(inp.value) + '^C'); inp.value = ''; }
    });
    term.addEventListener('mouseup', () => { if (!getSelection().toString()) inp.focus(); });
    el.querySelector('[data-a=clear]').onclick = () => { screen = []; lines.innerHTML = ''; save(); inp.focus(); };
    el.querySelector('[data-a=reset]').onclick = () => {
      if (!confirm(M('Терминалдагы бардык файлдар жана Git тарыхы өчүп, сабак башынан башталат. Улантасызбы?', 'Все файлы и история Git в терминале удалятся, урок начнётся сначала. Продолжить?'))) return;
      S = TermCore.freshState(L.ws.setup); T = TermCore.create(S); screen = [esc(L.ws.motd || M('Ubuntu 24.04 LTS (WSL). "help" – буйруктардын тизмеси.', 'Ubuntu 24.04 LTS (WSL). "help" – список команд.'))]; hi = 0; save(); paint();
    };
    return {
      async check() {
        const res = {};
        for (const t of L.tasks) {
          let r;
          try { r = t.check(T); } catch (e) { r = M('Текшерүүдө ката: ', 'Ошибка проверки: ') + e.message; }
          res[t.id] = r === true ? {ok: true, msg: t.okMsg || M('Туура аткарылды', 'Выполнено верно')} : {ok: false, msg: String(r)};
        }
        return res;
      }
    };
  }
};
})();
