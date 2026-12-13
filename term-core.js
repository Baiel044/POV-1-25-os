/* Linux (Ubuntu/WSL) терминалынын окуу симулятору: файл системасы, укуктар, apt, скрипттер жана Git.
   DOM'го көз каранды эмес: TermCore.create(state) → {run(line) → [{t:'out'|'err'|'html', s}], ...} */
(function (G) {
'use strict';
const HOME = '/home/student', USER = 'student', HOST = 'pov';
const M = (k, r) => (G.I18N && G.I18N.L === 'ru' ? r : k);
const now = () => Date.now();
const D = (c = {}, m = 0o755) => ({t: 'd', c, m, mt: now()});
const Fl = (d = '', m = 0o644) => ({t: 'f', d, m, mt: now()});
const PKGS = {tree: '2.1.1', htop: '3.3.0', curl: '8.5.0', mc: '4.8.30', neofetch: '7.1.0', cowsay: '3.03'};

function freshState(extra) {
  const S = {
    fs: D({
      bin: D(), etc: D({hostname: Fl(HOST + '\n'), 'os-release': Fl('NAME="Ubuntu"\nVERSION="24.04 LTS (Noble Numbat)"\n')}),
      home: D({student: D({'.bashrc': Fl('# ~/.bashrc\nalias ll="ls -la"\n'), Documents: D(), Downloads: D()})}),
      tmp: D({}, 0o777), usr: D({bin: D()}), var: D({log: D()})
    }),
    cwd: HOME, hist: [], flags: {}, pkgs: ['nano', 'git', 'grep'], aptUpdated: false,
    git: {config: {}, repos: {}, remotes: {}, objs: {}}
  };
  if (extra) extra(S, api(S));
  return S;
}

/* ---------- жолдор ---------- */
function api(S) {
  const norm = (p, cwd = S.cwd) => {
    if (p == null || p === '') p = '.';
    if (p === '~' || p.startsWith('~/')) p = HOME + p.slice(1);
    const parts = (p.startsWith('/') ? p : cwd + '/' + p).split('/');
    const out = [];
    for (const x of parts) { if (!x || x === '.') continue; if (x === '..') out.pop(); else out.push(x); }
    return '/' + out.join('/');
  };
  const get = p => { let n = S.fs; for (const x of p.split('/').filter(Boolean)) { if (!n || n.t !== 'd') return null; n = n.c[x]; } return n || null; };
  const parentOf = p => { const i = p.lastIndexOf('/'); return [p.slice(0, i) || '/', p.slice(i + 1)]; };
  const short = p => p === HOME ? '~' : p.startsWith(HOME + '/') ? '~' + p.slice(HOME.length) : p;
  const walk = (p, fn) => { const n = get(p); if (!n) return; fn(p, n); if (n.t === 'd') for (const k of Object.keys(n.c).sort()) walk((p === '/' ? '' : p) + '/' + k, fn); };
  const write = (p, d, append) => {
    const [dir, name] = parentOf(p), dn = get(dir);
    if (!dn || dn.t !== 'd') return `${short(p)}: No such file or directory`;
    const ex = dn.c[name];
    if (ex && ex.t === 'd') return `${short(p)}: Is a directory`;
    if (ex) { ex.d = append ? ex.d + d : d; ex.mt = now(); } else dn.c[name] = Fl(d);
    return null;
  };
  return {norm, get, parentOf, short, walk, write};
}

/* ---------- сапты талдоо ---------- */
function tokenize(line, env) {
  const toks = []; let cur = null, i = 0;
  const push = () => { if (cur) toks.push(cur); cur = null; };
  const add = (ch, quoted) => { if (!cur) cur = {v: '', uq: ''}; cur.v += ch; if (!quoted) cur.uq += ch; };
  const varAt = (j) => { const m = line.slice(j).match(/^\$(\{(\w+)\}|(\w+))/); if (!m) return null; return {len: m[0].length, val: env[m[2] || m[3]] ?? ''}; };
  while (i < line.length) {
    const ch = line[i];
    if (ch === "'") { const j = line.indexOf("'", i + 1); if (j < 0) throw new Error(M('жабылбаган тырмакча \'', 'незакрытая кавычка \'')); if (!cur) cur = {v: '', uq: ''}; cur.v += line.slice(i + 1, j); cur.q = 1; i = j + 1; continue; }
    if (ch === '"') {
      if (!cur) cur = {v: '', uq: ''}; cur.q = 1; i++;
      while (i < line.length && line[i] !== '"') {
        if (line[i] === '\\' && '"\\$`'.includes(line[i + 1])) { cur.v += line[i + 1]; i += 2; continue; }
        if (line[i] === '$') { const v = varAt(i); if (v) { cur.v += v.val; i += v.len; continue; } }
        cur.v += line[i++];
      }
      if (i >= line.length) throw new Error(M('жабылбаган тырмакча "', 'незакрытая кавычка "'));
      i++; continue;
    }
    if (ch === '\\') { add(line[i + 1] || '', true); i += 2; continue; }
    if (ch === '#' && !cur) break;
    if (/\s/.test(ch)) { push(); i++; continue; }
    if (ch === '|' || ch === ';' || (ch === '&' && line[i + 1] === '&') || ch === '>') {
      push();
      let op = ch;
      if ((ch === '|' || ch === '&' || ch === '>') && line[i + 1] === ch) op = ch + ch;
      toks.push({op}); i += op.length; continue;
    }
    if (ch === '$') { const v = varAt(i); if (v) { add(v.val, true); i += v.len; continue; } }
    add(ch, false); i++;
  }
  push();
  return toks;
}
function braceExpand(t) {
  const m = t.uq.match(/\{([^{}]*,[^{}]*)\}/);
  if (!m || t.q) return [t.v];
  const k = t.v.indexOf(m[0]); if (k < 0) return [t.v];
  return m[1].split(',').flatMap(x => braceExpand({v: t.v.slice(0, k) + x + t.v.slice(k + m[0].length), uq: t.uq.replace(m[0], x)}));
}
const globRe = (g) => new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');

/* ---------- Git жардамчылары ---------- */
const hex = () => Math.random().toString(16).slice(2, 9).padEnd(7, '0');
function parseRemote(url) {
  let m = url.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(\.git)?\/?$/i);
  if (m) return {key: (m[1] + '/' + m[2]).toLowerCase(), user: m[1], name: m[2], ssh: false};
  m = url.match(/^git@github\.com:([\w.-]+)\/([\w.-]+?)(\.git)?$/i);
  if (m) return {key: (m[1] + '/' + m[2]).toLowerCase(), user: m[1], name: m[2], ssh: true};
  return null;
}
function gitignoreTest(text) {
  const pats = (text || '').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));
  return rel => pats.some(p => {
    const q = p.replace(/^\//, '');
    if (q.endsWith('/')) { const d = q.slice(0, -1); return rel.startsWith(d + '/') || rel.split('/').slice(0, -1).includes(d); }
    const re = globRe(q), base = rel.split('/').pop();
    return re.test(rel) || (!q.includes('/') && (re.test(base) || rel.split('/').slice(0, -1).some(x => re.test(x))));
  });
}

