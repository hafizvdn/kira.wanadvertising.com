/**
 * Google Apps Script: serves the "Prices" sheet as JSON for calculator.wanadvertising.com
 * Extensions → Apps Script → paste → Deploy → New deployment → Web app
 *   Execute as: Me · Who has access: Anyone
 * Copy the /exec URL into VITE_PRICES_URL.
 */
function doGet() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('Prices');
  const [header, ...rows] = sheet.getDataRange().getValues();
  const col = (name) => header.map((h) => String(h).trim().toLowerCase()).indexOf(name);
  const c = col('calculator'), k = col('key'), r = col('rate');
  const out = {};
  rows.forEach((row) => {
    const key = String(row[k]).trim();
    if (!key) return;
    const full = c >= 0 && row[c] ? `${String(row[c]).trim()}.${key}` : key;
    out[full] = row[r] === '' ? null : Number(row[r]);
  });
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
