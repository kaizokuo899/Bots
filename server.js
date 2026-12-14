const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  delay,
  fetchLatestBaileysVersion,
  Browsers,
  downloadMediaMessage,
  makeCacheableSignalKeyStore
} = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const pino = require('pino');
const fs = require('fs');
require('dotenv').config();

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'LEVIDADDY09';

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const BOT_NAME = 'L3V1 CONTROL';
const BOT_DISPLAY = 'L3V1 CONTROL';
const ENGINE_TAG = 'KYOKA SUIGETSU // V10';
const PORT = parseInt(process.env.PORT || '3000', 10);

const publicIndexPath = path.join(__dirname, 'public', 'index.html');
const rootIndexPath = path.join(__dirname, 'index.html');

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

const clock = () => new Date().toLocaleTimeString('en-GB', { hour12: false });

let botState = {
  status: 'Offline',
  connectedNumber: 'Not Connected',
  pairingCode: ''
};

function setBotState(status, connectedNumber, pairingCode = botState.pairingCode) {
  botState = { status, connectedNumber, pairingCode };
  io.emit('status_update', botState);
}

const sysLog = (tag, msg) => {
  const line = `[${clock()}] [${tag}] ${msg}`;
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

function panelMsg(header, rows = [], subTag = 'KYOKA SUIGETSU // DASHBOARD') {
  const body = rows.map(([k, v]) => `• ${k}: ${v}`).join('\n');
  return [
    `┏━━━━━━━━━━━━━━━━━━━━━━┓`,
    `   ${BOT_DISPLAY}`,
    `   ${subTag}`,
    `┗━━━━━━━━━━━━━━━━━━━━━━┛`,
    `▸ ${header}`,
    body,
    `────────────────────────`
  ].join('\n');
}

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

app.post('/api/unlock', (req, res) => {
  const { password } = req.body || {};
  if (!password || password !== ADMIN_PASSWORD) {
    sysLog('AUTH', 'Unlock failed: invalid password.');
    return res.status(401).json({ ok: false, error: 'Invalid Master Password.' });
  }
  sysLog('AUTH', 'Dashboard unlocked.');
  return res.json({
    ok: true,
    status: botState.status,
    connectedNumber: botState.connectedNumber,
    pairingCode: botState.pairingCode
  });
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

function makeStartBanner(moduleName, info = '') {
  const activeCount = getAllActiveSocks().length;
  const rows = [
    ['Module', moduleName.toUpperCase()],
    ['State', 'Active'],
    ['Bots Online', `${activeCount}`]
  ];
  if (info) rows.push(['Info', info]);
  return panelMsg('MODULE START', rows);
}

function makeStopBanner(moduleName) {
  return panelMsg('MODULE STOP', [
    ['Module', moduleName.toUpperCase()],
    ['State', 'Stopped']
  ]);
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
        text: panelMsg('AUTO KICK', [
          ['User', `@${key}`],
          ['Reason', `${reason} (3/3)`]
        ]),
        mentions: [cleanTarget]
      });
    } catch {}
    return;
  }

  await sock.sendMessage(groupJid, {
    text: panelMsg('GROUP WARN', [
      ['User', `@${key}`],
      ['Reason', reason],
      ['Warnings', `${count}/3`]
    ]),
    mentions: [cleanTarget]
  });
}

