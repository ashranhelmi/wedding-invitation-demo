// Wishes API for the wedding invitation site — bound to the Google Sheet that
// stores guest wishes. Deploy as a Web App (see ../google-apps-script/README.md
// or the chat for the exact steps) and paste the resulting /exec URL into
// APPS_SCRIPT_URL in js/app.js.
//
// Sheet layout expected (tab name below, row 1 = header):
//   Timestamp | Name | Message
//
// Moderation model (matches the site's design): auto-approve, no queue — every
// submission goes straight into the sheet and is immediately live. To remove a
// wish, just delete its row directly in the sheet; the next page load simply
// won't include it, since doGet() always reads the sheet's current state.

const SHEET_NAME = 'Wishes'; // must match your sheet's tab name exactly
const MAX_NAME_LENGTH = 100;
const MAX_MESSAGE_LENGTH = 500;

function doGet(e) {
  const sheet = getSheet_();
  const rows = sheet.getDataRange().getValues();

  // Row 1 is the header (Timestamp | Name | Message) — skip it.
  const wishes = rows
    .slice(1)
    .filter((row) => row[1] && row[2])
    .map((row) => ({ name: String(row[1]), message: String(row[2]) }));

  return jsonResponse_(wishes);
}

function doPost(e) {
  const sheet = getSheet_();
  const data = JSON.parse(e.postData.contents);

  const name = String(data.name || '').trim().slice(0, MAX_NAME_LENGTH);
  const message = String(data.message || '').trim().slice(0, MAX_MESSAGE_LENGTH);

  if (!name || !message) {
    return jsonResponse_({ ok: false, error: 'Missing name or message' });
  }

  sheet.appendRow([new Date(), name, message]);
  return jsonResponse_({ ok: true });
}

function getSheet_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) {
    throw new Error('Sheet tab "' + SHEET_NAME + '" not found — check SHEET_NAME matches your tab name.');
  }
  return sheet;
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