function create(S) {
  const A = api(S), {norm, get, parentOf, short, walk, write} = A;
  const G = S.git;
  const env = () => ({HOME, USER, PWD: S.cwd, SHELL: '/bin/bash'});
  let depth = 0;

  /* ----- git ички функциялар ----- */
  const repoRoot = (p = S.cwd) => { let x = p; for (;;) { if (G.repos[x]) return x; if (x === '/') return null; x = parentOf(x)[0]; } };
  const snapWork = (root) => {
    const R = G.repos[root], out = {};
    const gi = get(root + '/.gitignore'), ign = gitignoreTest(gi && gi.t === 'f' ? gi.d : '');
    walk(root, (p, n) => {
      if (n.t !== 'f') return;
      const rel = p.slice(root.length + 1);
      if (rel.startsWith('.git/')) return;
      if (ign(rel) && !(rel in R.index)) return;
      out[rel] = n.d;
    });
    return out;
  };
  const headId = R => R.branches[R.head] || null;
  const snapOf = id => id ? G.objs[id].snap : {};
  const ancestors = id => { const s = new Set(), st = [id]; while (st.length) { const x = st.pop(); if (!x || s.has(x)) continue; s.add(x); st.push(...G.objs[x].parents); } return s; };
  const isAnc = (a, b) => !a || ancestors(b).has(a);
  const mergeBase = (a, b) => { const A1 = ancestors(a); let best = null, bt = -1; for (const x of ancestors(b)) if (A1.has(x) && G.objs[x].time > bt) { best = x; bt = G.objs[x].time; } return best; };
  const mkCommit = (msg, parents, snap) => {
    const id = hex(); G.objs[id] = {msg, parents: parents.filter(Boolean), snap: {...snap}, time: now() + Object.keys(G.objs).length, author: G.config['user.name'] || ''}; return id;
  };
  const diffSnap = (a, b) => { const r = []; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (!(k in a)) r.push(['new file', k]); else if (!(k in b)) r.push(['deleted', k]); else if (a[k] !== b[k]) r.push(['modified', k]); } return r.sort((x, y) => x[1].localeCompare(y[1])); };
  const status = root => {
    const R = G.repos[root], H = snapOf(headId(R)), W = snapWork(root);
    const staged = diffSnap(H, R.index), unstaged = [], untracked = [];
    for (const k of Object.keys(R.index)) { if (!(k in W)) unstaged.push(['deleted', k]); else if (W[k] !== R.index[k]) unstaged.push(['modified', k]); }
    for (const k of Object.keys(W)) if (!(k in R.index)) untracked.push(k);
    return {staged, unstaged, untracked, clean: !staged.length && !unstaged.length && !untracked.length};
  };
  const setWork = (root, from, to) => {
    for (const k of Object.keys(from)) if (!(k in to)) { const [d, n] = parentOf(root + '/' + k); const dn = get(d); if (dn) delete dn.c[n]; }
    for (const [k, v] of Object.entries(to)) { mkdirp(parentOf(root + '/' + k)[0]); write(root + '/' + k, v); }
  };
  const mkdirp = p => { let n = S.fs; for (const x of p.split('/').filter(Boolean)) { if (!n.c[x]) n.c[x] = D(); n = n.c[x]; if (n.t !== 'd') return false; } return true; };
  const remoteOf = (R, name = 'origin') => R.remotes[name] ? parseRemote(R.remotes[name]) : null;
  const hasKey = () => { const k = get(HOME + '/.ssh/id_ed25519.pub') || get(HOME + '/.ssh/id_rsa.pub'); return !!k; };

  function git(a) {
    const o = [], err = [];
    const sub = a[0];
    const root = repoRoot(), R = root ? G.repos[root] : null;
    const need = () => { if (!R) { err.push('fatal: not a git repository (or any of the parent directories): .git'); return false; } return true; };
    const ret = (code = 0) => ({out: o.length ? o.join('\n') + '\n' : '', err: err.join('\n'), code: err.length && code === 0 ? 1 : code});
    switch (sub) {
      case undefined: case 'help': case '--help':
        o.push('usage: git <command>', '', '   init  clone  status  add  commit  log  branch  checkout  switch', '   merge  remote  push  pull  diff  config  restore'); return ret();
      case '--version': case 'version': o.push('git version 2.43.0'); return ret();
      case 'config': {
        const args = a.slice(1).filter(x => x !== '--global' && x !== '--local');
        if (args[0] === '--list' || args[0] === '-l') { for (const [k, v] of Object.entries(G.config)) o.push(`${k}=${v}`); return ret(); }
        if (!args[0]) { err.push('usage: git config --global user.name "Аты"'); return ret(1); }
        if (args.length === 1) { if (G.config[args[0]] != null) o.push(G.config[args[0]]); return ret(G.config[args[0]] != null ? 0 : 1); }
        G.config[args[0]] = args.slice(1).join(' '); return ret();
      }
      case 'init': {
        if (G.repos[S.cwd]) { o.push(`Reinitialized existing Git repository in ${S.cwd}/.git/`); return ret(); }
        G.repos[S.cwd] = {head: 'main', branches: {main: null}, index: {}, remotes: {}, merge: null};
        get(S.cwd).c['.git'] = D(); o.push(`Initialized empty Git repository in ${S.cwd}/.git/`); return ret();
      }
      case 'clone': {
        const url = a[1]; if (!url) { err.push('fatal: You must specify a repository to clone.'); return ret(128); }
        const r = parseRemote(url);
        if (!r) { err.push(`fatal: repository '${url}' not found\n${M('(Үлгү: https://github.com/ЛОГИН/ЛОГИН.github.io.git)', '(Образец: https://github.com/ЛОГИН/ЛОГИН.github.io.git)')}`); return ret(128); }
        if (r.ssh && !hasKey()) { err.push('git@github.com: Permission denied (publickey).\nfatal: Could not read from remote repository.\n' + M('(Алгач ssh-keygen менен ачкыч түзүңүз)', '(Сначала создайте ключ через ssh-keygen)')); return ret(128); }
        const dir = norm(a[2] || r.name), ex = get(dir);
        if (ex && (ex.t !== 'd' || Object.keys(ex.c).length)) { err.push(`fatal: destination path '${a[2] || r.name}' already exists and is not an empty directory.`); return ret(128); }
        if (!G.remotes[r.key]) {
          const id = mkCommit('Initial commit', [], {'README.md': `# ${r.name}\n`});
          G.objs[id].author = r.user;
          G.remotes[r.key] = {branches: {main: id}, user: r.user, name: r.name};
        }
        const RM = G.remotes[r.key];
        o.push(`Cloning into '${a[2] || r.name}'...`, 'remote: Enumerating objects: 3, done.', 'remote: Total 3 (delta 0), reused 0 (delta 0)', 'Receiving objects: 100% (3/3), done.');
        mkdirp(dir); get(dir).c['.git'] = D();
        const tip = RM.branches.main;
        G.repos[dir] = {head: 'main', branches: {main: tip}, index: {...snapOf(tip)}, remotes: {origin: url}, merge: null};
        setWork(dir, {}, snapOf(tip));
        S.flags.cloned = r.key;
        return ret();
      }
      case 'status': {
        if (!need()) return ret(128);
        const s = status(root), rm = remoteOf(R);
        o.push(`On branch ${R.head}`);
        if (rm && G.remotes[rm.key]) {
          const rt = G.remotes[rm.key].branches[R.head], lt = headId(R);
          if (rt && lt && rt !== lt) {
            if (isAnc(rt, lt)) { const n = [...ancestors(lt)].filter(x => !ancestors(rt).has(x)).length; o.push(`Your branch is ahead of 'origin/${R.head}' by ${n} commit${n > 1 ? 's' : ''}.`, '  (use "git push" to publish your local commits)'); }
          } else if (rt && rt === lt) o.push(`Your branch is up to date with 'origin/${R.head}'.`);
        }
        if (!headId(R)) o.push('', 'No commits yet');
        if (R.merge) o.push('You have unmerged paths.', '  (fix conflicts and run "git commit")');
        if (s.staged.length) { o.push('', 'Changes to be committed:', '  (use "git restore --staged <file>..." to unstage)'); s.staged.forEach(([k, f]) => o.push(`\t${(k + ':').padEnd(12)}${f}`)); }
        if (s.unstaged.length) { o.push('', 'Changes not staged for commit:', '  (use "git add <file>..." to update what will be committed)'); s.unstaged.forEach(([k, f]) => o.push(`\t${(k + ':').padEnd(12)}${f}`)); }
        if (s.untracked.length) { o.push('', 'Untracked files:', '  (use "git add <file>..." to include in what will be committed)'); s.untracked.forEach(f => o.push('\t' + f)); }
        if (s.clean) o.push(R.merge ? 'All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)' : 'nothing to commit, working tree clean');
        S.flags.status = true;
        return ret();
      }
      case 'add': {
        if (!need()) return ret(128);
        const paths = a.slice(1).filter(x => !x.startsWith('-') || x === '-A');
        if (!paths.length) { err.push('Nothing specified, nothing added.\nhint: Maybe you wanted to say \'git add .\'?'); return ret(); }
        const W = snapWork(root);
        const gi = get(root + '/.gitignore'), ign = gitignoreTest(gi && gi.t === 'f' ? gi.d : '');
        for (const p of paths) {
          let rel;
          if (p === '.' || p === '-A' || p === '--all' || p === '*') rel = norm('.') === root ? '' : norm('.').slice(root.length + 1);
          else { const ab = norm(p); if (!(ab + '/').startsWith(root + '/')) { err.push(`fatal: '${p}' is outside repository`); continue; } rel = ab.slice(root.length + 1); }
          const under = k => !rel || k === rel || k.startsWith(rel + '/');
          let hit = false;
          for (const k of Object.keys(W)) if (under(k)) { R.index[k] = W[k]; hit = true; }
          for (const k of Object.keys(R.index)) if (under(k) && !(k in W)) { delete R.index[k]; hit = true; }
          if (!hit) {
            const n = get(norm(p));
            if (n && n.t === 'f' && ign(rel)) err.push(`The following paths are ignored by one of your .gitignore files:\n${rel}\nhint: Use -f if you really want to add them.`);
            else if (!n) err.push(`fatal: pathspec '${p}' did not match any files`);
          }
        }
        return ret();
      }
      case 'commit': {
        if (!need()) return ret(128);
        const all = a.includes('-a') || a.includes('-am');
        const mi = a.findIndex(x => x === '-m' || x === '-am');
        if (mi < 0 || a[mi + 1] == null) { err.push(M('Бул симулятордо билдирүүнү -m менен жазыңыз: git commit -m "Биринчи бет"', 'В этом симуляторе пишите сообщение через -m: git commit -m "Первая страница"')); return ret(1); }
        if (!G.config['user.name'] || !G.config['user.email']) { err.push('Author identity unknown\n\n*** Please tell me who you are.\n\nRun\n\n  git config --global user.email "you@example.com"\n  git config --global user.name "Your Name"\n\nfatal: unable to auto-detect email address (got \'student@pov.(none)\')'); return ret(128); }
        if (all) { const W = snapWork(root); for (const k of Object.keys(R.index)) { if (k in W) R.index[k] = W[k]; else delete R.index[k]; } }
        const H = headId(R);
        if (R.merge) {
          const bad = R.merge.conflicts.filter(k => /^(<<<<<<<|=======|>>>>>>>)/m.test(R.index[k] || ''));
          if (bad.length) { err.push('error: Committing is not possible because you have unmerged files.\n' + bad.map(k => 'U\t' + k).join('\n') + '\nhint: Fix them up in the work tree, and then use \'git add <file>\''); return ret(128); }
        } else if (!diffSnap(snapOf(H), R.index).length) { o.push(`On branch ${R.head}`, 'nothing to commit, working tree clean'); return ret(1); }
        const changed = diffSnap(snapOf(H), R.index).length;
        const id = mkCommit(a[mi + 1], [H, R.merge && R.merge.theirs], R.index);
        R.branches[R.head] = id;
        if (R.merge) { if (R.merge.conflicts.length) S.flags.conflictResolved = true; if (R.head === 'main') S.flags.merged = true; R.merge = null; }
        o.push(`[${R.head}${H ? '' : ' (root-commit)'} ${id}] ${a[mi + 1]}`, ` ${changed} file${changed === 1 ? '' : 's'} changed`);
        return ret();
      }
      case 'log': {
        if (!need()) return ret(128);
        const H = headId(R);
        if (!H) { err.push(`fatal: your current branch '${R.head}' does not have any commits yet`); return ret(128); }
        const ids = [...ancestors(H)].sort((x, y) => G.objs[y].time - G.objs[x].time);
        const rm = remoteOf(R), rb = rm && G.remotes[rm.key] ? G.remotes[rm.key].branches : {};
        const one = a.includes('--oneline');
        for (const id of ids) {
          const refs = [];
          if (id === H) refs.push(`HEAD -> ${R.head}`);
          for (const [b, t] of Object.entries(R.branches)) if (t === id && b !== R.head) refs.push(b);
          for (const [b, t] of Object.entries(rb)) if (t === id) refs.push('origin/' + b);
          const c = G.objs[id], rs = refs.length ? ` (${refs.join(', ')})` : '';
          if (one) o.push(`${id}${rs} ${c.msg}`);
          else o.push(`commit ${id}${rs}`, `Author: ${c.author}`, `Date:   ${new Date(c.time).toString().slice(0, 24)}`, '', '    ' + c.msg, '');
        }
        if (one) S.flags.logOneline = true;
        return ret();
      }
      case 'branch': {
        if (!need()) return ret(128);
        const args = a.slice(1);
        if (!args.length || args[0] === '-a' || args[0] === '--list') { for (const b of Object.keys(R.branches).sort()) o.push((b === R.head ? '* ' : '  ') + b); return ret(); }
        if (args[0] === '-d' || args[0] === '-D') { const b = args[1]; if (!(b in R.branches)) err.push(`error: branch '${b}' not found.`); else if (b === R.head) err.push(`error: Cannot delete branch '${b}' checked out`); else { delete R.branches[b]; o.push(`Deleted branch ${b}.`); } return ret(); }
        const b = args[0];
        if (!headId(R)) { err.push(`fatal: Not a valid object name: '${R.head}'.`); return ret(128); }
        if (b in R.branches) { err.push(`fatal: a branch named '${b}' already exists`); return ret(128); }
        R.branches[b] = headId(R); return ret();
      }
      case 'checkout': case 'switch': {
        if (!need()) return ret(128);
        const cflag = a.includes('-b') || a.includes('-c');
        const b = a.slice(1).filter(x => !x.startsWith('-'))[0];
        if (!b) { err.push(`fatal: missing branch name`); return ret(128); }
        if (cflag) { if (b in R.branches) { err.push(`fatal: a branch named '${b}' already exists`); return ret(128); } R.branches[b] = headId(R); R.head = b; o.push(`Switched to a new branch '${b}'`); return ret(); }
        if (!(b in R.branches)) { err.push(sub === 'switch' ? `fatal: invalid reference: ${b}` : `error: pathspec '${b}' did not match any file(s) known to git`); return ret(1); }
        if (b === R.head) { o.push(`Already on '${b}'`); return ret(); }
        const s = status(root);
        if (s.staged.length || s.unstaged.length || R.merge) { err.push('error: Your local changes to the following files would be overwritten by checkout:\n' + [...s.staged, ...s.unstaged].map(x => '\t' + x[1]).join('\n') + '\nPlease commit your changes or stash them before you switch branches.\nAborting'); return ret(1); }
        const from = snapOf(headId(R)), to = snapOf(R.branches[b]);
        setWork(root, from, to); R.index = {...to}; R.head = b;
        o.push(`Switched to branch '${b}'`); return ret();
      }
      case 'merge': {
        if (!need()) return ret(128);
        if (a[1] === '--abort') { if (!R.merge) { err.push('fatal: There is no merge to abort (MERGE_HEAD missing).'); return ret(128); } const H = snapOf(headId(R)); setWork(root, snapWork(root), H); R.index = {...H}; R.merge = null; return ret(); }
        const b = a[1];
        if (R.merge) { err.push('error: Merging is not possible because you have unmerged files.'); return ret(128); }
        if (!(b in R.branches)) { err.push(`merge: ${b} - not something we can merge`); return ret(1); }
        const s = status(root);
        if (s.staged.length || s.unstaged.length) { err.push('error: Your local changes would be overwritten by merge.\nPlease commit your changes before you merge.\nAborting'); return ret(1); }
        const ours = headId(R), theirs = R.branches[b];
        if (isAnc(theirs, ours)) { o.push('Already up to date.'); return ret(); }
        if (isAnc(ours, theirs)) {
          o.push(`Updating ${ours}..${theirs}`, 'Fast-forward');
          setWork(root, snapOf(ours), snapOf(theirs)); R.index = {...snapOf(theirs)}; R.branches[R.head] = theirs;
          if (R.head === 'main') S.flags.merged = true;
          return ret();
        }
        const base = snapOf(mergeBase(ours, theirs)), O = snapOf(ours), T = snapOf(theirs), M = {}, conf = [];
        for (const k of new Set([...Object.keys(O), ...Object.keys(T)])) {
          const bo = base[k], oo = O[k], tt = T[k];
          if (oo === tt) { if (oo != null) M[k] = oo; }
          else if (oo === bo) { if (tt != null) M[k] = tt; }
          else if (tt === bo) { if (oo != null) M[k] = oo; }
          else { conf.push(k); M[k] = `<<<<<<< HEAD\n${(oo || '').replace(/\n$/, '')}\n=======\n${(tt || '').replace(/\n$/, '')}\n>>>>>>> ${b}\n`; o.push(`Auto-merging ${k}`, `CONFLICT (content): Merge conflict in ${k}`); }
        }
        setWork(root, O, M); R.index = {...M};
        if (conf.length) { R.merge = {theirs, name: b, conflicts: conf}; S.flags.conflict = true; o.push('Automatic merge failed; fix conflicts and then commit the result.'); return ret(1); }
        const id = mkCommit(`Merge branch '${b}'`, [ours, theirs], M); R.branches[R.head] = id;
        if (R.head === 'main') S.flags.merged = true;
        o.push("Merge made by the 'ort' strategy."); return ret();
      }
      case 'remote': {
        if (!need()) return ret(128);
        const [op, name, url] = a.slice(1);
        if (!op || op === '-v') { for (const [n, u] of Object.entries(R.remotes)) o.push(`${n}\t${u} (fetch)`, `${n}\t${u} (push)`); return ret(); }
        if (op === 'add') { if (R.remotes[name]) { err.push(`error: remote ${name} already exists.`); return ret(3); } if (!url) { err.push('usage: git remote add <name> <url>'); return ret(1); } R.remotes[name] = url; return ret(); }
        if (op === 'set-url') { if (!R.remotes[name]) { err.push(`error: No such remote '${name}'`); return ret(2); } R.remotes[name] = url; return ret(); }
        if (op === 'remove' || op === 'rm') { delete R.remotes[name]; return ret(); }
        err.push('usage: git remote [-v | add | set-url | remove]'); return ret(1);
      }
      case 'push': {
        if (!need()) return ret(128);
        const args = a.slice(1).filter(x => !x.startsWith('-'));
        const rname = args[0] || 'origin', br = args[1] || R.head;
        if (!R.remotes[rname]) { err.push(`fatal: '${rname}' does not appear to be a git repository\nfatal: Could not read from remote repository.`); return ret(128); }
        const rm = parseRemote(R.remotes[rname]);
        if (!rm) { err.push('fatal: repository not found'); return ret(128); }
        if (rm.ssh && !hasKey()) { err.push('git@github.com: Permission denied (publickey).\nfatal: Could not read from remote repository.'); return ret(128); }
        if (!R.branches[br]) { err.push(`error: src refspec ${br} does not match any`); return ret(1); }
        if (!G.remotes[rm.key]) G.remotes[rm.key] = {branches: {}, user: rm.user, name: rm.name};
        const RM = G.remotes[rm.key], lt = R.branches[br], rt = RM.branches[br];
        if (rt && !isAnc(rt, lt)) { err.push(`To ${R.remotes[rname]}\n ! [rejected]        ${br} -> ${br} (fetch first)\nerror: failed to push some refs`); return ret(1); }
        if (rt === lt) { o.push('Everything up-to-date'); return ret(); }
        RM.branches[br] = lt;
        o.push(`To ${R.remotes[rname]}`, rt ? `   ${rt}..${lt}  ${br} -> ${br}` : ` * [new branch]      ${br} -> ${br}`);
        if (!rm.ssh) o.push(M('(симулятор: GitHub сырсөздүн ордуна токен кабыл алды)', '(симулятор: GitHub принял токен вместо пароля)'));
        if (rm.name.toLowerCase() === (rm.user + '.github.io').toLowerCase() && br === 'main') o.push(`🌐 GitHub Pages: https://${rm.user.toLowerCase()}.github.io/ ${M('(1–2 мүнөттөн кийин жаңыланат)', '(обновится через 1–2 минуты)')}`);
        S.flags.pushed = true; if (rm.ssh) S.flags.sshPush = true;
        return ret();
      }
      case 'pull': case 'fetch': {
        if (!need()) return ret(128);
        const rm = remoteOf(R); if (!rm) { err.push('fatal: No remote repository specified.'); return ret(1); }
        const rt = G.remotes[rm.key] && G.remotes[rm.key].branches[R.head];
        if (!rt || isAnc(rt, headId(R))) { if (sub === 'pull') o.push('Already up to date.'); return ret(); }
        if (isAnc(headId(R), rt)) { setWork(root, snapOf(headId(R)), snapOf(rt)); R.index = {...snapOf(rt)}; R.branches[R.head] = rt; o.push('Fast-forward'); }
        return ret();
      }
      case 'diff': {
        if (!need()) return ret(128);
        const W = snapWork(root), staged = a.includes('--staged') || a.includes('--cached');
        const from = staged ? snapOf(headId(R)) : R.index, to = staged ? R.index : W;
        for (const k of Object.keys(from)) {
          if (to[k] === from[k] || !(k in to) && !staged) { if (!(k in to)) o.push(`deleted: ${k}`); continue; }
          const A1 = (from[k] || '').split('\n'), B = (to[k] || '').split('\n');
          o.push(`diff --git a/${k} b/${k}`, `--- a/${k}`, `+++ b/${k}`);
          A1.filter(x => !B.includes(x)).forEach(x => o.push('-' + x));
          B.filter(x => !A1.includes(x)).forEach(x => o.push('+' + x));
        }
        return ret();
      }
      case 'restore': {
        if (!need()) return ret(128);
        const st = a.includes('--staged'), H = snapOf(headId(R));
        for (const p of a.slice(1).filter(x => !x.startsWith('-'))) {
          const rel = norm(p).slice(root.length + 1);
          if (st) { if (rel in H) R.index[rel] = H[rel]; else delete R.index[rel]; }
          else if (rel in R.index) write(root + '/' + rel, R.index[rel]);
        }
        return ret();
      }
      default: err.push(`git: '${sub}' is not a git command. See 'git --help'.`); return ret(1);
    }
  }

  /* ----- ls жардамчысы ----- */
  const modeStr = n => (n.t === 'd' ? 'd' : '-') + [6, 3, 0].map(s => { const b = (n.m >> s) & 7; return (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (b & 1 ? 'x' : '-'); }).join('');
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const tstr = t => { const d = new Date(t); return `${MON[d.getMonth()]} ${String(d.getDate()).padStart(2)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const size = n => n.t === 'd' ? 4096 : new TextEncoder().encode(n.d).length;
  const escH = s => String(s).replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]));
  const colorName = (name, n) => n.t === 'd' ? `<span class="d">${escH(name)}</span>` : (n.m & 0o111) ? `<span class="x">${escH(name)}</span>` : escH(name);

  /* ----- буйруктар ----- */
  function opts(a, known) { const f = {}, rest = []; for (const x of a) { if (/^-[a-zA-Z]+$/.test(x)) for (const c of x.slice(1)) f[c] = true; else if (x.startsWith('--')) f[x] = true; else rest.push(x); } return [f, rest]; }
  const R = (out = '', err = '', code = 0, html) => ({out, err, code: err && !code ? 1 : code, html});

  const CMDS = {
    help: () => R([
      M('Колдонулуучу буйруктар:', 'Доступные команды:'),
      '  pwd ls cd mkdir touch echo cat nano rm rmdir cp mv chmod',
      '  grep find head tail wc sort tree history clear whoami hostname uname date',
      '  ps df free sudo apt ssh-keygen bash ./script.sh wsl git',
      M('Мисалы: ls -la, mkdir -p ~/site/{css,js}, echo "текст" > файл.txt, cat файл | grep сөз', 'Например: ls -la, mkdir -p ~/site/{css,js}, echo "текст" > file.txt, cat file | grep слово'),
      M('Жогору/төмөн жебелер – мурунку буйруктар, Tab – атты толуктоо, Ctrl+L – тазалоо.', 'Стрелки вверх/вниз – прошлые команды, Tab – автодополнение, Ctrl+L – очистка.')].join('\n') + '\n'),
    pwd: () => R(S.cwd + '\n'),
    true: () => R(),
    false: () => R('', '', 1),
    whoami: (a, io) => R((io.root ? 'root' : USER) + '\n'),
    hostname: () => R(HOST + '\n'),
    uname: a => R(a.includes('-a') ? `Linux ${HOST} 5.15.167.4-microsoft-standard-WSL2 #1 SMP x86_64 GNU/Linux\n` : 'Linux\n'),
    date: () => R(new Date().toString().slice(0, 24) + '\n'),
    echo: (a) => { let n = a[0] === '-n', e = a[0] === '-e'; const t = a.slice(n || e ? 1 : 0).join(' '); return R((e ? t.replace(/\\n/g, '\n').replace(/\\t/g, '\t') : t) + (n ? '' : '\n')); },
    clear: () => ({out: '', err: '', code: 0, clear: true}),
    history: () => R(S.hist.map((h, i) => `${String(i + 1).padStart(5)}  ${h}`).join('\n') + '\n'),
    cd: a => {
      const p = norm(a[0] || '~'), n = get(p);
      if (!n) return R('', `bash: cd: ${a[0]}: No such file or directory`);
      if (n.t !== 'd') return R('', `bash: cd: ${a[0]}: Not a directory`);
      S.cwd = p; return R();
    },
    ls: (a, io) => {
      const [f, rest] = opts(a); const long = f.l, all = f.a || f.A;
      if (long) S.flags.lsl = true;
      const targets = rest.length ? rest : ['.'];
      const out = [], html = [], err = [];
      const one = (label, p, n, multi) => {
        if (n.t === 'f') { const line = long ? `${modeStr(n)} 1 ${USER} ${USER} ${String(size(n)).padStart(5)} ${tstr(n.mt)} ${label}` : label; out.push(line); html.push(long ? escH(line.slice(0, -label.length)) + colorName(label, n) : colorName(label, n)); return; }
        if (multi) { out.push(label + ':'); html.push(escH(label) + ':'); }
        let names = Object.keys(n.c).sort((x, y) => x.replace(/^\./, '').localeCompare(y.replace(/^\./, '')));
        if (!all) names = names.filter(x => !x.startsWith('.'));
        const entries = (f.a ? [['.', n], ['..', get(parentOf(p)[0]) || n]] : []).concat(names.map(x => [x, n.c[x]]));
        if (long) {
          out.push(`total ${entries.length * 4}`); html.push(`total ${entries.length * 4}`);
          for (const [x, c] of entries) { const pre = `${modeStr(c)} ${c.t === 'd' ? 2 : 1} ${USER} ${USER} ${String(size(c)).padStart(5)} ${tstr(c.mt)} `; out.push(pre + x); html.push(escH(pre) + colorName(x, c)); }
        } else if (entries.length && io.piped) { entries.forEach(e => out.push(e[0])); }
        else if (entries.length) { out.push(entries.map(e => e[0]).join('  ')); html.push(entries.map(([x, c]) => colorName(x, c)).join('  ')); }
        if (multi) { out.push(''); html.push(''); }
      };
      for (const t of targets) { const p = norm(t), n = get(p); if (!n) err.push(`ls: cannot access '${t}': No such file or directory`); else one(t, p, n, targets.length > 1 && n.t === 'd'); }
      return R(out.length ? out.join('\n') + '\n' : '', err.join('\n'), err.length ? 2 : 0, html.join('\n'));
    },
    mkdir: (a) => {
      const [f, rest] = opts(a), err = [];
      if (!rest.length) return R('', 'mkdir: missing operand');
      for (const t of rest) {
        const p = norm(t), n = get(p), [dir, name] = parentOf(p);
        if (n) { if (!f.p) err.push(`mkdir: cannot create directory '${t}': File exists`); continue; }
        if (f.p) { if (!mkdirp(p)) err.push(`mkdir: cannot create directory '${t}': Not a directory`); continue; }
        const dn = get(dir); if (!dn || dn.t !== 'd') { err.push(`mkdir: cannot create directory '${t}': No such file or directory`); continue; }
        dn.c[name] = D();
      }
      return R('', err.join('\n'));
    },
    rmdir: (a) => { const err = []; for (const t of a) { const p = norm(t), n = get(p); if (!n) err.push(`rmdir: failed to remove '${t}': No such file or directory`); else if (n.t !== 'd') err.push(`rmdir: failed to remove '${t}': Not a directory`); else if (Object.keys(n.c).length) err.push(`rmdir: failed to remove '${t}': Directory not empty`); else { const [d, nm] = parentOf(p); delete get(d).c[nm]; } } return R('', err.join('\n')); },
    touch: (a) => { const err = []; if (!a.length) return R('', 'touch: missing file operand'); for (const t of a) { const p = norm(t), n = get(p); if (n) n.mt = now(); else { const e = write(p, ''); if (e) err.push(`touch: cannot touch '${t}': No such file or directory`); } } return R('', err.join('\n')); },
    cat: (a, io) => {
      if (!a.length) return R(io.stdin || '');
      let out = ''; const err = [];
      for (const t of a) { const p = norm(t), n = get(p); if (!n) err.push(`cat: ${t}: No such file or directory`); else if (n.t === 'd') err.push(`cat: ${t}: Is a directory`); else { out += n.d; if (/\.ssh\/id_\w+\.pub$/.test(p)) S.flags.catPub = true; } }
      return R(out, err.join('\n'));
    },
    rm: (a, io) => {
      const [f, rest] = opts(a), err = [];
      if (!rest.length) return R('', 'rm: missing operand');
      for (const t of rest) {
        const p = norm(t), n = get(p);
        if (!n) { if (!f.f) err.push(`rm: cannot remove '${t}': No such file or directory`); continue; }
        if (p === '/' || p === HOME || p === '/home') { err.push(`rm: '${t}' ${M('өчүрүүгө болбойт (симулятор коргойт)', 'удалять нельзя (симулятор защищает)')}`); continue; }
        if (n.t === 'd' && !(f.r || f.R)) { err.push(`rm: cannot remove '${t}': Is a directory`); continue; }
        const [d, nm] = parentOf(p); delete get(d).c[nm];
        if (G.repos[p]) delete G.repos[p];
      }
      return R('', err.join('\n'));
    },
    cp: (a) => {
      const [f, rest] = opts(a); if (rest.length < 2) return R('', 'cp: missing destination file operand');
      const dst = rest.pop(), dp = norm(dst), dn = get(dp), err = [];
      if (rest.length > 1 && (!dn || dn.t !== 'd')) return R('', `cp: target '${dst}' is not a directory`);
      for (const s of rest) {
        const sp = norm(s), sn = get(sp);
        if (!sn) { err.push(`cp: cannot stat '${s}': No such file or directory`); continue; }
        if (sn.t === 'd' && !(f.r || f.R)) { err.push(`cp: -r not specified; omitting directory '${s}'`); continue; }
        const target = dn && dn.t === 'd' ? dp + '/' + parentOf(sp)[1] : dp;
        const [td, tn] = parentOf(target), tdn = get(td);
        if (!tdn || tdn.t !== 'd') { err.push(`cp: cannot create regular file '${dst}': No such file or directory`); continue; }
        const clone = JSON.parse(JSON.stringify(sn)); const touchAll = x => { x.mt = now(); if (x.t === 'd') Object.values(x.c).forEach(touchAll); }; touchAll(clone);
        tdn.c[tn] = clone;
      }
      return R('', err.join('\n'));
    },
    mv: (a) => {
      if (a.length < 2) return R('', 'mv: missing destination file operand');
      const dst = a[a.length - 1], dp = norm(dst), dn = get(dp), err = [];
      for (const s of a.slice(0, -1)) {
        const sp = norm(s), sn = get(sp);
        if (!sn) { err.push(`mv: cannot stat '${s}': No such file or directory`); continue; }
        const target = dn && dn.t === 'd' ? dp + '/' + parentOf(sp)[1] : dp;
        if ((target + '/').startsWith(sp + '/')) { err.push(`mv: cannot move '${s}' to a subdirectory of itself`); continue; }
        const [td, tn] = parentOf(target), tdn = get(td);
        if (!tdn || tdn.t !== 'd') { err.push(`mv: cannot move '${s}': No such file or directory`); continue; }
        const [sd, snm] = parentOf(sp); delete get(sd).c[snm]; tdn.c[tn] = sn;
      }
      return R('', err.join('\n'));
    },
    chmod: (a) => {
      const [f, rest] = opts(a.map(x => /^[-+=][rwx]+$/.test(x) ? 'a' + x : x));
      if (rest.length < 2) return R('', 'chmod: missing operand');
      const mode = rest[0], err = [];
      for (const t of rest.slice(1)) {
        const n = get(norm(t)); if (!n) { err.push(`chmod: cannot access '${t}': No such file or directory`); continue; }
        if (/^[0-7]{3,4}$/.test(mode)) { n.m = parseInt(mode.slice(-3), 8); continue; }
        let ok = true;
        for (const part of mode.split(',')) {
          const m = part.match(/^([ugoa]*)([-+=])([rwx]*)$/); if (!m) { ok = false; break; }
          const who = m[1] || 'a', bits = (m[3].includes('r') ? 4 : 0) | (m[3].includes('w') ? 2 : 0) | (m[3].includes('x') ? 1 : 0);
          let mask = 0; for (const w of who === 'a' ? 'ugo' : who) mask |= bits << ({u: 6, g: 3, o: 0}[w]);
          let clr = 0; for (const w of who === 'a' ? 'ugo' : who) clr |= 7 << ({u: 6, g: 3, o: 0}[w]);
          n.m = m[2] === '+' ? n.m | mask : m[2] === '-' ? n.m & ~mask : (n.m & ~clr) | mask;
        }
        if (!ok) { err.push(`chmod: invalid mode: '${mode}'`); break; }
      }
      return R('', err.join('\n'));
    },
    grep: (a, io) => {
      const [f, rest] = opts(a); const pat = rest.shift();
      if (pat == null) return R('', 'Usage: grep [OPTION]... PATTERNS [FILE]...', 2);
      let re; try { re = new RegExp(pat, f.i ? 'i' : ''); } catch (e) { re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), f.i ? 'i' : ''); }
      const files = [], err = [];
      const add = (label, p) => { const n = get(p); if (!n) { err.push(`grep: ${label}: No such file or directory`); return; } if (n.t === 'd') { if (f.r || f.R) walk(p, (q, m) => { if (m.t === 'f' && !q.includes('/.git/')) files.push([label.replace(/\/$/, '') + q.slice(p.length), m.d]); }); else err.push(`grep: ${label}: Is a directory`); } else files.push([label, n.d]); };
      if (rest.length) rest.forEach(t => add(t, norm(t))); else if (f.r || f.R) add('.', S.cwd); else files.push([null, io.stdin || '']);
      const out = []; let cnt = 0;
      for (const [label, d] of files) {
        const lines = d.split('\n'); if (lines[lines.length - 1] === '') lines.pop();
        let c = 0;
        lines.forEach((ln, i) => { if (re.test(ln) !== !!f.v) { c++; if (!f.c && !f.l) out.push((label && files.length > 1 || label && (f.r || f.R) ? label + ':' : '') + (f.n ? (i + 1) + ':' : '') + ln); } });
        if (f.c) out.push((label && files.length > 1 ? label + ':' : '') + c);
        if (f.l && c) out.push(label);
        cnt += c;
      }
      if (cnt && (f.r || f.R)) S.flags.grepR = true;
      if (cnt) S.flags.grep = true;
      return R(out.length ? out.join('\n') + '\n' : '', err.join('\n'), cnt ? (err.length ? 2 : 0) : 1);
    },
    find: (a) => {
      let start = '.', i = 0; if (a[0] && !a[0].startsWith('-')) { start = a[0]; i = 1; }
      let name = null, type = null;
      for (; i < a.length; i++) { if (a[i] === '-name' || a[i] === '-iname') name = globRe(a[++i] || ''); else if (a[i] === '-type') type = a[++i]; }
      const sp = norm(start); if (!get(sp)) return R('', `find: '${start}': No such file or directory`);
      const out = [];
      walk(sp, (p, n) => {
        if (p.includes('/.git')) return;
        const base = p === sp ? parentOf(p)[1] : p.split('/').pop();
        if (name && !name.test(base)) return;
        if (type && (type === 'f') !== (n.t === 'f')) return;
        out.push(start.replace(/\/$/, '') + p.slice(sp.length));
      });
      if (name && out.length) S.flags.find = true;
      return R(out.length ? out.join('\n') + '\n' : '');
    },
    head: (a, io) => { const ni = a.indexOf('-n'); const N = ni >= 0 ? +a[ni + 1] : 10; const rest = a.filter((x, k) => !x.startsWith('-') && !(ni >= 0 && k === ni + 1)); let d = io.stdin || ''; if (rest.length) { const n = get(norm(rest[0])); if (!n) return R('', `head: cannot open '${rest[0]}' for reading: No such file or directory`); d = n.d; } return R(d.replace(/\n$/, '').split('\n').slice(0, N).join('\n') + '\n'); },
    tail: (a, io) => { const ni = a.indexOf('-n'); const N = ni >= 0 ? +a[ni + 1] : 10; const rest = a.filter((x, k) => !x.startsWith('-') && !(ni >= 0 && k === ni + 1)); let d = io.stdin || ''; if (rest.length) { const n = get(norm(rest[0])); if (!n) return R('', `tail: cannot open '${rest[0]}' for reading: No such file or directory`); d = n.d; } const L = d.replace(/\n$/, '').split('\n'); return R(L.slice(-N).join('\n') + '\n'); },
    wc: (a, io) => {
      const [f, rest] = opts(a); let d = io.stdin || '', label = '';
      if (rest.length) { const n = get(norm(rest[0])); if (!n) return R('', `wc: ${rest[0]}: No such file or directory`); d = n.d; label = ' ' + rest[0]; }
      const l = (d.match(/\n/g) || []).length, w = d.split(/\s+/).filter(Boolean).length, c = new TextEncoder().encode(d).length;
      const parts = f.l || f.w || f.c ? [f.l && l, f.w && w, f.c && c].filter(x => x !== false && x !== undefined) : [l, w, c];
      return R(parts.join(' ') + label + '\n');
    },
    sort: (a, io) => { let d = io.stdin || ''; const rest = a.filter(x => !x.startsWith('-')); if (rest.length) { const n = get(norm(rest[0])); if (!n) return R('', `sort: cannot read: ${rest[0]}: No such file or directory`); d = n.d; } let L = d.replace(/\n$/, '').split('\n').sort(); if (a.includes('-r')) L.reverse(); return R(L.join('\n') + '\n'); },
    tree: (a) => {
      if (!S.pkgs.includes('tree')) return R('', "Command 'tree' not found, but can be installed with:\n\nsudo apt install tree", 127);
      const sp = norm(a[0] || '.'), n = get(sp); if (!n) return R('', `${a[0]} [error opening dir]`);
      const out = [a[0] || '.']; let dirs = 0, files = 0;
      const rec = (node, pre) => { const ks = Object.keys(node.c).filter(k => !k.startsWith('.')).sort(); ks.forEach((k, i) => { const c = node.c[k], last = i === ks.length - 1; out.push(pre + (last ? '└── ' : '├── ') + k); if (c.t === 'd') { dirs++; rec(c, pre + (last ? '    ' : '│   ')); } else files++; }); };
      if (n.t === 'd') rec(n, '');
      out.push('', `${dirs} directories, ${files} files`); S.flags.tree = true;
      return R(out.join('\n') + '\n');
    },
    ps: () => R('USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\nroot           1  0.0  0.1 165800 11200 ?        Ss   10:00   0:01 /sbin/init\nroot          94  0.0  0.0   8848  3420 ?        Ss   10:00   0:00 /usr/sbin/cron\nstudent      312  0.0  0.0   9976  5212 pts/0    Ss   10:01   0:00 -bash\nstudent      420  0.0  0.0  11496  3500 pts/0    R+   10:05   0:00 ps aux\n'),
    df: (a) => R(a.includes('-h') ? 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/sdc        251G  4.1G  235G   2% /\ntmpfs           3.9G     0  3.9G   0% /dev/shm\nC:\\             476G  198G  278G  42% /mnt/c\n' : 'Filesystem     1K-blocks    Used Available Use% Mounted on\n/dev/sdc       263174212 4298112 245390752   2% /\n'),
    free: (a) => R(a.includes('-h') ? '               total        used        free      shared  buff/cache   available\nMem:           7.7Gi       612Mi       6.8Gi       3.0Mi       420Mi       7.0Gi\nSwap:          2.0Gi          0B       2.0Gi\n' : '               total        used        free\nMem:         8048120      626688     7119844\n'),
    wsl: (a) => R(a.includes('--list') || a.includes('-l') ? '  NAME      STATE           VERSION\n* Ubuntu    Running         2\n' : M('Сиз азыр WSL ичиндеги Ubuntu терминалындасыз.\n', 'Вы сейчас в терминале Ubuntu внутри WSL.\n')),
    sudo: (a, io) => { if (!a.length) return R('', 'usage: sudo command'); return exec(a, {...io, root: true}); },
    apt: (a, io) => {
      const op = a[0];
      if (!op) return R('apt 2.7.14 (amd64)\nUsage: apt [options] command\n  update - update list of available packages\n  install - install packages\n');
      if ((op === 'update' || op === 'install' || op === 'remove' || op === 'upgrade') && !io.root) return R('', 'E: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)\nE: Unable to lock directory /var/lib/apt/lists/\nW: Problem unlinking the file /var/cache/apt/pkgcache.bin - RemoveCaches (13: Permission denied)\n' + M('(Кеңеш: администратор укугу керек – sudo колдонуңуз)', '(Подсказка: нужны права администратора – используйте sudo)'), 100);
      if (op === 'update') { S.aptUpdated = true; return R('Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nGet:2 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]\nFetched 126 kB in 1s (98.4 kB/s)\nReading package lists... Done\nBuilding dependency tree... Done\nAll packages are up to date.\n'); }
      if (op === 'upgrade') return R('Reading package lists... Done\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.\n');
      if (op === 'install') {
        const pk = a.slice(1).filter(x => !x.startsWith('-')); const out = [], err = [];
        for (const p of pk) {
          if (S.pkgs.includes(p)) { out.push(`${p} is already the newest version.`); continue; }
          if (!S.aptUpdated || !PKGS[p]) { err.push(`E: Unable to locate package ${p}` + (!S.aptUpdated ? M('\n(Кеңеш: алгач sudo apt update аткарыңыз)', '\n(Подсказка: сначала выполните sudo apt update)') : '')); continue; }
          S.pkgs.push(p); out.push('Reading package lists... Done', `The following NEW packages will be installed:\n  ${p}`, `Get:1 http://archive.ubuntu.com/ubuntu noble/universe amd64 ${p} amd64 ${PKGS[p]} [47.8 kB]`, `Setting up ${p} (${PKGS[p]}) ...`);
        }
        return R(out.length ? out.join('\n') + '\n' : '', err.join('\n'), err.length ? 100 : 0);
      }
      if (op === 'remove') { a.slice(1).forEach(p => { S.pkgs = S.pkgs.filter(x => x !== p); }); return R('Removing...\n'); }
      if (op === 'list') return R(S.pkgs.map(p => p + '/noble,now installed').join('\n') + '\n');
      return R('', `E: Invalid operation ${op}`, 100);
    },
    'ssh-keygen': (a) => {
      const t = a[a.indexOf('-t') + 1] && a.includes('-t') ? a[a.indexOf('-t') + 1] : 'ed25519';
      const name = t === 'rsa' ? 'id_rsa' : 'id_ed25519', dir = HOME + '/.ssh';
      if (!get(dir)) { mkdirp(dir); get(dir).m = 0o700; }
      const c = a.includes('-C') ? a[a.indexOf('-C') + 1] : USER + '@' + HOST;
      const rnd = Array.from({length: 43}, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'[Math.floor(Math.random() * 64)]).join('');
      write(dir + '/' + name, `-----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAAAMwAAAAtzc2gtZW\n${M('(жашыруун ачкыч – эч кимге бербеңиз!)', '(секретный ключ – никому не передавайте!)')}\n-----END OPENSSH PRIVATE KEY-----\n`); get(dir + '/' + name).m = 0o600;
      write(dir + '/' + name + '.pub', `ssh-${t === 'rsa' ? 'rsa' : 'ed25519'} AAAAC3NzaC1lZDI1NTE5AAAAI${rnd} ${c}\n`); get(dir + '/' + name + '.pub').m = 0o644;
      return R(`Generating public/private ${t} key pair.\nEnter file in which to save the key (${dir}/${name}): [Enter]\nEnter passphrase (empty for no passphrase): [Enter]\nYour identification has been saved in ${dir}/${name}\nYour public key has been saved in ${dir}/${name}.pub\nThe key fingerprint is:\nSHA256:${rnd.slice(0, 43)} ${c}\n`);
    },
    nano: (a) => { if (!a[0]) return R('', M('nano: файлдын атын жазыңыз: nano index.html', 'nano: укажите имя файла: nano index.html')); const p = norm(a[0]), n = get(p); if (n && n.t === 'd') return R('', `nano: ${a[0]} is a directory`); if (!get(parentOf(p)[0])) return R('', `nano: ${a[0]}: No such file or directory`); return {out: '', err: '', code: 0, nano: p}; },
    vim: () => R('', M('vim бул симулятордо жок – nano колдонуңуз.', 'vim нет в этом симуляторе – используйте nano.'), 127),
    code: () => R('', M('VS Code бул симулятордо ачылбайт – nano колдонуңуз.', 'VS Code не открывается в симуляторе – используйте nano.'), 127),
    bash: (a, io) => a[0] ? runScript(norm(a[0]), a[0], io) : R('', M('bash: интерактивдүү режим жок, скрипттин атын жазыңыз: bash start.sh', 'bash: интерактивного режима нет, укажите скрипт: bash start.sh')),
    sh: (a, io) => CMDS.bash(a, io),
    man: (a) => R(a[0] ? M(`${a[0]} – кыскача: ${a[0]} --help же "help" буйругун колдонуңуз.\n`, `${a[0]} – кратко: используйте ${a[0]} --help или команду "help".\n`) : 'What manual page do you want?\n'),
    exit: () => R(M('logout (симулятор терминалы жабылбайт)\n', 'logout (терминал симулятора не закрывается)\n')),
    git: (a) => git(a),
    ll: (a, io) => CMDS.ls(['-la', ...a], io)
  };

  function runScript(p, label, io) {
    const n = get(p);
    if (!n) return R('', `bash: ${label}: No such file or directory`, 127);
    if (n.t === 'd') return R('', `bash: ${label}: Is a directory`, 126);
    if (depth > 4) return R('', M('bash: өтө терең чакыруу', 'bash: слишком глубокий вызов'), 1);
    depth++;
    let out = '', err = [];
    for (const ln of n.d.split('\n')) {
      const t = ln.trim(); if (!t || t.startsWith('#')) continue;
      for (const r of runLine(t, true)) { if (r.t === 'err') err.push(r.s); else out += r.s.endsWith('\n') ? r.s : r.s + '\n'; }
    }
    depth--;
    S.flags.ran = S.flags.ran || {}; S.flags.ran[p] = true;
    return R(out, err.join('\n'));
  }

  function exec(argv, io) {
    const [cmd, ...a] = argv;
    if (cmd.includes('/')) {
      const p = norm(cmd), n = get(p);
      if (!n) return R('', `bash: ${cmd}: No such file or directory`, 127);
      if (n.t === 'd') return R('', `bash: ${cmd}: Is a directory`, 126);
      if (!(n.m & 0o100)) return R('', `bash: ${cmd}: Permission denied\n${M('(Кеңеш: chmod +x ', '(Подсказка: chmod +x ')}${cmd.split('/').pop()})`, 126);
      return runScript(p, cmd, io);
    }
    const f = CMDS[cmd];
    if (!f) return R('', `${cmd}: command not found`, 127);
    try { return f(a, io); } catch (e) { return R('', `${cmd}: ${e.message}`, 1); }
  }

  function expandWord(t) {
    if (t.op) return [t];
    let words = braceExpand(t);
    words = words.map(w => (!t.q && (w === '~' || w.startsWith('~/'))) ? HOME + w.slice(1) : w);
    const out = [];
    for (const w of words) {
      if (!t.q && /[*?]/.test(w)) {
        const p = norm(w), [dir, pat] = parentOf(p), dn = get(dir);
        if (dn && dn.t === 'd' && !dir.includes('*')) {
          const re = globRe(pat), m = Object.keys(dn.c).filter(k => re.test(k) && (pat.startsWith('.') || !k.startsWith('.'))).sort();
          if (m.length) { const pre = w.includes('/') ? w.slice(0, w.lastIndexOf('/') + 1) : ''; m.forEach(k => out.push({v: pre + k})); continue; }
        }
      }
      out.push({v: w});
    }
    return out;
  }

  /* бир сапты аткаруу → натыйжалардын тизмеги */
  function runLine(line, inScript) {
    const res = [];
    let toks;
    try { toks = tokenize(line, env()); } catch (e) { return [{t: 'err', s: M('bash: синтаксис катасы: ', 'bash: синтаксическая ошибка: ') + e.message}]; }
    toks = toks.flatMap(expandWord);
    // буйруктардын тизмеги: ; && || боюнча
    const chains = []; let cur = [], sep = null;
    for (const t of toks) { if (t.op === ';' || t.op === '&&' || t.op === '||') { chains.push({toks: cur, sep}); cur = []; sep = t.op; } else cur.push(t); }
    chains.push({toks: cur, sep});
    let last = 0;
    for (const ch of chains) {
      if (!ch.toks.length) continue;
      if (ch.sep === '&&' && last !== 0) continue;
      if (ch.sep === '||' && last === 0) continue;
      const pipes = []; let pc = [];
      for (const t of ch.toks) { if (t.op === '|') { pipes.push(pc); pc = []; } else pc.push(t); }
      pipes.push(pc);
      if (pipes.length > 1) S.flags.pipe = true;
      let stdin = '', r = null;
      for (let k = 0; k < pipes.length; k++) {
        const argv = [], redir = [];
        const ts = pipes[k];
        for (let j = 0; j < ts.length; j++) {
          if (ts[j].op === '>' || ts[j].op === '>>') { const f = ts[j + 1]; if (!f || f.op) { res.push({t: 'err', s: 'bash: syntax error near unexpected token `newline\''}); return res; } redir.push([ts[j].op, f.v]); j++; }
          else if (ts[j].op) { res.push({t: 'err', s: `bash: syntax error near unexpected token \`${ts[j].op}'`}); return res; }
          else argv.push(ts[j].v);
        }
        if (!argv.length) { res.push({t: 'err', s: 'bash: syntax error'}); return res; }
        r = exec(argv, {stdin, root: false, piped: k < pipes.length - 1 || redir.length > 0});
        if (r.clear) res.push({t: 'clear'});
        if (r.nano) { if (inScript) res.push({t: 'err', s: M('nano скрипттин ичинде иштебейт', 'nano не работает внутри скрипта')}); else res.push({t: 'nano', s: r.nano}); }
        if (r.err) res.push({t: 'err', s: r.err});
        for (const [op, f] of redir) {
          const e = write(norm(f), r.out, op === '>>');
          if (e) res.push({t: 'err', s: 'bash: ' + e}); r = {...r, out: '', html: null};
        }
        stdin = r.out;
      }
      if (r.out) res.push(r.html != null && pipes.length === 1 && !inScript ? {t: 'html', s: r.html} : {t: 'out', s: r.out});
      last = r.code;
    }
    return res;
  }

  return {
    run(line) { const t = line.trim(); if (!t) return []; S.hist.push(t); if (S.hist.length > 300) S.hist.shift(); return runLine(t, false); },
    prompt() { return {user: USER + '@' + HOST, path: short(S.cwd)}; },
    complete(word) {
      const p = word.startsWith('~') ? HOME + word.slice(1) : word;
      const i = p.lastIndexOf('/'), dir = i >= 0 ? norm(p.slice(0, i + 1) || '/') : S.cwd, pre = p.slice(i + 1), dn = get(dir);
      if (!dn || dn.t !== 'd') return [];
      return Object.keys(dn.c).filter(k => k.startsWith(pre) && (pre.startsWith('.') || !k.startsWith('.'))).map(k => word.slice(0, word.length - pre.length) + k + (dn.c[k].t === 'd' ? '/' : ''));
    },
    nanoSave(p, text) { write(p, text); S.flags.nano = S.flags.nano || {}; S.flags.nano[p] = true; },
    api: A, status, snapOf, headId, ancestors, isAnc, repoRoot, snapWork, parseRemote, gitignoreTest, state: S
  };
}

G.TermCore = {create, freshState, HOME, api};
})(typeof window !== 'undefined' ? window : globalThis);
