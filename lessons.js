/* Операциялык системалар жана чөйрөлөр · ПОВ-1-25 · 16, 18-декабрь 2026
   Эки тилде: M('кыргызча', 'по-русски').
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
const NO_REPO = M('ЛОГИН.github.io репозиторийи табылган жок. 1-кадамды аткарыңыз: git clone https://github.com/ЛОГИН/ЛОГИН.github.io.git',
  'Репозиторий ЛОГИН.github.io не найден. Выполните шаг 1: git clone https://github.com/ЛОГИН/ЛОГИН.github.io.git');

const CHEAT1 = `<table>
<tr><td><code>pwd</code></td><td>${M('кайсы папкадамын', 'в какой я папке')}</td><td><code>ls -la</code></td><td>${M('тизме (жашыруун файлдар жана укуктар менен)', 'список (со скрытыми файлами и правами)')}</td></tr>
<tr><td><code>cd ${M('папка', 'папка')}</code>, <code>cd ..</code>, <code>cd ~</code></td><td>${M('папкага өтүү', 'перейти в папку')}</td><td><code>mkdir -p a/{b,c}</code></td><td>${M('папкаларды түзүү', 'создать папки')}</td></tr>
<tr><td><code>touch ${M('файл', 'файл')}</code></td><td>${M('бош файл', 'пустой файл')}</td><td><code>echo "${M('текст', 'текст')}" &gt; ${M('файл', 'файл')}</code></td><td>${M('файлга жазуу (<code>&gt;&gt;</code> – кошуу)', 'запись в файл (<code>&gt;&gt;</code> – дописать)')}</td></tr>
<tr><td><code>cat ${M('файл', 'файл')}</code></td><td>${M('файлды окуу', 'прочитать файл')}</td><td><code>nano ${M('файл', 'файл')}</code></td><td>${M('редактор (Ctrl+O сактоо, Ctrl+X чыгуу)', 'редактор (Ctrl+O сохранить, Ctrl+X выход)')}</td></tr>
<tr><td><code>cp</code>, <code>mv</code>, <code>rm -r</code></td><td>${M('көчүрүү, жылдыруу, өчүрүү', 'копировать, переместить, удалить')}</td><td><code>chmod 644 ${M('файл', 'файл')}</code>, <code>chmod +x</code></td><td>${M('укуктар', 'права')}</td></tr>
<tr><td><code>grep -rn "${M('сөз', 'слово')}" ${M('папка', 'папка')}</code></td><td>${M('тексттен издөө', 'поиск в тексте')}</td><td><code>find ~ -name "*.html"</code></td><td>${M('файлды издөө', 'поиск файлов')}</td></tr>
<tr><td><code>ls | wc -l</code></td><td>${M('конвейер (pipe)', 'конвейер (pipe)')}</td><td><code>sudo apt update</code></td><td>${M('пакеттердин тизмесин жаңылоо', 'обновить список пакетов')}</td></tr>
<tr><td><code>sudo apt install tree</code></td><td>${M('пакет орнотуу', 'установить пакет')}</td><td><code>ps aux | head</code>, <code>df -h</code>, <code>free -h</code></td><td>${M('процесстер, диск, эс тутум', 'процессы, диск, память')}</td></tr>
</table>`;
const CHEAT2 = `<table>
<tr><td><code>git config --global user.name "${M('Аты', 'Имя')}"</code></td><td>${M('ким экениңизди көрсөтүү (бир жолу)', 'указать, кто вы (один раз)')}</td></tr>
<tr><td><code>git config --global user.email "${M('почта', 'почта')}"</code></td><td>${M('почтаңыз', 'ваша почта')}</td></tr>
<tr><td><code>git clone https://github.com/ЛОГИН/ЛОГИН.github.io.git</code></td><td>${M('репозиторийди көчүрүп алуу', 'скопировать репозиторий')}</td></tr>
<tr><td><code>git status</code></td><td>${M('эмне өзгөрдү', 'что изменилось')}</td></tr>
<tr><td><code>git add .</code> → <code>git commit -m "${M('билдирүү', 'сообщение')}"</code></td><td>${M('өзгөртүүлөрдү сактоо', 'сохранить изменения')}</td></tr>
<tr><td><code>git push</code></td><td>${M('GitHub\'га жөнөтүү', 'отправить на GitHub')}</td></tr>
<tr><td><code>git log --oneline</code></td><td>${M('тарых', 'история')}</td></tr>
<tr><td><code>git checkout -b ${M('жаңы-бутак', 'new-branch')}</code> / <code>git checkout main</code></td><td>${M('бутак түзүү / которулуу', 'создать ветку / переключиться')}</td></tr>
<tr><td><code>git merge ${M('бутак', 'ветка')}</code></td><td>${M('бутакты учурдагыга бириктирүү', 'слить ветку с текущей')}</td></tr>
<tr><td><code>git remote set-url origin git@github.com:ЛОГИН/ЛОГИН.github.io.git</code></td><td>${M('SSH\'ке өтүү', 'перейти на SSH')}</td></tr>
</table>`;

window.COURSE = {
  key: 'os25',
  topic: 'Операциялык системалар',
  title: M('Операциялык системалар жана чөйрөлөр', 'Операционные системы и среды'),
  sub: M('16 жана 18-декабрдагы 2 практикалык сабак: Linux Bash терминалы жана терминалдагы Git. Браузердеги Ubuntu терминалында иштейсиз, система файлдарды, укуктарды жана Git тарыхын өзү текшерип баалайт. 2-сабак 1-сабак аткарылганда ачылат.',
    '2 практических урока 16 и 18 декабря: терминал Linux Bash и Git в терминале. Вы работаете в терминале Ubuntu прямо в браузере, система сама проверяет файлы, права и историю Git и ставит оценку. Урок 2 открывается после выполнения урока 1.'),
  lessons: [
  /* ======================= 1 ======================= */
  {
    id: 'l1', short: M('Linux: Bash терминалы', 'Linux: терминал Bash'), day: M('Шаршемби', 'Среда'), date: '16.12.2026', pair: M('3-пара', '3-я пара'), kind: M('Практикалык иш №11', 'Практическая работа №11'),
    title: M('Linux жана WSL: Bash терминалы', 'Linux и WSL: терминал Bash'),
    goal: M('WSL же Linux терминалында негизги буйруктарды үйрөнүү: навигация, файлдар, укуктар, пакеттер, издөө жана скрипттер.',
      'Освоить основные команды в терминале WSL или Linux: навигация, файлы, права, пакеты, поиск и скрипты.'),
    taskLead: M('Төмөнкү терминал – Ubuntu (WSL) симулятору. Буйруктарды өзүңүз жазыңыз, анан <b>«Текшерүү»</b> басыңыз: система файл системасынын абалын карап, ар бир кадамды текшерет. Ката кетсе – «Кайра баштоо».',
      'Ниже – симулятор терминала Ubuntu (WSL). Вводите команды сами, затем нажмите <b>«Проверить»</b>: система посмотрит состояние файловой системы и проверит каждый шаг. Ошиблись – «Начать заново».'),
    theory: M(`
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
<div class="note"><b>SSH ачкыч</b> эки бөлүктөн турат: <code>id_ed25519</code> – <b>жеке</b> (эч кимге бербейсиз!), <code>id_ed25519.pub</code> – <b>ачык</b> (GitHub'га коёсуз).</div>`, `
<p>В Linux <b>всё представлено файлами</b>. Корневая папка – <code>/</code>, домашняя – <code>~</code> (<code>/home/student</code>). Отличия от пути Windows <code>C:\\Users\\...</code>: разделитель <code>/</code>, нет буквы диска, регистр букв различается.</p>
<p><b>WSL</b> (Windows Subsystem for Linux) запускает настоящий Ubuntu внутри Windows: проверка – <code>wsl --list --verbose</code>.</p>
<h3>Навигация и файлы</h3>
<pre>pwd                          # где я?
ls -la                       # список: скрытые файлы и права
mkdir -p ~/site/{css,js,img} # 4 папки одной командой
echo "&lt;h1&gt;Привет&lt;/h1&gt;" &gt; ~/site/index.html
cat ~/site/index.html</pre>
<h3>Права доступа (permissions)</h3>
<p>Строка <code>-rw-r--r--</code> из <code>ls -l</code> состоит из трёх групп: <b>владелец</b> (u), <b>группа</b> (g), <b>остальные</b> (o). r=4, w=2, x=1. Поэтому:</p>
<ul><li><code>chmod 644 файл</code> → <code>rw-r--r--</code>: владелец читает/пишет, остальные только читают (для веб-страниц).</li>
<li><code>chmod 600 файл</code> → <code>rw-------</code>: никто, кроме владельца, не читает (секретные файлы).</li>
<li><code>chmod +x start.sh</code> → делает файл <b>исполняемым</b>.</li></ul>
<h3>sudo и apt</h3>
<p><code>sudo</code> выполняет команду временно с правами администратора (root). Установка пакетов меняет систему, поэтому нужен sudo:</p>
<pre>sudo apt update        # обновить список пакетов
sudo apt install tree  # установить пакет
tree ~/site</pre>
<h3>Поиск и конвейер</h3>
<pre>grep -rn "Привет" ~/site    # поиск внутри файлов папки (-r рекурсивно, -n номер строки)
find ~ -name "*.html"       # поиск файлов по имени
ps aux | head               # | – передать вывод одной команды другой
ls ~/site | wc -l           # сколько файлов</pre>
<h3>Скрипт</h3>
<pre>nano ~/start.sh       # внутри:  echo "Привет, мир!"
chmod +x ~/start.sh
./start.sh            # находясь в папке ~</pre>
<div class="note"><b>SSH-ключ</b> состоит из двух частей: <code>id_ed25519</code> – <b>закрытый</b> (никому не передавайте!), <code>id_ed25519.pub</code> – <b>открытый</b> (добавляется на GitHub).</div>`),
    ws: {
      motd: M('Ubuntu 24.04 LTS (WSL 2). "help" – буйруктардын тизмеси. Сиз ~ (/home/student) папкасындасыз.', 'Ubuntu 24.04 LTS (WSL 2). "help" – список команд. Вы в папке ~ (/home/student).'),
      cheat: CHEAT1
    },
    tasks: [
      {id: 'dirs', text: M('<code>~/site</code> папкасын жана анын ичинде <code>css</code>, <code>js</code>, <code>img</code> папкаларын түзүңүз (<code>mkdir -p</code>).', 'Создайте папку <code>~/site</code> и в ней папки <code>css</code>, <code>js</code>, <code>img</code> (<code>mkdir -p</code>).'), check: T => {
        for (const d of ['site', 'site/css', 'site/js', 'site/img']) if (!has(T, H + '/' + d, 'd')) return M(`~/${d} папкасы жок.`, `Нет папки ~/${d}.`);
        return true; }},
      {id: 'index', text: M('<code>echo</code> жана <code>&gt;</code> менен <code>~/site/index.html</code> файлын түзүп, ичине <code>&lt;h1&gt;…&lt;/h1&gt;</code> аталышын жазыңыз; <code>cat</code> менен текшериңиз.', 'С помощью <code>echo</code> и <code>&gt;</code> создайте файл <code>~/site/index.html</code> с заголовком <code>&lt;h1&gt;…&lt;/h1&gt;</code>; проверьте через <code>cat</code>.'), check: T => {
        const n = has(T, H + '/site/index.html', 'f'); if (!n) return M('~/site/index.html файлы жок.', 'Нет файла ~/site/index.html.');
        if (!/<h1>[^<]+<\/h1>/i.test(n.d)) return M('index.html ичинде <h1>Текст</h1> аталышы жок. Тырмакчаны унутпаңыз: echo "<h1>Салам</h1>" > ~/site/index.html', 'В index.html нет заголовка <h1>Текст</h1>. Не забудьте кавычки: echo "<h1>Привет</h1>" > ~/site/index.html');
        return true; }},
      {id: 'perm', text: M('<code>~/site/notes.txt</code> файлын түзүп, ага <b>600</b> (<code>rw-------</code>) укугун бериңиз жана <code>ls -l</code> менен укуктарды караңыз.', 'Создайте файл <code>~/site/notes.txt</code>, дайте ему права <b>600</b> (<code>rw-------</code>) и посмотрите права через <code>ls -l</code>.'), check: T => {
        const n = has(T, H + '/site/notes.txt', 'f'); if (!n) return M('~/site/notes.txt файлы жок (touch).', 'Нет файла ~/site/notes.txt (touch).');
        if ((n.m & 0o777) !== 0o600) return M(`notes.txt укугу ${(n.m & 0o777).toString(8)}, керектүүсү 600 (chmod 600 ...).`, `Права notes.txt – ${(n.m & 0o777).toString(8)}, нужно 600 (chmod 600 ...).`);
        if (!T.state.flags.lsl) return M('Укуктарды ls -l менен карап чыгыңыз.', 'Посмотрите права через ls -l.');
        return true; }},
      {id: 'nano', text: M('<code>nano</code> редакторунда <code>~/site/css/style.css</code> файлын ачып, ичине <code>body { … }</code> эрежесин жазып сактаңыз (Ctrl+O, Ctrl+X).', 'Откройте в редакторе <code>nano</code> файл <code>~/site/css/style.css</code>, напишите правило <code>body { … }</code> и сохраните (Ctrl+O, Ctrl+X).'), check: T => {
        const p = H + '/site/css/style.css', n = has(T, p, 'f');
        if (!n) return M('~/site/css/style.css файлы жок: nano ~/site/css/style.css', 'Нет файла ~/site/css/style.css: nano ~/site/css/style.css');
        if (!(T.state.flags.nano || {})[p]) return M('Файлды nano редактору аркылуу сактаңыз.', 'Сохраните файл через редактор nano.');
        if (!/body\s*\{[^}]*\}/.test(n.d)) return M('style.css ичинде body { ... } эрежеси жок.', 'В style.css нет правила body { ... }.');
        return true; }},
      {id: 'apt', text: M('<code>sudo apt update</code> аткарып, <code>tree</code> пакетин орнотуңуз жана <code>tree ~/site</code> менен папканын түзүлүшүн көрүңүз.', 'Выполните <code>sudo apt update</code>, установите пакет <code>tree</code> и посмотрите структуру папки через <code>tree ~/site</code>.'), check: T => {
        if (!T.state.aptUpdated) return M('sudo apt update аткарылган жок.', 'sudo apt update не выполнен.');
        if (!T.state.pkgs.includes('tree')) return M('tree пакети орнотулган жок: sudo apt install tree', 'Пакет tree не установлен: sudo apt install tree');
        if (!T.state.flags.tree) return M('tree буйругун иштетип көрүңүз.', 'Запустите команду tree.');
        return true; }},
      {id: 'search', text: M('<code>grep -r</code> менен <code>~/site</code> ичинен сөз издеңиз, <code>find</code> менен <code>.html</code> файлдарды табыңыз жана жок дегенде бир <code>|</code> (конвейер) колдонуңуз.', 'Найдите слово в <code>~/site</code> через <code>grep -r</code>, найдите <code>.html</code> файлы через <code>find</code> и используйте хотя бы один <code>|</code> (конвейер).'), check: T => {
        const f = T.state.flags, miss = [];
        if (!f.grepR) miss.push(M('grep -rn "сөз" ~/site (натыйжа табылышы керек)', 'grep -rn "слово" ~/site (должен быть найден результат)'));
        if (!f.find) miss.push(M('find ~ -name "*.html" (натыйжа табылышы керек)', 'find ~ -name "*.html" (должен быть найден результат)'));
        if (!f.pipe) miss.push(M('конвейер, мисалы: ls ~/site | wc -l', 'конвейер, например: ls ~/site | wc -l'));
        return miss.length ? M('Аткарылбаганы: ', 'Не выполнено: ') + miss.join('; ') : true; }},
      {id: 'script', text: M('<code>~/start.sh</code> скриптин жазыңыз (ичинде <code>echo</code> болсун), <code>chmod +x</code> берип, <code>./start.sh</code> менен аткарыңыз.', 'Напишите скрипт <code>~/start.sh</code> (с командой <code>echo</code>), дайте <code>chmod +x</code> и выполните <code>./start.sh</code>.'), check: T => {
        const p = H + '/start.sh', n = has(T, p, 'f');
        if (!n) return M('~/start.sh файлы жок.', 'Нет файла ~/start.sh.');
        if (!/\becho\b/.test(n.d)) return M('start.sh ичинде echo буйругу жок.', 'В start.sh нет команды echo.');
        if (!(n.m & 0o100)) return M('start.sh аткарылуучу эмес: chmod +x ~/start.sh', 'start.sh не исполняемый: chmod +x ~/start.sh');
        if (!(T.state.flags.ran || {})[p]) return M('Скриптти аткарыңыз: cd ~ анан ./start.sh', 'Выполните скрипт: cd ~, затем ./start.sh');
        return true; }},
      {id: 'ssh', extra: true, text: M('<code>ssh-keygen -t ed25519</code> менен ачкыч жупун түзүп, <b>ачык</b> бөлүгүн гана <code>cat</code> менен көрсөтүңүз.', 'Создайте пару ключей через <code>ssh-keygen -t ed25519</code> и покажите через <code>cat</code> только <b>открытую</b> часть.'), check: T => {
        if (!has(T, H + '/.ssh/id_ed25519.pub', 'f')) return M('SSH ачкычы түзүлгөн жок: ssh-keygen -t ed25519', 'SSH-ключ не создан: ssh-keygen -t ed25519');
        if (!T.state.flags.catPub) return M('Ачык ачкычты көрсөтүңүз: cat ~/.ssh/id_ed25519.pub', 'Покажите открытый ключ: cat ~/.ssh/id_ed25519.pub');
        const k = has(T, H + '/.ssh/id_ed25519', 'f'); if (k && (k.m & 0o077)) return M('Жеке ачкычтын укугу 600 болушу керек.', 'Права закрытого ключа должны быть 600.');
        return true; }}
    ],
    quiz: [
      {q: M('<code>sudo</code> эмне үчүн керек?', 'Зачем нужен <code>sudo</code>?'), o: [M('Буйрукту тезирээк аткаруу үчүн', 'Чтобы команда выполнялась быстрее'), M('Буйрукту убактылуу администратордун (root) укугу менен аткаруу үчүн', 'Чтобы выполнить команду временно с правами администратора (root)'), M('Файлды өчүрүү үчүн', 'Чтобы удалить файл'), M('Интернетке туташуу үчүн', 'Чтобы подключиться к интернету')], a: 1},
      {q: M('<code>chmod +x start.sh</code> эмне кылат?', 'Что делает <code>chmod +x start.sh</code>?'), o: [M('Файлды өчүрөт', 'Удаляет файл'), M('Файлды жашырат', 'Скрывает файл'), M('Файлды аткарылуучу (executable) кылат', 'Делает файл исполняемым (executable)'), M('Файлды көчүрөт', 'Копирует файл')], a: 2},
      {q: M('Жеке SSH ачкычты (<code>id_ed25519</code>) бөлүшсө болобу?', 'Можно ли делиться закрытым SSH-ключом (<code>id_ed25519</code>)?'), o: [M('Ооба, GitHub\'га жүктөйбүз', 'Да, загружаем на GitHub'), M('Жок, эч качан – GitHub\'га ачык (.pub) бөлүгү гана берилет', 'Нет, никогда – на GitHub даётся только открытая (.pub) часть'), M('Мугалимге гана болот', 'Только преподавателю'), M('Айырмасы жок', 'Без разницы')], a: 1, e: M('Жеке ачкыч – сырсөз сыяктуу. Ачык ачкычты гана бөлүшөбүз.', 'Закрытый ключ – как пароль. Делимся только открытым.')},
      {q: M('Windows жолу менен Linux жолунун айырмасы?', 'Чем путь в Windows отличается от пути в Linux?'), o: [M('Айырмасы жок', 'Ничем'), M('Linux\'та <code>/</code> бөлүүчү, диск тамгасы жок, чоң/кичине тамга айырмаланат', 'В Linux разделитель <code>/</code>, нет буквы диска, регистр различается'), M('Linux\'та жолдор кыргызча жазылат', 'В Linux пути пишутся по-русски'), M('Windows\'та папка жок', 'В Windows нет папок')], a: 1, e: M('Мисалы: C:\\Users\\student ↔ /home/student', 'Например: C:\\Users\\student ↔ /home/student')}
    ]
  },
  /* ======================= 2 ======================= */
  {
    id: 'l2', short: M('Терминалда Git', 'Git в терминале'), day: M('Жума', 'Пятница'), date: '18.12.2026', pair: M('3-пара', '3-я пара'), kind: M('Практикалык иш №12', 'Практическая работа №12'),
    title: M('Терминалда Git жана статикалык сайтты жарыялоо', 'Git в терминале и публикация статического сайта'),
    goal: M('Git буйруктарын терминалдан аткарып, сайтты GitHub Pages\'ке жарыялоо: clone, add, commit, push, бутак, merge, конфликт, .gitignore.',
      'Выполнять команды Git в терминале и опубликовать сайт на GitHub Pages: clone, add, commit, push, ветки, merge, конфликт, .gitignore.'),
    taskLead: M('Терминалда <b>ЛОГИН</b> деген жерге GitHub\'дагы өз логиниңизди жазыңыз (мисалы <code>baiel044</code>). Даяр сайт <code>~/my-site</code> папкасында турат. Кадамдарды аткарып, <b>«Текшерүү»</b> басыңыз – система Git тарыхын жана GitHub\'дагы абалды текшерет.',
      'Вместо <b>ЛОГИН</b> пишите в терминале свой логин GitHub (например <code>baiel044</code>). Готовый сайт лежит в папке <code>~/my-site</code>. Выполните шаги и нажмите <b>«Проверить»</b> – система проверит историю Git и состояние на GitHub.'),
    theory: M(`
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
<p><code>README.md</code> – долбоордун сүрөттөмөсү. <code>.gitignore</code> – Git көз салбай турган файлдар: <code>*.log</code>, <code>node_modules/</code>, <code>.env</code> (сырлар!).</p>`, `
<p><b>Git</b> в терминале работает одинаково во всех ОС (Windows, Linux, macOS). Вместо пароля GitHub использует <b>токен</b> или <b>SSH-ключ</b>.</p>
<h3>Основной цикл</h3>
<pre>git config --global user.name "Асанов Айбек"     # только один раз
git config --global user.email "aibek@mail.kg"
git clone https://github.com/ЛОГИН/ЛОГИН.github.io.git
cd ЛОГИН.github.io
cp ~/my-site/index.html .       # скопировать готовую страницу
git status                      # что изменилось?
git add .                       # в область подготовки (staging)
git commit -m "Первая страница" # точка сохранения
git push                        # отправить на GitHub
git log --oneline               # история</pre>
<p><b>clone</b> – полностью копирует репозиторий в первый раз; <b>pull</b> – подтягивает только новые изменения в уже существующий репозиторий.</p>
<h3>GitHub Pages</h3>
<p>Если репозиторий называется <code>ЛОГИН.github.io</code>, файл <code>index.html</code> из ветки <code>main</code> автоматически открывается по адресу <code>https://ЛОГИН.github.io</code> (Settings → Pages). Если страница не открывается: проверьте имя репозитория, имя <code>index.html</code> (строчными), ветку и настройку Pages.</p>
<h3>Ветки и конфликт</h3>
<pre>git checkout -b design       # создать ветку и перейти в неё
# ... изменить index.html, commit ...
git checkout main
git merge design             # слить design в main</pre>
<p><b>Конфликт</b> возникает, когда одно и то же место файла по-разному изменено в двух ветках. Git ставит в файле метки:</p>
<pre>&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD
&lt;h1&gt;вариант из main&lt;/h1&gt;
=======
&lt;h1&gt;вариант из design&lt;/h1&gt;
&gt;&gt;&gt;&gt;&gt;&gt;&gt; design</pre>
<p>Решение: в <code>nano index.html</code> оставьте нужный вариант и удалите метки → <code>git add index.html</code> → <code>git commit -m "Конфликт решён"</code>.</p>
<h3>README.md и .gitignore</h3>
<p><code>README.md</code> – описание проекта. <code>.gitignore</code> – файлы, которые Git не отслеживает: <code>*.log</code>, <code>node_modules/</code>, <code>.env</code> (секреты!).</p>`),
    ws: {
      motd: M('Ubuntu 24.04 LTS (WSL 2). git 2.43.0 орнотулган. Даяр сайт: ~/my-site. "help" – буйруктар.', 'Ubuntu 24.04 LTS (WSL 2). Установлен git 2.43.0. Готовый сайт: ~/my-site. "help" – команды.'),
      cheat: CHEAT2,
      setup: (S, A) => {
        const home = A.get('/home/student');
        const ru = window.I18N && window.I18N.L === 'ru';
        home.c['my-site'] = {t: 'd', m: 0o755, mt: Date.now(), c: {
          'index.html': {t: 'f', m: 0o644, mt: Date.now(), d: ru
            ? '<!DOCTYPE html>\n<html lang="ru">\n<head>\n  <meta charset="utf-8">\n  <title>Мой сайт</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Привет! Я студент ПОВ-1-25</h1>\n  <p>Это мой первый сайт на GitHub Pages.</p>\n</body>\n</html>\n'
            : '<!DOCTYPE html>\n<html lang="ky">\n<head>\n  <meta charset="utf-8">\n  <title>Менин сайтым</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Салам! Мен ПОВ-1-25 студентимин</h1>\n  <p>Бул менин биринчи GitHub Pages сайтым.</p>\n</body>\n</html>\n'},
          'style.css': {t: 'f', m: 0o644, mt: Date.now(), d: 'body { font-family: sans-serif; max-width: 720px; margin: 40px auto; }\nh1 { color: #1240e0; }\n'}
        }};
      }
    },
    tasks: [
      {id: 'clone', text: M('<code>git config</code> менен атыңызды жана почтаңызды жазып, <code>ЛОГИН.github.io</code> репозиторийин терминалдан <code>clone</code> кылыңыз.', 'Укажите имя и почту через <code>git config</code> и выполните <code>clone</code> репозитория <code>ЛОГИН.github.io</code> из терминала.'), check: T => {
        const c = T.state.git.config;
        if (!c['user.name'] || !c['user.email']) return M('git config --global user.name "..." жана user.email "..." жазылган жок.', 'Не заданы git config --global user.name "..." и user.email "...".');
        return pagesRepo(T) ? true : NO_REPO; }},
      {id: 'commit', text: M('<code>~/my-site</code> ичиндеги даяр бетти (<code>index.html</code>, <code>style.css</code>) репозиторийге көчүрүп, <code>add</code> жана <code>commit</code> аткарыңыз.', 'Скопируйте готовую страницу из <code>~/my-site</code> (<code>index.html</code>, <code>style.css</code>) в репозиторий и выполните <code>add</code> и <code>commit</code>.'), check: T => {
        const X = pagesRepo(T); if (!X) return NO_REPO;
        const s = mainSnap(T, X);
        if (!s['index.html']) return M('main бутагынын commit\'инде index.html жок: cp ~/my-site/index.html . → git add . → git commit -m "..."', 'В коммите ветки main нет index.html: cp ~/my-site/index.html . → git add . → git commit -m "..."');
        if (!s['style.css']) return M('style.css да commit\'ке кириши керек.', 'style.css тоже должен попасть в коммит.');
        return true; }},
      {id: 'push', text: M('<code>git push</code> менен GitHub\'га жөнөтүңүз – сайт <code>https://ЛОГИН.github.io</code> дарегинде ачылат.', 'Отправьте на GitHub через <code>git push</code> – сайт откроется по адресу <code>https://ЛОГИН.github.io</code>.'), check: T => {
        const X = pagesRepo(T); if (!X) return NO_REPO;
        const rt = X.remote && X.remote.branches.main;
        if (!rt || !T.snapOf(rt)['index.html']) return M('GitHub\'дагы main бутагында index.html жок: git push аткарыңыз.', 'В ветке main на GitHub нет index.html: выполните git push.');
        return true; }},
      {id: 'merge', text: M('Жаңы бутак түзүп (<code>git checkout -b …</code>), анда өзгөртүү киргизип commit кылыңыз, анан <code>main</code>\'ге кайтып <code>git merge</code> менен бириктириңиз.', 'Создайте ветку (<code>git checkout -b …</code>), внесите в ней изменение и сделайте commit, затем вернитесь в <code>main</code> и слейте через <code>git merge</code>.'), check: T => {
        const X = pagesRepo(T); if (!X) return NO_REPO;
        const others = Object.keys(X.R.branches).filter(b => b !== 'main');
        if (!others.length) return M('main\'ден башка бутак жок: git checkout -b design', 'Нет других веток, кроме main: git checkout -b design');
        const anc = T.ancestors(X.R.branches.main);
        const merged = others.some(b => X.R.branches[b] && anc.has(X.R.branches[b]) && T.state.git.objs[X.R.branches[b]].msg !== 'Initial commit');
        if (!merged || !T.state.flags.merged) return M('Бутактагы commit main\'ге бириктирилген жок: git checkout main → git merge <бутак>', 'Коммит ветки не слит в main: git checkout main → git merge <ветка>');
        return true; }},
      {id: 'conflict', text: M('Атайын конфликт жасаңыз (эки бутакта <code>index.html</code>\'ди ар башка өзгөртүп, merge кылыңыз) жана аны чечиңиз.', 'Специально создайте конфликт (по-разному измените <code>index.html</code> в двух ветках и выполните merge) и решите его.'), check: T => {
        const X = pagesRepo(T); if (!X) return NO_REPO;
        if (!T.state.flags.conflict) return M('Конфликт чыккан жок: бир файлды эки бутакта ар башка өзгөртүп, анан merge кылыңыз.', 'Конфликта не было: измените один файл по-разному в двух ветках, затем выполните merge.');
        if (X.R.merge) return M('Merge бүтө элек: белгилерди өчүрүп, git add жана git commit аткарыңыз.', 'Merge не завершён: удалите метки, выполните git add и git commit.');
        if (!T.state.flags.conflictResolved) return M('Конфликт чечилип, commit кылынган жок.', 'Конфликт не решён и не закоммичен.');
        const s = mainSnap(T, X);
        if (Object.values(s).some(d => /^(<<<<<<<|=======|>>>>>>>)/m.test(d))) return M('Файлда дагы эле <<<<<<< / ======= / >>>>>>> белгилери калган.', 'В файле остались метки <<<<<<< / ======= / >>>>>>>.');
        return true; }},
      {id: 'readme', text: M('<code>README.md</code>\'ни өзгөртүп, <code>.gitignore</code>\'го <code>*.log</code> жазыңыз; <code>debug.log</code> файлын түзсөңүз, ал commit\'ке кирбеши керек. Баарын push кылыңыз.', 'Измените <code>README.md</code> и добавьте в <code>.gitignore</code> строку <code>*.log</code>; созданный файл <code>debug.log</code> не должен попасть в коммит. Отправьте всё через push.'), check: T => {
        const X = pagesRepo(T); if (!X) return NO_REPO;
        const s = mainSnap(T, X);
        if (!s['README.md'] || s['README.md'].trim() === '# ' + X.r.name) return M('README.md өзгөртүлгөн жок (сайт жөнүндө бир нече сап жазыңыз).', 'README.md не изменён (напишите пару строк о сайте).');
        if (!s['.gitignore']) return M('.gitignore файлы commit\'те жок.', 'Файла .gitignore нет в коммите.');
        if (!T.gitignoreTest(s['.gitignore'])('debug.log')) return M('.gitignore debug.log\'ду четке какпайт: ичине *.log жазыңыз.', '.gitignore не исключает debug.log: допишите в него *.log.');
        if (!has(T, X.root + '/debug.log', 'f')) return M('Текшерүү үчүн репозиторийде debug.log файлын түзүңүз: echo "test" > debug.log', 'Для проверки создайте в репозитории файл debug.log: echo "test" > debug.log');
        if (s['debug.log']) return M('debug.log commit\'ке кирип кетиптир – .gitignore иштебей жатат.', 'debug.log попал в коммит – .gitignore не работает.');
        const rt = X.remote && X.remote.branches.main;
        if (rt !== X.R.branches.main) return M('Акыркы commit\'тер GitHub\'га жөнөтүлгөн жок: git push', 'Последние коммиты не отправлены на GitHub: git push');
        return true; }},
      {id: 'clean', text: M('Акырында <code>git status</code> «working tree clean» көрсөтсүн жана тарыхты <code>git log --oneline</code> менен карап чыгыңыз.', 'В конце <code>git status</code> должен показывать «working tree clean»; посмотрите историю через <code>git log --oneline</code>.'), check: T => {
        const X = pagesRepo(T); if (!X) return NO_REPO;
        const st = T.status(X.root);
        if (!st.clean) return M('Иш папкасы таза эмес: ', 'Рабочая папка не чистая: ') + [...st.staged, ...st.unstaged].map(x => x[1]).concat(st.untracked).join(', ');
        if (!T.state.flags.logOneline) return M('git log --oneline аткарыңыз.', 'Выполните git log --oneline.');
        if (!T.state.flags.status) return M('git status аткарыңыз.', 'Выполните git status.');
        return true; }},
      {id: 'ssh', extra: true, text: M('SSH аркылуу push: <code>ssh-keygen</code> → <code>git remote set-url origin git@github.com:ЛОГИН/ЛОГИН.github.io.git</code> → өзгөртүү → <code>git push</code>.', 'Push через SSH: <code>ssh-keygen</code> → <code>git remote set-url origin git@github.com:ЛОГИН/ЛОГИН.github.io.git</code> → изменение → <code>git push</code>.'), check: T => {
        if (!T.state.flags.sshPush) return M('SSH аркылуу push аткарылган жок (remote дареги git@github.com:... болушу керек).', 'Push через SSH не выполнен (адрес remote должен быть git@github.com:...).');
        return true; }}
    ],
    quiz: [
      {q: M('<code>git clone</code> менен <code>git pull</code> айырмасы?', 'Чем <code>git clone</code> отличается от <code>git pull</code>?'), o: [M('Айырмасы жок', 'Ничем'), M('clone – репозиторийди биринчи жолу толук көчүрөт, pull – бар репозиторийге жаңы өзгөртүүлөрдү тартат', 'clone – полностью копирует репозиторий в первый раз, pull – подтягивает новые изменения в существующий'), M('pull – GitHub\'га жөнөтөт', 'pull – отправляет на GitHub'), M('clone – бутак түзөт', 'clone – создаёт ветку')], a: 1},
      {q: M('Конфликт качан чыгат?', 'Когда возникает конфликт?'), o: [M('Интернет жок болгондо', 'Когда нет интернета'), M('Эки бутакта бир эле файлдын бир жери ар башка өзгөртүлүп, merge кылынганда', 'Когда одно место файла по-разному изменено в двух ветках и выполняется merge'), M('Ар бир commit\'те', 'При каждом коммите'), M('Файл өчүрүлгөндө гана', 'Только при удалении файла')], a: 1},
      {q: M('<code>.gitignore</code> эмне кылат?', 'Что делает <code>.gitignore</code>?'), o: [M('Файлдарды өчүрөт', 'Удаляет файлы'), M('Git көз салбай турган (commit\'ке кирбей турган) файлдарды көрсөтөт', 'Указывает файлы, которые Git не отслеживает (не попадают в коммит)'), M('Сайтты жашырат', 'Скрывает сайт'), M('Бутактарды бириктирет', 'Сливает ветки')], a: 1},
      {q: M('GitHub Pages бети чыкпаса эмнени текшересиз?', 'Что проверить, если страница GitHub Pages не открывается?'), o: [M('Компьютердин үнүн', 'Звук компьютера'), M('Репозиторийдин аты ЛОГИН.github.io экенин, index.html бар экенин, бутакты жана Settings → Pages жөндөөсүн', 'Что репозиторий называется ЛОГИН.github.io, есть index.html, ветку и настройку Settings → Pages'), M('Клавиатураны', 'Клавиатуру'), M('Эч нерсе, күтө туруу керек', 'Ничего, надо просто ждать')], a: 1}
    ]
  }]
};
