import makeWASocket, {
  useMultiFileAuthState,
  makeCacheableSignalKeyStore,
  DisconnectReason,
  delay,
  fetchLatestBaileysVersion,
  Browsers,
  downloadMediaMessage
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import pino from 'pino';
import fs from 'fs';
import path from 'path';
import http from 'http';
import { fileURLToPath } from 'url';
import express from 'express';
import { Server } from 'socket.io';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const BOT_NAME = '𝐋𝐄𝐕𝐈 𝐃𝐀𝐃𝐃𝐘 𝐖𝐏 𝐄𝐃𝐈𝐓𝐈𝐎𝐍 𝐕10';
const BOT_DISPLAY = '𝐋𝐄𝐕𝐈 𝐃𝐀𝐃𝐃𝐘 𝐖𝐏 𝐄𝐃𝐈𝐓𝐈𝐎𝐍 𝐕10';
const ENGINE_TAG = '𝐖𝐏-𝐄𝐃𝐈𝐓𝐈𝐎𝐍 𝐯10.0';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'LEVI';
const PORT = parseInt(process.env.PORT || '3000', 10);

const publicIndexPath = path.join(__dirname, 'public', 'index.html');
const rootIndexPath = path.join(__dirname, 'index.html');

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

const clock = () => new Date().toLocaleTimeString('en-GB', { hour12: false });

let botState = {
  status: 'Offline',
  connectedNumber: 'Not Connected'
};

function setBotState(status, connectedNumber) {
  botState = { status, connectedNumber };
  io.emit('status_update', botState);
}

const sysLog = (tag, msg) => {
  const line = `✦ [${clock()}] 〔${tag}〕 ${msg}`;
  console.log(line);
  io.emit('log', {
    type:
      tag === 'ERR' || tag === 'CRASH' || tag === 'STOP'
        ? 'error'
        : tag === 'LIVE' || tag === 'LINK' || tag === 'PAIR'
        ? 'success'
        : 'info',
    msg: line
  });
};

app.get('/', (req, res) => {
  if (fs.existsSync(publicIndexPath)) {
    return res.sendFile(publicIndexPath);
  }
  if (fs.existsSync(rootIndexPath)) {
    return res.sendFile(rootIndexPath);
  }
  res.status(404).send('index.html not found in public/ or root folder.');
});

app.get('/health', (req, res) => {
  res.status(200).json({ ok: true, status: botState.status });
});

process.on('uncaughtException', (err) => sysLog('CRASH', `Uncaught exception: ${err.message}`));
process.on('unhandledRejection', (reason) => sysLog('ALERT', `Unhandled rejection: ${reason}`));

const OWNER_FILE = 'owner.json';
const SUDO_FILE = 'sudo.json';
const PREFIX_FILE = 'prefix.json';
const FREEDOM_FILE = 'freedom_bots.json';
const GC_MOD_FILE = 'gc_mod_config.json';
const SESSION_DIR = process.env.SESSION_DIR || 'auth';
const AUTO_RESTART = true;
const BOTS_FILE = './data/bots.json';

const NIKA_TEXT_FILE = 'nikatext.json';
const XD_TEXT_FILE = 'xdtext.json';
const KID_TEXT_FILE = 'kidtext.json';
const XS_TEXT_FILE = 'xstext.json';
const NTE_TEXT_FILE = 'ntetext.json';
const CS_TEXT_FILE = 'cstext.json';
const TGS_TEXT_FILE = 'tgstext.json';
const TGS_EMOJI_FILE = 'tgsemoji.json';
const HAKI_TEXT_FILE = 'hakitext.json';
const HAKI_EMOJI_FILE = 'hakiemoji.json';
const SV_TEXT_FILE = 'svtext.json';
const SWIPE_TEXT_FILE = 'swipetext.json';
const GODNC_TEXT_FILE = 'godnc.json';
const GODNC2_TEXT_FILE = 'godnc2.json';
const GODNC3_TEXT_FILE = 'godnc3.json';
const GODNC4_TEXT_FILE = 'godnc4.json';
const GODNC5_TEXT_FILE = 'godnc5.json';
const ULTRADESC_TEXT_FILE = 'ultradesc.json';
const UNIQUESPM_TEXT_FILE = 'uniquespm.json';
const UNIQUESPM2_TEXT_FILE = 'uniquespm2.json';
const UNIQUESPM3_TEXT_FILE = 'uniquespm3.json';

const TYPING_DURATION_MS = 12000;
const DEFAULT_LOOP_DELAY_MS = 9000;
const HEAVY_LOOP_DELAY_MS = 12000;
const DEFAULT_PARK_DELAY_MS = 15000;
const MIN_SAFE_DELAY_MS = 5000;
const DEFAULT_PREFIX = '*';

function ensureDirs() {
  if (!fs.existsSync(SESSION_DIR)) fs.mkdirSync(SESSION_DIR, { recursive: true });
  if (!fs.existsSync('./data')) fs.mkdirSync('./data', { recursive: true });
  if (!fs.existsSync('./auth')) fs.mkdirSync('./auth', { recursive: true });
}

ensureDirs();

const normalizeNum = v => String(v || '').replace(/\D/g, '');
const jidKey = jid => String(jid || '').split('@')[0].split(':')[0];

const normalizeJid = v => {
  const raw = String(v || '').trim();
  if (!raw) return null;
  if (raw.includes('@s.whatsapp.net')) {
    const user = jidKey(raw);
    return user ? `${user}@s.whatsapp.net` : null;
  }
  if (raw.includes('@lid')) {
    const user = jidKey(raw);
    return user ? `${user}@lid` : null;
  }
  if (raw.includes('@g.us')) {
    const gcId = raw.split('@')[0].trim();
    return gcId ? `${gcId}@g.us` : null;
  }
  const digits = normalizeNum(raw);
  return digits.length >= 10 ? `${digits}@s.whatsapp.net` : null;
};

function loadJson(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch { return fallback; }
}
function saveJson(file, data) {
  try { fs.writeFileSync(file, JSON.stringify(data, null, 2)); } catch {}
}

function loadCurrentOwner() {
  return loadJson(OWNER_FILE, { owner: null }).owner || null;
}
function saveCurrentOwner(num) {
  saveJson(OWNER_FILE, { owner: num || null });
}
function loadSudo() {
  try {
    if (!fs.existsSync(SUDO_FILE)) return new Set();
    return new Set(JSON.parse(fs.readFileSync(SUDO_FILE, 'utf8')).map(String));
  } catch { return new Set(); }
}
function saveSudo(set) {
  saveJson(SUDO_FILE, [...set]);
}
function loadFreedomBots() {
  try {
    const arr = loadJson(FREEDOM_FILE, []);
    return new Set((Array.isArray(arr) ? arr : []).map(String));
  } catch { return new Set(); }
}
function saveFreedomBots(set) {
  saveJson(FREEDOM_FILE, [...set]);
}

let PREFIX = loadJson(PREFIX_FILE, { prefix: DEFAULT_PREFIX }).prefix || DEFAULT_PREFIX;
function savePrefix(p) {
  PREFIX = p;
  saveJson(PREFIX_FILE, { prefix: p });
}

let activeOwner = loadCurrentOwner();
let SUDO = loadSudo();
let FREEDOM_BOTS = loadFreedomBots();
const detainedUsers = new Set();
const recentCmds = new Map();

let gcModConfig = loadJson(GC_MOD_FILE, {});
function saveGcMod() {
  saveJson(GC_MOD_FILE, gcModConfig);
}
function getGroupMod(groupJid) {
  const cleanGc = normalizeJid(groupJid) || groupJid;
  if (!gcModConfig[cleanGc]) {
    gcModConfig[cleanGc] = {
      antilink: 'off',
      antiword: false,
      bannedWords: [],
      antispam: false,
      welcome: false,
      goodbye: false,
      warns: {}
    };
    saveGcMod();
  }
  return gcModConfig[cleanGc];
}

const spamTracker = new Map();

function isDuplicateEvent(key, windowMs = 1500) {
  const now = Date.now();
  const prev = recentCmds.get(key);
  recentCmds.set(key, now);
  return Boolean(prev && (now - prev) < windowMs);
}

const htrTargets = new Map();
const gcTargets = new Map();
const gcDelays = new Map();

const freshTaglines = [
  "✨ 𝐒𝐦𝐨𝐨𝐭𝐡, 𝐟𝐚𝐬𝐭, 𝐚𝐧𝐝 𝐮𝐧𝐬𝐭𝐨𝐩𝐩𝐚𝐛𝐥𝐞 𝐯𝐢𝐛𝐞𝐬.",
  "💎 𝐂𝐫𝐚𝐟𝐭𝐞𝐝 𝐟𝐨𝐫 𝐩𝐫𝐞𝐜𝐢𝐬𝐢𝐨𝐧 𝐚𝐧𝐝 𝐟𝐮𝐥𝐥 𝐜𝐨𝐧𝐭𝐫𝐨𝐥.",
  "🪩 𝐍𝐞𝐰 𝐠𝐞𝐧𝐞𝐫𝐚𝐭𝐢𝐨𝐧 𝐰𝐨𝐫𝐤𝐟𝐥𝐨𝐰 — 𝐳𝐞𝐫𝐨 𝐥𝐚𝐠.",
  "🌟 𝐂𝐥𝐞𝐚𝐧 𝐞𝐱𝐞𝐜𝐮𝐭𝐢𝐨𝐧, 𝐬𝐡𝐚𝐫𝐩 𝐫𝐞𝐬𝐮𝐥𝐭𝐬.",
  "🔮 𝐋𝐨𝐜𝐤𝐞𝐝 𝐢𝐧 𝐚𝐧𝐝 𝐫𝐞𝐚𝐝𝐲 𝐭𝐨 𝐫𝐨𝐥𝐥."
];

function getFreshTagline() {
  return freshTaglines[Math.floor(Math.random() * freshTaglines.length)];
}

function makeStartBanner(moduleName, info = '') {
  const activeCount = getAllActiveSocks().length;
  return `╔══════════════════════════════╗
║  🚀 *${BOT_DISPLAY}*  🚀  ║
╚══════════════════════════════╝
✨ *𝐌𝐨𝐝𝐮𝐥𝐞*  : \`${moduleName.toUpperCase()}\`
🟢 *𝐒𝐭𝐚𝐭𝐞*   : 𝐀𝐜𝐭𝐢𝐯𝐞 & 𝐑𝐮𝐧𝐧𝐢𝐧𝐠
🤖 *𝐁𝐨𝐭𝐬*    : *${activeCount} Online*${info ? `\n🎯 *𝐈𝐧𝐟𝐨*    : ${info}` : ''}
──────────────────────────────
${getFreshTagline()}`;
}

function makeStopBanner(moduleName) {
  return `╔══════════════════════════════╗
║  🛑 *${BOT_DISPLAY}*  🛑  ║
╚══════════════════════════════╝
✨ *𝐌𝐨𝐝𝐮𝐥𝐞*  : \`${moduleName.toUpperCase()}\`
🔴 *𝐒𝐭𝐚𝐭𝐞*   : 𝐒𝐭𝐨𝐩𝐩𝐞𝐝 𝐂𝐥𝐞𝐚𝐧𝐥𝐲
──────────────────────────────
${getFreshTagline()}`;
}

async function sendTargetGcNotice(sock, callerChat, targetChat, text) {
  if (!targetChat) return;
  try {
    if (String(targetChat).endsWith('@g.us')) {
      await sock.sendMessage(targetChat, { text });
    } else if (callerChat === targetChat) {
      await sock.sendMessage(callerChat, { text });
    }
  } catch (e) {
    sysLog('WARN', `GC notice failed for ${targetChat}: ${e.message}`);
  }
}

async function handleGroupWarning(sock, groupJid, targetJid, reason, autoKick = true) {
  const mod = getGroupMod(groupJid);
  const key = jidKey(targetJid);
  const cleanTarget = normalizeJid(targetJid) || targetJid;
  mod.warns[key] = (mod.warns[key] || 0) + 1;
  const count = mod.warns[key];
  saveGcMod();

  if (autoKick && count >= 3) {
    mod.warns[key] = 0;
    saveGcMod();
    try {
      await sock.groupParticipantsUpdate(groupJid, [cleanTarget], 'remove');
      await sock.sendMessage(groupJid, {
        text: `🚫 *𝐀𝐮𝐭𝐨-𝐊𝐢𝐜𝐤 𝐓𝐫𝐢𝐠𝐠𝐞𝐫𝐞𝐝*\n👤 *𝐔𝐬𝐞𝐫*   : @${key}\n📌 *𝐑𝐞𝐚𝐬𝐨𝐧* : ${reason} (3/3 Warnings)`,
        mentions: [cleanTarget]
      });
    } catch {}
    return;
  }

  await sock.sendMessage(groupJid, {
    text: `⚠️ *𝐆𝐫𝐨𝐮𝐩 𝐖𝐚𝐫𝐧𝐢𝐧𝐠*\n👤 *𝐔𝐬𝐞𝐫*   : @${key}\n📌 *𝐑𝐞𝐚𝐬𝐨𝐧* : ${reason}\n🔢 *𝐖𝐚𝐫𝐧𝐬*  : *${count}/3*`,
    mentions: [cleanTarget]
  });
}

// ====================== FIXED TEXT POOLS ======================
const defaultNikaTexts = [
  'J/-/^7 B/-/^7 |<3 P!113 73R! M^ |<! C/-/|_|7 /\/^M^|< 1^G^ |<3 (/-/(-)|=) |=)|_|/\/G^ ^j',
  'T3R! M^|<^ B/-/(-)5|=)^ (/-/(-)|=)|<3 ^^j M^! K/-/7M |<^R |=)|_|/\/G^ B3/-/3/\/ |<3 1(-)|=)3',
  'T3R! C/-/^|<|<! M^.|<3 G^/\/|=) 7(-)|=) (/-/|_||=)^! K^R|=)|_| R^/\/|=)! K3 P!113 B^7^',
  'T3R! B3/-/3/\/ |<! C/-/|_|7 M^R|<3 /\/^1! M^! F3|< |=)|_|/\/G R^/\/|=)!! K3 B^(/-/3',
  'R^/\/|=)! K3 /-/^(/-/3 ^P/\/3 ^|_||<^7 M^! B^^7 |<^R 73R! M^|<^ B/-/(-)5|=)^ (/-/(-)|=) |=)|_|',
  'T3R! M^ |<(-) /\/^/\/G^ B3(/-/ R(-)^|=) P3 (/-/(-)|=)|_|/\/G^ B3/-/3/\/ (/-/(-)|=) |<3 B^(/-/3 5^13',
  'C/-/^|<|<3 |<3 B^(/-/3 ^P/\/! A|_||<^7 M^! R3/-/ 73R^ M^|<^ (/-/|_|7^R|_| P(-)113',
  'T3R! M^ (/-/(-)|=)|<3 ^5M^/\/(-) M^! G/-/|_|M^ |=)|_|/\/G^ M^ |<3 1(-)|=)3 5^13',
  'T3R! B3/-/3/\/ |<3 B/-/(-)5X3 M^! H^7/-/ |=)^1|<3 5^B /\/!|<^1 |=)|_|/\/G^ B^/-/^R',
  'T3R! R^/\/|=)! M^ |<3 G^/\/|=) M^! L(-)|=)3 |=)^1|<3 R^|</-/ |=)|_| 7(-)/-/ F73G^ /\//-/^! N^ 73R! M^|<^ B/-/(-)5|=)^ 5^13',
  'R^/\/|=)! K3 P!113 B^/-/^R ^j^ 73R! M^ G^/\/|=) |</-/(-)(-) R^/-/! H^! S^1! K|_|77! K! B^(/-/!',
  'T3R! B^/-/^/\/ |<^ B/-/(-)5|=)^ (/-/(-)|=)|<3 5^B /\/^(/-/3/\/G3 |<! T3R! M^ (/-/|_||=)|<3 M^R GY! H^/-/^',
  '73R! B3/-/3/\/ |<(-) (/-/9|=)|<3  ^^j 5^B M^R  |=)^13/\/G3 R^/\/|=)! K3 P!113 B^/-/^R ^j^B',
  'T3R! B3/-/3/\/ |<(-) (/-/(-)|=)|<3 7/-/33|< |<^R |=)|_|/\/G^ B3/-/3/\/ (/-/(-)|=)|<3 |<3 B^(/-/3',
  'T3R! B3/-/3/\/ |<3 B^|=)3 B^|=)3 |=)|_||=)|_| P! J^|_|/\/G^BR^/\/|=)! K3 B^(/-/3B',
  'T3R! B3/-/3/\/ (/-/(-)|=) M^|<3 |=)|_||=)|_| |=)^B^ |<3 B/-/^G jY3G^ Y3 13\_/! A^j',
  'T3R! M^ (/-/|_||=) (/-/|_||=) |<3 /\j33 R^/-/! H^^! N^ ^j|<^1 R^/\/|=)! K3 B^(/-/3 B474 j/-/^7 |<3 P!113',
  'G^/\/|=)|_| G|_|1^M |<3 B^(/-/3 73R! M^ M3R^ 1(-)|=)^ |<^ G|_|1^M! K^R7! H^! R^/\/|=)! K3 B^(G3 M^|<! C/-/|_|7 73R!',
  'T3R! B3/-/3/\/ |<(-) (/-/(-)|=)|<3 7/-/33|< |<^R |=)|_|/\/G^ B3/-/3/\/ (/-/(-)|=)|<3 |<3 B^(/-/3',
  'T3R! B3/-/3/\/ |<3 B^|=)3 B^|=)3 |=)|_||=)|_| P! J^|_|/\/G^BR^/\/|=)! K3 B^(/-/3B'
];

const defaultXdTexts = [
  '`LEVI DADDY HERE` TERI MAKA BHOSDA',
  '`LEVI DADDY` RAND KE BACHE',
  '`LEVI DADDY` TERI MAA KI CHUT',
  '`LEVI DADDY` MADARCHOD KE BACCHE',
  '`LEVI DADDY` TERI BEHEN KO CHODU',
  '`LEVI DADDY` RANDI KE BACCHE',
  '`LEVI DADDY` TERI MAA KA BHOSDA',
  '`LEVI DADDY` CHUTIYE KE BACCHE',
  '`LEVI DADDY` TERI MAA RANDI',
  '`LEVI DADDY` BEHENCHOD',
  '`LEVI DADDY` TERI MAA KI CHOOT',
  '`LEVI DADDY` RANDI KA BACCHA',
  '`LEVI DADDY` TERI BEHEN RANDI',
  '`LEVI DADDY` MADARCHOD',
  '`LEVI DADDY` TERI MAA KO CHODU',
  '`LEVI DADDY` BHOSDIKE',
  '`LEVI DADDY` TERI MAA KA PHUDANA',
  '`LEVI DADDY` RANDI KE DIN',
  '`LEVI DADDY` TERI BEHEN KI CHUT',
  '`LEVI DADDY` CHUTMARIKE'
];

const defaultKidTexts = [
  'LEVI DADDY : Mental health matters 🧠',
  'LEVI DADDY watching you 👁️',
  'LEVI DADDY is here kiddo',
  'LEVI DADDY says stay strong',
  'LEVI DADDY protecting you',
  'LEVI DADDY : Take care kid',
  'LEVI DADDY is always watching',
  'LEVI DADDY : Be careful',
  'LEVI DADDY loves kids',
  'LEVI DADDY : Stay safe',
  'LEVI DADDY is your guardian',
  'LEVI DADDY : Don\'t cry',
  'LEVI DADDY is here for you',
  'LEVI DADDY : Smile kid',
  'LEVI DADDY protects everyone',
  'LEVI DADDY : You are safe',
  'LEVI DADDY is watching over',
  'LEVI DADDY : Keep smiling',
  'LEVI DADDY cares for you',
  'LEVI DADDY : Always here'
];

const defaultSvTexts = [
  'RANDI KE BACHE TERI MA SLIDE KARKE CHODEGA ABH TERA YE BAAP KAR SLIDE BAAP KO',
  'KYA HUA TERI MA KI MOTI GAND KYU FAT RAHI HAI JHAT KE PILLE',
  'TERI MAKE CHUT KA DUM KHTM HO GAYA KYA RANDI KE PILLE KAR SLIDE MA KE LUND',
  'SLOW TYPE KAREGA ABH RANDI KE BACHE CHUP CHAP MA CHUDA JALDI JALDI',
  'TERI MAA KE GAND FAT RAHI HAI KYA ABH SLIDE KARNE SE RANDI KE PILLE KAR SLIDE',
  'TERI MA KO CHODKE 14 AAL JAIL JAUNGA RANDI KE BACHE',
  'TERI MAA KE DUDU DABA KE BHAG JAUNGA AJ MA KE LUND',
  'TERI MA KO NALI MAI FEK DUNGA KATKE BEHEN CHODKE LADKE',
  'JHAT BHAR KE TATTE BADA HOJA CHAL FIR ANA APNE ES BAAP KI BARABARI KARNE RANDI KE PILLE',
  'DEKH RANDI KE BACHE TERE MAA KE DUDU CHOTE PAD RAHE MERE HANDS KE ANDAR HAHA',
  'CHOTE TATTE APNE ES BAAP KA LUND APNI MA KO IZZAT SE DE A RANDI KE PILLE',
  'TERI MA KE DUDU DABA KE MARUNGA AAJ DARD HOGA US RANDI KO BOHOT',
  'TERI MAA KE CHUT KE ANDAR SE MERA LUND DEKHTE HE PANI AGYA SALE DEKH JHATU TATTE',
  'TERI MA BAS LUND KE NICHE ANA JANTI HAI US RANDI KO LUND KE NICHE HE RAKH MA KE LODE',
  'TERI MA KE GAND ETNA MARA DEKH BLACK HOAL BAN GAYA BEHEN CHOD KE BACHE',
  'TERI MAA KE CHUCHE CHUSUNGA TOH MAI TERI RANDI MAKA PATI BANUNGA YA BETA?',
  'TERI MAA KE CHUT KE ANDAR ETNA GARMI KAHASE ATA HAI RANDI KE BACHE',
  'TERI MA KO MERE LUND KI RANI BANA KE CHODUNGA DIN RAAT AAJ MAI',
  'TERI MA KI GILI PUSSY MERA DICK PE RAKH DE MUJHE GILE CHUT KI NEED HAI AJ',
  'TERI MAA KE MAST BODY KO TUCH KARUNGA TOH TERI MA SIKUD JAYEGA MERE TUCH SE'
];

const defaultSwipeTexts = [
  '𝐓ᴜ 𝐇ᴀɪ 𝐊ᴀʟɪ 𝐑ᴀɴᴅ का लाडका मादरछोड़ 😹',
  '𝐓ᴇʀɪ 𝐁ᴇʜᴇɴ 𝐍ᴀɴɢɪ होके चुदती है सबसे 𝐇ᴀꜱʏ 😻',
  '𝐓ᴇʀɪ 𝐌ᴀ 𝐊ᴀʟ दूदू दिखा रही थी मुझे वीडियो कॉल पे 𝐋ᴏʟ 😽',
  '𝐓ᴇʀɪ 𝐌ᴀ 𝐀ᴊᴊ ऊँगली कर रही थी मेरा लुंड देख के 😾',
  '𝐓ᴇʀɪ 𝐌ᴀ 𝐌ᴇʀᴀ लुंड मांगती है भीख मै 😸',
  '𝐓ᴇʀɪ 𝐌ᴀᴋᴏ 𝐁ᴀᴅᴀ लुंड पसंद है क्या मेरा वाला लेले 🤡',
  '𝐓ᴇʀɪ 𝐌ᴀ 𝐊ɪɴᴅʟʏ छोड़ रही है आज तोह 👾',
  '𝐓ᴇʀɪ 𝐌ᴀ 𝐇ᴜᴍʙʟᴇ रंडियो की बची है 👽',
  '𝐓ᴇʀɪ 𝐌ᴀᴋɪ 𝐄ɴᴇʀɢʏ चुदके ख़तम हो जाएगी 👺',
  '𝐓ᴇʀɪ ᴍᴀ 𝐋ᴇɢᴇɴᴅʀʏ छोड़ने वाली रणधीर हैना 👹',
  '𝐓ᴇʀɪ 𝐌ᴀ 𝐇ᴀꜱ 𝐑ᴀʜɪ मेरा मोटा काला लुंड देख के ☠️🔥',
  '𝐓ᴇʀɪ 𝐌ᴀᴋɪ 𝐏ᴜꜱꜱʏ छोड़के खिल खिला करदिया 👻',
  '𝐓ᴇʀɪ 𝐌ᴀ 𝐊ᴇ 𝐀ꜱꜱ के छेद बड़े होगये 😆',
  '𝐓ᴇʀɪ 𝐁ᴇʜᴇɴ 𝐀ᴊᴊ अपने काली छुट्टी के मजे देगी 😈🔥',
  '𝐓ᴇʀɪ 𝐌ᴀ 𝐒ᴩᴇᴄɪᴀʟ रंडियो है मेरी 😺'
];

const defaultGodncTexts = [
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋᴀ 𝐌ᴏᴛᴀ गाँधी देदे 𝐁ᴀᴜɴᴇ 🍑',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋᴀ 𝐌ᴏᴛᴀ गाँधी देदे 𝐁ᴀᴜɴᴇ 🍈',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋᴀ 𝐌ᴏᴛᴀ गाँधी देदे 𝐁ᴀᴜɴᴇ 🍇',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋᴀ 𝐌ᴏᴛᴀ गाँधी देदे 𝐁ᴀᴜɴᴇ 🍌',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋᴀ 𝐌ᴏᴛᴀ गाँधी देदे 𝐁ᴀᴜɴᴇ 🍆',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋᴀ 𝐌ᴏᴛᴀ गाँधी देदे 𝐁ᴀᴜɴᴇ 🥝',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋᴀ 𝐌ᴏᴛᴀ गाँधी देदे 𝐁ᴀᴜɴᴇ 🍄',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋᴀ 𝐌ᴏᴛᴀ गाँधी देदे 𝐁ᴀᴜɴᴇ 🥑',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋᴀ 𝐌ᴏᴛᴀ गाँधी देदे 𝐁ᴀᴜɴᴇ 🍓',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋᴀ 𝐌ᴏᴛᴀ गाँधी देदे 𝐁ᴀᴜɴᴇ 🍋'
];

const defaultGodnc2Texts = [
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ 𝐂ʜᴜᴛ लाल कर दूंगा 🦢',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ 𝐂ʜᴜᴛ लाल कर दूंगा 🦄',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ 𝐂ʜᴜᴛ लाल कर दूंगा 🐦‍🔥',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ 𝐂ʜᴜᴛ लाल कर दूंगा 🐦‍⬛',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ 𝐂ʜᴜᴛ लाल कर दूंगा 🐾',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ 𝐂ʜᴜᴛ लाल कर दूंगा 🐢',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ 𝐂ʜᴜᴛ लाल कर दूंगा 🕊️',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ 𝐂ʜᴜᴛ लाल कर दूंगा 🐼',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ 𝐂ʜᴜᴛ लाल कर दूंगा 🐇',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ 𝐂ʜᴜᴛ लाल कर दूंगा 🐘'
];

const defaultGodnc3Texts = [
  '{target} 𝐓ᴇʀɪ 𝐌ᴀ लुंड चाटु हैना 🌀',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀ लुंड चाटु हैना ❄️',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀ लुंड चाटु हैना 🪐',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀ लुंड चाटु हैना ⚡',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀ लुंड चाटु हैना 🪨',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀ लुंड चाटु हैना 🛟',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀ लुंड चाटु हैना 🛖',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀ लुंड चाटु हैना 🪵',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀ लुंड चाटु हैना 🔥',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀ लुंड चाटु हैना 🌫️'
];

const defaultGodnc4Texts = [
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ बुरा मस्त है देगा 🇧🇷',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ बुरा मस्त है देगा 🇦🇶',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ बुरा मस्त है देगा 🏳️‍⚧️',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ बुरा मस्त है देगा 🇩🇴',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ बुरा मस्त है देगा 🇫🇲',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ बुरा मस्त है देगा 🇬🇷',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ बुरा मस्त है देगा 🇰🇷',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ बुरा मस्त है देगा 🇨🇿',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ बुरा मस्त है देगा 🇵🇰',
  '{target} 𝐓ᴇʀɪ 𝐌ᴀᴋɪ बुरा मस्त है देगा 🇸🇴'
];

const defaultGodnc5Texts = [
  '{target} 𝐑ᴀɴᴅʏ 𝐒ᴏɴ मदरचोद के बच्चे ❤️‍🔥',
  '{target} 𝐑ᴀɴᴅʏ 𝐒ᴏɴ मदरचोद के बच्चे 💕',
  '{target} 𝐑ᴀɴᴅʏ 𝐒ᴏɴ मदरचोद के बच्चे 💞',
  '{target} 𝐑ᴀɴᴅʏ 𝐒ᴏɴ मदरचोद के बच्चे 💓',
  '{target} 𝐑ᴀɴᴅʏ 𝐒ᴏɴ मदरचोद के बच्चे ❤️‍🩹',
  '{target} 𝐑ᴀɴᴅʏ 𝐒ᴏɴ मदरचोद के बच्चे 💦',
  '{target} 𝐑ᴀɴᴅʏ 𝐒ᴏɴ मदरचोद के बच्चे 💗',
  '{target} 𝐑ᴀɴᴅʏ 𝐒ᴏɴ मदरचोद के बच्चे 💖',
  '{target} 𝐑ᴀɴᴅʏ 𝐒ᴏɴ मदरचोद के बच्चे ❤️‍🩹',
  '{target} 𝐑ᴀɴᴅʏ 𝐒ᴏɴ मदरचोद के बच्चे ❣️'
];

const defaultUltradescTexts = [
  '{target} ᴛᴍᴋʙ𓂃 ˖ 🦝་༘࿐',
  '{target} ʀᴀɴᴅʏ ꜱᴏɴ𓂃 ˖ 🐼་࿐',
  '{target} ᴛᴍᴋᴄ𓂃 ˖ 🕊️་༘࿐',
  '{target} ᴛᴍʀ𓂃 ˖ 🐢་༘࿐',
  '{target} ʀᴀɴᴅʏ ᴋᴇ𓂃 ˖ 🐊་༘࿐',
  '{target} ᴅᴏɢʏ𓂃 ˖ 🐸་༘࿐',
  '{target} ᴋᴀʟᴜᴡᴇ ᴄʜᴀᴋᴋᴇ𓂃 ˖ 🐳་༘࿐',
  '{target} ʜɪᴊᴅᴜ ʙᴏʏ𓂃 ˖ 🐍་༘࿐',
  '{target} ʟᴏᴡᴅᴇ ᴋᴇ ʟᴀᴅᴄᴇ𓂃 ˖ 🦢་༘࿐',
  '{target} ᴄʜᴀᴋᴋᴇ𓂃 ˖ 🦖་༘࿐',
  '{target} ʟᴜɴᴅ ᴄʜᴜꜱ𓂃 ˖ 🐾་༘࿐',
  '{target} ᴍᴀ ᴄʜᴜᴅᴀ𓂃 ˖ 🐇་༘࿐',
  '{target} ᴄʜᴜᴅ ʀᴀɴᴅʏ ᴋᴇ𓂃 ˖ 🪼་༘࿐',
  '{target} ꜰᴀᴍ ʙᴏʏ𓂃 ˖ 🐈‍⬛࿐',
  '{target} ɢᴀʏ ᴋᴇ ʟᴀᴅᴋᴇ𓂃 ˖ 🪺་༘࿐'
];

const defaultUniquespmTexts = Array.from({ length: 20 }, (_, i) => `{target} UNIQUE SPM PACKET ${i + 1}`);
const defaultUniquespm2Texts = Array.from({ length: 20 }, (_, i) => `{target} UNIQUE SPM2 PACKET ${i + 1}`);
const defaultUniquespm3Texts = Array.from({ length: 20 }, (_, i) => `{target} UNIQUE SPM3 PACKET ${i + 1}`);

let nikaTextPool = loadJson(NIKA_TEXT_FILE, defaultNikaTexts);
let xdTextPool = loadJson(XD_TEXT_FILE, defaultXdTexts);
let kidTextPool = loadJson(KID_TEXT_FILE, defaultKidTexts);
let svTextPool = loadJson(SV_TEXT_FILE, defaultSvTexts);
let swipeTextPool = loadJson(SWIPE_TEXT_FILE, defaultSwipeTexts);
let nteTextPool = loadJson(NTE_TEXT_FILE, []);
let csTextPool = loadJson(CS_TEXT_FILE, []);
let xsTextPool = loadJson(XS_TEXT_FILE, []);
let tgsTextPool = loadJson(TGS_TEXT_FILE, []);
let tgsEmojiPool = loadJson(TGS_EMOJI_FILE, []);
let hakiTextPool = loadJson(HAKI_TEXT_FILE, []);
let hakiEmojiPool = loadJson(HAKI_EMOJI_FILE, []);
let godncTextPool = loadJson(GODNC_TEXT_FILE, defaultGodncTexts);
let godnc2TextPool = loadJson(GODNC2_TEXT_FILE, defaultGodnc2Texts);
let godnc3TextPool = loadJson(GODNC3_TEXT_FILE, defaultGodnc3Texts);
let godnc4TextPool = loadJson(GODNC4_TEXT_FILE, defaultGodnc4Texts);
let godnc5TextPool = loadJson(GODNC5_TEXT_FILE, defaultGodnc5Texts);
let ultradescTextPool = loadJson(ULTRADESC_TEXT_FILE, defaultUltradescTexts);
let uniquespmTextPool = loadJson(UNIQUESPM_TEXT_FILE, defaultUniquespmTexts);
let uniquespm2TextPool = loadJson(UNIQUESPM2_TEXT_FILE, defaultUniquespm2Texts);
let uniquespm3TextPool = loadJson(UNIQUESPM3_TEXT_FILE, defaultUniquespm3Texts);

let nikaTextIndex = 0, xdTextIndex = 0, kidTextIndex = 0;
let svTextIndex = 0, swipeTextIndex = 0, nteTextIndex = 0, csTextIndex = 0, xsTextIndex = 0;
let tgsTextIndex = 0, hakiTextIndex = 0;
let ultradescTextIndex = 0;

const tgsCounters = new Map();
const hakiCounters = new Map();

const loopEntries = new Map();
const activeSwipeTargets = new Map();
const activeSvTargets = new Map();

let xsImageBuffer = null;
let mainSock = null;

function getRandomEmoji(pool) {
  if (!pool || pool.length === 0) return '✨';
  return pool[Math.floor(Math.random() * pool.length)];
}

function getRandomJitterMs(minJitter = 1000, maxJitter = 3000) {
  return Math.floor(Math.random() * (maxJitter - minJitter + 1)) + minJitter;
}

function getAllActiveSocks() {
  const bots = botManager.commandBus.getConnectedBots();
  return [mainSock, ...bots.map(b => b.sock)].filter(Boolean);
}

function isLoopStillActive(key, runId) {
  const entry = loopEntries.get(key);
  return Boolean(entry && entry.active && entry.runId === runId);
}

function stopLoopByKey(key) {
  const entry = loopEntries.get(key);
  if (!entry) return false;
  entry.active = false;
  entry.runId = (entry.runId || 0) + 1;
  if (entry.intervalId) {
    clearInterval(entry.intervalId);
    entry.intervalId = null;
  }
  loopEntries.delete(key);
  if (entry.type === 'tgs') tgsCounters.delete(key);
  if (entry.type === 'haki') hakiCounters.delete(key);
  if (entry.type === 'swipe') activeSwipeTargets.delete(entry.chat);
  return true;
}

function stopLoopsInChat(targetChat) {
  const cleanChat = normalizeJid(targetChat) || targetChat;
  let stopped = 0;
  for (const [key, entry] of [...loopEntries.entries()]) {
    if (entry.active && entry.chat === cleanChat) {
      if (stopLoopByKey(key)) stopped++;
    }
  }
  if (activeSwipeTargets.has(cleanChat)) {
    activeSwipeTargets.delete(cleanChat);
  }
  if (activeSvTargets.has(cleanChat)) {
    activeSvTargets.delete(cleanChat);
  }
  return stopped;
}

function startManagedLoop({ key, type, chat, delayMs, tickFn, restartFn }) {
  stopLoopByKey(key);
  const runId = (loopEntries.get(key)?.runId || 0) + 1;
  const record = {
    key,
    type,
    chat,
    delayMs,
    runId,
    active: true,
    intervalId: null,
    restartFn: restartFn || null
  };
  let busy = false;
  const intervalId = setInterval(async () => {
    if (!isLoopStillActive(key, runId) || busy) return;
    busy = true;
    try {
      await tickFn(runId);
    } finally {
      busy = false;
    }
  }, delayMs);
  record.intervalId = intervalId;
  loopEntries.set(key, record);
  return record;
}

async function sendWithExactTyping(s, targetChat, _durationMs, content, options = {}, loopCheck = null) {
  if (loopCheck && !isLoopStillActive(loopCheck.key, loopCheck.runId)) return false;
  const allSocks = getAllActiveSocks();
  try {
    await Promise.all(
      allSocks.map(botSock => botSock.sendPresenceUpdate('composing', targetChat).catch(() => {}))
    );
    await delay(Math.min(TYPING_DURATION_MS, 8000) + getRandomJitterMs(500, 1500));
    await Promise.all(
      allSocks.map(botSock => botSock.sendPresenceUpdate('paused', targetChat).catch(() => {}))
    );
    if (loopCheck && !isLoopStillActive(loopCheck.key, loopCheck.runId)) return false;
    await s.sendMessage(targetChat, content, options);
    return true;
  } catch {
    return false;
  }
}

function resolveDelayMs(rawArg, senderNum, fallback = DEFAULT_LOOP_DELAY_MS) {
  const parsed = parseInt(rawArg, 10);
  if (parsed && parsed >= MIN_SAFE_DELAY_MS) return parsed;
  const saved = gcDelays.get(senderNum);
  if (saved && saved >= MIN_SAFE_DELAY_MS) return saved;
  return fallback;
}

function formatTextList(title, pool) {
  if (!pool.length) return `📭 *${title}* has no items yet.`;
  let out = `╔══════════════════════════════╗\n║  📜 *${title}* (${pool.length})  ║\n╚══════════════════════════════╝\n`;
  pool.forEach((item, idx) => {
    out += `✦ *${idx + 1}.* ${item}\n`;
  });
  return out.trim();
}

function removeFromPool(pool, query) {
  if (!query || !pool.length) return { removed: null, pool };
  const idxNum = parseInt(query, 10);
  if (!isNaN(idxNum) && idxNum >= 1 && idxNum <= pool.length) {
    const [removed] = pool.splice(idxNum - 1, 1);
    return { removed, pool };
  }
  const targetStr = query.trim();
  const foundIdx = pool.findIndex(t => t === targetStr || t.toLowerCase() === targetStr.toLowerCase());
  if (foundIdx !== -1) {
    const [removed] = pool.splice(foundIdx, 1);
    return { removed, pool };
  }
  return { removed: null, pool };
}

function extractTargets(m, args, targetChatJid, senderNum) {
  const targets = [];
  const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
  for (const mj of mentioned) {
    const norm = normalizeJid(mj) || mj;
    if (norm) targets.push(norm);
  }
  for (const a of args) {
    const j = normalizeJid(a);
    if (j) targets.push(j);
  }
  if (!targets.length) {
    const candidateKeys = [
      normalizeJid(targetChatJid) || targetChatJid,
      gcTargets.get(senderNum),
      normalizeJid(m.key?.remoteJid) || m.key?.remoteJid
    ].filter(Boolean);

    for (const k of candidateKeys) {
      if (htrTargets.has(k) && Array.isArray(htrTargets.get(k)) && htrTargets.get(k).length) {
        targets.push(...htrTargets.get(k));
        break;
      }
    }
  }
  return [...new Map(targets.map(j => [jidKey(j), normalizeJid(j) || j])).values()];
}

function formatTargetMentions(targets) {
  const tags = targets.map(j => '@' + jidKey(j)).join(' ');
  const mentions = targets.filter(j => typeof j === 'string' && (j.endsWith('@s.whatsapp.net') || j.endsWith('@lid')));
  return { tags, mentions };
}

async function resolveTargetChat(currentChat, senderNum, isDM) {
  const boundGc = gcTargets.get(senderNum);
  if (boundGc) {
    return { ok: true, targetChat: normalizeJid(boundGc) || boundGc };
  }
  if (!isDM) {
    return { ok: true, targetChat: normalizeJid(currentChat) || currentChat };
  }
  return { ok: false, targetChat: null, dmNoGc: true };
}

function stopAllTimers() {
  for (const key of [...loopEntries.keys()]) {
    stopLoopByKey(key);
  }
  activeSvTargets.clear();
  activeSwipeTargets.clear();
  tgsCounters.clear();
  hakiCounters.clear();
}

function countLoopsByType(type) {
  let count = 0;
  for (const entry of loopEntries.values()) {
    if (entry.active && entry.type === type) count++;
  }
  return count;
}

class CommandBus {
  constructor() { this.botSessions = new Map(); }
  registerBot(id, s) { this.botSessions.set(id, s); }
  unregisterBot(id) { this.botSessions.delete(id); }
  getAllBots() { return Array.from(this.botSessions.values()); }
  getConnectedBots() { return Array.from(this.botSessions.values()).filter(b => b.connected && b.sock); }
}

class BotSession {
  constructor(botId, phoneNumber, botManager, requestingJid = null) {
    this.botId = botId;
    this.phoneNumber = normalizeNum(phoneNumber);
    this.botManager = botManager;
    this.requestingJid = normalizeJid(requestingJid) || requestingJid;
    this.sock = null;
    this.connected = false;
    this.authPath = './auth/' + botId;
    this.pairingCodeRequested = false;
  }

  async connect() {
    try {
      if (!fs.existsSync(this.authPath)) fs.mkdirSync(this.authPath, { recursive: true });
      const { state, saveCreds } = await useMultiFileAuthState(this.authPath);
      const { version } = await fetchLatestBaileysVersion();
      const needsPairing = !state.creds.registered;

      this.sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' }),
        browser: Browsers.macOS('Chrome'),
        version,
        printQRInTerminal: false,
        connectTimeoutMs: 60000,
        keepAliveIntervalMs: 25000,
        syncFullHistory: false,
        markOnlineOnConnect: false
      });

      this.sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect } = update;

        if (needsPairing && this.phoneNumber && !this.pairingCodeRequested && !state.creds.registered) {
          this.pairingCodeRequested = true;
          await delay(3500);
          try {
            let code = await this.sock.requestPairingCode(this.phoneNumber);
            code = code?.match(/.{1,4}/g)?.join('-') || code;
            sysLog('PAIR', `${this.botId} (+${this.phoneNumber}) ➔ ${code}`);

            const pairCard = `╔══════════════════════════════╗
║  🔑 *${this.botId} 𝐏𝐚𝐢𝐫 𝐂𝐨𝐝𝐞*  🔑  ║
╚══════════════════════════════╝
📱 *𝐍𝐮𝐦𝐛𝐞𝐫* : +${this.phoneNumber}
💎 *𝐂𝐨𝐝𝐞*   : *${code}*
⏳ *𝐕𝐚𝐥𝐢𝐝* : 60 Seconds
──────────────────────────────
🪩 ${BOT_DISPLAY}`;

            if (this.requestingJid && mainSock) {
              await mainSock.sendMessage(this.requestingJid, { text: pairCard });
            }
          } catch (e) {
            sysLog('ERR', `${this.botId} pair error: ${e.message}`);
            this.pairingCodeRequested = false;
          }
        }

        if (connection === 'close') {
          const code = (lastDisconnect?.error instanceof Boom) ? lastDisconnect.error.output.statusCode : 500;
          this.connected = false;
          if (code !== DisconnectReason.loggedOut) {
            sysLog('SYNC', `${this.botId} offline — reconnecting in 8s...`);
            await delay(8000);
            this.connect();
          } else {
            sysLog('EXIT', `${this.botId} logged out — removed.`);
            this.botManager.removeBot(this.botId);
          }
        } else if (connection === 'open') {
          sysLog('LINK', `${this.botId} (+${this.phoneNumber}) is ONLINE.`);
          this.connected = true;
        }
      });

      this.sock.ev.on('creds.update', saveCreds);
      this.sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        const m = messages?.[0];
        if (!m?.message) return;
        await processMessage(this.sock, m, this);
      });

      this.sock.ev.on('group-participants.update', async (ev) => {
        await handleParticipantsUpdate(this.sock, ev);
      });
    } catch (e) {
      sysLog('ERR', `${this.botId} error: ${e.message}`);
    }
  }
}

