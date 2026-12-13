/* Операциялык системалар жана чөйрөлөр · ПОВ-1-25 · 16, 18-декабрь 2026
   Тапшырмалар терминалдын акыркы абалы (файлдар, укуктар, Git) боюнча текшерилет. */
const H = '/home/student';
const has = (T, p, type) => { const n = T.api.get(p); return n && (!type || n.t === type) ? n : null; };
function pagesRepo(T) {
  const G = T.state.git;
  for (const [root, R] of Object.entries(G.repos)) {
    const r = R.remotes.origin && T.parseRemote(R.remotes.origin);
    if (r && r.name.toLowerCase() === (r.user + '.github.io').toLowerCase()) return {root, R, r, remote: G.remotes[r.key]};
  }
  return null;
}
const mainSnap = (T, X) => T.snapOf(X.R.branches.main);
const NO_REPO = 'ЛОГИН.github.io репозиторийи табылган жок. 1-кадамды аткарыңыз: git clone https://github.com/ЛОГИН/ЛОГИН.github.io.git';

const CHEAT1 = `<table>
<tr><td><code>pwd</code></td><td>кайсы папкадамын</td><td><code>ls -la</code></td><td>тизме (жашыруун файлдар жана укуктар менен)</td></tr>
<tr><td><code>cd папка</code>, <code>cd ..</code>, <code>cd ~</code></td><td>папкага өтүү</td><td><code>mkdir -p a/{b,c}</code></td><td>папкаларды түзүү</td></tr>
<tr><td><code>touch файл</code></td><td>бош файл</td><td><code>echo "текст" &gt; файл</code></td><td>файлга жазуу (<code>&gt;&gt;</code> – кошуу)</td></tr>
<tr><td><code>cat файл</code></td><td>файлды окуу</td><td><code>nano файл</code></td><td>редактор (Ctrl+O сактоо, Ctrl+X чыгуу)</td></tr>
<tr><td><code>cp</code>, <code>mv</code>, <code>rm -r</code></td><td>көчүрүү, жылдыруу, өчүрүү</td><td><code>chmod 644 файл</code>, <code>chmod +x</code></td><td>укуктар</td></tr>
<tr><td><code>grep -rn "сөз" папка</code></td><td>тексттен издөө</td><td><code>find ~ -name "*.html"</code></td><td>файлды издөө</td></tr>
<tr><td><code>ls | wc -l</code></td><td>конвейер (pipe)</td><td><code>sudo apt update</code></td><td>пакеттердин тизмесин жаңылоо</td></tr>
<tr><td><code>sudo apt install tree</code></td><td>пакет орнотуу</td><td><code>ps aux | head</code>, <code>df -h</code>, <code>free -h</code></td><td>процесстер, диск, эс тутум</td></tr>
</table>`;
const CHEAT2 = `<table>
<tr><td><code>git config --global user.name "Аты"</code></td><td>ким экениңизди көрсөтүү (бир жолу)</td></tr>
<tr><td><code>git config --global user.email "почта"</code></td><td>почтаңыз</td></tr>
<tr><td><code>git clone https://github.com/ЛОГИН/ЛОГИН.github.io.git</code></td><td>репозиторийди көчүрүп алуу</td></tr>
<tr><td><code>git status</code></td><td>эмне өзгөрдү</td></tr>
<tr><td><code>git add .</code> → <code>git commit -m "билдирүү"</code></td><td>өзгөртүүлөрдү сактоо</td></tr>
<tr><td><code>git push</code></td><td>GitHub'га жөнөтүү</td></tr>
<tr><td><code>git log --oneline</code></td><td>тарых</td></tr>
<tr><td><code>git checkout -b жаңы-бутак</code> / <code>git checkout main</code></td><td>бутак түзүү / которулуу</td></tr>
<tr><td><code>git merge бутак</code></td><td>бутакты учурдагыга бириктирүү</td></tr>
<tr><td><code>git remote set-url origin git@github.com:ЛОГИН/ЛОГИН.github.io.git</code></td><td>SSH'ке өтүү</td></tr>
</table>`;

