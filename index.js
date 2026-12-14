const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  downloadMediaMessage,
  DisconnectReason
} = require("@whiskeysockets/baileys");
const { GoogleGenAI } = require("@google/genai");
const fs = require("fs");
const P = require("pino");

const PHONE_NUMBER = "994502127603";
const MY_LID = "73448722317351";
const MY_DISPLAY_NAME = "Daydream";
const CACHE_FILE = "./names.json";
const CUSTOM_COMMANDS_FILE = "./custom_commands.json";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const BASE_RP_TEMPLATES = {
  "/пукнуть_в_лицо": "💨 {кто} нагло пукнул(а) в лицо {кому}!",
  "/ударить": "👊 {кто} мощно ударил(а) {кому}!",
  "/поддержать": "💪 {кто} крепко поддержал(а) {кому}!",
  "/обнять": "🤗 {кто} крепко обнял(а) {кому}!",
  "/поцеловать": "💋 {кто} нежно поцеловал(а) {кому}!",
  "/пожать_руку": "🤝 {кто} пожал(а) руку {кому}!",
  "/дать_пять": "✋ {кто} дал(а) пять {кому}!",
  "/дать_леща": "🐟 {кто} отвесил(а) звонкого леща {кому}!",
  "/кинуть_снежок": "❄️ {кто} кинул(а) снежок в {кому}!",
  "/угостить": "🍕 {кто} угостил(а) {кому}!",
  "/оценить": "⭐ {кто} оценил(а) {кому}!",
  "/вызвать_на_дуэль": "⚔️ {кто} вызвал(а) {кому} на дуэль!",
  "/пнуть": "🦵 {кто} легонько пнул(а) {кому}!",
  "/укусить": "🦷 {кто} кусьнул(а) {кому}!",
  "/погладить": "🐾 {кто} погладил(а) {кому} по голове!",
  "/защекотать": "🤣 {кто} защекотал(а) {кому}!",
  "/похвалить": "👏 {кто} громко похвалил(а) {кому}!",
  "/пожалеть": "🥺 {кто} пожалел(а) {кому}!",
  "/утешить": "🫂 {кто} тепло утешил(а) {кому}!",
  "/вдохновить": "✨ {кто} вдохновил(а) {кому}!",
  "/приободрить": "🔥 {кто} круто приободрил(а) {кому}!",
  "/поблагодарить": "🙏 {кто} от души поблагодарил(а) {кому}!",
  "/извиниться": "🙇 {кто} искренне извинился(ась) перед {кому}!",
  "/простить": "🕊️ {кто} великодушно простил(а) {кому}!",
  "/обидеться": "😒 {кто} драматично обиделся(ась) на {кому}!",
  "/помириться": "🌈 {кто} помирился(ась) с {кому}!",
  "/затроллить": "😈 {кто} жёстко затроллил(а) {кому}!",
  "/подколоть": "😏 {кто} метко подколол(а) {кому}!",
  "/посмеяться": "😂 {кто} от души посмеялся(ась) над {кому}!",
  "/удивиться": "😲 {кто} обалдел(а) от {кому}!",
  "/испугаться": "😱 {кто} испугался(ась) {кому}!",
  "/напугать": "👻 {кто} внезапно напугал(а) {кому}!",
  "/похитить": "🛸 {кто} тайно похитил(а) {кому}!",
  "/спасти": "🦸 {кто} героически спас(ла) {кому}!",
  "/вылечить": "💊 {кто} вылечил(а) {кому}!",
  "/отравить": "☠️ {кто} подсыпал(а) зелье {кому}!",
  "/напоить_чаем": "🍵 {кто} напоил(а) горячим чаем {кому}!",
  "/напоить_кофе": "☕ {кто} угостил(а) бодрым кофе {кому}!",
  "/накормить_бургером": "🍔 {кто} накормил(а) сочным бургером {кому}!",
  "/угостить_тортом": "🎂 {кто} угостил(а) сладким тортом {кому}!",
  "/угостить_мороженым": "🍨 {кто} протянул(а) мороженое {кому}!",
  "/поделиться_вкусняшкой": "🍬 {кто} поделился(ась) вкусняшкой с {кому}!",
  "/отобрать_еду": "🍔 {кто} нагло отобрал(а) еду у {кому}!",
  "/подарить_цветок": "🌹 {кто} подарил(а) красивый цветок {кому}!",
  "/подарить_коробку": "🎁 {кто} вручил(а) таинственную коробку {кому}!",
  "/подарить_медаль": "🏅 {кто} вручил(а) золотую медаль {кому}!",
  "/подарить_корону": "👑 {кто} надел(а) корону на {кому}!",
  "/скинуть_с_облака": "☁️ {кто} скинул(а) {кому} с облака!",
  "/подбросить_вверх": "🚀 {кто} подбросил(а) {кому} до небес!",
  "/завернуть_в_плед": "🧣 {кто} завернул(а) {кому} в тёплый плед!",
  "/облить_водой": "💦 {кто} окатил(а) водой {кому}!",
  "/кинуть_тапок": "🥿 {кто} метнул(а) тапок в {кому}!",
  "/кинуть_подушку": "🛋️ {кто} запустил(а) подушкой в {кому}!",
  "/кинуть_торт": "🥧 {кто} залепил(а) тортом в {кому}!",
  "/кинуть_банан": "🍌 {кто} кинул(а) банан {кому}!",
  "/кинуть_камень": "🪨 {кто} кинул(а) камушек в {кому}!",
  "/кинуть_молнию": "⚡ {кто} метнул(а) молнию в {кому}!",
  "/заморозить": "🧊 {кто} заморозил(а) {кому}!",
  "/поджечь": "🔥 {кто} слегка подпалил(а) {кому}!",
  "/телепортировать": "🌀 {кто} телепортировал(а) {кому}!",
  "/гипнотизировать": "🌀 {кто} загипнотизировал(а) {кому}!",
  "/заколдовать": "🪄 {кто} заколдовал(а) {кому}!",
  "/расколдовать": "✨ {кто} расколдовал(а) {кому}!",
  "/благословить": "🌟 {кто} благословил(а) {кому}!",
  "/проклясть": "🕯️ {кто} наложил(а) шуточное проклятие на {кому}!",
  "/позвать_на_бой": "🥊 {кто} позвал(а) {кому} на бой!",
  "/сдаться": "🏳️ {кто} поднял(а) белый флаг перед {кому}!",
  "/победить": "🏆 {кто} красиво победил(а) {кому}!",
  "/проиграть": "📉 {кто} уступил(а) {кому}!",
  "/посоревноваться": "🏁 {кто} устроил(а) гонку с {кому}!",
  "/сыграть_в_шахматы": "♟️ {кто} вызвал(а) {кому} на партию в шахматы!",
  "/сыграть_в_крестики": "❌ {кто} сыграл(а) в крестики-нолики с {кому}!",
  "/спеть_песню": "🎤 {кто} спел(а) песню для {кому}!",
  "/станцевать": "💃 {кто} зажигательно станцевал(а) для {кому}!",
  "/сделать_селфи": "📸 {кто} сделал(а) селфи с {кому}!",
  "/показать_язык": "😜 {кто} показал(а) язык {кому}!",
  "/подмигнуть": "😉 {кто} хитро подмигнул(а) {кому}!",
  "/улыбнуться": "😊 {кто} широко улыбнулся(ась) {кому}!",
  "/помахать": "👋 {кто} приветливо помахал(а) {кому}!",
  "/поклониться": "🙇 {кто} низко поклонился(ась) {кому}!",
  "/отдать_честь": "🫡 {кто} чётко отдал(а) честь {кому}!",
  "/постучать_в_дверь": "🚪 {кто} громко постучал(а) в дверь к {кому}!",
  "/позвонить_в_звонок": "🔔 {кто} нажал(а) на звонок у {кому}!",
  "/закрыть_глаза": "🙈 {кто} закрыл(а) глаза {кому}!",
  "/открыть_глаза": "👀 {кто} открыл(а) глаза {кому}!",
  "/поделиться_секретом": "🤫 {кто} шепнул(а) секрет {кому}!",
  "/раскрыть_тайну": "🕵️ {кто} раскрыл(а) тайну {кому}!",
  "/пожелать_удачи": "🍀 {кто} пожелал(а) удачи {кому}!",
  "/пожелать_спокойной_ночи": "🌙 {кто} пожелал(а) спокойной ночи {кому}!",
  "/пожелать_доброго_утра": "☀️ {кто} пожелал(а) доброго утра {кому}!",
  "/поздравить": "🎉 {кто} тепло поздравил(а) {кому}!",
  "/поаплодировать": "👏 {кто} бурно поаплодировал(а) {кому}!",
  "/осудить": "🧐 {кто} строго осудил(а) {кому}!",
  "/оправдать": "⚖️ {кто} полностью оправдал(а) {кому}!",
  "/допросить": "🔦 {кто} устроил(а) допрос {кому}!",
  "/арестовать": "🚔 {кто} шуточно арестовал(а) {кому}!",
  "/освободить": "🔓 {кто} освободил(а) {кому}!",
  "/построить_башню": "🧱 {кто} построил(а) башню рядом с {кому}!",
  "/сломать_игрушку": "🧸 {кто} случайно сломал(а) игрушку {кому}!",
  "/починить": "🛠️ {кто} всё починил(а) для {кому}!",
  "/зарядить": "🔋 {кто} зарядил(а) {кому} на 100%!",
  "/разрядить": "🪫 {кто} посадил(а) батарейку {кому}!",
  "/перезагрузить": "🔄 {кто} перезагрузил(а) {кому}!"
};

