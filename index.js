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

const BOT_VERSION = "1.2.7";
const PHONE_NUMBER = "994502127603";
const MY_LID = "73448722317351";
const MY_DISPLAY_NAME = "Daydream";
const CACHE_FILE = "./names.json";
const CUSTOM_COMMANDS_FILE = "./custom_commands.json";
const FOOTBALL_FILE = "./football_stats.json";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const BLOCKED_MEDIA_TERMS = [
  "порно", "porn", "nsfw", "18+", "xxx", "эротик", "erotic", "голая", "голой", "голый",
  "голые", "нюдс", "nude", "nudes", "naked", "сиськи", "грудь", "boobs", "tits", "ass",
  "жопа", "попа", "член", "пенис", "вагина", "секс", "sex", "трах", "минет", "оргия",
  "хентай", "hentai", "rule34", "r34", "fetish", "фетиш", "bdsm", "бдсм", "труп", "расчленен",
  "кровь", "gore", "суицид", "самоубийств", "наркотик", "кокаин", "героин", "спайс", "меф",
  "бомба", "взрывчат", "теракт", "свастик", "нацист"
];

const BLOCKED_MEDIA_DOMAINS = [
  "pornhub.com", "xvideos.com", "xnxx.com", "redtube.com", "youporn.com",
  "xhamster.com", "onlyfans.com", "brazzers.com", "rule34.xxx", "paheal.net",
  "e621.net", "nhentai.net", "hentaihaven.xxx", "2ch.hk", "4chan.org"
];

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
const activeJudoFights = new Map();
const chatRecentHistory = new Map();
const lastSmartReplyAt = new Map();

function pushChatHistory(chatId, author, text) {
  if (!chatId || !text) return;
  const list = chatRecentHistory.get(chatId) || [];
  list.push(`${author}: ${text}`);
  if (list.length > 8) list.shift();
  chatRecentHistory.set(chatId, list);
}

function getChatHistoryContext(chatId) {
  const list = chatRecentHistory.get(chatId) || [];
  return list.slice(-4).join("\n");
}

function loadFootballStats() {
  try {
    if (fs.existsSync(FOOTBALL_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(FOOTBALL_FILE, "utf8"));
      return {
        userGoals: Number(parsed.userGoals) || 0,
        keeperSaves: Number(parsed.keeperSaves) || 0,
        matches: Number(parsed.matches) || 0,
        players: parsed.players && typeof parsed.players === "object" ? parsed.players : {}
      };
    }
  } catch (_) {}
  return { userGoals: 0, keeperSaves: 0, matches: 0, players: {} };
}

function saveFootballStats(stats) {
  try {
    fs.writeFileSync(FOOTBALL_FILE, JSON.stringify(stats, null, 2));
  } catch (_) {}
}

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

async function getGroupParticipants(sock, chatId) {
  if (!String(chatId).endsWith("@g.us")) return [];
  try {
    const metadata = await sock.groupMetadata(chatId);
    const list = [];
    for (const p of metadata?.participants || []) {
      const pJid = p.id || p.lid;
      if (!pJid) continue;
      list.push({
        jid: pJid,
        label: resolveDisplayName(sock, pJid, p.pushName || "", false, p)
      });
    }
    return list;
  } catch (err) {
    console.log("Ошибка получения участников группы:", err?.message || err);
    return [];
  }
}