class BotManager {
  constructor() {
    this.bots = new Map();
    this.commandBus = new CommandBus();
    this.botCounter = 0;
    this.loadBots();
  }
  loadBots() {
    try {
      if (fs.existsSync(BOTS_FILE)) {
        const d = JSON.parse(fs.readFileSync(BOTS_FILE, 'utf8'));
        this.botCounter = d.counter || 0;
      }
    } catch {}
  }
  saveBots() {
    try {
      const data = {
        counter: this.botCounter,
        bots: Array.from(this.bots.entries()).map(([id, b]) => ({
          id, phoneNumber: b.phoneNumber, connected: b.connected
        }))
      };
      fs.writeFileSync(BOTS_FILE, JSON.stringify(data, null, 2));
    } catch {}
  }
  async addBot(phone, jid = null) {
    this.botCounter++;
    const id = 'BOT' + this.botCounter;
    const session = new BotSession(id, phone, this, jid);
    this.bots.set(id, session);
    this.commandBus.registerBot(id, session);
    await session.connect();
    this.saveBots();
    return `╔══════════════════════════════╗
║  ✨ *${id} 𝐂𝐫𝐞𝐚𝐭𝐞𝐝*  ✨  ║
╚══════════════════════════════╝
📱 *𝐍𝐮𝐦𝐛𝐞𝐫* : +${phone}
⏳ *𝐒𝐭𝐚𝐭𝐮𝐬* : Generating pair code...`;
  }
  removeBot(id) {
    if (this.bots.has(id)) {
      this.commandBus.unregisterBot(id);
      this.bots.delete(id);
      this.saveBots();
    }
  }
  findBot(query) {
    if (!query) return null;
    const cleanId = String(query).trim().toUpperCase();
    if (this.bots.has(cleanId)) return this.bots.get(cleanId);
    const num = normalizeNum(query);
    if (!num) return null;
    for (const b of this.bots.values()) {
      const selfNum = b.sock?.user?.id ? jidKey(b.sock.user.id) : '';
      if (b.phoneNumber === num || selfNum === num) return b;
    }
    return null;
  }
}

