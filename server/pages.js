// Every page is rendered in the language chosen by the Worker. Anchors and forms
// also carry the language, so navigation works when cookies are disabled.
const copy = {
  ru: {
    first: 'Артем', last: 'Горбачев', role: 'Разработчик', lead: 'Ведущий разработчик',
    description: 'Портфолио Артема Горбачева. Игровые проекты, образование и интерактивная лаборатория Unity-шейдеров.',
    bio: 'Разрабатываю игры на Unity. В Static Dread через мои шейдеры игрок считывает сигналы сонара и замечает, как меняются картины на маяке. Работаю и над внутренними системами игр — от логики интерфейсов до сетевой синхронизации.',
    nav: 'Разделы портфолио', language: 'Язык', home: 'Портфолио', shaders: 'Шейдеры',
    experience: 'Опыт', education: 'Образование', projects: 'Закрытые проекты',
    viewLab: 'Посмотреть шейдеры', lab: 'Интерактивные шейдеры', parameters: 'Параметры',
    webgl: 'Для просмотра требуется WebGL.', reset: 'Сбросить', notes: 'Что даёт шейдерное решение',
    steam: 'Игра в Steam', sonar: 'Запустить сонар', painting: 'Рассмотреть картину',
    engineering: 'Инженерные решения',
    sonarTitle: 'Как сонар показывает источник до обнаружения',
    sonarText: 'Для экрана сонара важно разделить две вещи: где слышен сигнал и что именно его издаёт. Рябь показывает направление ещё до сканирования. Когда фронт импульса достигает контакта, появляется его силуэт. В интерактивном примере волны складываются на общей сетке рельефа. Попробуйте найти корабль по одной лишь ряби, а затем проверить догадку щелчком.',
    eyeTitle: 'Два состояния одной картины',
    eyeText: 'Для эффекта на маяке художнику достаточно подготовить обычный и изменённый варианты картины. Уровень паранормальности задаёт степень смешивания, поэтому переход можно замедлить или обратить в любой момент. Направление взгляда передаётся отдельно: зрачок смещается внутри глаза, а рама и остальная живопись сохраняют положение.',
    university: 'Казахстанско-Британский технический университет', degree: 'Информационные системы',
    enter: 'Войти', exit: 'Выйти', loginIntro: 'Введите логин и пароль, чтобы посмотреть закрытые проекты.',
    username: 'Логин', password: 'Пароль',
    invalid: 'Неверный логин или пароль.', unavailable: 'Вход временно недоступен. Попробуйте позже.',
    limited: 'Слишком много попыток входа. Попробуйте позже.',
  },
  en: {
    first: 'Artem', last: 'Gorbachev', role: 'Developer', lead: 'Lead Developer',
    description: 'Artem Gorbachev’s portfolio. Game projects, education and an interactive Unity shader lab.',
    bio: 'I develop games in Unity. In Static Dread, players use my shaders to read sonar signals and spot changes in the lighthouse paintings. I also work on the systems behind the games, from UI logic to network synchronization.',
    nav: 'Portfolio sections', language: 'Language', home: 'Portfolio', shaders: 'Shaders',
    experience: 'Experience', education: 'Education', projects: 'Private projects',
    viewLab: 'Explore the shaders', lab: 'Interactive shaders', parameters: 'Parameters',
    webgl: 'This preview requires WebGL.', reset: 'Reset', notes: 'How the shader works',
    steam: 'View on Steam', sonar: 'Try the sonar', painting: 'Explore the painting',
    engineering: 'Engineering notes',
    sonarTitle: 'How the sonar reveals a source before detection',
    sonarText: 'On the sonar screen you can tell where a sound is coming from before you can identify its source. Ripples show the direction before a scan. When the pulse reaches a contact, its silhouette appears. In the interactive demo, the waves add together on the same terrain grid. Try finding a ship from its ripples, then click to check your guess.',
    eyeTitle: 'Two states of one painting',
    eyeText: 'For the lighthouse effect, the artist only needs two versions of the painting: the original and the altered image. The paranormal activity level controls the blend, so the transition can slow down or reverse at any point. The gaze direction is supplied separately. The pupil moves within the eye while the frame and the rest of the painting stay in place.',
    university: 'Kazakh-British Technical University', degree: 'Information Systems',
    enter: 'Sign in', exit: 'Sign out', loginIntro: 'Enter your username and password to view the private projects.',
    username: 'Username', password: 'Password',
    invalid: 'Incorrect username or password.', unavailable: 'Sign-in is temporarily unavailable. Please try again later.',
    limited: 'Too many sign-in attempts. Please try again later.',
  },
  kk: {
    first: 'Артем', last: 'Горбачев', role: 'Әзірлеуші', lead: 'Жетекші әзірлеуші',
    description: 'Артем Горбачевтің портфолиосы. Ойын жобалары, білімі және Unity шейдерлерінің интерактивті зертханасы.',
    bio: 'Unity көмегімен ойын әзірлеймін. Static Dread ойынында ойыншы мен жасаған шейдерлердің көмегімен сонар сигналдарын оқып, маяктағы картиналардың қалай өзгеретінін байқайды. Ойынның ішкі жүйелерімен де жұмыс істеймін, соның ішінде интерфейс логикасы мен желі арқылы синхрондау бар.',
    nav: 'Портфолио бөлімдері', language: 'Тіл', home: 'Портфолио', shaders: 'Шейдерлер',
    experience: 'Тәжірибе', education: 'Білім', projects: 'Жабық жобалар',
    viewLab: 'Шейдерлерді көру', lab: 'Интерактивті шейдерлер', parameters: 'Параметрлер',
    webgl: 'Бұл көріністі ашу үшін WebGL қажет.', reset: 'Бастапқы күйге қайтару', notes: 'Шейдер қалай жұмыс істейді',
    steam: 'Steam-де көру', sonar: 'Сонарды іске қосу', painting: 'Картинаны қарау',
    engineering: 'Инженерлік шешімдер',
    sonarTitle: 'Сонар нысан табылғанға дейін дыбыс көзін қалай көрсетеді',
    sonarText: 'Сонар экранынан дыбыстың қай жақтан шыққанын оның көзін анықтамай тұрып білуге болады. Су түбінде көрінетін толқындар сканерлеуге дейін бағытты көрсетеді. Импульс нысанға жеткенде оның сұлбасы көрінеді. Интерактивті мысалда толқындар су түбі бедерінің ортақ торында қосылады. Кемені толқындарына қарап тауып көріңіз де, болжамыңызды тексеру үшін су түбін басыңыз.',
    eyeTitle: 'Бір картинаның екі күйі',
    eyeText: 'Маяктағы әсерді жасау үшін суретшіге картинаның бастапқы және өзгерген екі нұсқасын дайындау жеткілікті. Тылсым құбылыстың деңгейі екі кескіннің араласу үлесін анықтайды. Осылайша ауысуды кез келген сәтте баяулатуға немесе кері бұруға болады. Қарау бағыты бөлек беріледі. Қарашық көздің ішінде қозғалғанда жақтау мен картинаның қалған бөлігі орнында қалады.',
    university: 'Қазақстан-Британ техникалық университеті', degree: 'Ақпараттық жүйелер',
    enter: 'Кіру', exit: 'Шығу', loginIntro: 'Жабық жобаларды көру үшін логин мен құпиясөзіңізді енгізіңіз.',
    username: 'Логин', password: 'Құпиясөз',
    invalid: 'Логин немесе құпиясөз қате.', unavailable: 'Қазір кіру мүмкін емес. Кейінірек қайталап көріңіз.',
    limited: 'Кіру әрекеті тым көп жасалды. Кейінірек қайталап көріңіз.',
  },
};