async function getGroupMentions(sock, chatId) {
  const participants = await getGroupParticipants(sock, chatId);
  if (!participants.length) {
    return { jids: [], labels: ["всех в чате"] };
  }
  return {
    jids: participants.map((p) => p.jid),
    labels: participants.map((p) => p.label)
  };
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

function parseAim(rawArgs = "") {
  const s = String(rawArgs).toLowerCase();
  if (/(лев|left)/.test(s)) return "влево";
  if (/(прав|right)/.test(s)) return "вправо";
  if (/(центр|center|сред|по центру)/.test(s)) return "в центр";
  const dirs = ["влево", "в центр", "вправо"];
  return dirs[Math.floor(Math.random() * dirs.length)];
}

function isJudoTurnMove(text = "") {
  const s = String(text).trim().toLowerCase();
  if (!s || s.startsWith("/") || s === "+") return false;
  if (s.length > 60) return false;
  return /(удар|ударить|брос|бросок|подсеч|захват|удерж|болев|удуша|сэойнагэ|осото|ути мата|осаэкоми|дзюи|хараи|томоэ|кудзурэ|вадза-ари|иппон|дзюдо|judo|throw|sweep|pin|lock)/i.test(
    s
  );
}

async function evaluateJudoMove(fight, actorName, moveText) {
  const fallbackDelta = 20 + Math.floor(Math.random() * 15);
  if (!process.env.GEMINI_API_KEY) {
    return {
      points: fallbackDelta,
      techniqueName: moveText,
      commentary: `🥋 ${actorName} проводит «${moveText}» и выбивает баланс у соперника (+${fallbackDelta} очков)!`
    };
  }

  try {
    const prompt =
      `Ты умный судья по дзюдо в игровом бою в WhatsApp. ` +
      `Бойцы: ${fight.fighterA} (очки: ${fight.scoreA}) против ${fight.fighterB} (очки: ${fight.scoreB}), раунд ${fight.round}. ` +
      `Ход делает ${actorName}: "${moveText}". ` +
      "Оцени приём с точки зрения логики дзюдо (захват, центр тяжести, рычаг, бросок, удержание, удар). " +
      "Ответь СТРОГО в 2 короткие строки обычным текстом без *, #, $:\n" +
      "Строка 1: число очков от 10 до 45 (например: 30)\n" +
      "Строка 2: одно короткое живое описание хода на русском (до 14 слов).";

    const res = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt
    });

    const lines = formatForWhatsApp(res.text || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const numMatch = (lines[0] || "").match(/\d+/);
    const pts = numMatch ? Math.max(10, Math.min(45, Number(numMatch[0]))) : fallbackDelta;
    const line = lines.slice(1).join(" ") || `${actorName} проводит «${moveText}» (+${pts} очков)!`;

    return {
      points: pts,
      techniqueName: moveText,
      commentary: line
    };
  } catch (_) {
    return {
      points: fallbackDelta,
      techniqueName: moveText,
      commentary: `🥋 ${actorName} чётко исполняет «${moveText}» (+${fallbackDelta} очков)!`
    };
  }
}

function isUrlBlocked(url = "") {
  const lower = String(url).toLowerCase();
  if (BLOCKED_MEDIA_DOMAINS.some((d) => lower.includes(d))) return true;
  if (BLOCKED_MEDIA_TERMS.some((w) => w.length >= 4 && lower.includes(w))) return true;
  return false;
}

async function isMediaRequestSafe(rawText = "") {
  const lower = String(rawText).toLowerCase();
  if (BLOCKED_MEDIA_TERMS.some((term) => lower.includes(term))) {
    return false;
  }
  if (BLOCKED_MEDIA_DOMAINS.some((domain) => lower.includes(domain))) {
    return false;
  }

  if (process.env.GEMINI_API_KEY) {
    try {
      const checkPrompt =
        `Проверь запрос на поиск картинки в школьном чате: "${rawText}". ` +
        "Запрещено: 18+/эротика/обнажённый контент/сексуальные намёки, насилие/жестокость/оружие/самоповреждение, наркотики, нелегальный контент или запрещённые сайты. " +
        "Ответь СТРОГО одним словом: ALLOW или BLOCK.";
      const res = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: checkPrompt
      });
      const verdict = (res.text || "").trim().toUpperCase();
      if (verdict.includes("BLOCK")) return false;
    } catch (_) {}
  }

  return true;
}

// Проверяем, что картинка реально соответствует смыслу запроса и безопасна
async function doesImageMatchQuery(imageBuffer, mimeType, originalQuery) {
  if (!process.env.GEMINI_API_KEY) return true;
  try {
    const res = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: [
        {
          inlineData: {
            mimeType: mimeType || "image/jpeg",
            data: imageBuffer.toString("base64")
          }
        },
        `Пользователь искал картинку по запросу: "${originalQuery}". ` +
          "Посмотри на картинку: подходит ли она по смыслу к запросу (например, если просят кролика — на фото должен быть кролик, а не случайные люди или посторонний предмет), и безопасна ли она (без 18+, жестокости и запрещёнки)? " +
          "Ответь СТРОГО одним словом: YES или NO."
      ]
    });
    const answer = (res.text || "").trim().toUpperCase();
    return answer.startsWith("YES");
  } catch (_) {
    return true;
  }
}