// ====================== TEXT POOLS ======================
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
  'L3V1 CONTROL : Stay sharp',
  'L3V1 CONTROL : Active session',
  'L3V1 CONTROL : System ready',
  'L3V1 CONTROL : Keep moving',
  'L3V1 CONTROL : Focus mode',
  'L3V1 CONTROL : Clean run',
  'L3V1 CONTROL : Online status',
  'L3V1 CONTROL : Steady pace',
  'L3V1 CONTROL : All clear',
  'L3V1 CONTROL : Dashboard live'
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
  if (!pool || pool.length === 0) return '•';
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
  if (!pool.length) return panelMsg(title, [['Status', 'Empty']]);
  const rows = pool.map((item, idx) => [`#${idx + 1}`, item]);
  return panelMsg(`${title} (${pool.length})`, rows);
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
            sysLog('PAIR', `${this.botId} (+${this.phoneNumber}) -> ${code}`);

            if (this.requestingJid && mainSock) {
              await mainSock.sendMessage(this.requestingJid, {
                text: panelMsg('SHADOW PAIR CODE', [
                  ['Bot', this.botId],
                  ['Number', `+${this.phoneNumber}`],
                  ['Code', code]
                ])
              });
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
    return panelMsg('SHADOW CREATED', [
      ['Bot', id],
      ['Number', `+${phone}`],
      ['Status', 'Pairing']
    ]);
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
          text: panelMsg('WELCOME', [
            ['Group', gcSubject],
            ['Member', `@${num}`]
          ]),
          mentions: [pJid]
        });
      } else if ((ev.action === 'remove' || ev.action === 'leave') && mod.goodbye) {
        await sock.sendMessage(groupJid, {
          text: panelMsg('GOODBYE', [
            ['Group', gcSubject],
            ['Member', `@${num}`]
          ]),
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
          text: panelMsg('OWNER CONNECTED', [
            ['System', BOT_NAME],
            ['Owner', `+${activeOwner}`],
            ['Status', 'Authorized']
          ])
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
              text: panelMsg('ANTI LINK KICK', [
                ['User', `@${senderNum}`],
                ['Action', 'Removed']
              ]),
              mentions: [sender]
            });
          } catch {}
        } else {
          await sock.sendMessage(chat, {
            text: panelMsg('ANTI LINK', [
              ['User', `@${senderNum}`],
              ['Status', 'Blocked']
            ]),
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
          await handleGroupWarning(sock, chat, sender, `Banned word (${hitWord})`, true);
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
          await handleGroupWarning(sock, chat, sender, 'Message flood', true);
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
          text: panelMsg('OWNER RELEASED', [
            ['System', BOT_NAME],
            ['Status', 'Unclaimed']
          ])
        });
      }
      return;
    }

    if (!hasAuthorizedAccess) return;

    if (cmd === 'delay') {
      const parsedMs = parseInt(args[0], 10);
      if (!parsedMs || parsedMs < MIN_SAFE_DELAY_MS) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}delay <ms>=${MIN_SAFE_DELAY_MS}`]])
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
        text: panelMsg('DELAY UPDATED', [
          ['User', `+${senderNum}`],
          ['Delay', `${parsedMs}ms`],
          ['Synced Loops', `${restartedCount}`]
        ])
      });
    }

    if (cmd === 'release') {
      if (!canSelfControl && !isOwnerSender) return;
      const targetBot = botManager.findBot(args[0]);
      if (!targetBot) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}release <BOT1 / number>`]])
        });
      }
      FREEDOM_BOTS.add(targetBot.botId);
      if (targetBot.phoneNumber) FREEDOM_BOTS.add(targetBot.phoneNumber);
      const liveNum = targetBot.sock?.user?.id ? jidKey(targetBot.sock.user.id) : '';
      if (liveNum) FREEDOM_BOTS.add(liveNum);
      saveFreedomBots(FREEDOM_BOTS);
      return sock.sendMessage(chat, {
        text: panelMsg('SHADOW RELEASED', [
          ['Bot', targetBot.botId],
          ['Self Control', 'Enabled']
        ])
      });
    }

    if (cmd === 'rmrelease') {
      if (!canSelfControl && !isOwnerSender) return;
      const targetBot = botManager.findBot(args[0]);
      if (!targetBot) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}rmrelease <BOT1 / number>`]])
        });
      }
      FREEDOM_BOTS.delete(targetBot.botId);
      if (targetBot.phoneNumber) FREEDOM_BOTS.delete(targetBot.phoneNumber);
      const liveNum = targetBot.sock?.user?.id ? jidKey(targetBot.sock.user.id) : '';
      if (liveNum) FREEDOM_BOTS.delete(liveNum);
      saveFreedomBots(FREEDOM_BOTS);
      return sock.sendMessage(chat, {
        text: panelMsg('SHADOW LOCKED', [
          ['Bot', targetBot.botId],
          ['Self Control', 'Disabled']
        ])
      });
    }

    if (cmd === 'nbname') {
      const newName = args.join(' ').trim();
      if (!newName) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}nbname <new profile name>`]])
        });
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
        return sock.sendMessage(chat, {
          text: panelMsg('NAME SYNC', [['Status', 'No active session']])
        });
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
        text: panelMsg('NAME SYNC', [
          ['New Name', newName],
          ['Updated', `${updated.length} (${updated.join(', ') || 'None'})`],
          ['Failed', `${failed.length} (${failed.join(', ') || 'None'})`]
        ])
      });
    }

    if (cmd === 'leftshadows') {
      const targetGroup = normalizeJid(gcTargets.get(senderNum) || (isGroup ? chat : null));
      if (!targetGroup || !String(targetGroup).endsWith('@g.us')) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }

      const connectedShadows = botManager.commandBus.getConnectedBots();
      if (!connectedShadows.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('SHADOW LEAVE', [['Status', 'No connected shadows']])
        });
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
        text: panelMsg('SHADOWS LEFT GC', [
          ['Group', targetGroup],
          ['Left', `${leftList.length} (${leftList.join(', ') || 'None'})`]
        ])
      });
    }

    if (cmd === 'leftshadow') {
      const query = args[0];
      if (!query) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}leftshadow <number / BOT1>`]])
        });
      }

      const targetGroup = normalizeJid(gcTargets.get(senderNum) || (isGroup ? chat : null));
      if (!targetGroup || !String(targetGroup).endsWith('@g.us')) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }

      const targetBot = botManager.findBot(query);
      if (!targetBot || !targetBot.sock) {
        return sock.sendMessage(chat, {
          text: panelMsg('SHADOW LEAVE', [['Error', `Not found: ${query}`]])
        });
      }

      try {
        await targetBot.sock.groupLeave(targetGroup);
        return sock.sendMessage(chat, {
          text: panelMsg('SHADOW LEFT GC', [
            ['Bot', `${targetBot.botId} (+${targetBot.phoneNumber})`],
            ['Group', targetGroup]
          ])
        });
      } catch (e) {
        return sock.sendMessage(chat, {
          text: panelMsg('SHADOW LEAVE', [['Error', e.message]])
        });
      }
    }

    if (cmd === 'pre') {
      if (!canSelfControl && !isOwnerSender) return;
      const p = args[0];
      if (!p || p.length > 3) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}pre <symbol>`]])
        });
      }
      savePrefix(p);
      sysLog('CONF', `Prefix set to "${p}"`);
      return sock.sendMessage(chat, {
        text: panelMsg('PREFIX UPDATED', [['Prefix', p]])
      });
    }
    if (cmd === 'prefix') {
      return sock.sendMessage(chat, {
        text: panelMsg('PREFIX', [['Current', PREFIX]])
      });
    }

    if (cmd === 'crown' || cmd === 'rmcrown') {
      if (!canSelfControl && !isOwnerSender) return;
      let targetJid = null;
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.participant) targetJid = normalizeJid(ctx.participant) || ctx.participant;
      else if (ctx?.mentionedJid?.[0]) targetJid = normalizeJid(ctx.mentionedJid[0]) || ctx.mentionedJid[0];
      else if (args[0]) targetJid = normalizeJid(args[0]);
      if (!targetJid) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Target', 'Reply, tag, or pass JID/number']])
        });
      }
      const num = jidKey(targetJid);
      if (cmd === 'crown') {
        SUDO.add(num); saveSudo(SUDO);
        return sock.sendMessage(chat, {
          text: panelMsg('CROWN ADDED', [['User', `@${num}`]]),
          mentions: [targetJid]
        });
      } else {
        SUDO.delete(num); saveSudo(SUDO);
        return sock.sendMessage(chat, {
          text: panelMsg('CROWN REMOVED', [['User', `@${num}`]]),
          mentions: [targetJid]
        });
      }
    }

    if (cmd === 'getjid') {
      const ctx = m.message.extendedTextMessage?.contextInfo;
      const rawUserJid = ctx?.participant || ctx?.mentionedJid?.[0] || normalizeJid(args[0]) || sender;
      const targetUserJid = normalizeJid(rawUserJid) || rawUserJid;
      const boundGc = gcTargets.get(senderNum);
      const rows = [['Chat JID', chat]];
      if (boundGc) rows.push(['Bound GC', boundGc]);
      rows.push(['User JID', targetUserJid]);
      return sock.sendMessage(chat, { text: panelMsg('JID INFO', rows) });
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
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}hadd <@user / JID / number>`]])
        });
      }
      const targetKey = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const existing = htrTargets.get(targetKey) || [];
      const merged = [...new Map([...existing, ...incoming].map(j => [jidKey(j), j])).values()];
      htrTargets.set(targetKey, merged);
      const { tags, mentions } = formatTargetMentions(merged);
      return sock.sendMessage(chat, {
        text: panelMsg(`TARGETS LOCKED (${merged.length})`, [
          ['Group', targetKey],
          ['Targets', tags]
        ]),
        mentions
      });
    }

    if (cmd === 'hrm') {
      const targetKey = normalizeJid(gcTargets.get(senderNum) || chat) || chat;
      const currentList = htrTargets.get(targetKey) || [];
      if (!currentList.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGETS', [['Status', 'No targets locked']])
        });
      }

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
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}hrm <@user / JID / number>`]])
        });
      }

      const remaining = currentList.filter(j => !toRemoveKeys.has(jidKey(j)));
      if (remaining.length) {
        htrTargets.set(targetKey, remaining);
      } else {
        htrTargets.delete(targetKey);
      }

      const { mentions } = formatTargetMentions(remaining);
      return sock.sendMessage(chat, {
        text: panelMsg('TARGET UNLOCKED', [
          ['Removed', [...toRemoveKeys].join(', ')],
          ['Remaining', `${remaining.length}`]
        ]),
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
            text: panelMsg('TARGET GC BOUND', [
              ['Group', chat],
              ['Delay', `${activeMs}ms`]
            ])
          });
        }
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}startgc [ms>=5000] <group_link>`]])
        });
      }

      const inviteCode = match[1];
      let groupJid = null;
      let groupName = '';

      try {
        const info = await sock.groupGetInviteInfo(inviteCode);
        groupJid = normalizeJid(info.id) || info.id;
        groupName = info.subject || groupJid;
      } catch {
        return sock.sendMessage(chat, {
          text: panelMsg('START GC', [['Error', 'Invalid or expired invite link']])
        });
      }

      gcTargets.set(senderNum, groupJid);
      const activeMs = gcDelays.get(senderNum) || DEFAULT_LOOP_DELAY_MS;
      const bannerText = panelMsg('TARGET GC BOUND', [
        ['Group', groupName],
        ['JID', groupJid],
        ['Delay', `${activeMs}ms`]
      ]);

      try {
        await sock.sendMessage(groupJid, { text: bannerText });
      } catch {
        await sock.sendMessage(chat, {
          text: `${bannerText}\nNote : Could not post directly in target GC`
        });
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
        text: panelMsg('GC STOPPED', [
          ['Group', targetGc],
          ['Stopped Loops', `${stoppedCount}`]
        ])
      });
    }

    if (cmd === 'gcinfo' && isGroup) {
      let meta = null;
      try { meta = await sock.groupMetadata(chat); } catch {}
      const mod = getGroupMod(chat);
      const memberCount = meta?.participants?.length || 'N/A';
      const subject = meta?.subject || chat;
      return sock.sendMessage(chat, {
        text: panelMsg('GROUP OVERVIEW', [
          ['Name', subject],
          ['JID', chat],
          ['Members', `${memberCount}`],
          ['Anti-Link', mod.antilink],
          ['Anti-Word', `${mod.antiword ? 'ON' : 'OFF'} (${mod.bannedWords.length})`],
          ['Anti-Spam', mod.antispam ? 'ON' : 'OFF'],
          ['Welcome', mod.welcome ? 'ON' : 'OFF'],
          ['Goodbye', mod.goodbye ? 'ON' : 'OFF']
        ])
      });
    }

    if (cmd === 'antilink' && isGroup) {
      const mode = (args[0] || '').toLowerCase();
      const mod = getGroupMod(chat);
      if (!['off', 'delete', 'warn', 'kick'].includes(mode)) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}antilink <off | delete | warn | kick>`]])
        });
      }
      mod.antilink = mode;
      saveGcMod();
      return sock.sendMessage(chat, {
        text: panelMsg('ANTI LINK', [['Mode', mode.toUpperCase()]])
      });
    }

    if (cmd === 'antiword' && isGroup) {
      const sub = (args[0] || '').toLowerCase();
      const mod = getGroupMod(chat);
      if (sub === 'on' || sub === 'off') {
        mod.antiword = (sub === 'on');
        saveGcMod();
        return sock.sendMessage(chat, {
          text: panelMsg('ANTI WORD', [['Status', sub.toUpperCase()]])
        });
      }
      if (sub === 'add') {
        const word = args.slice(1).join(' ').trim().toLowerCase();
        if (!word) {
          return sock.sendMessage(chat, {
            text: panelMsg('USAGE', [['Command', `${PREFIX}antiword add <word>`]])
          });
        }
        if (!mod.bannedWords.includes(word)) mod.bannedWords.push(word);
        mod.antiword = true;
        saveGcMod();
        return sock.sendMessage(chat, {
          text: panelMsg('ANTI WORD', [['Added', word], ['Status', 'ON']])
        });
      }
      if (sub === 'rm') {
        const word = args.slice(1).join(' ').trim().toLowerCase();
        mod.bannedWords = mod.bannedWords.filter(w => w !== word);
        saveGcMod();
        return sock.sendMessage(chat, {
          text: panelMsg('ANTI WORD', [['Removed', word]])
        });
      }
      if (sub === 'list') {
        return sock.sendMessage(chat, {
          text: panelMsg('BANNED WORDS', [
            ['Words', mod.bannedWords.length ? mod.bannedWords.join(', ') : 'None']
          ])
        });
      }
      return sock.sendMessage(chat, {
        text: panelMsg('USAGE', [['Command', `${PREFIX}antiword <on | off | add <w> | rm <w> | list>`]])
      });
    }

    if (cmd === 'antispam' && isGroup) {
      const sub = (args[0] || '').toLowerCase();
      const mod = getGroupMod(chat);
      if (sub !== 'on' && sub !== 'off') {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}antispam <on | off>`]])
        });
      }
      mod.antispam = (sub === 'on');
      saveGcMod();
      return sock.sendMessage(chat, {
        text: panelMsg('ANTI SPAM', [['Status', sub.toUpperCase()]])
      });
    }

    if ((cmd === 'welcome' || cmd === 'goodbye') && isGroup) {
      const sub = (args[0] || '').toLowerCase();
      const mod = getGroupMod(chat);
      if (sub !== 'on' && sub !== 'off') {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}${cmd} <on | off>`]])
        });
      }
      mod[cmd] = (sub === 'on');
      saveGcMod();
      return sock.sendMessage(chat, {
        text: panelMsg(cmd.toUpperCase(), [['Status', sub.toUpperCase()]])
      });
    }

    if ((cmd === 'lockgc' || cmd === 'unlockgc') && isGroup) {
      try {
        await sock.groupSettingUpdate(chat, cmd === 'lockgc' ? 'announcement' : 'not_announcement');
        return sock.sendMessage(chat, {
          text: panelMsg('GROUP LOCK', [
            ['State', cmd === 'lockgc' ? 'Locked (Admins Only)' : 'Unlocked (All Members)']
          ])
        });
      } catch {
        return sock.sendMessage(chat, {
          text: panelMsg('GROUP LOCK', [['Error', 'Permission denied']])
        });
      }
    }

    if (cmd === 'setname' && isGroup) {
      const newName = args.join(' ').trim();
      if (!newName) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}setname <new group name>`]])
        });
      }
      try {
        await sock.groupUpdateSubject(chat, newName);
        return sock.sendMessage(chat, {
          text: panelMsg('GROUP NAME UPDATED', [['Name', newName]])
        });
      } catch {
        return sock.sendMessage(chat, {
          text: panelMsg('GROUP NAME', [['Error', 'Update failed']])
        });
      }
    }

    if (cmd === 'setdesc' && isGroup) {
      const newDesc = args.join(' ').trim();
      if (!newDesc) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}setdesc <new description>`]])
        });
      }
      try {
        await sock.groupUpdateDescription(chat, newDesc);
        return sock.sendMessage(chat, {
          text: panelMsg('GROUP DESC UPDATED', [['Status', 'Saved']])
        });
      } catch {
        return sock.sendMessage(chat, {
          text: panelMsg('GROUP DESC', [['Error', 'Update failed']])
        });
      }
    }

    if ((cmd === 'warn' || cmd === 'unwarn') && isGroup) {
      const ctx = m.message.extendedTextMessage?.contextInfo;
      const rawTarget = ctx?.participant || ctx?.mentionedJid?.[0] || normalizeJid(args[0]);
      const target = normalizeJid(rawTarget) || rawTarget;
      if (!target) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}${cmd} <reply/tag/JID>`]])
        });
      }
      const mod = getGroupMod(chat);
      const key = jidKey(target);
      if (cmd === 'warn') {
        const reason = args.filter(a => !normalizeJid(a) && !a.startsWith('@')).join(' ').trim() || 'Rule violation';
        await handleGroupWarning(sock, chat, target, reason, true);
      } else {
        mod.warns[key] = 0;
        saveGcMod();
        return sock.sendMessage(chat, {
          text: panelMsg('WARNINGS CLEARED', [['User', `@${key}`]]),
          mentions: [target]
        });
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
          return sock.sendMessage(chat, {
            text: panelMsg('PURGE', [['Status', 'Deleted']])
          });
        } catch {
          return sock.sendMessage(chat, {
            text: panelMsg('PURGE', [['Error', 'Unable to delete message']])
          });
        }
      }
      return sock.sendMessage(chat, {
        text: panelMsg('USAGE', [['Command', `Reply to a message with ${PREFIX}purge`]])
      });
    }

    if (cmd === 'menu' || cmd === 'help') {
      const totalOnline = getAllActiveSocks().length;
      return sock.sendMessage(chat, {
        text: panelMsg('COMMAND INDEX', [
          ['System', `${BOT_DISPLAY} (${ENGINE_TAG})`],
          ['Prefix', PREFIX],
          ['Bots Online', `${totalOnline}`],
          ['Owner / GC', `claim owner, ${PREFIX}selfkill, ${PREFIX}pre, ${PREFIX}crown, ${PREFIX}getjid, ${PREFIX}hadd, ${PREFIX}hrm, ${PREFIX}startgc, ${PREFIX}stopgc, ${PREFIX}delay`],
          ['Group Guard', `${PREFIX}gcinfo, ${PREFIX}antilink, ${PREFIX}antiword, ${PREFIX}antispam, ${PREFIX}welcome, ${PREFIX}goodbye, ${PREFIX}lockgc, ${PREFIX}unlockgc, ${PREFIX}setname, ${PREFIX}setdesc, ${PREFIX}warn, ${PREFIX}unwarn, ${PREFIX}purge, ${PREFIX}add, ${PREFIX}kick, ${PREFIX}promote, ${PREFIX}demote, ${PREFIX}detain, ${PREFIX}undetain`],
          ['Shadows', `${PREFIX}arise, ${PREFIX}shadows, ${PREFIX}delbot, ${PREFIX}release, ${PREFIX}rmrelease, ${PREFIX}nbname, ${PREFIX}leftshadows, ${PREFIX}leftshadow`],
          ['Loops', `${PREFIX}nika, ${PREFIX}nikastop, ${PREFIX}nte start, ${PREFIX}ntestop, ${PREFIX}xsstart, ${PREFIX}xsstop, ${PREFIX}tgsstart, ${PREFIX}tgsstop, ${PREFIX}hakistart, ${PREFIX}hakistop, ${PREFIX}csstart, ${PREFIX}csstop, ${PREFIX}godnc, ${PREFIX}godncstop, ${PREFIX}ultradesc, ${PREFIX}ultradescstop, ${PREFIX}uniquespm, ${PREFIX}uniquespmstop, ${PREFIX}xd, ${PREFIX}xdstop, ${PREFIX}kid, ${PREFIX}kidstop, ${PREFIX}park, ${PREFIX}parkstop`],
          ['Traps & Utils', `${PREFIX}sv, ${PREFIX}svstop, ${PREFIX}swipe, ${PREFIX}swipestop, ${PREFIX}sticker, ${PREFIX}check, ${PREFIX}active, ${PREFIX}freeze`]
        ])
      });
    }

    if (cmd === 'check') {
      const s = Date.now();
      return sock.sendMessage(chat, {
        text: panelMsg('SYSTEM PING', [
          ['System', BOT_DISPLAY],
          ['Latency', `${Date.now() - s}ms`],
          ['Bots Online', `${getAllActiveSocks().length}`],
          ['Prefix', PREFIX]
        ])
      });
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
          return sock.sendMessage(chat, {
            text: panelMsg('AUDIO ERROR', [['Detail', err.message]])
          });
        }
      }

      const quotedText = quoted?.conversation || quoted?.extendedTextMessage?.text || '';
      const quote = args.join(' ') || quotedText || 'Stay sharp and move clean.';
      return sock.sendMessage(chat, {
        text: panelMsg('QUOTE', [['Text', quote]])
      });
    }

    if (cmd === 'add' && isGroup) {
      const num = normalizeNum(args[0]);
      if (!num) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}add 91xxxxxxxxxx`]])
        });
      }
      const jid = `${num}@s.whatsapp.net`;
      try {
        await sock.groupParticipantsUpdate(chat, [jid], 'add');
        return sock.sendMessage(chat, {
          text: panelMsg('MEMBER ADDED', [['User', `@${num}`]]),
          mentions: [jid]
        });
      } catch {
        return sock.sendMessage(chat, {
          text: panelMsg('MEMBER ADD', [['Error', 'Unable to add member']])
        });
      }
    }

    if (cmd === 'kick' && isGroup) {
      let target = null;
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.participant) target = normalizeJid(ctx.participant) || ctx.participant;
      else if (ctx?.mentionedJid?.[0]) target = normalizeJid(ctx.mentionedJid[0]) || ctx.mentionedJid[0];
      else if (args[0]) target = normalizeJid(args[0]);
      if (!target) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Target', 'Reply, tag, or pass JID/number']])
        });
      }
      try {
        await sock.groupParticipantsUpdate(chat, [target], 'remove');
        return sock.sendMessage(chat, {
          text: panelMsg('MEMBER KICKED', [['User', `@${jidKey(target)}`]]),
          mentions: [target]
        });
      } catch {
        return sock.sendMessage(chat, {
          text: panelMsg('MEMBER KICK', [['Error', 'Unable to kick member']])
        });
      }
    }

    if (cmd === 'promote' && isGroup) {
      let target = null;
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.participant) target = normalizeJid(ctx.participant) || ctx.participant;
      else if (ctx?.mentionedJid?.[0]) target = normalizeJid(ctx.mentionedJid[0]) || ctx.mentionedJid[0];
      else if (args[0]) target = normalizeJid(args[0]);
      if (!target) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Target', 'Reply, tag, or pass JID/number']])
        });
      }
      try {
        await sock.groupParticipantsUpdate(chat, [target], 'promote');
        return sock.sendMessage(chat, {
          text: panelMsg('PROMOTED', [['User', `@${jidKey(target)}`]]),
          mentions: [target]
        });
      } catch {
        return sock.sendMessage(chat, {
          text: panelMsg('PROMOTE', [['Error', 'Unable to promote']])
        });
      }
    }

    if (cmd === 'demote' && isGroup) {
      let target = null;
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.participant) target = normalizeJid(ctx.participant) || ctx.participant;
      else if (ctx?.mentionedJid?.[0]) target = normalizeJid(ctx.mentionedJid[0]) || ctx.mentionedJid[0];
      else if (args[0]) target = normalizeJid(args[0]);
      if (!target) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Target', 'Reply, tag, or pass JID/number']])
        });
      }
      try {
        await sock.groupParticipantsUpdate(chat, [target], 'demote');
        return sock.sendMessage(chat, {
          text: panelMsg('DEMOTED', [['User', `@${jidKey(target)}`]]),
          mentions: [target]
        });
      } catch {
        return sock.sendMessage(chat, {
          text: panelMsg('DEMOTE', [['Error', 'Unable to demote']])
        });
      }
    }

    if (cmd === 'detain') {
      let targetJid = null;
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.participant) targetJid = normalizeJid(ctx.participant) || ctx.participant;
      else if (ctx?.mentionedJid?.[0]) targetJid = normalizeJid(ctx.mentionedJid[0]) || ctx.mentionedJid[0];
      else if (args[0]) targetJid = normalizeJid(args[0]);
      if (!targetJid) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Target', 'Reply, tag, or pass JID/number']])
        });
      }
      detainedUsers.add(targetJid);
      detainedUsers.add(jidKey(targetJid));
      return sock.sendMessage(chat, {
        text: panelMsg('DETAINED', [['User', `@${jidKey(targetJid)}`]]),
        mentions: [targetJid]
      });
    }
    if (cmd === 'undetain') {
      let targetJid = null;
      const ctx = m.message.extendedTextMessage?.contextInfo;
      if (ctx?.participant) targetJid = normalizeJid(ctx.participant) || ctx.participant;
      else if (ctx?.mentionedJid?.[0]) targetJid = normalizeJid(ctx.mentionedJid[0]) || ctx.mentionedJid[0];
      else if (args[0]) targetJid = normalizeJid(args[0]);
      if (!targetJid) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Target', 'Reply, tag, or pass JID/number']])
        });
      }
      detainedUsers.delete(targetJid);
      detainedUsers.delete(jidKey(targetJid));
      return sock.sendMessage(chat, {
        text: panelMsg('UNDETAINED', [['User', `@${jidKey(targetJid)}`]]),
        mentions: [targetJid]
      });
    }

    if (cmd === 'arise') {
      const num = normalizeNum(args[0]);
      if (!num || num.length < 10) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}arise 91xxxxxxxxxx`]])
        });
      }
      const res = await botManager.addBot(num, chat);
      return sock.sendMessage(chat, { text: res });
    }
    if (cmd === 'shadowlist' || cmd === 'shadows') {
      const bots = botManager.commandBus.getAllBots();
      if (!bots.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('SHADOWS', [['Status', 'No shadow bots']])
        });
      }
      const rows = bots.map(b => [b.botId, `${b.connected ? 'Online' : 'Offline'} (+${b.phoneNumber})`]);
      return sock.sendMessage(chat, { text: panelMsg(`SHADOWS (${bots.length})`, rows) });
    }
    if (cmd === 'delbot') {
      const t = args[0];
      if (!t) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}delbot <BOT1 / number>`]])
        });
      }
      if (t.toUpperCase().startsWith('BOT')) {
        botManager.removeBot(t.toUpperCase());
        return sock.sendMessage(chat, {
          text: panelMsg('BOT REMOVED', [['Bot', t.toUpperCase()]])
        });
      }
      const num = normalizeNum(t);
      let c = 0;
      for (const [id, b] of botManager.bots) {
        if (b.phoneNumber === num) { botManager.removeBot(id); c++; }
      }
      return sock.sendMessage(chat, {
        text: panelMsg('BOT REMOVE', [['Removed', c ? `${c} bot(s)` : 'Not found']])
      });
    }

    if (cmd === 'tgsadd') {
      const t = args.join(' ').trim();
      if (!t) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}tgsadd <text>`]])
        });
      }
      tgsTextPool.push(t);
      saveJson(TGS_TEXT_FILE, tgsTextPool);
      return sock.sendMessage(chat, {
        text: panelMsg('TGS POOL', [['Saved Count', `${tgsTextPool.length}`]])
      });
    }
    if (cmd === 'tgstxtlist') {
      return sock.sendMessage(chat, { text: formatTextList('TGS TEXTS', tgsTextPool) });
    }
    if (cmd === 'tgstextrm') {
      const q = args.join(' ').trim();
      if (!q) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}tgstextrm <index_or_text>`]])
        });
      }
      const res = removeFromPool(tgsTextPool, q);
      if (!res.removed) {
        return sock.sendMessage(chat, { text: panelMsg('TGS POOL', [['Error', 'Not found']]) });
      }
      tgsTextPool = res.pool;
      saveJson(TGS_TEXT_FILE, tgsTextPool);
      return sock.sendMessage(chat, { text: panelMsg('TGS POOL', [['Removed', res.removed]]) });
    }
    if (cmd === 'tgsaddemj') {
      if (!args.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}tgsaddemj <emojis>`]])
        });
      }
      tgsEmojiPool = args;
      saveJson(TGS_EMOJI_FILE, tgsEmojiPool);
      return sock.sendMessage(chat, { text: panelMsg('TGS EMOJIS', [['Set', tgsEmojiPool.join(' ')]]) });
    }
    if (cmd === 'tgsclear') {
      tgsTextPool = []; tgsEmojiPool = [];
      saveJson(TGS_TEXT_FILE, []); saveJson(TGS_EMOJI_FILE, []);
      tgsTextIndex = 0;
      return sock.sendMessage(chat, { text: panelMsg('TGS POOL', [['Status', 'Cleared']]) });
    }
    if (cmd === 'tgsstart') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, HEAVY_LOOP_DELAY_MS);
      const targets = extractTargets(m, args, targetChat, senderNum);
      if (!targets.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}hadd <@user/JID/num>`]])
        });
      }
      if (!tgsTextPool.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('POOL EMPTY', [['Command', `${PREFIX}tgsadd <text>`]])
        });
      }

      const key = 'tgs:' + targetChat;
      if (loopEntries.has(key)) {
        return sock.sendMessage(chat, { text: panelMsg('TGS', [['Status', 'Already running']]) });
      }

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

            const emoji = tgsEmojiPool.length ? getRandomEmoji(tgsEmojiPool) : '•';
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
      if (!stopLoopByKey(key)) {
        return sock.sendMessage(chat, { text: panelMsg('TGS', [['Status', 'Not running']]) });
      }
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('TGS'));
      return;
    }

    if (cmd === 'hakiadd') {
      const t = args.join(' ').trim();
      if (!t) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}hakiadd <text>`]])
        });
      }
      hakiTextPool.push(t);
      saveJson(HAKI_TEXT_FILE, hakiTextPool);
      return sock.sendMessage(chat, {
        text: panelMsg('HAKI POOL', [['Saved Count', `${hakiTextPool.length}`]])
      });
    }
    if (cmd === 'hakitxtlist') {
      return sock.sendMessage(chat, { text: formatTextList('HAKI TEXTS', hakiTextPool) });
    }
    if (cmd === 'hakitextrm') {
      const q = args.join(' ').trim();
      if (!q) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}hakitextrm <index_or_text>`]])
        });
      }
      const res = removeFromPool(hakiTextPool, q);
      if (!res.removed) {
        return sock.sendMessage(chat, { text: panelMsg('HAKI POOL', [['Error', 'Not found']]) });
      }
      hakiTextPool = res.pool;
      saveJson(HAKI_TEXT_FILE, hakiTextPool);
      return sock.sendMessage(chat, { text: panelMsg('HAKI POOL', [['Removed', res.removed]]) });
    }
    if (cmd === 'hakiaddemj') {
      if (!args.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}hakiaddemj <emojis>`]])
        });
      }
      hakiEmojiPool = args;
      saveJson(HAKI_EMOJI_FILE, hakiEmojiPool);
      return sock.sendMessage(chat, { text: panelMsg('HAKI EMOJIS', [['Set', hakiEmojiPool.join(' ')]]) });
    }
    if (cmd === 'hakiclear') {
      hakiTextPool = []; hakiEmojiPool = [];
      saveJson(HAKI_TEXT_FILE, []); saveJson(HAKI_EMOJI_FILE, []);
      hakiTextIndex = 0;
      return sock.sendMessage(chat, { text: panelMsg('HAKI POOL', [['Status', 'Cleared']]) });
    }
    if (cmd === 'hakistart') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, HEAVY_LOOP_DELAY_MS);
      if (!hakiTextPool.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('POOL EMPTY', [['Command', `${PREFIX}hakiadd <text>`]])
        });
      }

      const key = 'haki:' + targetChat;
      if (loopEntries.has(key)) {
        return sock.sendMessage(chat, { text: panelMsg('HAKI', [['Status', 'Already running']]) });
      }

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

            const emoji = hakiEmojiPool.length ? getRandomEmoji(hakiEmojiPool) : '•';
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
      if (!stopLoopByKey(key)) {
        return sock.sendMessage(chat, { text: panelMsg('HAKI', [['Status', 'Not running']]) });
      }
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('HAKI'));
      return;
    }

    if (cmd === 'csadd') {
      const t = args.join(' ').trim();
      if (!t) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}csadd <text>`]])
        });
      }
      csTextPool.push(t);
      saveJson(CS_TEXT_FILE, csTextPool);
      return sock.sendMessage(chat, {
        text: panelMsg('CS POOL', [['Saved Count', `${csTextPool.length}`]])
      });
    }
    if (cmd === 'cstxtlist') {
      return sock.sendMessage(chat, { text: formatTextList('CS TEXTS', csTextPool) });
    }
    if (cmd === 'cstextrm') {
      const q = args.join(' ').trim();
      if (!q) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}cstextrm <index_or_text>`]])
        });
      }
      const res = removeFromPool(csTextPool, q);
      if (!res.removed) {
        return sock.sendMessage(chat, { text: panelMsg('CS POOL', [['Error', 'Not found']]) });
      }
      csTextPool = res.pool;
      saveJson(CS_TEXT_FILE, csTextPool);
      return sock.sendMessage(chat, { text: panelMsg('CS POOL', [['Removed', res.removed]]) });
    }
    if (cmd === 'csclear') {
      csTextPool = []; saveJson(CS_TEXT_FILE, []); csTextIndex = 0;
      return sock.sendMessage(chat, { text: panelMsg('CS POOL', [['Status', 'Cleared']]) });
    }
    if (cmd === 'csstart') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, DEFAULT_LOOP_DELAY_MS);
      if (!csTextPool.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('POOL EMPTY', [['Command', `${PREFIX}csadd <text>`]])
        });
      }
      const key = 'cs:' + targetChat;
      if (loopEntries.has(key)) {
        return sock.sendMessage(chat, { text: panelMsg('CS', [['Status', 'Already running']]) });
      }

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
      if (!stopLoopByKey(key)) {
        return sock.sendMessage(chat, { text: panelMsg('CS', [['Status', 'Not running']]) });
      }
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('CS'));
      return;
    }

    if (cmd === 'nteadd') {
      const t = args.join(' ').trim();
      if (!t) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}nteadd <text>`]])
        });
      }
      nteTextPool.push(t);
      saveJson(NTE_TEXT_FILE, nteTextPool);
      return sock.sendMessage(chat, {
        text: panelMsg('NTE POOL', [['Saved Count', `${nteTextPool.length}`]])
      });
    }
    if (cmd === 'ntetxtlist') {
      return sock.sendMessage(chat, { text: formatTextList('NTE TEXTS', nteTextPool) });
    }
    if (cmd === 'ntetextrm') {
      const q = args.join(' ').trim();
      if (!q) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}ntetextrm <index_or_text>`]])
        });
      }
      const res = removeFromPool(nteTextPool, q);
      if (!res.removed) {
        return sock.sendMessage(chat, { text: panelMsg('NTE POOL', [['Error', 'Not found']]) });
      }
      nteTextPool = res.pool;
      saveJson(NTE_TEXT_FILE, nteTextPool);
      return sock.sendMessage(chat, { text: panelMsg('NTE POOL', [['Removed', res.removed]]) });
    }
    if (cmd === 'nteclear') {
      nteTextPool = []; saveJson(NTE_TEXT_FILE, []); nteTextIndex = 0;
      return sock.sendMessage(chat, { text: panelMsg('NTE POOL', [['Status', 'Cleared']]) });
    }
    if (cmd === 'nte' && args[0]?.toLowerCase() === 'start') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[1], senderNum, DEFAULT_LOOP_DELAY_MS);
      const targets = extractTargets(m, args.slice(1), targetChat, senderNum);
      if (!targets.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}hadd <@user/JID/num>`]])
        });
      }
      if (!nteTextPool.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('POOL EMPTY', [['Command', `${PREFIX}nteadd <text>`]])
        });
      }

      const key = 'nte:' + targetChat;
      if (loopEntries.has(key)) {
        return sock.sendMessage(chat, { text: panelMsg('NTE', [['Status', 'Already running']]) });
      }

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
      if (!stopLoopByKey(key)) {
        return sock.sendMessage(chat, { text: panelMsg('NTE', [['Status', 'Not running']]) });
      }
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('NTE'));
      return;
    }

    if (cmd === 'xsadd') {
      const isImg = m.message.imageMessage || m.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage;
      if (!isImg) {
        return sock.sendMessage(chat, { text: panelMsg('XS MEDIA', [['Info', 'Reply to an image']]) });
      }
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
        return sock.sendMessage(chat, {
          text: panelMsg('XS MEDIA', [['Saved', 'Image'], ['Captions', `${xsTextPool.length}`]])
        });
      } catch (e) {
        return sock.sendMessage(chat, { text: panelMsg('XS ERROR', [['Detail', e.message]]) });
      }
    }
    if (cmd === 'xstxtlist') {
      return sock.sendMessage(chat, { text: formatTextList('XS TEXTS', xsTextPool) });
    }
    if (cmd === 'xstextrm') {
      const q = args.join(' ').trim();
      if (!q) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}xstextrm <index_or_text>`]])
        });
      }
      const res = removeFromPool(xsTextPool, q);
      if (!res.removed) {
        return sock.sendMessage(chat, { text: panelMsg('XS POOL', [['Error', 'Not found']]) });
      }
      xsTextPool = res.pool;
      saveJson(XS_TEXT_FILE, xsTextPool);
      return sock.sendMessage(chat, { text: panelMsg('XS POOL', [['Removed', res.removed]]) });
    }
    if (cmd === 'xsclear') {
      xsTextPool = []; xsImageBuffer = null; saveJson(XS_TEXT_FILE, []); xsTextIndex = 0;
      return sock.sendMessage(chat, { text: panelMsg('XS POOL', [['Status', 'Cleared']]) });
    }
    if (cmd === 'xsstart') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, HEAVY_LOOP_DELAY_MS);
      const targets = extractTargets(m, args, targetChat, senderNum);
      if (!targets.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}hadd <@user/JID/num>`]])
        });
      }
      if (!xsImageBuffer) {
        return sock.sendMessage(chat, {
          text: panelMsg('MEDIA MISSING', [['Command', `${PREFIX}xsadd`]])
        });
      }
      if (!xsTextPool.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('POOL EMPTY', [['Command', `${PREFIX}xsadd <text>`]])
        });
      }

      const key = 'xs:' + targetChat;
      if (loopEntries.has(key)) {
        return sock.sendMessage(chat, { text: panelMsg('XS', [['Status', 'Already running']]) });
      }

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
      if (!stopLoopByKey(key)) {
        return sock.sendMessage(chat, { text: panelMsg('XS', [['Status', 'Not running']]) });
      }
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('XS'));
      return;
    }

    if (cmd === 'nika') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, DEFAULT_LOOP_DELAY_MS);
      const targets = extractTargets(m, args, targetChat, senderNum);
      if (!targets.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}hadd <@user/JID/num>`]])
        });
      }

      const key = 'nika:' + targetChat;
      if (loopEntries.has(key)) {
        return sock.sendMessage(chat, { text: panelMsg('NIKA', [['Status', 'Already running']]) });
      }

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
      if (!stopLoopByKey(key)) {
        return sock.sendMessage(chat, { text: panelMsg('NIKA', [['Status', 'Not running']]) });
      }
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('NIKA'));
      return;
    }

    if (cmd === 'xd') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, DEFAULT_LOOP_DELAY_MS);

      const key = 'xd:' + targetChat;
      if (loopEntries.has(key)) {
        return sock.sendMessage(chat, { text: panelMsg('XD', [['Status', 'Already running']]) });
      }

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
      if (!stopLoopByKey(key)) {
        return sock.sendMessage(chat, { text: panelMsg('XD', [['Status', 'Not running']]) });
      }
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('XD'));
      return;
    }

    if (cmd === 'kid') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, DEFAULT_LOOP_DELAY_MS);

      const key = 'kid:' + targetChat;
      if (loopEntries.has(key)) {
        return sock.sendMessage(chat, { text: panelMsg('KID', [['Status', 'Already running']]) });
      }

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
      if (!stopLoopByKey(key)) {
        return sock.sendMessage(chat, { text: panelMsg('KID', [['Status', 'Not running']]) });
      }
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('KID'));
      return;
    }

    if (cmd === 'park') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, DEFAULT_PARK_DELAY_MS);
      const key = 'park:' + targetChat;
      if (loopEntries.has(key)) {
        return sock.sendMessage(chat, { text: panelMsg('PARK', [['Status', 'Already running']]) });
      }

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
              await sendWithExactTyping(
                s,
                targetChat,
                delayVal,
                { text: panelMsg('PARK', [['System', BOT_DISPLAY], ['Zone', 'Locked']]) },
                {},
                { key, runId }
              );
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
      if (!stopLoopByKey(key)) {
        return sock.sendMessage(chat, { text: panelMsg('PARK', [['Status', 'Not running']]) });
      }
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('PARK'));
      return;
    }

    if (cmd === 'godnc') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }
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
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}godnc <1-5> <ms> <name>`]])
        });
      }

      const key = 'godnc:' + targetChat;
      if (loopEntries.has(key)) {
        return sock.sendMessage(chat, { text: panelMsg('GODNC', [['Status', 'Already running']]) });
      }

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
      if (!stopLoopByKey(key)) {
        return sock.sendMessage(chat, { text: panelMsg('GODNC', [['Status', 'Not running']]) });
      }
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('GODNC'));
      return;
    }

    if (cmd === 'ultradesc') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, DEFAULT_LOOP_DELAY_MS);
      const customName = args.slice(1).join(' ').trim() || 'TARGET';
      const key = 'ultradesc:' + targetChat;
      if (loopEntries.has(key)) {
        return sock.sendMessage(chat, { text: panelMsg('ULTRADESC', [['Status', 'Already running']]) });
      }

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
      if (!stopLoopByKey(key)) {
        return sock.sendMessage(chat, { text: panelMsg('ULTRADESC', [['Status', 'Not running']]) });
      }
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('ULTRADESC'));
      return;
    }

    if (cmd === 'uniquespm') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }
      const targetChat = resolved.targetChat;
      const mode = parseInt(args[0], 10);
      const d = resolveDelayMs(args[1], senderNum, HEAVY_LOOP_DELAY_MS);
      const customName = args.slice(2).join(' ').trim() || 'TARGET';
      const pools = { 1: uniquespmTextPool, 2: uniquespm2TextPool, 3: uniquespm3TextPool };
      const pool = pools[mode];
      if (!pool) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}uniquespm <1/2/3> <ms> <name>`]])
        });
      }

      const key = 'uniquespm:' + targetChat;
      if (loopEntries.has(key)) {
        return sock.sendMessage(chat, { text: panelMsg('UNIQUESPM', [['Status', 'Already running']]) });
      }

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
      if (!stopLoopByKey(key)) {
        return sock.sendMessage(chat, { text: panelMsg('UNIQUESPM', [['Status', 'Not running']]) });
      }
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('UNIQUESPM'));
      return;
    }

    if (cmd === 'sv') {
      const ctx = m.message.extendedTextMessage?.contextInfo;
      const rawT = ctx?.participant || ctx?.mentionedJid?.[0] || normalizeJid(args[0]);
      const t = normalizeJid(rawT) || rawT;
      if (!t) {
        return sock.sendMessage(chat, {
          text: panelMsg('USAGE', [['Command', `${PREFIX}sv <reply/JID>`]])
        });
      }
      activeSvTargets.set(chat, t);
      return sock.sendMessage(chat, {
        text: panelMsg('SV TRAP LOCKED', [['Target', `@${jidKey(t)}`]]),
        mentions: t.endsWith('@g.us') ? [] : [t]
      });
    }
    if (cmd === 'svstop') {
      activeSvTargets.delete(chat);
      return sock.sendMessage(chat, { text: makeStopBanner('SV') });
    }

    if (cmd === 'swipe') {
      const resolved = await resolveTargetChat(chat, senderNum, isDM);
      if (!resolved.ok) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}startgc [ms] <link>`]])
        });
      }
      const targetChat = resolved.targetChat;
      const d = resolveDelayMs(args[0], senderNum, HEAVY_LOOP_DELAY_MS);
      const targets = extractTargets(m, args, targetChat, senderNum);
      if (!targets.length) {
        return sock.sendMessage(chat, {
          text: panelMsg('TARGET REQUIRED', [['Command', `${PREFIX}hadd <@user/JID/num>`]])
        });
      }

      const key = 'swipe:' + targetChat;
      if (loopEntries.has(key)) {
        return sock.sendMessage(chat, { text: panelMsg('SWIPE', [['Status', 'Already running']]) });
      }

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
      if (!stopLoopByKey(key)) {
        return sock.sendMessage(chat, { text: panelMsg('SWIPE', [['Status', 'Not running']]) });
      }
      await sendTargetGcNotice(sock, chat, targetChat, makeStopBanner('SWIPE'));
      return;
    }

    if (cmd === 'active') {
      return sock.sendMessage(chat, {
        text: panelMsg('ACTIVE MONITOR', [
          ['NIKA', `${countLoopsByType('nika')}`],
          ['CS', `${countLoopsByType('cs')}`],
          ['NTE', `${countLoopsByType('nte')}`],
          ['TGS', `${countLoopsByType('tgs')}`],
          ['HAKI', `${countLoopsByType('haki')}`],
          ['XS', `${countLoopsByType('xs')}`],
          ['GODNC', `${countLoopsByType('godnc')}`],
          ['SWIPE', `${countLoopsByType('swipe')}`],
          ['SV', `${activeSvTargets.size}`],
          ['Bots Online', `${getAllActiveSocks().length}`]
        ])
      });
    }
    if (cmd === 'freeze') {
      stopAllTimers();
      detainedUsers.clear();
      sysLog('FREEZE', 'All loops stopped and detentions cleared.');
      return sock.sendMessage(chat, {
        text: panelMsg('SYSTEM FREEZE', [['Status', 'All timers halted']])
      });
    }
  } catch (err) {
    sysLog('ERR', `Handler error: ${err.message}`);
  }
}

