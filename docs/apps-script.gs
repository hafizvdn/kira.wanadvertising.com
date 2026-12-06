/**
 * Google Apps Script: serves and updates the "Prices" sheet for calculator.wanadvertising.com
 *
 * SETUP:
 * 1. Open your Google Sheet -> Extensions -> Apps Script -> paste this file.
 * 2. Set the passwords in Project Settings (gear icon) -> Script Properties -> Add script property:
 *      STAFF_PASSWORD  = password staff type to open the calculator (shared by all staff)
 *      ADMIN_PASSWORD  = password for the Admin page (edit prices); it also works as a staff password
 *      ALERT_EMAIL     = (optional) who gets an email when logins are locked after many wrong passwords.
 *                        Default: your own Gmail (the script owner). Comma-separate several; "off" disables.
 *    Then pick testAlertEmail in the toolbar and press ▶ Run once, to allow sending email.
 * 3. Deploy -> New deployment -> Web app
 *      Execute as: Me
 *      Who has access: Anyone
 * 4. Copy the /exec URL into VITE_PRICES_URL.
 *
 * NOTE: Whenever you edit this script, deploy a NEW version (Deploy -> Manage deployments -> Edit -> New version).
 */

const SHEET_NAME = 'Prices';

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('Sheet "' + SHEET_NAME + '" not found');
  return sheet;
}

function getHeaderMap(sheet) {
  const values = sheet.getDataRange().getValues();
  if (!values.length) return { header: [], rows: [], idx: {} };
  const header = values[0].map((h) => String(h).trim().toLowerCase());
  const idx = {
    calculator: header.indexOf('calculator'),
    key: header.indexOf('key'),
    label: header.indexOf('label'),
    rate: header.indexOf('rate'),
    note: header.indexOf('note'),
  };
  return { header, rows: values.slice(1), idx };
}

function readAllRows(sheet) {
  const { rows, idx } = getHeaderMap(sheet);
  const list = [];
  rows.forEach((row) => {
    const key = idx.key >= 0 ? String(row[idx.key]).trim() : '';
    if (!key) return;
    const calculator = idx.calculator >= 0 ? String(row[idx.calculator]).trim().toLowerCase() : '';
    const label = idx.label >= 0 ? String(row[idx.label]).trim() : '';
    const rawRate = idx.rate >= 0 ? row[idx.rate] : '';
    const rate = rawRate === '' || rawRate === null || rawRate === undefined ? null : Number(rawRate);
    const note = idx.note >= 0 ? String(row[idx.note]).trim() : '';
    list.push({
      calculator,
      key,
      label,
      rate: Number.isFinite(rate) ? rate : null,
      note,
    });
  });
  return list;
}

function rowsToPricesMap(list) {
  const out = {};
  list.forEach((r) => {
    const full = r.calculator && !r.key.startsWith(r.calculator + '.')
      ? r.calculator + '.' + r.key
      : r.key;
    out[full] = r.rate;
  });
  return out;
}