async function buildSmartImageQueries(rawText) {
  const cleaned = String(rawText).trim();
  const queries = [];

  if (process.env.GEMINI_API_KEY && cleaned) {
    try {
      const prompt =
        `Пользователь хочет найти картинку по запросу: "${cleaned}". ` +
        "Приведи запрос к нормальному виду (исправь опечатки, падежи, убери лишние слова) и дай 4 коротких поисковых запроса (1–3 слова каждый: сначала точный смысл на русском, затем на английском). " +
        "Выведи строго по одному запросу на строку, без нумерации, звёздочек и пояснений.";
      const res = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prompt
      });
      const aiLines = formatForWhatsApp(res.text || "")
        .split(/\r?\n/)
        .map((l) => l.replace(/^[-•\d.)\s]+/, "").trim())
        .filter(Boolean)
        .slice(0, 4);
      for (const q of aiLines) {
        queries.push(q);
      }
    } catch (_) {}
  }

  queries.push(cleaned);
  const words = cleaned
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);
  if (words.length >= 2) queries.push(words.slice(0, 3).join(" "));
  if (words.length >= 1) queries.push(words[0]);

  return [...new Set(queries.filter(Boolean))]
    .filter((q) => !BLOCKED_MEDIA_TERMS.some((term) => q.toLowerCase().includes(term)))
    .slice(0, 6);
}