let RP_TEMPLATES = { ...BASE_RP_TEMPLATES };

const REPLY_EXACT_TEMPLATES = {
  "+": "👍 {кто} поддерживает {кому}!"
};

const nameCache = new Map();

function loadCustomCommands() {
  try {
    if (fs.existsSync(CUSTOM_COMMANDS_FILE)) {
      const saved = JSON.parse(fs.readFileSync(CUSTOM_COMMANDS_FILE, "utf8"));
      RP_TEMPLATES = { ...BASE_RP_TEMPLATES, ...saved };
    }
  } catch (_) {}
}

function saveCustomCommand(cmd, template) {
  let saved = {};
  try {
    if (fs.existsSync(CUSTOM_COMMANDS_FILE)) {
      saved = JSON.parse(fs.readFileSync(CUSTOM_COMMANDS_FILE, "utf8"));
    }
  } catch (_) {}
  saved[cmd] = template;
  RP_TEMPLATES[cmd] = template;
  try {
    fs.writeFileSync(CUSTOM_COMMANDS_FILE, JSON.stringify(saved, null, 2));
  } catch (_) {}
}

function deleteCustomCommand(cmd) {
  let saved = {};
  try {
    if (fs.existsSync(CUSTOM_COMMANDS_FILE)) {
      saved = JSON.parse(fs.readFileSync(CUSTOM_COMMANDS_FILE, "utf8"));
    }
  } catch (_) {}
  if (!saved[cmd]) return false;
  delete saved[cmd];
  delete RP_TEMPLATES[cmd];
  if (BASE_RP_TEMPLATES[cmd]) {
    RP_TEMPLATES[cmd] = BASE_RP_TEMPLATES[cmd];
  }
  try {
    fs.writeFileSync(CUSTOM_COMMANDS_FILE, JSON.stringify(saved, null, 2));
  } catch (_) {}
  return true;
}

