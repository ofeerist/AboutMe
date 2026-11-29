# Артем Горбачев · Unity Developer

Статическая визитка и три интерактивные WebGL-адаптации. HTML, CSS и JavaScript из public/ раздаются напрямую.

## Запуск

Из корня репозитория запустите `python3 -m http.server 8000 --directory public` и откройте http://localhost:8000.

## Эффекты

- **SonarShader** использует параметры слоя дна Terrain_TerrainScanner.mat (SonarObject.shader), цвета глубины, плотность разведки, ширину фронта и уплотнение точек. Импульсы в демо автоматически повторяются с интервалом 5 секунд из Sonar.unity. Рельеф процедурный.
- **Highlight** использует размеры, поворот, дистанции и спрайты из LastPortRenderer.asset. Цвет взят из upgradeCrystalHighlightColor в HordeSimulation_Demo.asset. Кристалл и вода в демо процедурные.
- **Глаз маяка** смешивает рисунки 6 и Pic6. Параметры волн, линзы и шума взяты из Supporter1.mat. В веб-версии локальное смещение текстуры заставляет нарисованный зрачок следить за курсором или касанием.

## Cloudflare Workers

В GitHub откройте Settings → Secrets and variables → Actions. Добавьте два секрета репозитория:

- CLOUDFLARE_ACCOUNT_ID — ID целевого аккаунта.
- CLOUDFLARE_API_TOKEN — токен с правом Workers Scripts: Edit для этого аккаунта.

Workflow Deploy portfolio публикует public/ при push в main. Для первой публикации после добавления секретов запустите его вручную через Actions → Deploy portfolio → Run workflow. Адрес Worker появится в выводе Wrangler. Для ручного деплоя с локальной машины используйте `npx wrangler@4 deploy` после авторизации в нужном аккаунте.
