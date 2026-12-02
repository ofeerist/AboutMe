export const sonarCopy={
  "ru": {
    "name": "SonarShader",
    "description": "Щёлкните по дну, чтобы послать импульс. Когда кольцо достигнет корабля, его силуэт и рамка появятся на 10 секунд. Пока корабль скрыт, его можно найти по ряби.",
    "hints": [
      "Щелчок по дну — импульс.",
      "Коснитесь дна, чтобы послать импульс."
    ],
    "notes": [
      [
        "Волна огибает рельеф",
        "Плоское кольцо поверх картинки сохранило бы форму круга даже на склоне. Здесь шейдер для каждой вершины сравнивает её трёхмерное расстояние до источника с радиусом волны. Один фронт пересекает склон и впадину на разной высоте: по отклику можно читать форму дна."
      ],
      [
        "Два контакта на одной сетке",
        "Игровая логика задаёт источник, возраст и амплитуду сигнала. GPU подсвечивает уже существующие точки дна для обоих энкаунтеров в одном вызове отрисовки рельефа. Не приходится создавать отдельное кольцо из объектов для каждого удара. В каждой точке складываются смещения от сканера и обоих кораблей. Встреча двух гребней даёт более высокий подъём, а впадина ослабляет встречный гребень."
      ],
      [
        "Ритм источника виден на дне",
        "В веб-демо у каждой записи есть огибающая громкости с шагом в полсекунды. Она управляет яркостью и плотностью точек на фронте. У двигателя получается почти непрерывная рябь, у научного сонара — отдельные сильные всплески. Ритм каждого источника читается по высоте гребней."
      ]
    ],
    "labels": {
      "speed": "Скорость импульса",
      "ringWidth": "Ширина кольца",
      "density": "Плотность точек",
      "lift": "Высота ряби",
      "patrol": "Сигнал катера, %",
      "research": "Сигнал научного судна, %"
    },
    "trigger": "Послать импульс сонара",
    "contacts": {
      "patrol": "Дружественный катер",
      "research": "Научное судно"
    }
  },
  "en": {
    "name": "SonarShader",
    "description": "Click the seabed to send a pulse. When the ring reaches a ship, its silhouette and frame appear for ten seconds. Follow the ripples to find a ship before it appears.",
    "hints": [
      "Click the seabed to send a pulse.",
      "Tap the seabed to send a pulse."
    ],
    "notes": [
      [
        "A wave that follows the terrain",
        "A flat ring laid over the image would stay circular even on a slope. Here the shader compares each vertex’s distance from the source in 3D with the wave radius. The same wavefront crosses slopes and hollows at different heights, revealing the shape of the seabed."
      ],
      [
        "Two contacts on one mesh",
        "The game supplies each signal’s origin, age and amplitude. The GPU lights up existing seabed points for both contacts in a single terrain draw call, without spawning a ring of objects for each pulse. At every point, the displacements from the scanner and both ships add together. Two crests produce a taller peak, while a trough weakens an incoming crest."
      ],
      [
        "Reading a source’s rhythm",
        "The web demo samples the volume envelope of each recording every half second. This controls the brightness and density of points along the wavefront. The engine produces almost continuous ripples, while the research sonar sends out distinct, strong bursts. The height of the crests reveals each source’s rhythm."
      ]
    ],
    "labels": {
      "speed": "Pulse speed",
      "ringWidth": "Ring width",
      "density": "Point density",
      "lift": "Ripple height",
      "patrol": "Patrol boat signal, %",
      "research": "Research vessel signal, %"
    },
    "trigger": "Send a sonar pulse",
    "contacts": {
      "patrol": "Friendly patrol boat",
      "research": "Research vessel"
    }
  },
  "kk": {
    "name": "SonarShader",
    "description": "Импульс жіберу үшін теңіз түбін шертіңіз. Толқын кемеге жеткенде, оның сұлбасы мен жақтауы он секундқа көрінеді. Кеме көрінбей тұрғанда оны толқын ізінен табуға болады.",
    "hints": [
      "Импульс жіберу үшін теңіз түбін шертіңіз.",
      "Импульс жіберу үшін теңіз түбін түртіңіз."
    ],
    "notes": [
      [
        "Толқын жер бедерімен таралады",
        "Суреттің бетіне салынған жазық сақина еңісте де дөңгелек күйінде қалар еді. Мұнда шейдер тордың әр төбесінен толқын көзіне дейінгі үш өлшемді қашықтықты толқын радиусымен салыстырады. Бір толқын шебі еңіс пен ойысты әртүрлі биіктікте кесіп өтеді. Осыдан теңіз түбінің пішіні байқалады."
      ],
      [
        "Бір тордағы екі нысан",
        "Ойын әр сигналдың шыққан жерін, басталғалы өткен уақытты және амплитудасын береді. Графикалық процессор екі нысанның сигналын түбіндегі дайын нүктелерді бір рет сызу арқылы көрсетеді. Әр импульске жеке нысандардан сақина құрудың қажеті жоқ. Әр нүктеде сканер мен екі кемеден келген ығысулар қосылады. Екі толқын өркеші түйіскенде биіктей түседі, ал ойысы қарсы келген өркешті бәсеңдетеді."
      ],
      [
        "Толқыннан сигнал ырғағын тану",
        "Веб-демода дыбыс жазбасының қаттылығы жарты секунд сайын өлшенеді. Ол толқын шебіндегі нүктелердің жарықтығы мен тығыздығын басқарады. Қозғалтқыш үздіксіз дерлік ұсақ толқын тудырады, ал зерттеу кемесінің сонары ара-арасында күшті сигнал жібереді. Өркештің биіктігінен әрқайсысының ырғағы байқалады."
      ]
    ],
    "labels": {
      "speed": "Импульс жылдамдығы",
      "ringWidth": "Сақина ені",
      "density": "Нүктелер тығыздығы",
      "lift": "Толқын биіктігі",
      "patrol": "Күзет қайығының сигналы, %",
      "research": "Зерттеу кемесінің сигналы, %"
    },
    "trigger": "Сонар импульсін жіберу",
    "contacts": {
      "patrol": "Одақтас күзет қайығы",
      "research": "Зерттеу кемесі"
    }
  }
};