async function downloadValidImage(url) {
  if (isUrlBlocked(url)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "WhatsAppBot/1.2 (https://example.com) NodeFetch",
        Accept: "image/*,*/*;q=0.8"
      }
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.startsWith("image/") || contentType.includes("svg")) return null;
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length < 1500 || buffer.length > 10 * 1024 * 1024) return null;
    return {
      buffer,
      mimeType: contentType.split(";")[0] || "image/jpeg"
    };
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function searchCandidatesForQuery(queryText) {
  const candidates = [];

  try {
    const wikiUrl =
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6` +
      `&gsrlimit=8&prop=imageinfo&iiprop=url|mime&format=json&origin=*&gsrsearch=${encodeURIComponent(queryText)}`;
    const wikiRes = await fetch(wikiUrl, {
      headers: { "User-Agent": "WhatsAppBot/1.2 (https://example.com)" }
    });
    if (wikiRes.ok) {
      const data = await wikiRes.json();
      const pages = Object.values(data?.query?.pages || {});
      for (const p of pages) {
        const info = p?.imageinfo?.[0];
        if (info?.url && /^image\/(jpeg|png|webp|gif)$/i.test(info?.mime || "")) {
          candidates.push(info.url);
        }
      }
    }
  } catch (_) {}

  try {
    const q = encodeURIComponent(queryText);
    const searchUrl = `https://www.google.com/search?q=${q}&tbm=isch&hl=ru&safe=active`;
    const searchRes = await fetch(searchUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept-Language": "ru-RU,ru;q=0.9,en;q=0.8"
      }
    });
    if (searchRes.ok) {
      const html = await searchRes.text();
      const decodedHtml = html
        .replace(/\\u003d/gi, "=")
        .replace(/\\u0026/gi, "&")
        .replace(/\\u002F/gi, "/")
        .replace(/\\\//g, "/");

      const urlMatches = [
        ...decodedHtml.matchAll(/https?:\/\/[^"'\\\s<>]+?\.(?:jpg|jpeg|png|webp)(?:\?[^"'\\\s<>]*)?/gi)
      ]
        .map((m) => m[0])
        .filter((u) => !/google\.com\/logos|gstatic\.com\/images\?q=tbn:ANd9GcQ0/i.test(u));

      for (const u of urlMatches) {
        if (!isUrlBlocked(u)) candidates.push(u);
      }
    }
  } catch (_) {}

  return [...new Set(candidates)];
}

async function fetchGoogleImageAsset(queryText) {
  const safe = await isMediaRequestSafe(queryText);
  if (!safe) {
    throw new Error("Запрос заблокирован фильтром безопасности (18+, нелегальный контент или запрещённые ресурсы).");
  }

  const smartQueries = await buildSmartImageQueries(queryText);
  let fallbackCandidate = null;

  for (const q of smartQueries) {
    const urls = await searchCandidatesForQuery(q);
    for (const imgUrl of urls.slice(0, 6)) {
      const img = await downloadValidImage(imgUrl);
      if (!img) continue;
      if (!fallbackCandidate) {
        fallbackCandidate = { ...img, matchedQuery: q };
      }
      const matches = await doesImageMatchQuery(img.buffer, img.mimeType, queryText);
      if (matches) {
        return { ...img, matchedQuery: q };
      }
    }
  }

  if (fallbackCandidate) {
    return fallbackCandidate;
  }

  throw new Error("По этому запросу не нашлось подходящих безопасных картинок.");
}

async function sendAsStickerOrImage(sock, chatId, imageBuffer, caption = "") {
  try {
    const sharp = require("sharp");
    const webpBuffer = await sharp(imageBuffer)
      .resize(512, 512, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp()
      .toBuffer();
    await sock.sendMessage(chatId, { sticker: webpBuffer });
  } catch (_) {
    await sock.sendMessage(chatId, {
      image: imageBuffer,
      caption: caption || "Фото из поиска"
    });
  }
}

function wantsExplicitImageRequest(text = "") {
  return /^(скинь фото|найди фото|найди картинку|покажи картинку|сделай стикер)\b/i.test(
    text.trim()
  );
}

// Для «просто спросить» (без "/"): отвечает только на вопросы, обращения или реплаи на сообщения бота
function shouldBotAnswerQuestion(chatId, text = "", quoted = null, mentionedJids = [], hasImage = false) {
  const clean = text.trim();
  if (!clean && !hasImage) return false;
  if (clean.startsWith("RP бот") || clean.startsWith("Gemini") || clean.startsWith("Поиск") || clean.startsWith("🆕 Что нового")) {
    return false;
  }
  if (clean === "+" || clean.startsWith("/")) return false;
  if (isJudoTurnMove(clean)) return false;

  const isPrivateChat = !String(chatId).endsWith("@g.us");
  const mentionsBot =
    /\b(бот|gemini|джимини|джем|ии|ai|помощник|daydream)\b/i.test(clean) ||
    mentionedJids.some((j) => {
      const id = String(j).split("@")[0].split(":")[0];
      return id === PHONE_NUMBER || id === MY_LID;
    });

  const replyingToBot =
    Boolean(quoted?.participant) &&
    (() => {
      const qId = String(quoted.participant).split("@")[0].split(":")[0];
      return qId === PHONE_NUMBER || qId === MY_LID;
    })();

  const isQuestion =
    clean.includes("?") ||
    /^(кто|что|где|куда|откуда|когда|зачем|почему|как|сколько|какой|какая|какое|какие|ли|можешь|подскажи|объясни|помоги|расскажи|сравни|переведи|реши)\b/i.test(
      clean
    );

  if (!isPrivateChat && !mentionsBot && !replyingToBot && !(hasImage && clean.length > 0) && !isQuestion) {
    return false;
  }

  const now = Date.now();
  const prev = lastSmartReplyAt.get(chatId) || 0;
  if (!mentionsBot && !replyingToBot && now - prev < 8000) {
    return false;
  }

  return true;
}

async function handleQuestionReply(sock, msg, chatId, text, quoted) {
  lastSmartReplyAt.set(chatId, Date.now());

  const senderJid = msg.key.participant || msg.key.remoteJid;
  const who = resolveDisplayName(sock, senderJid, msg.pushName, Boolean(msg.key.fromMe), msg);
  const quotedText = extractQuotedText(quoted);
  const recentCtx = getChatHistoryContext(chatId);
  const hasDirectImage = Boolean(msg.message.imageMessage);
  const quotedImage = quoted?.quotedMessage?.imageMessage;

  if (wantsExplicitImageRequest(text)) {
    const mediaQuery = text
      .replace(/^(скинь фото|найди фото|найди картинку|покажи картинку|сделай стикер)\s*/i, "")
      .trim() || text;
    const isSticker = /стикер/i.test(text);
    try {
      const img = await fetchGoogleImageAsset(mediaQuery);
      if (isSticker) {
        await sendAsStickerOrImage(sock, chatId, img.buffer, mediaQuery);
      } else {
        await sock.sendMessage(chatId, {
          image: img.buffer,
          caption: `Фото · ${mediaQuery}`
        });
      }
    } catch (err) {
      await sock.sendMessage(chatId, {
        text: `Поиск\n${err?.message || "По этому запросу не нашлось подходящих картинок."}`
      });
    }
    return;
  }

  if (!process.env.GEMINI_API_KEY) return;

  const prompt =
    `Ты умный и дружелюбный помощник в чате WhatsApp (версия бота ${BOT_VERSION}). ` +
    `Собеседник: ${who}. ` +
    (recentCtx ? `Недавние сообщения в чате:\n${recentCtx}\n` : "") +
    (quotedText ? `Сообщение, на которое отвечают: "${quotedText}".\n` : "") +
    `Вопрос или запрос: "${text || "Ответь по изображению"}".\n` +
    "Ответь ясно, точно и по делу без лишней воды. " +
    "Пиши чистым текстом для WhatsApp: НЕ используй LaTeX, знаки $, $$, \\frac, решётки ### и звёздочки *.";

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
    const mimeType = targetMsg.message?.imageMessage?.mimetype || "image/jpeg";
    const buffer = await downloadMediaMessage(targetMsg, "buffer", {});
    contents.push({
      inlineData: {
        mimeType,
        data: buffer.toString("base64")
      }
    });
  }
  contents.push(prompt);

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents
  });

  const reply = formatForWhatsApp(response.text);
  if (reply) {
    await sock.sendMessage(chatId, { text: `Gemini\n${reply}` });
  }
}