const botManager = new BotManager();

async function handleParticipantsUpdate(sock, ev) {
  try {
    if (!ev?.id || !Array.isArray(ev.participants)) return;
    const groupJid = normalizeJid(ev.id) || ev.id;
    const mod = getGroupMod(groupJid);
    if (!mod.welcome && !mod.goodbye) return;

    let gcSubject = 'this group';
    try {
      const meta = await sock.groupMetadata(groupJid);
      gcSubject = meta.subject || gcSubject;
    } catch {}

    for (const p of ev.participants) {
      const rawJid = typeof p === 'string' ? p : (p.id || p.phoneNumber || '');
      const pJid = normalizeJid(rawJid) || rawJid;
      if (!pJid) continue;
      const num = jidKey(pJid);

      if (ev.action === 'add' && mod.welcome) {
        await sock.sendMessage(groupJid, {
          text: `🎉 *𝐖𝐞𝐥𝐜𝐨𝐦𝐞 𝐭𝐨 ${gcSubject}*\n✨ *𝐌𝐞𝐦𝐛𝐞𝐫* : @${num}\n🪩 *𝐁𝐨𝐭*     : ${BOT_DISPLAY}`,
          mentions: [pJid]
        });
      } else if ((ev.action === 'remove' || ev.action === 'leave') && mod.goodbye) {
        await sock.sendMessage(groupJid, {
          text: `👋 *𝐆𝐨𝐨𝐝𝐛𝐲𝐞 𝐟𝐫𝐨𝐦 ${gcSubject}*\n✨ *𝐌𝐞𝐦𝐛𝐞𝐫* : @${num}\n🪩 *𝐁𝐨𝐭*     : ${BOT_DISPLAY}`,
          mentions: [pJid]
        });
      }
    }
  } catch {}
}

