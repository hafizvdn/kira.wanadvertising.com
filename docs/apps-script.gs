/**
 * Google Apps Script: serves and updates the "Prices" sheet for calculator.wanadvertising.com
 *
 * SETUP:
 * 1. Open your Google Sheet -> Extensions -> Apps Script -> paste this file.
 * 2. Set the passwords in Project Settings (gear icon) -> Script Properties -> Add script property:
 *      STAFF_PASSWORD  = password staff type to open the calculator (shared by all staff)
 *      ADMIN_PASSWORD  = password for the Admin page (edit prices); it also works as a staff password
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
  if (k && (secureEquals(k, staff) || (admin && secureEquals(k, admin)))) return { ok: true };
  return { ok: false, code: 'staff_auth', error: 'Incorrect staff password.' };
}

const LOG_SHEET_NAME = 'Logins';
const LOG_MAX_ROWS = 5000;

/** Plain text for the log: short, and never treated as a spreadsheet formula. */
function logText(v, max) {
  let t = String(v || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

/** Appends one row to the "Logins" tab (created on first use): Time | Name | Result | Device. */
function logLogin(name, ok, device) {
  try {
    const ss = SpreadsheetApp.getActive();
    let log = ss.getSheetByName(LOG_SHEET_NAME);
    if (!log) {
      log = ss.insertSheet(LOG_SHEET_NAME);
      log.appendRow(['Time', 'Name', 'Result', 'Device']);
      log.setFrozenRows(1);
      log.getRange('A:A').setNumberFormat('d mmm yyyy hh:mm');
    }
    log.appendRow([new Date(), logText(name, 60) || '(no name)', ok ? '✅ Success' : '❌ Wrong password', logText(device, 120)]);
    const extra = log.getLastRow() - 1 - LOG_MAX_ROWS;
    if (extra > 0) log.deleteRows(2, extra); // keep the newest LOG_MAX_ROWS entries
  } catch (err) {
    // Logging must never block prices.
  }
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
    return { time: t, name: String(r[1] || ''), ok: String(r[2] || '').indexOf('✅') === 0, device: String(r[3] || '') };
  });
}

/**
 * Read endpoint for the calculators: GET ?key=<staff password>[&name=&device=&login=1]
 * Returns a flat { "sticker.white": 6, ... } map, or { ok: false, code, error } without a valid key.
 * Login attempts (login=1) and every wrong password are written to the "Logins" tab.
 */
function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    const auth = verifyStaff(p.key);
    if (p.login === '1' || (!auth.ok && auth.code === 'staff_auth')) logLogin(p.name, auth.ok, p.device);
    if (!auth.ok) return jsonOut(auth);
    const sheet = getSheet();
    const list = readAllRows(sheet);
    return jsonOut(rowsToPricesMap(list));
  } catch (err) {
    return jsonOut({ ok: false, error: String(err.message || err) });
  }
}

/**
 * Authenticated admin endpoint (accepts text/plain JSON body to avoid CORS preflight).
 * Actions:
 *   - { action: "login", password }
 *   - { action: "save",  password, rows: [{ calculator, key, label, rate, note }] }
 *   - { action: "delete", password, calculator, key }
 *   - { action: "logins", password, limit? }   (staff login history, newest first)
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = e && e.postData && e.postData.contents ? JSON.parse(e.postData.contents) : {};
    const auth = verifyPassword(body.password);
    if (!auth.ok) return jsonOut(auth);

    const action = String(body.action || 'login').toLowerCase();
    const sheet = getSheet();

    if (action === 'login' || action === 'list') {
      const list = readAllRows(sheet);
      return jsonOut({ ok: true, rows: list, prices: rowsToPricesMap(list), updatedAt: Date.now() });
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