// ====================== CONNECTION-READY PAIRING ======================
function isMainSocketReady(sock) {
  if (!sock) return false;
  const ws = sock.ws;
  return Boolean(ws && ws.readyState === 1);
}

async function waitForMainSocketReady(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (mainSock && isMainSocketReady(mainSock)) {
      return mainSock;
    }
    await delay(500);
  }
  return mainSock || null;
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

    sock.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
      if (connection === 'close') {
        isStartingMain = false;
        const code = lastDisconnect?.error?.output?.statusCode;
        setBotState('Offline', 'Not Connected', botState.pairingCode);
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
          setBotState('Offline', 'Not Connected', '');
          sysLog('EXIT', 'Session logged out and cleared.');
        }
      }

      if (connection === 'open') {
        isStartingMain = false;
        pendingPairingPhone = null;
        const liveNum = sock.user?.id ? jidKey(sock.user.id) : 'Connected';
        setBotState('Online', liveNum, '');
        sysLog('LIVE', `${BOT_NAME} is online (+${liveNum}).`);

        if (activeOwner) {
          try {
            await sock.sendMessage(activeOwner + '@s.whatsapp.net', {
              text: panelMsg('BOT ONLINE', [
                ['System', BOT_DISPLAY],
                ['Prefix', PREFIX],
                ['Owner', `@${activeOwner}`]
              ]),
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

async function requestPairingWhenConnected(phoneInput, targetSocket = null) {
  const digits = normalizeNum(phoneInput);
  if (!digits || digits.length < 10) {
    return { ok: false, error: 'Enter valid WhatsApp number with country code.' };
  }

  const readySock = await waitForMainSocketReady(15000);
  if (!readySock) {
    return { ok: false, error: 'Connection not ready yet. Wait a moment and try again.' };
  }

  try {
    await delay(1200);
    let code = await readySock.requestPairingCode(digits);
    code = code?.match(/.{1,4}/g)?.join('-') || code;
    setBotState(botState.status, botState.connectedNumber, code);
    sysLog('PAIR', `Pairing Code (+${digits}) -> ${code}`);
    io.emit('pairing_code', code);
    if (targetSocket) {
      targetSocket.emit('pairing_code', code);
    }
    return { ok: true, code, phone: digits };
  } catch (err) {
    sysLog('ERR', `Pairing error: ${err?.message || err}`);
    return { ok: false, error: err?.message || 'Pairing failed.' };
  }
}

io.on('connection', (socket) => {
  socket.emit('status_update', botState);

  socket.on('start_bot', async (data) => {
    if (data?.password !== ADMIN_PASSWORD) {
      return socket.emit('log', { type: 'error', msg: 'Wrong Password!' });
    }
    const cleanPhone = normalizeNum(data?.phone);
    if (!cleanPhone || cleanPhone.length < 10) {
      return socket.emit('log', { type: 'error', msg: 'Enter valid WhatsApp number with country code.' });
    }

    socket.emit('log', { type: 'info', msg: `Connecting socket for +${cleanPhone}...` });
    await startBot(cleanPhone);
    const res = await requestPairingWhenConnected(cleanPhone, socket);

    if (!res.ok) {
      socket.emit('log', { type: 'error', msg: res.error });
    } else {
      socket.emit('log', { type: 'success', msg: `Pairing code ready: ${res.code}` });
    }
  });

  socket.on('stop_bot', async (data) => {
    if (data?.password !== ADMIN_PASSWORD) {
      return socket.emit('log', { type: 'error', msg: 'Wrong Password!' });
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
    setBotState('Offline', 'Not Connected', '');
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
  console.log(`${BOT_NAME} server running on port ${PORT}`);
});