function loadNameCache() {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const data = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
      for (const [k, v] of Object.entries(data)) {
        if (k && v && !isDigitsOnly(v)) nameCache.set(k, v);
      }
    }
  } catch (_) {}
}

function persistNameCache() {
  try {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(Object.fromEntries(nameCache), null, 2));
  } catch (_) {}
}

function isDigitsOnly(str = "") {
  const s = String(str).replace(/^@+/, "").trim();
  return !s || /^\d{4,}$/.test(s);
}

function cleanDisplayName(raw = "") {
  const cleaned = String(raw)
    .trim()
    .replace(/^~+\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned || isDigitsOnly(cleaned)) return "";
  return cleaned;
}

function extractAnyName(obj, fallbackPushName = "") {
  if (!obj && !fallbackPushName) return "";
  const candidates = [
    fallbackPushName,
    obj?.pushName,
    obj?.notify,
    obj?.verifiedName,
    obj?.verifiedBizName,
    obj?.username,
    obj?.name
  ];
  for (const item of candidates) {
    const valid = cleanDisplayName(item);
    if (valid) return valid;
  }
  return "";
}

function saveIdName(rawId, rawName) {
  if (!rawId || !rawName) return;
  const cleanId = String(rawId).split("@")[0].split(":")[0];
  const validName = cleanDisplayName(rawName);
  if (cleanId && cleanId !== PHONE_NUMBER && cleanId !== MY_LID && validName) {
    if (nameCache.get(cleanId) !== validName) {
      nameCache.set(cleanId, validName);
      persistNameCache();
    }
  }
}