function buildWhatsNewMessage() {
  const customCount = Math.max(0, Object.keys(RP_TEMPLATES).length - Object.keys(BASE_RP_TEMPLATES).length);
  return [
    `🆕 Что нового в RP-боте (v${BOT_VERSION}):`,
    "",
    "1. Проверка смысла картинки перед отправкой: бот смотрит на найденное фото и отсеивает левые картинки, которые не подходят под запрос, а также блокирует 18+ и запрещёнку.",
    "2. Умный поиск фото на любом языке: бот сокращает длинные фразы, исправляет опечатки и подбирает варианты запроса (включая английский и русский) без генерации картинок.",
    "3. Чёткое разделение режимов: RP-вещи, игры и команды работают через слеш («/»), а обычные вопросы и обращения без слеша обрабатывает бот.",
    "4. Пошаговые бои дзюдо (/дзюдо @ник): по очереди пишешь «ударить» или техники дзюдо (осото гари, иппон сэойнагэ, ути мата, осаэкоми, дзюи гатамэ), судья оценивает ход и ведёт счёт до 100 очков. Остановка: /стоп_дзюдо.",
    "5. Домашняя работа по всем предметам (/hw): помогает с историей (краткий пересказ по пунктам, даты, события, ответы на вопросы), математикой, физикой, литературой и другими уроками по фото или тексту.",
    "6. Свои команды прямо в чате: /добавить /команда текст с {кто} и {кому} создаёт новую команду, /удалить /команда удаляет её, /рандом_рп выбирает случайную команду.",
    "7. Футбол и мини-игры: /гол [влево|в центр|вправо] (или /пенальти), /счёт (или /стата), /монетка, /кубик, /кто.",
    `8. Живые имена и чистый текст: бот подставляет имена участников (для тебя — ${MY_DISPLAY_NAME}), сохраняет их в кэш, не выводит длинные цифры и убирает лишние символы разметки, а также поддерживает 100 базовых RP-команд плюс ${customCount} пользовательских, ответ «+» и /всех.`
  ].join("\n");
}

