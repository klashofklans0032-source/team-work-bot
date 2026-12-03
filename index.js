
const OWNER_ID = 8818456398;

export default {
  async fetch(request, env) {
    if (request.method === "GET") {
      return new Response("Team Work Bot is running 🦉");
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    if (!env.BOT_TOKEN) {
      return new Response("BOT_TOKEN is missing", { status: 500 });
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

        default:
          reply = "";
      }

      if (reply) {
        const response = await fetch(
          `https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              chat_id: chatId,
              text: reply
            })
          }
        );

        if (!response.ok) {
          return new Response("Telegram API error", { status: 502 });
        }
      }

      return new Response("OK");

    } catch (error) {
      return new Response("Internal error", { status: 500 });
    }
  }
};
