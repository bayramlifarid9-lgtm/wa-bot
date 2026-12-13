const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  downloadMediaMessage,
  DisconnectReason
} = require("@whiskeysockets/baileys");
const { GoogleGenAI } = require("@google/genai");
const qrcode = require("qrcode-terminal");
const P = require("pino");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const RP_TEMPLATES = {
  "/обнять": "🤗 {кто} крепко обнял(а) {кому}!",
  "/поцеловать": "💋 {кто} нежно поцеловал(а) {кому}!",
  "/пожать_руку": "🤝 {кто} пожал(а) руку {кому}!",
  "/дать_пять": "✋ {кто} дал(а) пять {кому}!",
  "/поддержать": "💪 {кто} поддержал(а) {кому}!",
  "/дать_леща": "🐟 {кто} отвесил(а) звонкого леща {кому}!",
  "/кинуть_снежок": "❄️ {кто} кинул(а) снежок в {кому}!",
  "/угостить": "🍕 {кто} угостил(а) {кому}!",
  "/оценить": "⭐ {кто} оценил(а) {кому}!",
  "/вызвать_на_дуэль": "⚔️ {кто} вызвал(а) {кому} на дуэль!"
};

const REPLY_EXACT_TEMPLATES = {
  "+": "👍 {кто} поддерживает {кому}!"
};

const TRIGGER_COMMANDS = [
  "/hw",
  "/команды",
  ...Object.keys(RP_TEMPLATES),
  ...Object.keys(REPLY_EXACT_TEMPLATES)
];

function getNameOrNumber(jid = "", pushName = "") {
  if (pushName) return pushName;
  return jid.split("@")[0].split(":")[0] || "кто-то";
}

async function startBot() {
  console.log("Запуск WhatsApp-бота...");
  const { state, saveCreds } = await useMultiFileAuthState("./auth_session");
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    browser: ["Ubuntu", "Chrome", "20.0.04"],
    logger: P({ level: "silent" })
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log("Отсканируй этот QR в WhatsApp -> Связанные устройства:");
      qrcode.generate(qr, { small: true });
    }
    if (connection === "open") {
      console.log("WhatsApp успешно подключён!");
    }
    if (connection === "close") {
      const code = lastDisconnect?.error?.output?.statusCode;
      console.log("Соединение закрыто, код:", code);
      if (code !== DisconnectReason.loggedOut) {
        const delayMs = code === 405 ? 25000 : 5000;
        setTimeout(() => startBot(), delayMs);
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const msg = messages[0];
    if (!msg?.message) return;

    const chatId = msg.key.remoteJid;
    const text = (
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text ||
      msg.message.imageMessage?.caption ||
      ""
    ).trim();

    // Защита от зацикливания на собственных ответах бота
    if (text.startsWith("RP бот") || text.startsWith("Gemini")) return;

    const quoted = msg.message.extendedTextMessage?.contextInfo;
    const targetJid = quoted?.participant;

    // Реакция по reply без слэша (например, "+")
    if (targetJid && REPLY_EXACT_TEMPLATES[text]) {
      const senderJid = msg.key.participant || msg.key.remoteJid;
      const who = getNameOrNumber(senderJid, msg.pushName);
      const whom = getNameOrNumber(targetJid);
      const phrase = REPLY_EXACT_TEMPLATES[text]
        .replace("{кто}", who)
        .replace("{кому}", whom);

      await sock.sendMessage(chatId, { text: `RP бот\n${phrase}` });
      return;
    }

    const firstWord = text.split(/\s+/)[0].toLowerCase();

    // Бот спит на обычные сообщения и просыпается только на нужные команды
    if (!TRIGGER_COMMANDS.includes(firstWord)) return;

    if (firstWord === "/команды") {
      const list = [
        ...Object.keys(RP_TEMPLATES),
        ...Object.keys(REPLY_EXACT_TEMPLATES).map((k) => `${k} (в ответ)`),
        "/hw (с фото)"
      ].join("\n");
      await sock.sendMessage(chatId, { text: `RP бот\nДоступные команды:\n${list}` });
      return;
    }

    if (RP_TEMPLATES[firstWord]) {
      const senderJid = msg.key.participant || msg.key.remoteJid;
      const who = getNameOrNumber(senderJid, msg.pushName);
      const whom = targetJid ? getNameOrNumber(targetJid) : "всех в чате";
      const phrase = RP_TEMPLATES[firstWord]
        .replace("{кто}", who)
        .replace("{кому}", whom);

      await sock.sendMessage(chatId, { text: `RP бот\n${phrase}` });
      return;
    }

    if (firstWord === "/hw") {
      const hasDirectImage = Boolean(msg.message.imageMessage);
      const quotedImage = quoted?.quotedMessage?.imageMessage;

      if (!hasDirectImage && !quotedImage) {
        await sock.sendMessage(chatId, {
          text: "Gemini\nПрикрепи фото задания вместе с /hw или ответь командой на фото."
        });
        return;
      }

      const targetMsg = hasDirectImage
        ? msg
        : {
            key: {
              remoteJid: chatId,
              id: quoted.stanzaId,
              participant: quoted.participant
            },
            message: { imageMessage: quotedImage }
          };

      const buffer = await downloadMediaMessage(targetMsg, "buffer", {});
      const base64Image = buffer.toString("base64");

      const analysis = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image
            }
          },
          "Найди все задания на фото и напиши краткие и точные ответы по каждому номеру. Также укажи в конце: МЕСТО_ЕСТЬ или МЕСТА_НЕТ (хватает ли пустых полей рядом с заданиями, чтобы вписать ответы)."
        ]
      });

      const answerText = analysis.text || "Не удалось разобрать задания.";
      await sock.sendMessage(chatId, { text: `Gemini\n${answerText}` });
    }
  });
}

startBot();