async function processMessage(sock, m, sessionObj = null) {
  try {
    if (!m?.key?.remoteJid || !m?.message) return;
    const botNumber = sock.user?.id ? jidKey(sock.user.id) : (sessionObj?.phoneNumber || null);
    let sender = m.key.fromMe ? (sock.user?.id || m.key.remoteJid) : (m.key.participant || m.key.remoteJid);
    sender = normalizeJid(sender) || sender;
    const chat = normalizeJid(m.key.remoteJid) || m.key.remoteJid;
    const text = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || '';
    const trimmedLower = text.toLowerCase().trim();
    const senderNum = jidKey(sender);
    const isGroup = String(chat).endsWith('@g.us');
    const isDM = !isGroup;
    const isBotSelf = Boolean(botNumber && senderNum === botNumber);
    const isMainBot = sock === mainSock;
    const isOwnerSender = Boolean(activeOwner && senderNum === activeOwner);
    const hasCloneFreedom = Boolean(
      (sessionObj && (FREEDOM_BOTS.has(sessionObj.botId) || FREEDOM_BOTS.has(sessionObj.phoneNumber))) ||
      (botNumber && FREEDOM_BOTS.has(botNumber))
    );

    if (detainedUsers.has(sender) || detainedUsers.has(senderNum)) {
      try { await sock.sendMessage(chat, { delete: m.key }); } catch {}
      return;
    }

    if (isDM && trimmedLower === 'claim owner') {
      const dedupClaim = `${m.key.id || ''}:${chat}:claimowner`;
      if (m.key.id && isDuplicateEvent(dedupClaim, 1500)) return;

      if (!activeOwner) {
        activeOwner = senderNum;
        saveCurrentOwner(activeOwner);
        sysLog('OWNER', `Owner claimed by +${activeOwner}`);
        return sock.sendMessage(chat, {
          text: `╔══════════════════════════════╗
║  👑 *𝐎𝐰𝐧𝐞𝐫𝐬𝐡𝐢𝐩 𝐀𝐜𝐭𝐢𝐯𝐚𝐭𝐞𝐝*  👑  ║
╚══════════════════════════════╝
🪩 *𝐒𝐲𝐬𝐭𝐞𝐦* : *${BOT_DISPLAY}*
📱 *𝐎𝐰𝐧𝐞𝐫*  : +${activeOwner}
🔓 *𝐒𝐭𝐚𝐭𝐮𝐬* : Full Control Unlocked`
        });
      }
      return;
    }

    const canSelfControl = isBotSelf && (isMainBot || hasCloneFreedom);
    const hasAuthorizedAccess = canSelfControl || isOwnerSender || SUDO.has(senderNum);

    if (isGroup && !hasAuthorizedAccess && !m.key.fromMe && text) {
      const mod = getGroupMod(chat);
      const hasLink = /(https?:\/\/|www\.|chat\.whatsapp\.com\/|t\.me\/|discord\.gg\/)/i.test(text);

      if (mod.antilink !== 'off' && hasLink) {
        try { await sock.sendMessage(chat, { delete: m.key }); } catch {}
        if (mod.antilink === 'warn') {
          await handleGroupWarning(sock, chat, sender, 'Links are not allowed', true);
        } else if (mod.antilink === 'kick') {
          try {
            await sock.groupParticipantsUpdate(chat, [sender], 'remove');
            await sock.sendMessage(chat, {
              text: `🔗 *𝐀𝐧𝐭𝐢-𝐋𝐢𝐧𝐤 𝐊𝐢𝐜𝐤*\n👤 *𝐔𝐬𝐞𝐫* : @${senderNum} removed for sharing a link.`,
              mentions: [sender]
            });
          } catch {}
        } else {
          await sock.sendMessage(chat, {
            text: `🔗 *𝐀𝐧𝐭𝐢-𝐋𝐢𝐧𝐤*\n👤 @${senderNum} links are blocked here.`,
            mentions: [sender]
          });
        }
        return;
      }

      if (mod.antiword && Array.isArray(mod.bannedWords) && mod.bannedWords.length) {
        const lowerMsg = text.toLowerCase();
        const hitWord = mod.bannedWords.find(w => w && lowerMsg.includes(String(w).toLowerCase()));
        if (hitWord) {
          try { await sock.sendMessage(chat, { delete: m.key }); } catch {}
          await handleGroupWarning(sock, chat, sender, `Banned word ("${hitWord}")`, true);
          return;
        }
      }

      if (mod.antispam) {
        const sKey = `${chat}:${senderNum}`;
        const now = Date.now();
        const list = (spamTracker.get(sKey) || []).filter(t => now - t < 5000);
        list.push(now);
        spamTracker.set(sKey, list);
        if (list.length >= 6) {
          spamTracker.set(sKey, []);
          try { await sock.sendMessage(chat, { delete: m.key }); } catch {}
          await handleGroupWarning(sock, chat, sender, 'Message flood / spam', true);
          return;
        }
      }
    }

    if (activeSvTargets.has(chat)) {
      const t = activeSvTargets.get(chat);
      if (sender === t || senderNum === jidKey(t)) {
        const msg = svTextPool[svTextIndex % svTextPool.length];
        svTextIndex = (svTextIndex + 1) % svTextPool.length;
        await sendWithExactTyping(sock, chat, TYPING_DURATION_MS, { text: msg }, { quoted: m });
        return;
      }
    }

    if (activeSwipeTargets.has(chat)) {
      const swipeCfg = activeSwipeTargets.get(chat);
      const isTargetMsg = (swipeCfg.targets || []).some(t => sender === t || senderNum === jidKey(t));
      if (isTargetMsg) {
        const dedupSwipeReply = `${m.key.id || ''}:${chat}:swipereply`;
        if (m.key.id && !isDuplicateEvent(dedupSwipeReply, 4000)) {
          const { tags, mentions } = formatTargetMentions(swipeCfg.targets);
          const line = swipeTextPool[swipeTextIndex % swipeTextPool.length];
          swipeTextIndex = (swipeTextIndex + 1) % swipeTextPool.length;
          await sendWithExactTyping(
            sock,
            chat,
            TYPING_DURATION_MS,
            { text: `${tags}\n\n${line}`, mentions },
            { quoted: m }
          );
        }
      }
    }

    if (!trimmedLower.startsWith(PREFIX)) return;
    const parts = text.slice(PREFIX.length).trim().split(/\s+/);
    const cmd = (parts.shift() || '').toLowerCase();
    const args = parts;

    const dedupKey = `${m.key.id || ''}:${chat}:${cmd}:${args.join(' ')}`;
    if (m.key.id && isDuplicateEvent(dedupKey, 1500)) return;

    if (isDM && cmd === 'selfkill') {
      if (activeOwner === senderNum) {
        activeOwner = null;
        saveCurrentOwner(null);
        sysLog('OWNER', `Ownership released by +${senderNum}`);
        return sock.sendMessage(chat, {
          text: `╔══════════════════════════════╗
║  🔓 *𝐎𝐰𝐧𝐞𝐫𝐬𝐡𝐢𝐩 𝐑𝐞𝐥𝐞𝐚𝐬𝐞𝐝*  🔓  ║
╚══════════════════════════════╝
🪩 *𝐒𝐲𝐬𝐭𝐞𝐦* : *${BOT_DISPLAY}*
✨ *𝐒𝐭𝐚𝐭𝐮𝐬* : Ready for new claim`
        });
      }
      return;
    }

    if (!hasAuthorizedAccess) return;

    if (cmd === 'delay') {
      const parsedMs = parseInt(args[0], 10);
      if (!parsedMs || parsedMs < MIN_SAFE_DELAY_MS) {
        return sock.sendMessage(chat, {
          text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}delay <ms>=${MIN_SAFE_DELAY_MS}\` (e.g. \`${PREFIX}delay 10000\`)`
        });
      }

      gcDelays.set(senderNum, parsedMs);
      const targetChat = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      let restartedCount = 0;

      for (const [, entry] of [...loopEntries.entries()]) {
        if (entry.active && entry.chat === targetChat && typeof entry.restartFn === 'function') {
          entry.restartFn(parsedMs);
          restartedCount++;
        }
      }

      return sock.sendMessage(chat, {
        text: `╔══════════════════════════════╗
║  ⏱️ *𝐃𝐞𝐥𝐚𝐲 𝐔𝐩𝐝𝐚𝐭𝐞𝐝*  ⏱️  ║
╚══════════════════════════════╝
👤 *𝐔𝐬𝐞𝐫*       : +${senderNum}
⚡ *𝐍𝐞𝐰 𝐃𝐞𝐥𝐚𝐲*  : *${parsedMs}ms*
🔄 *𝐋𝐨𝐨𝐩𝐬 𝐒𝐲𝐧𝐜* : *${restartedCount}*`
      });
    }

    if (cmd === 'release') {
      if (!canSelfControl && !isOwnerSender) return;
      const targetBot = botManager.findBot(args[0]);
      if (!targetBot) {
        return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}release <BOT1 / number>\`` });
      }
      FREEDOM_BOTS.add(targetBot.botId);
      if (targetBot.phoneNumber) FREEDOM_BOTS.add(targetBot.phoneNumber);
      const liveNum = targetBot.sock?.user?.id ? jidKey(targetBot.sock.user.id) : '';
      if (liveNum) FREEDOM_BOTS.add(liveNum);
      saveFreedomBots(FREEDOM_BOTS);
      return sock.sendMessage(chat, {
        text: `🕊️ *𝐒𝐡𝐚𝐝𝐨𝐰 𝐑𝐞𝐥𝐞𝐚𝐬𝐞𝐝*\n🤖 *𝐁𝐨𝐭*   : *${targetBot.botId}*\n✨ *𝐌𝐨𝐝𝐞* : Self-Control Enabled`
      });
    }

    if (cmd === 'rmrelease') {
      if (!canSelfControl && !isOwnerSender) return;
      const targetBot = botManager.findBot(args[0]);
      if (!targetBot) {
        return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}rmrelease <BOT1 / number>\`` });
      }
      FREEDOM_BOTS.delete(targetBot.botId);
      if (targetBot.phoneNumber) FREEDOM_BOTS.delete(targetBot.phoneNumber);
      const liveNum = targetBot.sock?.user?.id ? jidKey(targetBot.sock.user.id) : '';
      if (liveNum) FREEDOM_BOTS.delete(liveNum);
      saveFreedomBots(FREEDOM_BOTS);
      return sock.sendMessage(chat, {
        text: `🔒 *𝐒𝐡𝐚𝐝𝐨𝐰 𝐋𝐨𝐜𝐤𝐞𝐝*\n🤖 *𝐁𝐨𝐭*   : *${targetBot.botId}*\n✨ *𝐌𝐨𝐝𝐞* : Self-Control Disabled`
      });
    }

    if (cmd === 'nbname') {
      const newName = args.join(' ').trim();
      if (!newName) {
        return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}nbname <new profile name>\`` });
      }

      const connectedShadows = botManager.commandBus.getConnectedBots();
      const targetsToRename = [];

      if (connectedShadows.length > 0) {
        for (const b of connectedShadows) {
          targetsToRename.push({
            label: `${b.botId} (+${b.phoneNumber || jidKey(b.sock.user?.id)})`,
            s: b.sock
          });
        }
      } else if (mainSock?.user) {
        targetsToRename.push({
          label: `MAIN (+${jidKey(mainSock.user.id)})`,
          s: mainSock
        });
      }

      if (!targetsToRename.length) {
        return sock.sendMessage(chat, { text: '✨ No active WhatsApp session found to rename.' });
      }

      const updated = [];
      const failed = [];

      for (const item of targetsToRename) {
        try {
          if (typeof item.s.updateProfileName === 'function') {
            await item.s.updateProfileName(newName);
            updated.push(item.label);
            await delay(1500);
          } else {
            failed.push(item.label);
          }
        } catch {
          failed.push(item.label);
        }
      }

      return sock.sendMessage(chat, {
        text: `╔══════════════════════════════╗
║  🏷️ *𝐍𝐚𝐦𝐞 𝐒𝐲𝐧𝐜 𝐂𝐨𝐦𝐩𝐥𝐞𝐭𝐞*  🏷️  ║
╚══════════════════════════════╝
✨ *𝐍𝐞𝐰 𝐍𝐚𝐦𝐞* : *${newName}*
✅ *𝐔𝐩𝐝𝐚𝐭𝐞𝐝*   : *${updated.length}* (${updated.join(', ') || 'None'})${failed.length ? `\n⚠️ *𝐅𝐚𝐢𝐥𝐞𝐝*    : *${failed.length}* (${failed.join(', ')})` : ''}`
      });
    }

    if (cmd === 'leftshadows') {
      const targetGroup = normalizeJid(gcTargets.get(senderNum) || (isGroup ? chat : null));
      if (!targetGroup || !String(targetGroup).endsWith('@g.us')) {
        return sock.sendMessage(chat, { text: `✨ Use in a group or bind GC via \`${PREFIX}startgc [ms] <link>\`` });
      }

      const connectedShadows = botManager.commandBus.getConnectedBots();
      if (!connectedShadows.length) {
        return sock.sendMessage(chat, { text: '📭 No connected shadow bots found.' });
      }

      const leftList = [];
      for (const b of connectedShadows) {
        try {
          await b.sock.groupLeave(targetGroup);
          leftList.push(`${b.botId} (+${b.phoneNumber || jidKey(b.sock.user?.id)})`);
          await delay(1500);
        } catch {}
      }

      return sock.sendMessage(chat, {
        text: `╔══════════════════════════════╗
║  🚪 *𝐒𝐡𝐚𝐝𝐨𝐰𝐬 𝐋𝐞𝐟𝐭 𝐆𝐂*  🚪  ║
╚══════════════════════════════╝
🌐 *𝐆𝐫𝐨𝐮𝐩* : \`${targetGroup}\`
🤖 *𝐋𝐞𝐟𝐭*  : *${leftList.length}* (${leftList.join(', ') || 'None'})`
      });
    }

    if (cmd === 'leftshadow') {
      const query = args[0];
      if (!query) {
        return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}leftshadow <number / BOT1>\`` });
      }

      const targetGroup = normalizeJid(gcTargets.get(senderNum) || (isGroup ? chat : null));
      if (!targetGroup || !String(targetGroup).endsWith('@g.us')) {
        return sock.sendMessage(chat, { text: `✨ Use in a group or bind GC via \`${PREFIX}startgc [ms] <link>\`` });
      }

      const targetBot = botManager.findBot(query);
      if (!targetBot || !targetBot.sock) {
        return sock.sendMessage(chat, { text: `✨ Shadow bot not found for \`${query}\`.` });
      }

      try {
        await targetBot.sock.groupLeave(targetGroup);
        return sock.sendMessage(chat, {
          text: `🚪 *𝐒𝐡𝐚𝐝𝐨𝐰 𝐋𝐞𝐟𝐭 𝐆𝐂*\n🤖 *𝐁𝐨𝐭*   : *${targetBot.botId}* (+${targetBot.phoneNumber})\n🌐 *𝐆𝐫𝐨𝐮𝐩* : \`${targetGroup}\``
        });
      } catch (e) {
        return sock.sendMessage(chat, { text: `✨ Failed to leave group: ${e.message}` });
      }
    }

    if (cmd === 'pre') {
      if (!canSelfControl && !isOwnerSender) return;
      const p = args[0];
      if (!p || p.length > 3) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}pre <symbol>\`` });
      savePrefix(p);
      sysLog('CONF', `Prefix set to "${p}"`);
      return sock.sendMessage(chat, { text: `✨ 𝐏𝐫𝐞𝐟𝐢𝐱 𝐮𝐩𝐝𝐚𝐭𝐞𝐝 𝐭𝐨: *${p}*` });
    }
    if (cmd === 'prefix') return sock.sendMessage(chat, { text: `✨ 𝐂𝐮𝐫𝐫𝐞𝐧𝐭 𝐏𝐫𝐞𝐟𝐢𝐱: *${PREFIX}*` });

    if (cmd === 'crown' || cmd === 'rmcrown') {
      if (!canSelfControl && !isOwnerSender) return;
      let targetJid = null;
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.participant) targetJid = normalizeJid(ctx.participant) || ctx.participant;
      else if (ctx?.mentionedJid?.[0]) targetJid = normalizeJid(ctx.mentionedJid[0]) || ctx.mentionedJid[0];
      else if (args[0]) targetJid = normalizeJid(args[0]);
      if (!targetJid) return sock.sendMessage(chat, { text: '✨ Reply, tag, or pass JID/number.' });
      const num = jidKey(targetJid);
      if (cmd === 'crown') {
        SUDO.add(num); saveSudo(SUDO);
        return sock.sendMessage(chat, { text: `👑 𝐂𝐫𝐨𝐰𝐧 𝐚𝐝𝐝𝐞𝐝: @${num}`, mentions: [targetJid] });
      } else {
        SUDO.delete(num); saveSudo(SUDO);
        return sock.sendMessage(chat, { text: `🔓 𝐂𝐫𝐨𝐰𝐧 𝐫𝐞𝐦𝐨𝐯𝐞𝐝: @${num}`, mentions: [targetJid] });
      }
    }

    if (cmd === 'getjid') {
      const ctx = m.message.extendedTextMessage?.contextInfo;
      const rawUserJid = ctx?.participant || ctx?.mentionedJid?.[0] || normalizeJid(args[0]) || sender;
      const targetUserJid = normalizeJid(rawUserJid) || rawUserJid;
      const boundGc = gcTargets.get(senderNum);
      return sock.sendMessage(chat, {
        text: `╔══════════════════════════════╗
║  🆔 *𝐉𝐈𝐃 𝐈𝐧𝐟𝐨𝐫𝐦𝐚𝐭𝐢𝐨𝐧*  🆔  ║
╚══════════════════════════════╝
💬 *𝐂𝐡𝐚𝐭 𝐉𝐈𝐃*  : \`${chat}\`${boundGc ? `\n🌐 *𝐁𝐨𝐮𝐧𝐝 𝐆𝐂* : \`${boundGc}\`` : ''}
👤 *𝐔𝐬𝐞𝐫 𝐉𝐈𝐃*  : \`${targetUserJid}\``
      });
    }

    if (cmd === 'hadd') {
      let incoming = [];
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.mentionedJid?.length) {
        incoming.push(...ctx.mentionedJid.map(j => normalizeJid(j) || j));
      }
      if (ctx?.participant && !ctx?.mentionedJid?.length && !args.length) {
        incoming.push(normalizeJid(ctx.participant) || ctx.participant);
      }
      for (const a of args) {
        const j = normalizeJid(a);
        if (j) incoming.push(j);
      }
      incoming = incoming.filter(Boolean);
      if (!incoming.length) {
        return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}hadd <@user / JID / number>\`` });
      }
      const targetKey = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const existing = htrTargets.get(targetKey) || [];
      const merged = [...new Map([...existing, ...incoming].map(j => [jidKey(j), j])).values()];
      htrTargets.set(targetKey, merged);
      const { tags, mentions } = formatTargetMentions(merged);
      return sock.sendMessage(chat, {
        text: `╔══════════════════════════════╗
║  🎯 *𝐓𝐚𝐫𝐠𝐞𝐭𝐬 𝐋𝐨𝐜𝐤𝐞𝐝 (${merged.length})*  🎯  ║
╚══════════════════════════════╝
🌐 *𝐆𝐂*      : \`${targetKey}\`
👥 *𝐓𝐚𝐫𝐠𝐞𝐭𝐬* : ${tags}
🆔 *𝐉𝐈𝐃𝐬*    : ${merged.map(j => `\`${j}\``).join(', ')}`,
        mentions
      });
    }

    if (cmd === 'hrm') {
      const targetKey = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const currentList = htrTargets.get(targetKey) || [];
      if (!currentList.length) return sock.sendMessage(chat, { text: '✨ No targets locked right now.' });

      let toRemoveKeys = new Set();
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.mentionedJid?.length) {
        ctx.mentionedJid.forEach(j => toRemoveKeys.add(jidKey(j)));
      }
      if (ctx?.participant && !ctx?.mentionedJid?.length) {
        toRemoveKeys.add(jidKey(ctx.participant));
      }
      for (const a of args) {
        const j = normalizeJid(a);
        if (j) toRemoveKeys.add(jidKey(j));
        else if (normalizeNum(a).length >= 5) toRemoveKeys.add(normalizeNum(a));
      }

      if (!toRemoveKeys.size) {
        return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}hrm <@user / JID / number>\`` });
      }

      const remaining = currentList.filter(j => !toRemoveKeys.has(jidKey(j)));
      if (remaining.length) {
        htrTargets.set(targetKey, remaining);
      } else {
        htrTargets.delete(targetKey);
      }

      const { mentions } = formatTargetMentions(remaining);
      return sock.sendMessage(chat, {
        text: `🗑️ *𝐓𝐚𝐫𝐠𝐞𝐭 𝐔𝐧𝐥𝐨𝐜𝐤𝐞𝐝*\n❌ *𝐑𝐞𝐦𝐨𝐯𝐞𝐝*   : ${[...toRemoveKeys].join(', ')}\n📌 *𝐑𝐞𝐦𝐚𝐢𝐧𝐢𝐧𝐠* : *${remaining.length}*`,
        mentions
      });
    }

    if (cmd === 'startgc') {
      let msArg = null;
      let linkArg = '';
      for (const a of args) {
        if (/chat\.whatsapp\.com\/([A-Za-z0-9_-]+)/.test(a)) {
          linkArg = a;
        } else if (/^\d+$/.test(a) && parseInt(a, 10) >= MIN_SAFE_DELAY_MS) {
          msArg = parseInt(a, 10);
        }
      }

      if (msArg) {
        gcDelays.set(senderNum, msArg);
      }

      const match = linkArg.match(/chat\.whatsapp\.com\/([A-Za-z0-9_-]+)/);
      if (!match) {
        if (isGroup) {
          gcTargets.set(senderNum, chat);
          const activeMs = gcDelays.get(senderNum) || DEFAULT_LOOP_DELAY_MS;
          return sock.sendMessage(chat, {
            text: `╔══════════════════════════════╗
║  🌐 *𝐓𝐚𝐫𝐠𝐞𝐭 𝐆𝐂 𝐒𝐞𝐭*  🌐  ║
╚══════════════════════════════╝
🪩 *𝐁𝐨𝐭*    : *${BOT_DISPLAY}*
💬 *𝐆𝐫𝐨𝐮𝐩*  : Current GC (\`${chat}\`)
⚡ *𝐃𝐞𝐥𝐚𝐲*  : *${activeMs}ms*`
          });
        }
        return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}startgc [ms>=5000] <group_link>\`` });
      }

      const inviteCode = match[1];
      let groupJid = null;
      let groupName = '';

      try {
        const info = await sock.groupGetInviteInfo(inviteCode);
        groupJid = normalizeJid(info.id) || info.id;
        groupName = info.subject || groupJid;
      } catch {
        return sock.sendMessage(chat, { text: '✨ Invalid or expired group invite link.' });
      }

      gcTargets.set(senderNum, groupJid);
      const activeMs = gcDelays.get(senderNum) || DEFAULT_LOOP_DELAY_MS;
      const bannerText = `╔══════════════════════════════╗
║  🌐 *𝐓𝐚𝐫𝐠𝐞𝐭 𝐆𝐂 𝐒𝐞𝐭*  🌐  ║
╚══════════════════════════════╝
🪩 *𝐁𝐨𝐭*    : *${BOT_DISPLAY}*
💬 *𝐆𝐫𝐨𝐮𝐩*  : *${groupName}*
🆔 *𝐉𝐈𝐃*    : \`${groupJid}\`
⚡ *𝐃𝐞𝐥𝐚𝐲*  : *${activeMs}ms*`;

      try {
        await sock.sendMessage(groupJid, { text: bannerText });
      } catch {
        await sock.sendMessage(chat, { text: `${bannerText}\n⚠️ *𝐍𝐨𝐭𝐞*: Could not post directly in target GC.` });
      }
      return;
    }

    if (cmd === 'stopgc') {
      const boundGc = gcTargets.get(senderNum);
      const targetGc = normalizeJid(boundGc || chat) || chat;
      const stoppedCount = stopLoopsInChat(targetGc);
      if (boundGc) {
        gcTargets.delete(senderNum);
      }
      return sock.sendMessage(chat, {
        text: `╔══════════════════════════════╗
║  🛑 *𝐆𝐂 𝐒𝐭𝐨𝐩𝐩𝐞𝐝 & 𝐔𝐧𝐛𝐨𝐮𝐧𝐝*  🛑  ║
╚══════════════════════════════╝
🌐 *𝐆𝐫𝐨𝐮𝐩*  : \`${targetGc}\`
⏹️ *𝐒𝐭𝐨𝐩𝐩𝐞𝐝* : *${stoppedCount}* loop(s)`
      });
    }

    if (cmd === 'gcinfo' && isGroup) {
      let meta = null;
      try { meta = await sock.groupMetadata(chat); } catch {}
      const mod = getGroupMod(chat);
      const memberCount = meta?.participants?.length || 'N/A';
      const subject = meta?.subject || chat;
      return sock.sendMessage(chat, {
        text: `╔══════════════════════════════╗
║  🛡️ *𝐆𝐫𝐨𝐮𝐩 𝐎𝐯𝐞𝐫𝐯𝐢𝐞𝐰*  🛡️  ║
╚══════════════════════════════╝
💬 *𝐍𝐚𝐦𝐞*      : *${subject}*
🆔 *𝐉𝐈𝐃*       : \`${chat}\`
👥 *𝐌𝐞𝐦𝐛𝐞𝐫𝐬*   : *${memberCount}*
🔗 *𝐀𝐧𝐭𝐢-𝐋𝐢𝐧𝐤* : \`${mod.antilink}\`
🔤 *𝐀𝐧𝐭𝐢-𝐖𝐨𝐫𝐝* : \`${mod.antiword ? 'ON' : 'OFF'}\` (${mod.bannedWords.length})
🌊 *𝐀𝐧𝐭𝐢-𝐒𝐩𝐚𝐦* : \`${mod.antispam ? 'ON' : 'OFF'}\`
🎉 *𝐖𝐞𝐥𝐜𝐨𝐦𝐞*  : \`${mod.welcome ? 'ON' : 'OFF'}\`
👋 *𝐆𝐨𝐨𝐝𝐛𝐲𝐞*   : \`${mod.goodbye ? 'ON' : 'OFF'}\``
      });
    }

    if (cmd === 'antilink' && isGroup) {
      const mode = (args[0] || '').toLowerCase();
      const mod = getGroupMod(chat);
      if (!['off', 'delete', 'warn', 'kick'].includes(mode)) {
        return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}antilink <off | delete | warn | kick>\`` });
      }
      mod.antilink = mode;
      saveGcMod();
      return sock.sendMessage(chat, { text: `🔗 *𝐀𝐧𝐭𝐢-𝐋𝐢𝐧𝐤* set to: *${mode.toUpperCase()}*` });
    }

    if (cmd === 'antiword' && isGroup) {
      const sub = (args[0] || '').toLowerCase();
      const mod = getGroupMod(chat);
      if (sub === 'on' || sub === 'off') {
        mod.antiword = (sub === 'on');
        saveGcMod();
        return sock.sendMessage(chat, { text: `🔤 *𝐀𝐧𝐭𝐢-𝐖𝐨𝐫𝐝* is now *${sub.toUpperCase()}*` });
      }
      if (sub === 'add') {
        const word = args.slice(1).join(' ').trim().toLowerCase();
        if (!word) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}antiword add <word>\`` });
        if (!mod.bannedWords.includes(word)) mod.bannedWords.push(word);
        mod.antiword = true;
        saveGcMod();
        return sock.sendMessage(chat, { text: `🔤 Added banned word: \`${word}\` (Anti-Word ON)` });
      }
      if (sub === 'rm') {
        const word = args.slice(1).join(' ').trim().toLowerCase();
        mod.bannedWords = mod.bannedWords.filter(w => w !== word);
        saveGcMod();
        return sock.sendMessage(chat, { text: `🗑️ Removed banned word: \`${word}\`` });
      }
      if (sub === 'list') {
        return sock.sendMessage(chat, {
          text: mod.bannedWords.length
            ? `🔤 *𝐁𝐚𝐧𝐧𝐞𝐝 𝐖𝐨𝐫𝐝𝐬*: ${mod.bannedWords.map(w => `\`${w}\``).join(', ')}`
            : '🔤 No banned words added.'
        });
      }
      return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}antiword <on | off | add <w> | rm <w> | list>\`` });
    }

    if (cmd === 'antispam' && isGroup) {
      const sub = (args[0] || '').toLowerCase();
      const mod = getGroupMod(chat);
      if (sub !== 'on' && sub !== 'off') {
        return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}antispam <on | off>\`` });
      }
      mod.antispam = (sub === 'on');
      saveGcMod();
      return sock.sendMessage(chat, { text: `🌊 *𝐀𝐧𝐭𝐢-𝐒𝐩𝐚𝐦* is now *${sub.toUpperCase()}*` });
    }

    if ((cmd === 'welcome' || cmd === 'goodbye') && isGroup) {
      const sub = (args[0] || '').toLowerCase();
      const mod = getGroupMod(chat);
      if (sub !== 'on' && sub !== 'off') {
        return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}${cmd} <on | off>\`` });
      }
      mod[cmd] = (sub === 'on');
      saveGcMod();
      const icon = cmd === 'welcome' ? '🎉' : '👋';
      return sock.sendMessage(chat, { text: `${icon} *${cmd.toUpperCase()}* is now *${sub.toUpperCase()}*` });
    }

    if ((cmd === 'lockgc' || cmd === 'unlockgc') && isGroup) {
      try {
        await sock.groupSettingUpdate(chat, cmd === 'lockgc' ? 'announcement' : 'not_announcement');
        return sock.sendMessage(chat, {
          text: cmd === 'lockgc' ? '🔐 *𝐆𝐫𝐨𝐮𝐩 𝐋𝐨𝐜𝐤𝐞𝐝* (Admins Only)' : '🔓 *𝐆𝐫𝐨𝐮𝐩 𝐔𝐧𝐥𝐨𝐜𝐤𝐞𝐝* (All Members)'
        });
      } catch {
        return sock.sendMessage(chat, { text: '✨ Failed to update group lock state (check bot admin rights).' });
      }
    }

    if (cmd === 'setname' && isGroup) {
      const newName = args.join(' ').trim();
      if (!newName) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}setname <new group name>\`` });
      try {
        await sock.groupUpdateSubject(chat, newName);
        return sock.sendMessage(chat, { text: `✏️ *𝐆𝐫𝐨𝐮𝐩 𝐍𝐚𝐦𝐞 𝐔𝐩𝐝𝐚𝐭𝐞𝐝*: *${newName}*` });
      } catch {
        return sock.sendMessage(chat, { text: '✨ Failed to update group name.' });
      }
    }

    if (cmd === 'setdesc' && isGroup) {
      const newDesc = args.join(' ').trim();
      if (!newDesc) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}setdesc <new description>\`` });
      try {
        await sock.groupUpdateDescription(chat, newDesc);
        return sock.sendMessage(chat, { text: '📝 *𝐆𝐫𝐨𝐮𝐩 𝐃𝐞𝐬𝐜𝐫𝐢𝐩𝐭𝐢𝐨𝐧 𝐔𝐩𝐝𝐚𝐭𝐞𝐝*' });
      } catch {
        return sock.sendMessage(chat, { text: '✨ Failed to update group description.' });
      }
    }

    if ((cmd === 'warn' || cmd === 'unwarn') && isGroup) {
      const ctx = m.message.extendedTextMessage?.contextInfo;
      const rawTarget = ctx?.participant || ctx?.mentionedJid?.[0] || normalizeJid(args[0]);
      const target = normalizeJid(rawTarget) || rawTarget;
      if (!target) return sock.sendMessage(chat, { text: `✨ Reply, tag, or pass JID + \`${PREFIX}${cmd}\`` });
      const mod = getGroupMod(chat);
      const key = jidKey(target);
      if (cmd === 'warn') {
        const reason = args.filter(a => !normalizeJid(a) && !a.startsWith('@')).join(' ').trim() || 'Rule violation';
        await handleGroupWarning(sock, chat, target, reason, true);
      } else {
        mod.warns[key] = 0;
        saveGcMod();
        return sock.sendMessage(chat, { text: `✅ *𝐖𝐚𝐫𝐧𝐢𝐧𝐠𝐬 𝐂𝐥𝐞𝐚𝐫𝐞𝐝* for @${key}`, mentions: [target] });
      }
      return;
    }

    if (cmd === 'purge') {
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.stanzaId) {
        try {
          await sock.sendMessage(chat, {
            delete: {
              remoteJid: chat,
              fromMe: jidKey(ctx.participant) === botNumber,
              id: ctx.stanzaId,
              participant: ctx.participant
            }
          });
          return sock.sendMessage(chat, { text: '🧹 *𝐌𝐞𝐬𝐬𝐚𝐠𝐞 𝐏𝐮𝐫𝐠𝐞𝐝*' });
        } catch {
          return sock.sendMessage(chat, { text: '✨ Unable to purge that message.' });
        }
      }
      return sock.sendMessage(chat, { text: `✨ Reply to a message with \`${PREFIX}purge\` to delete it.` });
    }

    if (cmd === 'menu' || cmd === 'help') {
      const totalOnline = getAllActiveSocks().length;
      return sock.sendMessage(chat, { text:
`╔════════════════════════════════════╗
║  🪩 *${BOT_DISPLAY}*  🪩  ║
║  ✨ 𝐏𝐫𝐞𝐟𝐢𝐱: *${PREFIX}*  •  🤖 𝐎𝐧𝐥𝐢𝐧𝐞: *${totalOnline}*   ║
╚════════════════════════════════════╝

*👑 𝐎𝐖𝐍𝐄𝐑, 𝐉𝐈𝐃 & 𝐓𝐀𝐑𝐆𝐄𝐓 𝐂𝐎𝐍𝐓𝐑𝐎𝐋*

• \`claim owner\` — Claim owner access in DM
• \`${PREFIX}selfkill\` — Release owner access in DM
• \`${PREFIX}pre <sym>\` — Change command prefix
• \`${PREFIX}crown / ${PREFIX}rmcrown\` — Add or remove sudo user
• \`${PREFIX}getjid\` — Get chat JID & target user JID
• \`${PREFIX}hadd <@user/JID/num>\` — Lock targets for loops
• \`${PREFIX}hrm <@user/JID/num>\` — Remove locked targets
• \`${PREFIX}startgc [ms>=5000] <link>\` — Bind target GC & safe delay
• \`${PREFIX}stopgc\` — Stop GC loops & unbind target GC
• \`${PREFIX}delay <ms>=${MIN_SAFE_DELAY_MS}\` — Update running & saved delay


*🛡️ 𝐆𝐑𝐎𝐔𝐏 𝐌𝐀𝐍𝐀𝐆𝐄𝐌𝐄𝐍𝐓 & 𝐆𝐔𝐀𝐑𝐃*

• \`${PREFIX}gcinfo\` — Group JID, members & guard states
• \`${PREFIX}antilink <off/delete/warn/kick>\` — Link guard
• \`${PREFIX}antiword <on/off/add/rm/list>\` — Word filter
• \`${PREFIX}antispam <on/off>\` — Flood protection
• \`${PREFIX}welcome <on/off>\` / \`${PREFIX}goodbye <on/off>\` — Join/leave alerts
• \`${PREFIX}lockgc\` / \`${PREFIX}unlockgc\` — Lock or unlock GC chat
• \`${PREFIX}setname <name>\` / \`${PREFIX}setdesc <text>\` — Edit GC details
• \`${PREFIX}warn [reason]\` / \`${PREFIX}unwarn\` — Warn & auto-kick (3/3)
• \`${PREFIX}purge\` — Delete replied message
• \`${PREFIX}add <num>\` / \`${PREFIX}kick\` — Add or remove member
• \`${PREFIX}promote\` / \`${PREFIX}demote\` — Admin role controls
• \`${PREFIX}detain\` / \`${PREFIX}undetain\` — Auto-delete user msgs


*🤖 𝐒𝐇𝐀𝐃𝐎𝐖 𝐁𝐎𝐓𝐒 & 𝐍𝐀𝐌𝐄 𝐒𝐘𝐍𝐂*

• \`${PREFIX}arise <num>\` — Pair & add shadow bot
• \`${PREFIX}shadowlist / ${PREFIX}shadows\` — List shadow bots
• \`${PREFIX}delbot <BOT1/num>\` — Delete shadow bot
• \`${PREFIX}release / ${PREFIX}rmrelease <bot>\` — Toggle self-control
• \`${PREFIX}nbname <name>\` — Update profile name (all numbers or solo bot)
• \`${PREFIX}leftshadows\` — Leave GC with all shadow bots
• \`${PREFIX}leftshadow <num/BOT1>\` — Leave GC with specific shadow bot


*⚡ 𝐓𝐀𝐆 & 𝐌𝐄𝐃𝐈𝐀 𝐋𝐎𝐎𝐏𝐒*

• \`${PREFIX}nika [ms] [target]\` / \`${PREFIX}nikastop\` — Nika tag loop (default 9s)
• \`${PREFIX}nteadd / ${PREFIX}ntetxtlist / ${PREFIX}ntetextrm / ${PREFIX}nteclear\` — NTE pool
• \`${PREFIX}nte start [ms] [target]\` / \`${PREFIX}ntestop\` — NTE tag loop (default 9s)
• \`${PREFIX}xsadd / ${PREFIX}xstxtlist / ${PREFIX}xstextrm / ${PREFIX}xsclear\` — XS media pool
• \`${PREFIX}xsstart [ms] [target]\` / \`${PREFIX}xsstop\` — XS media loop (default 12s)


*🔥 𝐂𝐎𝐔𝐍𝐓𝐄𝐑 & 𝐅𝐋𝐎𝐎𝐃 𝐋𝐎𝐎𝐏𝐒*

• \`${PREFIX}tgsadd / ${PREFIX}tgstxtlist / ${PREFIX}tgstextrm / ${PREFIX}tgsaddemj / ${PREFIX}tgsclear\` — TGS pool
• \`${PREFIX}tgsstart [ms] [target]\` / \`${PREFIX}tgsstop\` — TGS counter loop (default 12s)
• \`${PREFIX}hakiadd / ${PREFIX}hakitxtlist / ${PREFIX}hakitextrm / ${PREFIX}hakiaddemj / ${PREFIX}hakiclear\` — Haki pool
• \`${PREFIX}hakistart [ms]\` / \`${PREFIX}hakistop\` — Haki counter loop (default 12s)
• \`${PREFIX}csadd / ${PREFIX}cstxtlist / ${PREFIX}cstextrm / ${PREFIX}csclear\` — CS pool
• \`${PREFIX}csstart [ms]\` / \`${PREFIX}csstop\` — CS spam loop (default 9s)


*🪩 𝐂𝐇𝐀𝐎𝐒 & 𝐍𝐀𝐌𝐄 𝐋𝐎𝐎𝐏𝐒*

• \`${PREFIX}godnc <1-5> <ms> <name>\` / \`${PREFIX}godncstop\` — GodNC 5-mode loop (default 12s)
• \`${PREFIX}ultradesc <ms> <name>\` / \`${PREFIX}ultradescstop\` — UltraDesc loop (default 9s)
• \`${PREFIX}uniquespm <1/2/3> <ms> <name>\` / \`${PREFIX}uniquespmstop\` — UniqueSpm 3-mode loop (default 12s)
• \`${PREFIX}xd [ms]\` / \`${PREFIX}xdstop\` — XD loop (default 9s)
• \`${PREFIX}kid [ms]\` / \`${PREFIX}kidstop\` — Kid loop (default 9s)
• \`${PREFIX}park [ms]\` / \`${PREFIX}parkstop\` — Park loop (default 15s)


*🎯 𝐓𝐑𝐀𝐏𝐒 & 𝐀𝐔𝐓𝐎-𝐑𝐄𝐏𝐋𝐘*

• \`${PREFIX}sv [reply/JID]\` / \`${PREFIX}svstop\` — Reply-only trap on target
• \`${PREFIX}swipe [ms] [target]\` / \`${PREFIX}swipestop\` — Nonstop loop (default 12s) + auto-reply


*💎 𝐔𝐓𝐈𝐋𝐈𝐓𝐈𝐄𝐒 & 𝐒𝐘𝐒𝐓𝐄𝐌*

• \`${PREFIX}sticker / ${PREFIX}s [audio/quote]\` — Audio sticker or quote
• \`${PREFIX}check\` — Ping check
• \`${PREFIX}active\` — Active loops & bots
• \`${PREFIX}freeze\` — Stop all loops & detentions`
      });
    }

    if (cmd === 'check') {
      const s = Date.now();
      return sock.sendMessage(chat, { text: `⚡ *${BOT_DISPLAY}* • 𝐏𝐢𝐧𝐠: *${Date.now() - s}ms*` });
    }

    if (cmd === 'sticker' || cmd === 's') {
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const audioMsg = m.message?.audioMessage || quoted?.audioMessage;

      if (audioMsg) {
        try {
          const targetAudioMsg = m.message?.audioMessage
            ? m
            : {
                key: {
                  remoteJid: chat,
                  id: m.message.extendedTextMessage.contextInfo.stanzaId,
                  participant: m.message.extendedTextMessage.contextInfo.participant
                },
                message: quoted
              };

          const audioBuffer = await downloadMediaMessage(
            targetAudioMsg,
            'buffer',
            {},
            { logger: pino({ level: 'silent' }), reuploadRequest: sock.updateMediaMessage }
          );

          return sock.sendMessage(chat, {
            audio: audioBuffer,
            mimetype: audioMsg.mimetype || 'audio/ogg; codecs=opus',
            ptt: Boolean(audioMsg.ptt)
          }, { quoted: m });
        } catch (err) {
          return sock.sendMessage(chat, { text: '✨ Audio sticker error: ' + err.message });
        }
      }

      const quotedText = quoted?.conversation || quoted?.extendedTextMessage?.text || '';
      const quote = args.join(' ') || quotedText || 'Stay sharp, move smart, and own the moment.';
      const stickerText = `╔══════════════════════════════╗\n║  💎 *${BOT_DISPLAY}*  💎  ║\n╚══════════════════════════════╝\n\n"${quote}"\n\n✨ ${getFreshTagline()}`;
      return sock.sendMessage(chat, { text: stickerText });
    }

    if (cmd === 'add' && isGroup) {
      const num = normalizeNum(args[0]);
      if (!num) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}add 91xxxxxxxxxx\`` });
      const jid = `${num}@s.whatsapp.net`;
      try {
        await sock.groupParticipantsUpdate(chat, [jid], 'add');
        return sock.sendMessage(chat, { text: `➕ 𝐀𝐝𝐝𝐞𝐝 @${num}`, mentions: [jid] });
      } catch { return sock.sendMessage(chat, { text: '✨ Unable to add member.' }); }
    }

    if (cmd === 'kick' && isGroup) {
      let target = null;
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.participant) target = normalizeJid(ctx.participant) || ctx.participant;
      else if (ctx?.mentionedJid?.[0]) target = normalizeJid(ctx.mentionedJid[0]) || ctx.mentionedJid[0];
      else if (args[0]) target = normalizeJid(args[0]);
      if (!target) return sock.sendMessage(chat, { text: '✨ Reply, tag, or pass JID/number.' });
      try {
        await sock.groupParticipantsUpdate(chat, [target], 'remove');
        return sock.sendMessage(chat, { text: `🥾 𝐊𝐢𝐜𝐤𝐞𝐝 @${jidKey(target)}`, mentions: [target] });
      } catch { return sock.sendMessage(chat, { text: '✨ Unable to kick member.' }); }
    }

    if (cmd === 'promote' && isGroup) {
      let target = null;
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.participant) target = normalizeJid(ctx.participant) || ctx.participant;
      else if (ctx?.mentionedJid?.[0]) target = normalizeJid(ctx.mentionedJid[0]) || ctx.mentionedJid[0];
      else if (args[0]) target = normalizeJid(args[0]);
      if (!target) return sock.sendMessage(chat, { text: '✨ Reply, tag, or pass JID/number.' });
      try {
        await sock.groupParticipantsUpdate(chat, [target], 'promote');
        return sock.sendMessage(chat, { text: `⬆️ 𝐏𝐫𝐨𝐦𝐨𝐭𝐞𝐝 @${jidKey(target)}`, mentions: [target] });
      } catch { return sock.sendMessage(chat, { text: '✨ Unable to promote.' }); }
    }

    if (cmd === 'demote' && isGroup) {
      let target = null;
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.participant) target = normalizeJid(ctx.participant) || ctx.participant;
      else if (ctx?.mentionedJid?.[0]) target = normalizeJid(ctx.mentionedJid[0]) || ctx.mentionedJid[0];
      else if (args[0]) target = normalizeJid(args[0]);
      if (!target) return sock.sendMessage(chat, { text: '✨ Reply, tag, or pass JID/number.' });
      try {
        await sock.groupParticipantsUpdate(chat, [target], 'demote');
        return sock.sendMessage(chat, { text: `⬇️ 𝐃𝐞𝐦𝐨𝐭𝐞𝐝 @${jidKey(target)}`, mentions: [target] });
      } catch { return sock.sendMessage(chat, { text: '✨ Unable to demote.' }); }
    }

    if (cmd === 'detain') {
      let targetJid = null;
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.participant) targetJid = normalizeJid(ctx.participant) || ctx.participant;
      else if (ctx?.mentionedJid?.[0]) targetJid = normalizeJid(ctx.mentionedJid[0]) || ctx.mentionedJid[0];
      else if (args[0]) targetJid = normalizeJid(args[0]);
      if (!targetJid) return sock.sendMessage(chat, { text: '✨ Reply, tag, or pass JID/number.' });
      detainedUsers.add(targetJid);
      detainedUsers.add(jidKey(targetJid));
      return sock.sendMessage(chat, { text: `🔒 𝐃𝐞𝐭𝐚𝐢𝐧𝐞𝐝 @${jidKey(targetJid)}`, mentions: [targetJid] });
    }
    if (cmd === 'undetain') {
      let targetJid = null;
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.participant) targetJid = normalizeJid(ctx.participant) || ctx.participant;
      else if (ctx?.mentionedJid?.[0]) targetJid = normalizeJid(ctx.mentionedJid[0]) || ctx.mentionedJid[0];
      else if (args[0]) targetJid = normalizeJid(args[0]);
      if (!targetJid) return sock.sendMessage(chat, { text: '✨ Reply, tag, or pass JID/number.' });
      detainedUsers.delete(targetJid);
      detainedUsers.delete(jidKey(targetJid));
      return sock.sendMessage(chat, { text: `🔓 𝐔𝐧𝐝𝐞𝐭𝐚𝐢𝐧𝐞𝐝 @${jidKey(targetJid)}`, mentions: [targetJid] });
    }

    if (cmd === 'arise') {
      const num = normalizeNum(args[0]);
      if (!num || num.length < 10) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}arise 91xxxxxxxxxx\`` });
      const res = await botManager.addBot(num, chat);
      return sock.sendMessage(chat, { text: res });
    }
    if (cmd === 'shadowlist' || cmd === 'shadows') {
      const bots = botManager.commandBus.getAllBots();
      if (!bots.length) return sock.sendMessage(chat, { text: '📭 No bots added yet.' });
      let t = `╔══════════════════════════════╗\n║  🤖 *𝐒𝐡𝐚𝐝𝐨𝐰 𝐁𝐨𝐭𝐬 (${bots.length})*  🤖  ║\n╚══════════════════════════════╝\n`;
      bots.forEach(b => t += `✦ ${b.connected ? '🟢' : '🔴'} *${b.botId}* ➔ +${b.phoneNumber}\n`);
      return sock.sendMessage(chat, { text: t.trim() });
    }
    if (cmd === 'delbot') {
      const t = args[0];
      if (!t) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}delbot <BOT1 / number>\`` });
      if (t.toUpperCase().startsWith('BOT')) {
        botManager.removeBot(t.toUpperCase());
        return sock.sendMessage(chat, { text: `🗑️ 𝐑𝐞𝐦𝐨𝐯𝐞𝐝 *${t.toUpperCase()}*` });
      }
      const num = normalizeNum(t);
      let c = 0;
      for (const [id, b] of botManager.bots) {
        if (b.phoneNumber === num) { botManager.removeBot(id); c++; }
      }
      return sock.sendMessage(chat, { text: c ? `🗑️ Removed ${c} bot(s).` : '✨ Bot not found.' });
    }

    if (cmd === 'tgsadd') {
      const t = args.join(' ').trim();
      if (!t) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}tgsadd <text>\`` });
      tgsTextPool.push(t);
      saveJson(TGS_TEXT_FILE, tgsTextPool);
      return sock.sendMessage(chat, { text: `✨ TGS text saved (*${tgsTextPool.length}*)` });
    }
    if (cmd === 'tgstxtlist') {
      return sock.sendMessage(chat, { text: formatTextList('TGS TEXTS', tgsTextPool) });
    }
    if (cmd === 'tgstextrm') {
      const q = args.join(' ').trim();
      if (!q) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}tgstextrm <index_or_text>\`` });
      const res = removeFromPool(tgsTextPool, q);
      if (!res.removed) return sock.sendMessage(chat, { text: '✨ Text not found.' });
      tgsTextPool = res.pool;
      saveJson(TGS_TEXT_FILE, tgsTextPool);
      return sock.sendMessage(chat, { text: `🗑️ Removed: "${res.removed}"` });
    }
    if (cmd === 'tgsaddemj') {
      if (!args.length) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}tgsaddemj ✨ 💎 🪩\`` });
      tgsEmojiPool = args;
      saveJson(TGS_EMOJI_FILE, tgsEmojiPool);
      return sock.sendMessage(chat, { text: `✨ TGS emojis set: ${tgsEmojiPool.join(' ')}` });
    }
    if (cmd === 'tgsclear') {
      tgsTextPool = []; tgsEmojiPool = [];
      saveJson(TGS_TEXT_FILE, []); saveJson(TGS_EMOJI_FILE, []);
      tgsTextIndex = 0;
      return sock.sendMessage(chat, { text: '🗑️ TGS pool cleared.' });
    }
    if (cmd === 'tgsstart') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) return sock.sendMessage(chat, { text: `✨ Bind GC via \`${PREFIX}startgc [ms] <link>\` or use in a group.` });
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, HEAVY_LOOP_DELAY_MS);
      const targets = extractTargets(m, args, targetChat, senderNum);
      if (!targets.length) return sock.sendMessage(chat, { text: `✨ Lock targets via \`${PREFIX}hadd\` or pass target/JID.` });
      if (!tgsTextPool.length) return sock.sendMessage(chat, { text: `✨ Add text via \`${PREFIX}tgsadd <text>\`` });

      const key = 'tgs:' + targetChat;
      if (loopEntries.has(key)) return sock.sendMessage(chat, { text: '✨ TGS is already running.' });

      tgsCounters.set(key, 0);
      const { tags, mentions } = formatTargetMentions(targets);

      const startTgs = (delayVal) => {
        startManagedLoop({
          key,
          type: 'tgs',
          chat: targetChat,
          delayMs: delayVal,
          restartFn: (newMs) => startTgs(newMs),
          tickFn: async (runId) => {
            await delay(getRandomJitterMs(1000, 3000));
            if (!isLoopStillActive(key, runId)) return;
            let count = tgsCounters.get(key) || 0;
            count++;
            tgsCounters.set(key, count);

            const emoji = tgsEmojiPool.length ? getRandomEmoji(tgsEmojiPool) : '✨';
            const currentText = tgsTextPool[tgsTextIndex] || '';
            tgsTextIndex = (tgsTextIndex + 1) % tgsTextPool.length;
            const msg = `${tags}\n\n${currentText}\n\n[[ ${count} ]] ${emoji}`;

            for (const s of getAllActiveSocks()) {
              if (!isLoopStillActive(key, runId)) return;
              await sendWithExactTyping(s, targetChat, delayVal, { text: msg, mentions }, {}, { key, runId });
            }
          }
        });
      };

      startTgs(d);
      await sendTargetGcNotice(sock, chat, targetChat, makeStartBanner('TGS', `${targets.length} Target(s) • ${d}ms`));
      return;
    }
    if (cmd === 'tgsstop') {
      const targetChat = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const key = 'tgs:' + targetChat;
      if (!stopLoopByKey(key)) return sock.sendMessage(chat, { text: '✨ TGS is not running.' });
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('TGS'));
      return;
    }

    if (cmd === 'hakiadd') {
      const t = args.join(' ').trim();
      if (!t) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}hakiadd <text>\`` });
      hakiTextPool.push(t);
      saveJson(HAKI_TEXT_FILE, hakiTextPool);
      return sock.sendMessage(chat, { text: `✨ Haki text saved (*${hakiTextPool.length}*)` });
    }
    if (cmd === 'hakitxtlist') {
      return sock.sendMessage(chat, { text: formatTextList('HAKI TEXTS', hakiTextPool) });
    }
    if (cmd === 'hakitextrm') {
      const q = args.join(' ').trim();
      if (!q) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}hakitextrm <index_or_text>\`` });
      const res = removeFromPool(hakiTextPool, q);
      if (!res.removed) return sock.sendMessage(chat, { text: '✨ Text not found.' });
      hakiTextPool = res.pool;
      saveJson(HAKI_TEXT_FILE, hakiTextPool);
      return sock.sendMessage(chat, { text: `🗑️ Removed: "${res.removed}"` });
    }
    if (cmd === 'hakiaddemj') {
      if (!args.length) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}hakiaddemj ✨ 💎 🪩\`` });
      hakiEmojiPool = args;
      saveJson(HAKI_EMOJI_FILE, hakiEmojiPool);
      return sock.sendMessage(chat, { text: `✨ Haki emojis set: ${hakiEmojiPool.join(' ')}` });
    }
    if (cmd === 'hakiclear') {
      hakiTextPool = []; hakiEmojiPool = [];
      saveJson(HAKI_TEXT_FILE, []); saveJson(HAKI_EMOJI_FILE, []);
      hakiTextIndex = 0;
      return sock.sendMessage(chat, { text: '🗑️ Haki pool cleared.' });
    }
    if (cmd === 'hakistart') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) return sock.sendMessage(chat, { text: `✨ Bind GC via \`${PREFIX}startgc [ms] <link>\` or use in a group.` });
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, HEAVY_LOOP_DELAY_MS);
      if (!hakiTextPool.length) return sock.sendMessage(chat, { text: `✨ Add text via \`${PREFIX}hakiadd <text>\`` });

      const key = 'haki:' + targetChat;
      if (loopEntries.has(key)) return sock.sendMessage(chat, { text: '✨ Haki is already running.' });

      hakiCounters.set(key, 0);

      const startHaki = (delayVal) => {
        startManagedLoop({
          key,
          type: 'haki',
          chat: targetChat,
          delayMs: delayVal,
          restartFn: (newMs) => startHaki(newMs),
          tickFn: async (runId) => {
            await delay(getRandomJitterMs(1000, 3000));
            if (!isLoopStillActive(key, runId)) return;
            let count = hakiCounters.get(key) || 0;
            count++;
            hakiCounters.set(key, count);

            const emoji = hakiEmojiPool.length ? getRandomEmoji(hakiEmojiPool) : '✨';
            const currentText = hakiTextPool[hakiTextIndex] || '';
            hakiTextIndex = (hakiTextIndex + 1) % hakiTextPool.length;
            const msg = `${currentText}\n\n[[ ${count} ]] ${emoji}`;

            for (const s of getAllActiveSocks()) {
              if (!isLoopStillActive(key, runId)) return;
              await sendWithExactTyping(s, targetChat, delayVal, { text: msg }, {}, { key, runId });
            }
          }
        });
      };

      startHaki(d);
      await sendTargetGcNotice(sock, chat, targetChat, makeStartBanner('HAKI', `${d}ms`));
      return;
    }
    if (cmd === 'hakistop') {
      const targetChat = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const key = 'haki:' + targetChat;
      if (!stopLoopByKey(key)) return sock.sendMessage(chat, { text: '✨ Haki is not running.' });
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('HAKI'));
      return;
    }

    if (cmd === 'csadd') {
      const t = args.join(' ').trim();
      if (!t) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}csadd <text>\`` });
      csTextPool.push(t);
      saveJson(CS_TEXT_FILE, csTextPool);
      return sock.sendMessage(chat, { text: `✨ CS text saved (*${csTextPool.length}*)` });
    }
    if (cmd === 'cstxtlist') {
      return sock.sendMessage(chat, { text: formatTextList('CS TEXTS', csTextPool) });
    }
    if (cmd === 'cstextrm') {
      const q = args.join(' ').trim();
      if (!q) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}cstextrm <index_or_text>\`` });
      const res = removeFromPool(csTextPool, q);
      if (!res.removed) return sock.sendMessage(chat, { text: '✨ Text not found.' });
      csTextPool = res.pool;
      saveJson(CS_TEXT_FILE, csTextPool);
      return sock.sendMessage(chat, { text: `🗑️ Removed: "${res.removed}"` });
    }
    if (cmd === 'csclear') {
      csTextPool = []; saveJson(CS_TEXT_FILE, []); csTextIndex = 0;
      return sock.sendMessage(chat, { text: '🗑️ CS pool cleared.' });
    }
    if (cmd === 'csstart') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) return sock.sendMessage(chat, { text: `✨ Bind GC via \`${PREFIX}startgc [ms] <link>\` or use in a group.` });
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, DEFAULT_LOOP_DELAY_MS);
      if (!csTextPool.length) return sock.sendMessage(chat, { text: `✨ Add text via \`${PREFIX}csadd <text>\`` });
      const key = 'cs:' + targetChat;
      if (loopEntries.has(key)) return sock.sendMessage(chat, { text: '✨ CS is already running.' });

      const startCs = (delayVal) => {
        startManagedLoop({
          key,
          type: 'cs',
          chat: targetChat,
          delayMs: delayVal,
          restartFn: (newMs) => startCs(newMs),
          tickFn: async (runId) => {
            await delay(getRandomJitterMs(1000, 3000));
            if (!isLoopStillActive(key, runId)) return;
            const msg = csTextPool[csTextIndex];
            csTextIndex = (csTextIndex + 1) % csTextPool.length;
            for (const s of getAllActiveSocks()) {
              if (!isLoopStillActive(key, runId)) return;
              await sendWithExactTyping(s, targetChat, delayVal, { text: msg }, {}, { key, runId });
            }
          }
        });
      };

      startCs(d);
      await sendTargetGcNotice(sock, chat, targetChat, makeStartBanner('CS', `${d}ms`));
      return;
    }
    if (cmd === 'csstop') {
      const targetChat = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const key = 'cs:' + targetChat;
      if (!stopLoopByKey(key)) return sock.sendMessage(chat, { text: '✨ CS is not running.' });
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('CS'));
      return;
    }

    if (cmd === 'nteadd') {
      const t = args.join(' ').trim();
      if (!t) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}nteadd <text>\`` });
      nteTextPool.push(t);
      saveJson(NTE_TEXT_FILE, nteTextPool);
      return sock.sendMessage(chat, { text: `✨ NTE text saved (*${nteTextPool.length}*)` });
    }
    if (cmd === 'ntetxtlist') {
      return sock.sendMessage(chat, { text: formatTextList('NTE TEXTS', nteTextPool) });
    }
    if (cmd === 'ntetextrm') {
      const q = args.join(' ').trim();
      if (!q) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}ntetextrm <index_or_text>\`` });
      const res = removeFromPool(nteTextPool, q);
      if (!res.removed) return sock.sendMessage(chat, { text: '✨ Text not found.' });
      nteTextPool = res.pool;
      saveJson(NTE_TEXT_FILE, nteTextPool);
      return sock.sendMessage(chat, { text: `🗑️ Removed: "${res.removed}"` });
    }
    if (cmd === 'nteclear') {
      nteTextPool = []; saveJson(NTE_TEXT_FILE, []); nteTextIndex = 0;
      return sock.sendMessage(chat, { text: '🗑️ NTE pool cleared.' });
    }
    if (cmd === 'nte' && args[0]?.toLowerCase() === 'start') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) return sock.sendMessage(chat, { text: `✨ Bind GC via \`${PREFIX}startgc [ms] <link>\` or use in a group.` });
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[1], senderNum, DEFAULT_LOOP_DELAY_MS);
      const targets = extractTargets(m, args.slice(1), targetChat, senderNum);
      if (!targets.length) return sock.sendMessage(chat, { text: `✨ Lock targets via \`${PREFIX}hadd\` or pass target/JID.` });
      if (!nteTextPool.length) return sock.sendMessage(chat, { text: `✨ Add text via \`${PREFIX}nteadd <text>\`` });

      const key = 'nte:' + targetChat;
      if (loopEntries.has(key)) return sock.sendMessage(chat, { text: '✨ NTE is already running.' });

      const { tags, mentions } = formatTargetMentions(targets);

      const startNte = (delayVal) => {
        startManagedLoop({
          key,
          type: 'nte',
          chat: targetChat,
          delayMs: delayVal,
          restartFn: (newMs) => startNte(newMs),
          tickFn: async (runId) => {
            await delay(getRandomJitterMs(1000, 3000));
            if (!isLoopStillActive(key, runId)) return;
            const msg = `${tags}\n\n${nteTextPool[nteTextIndex]}`;
            nteTextIndex = (nteTextIndex + 1) % nteTextPool.length;
            for (const s of getAllActiveSocks()) {
              if (!isLoopStillActive(key, runId)) return;
              await sendWithExactTyping(s, targetChat, delayVal, { text: msg, mentions }, {}, { key, runId });
            }
          }
        });
      };

      startNte(d);
      await sendTargetGcNotice(sock, chat, targetChat, makeStartBanner('NTE', `${targets.length} Target(s) • ${d}ms`));
      return;
    }
    if (cmd === 'ntestop') {
      const targetChat = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const key = 'nte:' + targetChat;
      if (!stopLoopByKey(key)) return sock.sendMessage(chat, { text: '✨ NTE is not running.' });
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('NTE'));
      return;
    }

    if (cmd === 'xsadd') {
      const isImg = m.message.imageMessage || m.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage;
      if (!isImg) return sock.sendMessage(chat, { text: '✨ Reply to an image to save XS media.' });
      try {
        let msg = m;
        if (m.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage) {
          msg = {
            key: { remoteJid: chat, id: m.message.extendedTextMessage.contextInfo.stanzaId, participant: m.message.extendedTextMessage.contextInfo.participant },
            message: m.message.extendedTextMessage.contextInfo.quotedMessage
          };
        }
        xsImageBuffer = await downloadMediaMessage(msg, 'buffer', {}, { logger: pino({ level: 'silent' }), reuploadRequest: sock.updateMediaMessage });
        const t = args.join(' ').trim();
        if (t) {
          xsTextPool.push(t);
          saveJson(XS_TEXT_FILE, xsTextPool);
        }
        return sock.sendMessage(chat, { text: `✨ XS media saved (*${xsTextPool.length}* texts)` });
      } catch (e) {
        return sock.sendMessage(chat, { text: '✨ XS error: ' + e.message });
      }
    }
    if (cmd === 'xstxtlist') {
      return sock.sendMessage(chat, { text: formatTextList('XS TEXTS', xsTextPool) });
    }
    if (cmd === 'xstextrm') {
      const q = args.join(' ').trim();
      if (!q) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}xstextrm <index_or_text>\`` });
      const res = removeFromPool(xsTextPool, q);
      if (!res.removed) return sock.sendMessage(chat, { text: '✨ Text not found.' });
      xsTextPool = res.pool;
      saveJson(XS_TEXT_FILE, xsTextPool);
      return sock.sendMessage(chat, { text: `🗑️ Removed: "${res.removed}"` });
    }
    if (cmd === 'xsclear') {
      xsTextPool = []; xsImageBuffer = null; saveJson(XS_TEXT_FILE, []); xsTextIndex = 0;
      return sock.sendMessage(chat, { text: '🗑️ XS pool cleared.' });
    }
    if (cmd === 'xsstart') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) return sock.sendMessage(chat, { text: `✨ Bind GC via \`${PREFIX}startgc [ms] <link>\` or use in a group.` });
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, HEAVY_LOOP_DELAY_MS);
      const targets = extractTargets(m, args, targetChat, senderNum);
      if (!targets.length) return sock.sendMessage(chat, { text: `✨ Lock targets via \`${PREFIX}hadd\` or pass target/JID.` });
      if (!xsImageBuffer) return sock.sendMessage(chat, { text: `✨ Save image via \`${PREFIX}xsadd\`` });
      if (!xsTextPool.length) return sock.sendMessage(chat, { text: `✨ Add caption via \`${PREFIX}xsadd <text>\`` });

      const key = 'xs:' + targetChat;
      if (loopEntries.has(key)) return sock.sendMessage(chat, { text: '✨ XS is already running.' });

      const { tags, mentions } = formatTargetMentions(targets);

      const startXs = (delayVal) => {
        startManagedLoop({
          key,
          type: 'xs',
          chat: targetChat,
          delayMs: delayVal,
          restartFn: (newMs) => startXs(newMs),
          tickFn: async (runId) => {
            await delay(getRandomJitterMs(1000, 3000));
            if (!isLoopStillActive(key, runId)) return;
            const caption = `${tags}\n\n${xsTextPool[xsTextIndex]}`;
            xsTextIndex = (xsTextIndex + 1) % xsTextPool.length;
            for (const s of getAllActiveSocks()) {
              if (!isLoopStillActive(key, runId)) return;
              await sendWithExactTyping(s, targetChat, delayVal, { image: xsImageBuffer, caption, mentions }, {}, { key, runId });
            }
          }
        });
      };

      startXs(d);
      await sendTargetGcNotice(sock, chat, targetChat, makeStartBanner('XS', `${targets.length} Target(s) • ${d}ms`));
      return;
    }
    if (cmd === 'xsstop') {
      const targetChat = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const key = 'xs:' + targetChat;
      if (!stopLoopByKey(key)) return sock.sendMessage(chat, { text: '✨ XS is not running.' });
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('XS'));
      return;
    }

    if (cmd === 'nika') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) return sock.sendMessage(chat, { text: `✨ Bind GC via \`${PREFIX}startgc [ms] <link>\` or use in a group.` });
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, DEFAULT_LOOP_DELAY_MS);
      const targets = extractTargets(m, args, targetChat, senderNum);
      if (!targets.length) return sock.sendMessage(chat, { text: `✨ Lock targets via \`${PREFIX}hadd\` or pass target/JID.` });

      const key = 'nika:' + targetChat;
      if (loopEntries.has(key)) return sock.sendMessage(chat, { text: '✨ Nika is already running.' });

      const { tags, mentions } = formatTargetMentions(targets);

      const startNika = (delayVal) => {
        startManagedLoop({
          key,
          type: 'nika',
          chat: targetChat,
          delayMs: delayVal,
          restartFn: (newMs) => startNika(newMs),
          tickFn: async (runId) => {
            await delay(getRandomJitterMs(1000, 3000));
            if (!isLoopStillActive(key, runId)) return;
            const msg = `${tags}\n\n${nikaTextPool[nikaTextIndex]}`;
            nikaTextIndex = (nikaTextIndex + 1) % nikaTextPool.length;
            for (const s of getAllActiveSocks()) {
              if (!isLoopStillActive(key, runId)) return;
              await sendWithExactTyping(s, targetChat, delayVal, { text: msg, mentions }, {}, { key, runId });
            }
          }
        });
      };

      startNika(d);
      await sendTargetGcNotice(sock, chat, targetChat, makeStartBanner('NIKA', `${targets.length} Target(s) • ${d}ms`));
      return;
    }
    if (cmd === 'nikastop') {
      const targetChat = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const key = 'nika:' + targetChat;
      if (!stopLoopByKey(key)) return sock.sendMessage(chat, { text: '✨ Nika is not running.' });
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('NIKA'));
      return;
    }

    if (cmd === 'xd') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) return sock.sendMessage(chat, { text: `✨ Bind GC via \`${PREFIX}startgc [ms] <link>\` or use in a group.` });
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, DEFAULT_LOOP_DELAY_MS);

      const key = 'xd:' + targetChat;
      if (loopEntries.has(key)) return sock.sendMessage(chat, { text: '✨ XD is already running.' });

      const startXd = (delayVal) => {
        startManagedLoop({
          key,
          type: 'xd',
          chat: targetChat,
          delayMs: delayVal,
          restartFn: (newMs) => startXd(newMs),
          tickFn: async (runId) => {
            await delay(getRandomJitterMs(1000, 3000));
            if (!isLoopStillActive(key, runId)) return;
            const msg = xdTextPool[xdTextIndex];
            xdTextIndex = (xdTextIndex + 1) % xdTextPool.length;
            for (const s of getAllActiveSocks()) {
              if (!isLoopStillActive(key, runId)) return;
              await sendWithExactTyping(s, targetChat, delayVal, { text: msg }, {}, { key, runId });
            }
          }
        });
      };

      startXd(d);
      await sendTargetGcNotice(sock, chat, targetChat, makeStartBanner('XD', `${d}ms`));
      return;
    }
    if (cmd === 'xdstop') {
      const targetChat = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const key = 'xd:' + targetChat;
      if (!stopLoopByKey(key)) return sock.sendMessage(chat, { text: '✨ XD is not running.' });
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('XD'));
      return;
    }

    if (cmd === 'kid') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) return sock.sendMessage(chat, { text: `✨ Bind GC via \`${PREFIX}startgc [ms] <link>\` or use in a group.` });
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, DEFAULT_LOOP_DELAY_MS);

      const key = 'kid:' + targetChat;
      if (loopEntries.has(key)) return sock.sendMessage(chat, { text: '✨ Kid is already running.' });

      const startKid = (delayVal) => {
        startManagedLoop({
          key,
          type: 'kid',
          chat: targetChat,
          delayMs: delayVal,
          restartFn: (newMs) => startKid(newMs),
          tickFn: async (runId) => {
            await delay(getRandomJitterMs(1000, 3000));
            if (!isLoopStillActive(key, runId)) return;
            const msg = kidTextPool[kidTextIndex];
            kidTextIndex = (kidTextIndex + 1) % kidTextPool.length;
            for (const s of getAllActiveSocks()) {
              if (!isLoopStillActive(key, runId)) return;
              await sendWithExactTyping(s, targetChat, delayVal, { text: msg }, {}, { key, runId });
            }
          }
        });
      };

      startKid(d);
      await sendTargetGcNotice(sock, chat, targetChat, makeStartBanner('KID', `${d}ms`));
      return;
    }
    if (cmd === 'kidstop') {
      const targetChat = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const key = 'kid:' + targetChat;
      if (!stopLoopByKey(key)) return sock.sendMessage(chat, { text: '✨ Kid is not running.' });
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('KID'));
      return;
    }

    if (cmd === 'park') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) return sock.sendMessage(chat, { text: `✨ Bind GC via \`${PREFIX}startgc [ms] <link>\` or use in a group.` });
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, DEFAULT_PARK_DELAY_MS);
      const key = 'park:' + targetChat;
      if (loopEntries.has(key)) return sock.sendMessage(chat, { text: '✨ Park is already running.' });

      const startPark = (delayVal) => {
        startManagedLoop({
          key,
          type: 'park',
          chat: targetChat,
          delayMs: delayVal,
          restartFn: (newMs) => startPark(newMs),
          tickFn: async (runId) => {
            await delay(getRandomJitterMs(1500, 3500));
            if (!isLoopStillActive(key, runId)) return;
            for (const s of getAllActiveSocks()) {
              if (!isLoopStillActive(key, runId)) return;
              await sendWithExactTyping(s, targetChat, delayVal, { text: `🪩 *${BOT_DISPLAY}* • 𝐙𝐨𝐧𝐞 𝐋𝐨𝐜𝐤𝐞𝐝` }, {}, { key, runId });
            }
          }
        });
      };

      startPark(d);
      await sendTargetGcNotice(sock, chat, targetChat, makeStartBanner('PARK', `${d}ms`));
      return;
    }
    if (cmd === 'parkstop') {
      const targetChat = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const key = 'park:' + targetChat;
      if (!stopLoopByKey(key)) return sock.sendMessage(chat, { text: '✨ Park is not running.' });
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('PARK'));
      return;
    }

    if (cmd === 'godnc') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) return sock.sendMessage(chat, { text: `✨ Bind GC via \`${PREFIX}startgc [ms] <link>\` or use in a group.` });
      const targetChat = resolved.targetChat;
      const mode = parseInt(args[0], 10);
      const d = resolveDelayMs(args[1], senderNum, HEAVY_LOOP_DELAY_MS);
      const customName = args.slice(2).join(' ').trim() || 'TARGET';

      const pools = {
        1: godncTextPool,
        2: godnc2TextPool,
        3: godnc3TextPool,
        4: godnc4TextPool,
        5: godnc5TextPool
      };
      const pool = pools[mode];
      if (!pool || !pool.length) {
        return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}godnc <1-5> <ms> <name>\`` });
      }

      const key = 'godnc:' + targetChat;
      if (loopEntries.has(key)) return sock.sendMessage(chat, { text: '✨ GodNC is already running.' });

      let idx = 0;
      const startGodnc = (delayVal) => {
        startManagedLoop({
          key,
          type: 'godnc',
          chat: targetChat,
          delayMs: delayVal,
          restartFn: (newMs) => startGodnc(newMs),
          tickFn: async (runId) => {
            await delay(getRandomJitterMs(1000, 3000));
            if (!isLoopStillActive(key, runId)) return;
            const raw = pool[idx % pool.length];
            idx++;
            const msg = raw.replace(/\{target\}/g, customName);
            for (const s of getAllActiveSocks()) {
              if (!isLoopStillActive(key, runId)) return;
              await sendWithExactTyping(s, targetChat, delayVal, { text: msg }, {}, { key, runId });
            }
          }
        });
      };

      startGodnc(d);
      await sendTargetGcNotice(sock, chat, targetChat, makeStartBanner(`GODNC-${mode}`, `${customName} • ${d}ms`));
      return;
    }
    if (cmd === 'godncstop') {
      const targetChat = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const key = 'godnc:' + targetChat;
      if (!stopLoopByKey(key)) return sock.sendMessage(chat, { text: '✨ GodNC is not running.' });
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('GODNC'));
      return;
    }

    if (cmd === 'ultradesc') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) return sock.sendMessage(chat, { text: `✨ Bind GC via \`${PREFIX}startgc [ms] <link>\` or use in a group.` });
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, DEFAULT_LOOP_DELAY_MS);
      const customName = args.slice(1).join(' ').trim() || 'TARGET';
      const key = 'ultradesc:' + targetChat;
      if (loopEntries.has(key)) return sock.sendMessage(chat, { text: '✨ UltraDesc is already running.' });

      const startUltradesc = (delayVal) => {
        startManagedLoop({
          key,
          type: 'ultradesc',
          chat: targetChat,
          delayMs: delayVal,
          restartFn: (newMs) => startUltradesc(newMs),
          tickFn: async (runId) => {
            await delay(getRandomJitterMs(1000, 3000));
            if (!isLoopStillActive(key, runId)) return;
            const msg = ultradescTextPool[ultradescTextIndex].replace(/\{target\}/g, customName);
            ultradescTextIndex = (ultradescTextIndex + 1) % ultradescTextPool.length;
            for (const s of getAllActiveSocks()) {
              if (!isLoopStillActive(key, runId)) return;
              await sendWithExactTyping(s, targetChat, delayVal, { text: msg }, {}, { key, runId });
            }
          }
        });
      };

      startUltradesc(d);
      await sendTargetGcNotice(sock, chat, targetChat, makeStartBanner('ULTRADESC', `${customName} • ${d}ms`));
      return;
    }
    if (cmd === 'ultradescstop') {
      const targetChat = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const key = 'ultradesc:' + targetChat;
      if (!stopLoopByKey(key)) return sock.sendMessage(chat, { text: '✨ UltraDesc is not running.' });
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('ULTRADESC'));
      return;
    }

    if (cmd === 'uniquespm') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) return sock.sendMessage(chat, { text: `✨ Bind GC via \`${PREFIX}startgc [ms] <link>\` or use in a group.` });
      const targetChat = resolved.targetChat;
      const mode = parseInt(args[0], 10);
      const d = resolveDelayMs(args[1], senderNum, HEAVY_LOOP_DELAY_MS);
      const customName = args.slice(2).join(' ').trim() || 'TARGET';
      const pools = { 1: uniquespmTextPool, 2: uniquespm2TextPool, 3: uniquespm3TextPool };
      const pool = pools[mode];
      if (!pool) return sock.sendMessage(chat, { text: `✨ 𝐔𝐬𝐚𝐠𝐞: \`${PREFIX}uniquespm <1/2/3> <ms> <name>\`` });

      const key = 'uniquespm:' + targetChat;
      if (loopEntries.has(key)) return sock.sendMessage(chat, { text: '✨ UniqueSpm is already running.' });

      let idx = 0;
      const startUniquespm = (delayVal) => {
        startManagedLoop({
          key,
          type: 'uniquespm',
          chat: targetChat,
          delayMs: delayVal,
          restartFn: (newMs) => startUniquespm(newMs),
          tickFn: async (runId) => {
            await delay(getRandomJitterMs(1000, 3000));
            if (!isLoopStillActive(key, runId)) return;
            const msg = pool[idx % pool.length].replace(/\{target\}/g, customName);
            idx++;
            for (const s of getAllActiveSocks()) {
              if (!isLoopStillActive(key, runId)) return;
              await sendWithExactTyping(s, targetChat, delayVal, { text: msg }, {}, { key, runId });
            }
          }
        });
      };

      startUniquespm(d);
      await sendTargetGcNotice(sock, chat, targetChat, makeStartBanner(`UNIQUESPM-${mode}`, `${customName} • ${d}ms`));
      return;
    }
    if (cmd === 'uniquespmstop') {
      const targetChat = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const key = 'uniquespm:' + targetChat;
      if (!stopLoopByKey(key)) return sock.sendMessage(chat, { text: '✨ UniqueSpm is not running.' });
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('UNIQUESPM'));
      return;
    }

    if (cmd === 'sv') {
      const ctx = m.message.extendedTextMessage?.contextInfo;
      const rawT = ctx?.participant || ctx?.mentionedJid?.[0] || normalizeJid(args[0]);
      const t = normalizeJid(rawT) || rawT;
      if (!t) return sock.sendMessage(chat, { text: `✨ Reply to target or pass JID + \`${PREFIX}sv\`` });
      activeSvTargets.set(chat, t);
      return sock.sendMessage(chat, { text: `🎯 *𝐒𝐕 𝐓𝐫𝐚𝐩 𝐋𝐨𝐜𝐤𝐞𝐝* on @${jidKey(t)}`, mentions: t.endsWith('@g.us') ? [] : [t] });
    }
    if (cmd === 'svstop') {
      activeSvTargets.delete(chat);
      return sock.sendMessage(chat, { text: makeStopBanner('SV') });
    }

    if (cmd === 'swipe') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) return sock.sendMessage(chat, { text: `✨ Bind GC via \`${PREFIX}startgc [ms] <link>\` or use in a group.` });
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, HEAVY_LOOP_DELAY_MS);
      const targets = extractTargets(m, args, targetChat, senderNum);
      if (!targets.length) return sock.sendMessage(chat, { text: `✨ Lock targets via \`${PREFIX}hadd\` or pass target/JID.` });

      const key = 'swipe:' + targetChat;
      if (loopEntries.has(key)) return sock.sendMessage(chat, { text: '✨ Swipe is already running.' });

      activeSwipeTargets.set(targetChat, { targets });

      const startSwipe = (delayVal) => {
        startManagedLoop({
          key,
          type: 'swipe',
          chat: targetChat,
          delayMs: delayVal,
          restartFn: (newMs) => startSwipe(newMs),
          tickFn: async (runId) => {
            await delay(getRandomJitterMs(1000, 3000));
            if (!isLoopStillActive(key, runId)) return;
            const currentCfg = activeSwipeTargets.get(targetChat);
            const activeList = currentCfg?.targets?.length ? currentCfg.targets : targets;
            const formatted = formatTargetMentions(activeList);
            const line = swipeTextPool[swipeTextIndex];
            swipeTextIndex = (swipeTextIndex + 1) % swipeTextPool.length;
            const msg = `${formatted.tags}\n\n${line}`;
            for (const s of getAllActiveSocks()) {
              if (!isLoopStillActive(key, runId)) return;
              await sendWithExactTyping(s, targetChat, delayVal, { text: msg, mentions: formatted.mentions }, {}, { key, runId });
            }
          }
        });
      };

      startSwipe(d);
      await sendTargetGcNotice(sock, chat, targetChat, makeStartBanner('SWIPE', `Nonstop + Reply • ${targets.length} Target(s) • ${d}ms`));
      return;
    }
    if (cmd === 'swipestop') {
      const targetChat = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const key = 'swipe:' + targetChat;
      activeSwipeTargets.delete(targetChat);
      if (!stopLoopByKey(key)) return sock.sendMessage(chat, { text: '✨ Swipe is not running.' });
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('SWIPE'));
      return;
    }

    if (cmd === 'active') {
      return sock.sendMessage(chat, {
        text: `╔══════════════════════════════╗
║  📊 *𝐀𝐜𝐭𝐢𝐯𝐞 𝐌𝐨𝐧𝐢𝐭𝐨𝐫*  📊  ║
╚══════════════════════════════╝
✦ *𝐍𝐈𝐊𝐀*  : ${countLoopsByType('nika')}   ✦ *𝐂𝐒*    : ${countLoopsByType('cs')}   ✦ *𝐍𝐓𝐄*  : ${countLoopsByType('nte')}
✦ *𝐓𝐆𝐒*   : ${countLoopsByType('tgs')}   ✦ *𝐇𝐀𝐊𝐈*  : ${countLoopsByType('haki')}   ✦ *𝐗𝐒*    : ${countLoopsByType('xs')}
✦ *𝐆𝐎𝐃𝐍𝐂* : ${countLoopsByType('godnc')}   ✦ *𝐒𝐖𝐈𝐏𝐄* : ${countLoopsByType('swipe')}   ✦ *𝐒𝐕*    : ${activeSvTargets.size}
🤖 *𝐎𝐧𝐥𝐢𝐧𝐞 𝐁𝐨𝐭𝐬* : *${getAllActiveSocks().length}*`
      });
    }
    if (cmd === 'freeze') {
      stopAllTimers();
      detainedUsers.clear();
      sysLog('FREEZE', 'All loops stopped and detentions cleared.');
      return sock.sendMessage(chat, {
        text: `╔══════════════════════════════╗
║  ❄️ *𝐀𝐥𝐥 𝐋𝐨𝐨𝐩𝐬 𝐅𝐫𝐨𝐳𝐞𝐧*  ❄️  ║
╚══════════════════════════════╝
✨ *𝐒𝐭𝐚𝐭𝐮𝐬* : All timers halted
──────────────────────────────
${getFreshTagline()}`
      });
    }
  } catch (err) {
    sysLog('ERR', `Handler error: ${err.message}`);
  }
}

