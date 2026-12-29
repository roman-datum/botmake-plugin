# Готовые рецепты (Telegram)

Перед созданием: `telegramBots_list` → botId. Перед публикацией: `telegramAutomations_validateDefinition`.
Тестовые автоматизации — с префиксом `ТЕСТ ·` в названии и уникальными ключевыми словами.

## Оплата через Lava Top (или любую платёжку)

Автоматизация «Оплата: клуб»:

```json
{
  "name": "Оплата: клуб",
  "botId": "<botId>",
  "triggers": [{ "type": "webhook", "matchType": "any", "keywords": [], "webhookToken": "<длинный случайный токен>" }],
  "actions": [
    { "type": "send_message", "message": "Оплата получена, добро пожаловать в клуб!", "delaySeconds": 0,
      "setTag": "pay:active", "removeTag": "pay:never",
      "markConversion": { "eventType": "purchase" } }
  ]
}
```

Скрипт платёжки после успешной оплаты:

```
POST https://instabot-api.vibe-coding.su/api/v1/triggerWebhook/<webhookToken>
{"chatId": "<Telegram ID покупателя>"}
```

Если у человека запущены дожимы — `telegramAutomations_cancelPending` или `skipIfUserHasTag: "pay:active"` на шагах дожима.

## Подписка закончилась

Та же схема, второй токен: `removeTag: "pay:active"`, `setTag: "pay:former"`, сообщение с предложением продлить.

## Метка по кнопке (квиз интересов)

```json
{
  "name": "Квиз интересов",
  "triggers": [{ "type": "command", "matchType": "command", "keywords": ["/quiz"] }],
  "actions": [
    { "key": "ask", "type": "send_message", "message": "Что вам интереснее?", "delaySeconds": 0,
      "buttons": [
        { "text": "Курсы", "nextStepKey": "courses" },
        { "text": "Вайбкодинг", "nextStepKey": "vibe" }
      ] },
    { "key": "courses", "type": "send_message", "message": "Подборка курсов…", "delaySeconds": 0, "setTag": "int:courses" },
    { "key": "vibe", "type": "send_message", "message": "Про вайбкодинг…", "delaySeconds": 0, "setTag": "int:vibecoding" }
  ]
}
```

Кнопка с `nextStepKey` ведёт на шаг этой же автоматизации (`callbackData` не нужен). Альтернатива — отдельная автоматизация на каждую кнопку: триггер `callback_query`, `matchType: "exact"`, `keywords: ["int_courses"]`, шаг с `setTag`.

## Дожим, который не трогает оплативших

```json
{ "type": "send_message", "message": "Осталось 3 места…", "delaySeconds": 86400, "skipIfUserHasTag": "pay:active" }
```

## Развилка по метке

```json
{ "key": "check", "type": "branch_by_tag", "message": "", "delaySeconds": 0,
  "conditionTag": "pay:active", "yesStepKey": "member_menu", "noStepKey": "offer" }
```