export const paintingCopy={
  "ru": {
    "name": "Глаз маяка",
    "description": "Чем выше паранормальность, тем яснее проступает глаз в фонаре. Его взгляд следует за указателем по всей странице.",
    "hints": [
      "Двигайте курсором даже за пределами полотна, чтобы изменить направление взгляда.",
      "Коснитесь страницы и проведите пальцем: глаз повернётся вслед за касанием."
    ],
    "notes": [
      [
        "Два рисунка вместо серии кадров",
        "Материал смешивает обычный и изменённый маяк по непрерывному значению паранормальности. Для промежуточных состояний не нужны отдельные иллюстрации. Переход можно остановить или обратить в любой момент без скачка между кадрами."
      ],
      [
        "Зрачок остаётся частью живописи",
        "Шейдер смещает координаты выборки только вокруг нарисованного глаза. Одного вектора направления достаточно для взгляда в любую сторону. Так сохраняются мазки оригинала, а художнику не приходится готовить набор спрайтов для каждого направления."
      ],
      [
        "Линза, волны и маска в одном проходе",
        "В веб-версии фрагментный шейдер совмещает деформацию, смешивание рисунков и маску проёма. Для каждого эффекта не нужна отдельная полноэкранная копия изображения. Рама остаётся устойчивой даже на максимуме линзы, поэтому движение воспринимается как свойство полотна."
      ]
    ],
    "labels": {
      "level": "Паранормальность",
      "lens": "Сила искажения"
    }
  },
  "en": {
    "name": "The Lighthouse Eye",
    "description": "As paranormal activity rises, an eye emerges in the lantern. Its gaze follows your pointer anywhere on the page.",
    "hints": [
      "Move the pointer anywhere on the page to guide the eye.",
      "Touch and drag anywhere on the page to guide the eye."
    ],
    "notes": [
      [
        "Two paintings for a continuous transition",
        "The material blends the original and altered lighthouse paintings according to a continuous paranormal activity value. The artist only needs the two illustrations. The transition can stop or reverse at any point without jumping between frames."
      ],
      [
        "The pupil stays within the painting",
        "The shader shifts the texture coordinates only around the painted eye. A single direction vector lets it look anywhere. The original brushstrokes remain visible, and the artist can use the same image for every direction."
      ],
      [
        "Lens, waves and mask in one pass",
        "The web demo’s fragment shader distorts and blends the paintings and applies the frame opening mask in one pass. The effects share a single image without requiring separate full-screen copies. The frame stays steady even at full lens strength, so only the canvas appears to move."
      ]
    ],
    "labels": {
      "level": "Paranormal activity",
      "lens": "Distortion strength"
    }
  },
  "kk": {
    "name": "Маяктың көзі",
    "description": "Тылсым құбылыс күшейген сайын маяк шамынан көз анық көріне бастайды. Беттің қай жеріне апарсаңыз да, көз меңзерге қарайды.",
    "hints": [
      "Көздің бағытын өзгерту үшін меңзерді кенептің сыртында да жылжытуға болады.",
      "Бетті түртіп, саусағыңызды жылжытыңыз. Көз саусағыңызға қарайды."
    ],
    "notes": [
      [
        "Екі суреттің арасындағы біртіндеп ауысу",
        "Материал тылсым құбылыстың деңгейіне қарай маяктың кәдімгі және өзгерген суреттерін араластырады. Аралық күйлерге бөлек сурет қажет емес. Кез келген сәтте ауысуды тоқтатуға немесе кадрды секіртпей кері жүргізуге болады."
      ],
      [
        "Қарашық суреттің бір бөлігі болып қалады",
        "Шейдер текстураның координаталарын тек салынған көздің маңында жылжытады. Көзді кез келген жаққа бұруға бір бағыт векторы жеткілікті. Суретшінің қылқалам іздері сақталады, әр бағытқа жеке спрайт дайындаудың қажеті жоқ."
      ],
      [
        "Линза, толқын және маска бір өтімде",
        "Веб-нұсқада фрагменттік шейдер суретті бұрмалап, екі нұсқасын араластырады және жақтау ойығының маскасын бір өтімде қолданады. Әр әсерге кескіннің толық экрандық көшірмесі қажет емес. Бұрмалау ең жоғары деңгейде де жақтау қозғалмайды, тек кенеп қозғалғандай көрінеді."
      ]
    ],
    "labels": {
      "level": "Тылсым құбылыс деңгейі",
      "lens": "Бұрмалау күші"
    }
  }
};