let isStartingMain = false;
let pendingPairingPhone = null;

async function startBot(phoneNumber = null) {
  if (phoneNumber) {
    pendingPairingPhone = normalizeNum(phoneNumber);
  }
  if (isStartingMain) return;
  isStartingMain = true;

  try {
    ensureDirs();
    sysLog('BOOT', `Launching ${BOT_NAME} (${ENGINE_TAG})...`);

    const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
      version,
      logger: pino({ level: 'silent' }),
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' }))
      },
      browser: Browsers.ubuntu('Chrome'),
      printQRInTerminal: false,
      markOnlineOnConnect: false,
      syncFullHistory: false,
      keepAliveIntervalMs: 25000
    });

    mainSock = sock;
    sock.ev.on('creds.update', saveCreds);
    let pairingRequested = false;

    sock.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
      if (!state.creds.registered && !pairingRequested && pendingPairingPhone && (connection === 'connecting' || connection === 'open' || !connection)) {
        pairingRequested = true;
        const digits = pendingPairingPhone;
        try {
          await delay(3500);
          let code = await sock.requestPairingCode(digits);
          code = code?.match(/.{1,4}/g)?.join('-') || code;
          sysLog('PAIR', `Pairing Code (+${digits}) ➔ ${code}`);
          io.emit('pairing_code', code);
        } catch (e) {
          pairingRequested = false;
          sysLog('ERR', `Pairing error: ${e?.message || e}`);
        }
      }

      if (connection === 'close') {
        isStartingMain = false;
        pairingRequested = false;
        const code = lastDisconnect?.error?.output?.statusCode;
        setBotState('Offline', 'Not Connected');
        sysLog('STOP', `Connection closed (Code: ${code || 'N/A'})`);

        if (AUTO_RESTART && code !== DisconnectReason.loggedOut) {
          sysLog('SYNC', 'Restarting in 8s...');
          setTimeout(() => startBot(pendingPairingPhone), 8000);
        } else if (code === DisconnectReason.loggedOut) {
          pendingPairingPhone = null;
          if (fs.existsSync(SESSION_DIR)) {
            fs.rmSync(SESSION_DIR, { recursive: true, force: true });
          }
          ensureDirs();
          sysLog('EXIT', 'Session logged out and cleared.');
        }
      }

      if (connection === 'open') {
        isStartingMain = false;
        pendingPairingPhone = null;
        const liveNum = sock.user?.id ? jidKey(sock.user.id) : 'Connected';
        setBotState('Online', liveNum);
        sysLog('LIVE', `${BOT_NAME} is online (+${liveNum}).`);

        if (activeOwner) {
          const onlineCard = `╔══════════════════════════════╗
║  🪩 *${BOT_DISPLAY}*  🪩  ║
╚══════════════════════════════╝
🟢 *𝐒𝐭𝐚𝐭𝐮𝐬* : 𝐎𝐧𝐥𝐢𝐧𝐞 & 𝐑𝐞𝐚𝐝𝐲
✨ *𝐏𝐫𝐞𝐟𝐢𝐱* : *${PREFIX}*
👑 *𝐎𝐰𝐧𝐞𝐫*  : @${activeOwner}
──────────────────────────────
${getFreshTagline()}`;
          try {
            await sock.sendMessage(activeOwner + '@s.whatsapp.net', {
              text: onlineCard,
              mentions: [activeOwner + '@s.whatsapp.net']
            });
          } catch {}
        }
      }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return;
      const m = messages?.[0];
      if (!m?.message) return;
      await processMessage(sock, m, null);
    });

    sock.ev.on('group-participants.update', async (ev) => {
      await handleParticipantsUpdate(sock, ev);
    });
  } catch (err) {
    isStartingMain = false;
    sysLog('CRASH', `Start failure: ${err.message}`);
    setTimeout(() => startBot(pendingPairingPhone), 8000);
  }
}

