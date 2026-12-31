# BotMake Direct для Claude

Плагин подключает Claude к [BotMake Direct](https://direct.botmake.site): автоматизации, метки, диалоги и рассылки в Instagram и Telegram обычными словами. Нужен аккаунт BotMake с доступом к воркспейсу. API-ключ не нужен.

## Установка

**Приложение Claude или claude.ai**

1. Откройте Customize → Plugins.
2. Нажмите Add → Add marketplace → Add from a repository.
3. Введите `roman-datum/instabot-plugin`.
4. На вкладке Discover найдите `instabot` и нажмите Add.

**Claude Code**

```
/plugin marketplace add roman-datum/instabot-plugin
```

```
/plugin install instabot@instabot
```

Затем откройте `/mcp` → `instabot` → Authenticate.

При входе проверьте, что открыт сайт `direct.botmake.site`, и выберите воркспейсы, к которым даёте доступ. Отключить доступ можно в BotMake: «Настройки» → «MCP» → «Подключённые приложения».

## Обновление

В Claude Code: `/plugin` → Marketplaces → `instabot` → Update marketplace. Там же включается автообновление.

## Что внутри

- Адрес сервера BotMake. Без входа в аккаунт сервер ничего не отдаёт.
- `segments`: метки, сегменты и рассылки.
- `reel-share`: воронка по пересланному рилсу.

Плагин состоит из текстовых инструкций. В нём нет программ, хуков и ключей, на вашем компьютере он ничего не запускает. Это проверяет `check.mjs` при каждом изменении.

Нашли уязвимость? Сообщите закрыто: вкладка Security → Report a vulnerability.