function attachNameListeners(sock) {
  sock.ev.on("contacts.upsert", (contacts) => {
    for (const c of contacts || []) {
      const name = extractAnyName(c);
      saveIdName(c?.id, name);
      saveIdName(c?.lid, name);
      saveIdName(c?.phoneNumber, name);
    }
  });

  sock.ev.on("contacts.update", (updates) => {
    for (const u of updates || []) {
      const name = extractAnyName(u);
      saveIdName(u?.id, name);
      saveIdName(u?.lid, name);
      saveIdName(u?.phoneNumber, name);
    }
  });
}

function rememberNames(sock, msg) {
  const senderJid = msg?.key?.participant || msg?.key?.remoteJid;
  if (!msg?.key?.fromMe) {
    const senderName = extractAnyName(msg, msg?.pushName);
    saveIdName(senderJid, senderName);
    saveIdName(msg?.key?.participantAlt, senderName);
  }

  const quoted = msg?.message?.extendedTextMessage?.contextInfo;
  if (quoted?.participant) {
    const quotedName = extractAnyName(quoted);
    saveIdName(quoted.participant, quotedName);
    saveIdName(quoted?.participantAlt, quotedName);
  }

  if (sock?.contacts) {
    for (const [jid, c] of Object.entries(sock.contacts)) {
      const name = extractAnyName(c);
      saveIdName(jid, name);
      saveIdName(c?.lid, name);
      saveIdName(c?.phoneNumber, name);
    }
  }
}

function resolveDisplayName(sock, jid = "", pushName = "", fromMe = false, rawObj = null) {
  const cleanId = String(jid || "").split("@")[0].split(":")[0];
  if (fromMe || cleanId === PHONE_NUMBER || cleanId === MY_LID) {
    return MY_DISPLAY_NAME;
  }

  let name = extractAnyName(rawObj, pushName);
  if (name) {
    saveIdName(jid, name);
    return name;
  }

  if (cleanId && nameCache.has(cleanId)) {
    return nameCache.get(cleanId);
  }

  if (sock?.contacts) {
    for (const [cJid, c] of Object.entries(sock.contacts)) {
      const cClean = String(cJid).split("@")[0].split(":")[0];
      const cLid = c?.lid ? String(c.lid).split("@")[0].split(":")[0] : "";
      const cPhone = c?.phoneNumber ? String(c.phoneNumber).split("@")[0].split(":")[0] : "";
      if (cleanId && (cleanId === cClean || cleanId === cLid || cleanId === cPhone)) {
        name = extractAnyName(c);
        if (name) {
          saveIdName(jid, name);
          return name;
        }
      }
    }
  }

  return "этого человека";
}

function extractNameFromArgs(text = "") {
  const rest = text.replace(/^\/\S+\s*/, "").trim();
  if (!rest) return "";
  const cleaned = cleanDisplayName(rest.replace(/^@+/, ""));
  if (!cleaned || isDigitsOnly(cleaned)) return "";
  return cleaned;
}