function getConfiguredPassword() {
  return (PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD') || '').trim();
}

function secureEquals(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  let diff = a.length ^ b.length;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function verifyPassword(password) {
  const expected = getConfiguredPassword();
  if (!expected) {
    return { ok: false, error: 'ADMIN_PASSWORD is not set in Apps Script Project Settings -> Script Properties.' };
  }
  if (!password || !secureEquals(String(password), expected)) {
    return { ok: false, error: 'Incorrect password.' };
  }
  return { ok: true };
}

function getStaffPassword() {
  return (PropertiesService.getScriptProperties().getProperty('STAFF_PASSWORD') || '').trim();
}

/** Staff login: the STAFF_PASSWORD (or the ADMIN_PASSWORD) unlocks the prices. */
function verifyStaff(key) {
  const staff = getStaffPassword();
  if (!staff) {
    return { ok: false, code: 'staff_not_set', error: 'STAFF_PASSWORD is not set in Apps Script Project Settings -> Script Properties.' };
  }
  const admin = getConfiguredPassword();
  const k = key ? String(key) : '';
  if (k && secureEquals(k, staff)) return { ok: true, fp: fingerprint(staff) };
  if (k && admin && secureEquals(k, admin)) return { ok: true, fp: fingerprint(admin) };
  return { ok: false, code: 'staff_auth', error: 'Incorrect staff password.' };
}

const LOG_SHEET_NAME = 'Logins';
const LOG_MAX_ROWS = 5000;
const NOTES_SHEET_NAME = 'Notes';
const NOTE_MAX_LEN = 10000;
const NOTE_THEMES = { yellow: true, mint: true, sky: true, rose: true };

function getNotesSheet(createIfMissing) {
  const ss = SpreadsheetApp.getActive();
  let sheet = ss.getSheetByName(NOTES_SHEET_NAME);
  if (!sheet && createIfMissing) {
    sheet = ss.insertSheet(NOTES_SHEET_NAME);
    sheet.appendRow(['Scope', 'Text', 'Theme', 'UpdatedBy', 'UpdatedAt']);
    sheet.setFrozenRows(1);
    sheet.getRange('B:B').setNumberFormat('@');
    sheet.getRange('E:E').setNumberFormat('d mmm yyyy hh:mm');
  }
  return sheet;
}

function readSharedNote() {
  const sheet = getNotesSheet(false);
  if (!sheet || sheet.getLastRow() < 2) {
    return { text: '', theme: 'yellow', updatedBy: '', updatedAt: 0 };
  }
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0] || '').trim().toLowerCase() === 'shared') {
      const rawTheme = String(values[i][2] || 'yellow').trim().toLowerCase();
      const rawTime = values[i][4];
      const updatedAt = rawTime instanceof Date ? rawTime.getTime() : Date.parse(rawTime) || 0;
      return {
        text: String(values[i][1] == null ? '' : values[i][1]),
        theme: NOTE_THEMES[rawTheme] ? rawTheme : 'yellow',
        updatedBy: String(values[i][3] || ''),
        updatedAt: updatedAt,
      };
    }
  }
  return { text: '', theme: 'yellow', updatedBy: '', updatedAt: 0 };
}

function writeSharedNote(text, theme, updatedBy) {
  const sheet = getNotesSheet(true);
  const cleanText = String(text == null ? '' : text).slice(0, NOTE_MAX_LEN);
  const cleanTheme = NOTE_THEMES[String(theme || '').toLowerCase()] ? String(theme).toLowerCase() : 'yellow';
  const cleanBy = logText(updatedBy, 60) || 'Staff';
  const now = new Date();
  const values = sheet.getDataRange().getValues();
  let rowNum = -1;
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0] || '').trim().toLowerCase() === 'shared') {
      rowNum = i + 1;
      break;
    }
  }
  const row = ['shared', cleanText, cleanTheme, cleanBy, now];
  if (rowNum > 0) {
    sheet.getRange(rowNum, 1, 1, 5).setValues([row]);
  } else {
    sheet.appendRow(row);
  }
  return { text: cleanText, theme: cleanTheme, updatedBy: cleanBy, updatedAt: now.getTime() };
}

