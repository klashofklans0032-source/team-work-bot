
const OWNER_ID = 8818456398;
const WEBHOOK_URL = "https://team-work-bot.klashofklans0032.workers.dev";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Проверка работы Worker
    if (request.method === "GET" && url.pathname === "/") {
      return new Response("Team Work Bot is running 🦉");
    }

    // Страница настройки Webhook
    if (request.method === "GET" && url.pathname === "/setup") {
      return new Response(`
        <!DOCTYPE html>
        <html lang="ru">
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Team Work Setup</title>
        <body style="font-family:Arial;padding:25px">
          <h2>🦉 Team Work Bot</h2>
          <p>Введи ключ настройки Webhook:</p>
          <input id="key" type="password"
            placeholder="WEBHOOK_SETUP_KEY"
            style="padding:12px;width:90%">
          <br><br>
          <button onclick="setup()" style="padding:12px">
            Подключить Telegram
          </button>
          <pre id="result"></pre>
          <script>
            async function setup() {
              const key = document.getElementById("key").value;
              const result = document.getElementById("result");
              result.textContent = "Подключение...";
              try {
                const response = await fetch("/setup", {
                  method: "POST",
                  headers: {"Content-Type":"application/json"},
                  body: JSON.stringify({key})
                });
                result.textContent = await response.text();
              } catch(e) {
                result.textContent = "Ошибка подключения";
              }
            }
          </script>
        </body>
        </html>
      `, {
        headers: {"Content-Type": "text/html; charset=UTF-8"}
      });
    }

    // Установка Webhook
    if (request.method === "POST" && url.pathname === "/setup") {
      try {
        const data = await request.json();

        if (!env.WEBHOOK_SETUP_KEY || data.key !== env.WEBHOOK_SETUP_KEY) {
          return new Response("Неверный ключ настройки", {status: 403});
        }

        if (!/^[A-Za-z0-9_-]{1,256}$/.test(env.WEBHOOK_SETUP_KEY)) {
          return new Response(
            "Ключ должен содержать только латинские буквы, цифры, _ или -",
            {status: 400}
          );
        }

        const response = await fetch(
          `https://api.telegram.org/bot${env.BOT_TOKEN}/setWebhook`,
          {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
              url: WEBHOOK_URL,
              secret_token: env.WEBHOOK_SETUP_KEY,
              allowed_updates: ["message"]
            })
          }
        );

        const result = await response.json();

        return new Response(JSON.stringify(result, null, 2), {
          headers: {"Content-Type": "application/json"},
          status: response.ok ? 200 : 502
        });
      } catch (error) {
        return new Response("Ошибка настройки Webhook", {status: 500});
      }
    }

    // Telegram Webhook
    if (request.method !== "POST" || url.pathname !== "/") {
      return new Response("Not found", {status: 404});
    }

    if (!env.BOT_TOKEN || !env.WEBHOOK_SETUP_KEY) {
      return new Response("Missing secrets", {status: 500});
    }

    if (
      request.headers.get("X-Telegram-Bot-Api-Secret-Token") !==
      env.WEBHOOK_SETUP_KEY
    ) {
      return new Response("Unauthorized", {status: 401});
    }

    try {
      const update = await request.json();
      const message = update.message;

      if (!message?.text) {
        return new Response("OK");
      }

      const user = message.from;
      const chatId = message.chat.id;
      const command = message.text.split(" ")[0].split("@")[0];

      let reply = "";

      switch (command) {
        case "/start":
          reply =
            `Привет, ${user.first_name}! 🦉\n\n` +
            "Добро пожаловать в Team Work!\n\n" +
            "Выбери команду:\n" +
            "/register — регистрация\n" +
            "/profile — мой профиль\n" +
            "/help — помощь";
          break;

        case "/register":
          reply =
            "📝 Регистрация Team Work\n\n" +
            "Система анкетирования готовится.\n" +
            "Скоро здесь можно будет заполнить анкету воркера.";
          break;

        case "/profile":
          reply =
            "👤 Твой профиль Team Work\n\n" +
            `Имя: ${user.first_name}\n` +
            `Telegram ID: ${user.id}\n` +
            `Username: @${user.username || "не указан"}\n\n` +
            "Статус: не зарегистрирован";
          break;

        case "/help":
          reply =
            "🦉 Помощь Team Work\n\n" +
            "/start — главное меню\n" +
            "/register — регистрация\n" +
            "/profile — профиль";
          break;

        case "/admin":
          if (user.id !== OWNER_ID) {
            reply = "⛔ Нет доступа.";
          } else {
            reply =
              "⚙️ Панель владельца Team Work\n\n" +
              "Владелец: подтверждён\n" +
              "Telegram ID: " + OWNER_ID + "\n\n" +
              "Административные функции находятся в разработке.";
          }
          break;
      }

      if (reply) {
        await fetch(
          `https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`,
          {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
              chat_id: chatId,
              text: reply
            })
          }
        );
      }

      return new Response("OK");
    } catch (error) {
      return new Response("Internal error", {status: 500});
    }
  }
};