io.on('connection', (socket) => {
  socket.emit('status_update', botState);

  socket.on('start_bot', async (data) => {
    if (data?.password !== ADMIN_PASSWORD) {
      return socket.emit('log', { type: 'error', msg: '❌ Wrong Password!' });
    }
    const cleanPhone = normalizeNum(data?.phone);
    if (!cleanPhone || cleanPhone.length < 10) {
      return socket.emit('log', { type: 'error', msg: '⚠️ Enter a valid WhatsApp number with country code.' });
    }
    socket.emit('log', { type: 'info', msg: `⏳ Generating pairing code for +${cleanPhone}...` });
    await startBot(cleanPhone);
  });

  socket.on('stop_bot', async (data) => {
    if (data?.password !== ADMIN_PASSWORD) {
      return socket.emit('log', { type: 'error', msg: '❌ Wrong Password!' });
    }
    stopAllTimers();
    pendingPairingPhone = null;
    if (mainSock) {
      try { await mainSock.logout(); } catch {}
      mainSock = null;
    }
    if (fs.existsSync(SESSION_DIR)) {
      fs.rmSync(SESSION_DIR, { recursive: true, force: true });
    }
    ensureDirs();
    setBotState('Offline', 'Not Connected');
    sysLog('STOP', 'Bot logged out & session cleared.');
  });
});

if (fs.existsSync(path.join(SESSION_DIR, 'creds.json'))) {
  startBot();
}

setInterval(() => {
  const appUrl = process.env.RENDER_EXTERNAL_URL || `http://127.0.0.1:${PORT}`;
  fetch(`${appUrl}/health`).catch(() => {});
}, 5 * 60 * 1000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🔥 ${BOT_NAME} server running on port ${PORT}`);
});