async function getGroupMentions(sock, chatId) {
  if (!String(chatId).endsWith("@g.us")) {
    return { jids: [], labels: ["всех в чате"] };
  }
  try {
    const metadata = await sock.groupMetadata(chatId);
    const participants = metadata?.participants || [];
    const jids = [];
    const labels = [];

    for (const p of participants) {
      const pJid = p.id || p.lid;
      if (!pJid) continue;
      jids.push(pJid);
      labels.push(resolveDisplayName(sock, pJid, p.pushName || "", false, p));
    }

    return {
      jids,
      labels: labels.length ? labels : ["всех в чате"]
    };
  } catch (err) {
    console.log("Ошибка получения участников группы:", err?.message || err);
    return { jids: [], labels: ["всех в чате"] };
  }
}

function formatForWhatsApp(raw = "") {
  return String(raw)
    .replace(/\$\$/g, "")
    .replace(/\$/g, "")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "($1)/($2)")
    .replace(/\\times/g, "×")
    .replace(/\\cdot/g, "·")
    .replace(/\\left|\\right/g, "")
    .replace(/^#+\s*/gm, "")
    .replace(/\*+/g, "")
    .replace(/---/g, "")
    .trim();
}

function extractQuotedText(quoted) {
  const qm = quoted?.quotedMessage;
  if (!qm) return "";
  return (
    qm.conversation ||
    qm.extendedTextMessage?.text ||
    qm.imageMessage?.caption ||
    ""
  ).trim();
}

