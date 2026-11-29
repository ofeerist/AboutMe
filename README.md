# Артем Горбачев · Unity Developer

Статическая визитка и три интерактивные WebGL-адаптации. HTML, CSS и JavaScript из public/ раздаются напрямую.

## Запуск

Из корня репозитория запустите `python3 -m http.server 8000 --directory public` и откройте http://localhost:8000.

## Эффекты

- **SonarShader** адаптирует импульс, плотность точек и затухающий след из Materials/Sonar/TerrainScanner.shader. Для веб-сцены рельеф создаётся процедурно.
- **Highlight** воспроизводит экранную рамку, масштаб по дистанции и краевой указатель SolarSuitHighlightPass на демонстрационной цели.
- **The Old One** переносит ImageDistortionWithEye с параметрами материала c_OldOne, оригинальными текстурами зрачка и контура. Курсор или касание задаёт направление взгляда. Паранормальность 0–100 управляет смешиванием эффекта, при нуле видно исходное полотно.

## Cloudflare Workers

В GitHub откройте Settings → Secrets and variables → Actions. Добавьте два секрета репозитория:

- CLOUDFLARE_ACCOUNT_ID — ID целевого аккаунта.
- CLOUDFLARE_API_TOKEN — токен с правом Workers Scripts: Edit для этого аккаунта.

Workflow Deploy portfolio публикует public/ при push в main. Для первой публикации после добавления секретов запустите его вручную через Actions → Deploy portfolio → Run workflow. Адрес Worker появится в выводе Wrangler. Для ручного деплоя с локальной машины используйте `npx wrangler@4 deploy` после авторизации в нужном аккаунте.
