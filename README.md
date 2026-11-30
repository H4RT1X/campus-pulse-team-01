# CAMPUS PULSE

Веб-приложение афиши студенческих мероприятий. Гости просматривают опубликованные события, зарегистрированные пользователи создают мероприятия и записываются на них.

## Стек
HTML, CSS, JavaScript ES Modules, Vite, Supabase Auth, PostgreSQL, RLS, GitHub Actions, GitHub Pages.

## Требования
Node.js 20+, npm, аккаунт Supabase и GitHub.

## Установка и запуск
1. Распаковать проект.
2. Выполнить `npm install`.
3. Скопировать `.env.example` в `.env.local`.
4. Внести URL проекта Supabase и публичный publishable/anon key.
5. В Supabase SQL Editor выполнить `supabase/schema.sql`.
6. Затем выполнить `supabase/migrations/002_event_status.sql`.
7. Выполнить `npm run dev` и открыть адрес, который покажет Vite.

## Переменные окружения
`VITE_SUPABASE_URL` — Project URL из Supabase.
`VITE_SUPABASE_ANON_KEY` — публичный publishable/anon key. Service role key в браузере использовать запрещено.

## Основные функции
- Просмотр опубликованных мероприятий.
- Поиск по названию, фильтр по категории, сортировка и фильтр будущих событий.
- Регистрация, вход и выход через Supabase Auth.
- Создание, редактирование, удаление мероприятий.
- Статусы draft, published, cancelled.
- Запись и отмена записи.
- Защита таблиц средствами RLS и SQL-триггером.
- Подсчёт участников через безопасную функцию БД.

## Публикация GitHub Pages
1. Создать репозиторий `campus-pulse-team-XX`.
2. Отправить проект в ветку `main`.
3. В `vite.config.js` указать точное имя репозитория в `base`, если оно отличается от `campus-pulse`.
4. В GitHub открыть Settings → Pages и выбрать GitHub Actions.
5. В Supabase Authentication → URL Configuration добавить адрес GitHub Pages в Site URL / Redirect URLs.
6. Для production-сборки GitHub Actions нужны переменные `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY` как repository secrets/variables, а workflow нужно дополнить передачей их в шаг Build.

## Командная работа
Создать Issues по каталогу, Auth, CRUD событий, регистрациям, RLS, публикации и тестам. Работать в feature-ветках, оформлять Pull Request с описанием, ссылкой на Issue и инструкцией проверки. Не объединять PR до успешной сборки и review.

## Важные замечания по безопасности
- Не коммитить `.env.local`.
- Не помещать `service_role` или secret key в браузер, GitHub или клиентскую сборку.
- RLS должна оставаться включённой.
- Проверить из двух разных аккаунтов, что второй пользователь не может менять чужие события и записи.
- Выполнить SQL-файлы в указанном порядке: schema.sql, затем 002_event_status.sql.

## Известные ограничения
Для работы с реальными данными необходим настроенный проект Supabase. Подтверждение email может быть включено в настройках Supabase Auth. Счётчик участников вызывается через RPC-функцию; для этого интерфейс можно расширить отдельным вызовом `get_event_member_count`.