/** Plain text for the log: short, and never treated as a spreadsheet formula. */
function logText(v, max) {
  let t = String(v || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

const RESULT = {
  OK: '✅ Success',
  FAIL: '❌ Wrong password',
  ADMIN_OK: '🔑 Admin login',
  ADMIN_FAIL: '❌ Wrong admin password',
  LOCKED: '🚫 Locked 15 min',
};

/** Appends one row to the "Logins" tab (created on first use): Time | Name | Result | Device. */
function logLogin(name, result, device) {
  try {
    const ss = SpreadsheetApp.getActive();
    let log = ss.getSheetByName(LOG_SHEET_NAME);
    if (!log) {
      log = ss.insertSheet(LOG_SHEET_NAME);
      log.appendRow(['Time', 'Name', 'Result', 'Device']);
      log.setFrozenRows(1);
      log.getRange('A:A').setNumberFormat('d mmm yyyy hh:mm');
    }
    log.appendRow([new Date(), logText(name, 60) || '(no name)', result, logText(device, 120)]);
    const extra = log.getLastRow() - 1 - LOG_MAX_ROWS;
    if (extra > 0) log.deleteRows(2, extra); // keep the newest LOG_MAX_ROWS entries
  } catch (err) {
    // Logging must never block prices.
  }
}

/* ------------------------------------------------------------------ *
 * Brute-force protection + per-device login tokens
 * ------------------------------------------------------------------ */
const MAX_FAILS = 10;                       // wrong passwords allowed ...
const FAIL_WINDOW_SEC = 15 * 60;            // ... within 15 minutes, then
const LOCK_SEC = 15 * 60;                   // password logins pause for 15 minutes
const STAFF_TOKEN_DAYS = 30;
const ADMIN_TOKEN_HOURS = 12;
const MAX_TOKENS = 300;

function sha256(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
/** Short hash of a password: tokens stop working when the password they were issued with changes. */
function fingerprint(pw) { return sha256('fp|' + pw).slice(0, 16); }

/** Milliseconds left on a lockout for 'staff' or 'admin' (0 = not locked). */
function lockedFor(bucket) {
  const until = Number(CacheService.getScriptCache().get('lock_' + bucket) || 0);
  return Math.max(0, until - Date.now());
}
function lockedResponse(bucket) {
  const min = Math.max(1, Math.ceil(lockedFor(bucket) / 60000));
  return { ok: false, code: 'locked', error: 'Too many wrong passwords. Login is paused for ' + min + ' more minute' + (min === 1 ? '' : 's') + '.' };
}
/** Counts a wrong password; after MAX_FAILS the bucket is locked and one "Locked" row is logged. */
function recordFailure(bucket, name, device) {
  const cache = CacheService.getScriptCache();
  const n = Number(cache.get('fail_' + bucket) || 0) + 1;
  logLogin(name, bucket === 'admin' ? RESULT.ADMIN_FAIL : RESULT.FAIL, device);
  if (n >= MAX_FAILS) {
    cache.put('lock_' + bucket, String(Date.now() + LOCK_SEC * 1000), LOCK_SEC);
    cache.remove('fail_' + bucket);
    logLogin(bucket === 'admin' ? 'Admin page' : 'Staff login', RESULT.LOCKED, MAX_FAILS + ' wrong passwords');
    sendLockoutAlert(bucket);
  } else {
    cache.put('fail_' + bucket, String(n), FAIL_WINDOW_SEC);
  }
}

/* ------------------------------------------------------------------ *
 * Email alert when login is locked (many wrong passwords)
 * ------------------------------------------------------------------ */
const ALERT_EVERY_SEC = 60 * 60; // at most one email per hour for staff, and one for admin

/** Where alerts go: Script Property ALERT_EMAIL (comma-separated), else the script owner's Gmail. */
function alertRecipient() {
  const set = (PropertiesService.getScriptProperties().getProperty('ALERT_EMAIL') || '').trim();
  if (set) return set;
  try { return Session.getEffectiveUser().getEmail(); } catch (e) { return ''; }
}

/** Emails the owner that password logins were locked; never blocks the login flow. */
function sendLockoutAlert(bucket) {
  try {
    if ((PropertiesService.getScriptProperties().getProperty('ALERT_EMAIL') || '').trim().toLowerCase() === 'off') return;
    const cache = CacheService.getScriptCache();
    if (cache.get('alerted_' + bucket)) return;
    const to = alertRecipient();
    if (!to) return;
    cache.put('alerted_' + bucket, '1', ALERT_EVERY_SEC);

    const what = bucket === 'admin' ? 'Admin page' : 'Staff login';
    const tz = Session.getScriptTimeZone();
    const fmt = function (t) { return Utilities.formatDate(new Date(t), tz, 'd MMM yyyy, HH:mm'); };
    const recent = readLogins(40)
      .filter(function (l) { return !l.ok && l.result.indexOf('🚫') !== 0; })
      .slice(0, MAX_FAILS)
      .map(function (l) { return '  ' + fmt(l.time) + '  ·  ' + (l.name || '(no name)') + '  ·  ' + (l.device || 'unknown device'); });
    const sheetUrl = SpreadsheetApp.getActive().getUrl();

    MailApp.sendEmail({
      to: to,
      subject: '⚠️ WAN Calculator: ' + MAX_FAILS + ' wrong passwords. ' + what + ' locked for 15 min',
      body: [
        'Someone typed a wrong password ' + MAX_FAILS + ' times in 15 minutes on the ' + what + ' of calculator.wanadvertising.com.',
        'Password logins are paused for 15 minutes. Staff who are already logged in can keep working.',
        '',
        'Recent wrong passwords (time · name typed · device):',
        recent.join('\n') || '  (see the Logins tab)',
        '',
        'If this was not one of your staff:',
        '  1. Change ' + (bucket === 'admin' ? 'ADMIN_PASSWORD' : 'STAFF_PASSWORD') + ' in Apps Script → Project Settings → Script Properties' + (bucket === 'admin' ? '.' : ' (this also logs out every device).'),
        '  2. Check Admin → Staff Logins on the calculator.',
        '',
        'Login history: ' + sheetUrl,
        '',
        'You get at most one of these emails per hour. To turn them off, set the Script Property ALERT_EMAIL to "off".',
      ].join('\n'),
    });
  } catch (err) {
    // Alerts must never block logins (e.g. daily email quota reached).
  }
}

/** Run this once from the Apps Script editor (▶ Run) to allow sending email and to test the alert. */
function testAlertEmail() {
  const to = alertRecipient();
  MailApp.sendEmail(to, '✅ WAN Calculator: login alerts are working',
    'This is a test. You will get an email here when someone types a wrong password ' + MAX_FAILS + ' times in 15 minutes.');
  Logger.log('Test email sent to ' + to);
}

function newToken() {
  return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
}
/** Stores a token (only its hash) in Script Properties and returns { token, expires }. */
function issueToken(role, name, device, fp, ttlMs) {
  const props = PropertiesService.getScriptProperties();
  const token = newToken();
  const now = Date.now();
  const rec = { role: role, name: logText(name, 60), device: logText(device, 120), fp: fp, created: now, expires: now + ttlMs };
  props.setProperty('tok_' + sha256(token), JSON.stringify(rec));
  cleanupTokens(props);
  return { token: token, expires: rec.expires };
}
function allTokens(props) {
  const all = props.getProperties();
  const out = [];
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('tok_') !== 0) return;
    try { const r = JSON.parse(all[k]); r.key = k; out.push(r); } catch (e) { out.push({ key: k, expires: 0 }); }
  });
  return out;
}
/** Removes expired tokens, tokens of changed passwords, and the oldest ones over MAX_TOKENS. */
function cleanupTokens(props) {
  const now = Date.now();
  const valid = [];
  allTokens(props).forEach(function (r) {
    if (!(r.expires > now) || !fpValid(r)) props.deleteProperty(r.key); else valid.push(r);
  });
  valid.sort(function (a, b) { return a.created - b.created; });
  while (valid.length > MAX_TOKENS) props.deleteProperty(valid.shift().key);
}
function fpValid(rec) {
  const admin = getConfiguredPassword();
  if (rec.role === 'admin') return !!admin && rec.fp === fingerprint(admin);
  const staff = getStaffPassword();
  return (!!staff && rec.fp === fingerprint(staff)) || (!!admin && rec.fp === fingerprint(admin));
}
/** The token's record if it is valid for this role, else null. */
function checkToken(token, role) {
  if (!token || typeof token !== 'string' || token.length < 32) return null;
  const raw = PropertiesService.getScriptProperties().getProperty('tok_' + sha256(token));
  if (!raw) return null;
  try {
    const rec = JSON.parse(raw);
    if (rec.role !== role || !(rec.expires > Date.now()) || !fpValid(rec)) return null;
    return rec;
  } catch (e) { return null; }
}
/** Logged-in staff devices for the Admin page (id = short hash, never the token). */
function listSessions() {
  const now = Date.now();
  return allTokens(PropertiesService.getScriptProperties())
    .filter(function (r) { return r.role === 'staff' && r.expires > now && fpValid(r); })
    .sort(function (a, b) { return b.created - a.created; })
    .map(function (r) { return { id: r.key.slice(4, 20), name: r.name, device: r.device, created: r.created, expires: r.expires }; });
}
/** Logs out one staff device (id) or all staff devices (all = true). Returns how many were removed. */
function revokeSessions(id, all) {
  const props = PropertiesService.getScriptProperties();
  let n = 0;
  allTokens(props).forEach(function (r) {
    if (r.role !== 'staff') return;
    if (all || (id && r.key.slice(4, 20) === String(id))) { props.deleteProperty(r.key); n++; }
  });
  return n;
}

