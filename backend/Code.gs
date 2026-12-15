/**
 * Backend vot meniu Crăciun – Google Apps Script + Google Sheets
 * --------------------------------------------------------------
 * - salvează voturile în foaia "Voturi"
 * - blochează votul dublu (după adresa de email, cu LockService)
 * - trimite pe email rezumatul selecțiilor
 * - oferă datele pentru raport (protejat cu ADMIN_KEY)
 *
 * Instalare: vezi README.md, pasul 2.
 */

// ====== CONFIGURARE ======
const EMAIL_DOMAIN = 'ofsystems.ro';
const SHEET_NAME   = 'Voturi';
const MAIL_SUBJECT = '🎄 Votul tău pentru petrecerea de Crăciun';
const VOTING_OPEN  = true;   // pune false ca să închizi votul

// Trebuie să fie identice (id-urile) cu assets/config.js
const FOOD = {
  libanez: 'Libanez', chinezesc: 'Chinezesc', italian: 'Italian', mici: 'Mici',
  carnaciori: 'Cârnăciori', cartofi_prajiti: 'Cartofi prăjiți', aperitiv: 'Aperitiv',
  pizza: 'Pizza', rontaieli: 'Ronțăieli', gratar: 'Grătar'
};
const DRINKS = {
  bere: 'Bere', vin_rosu: 'Vin roșu', vin_alb: 'Vin alb', vin_rose: 'Vin rosé',
  sampanie: 'Șampanie / Prosecco', vin_fiert: 'Vin fiert', tuica_palinca: 'Țuică / Pălincă',
  whisky: 'Whisky', vodka: 'Vodka', gin_tonic: 'Gin tonic'
};
// ==========================

const EMAIL_RE = new RegExp('^[a-z]+(?:-[a-z]+)*(?:\\.[a-z]+(?:-[a-z]+)*)+@' + EMAIL_DOMAIN.replace(/\./g, '\\.') + '$');

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(['Data', 'Email', 'Mancare (id)', 'Bauturi (id)', 'Mancare', 'Bauturi']);
    sh.setFrozenRows(1);
    sh.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');
  }
  return sh;
}

function normEmail_(e) { return String(e || '').trim().toLowerCase(); }

function hasVoted_(sh, email) {
  const last = sh.getLastRow();
  if (last < 2) return false;
  const emails = sh.getRange(2, 2, last - 1, 1).getValues();
  return emails.some(r => normEmail_(r[0]) === email);
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'check') {
      const email = normEmail_(p.email);
      if (!EMAIL_RE.test(email)) return json_({ ok: false, error: 'invalid_email' });
      if (!VOTING_OPEN) return json_({ ok: false, error: 'closed', message: 'Votul s-a închis.' });
      return json_({ ok: true, voted: hasVoted_(sheet_(), email) });
    }
    if (p.action === 'report') {
      const adminKey = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
      if (!adminKey || p.key !== adminKey) return json_({ ok: false, error: 'unauthorized' });
      const sh = sheet_(), last = sh.getLastRow();
      const rows = last < 2 ? [] : sh.getRange(2, 1, last - 1, 4).getValues();
      const votes = rows.map(r => ({
        ts: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
        email: r[1],
        food: String(r[2] || '').split(',').filter(String),
        drinks: String(r[3] || '').split(',').filter(String)
      }));
      return json_({ ok: true, votes: votes });
    }
    return json_({ ok: true, service: 'xmas-vote' });
  } catch (err) {
    return json_({ ok: false, error: 'server', message: String(err) });
  }
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (x) { return json_({ ok: false, error: 'bad_request' }); }
  if (body.action !== 'vote') return json_({ ok: false, error: 'bad_request' });
  if (!VOTING_OPEN) return json_({ ok: false, error: 'closed', message: 'Votul s-a închis.' });

  const email = normEmail_(body.email);
  if (!EMAIL_RE.test(email)) return json_({ ok: false, error: 'invalid_email', message: 'Adresă de email invalidă.' });

  // doar opțiuni valide, fără duplicate
  const food   = [...new Set((body.food   || []).filter(id => FOOD.hasOwnProperty(id)))];
  const drinks = [...new Set((body.drinks || []).filter(id => DRINKS.hasOwnProperty(id)))];
  if (!food.length && !drinks.length) return json_({ ok: false, error: 'empty', message: 'Nu ai bifat nicio opțiune.' });

  const foodNames   = food.map(id => FOOD[id]);
  const drinkNames  = drinks.map(id => DRINKS[id]);

  // blocare pentru a evita două voturi simultane cu aceeași adresă
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy', message: 'Serverul e ocupat, încearcă din nou.' });
  try {
    const sh = sheet_();
    if (hasVoted_(sh, email)) return json_({ ok: false, error: 'already_voted' });
    sh.appendRow([new Date(), email, food.join(','), drinks.join(','), foodNames.join(', '), drinkNames.join(', ')]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  let mailSent = true;
  try { sendSummary_(email, foodNames, drinkNames); } catch (err) { mailSent = 'error'; console.error(err); }
  return json_({ ok: true, mailSent: mailSent });
}

function sendSummary_(email, foodNames, drinkNames) {
  const first = email.split('@')[0].split('.');
  const prenume = first.length > 1 ? first[1] : first[0];
  const nice = prenume.charAt(0).toUpperCase() + prenume.slice(1);
  const li = arr => arr.length ? arr.map(x => '<li>' + x + '</li>').join('') : '<li><i>nicio opțiune</i></li>';
  const html =
    '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #eee;border-radius:12px;overflow:hidden">' +
    '<div style="background:#b3202a;color:#fff;padding:20px 24px"><h2 style="margin:0">🎄 Mulțumim pentru vot!</h2></div>' +
    '<div style="padding:20px 24px;color:#1d2421">' +
    '<p>Salut ' + nice + ',</p><p>Votul tău pentru meniul petrecerii de Crăciun a fost înregistrat. Iată ce ai ales:</p>' +
    '<h3 style="color:#1f6b45;margin-bottom:4px">🍽️ Mâncare</h3><ul>' + li(foodNames) + '</ul>' +
    '<h3 style="color:#b3202a;margin-bottom:4px">🍷 Băuturi</h3><ul>' + li(drinkNames) + '</ul>' +
    '<p style="color:#777;font-size:13px">Dacă nu tu ai votat, te rugăm să anunți organizatorii.</p>' +
    '<p>Sărbători fericite! 🎁<br>Echipa OfSystems</p></div></div>';
  const text = 'Votul tău a fost înregistrat.\n\nMâncare: ' + (foodNames.join(', ') || '-') +
               '\nBăuturi: ' + (drinkNames.join(', ') || '-') + '\n\nSărbători fericite!';
  MailApp.sendEmail({ to: email, subject: MAIL_SUBJECT, body: text, htmlBody: html, name: 'Petrecerea de Crăciun OfSystems' });
}

/** Rulează o dată manual din editor ca să aprobi permisiunile și să creezi foaia. */
function setup() {
  sheet_();
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ADMIN_KEY')) props.setProperty('ADMIN_KEY', 'schimba-ma-' + Math.floor(Math.random() * 1e6));
  Logger.log('ADMIN_KEY = ' + props.getProperty('ADMIN_KEY'));
  Logger.log('Emailuri rămase azi: ' + MailApp.getRemainingDailyQuota());
}
