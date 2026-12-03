
import os
import sqlite3
from telegram import Update
from telegram.ext import (
    Application,
    CommandHandler,
    ContextTypes,
)

TOKEN = os.getenv("BOT_TOKEN")
OWNER_ID = 8818456398

if not TOKEN:
    raise RuntimeError("BOT_TOKEN is not configured")

db = sqlite3.connect("teamwork.db", check_same_thread=False)

db.execute("""
CREATE TABLE IF NOT EXISTS workers (
    user_id INTEGER PRIMARY KEY,
    username TEXT,
    status TEXT DEFAULT 'pending'
)
""")
db.commit()


async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    user = update.effective_user

    await update.message.reply_text(
        f"Привет, {user.first_name}!\n\n"
        "Добро пожаловать в Team Work 🦉\n\n"
        "Команды:\n"
        "/register — регистрация\n"
        "/profile — мой профиль\n"
        "/help — помощь"
    )


async def register(update: Update, context: ContextTypes.DEFAULT_TYPE):
    user = update.effective_user

    db.execute(
        "INSERT OR IGNORE INTO workers (user_id, username) VALUES (?, ?)",
        (user.id, user.username or "")
    )
    db.commit()

    await update.message.reply_text(
        "Заявка на регистрацию принята!\n"
        "Статус: ожидает подтверждения администратора."
    )


async def profile(update: Update, context: ContextTypes.DEFAULT_TYPE):
    user = update.effective_user

    worker = db.execute(
        "SELECT status FROM workers WHERE user_id = ?",
        (user.id,)
    ).fetchone()

    if worker:
        await update.message.reply_text(
            f"Твой Telegram ID: {user.id}\n"
            f"Статус: {worker[0]}"
        )
    else:
        await update.message.reply_text(
            "Ты ещё не зарегистрирован. Используй /register"
        )


async def workers(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if update.effective_user.id != OWNER_ID:
        return

    result = db.execute(
        "SELECT user_id, username, status FROM workers"
    ).fetchall()

    if not result:
        await update.message.reply_text("Пока нет зарегистрированных воркеров.")
        return

    message = "Список воркеров:\n\n"

    for worker in result:
        message += (
            f"ID: {worker[0]}\n"
            f"Username: @{worker[1] or 'не указан'}\n"
            f"Статус: {worker[2]}\n\n"
        )

    await update.message.reply_text(message)


async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(
        "Команды Team Work:\n"
        "/start — главное меню\n"
        "/register — регистрация\n"
        "/profile — профиль\n"
        "/help — помощь"
    )


def main():
    app = Application.builder().token(TOKEN).build()

    app.add_handler(CommandHandler("start", start))
    app.add_handler(CommandHandler("register", register))
    app.add_handler(CommandHandler("profile", profile))
    app.add_handler(CommandHandler("workers", workers))
    app.add_handler(CommandHandler("help", help_command))

    print("Team Work запущен!")
    app.run_polling()


if __name__ == "__main__":
    main()