const languages = [
  {code: 'en', label: 'EN', name: 'English'},
  {code: 'ru', label: 'RU', name: 'Русский'},
  {code: 'kk', label: 'ҚАЗ', name: 'Қазақша'},
];

const publicProjects = [
  {name: 'Static Dread: The Submarine', role: 'lead', steamId: '4042160', demo: 'sonar'},
  {name: 'Static Dread: The Lighthouse', role: 'role', steamId: '3298940', demo: 'painting'},
  {name: 'Drake Frontier', role: 'role', steamId: '1735880'},
];

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);
}

function page(lang, view, title, body, signedIn = false) {
  const t = copy[lang];
  const homeUrl = '/?lang=' + lang;
  const languageLinks = languages.map(({code, name, label}) =>
    `<a lang="${code}" hreflang="${code}" href="?lang=${code}" aria-label="${name}" title="${name}"${code === lang ? ' aria-current="true"' : ''}>${label}</a>`
  ).join('');
  let sections = `<a href="${homeUrl}">${t.home}</a>`;
  if (view === 'home') {
    sections = `<a href="#lab">${t.shaders}</a><a href="#experience">${t.experience}</a><a href="#education">${t.education}</a>`;
    if (signedIn) sections += `<a href="#private-projects">${t.projects}</a>`;
  }
  const account = signedIn
    ? `<form method="post" action="/logout?lang=${lang}"><button class="account-link" type="submit">${t.exit}</button></form>`
    : view === 'home' ? `<a class="account-link" href="/login?lang=${lang}">${t.enter}</a>` : '';

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#e9e7df">
<title>${title}</title>
${view === 'home' ? `<meta name="description" content="${t.description}">` : '<meta name="robots" content="noindex, nofollow">'}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/account.css">
${signedIn ? '<link rel="stylesheet" href="/private/lab.css">' : ''}
</head>
<body>
<header class="site-header">
  <a class="brand" href="${view === 'home' ? '#top' : homeUrl}">ofeerist<span>.dev</span></a>
  <nav class="section-nav" aria-label="${t.nav}">${sections}</nav>
  <div class="header-tools">
    <nav class="language-switch" aria-label="${t.language}">${languageLinks}</nav>
    ${account}
  </div>
</header>
<main id="top">${body}</main>
<footer><span>${t.first} ${t.last}</span><a href="https://solarsuit.games/">Solarsuit Games</a><a href="https://github.com/ofeerist">GitHub / ofeerist</a></footer>
${view === 'home' ? '<script type="module" src="/lab.js"></script>' : ''}
${signedIn ? '<script type="module" src="/private/lab.js"></script>' : ''}
</body></html>`;
}

function exhibits(t) {
  return `<section id="lab" aria-label="${t.lab}">
<template id="exhibit">
  <article>
    <div class="stage">
      <div class="copy"><p class="project"></p><h2></h2><p class="description"></p><p class="gesture-hint"></p></div>
      <div class="viewport"><canvas></canvas><p class="error" hidden>${t.webgl}</p></div>
    </div>
    <div class="inspector">
      <div class="tools"><h3>${t.parameters}</h3><div><button class="pause" type="button"></button><button class="reset" type="button">${t.reset}</button></div></div>
      <div class="controls"></div>
    </div>
    <details class="tech-notes"><summary>${t.notes}</summary><dl></dl></details>
  </article>
</template>
<div id="sonar"></div><div id="painting"></div>
</section>`;
}

function credits(t, cards) {
  return `<section id="experience" class="detail"><h2>${t.experience}</h2><div class="credits">${cards.join('')}</div></section>`;
}

function engineering(t, groups, id = 'engineering') {
  const paragraphs = groups.map(({project, notes}) =>
    `<p class="project">${escapeHtml(project)}</p>` + notes.map(([heading, text]) =>
      `<h3>${escapeHtml(heading)}</h3><p>${escapeHtml(text)}</p>`
    ).join('')
  ).join('');
  return `<section id="${id}" class="detail engineering"><h2>${t.engineering}</h2><div>${paragraphs}</div></section>`;
}

export function home(lang, privateContent = null) {
  const t = copy[lang];
  const cards = publicProjects.map(({name, role, steamId, demo}) => `<section>
    <p class="role">${t[role]}</p><h3>${name}</h3>
    <a href="https://store.steampowered.com/app/${steamId}/">${t.steam}</a>
    ${demo ? `<a href="#${demo}">${t[demo]}</a>` : ''}
  </section>`);
  const studies = [
    {project: publicProjects[0].name, notes: [[t.sonarTitle, t.sonarText]]},
    {project: publicProjects[1].name, notes: [[t.eyeTitle, t.eyeText]]},
  ];
  const body = `<section class="intro profile" aria-labelledby="profile-name">
    <div><p class="tag">${t.lead} · Unity</p><h1 id="profile-name">${t.first}<br>${t.last}</h1></div>
    <div><p class="bio">${t.bio}</p><a class="profile-link" href="#lab">${t.viewLab} <span aria-hidden="true">↓</span></a></div>
  </section>
  ${exhibits(t)}
  ${credits(t, cards)}
  ${engineering(t, studies)}
  <section id="education" class="detail"><h2>${t.education}</h2><div><h3>${t.university}</h3><p>${t.degree}</p></div></section>
  ${privateContent ? privateProjects(t, privateContent[lang]) : ''}`;
  return page(lang, 'home', `${t.first} ${t.last} — ${t.lead} · Unity`, body, Boolean(privateContent));
}

function privateProjects(t, content) {
  const cards = content.projects.map(({title, role, summary, links}) => `<section>
    ${role ? `<p class="role">${escapeHtml(role)}</p>` : ''}<h3>${escapeHtml(title)}</h3>
    <p>${escapeHtml(summary)}</p>
    ${(links || []).map(([anchor, label]) => `<a href="#${anchor === 'engineering' ? 'private-engineering' : escapeHtml(anchor)}">${escapeHtml(label)}</a>`).join(' ')}
  </section>`);
  return `<section id="private-projects" aria-labelledby="private-title">
    <div class="detail">
      <div><h2 id="private-title">${t.projects}</h2>
        <img class="portrait" src="/private/portrait.webp" width="256" height="256" loading="lazy" alt="${t.first} ${t.last}">
      </div>
      <div class="credits">${cards.join('')}</div>
    </div>
    <div id="highlight"></div>
    ${engineering(t, content.engineering, 'private-engineering')}
  </section>`;
}

export function login(lang, errorCode = '') {
  const t = copy[lang];
  const error = ['invalid', 'limited', 'unavailable'].includes(errorCode) ? t[errorCode] : '';
  const body = `<section class="access-page" aria-labelledby="login-title">
    <div class="access-copy"><h1 id="login-title">${t.projects}</h1><p>${t.loginIntro}</p></div>
    <form class="login-form" method="post" action="/login?lang=${lang}">
      <label for="username">${t.username}</label><input name="username" id="username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required>
      <label for="password">${t.password}</label><input name="password" id="password" type="password" autocomplete="current-password" required>
      ${error ? `<p class="login-error" role="alert">${error}</p>` : ''}
      <button type="submit">${t.enter}</button>
    </form>
  </section>`;
  return page(lang, 'login', `${t.enter} — ${t.first} ${t.last}`, body);
}
