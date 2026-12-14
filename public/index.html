<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>L3V1 CONTROL — KYOKA SUIGETSU</title>
  <script src="/socket.io/socket.io.js"></script>
  <style>
    :root {
      --bg: #000000;
      --surface: #070709;
      --card: #0b0b0e;
      --input-bg: #111116;
      --border: #22222c;
      --border-glow: #343444;
      --text: #f5f5f7;
      --muted: #8e8e9a;
      --danger: #ff453a;
      --ok: #30d158;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    }

    body {
      min-height: 100vh;
      background: var(--bg);
      color: var(--text);
      display: flex;
      justify-content: center;
      padding: 22px 14px 40px;
    }

    .container {
      width: 100%;
      max-width: 520px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 22px;
      padding: 26px 20px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.95);
    }

    .header {
      text-align: center;
      margin-bottom: 22px;
    }

    .title {
      font-size: 24px;
      font-weight: 800;
      letter-spacing: 2.5px;
      color: #ffffff;
      text-transform: uppercase;
    }

    .subtitle {
      margin-top: 6px;
      font-size: 11px;
      letter-spacing: 2.2px;
      color: var(--muted);
      text-transform: uppercase;
    }

    .status-bar {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 15px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 18px;
    }

    .status-num {
      font-size: 14px;
      font-weight: 600;
      color: #e4e4e7;
    }

    .pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 13px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      background: #141419;
      border: 1px solid #2a2a35;
      color: var(--muted);
      white-space: nowrap;
    }

    .pill.online {
      color: var(--ok);
      border-color: rgba(48, 209, 88, 0.35);
      background: rgba(48, 209, 88, 0.08);
    }

    .pill.offline {
      color: var(--danger);
      border-color: rgba(255, 69, 58, 0.3);
      background: rgba(255, 69, 58, 0.08);
    }

    .box {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 18px 16px;
      margin-bottom: 18px;
    }

    .section-label {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 1.8px;
      color: #a1a1aa;
      text-transform: uppercase;
      margin-bottom: 14px;
    }

    .field {
      width: 100%;
      background: var(--input-bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px 15px;
      color: #ffffff;
      font-size: 14px;
      outline: none;
      margin-bottom: 12px;
      transition: border-color 0.2s ease, background 0.2s ease;
    }

    .field:focus {
      border-color: #525266;
      background: #15151c;
    }

    .field::placeholder {
      color: #6b6b78;
    }

    .btn-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-top: 4px;
    }

    button {
      border: 1px solid var(--border-glow);
      border-radius: 12px;
      padding: 14px 12px;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      transition: transform 0.12s ease, background 0.2s ease, border-color 0.2s ease;
    }

    button:active {
      transform: scale(0.98);
    }

    .btn-primary {
      background: #ffffff;
      color: #000000;
      border-color: #ffffff;
    }

    .btn-primary:hover {
      background: #e4e4e7;
    }

    .btn-logout {
      background: #140b0c;
      color: #ff6961;
      border-color: rgba(255, 69, 58, 0.35);
    }

    .btn-logout:hover {
      background: #221012;
    }

    .pair-output {
      margin-top: 14px;
      text-align: center;
      font-size: 19px;
      font-weight: 800;
      letter-spacing: 3px;
      color: #ffffff;
      min-height: 26px;
    }

    .logs-box {
      background: #040406;
      border: 1px solid var(--border);
      border-radius: 12px;
      height: 150px;
      padding: 12px;
      overflow-y: auto;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      line-height: 1.5;
      color: #b4b4c0;
    }

    .log-line {
      margin-bottom: 4px;
      word-break: break-word;
    }

    .log-error { color: #ff6961; }
    .log-success { color: #30d158; }
    .log-info { color: #b4b4c0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="title">L3V1 CONTROL</div>
      <div class="subtitle">KYOKA SUIGETSU // DASHBOARD</div>
    </div>

    <div class="status-bar">
      <div class="status-num" id="numberLabel">Number: Not Connected</div>
      <div class="pill offline" id="statusPill">● Offline</div>
    </div>

    <div class="box">
      <div class="section-label">1. AUTH &amp; WHATSAPP PAIRING</div>
      <input
        id="masterPass"
        class="field"
        type="password"
        placeholder="Master Password (LEVI)"
        autocomplete="off"
      />
      <input
        id="phoneInput"
        class="field"
        type="text"
        placeholder="WhatsApp Number with country code (e.g. 919876543210)"
        autocomplete="off"
      />
      <div class="btn-row">
        <button class="btn-primary" onclick="generatePairCode()">Generate Pairing Code</button>
        <button class="btn-logout" onclick="logoutSession()">Logout</button>
      </div>
      <div class="pair-output" id="pairCodeDisplay"></div>
    </div>

    <div class="box" style="margin-bottom: 0;">
      <div class="section-label">2. LIVE SYSTEM LOGS</div>
      <div class="logs-box" id="logsBox"></div>
    </div>
  </div>

  <script>
    const socket = io();
    const logsBox = document.getElementById('logsBox');
    const numberLabel = document.getElementById('numberLabel');
    const statusPill = document.getElementById('statusPill');
    const pairCodeDisplay = document.getElementById('pairCodeDisplay');

    function appendLog(msg, type = 'info') {
      const div = document.createElement('div');
      div.className = `log-line log-${type}`;
      div.textContent = msg;
      logsBox.appendChild(div);
      logsBox.scrollTop = logsBox.scrollHeight;
    }

    function generatePairCode() {
      const password = document.getElementById('masterPass').value.trim();
      const phone = document.getElementById('phoneInput').value.trim();
      if (!phone) {
        appendLog('⚠️ Enter WhatsApp number with country code first.', 'error');
        return;
      }
      pairCodeDisplay.textContent = '...';
      socket.emit('start_bot', { password, phone });
    }

    function logoutSession() {
      const password = document.getElementById('masterPass').value.trim();
      socket.emit('stop_bot', { password });
    }

    socket.on('status_update', (state) => {
      const num = state?.connectedNumber || 'Not Connected';
      numberLabel.textContent = `Number: ${num}`;
      if (state?.status === 'Online') {
        statusPill.textContent = '● Online';
        statusPill.className = 'pill online';
        pairCodeDisplay.textContent = '';
      } else {
        statusPill.textContent = '● Offline';
        statusPill.className = 'pill offline';
      }
    });

    socket.on('pairing_code', (code) => {
      pairCodeDisplay.textContent = code || '';
    });

    socket.on('log', (entry) => {
      if (!entry) return;
      if (typeof entry === 'string') {
        appendLog(entry, 'info');
      } else {
        appendLog(entry.msg || '', entry.type || 'info');
      }
    });

    appendLog('✦ L3V1 Control panel connected via Socket.IO.', 'info');
  </script>
</body>
</html>