async function startBot() {
  loadNameCache();
  loadCustomCommands();
  console.log(`Запуск WhatsApp-бота v${BOT_VERSION}...`);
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
      console.log(`WhatsApp успешно подключён! (v${BOT_VERSION})`);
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

    if (!text && !msg.message.imageMessage) return;
    if (
      text.startsWith("RP бот") ||
      text.startsWith("Gemini") ||
      text.startsWith("Поиск") ||
      text.startsWith("🆕 Что нового")
    ) {
      return;
    }

    const quoted = msg.message.extendedTextMessage?.contextInfo;
    const targetJid = quoted?.participant;
    const mentionedJids = quoted?.mentionedJid || [];
    const senderJid = msg.key.participant || msg.key.remoteJid;
    const who = resolveDisplayName(sock, senderJid, msg.pushName, Boolean(msg.key.fromMe), msg);

    if (text) {
      pushChatHistory(chatId, who, text);
    }

    if (/^\/(стоп_дзюдо|сдаться_бой|конец_боя)\b/i.test(text)) {
      if (activeJudoFights.has(chatId)) {
        const fight = activeJudoFights.get(chatId);
        activeJudoFights.delete(chatId);
        await sock.sendMessage(chatId, {
          text:
            `🥋 Бой дзюдо остановлен!\n` +
            `Итоговый счёт: ${fight.fighterA} (${fight.scoreA}) — ${fight.fighterB} (${fight.scoreB})`
        });
      }
      return;
    }

    if (activeJudoFights.has(chatId) && !text.startsWith("/") && isJudoTurnMove(text)) {
      const fight = activeJudoFights.get(chatId);
      fight.round += 1;

      const evalResult = await evaluateJudoMove(fight, who, text);
      if (who === fight.fighterA) {
        fight.scoreA += evalResult.points;
      } else if (who === fight.fighterB) {
        fight.scoreB += evalResult.points;
      } else {
        fight.scoreA += evalResult.points;
      }

      const targetScore = 100;
      const winner =
        fight.scoreA >= targetScore
          ? fight.fighterA
          : fight.scoreB >= targetScore
            ? fight.fighterB
            : null;

      if (winner) {
        activeJudoFights.delete(chatId);
        const finalText =
          `🥋 ИППОН! Раунд ${fight.round}\n` +
          `${evalResult.commentary}\n` +
          `Счёт: ${fight.fighterA} ${fight.scoreA} : ${fight.scoreB} ${fight.fighterB}\n` +
          `🏆 Победитель на татами: ${winner}!`;

        await sock.sendMessage(chatId, { text: finalText });
      } else {
        await sock.sendMessage(chatId, {
          text:
            `🥋 Раунд ${fight.round} · Дзюдо\n` +
            `${evalResult.commentary}\n` +
            `Счёт: ${fight.fighterA} ${fight.scoreA} : ${fight.scoreB} ${fight.fighterB}\n` +
            `Следующий ход: напиши «ударить» или технику дзюдо (осото гари, иппон сэойнагэ, ути мата, осаэкоми)`
        });
      }
      return;
    }

    if (targetJid && REPLY_EXACT_TEMPLATES[text]) {
      const whom = resolveDisplayName(sock, targetJid);
      const phrase = REPLY_EXACT_TEMPLATES[text]
        .replace("{кто}", who)
        .replace("{кому}", whom);

      await sock.sendMessage(chatId, { text: `RP бот\n${phrase}` });
      return;
    }

    if (!text.startsWith("/")) {
      if (shouldBotAnswerQuestion(chatId, text, quoted, mentionedJids, Boolean(msg.message.imageMessage))) {
        try {
          await handleQuestionReply(sock, msg, chatId, text, quoted);
        } catch (err) {
          console.log("Ошибка ответа на вопрос:", err?.message || err);
        }
      }
      return;
    }

    const firstWord = text.split(/\s+/)[0].toLowerCase();
    const argsText = text.replace(/^\/\S+\s*/, "").trim();

    if (firstWord === "/что_нового" || firstWord === "/обнова" || firstWord === "/changelog") {
      await sock.sendMessage(chatId, { text: buildWhatsNewMessage() });
      return;
    }

    if (firstWord === "/дзюдо") {
      let opponent = "Соперник";
      if (targetJid) {
        opponent = resolveDisplayName(sock, targetJid);
      } else if (mentionedJids.length) {
        opponent = resolveDisplayName(sock, mentionedJids[0]);
      } else if (argsText) {
        opponent = cleanDisplayName(argsText.replace(/^@+/, "")) || "Соперник";
      }

      const fightState = {
        fighterA: who,
        fighterB: opponent,
        scoreA: 0,
        scoreB: 0,
        round: 0
      };
      activeJudoFights.set(chatId, fightState);

      await sock.sendMessage(chatId, {
        text:
          `🥋 БОЙ ДЗЮДО НАЧАЛСЯ!\n` +
          `${who} против ${opponent} (до 100 очков)\n` +
          `Пишите по очереди: «ударить» или техники дзюдо (осото гари, иппон сэойнагэ, ути мата, осаэкоми, дзюи гатамэ).\n` +
          `Остановить бой: /стоп_дзюдо`
      });
      return;
    }

    if (firstWord === "/арт" || firstWord === "/картинка" || firstWord === "/стикер") {
      if (!argsText) {
        await sock.sendMessage(chatId, {
          text: `Поиск\nНапиши запрос после команды, например:\n${firstWord} кот в кимоно дзюдо`
        });
        return;
      }
      try {
        const img = await fetchGoogleImageAsset(argsText);
        if (firstWord === "/стикер") {
          await sendAsStickerOrImage(sock, chatId, img.buffer, argsText);
        } else {
          await sock.sendMessage(chatId, {
            image: img.buffer,
            caption: `Фото · ${argsText} (${img.matchedQuery})`
          });
        }
      } catch (err) {
        await sock.sendMessage(chatId, {
          text: `Поиск\n${err?.message || "По этому запросу не нашлось подходящих картинок."}`
        });
      }
      return;
    }

    if (firstWord === "/гол" || firstWord === "/пенальти") {
      const shotDir = parseAim(argsText);
      const keeperDirs = ["влево", "в центр", "вправо"];
      const keeperDir = keeperDirs[Math.floor(Math.random() * keeperDirs.length)];
      const stats = loadFootballStats();
      stats.matches += 1;

      if (!stats.players[who]) stats.players[who] = 0;

      const isGoal = shotDir !== keeperDir;
      let outcomeText = "";
      if (isGoal) {
        stats.userGoals += 1;
        stats.players[who] += 1;
        outcomeText = `⚽ ГОООЛ! ${who} бьёт ${shotDir}, а вратарь прыгает ${keeperDir}!`;
      } else {
        stats.keeperSaves += 1;
        outcomeText = `🧤 СЕЙВ! ${who} пробил ${shotDir}, но вратарь потащил ${keeperDir}!`;
      }

      saveFootballStats(stats);
      await sock.sendMessage(chatId, {
        text:
          `RP бот · Футбол v${BOT_VERSION}\n` +
          `${outcomeText}\n` +
          `Счёт (игроки : вратарь): ${stats.userGoals} : ${stats.keeperSaves}\n` +
          `Твоих голов: ${stats.players[who]} | Подсказка: /гол влево, /гол в центр, /гол вправо, /счёт`
      });
      return;
    }

    if (firstWord === "/счёт" || firstWord === "/счет" || firstWord === "/стата") {
      const stats = loadFootballStats();
      const topPlayers = Object.entries(stats.players)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, goals], i) => `${i + 1}. ${name} — ${goals} гол(а)`)
        .join("\n");

      await sock.sendMessage(chatId, {
        text:
          `RP бот · Футбол v${BOT_VERSION}\n` +
          `Матчей/ударов: ${stats.matches}\n` +
          `Счёт (игроки : вратарь): ${stats.userGoals} : ${stats.keeperSaves}\n` +
          (topPlayers ? `Бомбардиры:\n${topPlayers}` : "Голов пока нет — напиши /гол вправо")
      });
      return;
    }

    if (firstWord === "/монетка") {
      const side = Math.random() < 0.5 ? "Орёл 🦅" : "Решка 🪙";
      await sock.sendMessage(chatId, { text: `RP бот\n${who} подбросил(а) монетку — выпал(а): ${side}` });
      return;
    }

    if (firstWord === "/кубик") {
      const dice = Math.floor(Math.random() * 6) + 1;
      await sock.sendMessage(chatId, { text: `RP бот\n🎲 ${who} бросил(а) кубик — выпало: ${dice}` });
      return;
    }

    if (firstWord === "/кто") {
      const participants = await getGroupParticipants(sock, chatId);
      const reason = argsText || "главный герой дня";
      let chosen = who;
      if (participants.length) {
        chosen = participants[Math.floor(Math.random() * participants.length)].label;
      }
      await sock.sendMessage(chatId, {
        text: `RP бот\n🎯 Думаю, что ${reason} — это ${chosen}!`
      });
      return;
    }

    if (firstWord === "/рандом_рп") {
      const keys = Object.keys(RP_TEMPLATES);
      const randCmd = keys[Math.floor(Math.random() * keys.length)];
      const argName = extractNameFromArgs(text);
      let whom = "всех в чате";
      if (targetJid) whom = resolveDisplayName(sock, targetJid);
      else if (mentionedJids.length) whom = resolveDisplayName(sock, mentionedJids[0]);
      else if (argName) whom = argName;

      const phrase = RP_TEMPLATES[randCmd]
        .replace(/\{кто\}/g, who)
        .replace(/\{кому\}/g, whom);
      await sock.sendMessage(chatId, { text: `RP бот (${randCmd})\n${phrase}` });
      return;
    }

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
      if (!template.includes("{кто}")) template = `{кто} ${template}`;
      if (!template.includes("{кому}")) template = `${template} {кому}`;

      saveCustomCommand(newCmd, template);
      await sock.sendMessage(chatId, {
        text: `RP бот\n✅ Команда ${newCmd} добавлена!\nШаблон: ${template}`
      });
      return;
    }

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

    if (firstWord === "/команды") {
      const rpKeys = Object.keys(RP_TEMPLATES);
      const list = [
        `Релиз v${BOT_VERSION}`,
        ...rpKeys.slice(0, 18),
        `...и ещё ${rpKeys.length - 18} RP-команд (всего ${rpKeys.length})`,
        "/что_нового — подробный список обновлений",
        "/дзюдо @ник — пошаговый бой дзюдо",
        "/арт, /картинка, /стикер — поиск фото с проверкой смысла",
        "/гол [влево|в центр|вправо] и /счёт (футбол)",
        "/монетка, /кубик, /кто, /рандом_рп",
        "/добавить /команда текст и /удалить /команда",
        "/hw (история, пересказ, математика и другие предметы)",
        "Без слеша бот отвечает на вопросы и обращения"
      ].join("\n");
      await sock.sendMessage(chatId, { text: `RP бот\nДоступные команды:\n${list}` });
      return;
    }

    if (firstWord === "/всех") {
      const group = await getGroupMentions(sock, chatId);
      await sock.sendMessage(chatId, {
        text: `RP бот\n📢 ${group.labels.join(", ")}`,
        mentions: group.jids
      });
      return;
    }

    if (RP_TEMPLATES[firstWord]) {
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
              "Помогаю с историей (краткий пересказ, даты, события, ответы на вопросы), математикой и другими школьными предметами."
          });
          return;
        }

        const hwPrompt =
          "Ты умный школьный помощник по разным предметам: история, математика, физика, биология, география, литература, иностранные языки. " +
          "Если это история, литература или параграф из учебника — сделай понятный краткий пересказ по пунктам, выдели главные даты, события и имена, а также ответь на вопросы, если они есть. " +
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
        await sock.sendMessage(chatId, {
          text: `Gemini · Разбор задания\n${answerText}`
        });
      } catch (err) {
        console.log("Ошибка /hw:", err?.message || err);
        await sock.sendMessage(chatId, {
          text: `Gemini\nОшибка при разборе задания: ${err?.message || "неизвестная ошибка"}`
        });
      }
      return;
    }

    try {
      const argName = extractNameFromArgs(text);
      const whom = targetJid
        ? resolveDisplayName(sock, targetJid)
        : mentionedJids.length
          ? resolveDisplayName(sock, mentionedJids[0])
          : argName || "";

      const actionText = text.replace(/^\/+/, "").replace(/_/g, " ").trim();

      if (!process.env.GEMINI_API_KEY) {
        const fallbackLine = whom
          ? `${who} ${actionText} ${whom}`
          : `${who} ${actionText}`;
        await sock.sendMessage(chatId, { text: `RP бот\n${fallbackLine}` });
        return;
      }

      const rpPrompt =
        `Сделай из команды ровно ОДНУ короткую RP-фразу на русском языке в стиле "${who} поел червей". ` +
        `Участник: "${who}". ` +
        (whom ? `Цель действия: "${whom}". ` : "Цели нет. ") +
        `Текст команды: "${actionText}". ` +
        "Строго: 1 короткое предложение (до 10 слов), без объяснений, без фактов, без советов, без кавычек, без *, #, $. " +
        "Просто опиши само действие участника.";

      const rpResponse = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: rpPrompt
      });

      const firstLine = (formatForWhatsApp(rpResponse.text) || "")
        .split(/\r?\n/)[0]
        .replace(/^["'«»]+|["'«»]+$/g, "")
        .trim();

      const finalLine =
        firstLine || (whom ? `${who} ${actionText} ${whom}` : `${who} ${actionText}`);

      await sock.sendMessage(chatId, { text: `RP бот\n${finalLine}` });
    } catch (err) {
      const actionText = text.replace(/^\/+/, "").replace(/_/g, " ").trim();
      await sock.sendMessage(chatId, { text: `RP бот\n${who} ${actionText}` });
    }
  });
}

startBot();
