const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  downloadMediaMessage,
  DisconnectReason
} = require("@whiskeysockets/baileys");
const { GoogleGenAI } = require("@google/genai");
const P = require("pino");

const PHONE_NUMBER = "994502127603";
const MY_DISPLAY_NAME = "Farid";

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

function resolveDisplayName(sock, jid = "", pushName = "", fromMe = false) {
  const cleanId = jid.split("@")[0].split(":")[0];
  if (fromMe || cleanId === PHONE_NUMBER) return MY_DISPLAY_NAME;
  if (pushName) return pushName;

  const contact = sock?.contacts?.[jid] || sock?.contacts?.[`${cleanId}@s.whatsapp.net`];
  if (contact?.notify) return contact.notify;
  if (contact?.verifiedName) return contact.verifiedName;
  if (contact?.name) return contact.name;

  return cleanId || "кто-то";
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

  if (!sock.authState.creds.registered) {
    setTimeout(async () => {
      try {
        const cleanNumber = PHONE_NUMBER.replace(/\D/g, "");
        const code = await sock.requestPairingCode(cleanNumber);
        console.log("========================================");
        console.log("КОД ПРИВЯЗКИ WHATSAPP:", code);
        console.log("========================================");
      } catch (err) {
        console.log("Ошибка запроса кода привязки:", err?.message || err);
      }
    }, 3000);
  }

  sock.ev.on("connection.update", ({ connection, lastDisconnect }) => {
    if (connection === "open") {
      console.log("WhatsApp успешно подключён!");
    }
    if (connection === "close") {
      const code = lastDisconnect?.error?.output?.statusCode;
      console.log("Соединение закрыто, код:", code);
      if (code !== DisconnectReason.loggedOut && code !== 405) {
        setTimeout(() => startBot(), 10000);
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

    if (text.startsWith("RP бот") || text.startsWith("Gemini")) return;

    const quoted = msg.message.extendedTextMessage?.contextInfo;
    const targetJid = quoted?.participant;

    if (targetJid && REPLY_EXACT_TEMPLATES[text]) {
      const senderJid = msg.key.participant || msg.key.remoteJid;
      const who = resolveDisplayName(sock, senderJid, msg.pushName, Boolean(msg.key.fromMe));
      const whom = resolveDisplayName(sock, targetJid);
      const phrase = REPLY_EXACT_TEMPLATES[text]
        .replace("{кто}", who)
        .replace("{кому}", whom);

      await sock.sendMessage(chatId, { text: `RP бот\n${phrase}` });
      return;
    }

    const firstWord = text.split(/\s+/)[0].toLowerCase();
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
      const who = resolveDisplayName(sock, senderJid, msg.pushName, Boolean(msg.key.fromMe));
      const whom = targetJid ? resolveDisplayName(sock, targetJid) : "всех в чате";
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