/** Newest-first login entries for the Admin page: [{ time, name, ok, device }]. */
function readLogins(limit) {
  const n = Math.max(1, Math.min(1000, Number(limit) || 200));
  const log = SpreadsheetApp.getActive().getSheetByName(LOG_SHEET_NAME);
  if (!log) return [];
  const last = log.getLastRow();
  if (last < 2) return [];
  const count = Math.min(n, last - 1);
  const values = log.getRange(last - count + 1, 1, count, 4).getValues();
  return values.reverse().map(function (r) {
    const t = r[0] instanceof Date ? r[0].getTime() : Date.parse(r[0]) || 0;
    const result = String(r[2] || '');
    return { time: t, name: String(r[1] || ''), ok: result.indexOf('✅') === 0 || result.indexOf('🔑') === 0, result: result, device: String(r[3] || '') };
  });
}

/**
 * Read endpoint for the calculators (GET):
 *   ?login=1&key=<staff password>&name=&device=  -> { ok, token, expires, prices }   (logged in "Logins")
 *   ?token=<token>                               -> { "sticker.white": 6, ... }
 * Wrong passwords are logged and counted; after 10 in 15 minutes password logins pause for 15 minutes.
 * Devices that are already logged in (token) keep working during a lockout.
 */
function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.token) {
      if (!checkToken(p.token, 'staff')) {
        return jsonOut({ ok: false, code: 'token_invalid', error: 'You were logged out (session expired, password changed or logged out by admin). Please log in again.' });
      }
      if (p.note === '1') {
        return jsonOut({ ok: true, note: readSharedNote() });
      }
      return jsonOut(rowsToPricesMap(readAllRows(getSheet())));
    }
    if (p.login !== '1') return jsonOut({ ok: false, code: 'login_required', error: 'Please log in again.' });

    if (lockedFor('staff')) return jsonOut(lockedResponse('staff'));
    const auth = verifyStaff(p.key);
    if (!auth.ok) {
      if (auth.code === 'staff_auth') recordFailure('staff', p.name, p.device);
      return jsonOut(auth);
    }
    const t = issueToken('staff', p.name, p.device, auth.fp, STAFF_TOKEN_DAYS * 86400000);
    logLogin(p.name, RESULT.OK, p.device);
    return jsonOut({ ok: true, token: t.token, expires: t.expires, prices: rowsToPricesMap(readAllRows(getSheet())) });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err.message || err) });
  }
}