async function startBot() {
  loadNameCache();
  loadCustomCommands();
  console.log("Запуск WhatsApp-бота...");
  const { state, saveCreds } = await useMultiFileAuthState("./auth_session");
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    browser: ["Ubuntu", "Chrome", "20.0.04"],
    logger: P({ level: "silent" })
  });

  attachNameListeners(sock);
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

    rememberNames(sock, msg);

    const chatId = msg.key.remoteJid;
    const text = (
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text ||
      msg.message.imageMessage?.caption ||
      ""
    ).trim();

    if (!text || text.startsWith("RP бот") || text.startsWith("Gemini")) return;

    const quoted = msg.message.extendedTextMessage?.contextInfo;
    const targetJid = quoted?.participant;
    const mentionedJids = quoted?.mentionedJid || [];

    // Быстрый ответ "+" на сообщение
    if (targetJid && REPLY_EXACT_TEMPLATES[text]) {
      const senderJid = msg.key.participant || msg.key.remoteJid;
      const who = resolveDisplayName(sock, senderJid, msg.pushName, Boolean(msg.key.fromMe), msg);
      const whom = resolveDisplayName(sock, targetJid);
      const phrase = REPLY_EXACT_TEMPLATES[text]
        .replace("{кто}", who)
        .replace("{кому}", whom);

      await sock.sendMessage(chatId, { text: `RP бот\n${phrase}` });
      return;
    }

    // Реагируем только на сообщения со слешем "/"
    if (!text.startsWith("/")) return;

    const firstWord = text.split(/\s+/)[0].toLowerCase();

    // 1. Создание своей RP-команды прямо из WhatsApp
    // Пример: /добавить /дать_чаю 🍵 {кто} налил(а) чай {кому}!
    if (firstWord === "/добавить" || firstWord === "/новая_команда") {
      const match = text.match(/^\/\S+\s+(\/\S+)\s+(.+)$/s);
      if (!match) {
        await sock.sendMessage(chatId, {
          text:
            "RP бот\nКак создать команду:\n" +
            "/добавить /название_команды текст с {кто} и {кому}\n\n" +
            "Пример:\n/добавить /дать_чаю 🍵 {кто} налил(а) горячий чай {кому}!"
        });
        return;
      }

      const newCmd = match[1].toLowerCase();
      let template = match[2].trim();
      if (!template.includes("{кто}")) {
        template = `{кто} ${template}`;
      }
      if (!template.includes("{кому}")) {
        template = `${template} {кому}`;
      }

      saveCustomCommand(newCmd, template);
      await sock.sendMessage(chatId, {
        text: `RP бот\n✅ Команда ${newCmd} добавлена!\nШаблон: ${template}`
      });
      return;
    }

    // Удаление кастомной команды
    if (firstWord === "/удалить") {
      const targetCmd = text.split(/\s+/)[1]?.toLowerCase();
      if (!targetCmd || !targetCmd.startsWith("/")) {
        await sock.sendMessage(chatId, {
          text: "RP бот\nНапиши так: /удалить /название_команды"
        });
        return;
      }
      const ok = deleteCustomCommand(targetCmd);
      await sock.sendMessage(chatId, {
        text: ok
          ? `RP бот\n🗑️ Команда ${targetCmd} удалена.`
          : `RP бот\nКоманду ${targetCmd} нельзя удалить или она не в списке пользовательских.`
      });
      return;
    }

    // 2. Список команд
    if (firstWord === "/команды") {
      const rpKeys = Object.keys(RP_TEMPLATES);
      const list = [
        ...rpKeys.slice(0, 25),
        `...и ещё ${rpKeys.length - 25} RP-команд (всего ${rpKeys.length})`,
        "+ (в ответ)",
        "/всех",
        "/добавить /команда текст (создать свою)",
        "/hw (фото или текст по любому предмету, включая историю)",
        "/любой_твой_запрос — Gemini ответит сам!"
      ].join("\n");
      await sock.sendMessage(chatId, { text: `RP бот\nДоступные команды:\n${list}` });
      return;
    }

    // 3. Позвать всех
    if (firstWord === "/всех") {
      const group = await getGroupMentions(sock, chatId);
      await sock.sendMessage(chatId, {
        text: `RP бот\n📢 ${group.labels.join(", ")}`,
        mentions: group.jids
      });
      return;
    }

    // 4. Готовые и пользовательские RP-команды
    if (RP_TEMPLATES[firstWord]) {
      const senderJid = msg.key.participant || msg.key.remoteJid;
      const who = resolveDisplayName(sock, senderJid, msg.pushName, Boolean(msg.key.fromMe), msg);
      const argName = extractNameFromArgs(text);

      let whom = "всех в чате";
      if (targetJid) {
        whom = resolveDisplayName(sock, targetJid);
        if (whom === "этого человека" && argName) whom = argName;
      } else if (mentionedJids.length) {
        whom = resolveDisplayName(sock, mentionedJids[0]);
        if (whom === "этого человека" && argName) whom = argName;
      } else if (argName) {
        whom = argName;
      }

      const phrase = RP_TEMPLATES[firstWord]
        .replace(/\{кто\}/g, who)
        .replace(/\{кому\}/g, whom);

      await sock.sendMessage(chatId, { text: `RP бот\n${phrase}` });
      return;
    }

    // 5. Универсальная домашняя работа /hw (математика, история, пересказ и любые предметы)
    if (firstWord === "/hw") {
      try {
        if (!process.env.GEMINI_API_KEY) {
          await sock.sendMessage(chatId, {
            text: "Gemini\nНе задан ключ GEMINI_API_KEY в настройках Railway."
          });
          return;
        }

        const hasDirectImage = Boolean(msg.message.imageMessage);
        const quotedImage = quoted?.quotedMessage?.imageMessage;
        const userExtraText = text.replace(/^\/hw\s*/i, "").trim();
        const quotedText = extractQuotedText(quoted);
        const combinedText = [userExtraText, quotedText].filter(Boolean).join("\n\n");

        if (!hasDirectImage && !quotedImage && !combinedText) {
          await sock.sendMessage(chatId, {
            text:
              "Gemini\nПришли фото задания или текст после /hw (или ответь /hw на сообщение/фото).\n" +
              "Помогаю с историей (краткий пересказ, даты, ответы на вопросы), математикой и любыми другими предметами."
          });
          return;
        }

        const hwPrompt =
          "Ты умный школьный помощник по ВСЕМ предметам (история, математика, физика, биология, география, литература, языки и др.). " +
          "Если это история, литература или параграф из учебника — сделай понятный краткий пересказ по пунктам, выдели главные даты/события/имена и ответь на вопросы, если они есть. " +
          "Если это математика, физика, химия или тест — реши по шагам и напиши точные ответы по каждому номеру. " +
          "ВАЖНО: пиши обычным чистым текстом для WhatsApp — НЕ используй LaTeX, знаки $, $$, \\frac, \\times, решётки ### и звёздочки *. Дроби пиши как 3/2 или -1,5. " +
          (hasDirectImage || quotedImage
            ? "В конце укажи: МЕСТО_ЕСТЬ или МЕСТА_НЕТ (хватает ли пустых полей на фото, чтобы вписать ответы)."
            : "");

        const contents = [];

        if (hasDirectImage || quotedImage) {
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

          const mimeType =
            targetMsg.message?.imageMessage?.mimetype || "image/jpeg";
          const buffer = await downloadMediaMessage(targetMsg, "buffer", {});
          const base64Image = buffer.toString("base64");

          contents.push({
            inlineData: {
              mimeType,
              data: base64Image
            }
          });
        }

        contents.push(
          combinedText
            ? `${hwPrompt}\n\nЗадание от ученика:\n${combinedText}`
            : hwPrompt
        );

        const analysis = await ai.models.generateContent({
          model: "gemini-3.5-flash-lite",
          contents
        });

        const answerText =
          formatForWhatsApp(analysis.text) || "Не удалось разобрать задание.";
        await sock.sendMessage(chatId, { text: `Gemini\n${answerText}` });
      } catch (err) {
        console.log("Ошибка /hw:", err?.message || err);
        await sock.sendMessage(chatId, {
          text: `Gemini\nОшибка при разборе задания: ${err?.message || "неизвестная ошибка"}`
        });
      }
      return;
    }

    // 6. Гибкий (flexible) режим: любая другая команда со слешем "/" уходит напрямую в Gemini
    try {
      if (!process.env.GEMINI_API_KEY) {
        await sock.sendMessage(chatId, {
          text: "Gemini\nНе задан ключ GEMINI_API_KEY в настройках Railway."
        });
        return;
      }

      const senderJid = msg.key.participant || msg.key.remoteJid;
      const who = resolveDisplayName(sock, senderJid, msg.pushName, Boolean(msg.key.fromMe), msg);
      const whom = targetJid ? resolveDisplayName(sock, targetJid) : "";
      const quotedText = extractQuotedText(quoted);
      const cleanUserPrompt = text.replace(/^\/+/, "").replace(/_/g, " ").trim();

      const hasDirectImage = Boolean(msg.message.imageMessage);
      const quotedImage = quoted?.quotedMessage?.imageMessage;

      const flexPrompt =
        `Ты дружелюбный и остроумный AI-бот в групповом чате WhatsApp. Тебе написал участник по имени ${who}. ` +
        (whom ? `Он ответил на сообщение участника ${whom}. ` : "") +
        (quotedText ? `Текст сообщения, на которое ответили: "${quotedText}". ` : "") +
        `Выполни запрос или отреагируй на команду от себя: "${cleanUserPrompt}". ` +
        "Отвечай живо, кратко и понятно для чата WhatsApp, обычным текстом без Markdown-решёток ###, звёздочек * и знаков $.";

      const contents = [];
      if (hasDirectImage || quotedImage) {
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
        const mimeType =
          targetMsg.message?.imageMessage?.mimetype || "image/jpeg";
        const buffer = await downloadMediaMessage(targetMsg, "buffer", {});
        contents.push({
          inlineData: {
            mimeType,
            data: buffer.toString("base64")
          }
        });
      }
      contents.push(flexPrompt);

      const flexResponse = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents
      });

      const replyText =
        formatForWhatsApp(flexResponse.text) || "Хм, не придумал, что ответить.";
      await sock.sendMessage(chatId, { text: `Gemini\n${replyText}` });
    } catch (err) {
      console.log("Ошибка гибкой команды:", err?.message || err);
      await sock.sendMessage(chatId, {
        text: `Gemini\nНе получилось ответить: ${err?.message || "ошибка API"}`
      });
    }
  });
}

startBot();