window.COURSE = {
  key: 'os25',
  topic: 'Операциялык системалар',
  title: 'Операциялык системалар жана чөйрөлөр',
  sub: '16 жана 18-декабрдагы 2 практикалык сабак: Linux Bash терминалы жана терминалдагы Git. Браузердеги Ubuntu терминалында иштейсиз, система файлдарды, укуктарды жана Git тарыхын өзү текшерип баалайт. 2-сабак 1-сабак аткарылганда ачылат.',
  lessons: [
  /* ======================= 1 ======================= */
  {
    id: 'l1', short: 'Linux: Bash терминалы', day: 'Шаршемби', date: '16.12.2026', pair: '3-пара', kind: 'Практикалык иш №11',
    title: 'Linux жана WSL: Bash терминалы',
    goal: 'WSL же Linux терминалында негизги буйруктарды үйрөнүү: навигация, файлдар, укуктар, пакеттер, издөө жана скрипттер.',
    taskLead: 'Төмөнкү терминал – Ubuntu (WSL) симулятору. Буйруктарды өзүңүз жазыңыз, анан <b>«Текшерүү»</b> басыңыз: система файл системасынын абалын карап, ар бир кадамды текшерет. Ката кетсе – «Кайра баштоо».',
    theory: `
<p>Linux'та <b>баары файл</b> катары көрүнөт. Түпкү папка – <code>/</code>, үй папкаңыз – <code>~</code> (<code>/home/student</code>). Windows'тогу <code>C:\\Users\\...</code> жолунан айырмасы: бөлүүчү <code>/</code>, дисктин тамгасы жок, чоң/кичине тамга айырмаланат.</p>
<p><b>WSL</b> (Windows Subsystem for Linux) – Windows ичинде чыныгы Ubuntu'ну иштетет: <code>wsl --list --verbose</code> менен текшересиз.</p>
<h3>Навигация жана файлдар</h3>
<pre>pwd                          # кайдамын?
ls -la                       # тизме: жашыруун файлдар жана укуктар
mkdir -p ~/site/{css,js,img} # бир буйрук менен 4 папка
echo "&lt;h1&gt;Салам&lt;/h1&gt;" &gt; ~/site/index.html
cat ~/site/index.html</pre>
<h3>Укуктар (permissions)</h3>
<p><code>ls -l</code> чыгарган <code>-rw-r--r--</code> үч топтон турат: <b>ээси</b> (u), <b>тобу</b> (g), <b>башкалар</b> (o). r=4, w=2, x=1. Ошондуктан:</p>
<ul><li><code>chmod 644 файл</code> → <code>rw-r--r--</code>: ээси окуйт/жазат, башкалар окуйт гана (веб-беттер үчүн).</li>
<li><code>chmod 600 файл</code> → <code>rw-------</code>: ээсинен башка эч ким окубайт (жашыруун файлдар).</li>
<li><code>chmod +x start.sh</code> → файлды <b>аткарылуучу</b> кылат.</li></ul>
<h3>sudo жана apt</h3>
<p><code>sudo</code> – буйрукту убактылуу администратордун (root) укугу менен аткарат. Пакеттерди орнотуу системаны өзгөртөт, ошондуктан sudo керек:</p>
<pre>sudo apt update        # пакеттердин тизмесин жаңылоо
sudo apt install tree  # пакет орнотуу
tree ~/site</pre>
<h3>Издөө жана конвейер</h3>
<pre>grep -rn "Салам" ~/site     # папкадагы файлдардын ичинен издөө (-r рекурсия, -n сап номери)
find ~ -name "*.html"       # аты боюнча файл издөө
ps aux | head               # | – бир буйруктун натыйжасын экинчисине берүү
ls ~/site | wc -l           # канча файл бар</pre>
<h3>Скрипт</h3>
<pre>nano ~/start.sh       # ичине:  echo "Салам, дүйнө!"
chmod +x ~/start.sh
./start.sh            # ~ папкасында турганда</pre>
<div class="note"><b>SSH ачкыч</b> эки бөлүктөн турат: <code>id_ed25519</code> – <b>жеке</b> (эч кимге бербейсиз!), <code>id_ed25519.pub</code> – <b>ачык</b> (GitHub'га коёсуз).</div>`,
    ws: {
      motd: 'Ubuntu 24.04 LTS (WSL 2). "help" – буйруктардын тизмеси. Сиз ~ (/home/student) папкасындасыз.',
      cheat: CHEAT1
    },
    tasks: [
      {id: 'dirs', text: '<code>~/site</code> папкасын жана анын ичинде <code>css</code>, <code>js</code>, <code>img</code> папкаларын түзүңүз (<code>mkdir -p</code>).', check: T => {
        for (const d of ['site', 'site/css', 'site/js', 'site/img']) if (!has(T, H + '/' + d, 'd')) return `~/${d} папкасы жок.`;
        return true; }},
      {id: 'index', text: '<code>echo</code> жана <code>&gt;</code> менен <code>~/site/index.html</code> файлын түзүп, ичине <code>&lt;h1&gt;…&lt;/h1&gt;</code> аталышын жазыңыз; <code>cat</code> менен текшериңиз.', check: T => {
        const n = has(T, H + '/site/index.html', 'f'); if (!n) return '~/site/index.html файлы жок.';
        if (!/<h1>[^<]+<\/h1>/i.test(n.d)) return 'index.html ичинде <h1>Текст</h1> аталышы жок. Тырмакчаны унутпаңыз: echo "<h1>Салам</h1>" > ~/site/index.html';
        return true; }},
      {id: 'perm', text: '<code>~/site/notes.txt</code> файлын түзүп, ага <b>600</b> (<code>rw-------</code>) укугун бериңиз жана <code>ls -l</code> менен укуктарды караңыз.', check: T => {
        const n = has(T, H + '/site/notes.txt', 'f'); if (!n) return '~/site/notes.txt файлы жок (touch).';
        if ((n.m & 0o777) !== 0o600) return `notes.txt укугу ${(n.m & 0o777).toString(8)}, керектүүсү 600 (chmod 600 ...).`;
        if (!T.state.flags.lsl) return 'Укуктарды ls -l менен карап чыгыңыз.';
        return true; }},
      {id: 'nano', text: '<code>nano</code> редакторунда <code>~/site/css/style.css</code> файлын ачып, ичине <code>body { … }</code> эрежесин жазып сактаңыз (Ctrl+O, Ctrl+X).', check: T => {
        const p = H + '/site/css/style.css', n = has(T, p, 'f');
        if (!n) return '~/site/css/style.css файлы жок: nano ~/site/css/style.css';
        if (!(T.state.flags.nano || {})[p]) return 'Файлды nano редактору аркылуу сактаңыз.';
        if (!/body\s*\{[^}]*\}/.test(n.d)) return 'style.css ичинде body { ... } эрежеси жок.';
        return true; }},
      {id: 'apt', text: '<code>sudo apt update</code> аткарып, <code>tree</code> пакетин орнотуңуз жана <code>tree ~/site</code> менен папканын түзүлүшүн көрүңүз.', check: T => {
        if (!T.state.aptUpdated) return 'sudo apt update аткарылган жок.';
        if (!T.state.pkgs.includes('tree')) return 'tree пакети орнотулган жок: sudo apt install tree';
        if (!T.state.flags.tree) return 'tree буйругун иштетип көрүңүз.';
        return true; }},
      {id: 'search', text: '<code>grep -r</code> менен <code>~/site</code> ичинен сөз издеңиз, <code>find</code> менен <code>.html</code> файлдарды табыңыз жана жок дегенде бир <code>|</code> (конвейер) колдонуңуз.', check: T => {
        const f = T.state.flags, miss = [];
        if (!f.grepR) miss.push('grep -rn "сөз" ~/site (натыйжа табылышы керек)');
        if (!f.find) miss.push('find ~ -name "*.html" (натыйжа табылышы керек)');
        if (!f.pipe) miss.push('конвейер, мисалы: ls ~/site | wc -l');
        return miss.length ? 'Аткарылбаганы: ' + miss.join('; ') : true; }},
      {id: 'script', text: '<code>~/start.sh</code> скриптин жазыңыз (ичинде <code>echo</code> болсун), <code>chmod +x</code> берип, <code>./start.sh</code> менен аткарыңыз.', check: T => {
        const p = H + '/start.sh', n = has(T, p, 'f');
        if (!n) return '~/start.sh файлы жок.';
        if (!/\becho\b/.test(n.d)) return 'start.sh ичинде echo буйругу жок.';
        if (!(n.m & 0o100)) return 'start.sh аткарылуучу эмес: chmod +x ~/start.sh';
        if (!(T.state.flags.ran || {})[p]) return 'Скриптти аткарыңыз: cd ~ анан ./start.sh';
        return true; }},
      {id: 'ssh', extra: true, text: '<code>ssh-keygen -t ed25519</code> менен ачкыч жупун түзүп, <b>ачык</b> бөлүгүн гана <code>cat</code> менен көрсөтүңүз.', check: T => {
        if (!has(T, H + '/.ssh/id_ed25519.pub', 'f')) return 'SSH ачкычы түзүлгөн жок: ssh-keygen -t ed25519';
        if (!T.state.flags.catPub) return 'Ачык ачкычты көрсөтүңүз: cat ~/.ssh/id_ed25519.pub';
        const k = has(T, H + '/.ssh/id_ed25519', 'f'); if (k && (k.m & 0o077)) return 'Жеке ачкычтын укугу 600 болушу керек.';
        return true; }}
    ],
    quiz: [
      {q: '<code>sudo</code> эмне үчүн керек?', o: ['Буйрукту тезирээк аткаруу үчүн', 'Буйрукту убактылуу администратордун (root) укугу менен аткаруу үчүн', 'Файлды өчүрүү үчүн', 'Интернетке туташуу үчүн'], a: 1},
      {q: '<code>chmod +x start.sh</code> эмне кылат?', o: ['Файлды өчүрөт', 'Файлды жашырат', 'Файлды аткарылуучу (executable) кылат', 'Файлды көчүрөт'], a: 2},
      {q: 'Жеке SSH ачкычты (<code>id_ed25519</code>) бөлүшсө болобу?', o: ['Ооба, GitHub\'га жүктөйбүз', 'Жок, эч качан – GitHub\'га ачык (.pub) бөлүгү гана берилет', 'Мугалимге гана болот', 'Айырмасы жок'], a: 1, e: 'Жеке ачкыч – сырсөз сыяктуу. Ачык ачкычты гана бөлүшөбүз.'},
      {q: 'Windows жолу менен Linux жолунун айырмасы?', o: ['Айырмасы жок', 'Linux\'та <code>/</code> бөлүүчү, диск тамгасы жок, чоң/кичине тамга айырмаланат', 'Linux\'та жолдор кыргызча жазылат', 'Windows\'та папка жок'], a: 1, e: 'Мисалы: C:\\Users\\student ↔ /home/student'}
    ]
  },
  /* ======================= 2 ======================= */
  {
    id: 'l2', short: 'Терминалда Git', day: 'Жума', date: '18.12.2026', pair: '3-пара', kind: 'Практикалык иш №12',
    title: 'Терминалда Git жана статикалык сайтты жарыялоо',
    goal: 'Git буйруктарын терминалдан аткарып, сайтты GitHub Pages\'ке жарыялоо: clone, add, commit, push, бутак, merge, конфликт, .gitignore.',
    taskLead: 'Терминалда <b>ЛОГИН</b> деген жерге GitHub\'дагы өз логиниңизди жазыңыз (мисалы <code>baiel044</code>). Даяр сайт <code>~/my-site</code> папкасында турат. Кадамдарды аткарып, <b>«Текшерүү»</b> басыңыз – система Git тарыхын жана GitHub\'дагы абалды текшерет.',
    theory: `
<p>Терминалдагы <b>Git</b> бардык ОС'тордо (Windows, Linux, macOS) бирдей иштейт. GitHub сырсөздүн ордуна <b>токен</b> же <b>SSH-ачкыч</b> колдонот.</p>
<h3>Негизги цикл</h3>
<pre>git config --global user.name "Асанов Айбек"     # бир жолу гана
git config --global user.email "aibek@mail.kg"
git clone https://github.com/ЛОГИН/ЛОГИН.github.io.git
cd ЛОГИН.github.io
cp ~/my-site/index.html .       # даяр бетти көчүрүү
git status                      # эмне өзгөрдү?
git add .                       # даярдоо аймагына (staging)
git commit -m "Биринчи бет"     # сактоо чекити
git push                        # GitHub'га жөнөтүү
git log --oneline               # тарых</pre>
<p><b>clone</b> – репозиторийди биринчи жолу толугу менен көчүрүп алат; <b>pull</b> – бар репозиторийге жаңы өзгөртүүлөрдү гана тартат.</p>
<h3>GitHub Pages</h3>
<p>Репозиторийдин аты <code>ЛОГИН.github.io</code> болсо, <code>main</code> бутагындагы <code>index.html</code> автоматтык түрдө <code>https://ЛОГИН.github.io</code> дарегинде ачылат (Settings → Pages). Бет чыкпаса: репозиторийдин аты, <code>index.html</code> аты (кичине тамга), бутак жана Pages жөндөөсүн текшериңиз.</p>
<h3>Бутактар жана конфликт</h3>
<pre>git checkout -b design       # жаңы бутак түзүп, ага өтүү
# ... index.html өзгөртүп, commit ...
git checkout main
git merge design             # design'ды main'ге бириктирүү</pre>
<p><b>Конфликт</b> эки бутакта бир эле файлдын бир эле жери ар башка өзгөртүлгөндө чыгат. Git файлга белгилерди коёт:</p>
<pre>&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD
&lt;h1&gt;main'деги вариант&lt;/h1&gt;
=======
&lt;h1&gt;design'дагы вариант&lt;/h1&gt;
&gt;&gt;&gt;&gt;&gt;&gt;&gt; design</pre>
<p>Чечүү: <code>nano index.html</code> менен керектүү вариантты калтырып, белгилерди өчүрөсүз → <code>git add index.html</code> → <code>git commit -m "Конфликт чечилди"</code>.</p>
<h3>README.md жана .gitignore</h3>
<p><code>README.md</code> – долбоордун сүрөттөмөсү. <code>.gitignore</code> – Git көз салбай турган файлдар: <code>*.log</code>, <code>node_modules/</code>, <code>.env</code> (сырлар!).</p>`,
    ws: {
      motd: 'Ubuntu 24.04 LTS (WSL 2). git 2.43.0 орнотулган. Даяр сайт: ~/my-site. "help" – буйруктар.',
      cheat: CHEAT2,
      setup: (S, A) => {
        const home = A.get('/home/student');
        home.c['my-site'] = {t: 'd', m: 0o755, mt: Date.now(), c: {
          'index.html': {t: 'f', m: 0o644, mt: Date.now(), d: '<!DOCTYPE html>\n<html lang="ky">\n<head>\n  <meta charset="utf-8">\n  <title>Менин сайтым</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Салам! Мен ПОВ-1-25 студентимин</h1>\n  <p>Бул менин биринчи GitHub Pages сайтым.</p>\n</body>\n</html>\n'},
          'style.css': {t: 'f', m: 0o644, mt: Date.now(), d: 'body { font-family: sans-serif; max-width: 720px; margin: 40px auto; }\nh1 { color: #1240e0; }\n'}
        }};
      }
    },
    tasks: [
      {id: 'clone', text: '<code>git config</code> менен атыңызды жана почтаңызды жазып, <code>ЛОГИН.github.io</code> репозиторийин терминалдан <code>clone</code> кылыңыз.', check: T => {
        const c = T.state.git.config;
        if (!c['user.name'] || !c['user.email']) return 'git config --global user.name "..." жана user.email "..." жазылган жок.';
        return pagesRepo(T) ? true : NO_REPO; }},
      {id: 'commit', text: '<code>~/my-site</code> ичиндеги даяр бетти (<code>index.html</code>, <code>style.css</code>) репозиторийге көчүрүп, <code>add</code> жана <code>commit</code> аткарыңыз.', check: T => {
        const X = pagesRepo(T); if (!X) return NO_REPO;
        const s = mainSnap(T, X);
        if (!s['index.html']) return 'main бутагынын commit\'инде index.html жок: cp ~/my-site/index.html . → git add . → git commit -m "..."';
        if (!s['style.css']) return 'style.css да commit\'ке кириши керек.';
        return true; }},
      {id: 'push', text: '<code>git push</code> менен GitHub\'га жөнөтүңүз – сайт <code>https://ЛОГИН.github.io</code> дарегинде ачылат.', check: T => {
        const X = pagesRepo(T); if (!X) return NO_REPO;
        const rt = X.remote && X.remote.branches.main;
        if (!rt || !T.snapOf(rt)['index.html']) return 'GitHub\'дагы main бутагында index.html жок: git push аткарыңыз.';
        return true; }},
      {id: 'merge', text: 'Жаңы бутак түзүп (<code>git checkout -b …</code>), анда өзгөртүү киргизип commit кылыңыз, анан <code>main</code>\'ге кайтып <code>git merge</code> менен бириктириңиз.', check: T => {
        const X = pagesRepo(T); if (!X) return NO_REPO;
        const others = Object.keys(X.R.branches).filter(b => b !== 'main');
        if (!others.length) return 'main\'ден башка бутак жок: git checkout -b design';
        const anc = T.ancestors(X.R.branches.main);
        const merged = others.some(b => X.R.branches[b] && anc.has(X.R.branches[b]) && T.state.git.objs[X.R.branches[b]].msg !== 'Initial commit');
        if (!merged || !T.state.flags.merged) return 'Бутактагы commit main\'ге бириктирилген жок: git checkout main → git merge <бутак>';
        return true; }},
      {id: 'conflict', text: 'Атайын конфликт жасаңыз (эки бутакта <code>index.html</code>\'ди ар башка өзгөртүп, merge кылыңыз) жана аны чечиңиз.', check: T => {
        const X = pagesRepo(T); if (!X) return NO_REPO;
        if (!T.state.flags.conflict) return 'Конфликт чыккан жок: бир файлды эки бутакта ар башка өзгөртүп, анан merge кылыңыз.';
        if (X.R.merge) return 'Merge бүтө элек: белгилерди өчүрүп, git add жана git commit аткарыңыз.';
        if (!T.state.flags.conflictResolved) return 'Конфликт чечилип, commit кылынган жок.';
        const s = mainSnap(T, X);
        if (Object.values(s).some(d => /^(<<<<<<<|=======|>>>>>>>)/m.test(d))) return 'Файлда дагы эле <<<<<<< / ======= / >>>>>>> белгилери калган.';
        return true; }},
      {id: 'readme', text: '<code>README.md</code>\'ни өзгөртүп, <code>.gitignore</code>\'го <code>*.log</code> жазыңыз; <code>debug.log</code> файлын түзсөңүз, ал commit\'ке кирбеши керек. Баарын push кылыңыз.', check: T => {
        const X = pagesRepo(T); if (!X) return NO_REPO;
        const s = mainSnap(T, X);
        if (!s['README.md'] || s['README.md'].trim() === '# ' + X.r.name) return 'README.md өзгөртүлгөн жок (сайт жөнүндө бир нече сап жазыңыз).';
        if (!s['.gitignore']) return '.gitignore файлы commit\'те жок.';
        if (!T.gitignoreTest(s['.gitignore'])('debug.log')) return '.gitignore debug.log\'ду четке какпайт: ичине *.log жазыңыз.';
        if (!has(T, X.root + '/debug.log', 'f')) return 'Текшерүү үчүн репозиторийде debug.log файлын түзүңүз: echo "test" > debug.log';
        if (s['debug.log']) return 'debug.log commit\'ке кирип кетиптир – .gitignore иштебей жатат.';
        const rt = X.remote && X.remote.branches.main;
        if (rt !== X.R.branches.main) return 'Акыркы commit\'тер GitHub\'га жөнөтүлгөн жок: git push';
        return true; }},
      {id: 'clean', text: 'Акырында <code>git status</code> «working tree clean» көрсөтсүн жана тарыхты <code>git log --oneline</code> менен карап чыгыңыз.', check: T => {
        const X = pagesRepo(T); if (!X) return NO_REPO;
        const st = T.status(X.root);
        if (!st.clean) return 'Иш папкасы таза эмес: ' + [...st.staged, ...st.unstaged].map(x => x[1]).concat(st.untracked).join(', ');
        if (!T.state.flags.logOneline) return 'git log --oneline аткарыңыз.';
        if (!T.state.flags.status) return 'git status аткарыңыз.';
        return true; }},
      {id: 'ssh', extra: true, text: 'SSH аркылуу push: <code>ssh-keygen</code> → <code>git remote set-url origin git@github.com:ЛОГИН/ЛОГИН.github.io.git</code> → өзгөртүү → <code>git push</code>.', check: T => {
        if (!T.state.flags.sshPush) return 'SSH аркылуу push аткарылган жок (remote дареги git@github.com:... болушу керек).';
        return true; }}
    ],
    quiz: [
      {q: '<code>git clone</code> менен <code>git pull</code> айырмасы?', o: ['Айырмасы жок', 'clone – репозиторийди биринчи жолу толук көчүрөт, pull – бар репозиторийге жаңы өзгөртүүлөрдү тартат', 'pull – GitHub\'га жөнөтөт', 'clone – бутак түзөт'], a: 1},
      {q: 'Конфликт качан чыгат?', o: ['Интернет жок болгондо', 'Эки бутакта бир эле файлдын бир жери ар башка өзгөртүлүп, merge кылынганда', 'Ар бир commit\'те', 'Файл өчүрүлгөндө гана'], a: 1},
      {q: '<code>.gitignore</code> эмне кылат?', o: ['Файлдарды өчүрөт', 'Git көз салбай турган (commit\'ке кирбей турган) файлдарды көрсөтөт', 'Сайтты жашырат', 'Бутактарды бириктирет'], a: 1},
      {q: 'GitHub Pages бети чыкпаса эмнени текшересиз?', o: ['Компьютердин үнүн', 'Репозиторийдин аты ЛОГИН.github.io экенин, index.html бар экенин, бутакты жана Settings → Pages жөндөөсүн', 'Клавиатураны', 'Эч нерсе, күтө туруу керек'], a: 1}
    ]
  }]
};