/**
 * Authenticated admin endpoint (accepts text/plain JSON body to avoid CORS preflight).
 * Auth: { password } (only with action "login"; returns an admin token) or { token } for everything else.
 * Actions:
 *   - { action: "login", password, device? }  -> rows + token (valid 12 h)
 *   - { action: "list" }
 *   - { action: "save",  password, rows: [{ calculator, key, label, rate, note }] }
 *   - { action: "delete", password, calculator, key }
 *   - { action: "logins", limit? }             (staff login history, newest first)
 *   - { action: "sessions" }                   (logged-in staff devices)
 *   - { action: "revoke", id? , all? }         (log out one / all staff devices)
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = e && e.postData && e.postData.contents ? JSON.parse(e.postData.contents) : {};
    const action = String(body.action || 'login').toLowerCase();

    // Staff-authenticated shared Sticky Note save (does not grant any admin access)
    if (action === 'note_save') {
      const staffRec = checkToken(body.staffToken, 'staff');
      if (!staffRec) {
        return jsonOut({ ok: false, code: 'token_invalid', error: 'Session expired. Please log in again.' });
      }
      lock.waitLock(10000);
      const saved = writeSharedNote(body.text, body.theme, staffRec.name);
      return jsonOut({ ok: true, note: saved });
    }

    let issued = null;
    if (body.token) {
      if (!checkToken(body.token, 'admin')) {
        return jsonOut({ ok: false, code: 'admin_session', error: 'Admin session expired. Please unlock again.' });
      }
    } else {
      if (action !== 'login') return jsonOut({ ok: false, code: 'admin_session', error: 'Please unlock the Admin page again.' });
      if (lockedFor('admin')) return jsonOut(lockedResponse('admin'));
      const auth = verifyPassword(body.password);
      if (!auth.ok) {
        if (getConfiguredPassword()) recordFailure('admin', 'Admin page', body.device);
        return jsonOut(auth);
      }
      issued = issueToken('admin', 'Admin', body.device, fingerprint(getConfiguredPassword()), ADMIN_TOKEN_HOURS * 3600000);
      logLogin('Admin', RESULT.ADMIN_OK, body.device);
    }

    const sheet = getSheet();

    if (action === 'login' || action === 'list') {
      const list = readAllRows(sheet);
      const out = { ok: true, rows: list, prices: rowsToPricesMap(list), updatedAt: Date.now() };
      if (issued) { out.token = issued.token; out.expires = issued.expires; }
      return jsonOut(out);
    }

    if (action === 'sessions') {
      return jsonOut({ ok: true, sessions: listSessions() });
    }

    if (action === 'revoke') {
      return jsonOut({ ok: true, removed: revokeSessions(body.id, body.all === true), sessions: listSessions() });
    }

    if (action === 'logins') {
      return jsonOut({ ok: true, logins: readLogins(body.limit) });
    }

    lock.waitLock(10000);

    if (action === 'save') {
      const updates = Array.isArray(body.rows) ? body.rows : [];
      const { header, rows, idx } = getHeaderMap(sheet);
      if (idx.key < 0 || idx.rate < 0) {
        return jsonOut({ ok: false, error: 'Sheet must have "key" and "rate" columns in row 1.' });
      }

      const rowIndexById = {};
      rows.forEach((row, i) => {
        const k = String(row[idx.key]).trim();
        if (!k) return;
        const c = idx.calculator >= 0 ? String(row[idx.calculator]).trim().toLowerCase() : '';
        const id = c && !k.startsWith(c + '.') ? c + '.' + k : k;
        rowIndexById[id] = i + 2; // 1-based sheet row (header is row 1)
      });

      updates.forEach((u) => {
        const k = String(u.key || '').trim();
        if (!k) return;
        const c = String(u.calculator || '').trim().toLowerCase();
        const id = c && !k.startsWith(c + '.') ? c + '.' + k : k;
        const rateVal = u.rate === null || u.rate === undefined || u.rate === '' ? '' : Number(u.rate);
        if (rateVal !== '' && (!Number.isFinite(rateVal) || rateVal < 0)) return;

        const existingRow = rowIndexById[id];
        if (existingRow) {
          sheet.getRange(existingRow, idx.rate + 1).setValue(rateVal);
          if (idx.label >= 0 && u.label !== undefined) {
            sheet.getRange(existingRow, idx.label + 1).setValue(String(u.label).trim());
          }
          if (idx.note >= 0 && u.note !== undefined) {
            sheet.getRange(existingRow, idx.note + 1).setValue(String(u.note).trim());
          }
        } else {
          const newRow = header.map(() => '');
          if (idx.calculator >= 0) newRow[idx.calculator] = c;
          newRow[idx.key] = k;
          if (idx.label >= 0) newRow[idx.label] = String(u.label || '').trim();
          newRow[idx.rate] = rateVal;
          if (idx.note >= 0) newRow[idx.note] = String(u.note || '').trim();
          sheet.appendRow(newRow);
          rowIndexById[id] = sheet.getLastRow();
        }
      });

      const list = readAllRows(sheet);
      return jsonOut({ ok: true, rows: list, prices: rowsToPricesMap(list), updatedAt: Date.now() });
    }

    if (action === 'delete') {
      const targetKey = String(body.key || '').trim();
      const targetCalc = String(body.calculator || '').trim().toLowerCase();
      const targetId = targetCalc && !targetKey.startsWith(targetCalc + '.')
        ? targetCalc + '.' + targetKey
        : targetKey;
      const { rows, idx } = getHeaderMap(sheet);
      for (let i = rows.length - 1; i >= 0; i--) {
        const k = String(rows[i][idx.key]).trim();
        const c = idx.calculator >= 0 ? String(rows[i][idx.calculator]).trim().toLowerCase() : '';
        const id = c && !k.startsWith(c + '.') ? c + '.' + k : k;
        if (id === targetId) {
          sheet.deleteRow(i + 2);
          break;
        }
      }
      const list = readAllRows(sheet);
      return jsonOut({ ok: true, rows: list, prices: rowsToPricesMap(list), updatedAt: Date.now() });
    }

    return jsonOut({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}
