# Артем Горбачев · Unity Developer

Статическая визитка и три интерактивные WebGL-адаптации. HTML, CSS и JavaScript из public/ раздаются напрямую.

## Запуск

Из корня репозитория запустите `python3 -m http.server 8000 --directory public` и откройте http://localhost:8000.

## Эффекты

- **SonarShader** использует параметры слоя дна Terrain_TerrainScanner.mat (SonarObject.shader), цвета глубины, плотность разведки, ширину фронта и уплотнение точек. Импульсы в демо автоматически повторяются с интервалом 5 секунд из Sonar.unity. Рельеф процедурный. Два контакта используют игровые профили, цвета TargetHighlight и записи двигателя и научного сонара. Для веба RMS-огибающие рассчитаны заранее с интервалом 0,5 с. Фронт движется со скоростью 10 единиц/с и затухает на дистанции 50 единиц по формуле ModelSoundSource.
- **Highlight** показывает SolarSuitHighlightCorners внутри окна батиметрической карты. Когда курсор покидает окно, SolarSuitHighlightArrow у края указывает на его положение. Цвет взят из upgradeCrystalHighlightColor.
- **Глаз маяка** смешивает рисунки 6 и Pic6. Параметры волн, линзы и шума взяты из Supporter1.mat. В веб-версии локальное смещение текстуры заставляет нарисованный зрачок следить за указателем на странице. Рамка и маска проёма спроецированы с модели Frame.6 и текстуры PropsTex.

## Cloudflare Workers

В GitHub откройте Settings → Secrets and variables → Actions. Добавьте два секрета репозитория:

- CLOUDFLARE_ACCOUNT_ID — ID целевого аккаунта.
- CLOUDFLARE_API_TOKEN — токен с правом Workers Scripts: Edit для этого аккаунта.

Workflow Deploy portfolio публикует public/ при push в main. Для первой публикации после добавления секретов запустите его вручную через Actions → Deploy portfolio → Run workflow. Адрес Worker появится в выводе Wrangler. Для ручного деплоя с локальной машины используйте `npx wrangler@4 deploy` после авторизации в нужном аккаунте.
