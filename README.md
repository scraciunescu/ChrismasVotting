# 🎄 ChrismasVotting – vot meniu petrecere de Crăciun

Aplicație web prin care colegii OfSystems votează meniul petrecerii de Crăciun.

**Fluxul pentru utilizator**
1. Introduce adresa de email (`nume.prenume@ofsystems.ro`)
2. Alege secțiunea **Mâncare** sau **Băuturi alcoolice**
3. Bifează opțiunile (fiecare are poză), poate trece la cealaltă secțiune, apoi trimite votul
4. Primește pe email rezumatul selecțiilor

Fiecare adresă poate vota **o singură dată** (verificare pe server, cu blocare pentru trimiteri simultane).
Pagina **Raport vot** (`raport.html`) arată clasamentul, procentele, lista voturilor, export CSV și print; e protejată cu o cheie de administrator.

## Structură

```
index.html          pagina de vot
raport.html         raportul
assets/config.js    ⚙️ configurare: URL backend, opțiuni, poze, termen
assets/api.js       comunicarea cu backend-ul (+ mod demo)
assets/app.js       logica paginii de vot
assets/report.js    logica raportului
assets/style.css    stiluri
img/                pozele opțiunilor (SVG, pot fi înlocuite cu fotografii)
backend/Code.gs     backend Google Apps Script (stocare + email)
```

GitHub Pages servește doar fișiere statice, deci voturile și emailurile sunt gestionate de un script Google Apps Script gratuit, care scrie într-un Google Sheet.

## Pasul 1 – Publică site-ul pe GitHub Pages

1. Urcă toate fișierele în rădăcina repository-ului `ChrismasVotting` (branch `main`).
2. GitHub → **Settings → Pages** → *Source: Deploy from a branch* → `main` / `(root)` → **Save**.
3. După ~1 minut site-ul este la `https://scraciunescu.github.io/ChrismasVotting/`.

Până la pasul 2 site-ul merge în **mod demo** (voturile rămân în browser, fără email) – util pentru test.

## Pasul 2 – Backend-ul (Google Apps Script)

1. Creează un Google Sheet nou (ex. „Vot Crăciun 2026”), cu contul din care vrei să plece emailurile.
2. În Sheet: **Extensions → Apps Script**. Șterge codul existent și lipește conținutul din `backend/Code.gs`. Salvează.
3. Selectează funcția `setup` și apasă **Run**. Aprobă permisiunile (Sheets + trimitere email).
   În **Execution log** apare `ADMIN_KEY` – cheia pentru raport. O poți schimba din **Project Settings → Script properties**.
4. **Deploy → New deployment** → tip **Web app**:
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
   → **Deploy** și copiază URL-ul care se termină în `/exec`.
5. În `assets/config.js` pune URL-ul la `API_URL: "https://script.google.com/macros/s/.../exec"`, apoi commit.

> Dacă modifici ulterior `Code.gs`: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (URL-ul rămâne același).

## Administrare

- **Închidere vot:** în `Code.gs` setează `VOTING_OPEN = false` și redeployează.
- **Ștergere vot (ca un coleg să poată vota din nou):** șterge rândul lui din foaia `Voturi`.
- **Modificare opțiuni:** schimbă atât `assets/config.js` cât și listele `FOOD` / `DRINKS` din `Code.gs` (aceleași `id`-uri).
- **Poze:** înlocuiește fișierele din `img/` sau pune alte căi în câmpul `img` din `config.js` (jpg/png, raport ~3:2).
- **Raport:** datele brute sunt și în Google Sheet (coloanele E/F au denumirile lizibile).

## Limitări de reținut

- Cota de email Apps Script: ~100 emailuri/zi pe cont Gmail gratuit, ~1500/zi pe Google Workspace. `setup` afișează cota rămasă.
- Votul unic e pe adresă de email. Nu se verifică dacă persoana deține adresa; în schimb rezumatul ajunge pe adresa introdusă, deci un vot dat în numele altcuiva este observat de titularul adresei.
