# Pegelstand online stellen – Schritt für Schritt

Du brauchst nur deine Konten bei **GitHub** und **Render**. Keine Datenbank, kein weiteres Konto.
Dauer: etwa 20–30 Minuten, am besten am Computer.

**Was kommt wohin?**

| Ort | Inhalt |
|---|---|
| GitHub-Repository **`pegelstand`** | die Dateien der Webseite |
| GitHub-Repository **`pegelstand-daten`** (privat) | die gespeicherten Profile und Getränke (Datei `data.json`) – der „Aushang“ |
| **Render** | führt die Webseite aus → Adresse `https://pegelstand.onrender.com` |

Warum zwei Repositories? Render vergisst bei der Gratis-Version bei jedem Neustart alles, was auf dem
Server gespeichert wurde. Darum legt Pegelstand die Daten 3 Sekunden nach jeder Änderung auf GitHub ab
und holt sie beim Aufwachen zurück. Das muss ein **eigenes** Repository sein – sonst würde Render
bei jedem Speichern die Seite neu starten.

---

## Teil 0 – Vorbereitung (2 Min.)

1. Öffne im Explorer den Ordner `Dokumente\Privat\Webseiten\Promillerechner\online`.
2. Darin liegen:
   - `server.js`
   - `package.json`
   - `.gitignore`
   - `.env.example`
   - `ANLEITUNG.md`
   - Ordner **`public`** mit `index.html` darin
   (Ein Ordner `data` oder `node_modules` wird **nicht** hochgeladen.)
3. Überlege dir:
   - **Admin-Name**, z. B. `Joachim` (2–20 Zeichen: Buchstaben, Zahlen, Leerzeichen, `.` `_` `-`).
     Die anderen sehen ihn wie jeden anderen Namen.
   - **Admin-Passwort:** lang, nur für Pegelstand. Sicher aufschreiben.
4. Öffne **Notepad**. Dort sammelst du gleich alles, was du bei Render eintragen musst.

---

## Teil 1 – Webseiten-Dateien auf GitHub (5 Min.)

1. <https://github.com> → oben rechts **+** → **New repository**.
2. Ausfüllen:
   - **Repository name:** `pegelstand`
   - **Private**
   - **Add a README file:** anhaken
   - Rest so lassen → **Create repository**.
3. Im neuen Repository über der Dateiliste: **Add file** → **Upload files**.
   (Findest du den Knopf nicht: in der Adresszeile
   `https://github.com/Jiggler67/pegelstand/upload/main` öffnen.)
4. Im Explorer im Ordner `online` mit **Strg + A** alles markieren (Dateien **und** Ordner `public`)
   und zusammen ins GitHub-Feld „Drag files here…“ ziehen.
   **Den Inhalt** von `online` hineinziehen, nicht den Ordner `online` selbst.
5. Warten, bis alles geladen ist → unten grün **Commit changes**.
6. **Kontrolle:** Im Repository siehst du jetzt `server.js`, `package.json`, `README.md` und einen
   **Ordner `public`**. Klick auf `public` → darin `index.html`.
   - Fehlt der Ordner `public`: **Add file → Upload files** → nur den Ordner `public` hineinziehen → **Commit changes**.

✅ Webseiten-Dateien sind auf GitHub.

---

## Teil 2 – Daten-Repository und Schlüssel (5 Min.)

**A) Repository für die Daten**

1. GitHub → **+** → **New repository**.
2. **Repository name:** `pegelstand-daten`
3. **Private** (sehr wichtig – hier liegen die Daten aller Leute).
4. **Add a README file:** anhaken.
5. **Create repository**. Fertig – `data.json` legt Pegelstand später selbst an.

**B) Schlüssel (Token), damit Pegelstand dort speichern darf**

1. Öffne <https://github.com/settings/personal-access-tokens/new>
   (oder: Profilbild → **Settings** → links ganz unten **Developer settings** →
   **Personal access tokens** → **Fine-grained tokens** → **Generate new token**).
2. Ausfüllen:
   - **Token name:** `pegelstand`
   - **Expiration:** das Längste, was angeboten wird (z. B. 1 Jahr). Ablaufdatum im Kalender notieren.
   - **Repository access:** **Only select repositories** → **nur** `pegelstand-daten` auswählen.
   - **Permissions** → **Repository permissions** (bzw. **Add permissions**) → **Contents** →
     **Read and write**. Sonst nichts. („Metadata: Read-only“ kommt automatisch dazu.)
3. Unten **Generate token** und bestätigen.
4. Der Schlüssel beginnt mit `github_pat_…`. **Sofort kopieren** und in Notepad einfügen –
   GitHub zeigt ihn nur einmal.
   **Geheim halten:** niemandem schicken, nirgends hochladen.

✅ Jetzt hast du in Notepad: Admin-Name, Admin-Passwort, Schlüssel.

---

## Teil 3 – Webseite bei Render erstellen (10 Min.)

1. <https://dashboard.render.com> → oben rechts **+ New** → **Web Service**.
2. Reiter **Git Provider**. In der Liste sollte **Jiggler67 / pegelstand** stehen → anklicken.
   - **Steht es nicht da** (nur `aaregou`): Render hat noch keinen Zugriff.
     Öffne in einem neuen Tab <https://github.com/settings/installations> → bei **Render** auf
     **Configure** → unten bei **Repository access** entweder **All repositories** wählen, oder bei
     „Only select repositories“ über **Select repositories** `pegelstand` hinzufügen → **Save**.
     Zurück zu Render → **F5** → jetzt `pegelstand` anklicken.
3. Formular ausfüllen:

   | Feld | Eintrag |
   |---|---|
   | **Name** | `pegelstand` → Adresse `pegelstand.onrender.com` (ist er besetzt, hängt Render Zeichen an) |
   | **Project** | nichts ändern |
   | **Language** | **Node** |
   | **Branch** | `main` |
   | **Region** | **Frankfurt (EU Central)** |
   | **Root Directory** | **leer lassen** |
   | **Build Command** | alles löschen → `npm install` |
   | **Start Command** | alles löschen → `npm start` |
   | **Instance Type** | Kachel **Free** anklicken |

4. Weiter unten **Environment Variables**. Mit **+ Add Environment Variable** diese **vier** Zeilen anlegen.
   Links genau so in Grossbuchstaben, rechts ohne Leerzeichen davor oder danach:

   | NAME_OF_VARIABLE | value |
   |---|---|
   | `ADMIN_NAME` | dein Admin-Name |
   | `ADMIN_PASSWORD` | dein Admin-Passwort |
   | `GITHUB_TOKEN` | der Schlüssel `github_pat_…` |
   | `GITHUB_REPO` | `Jiggler67/pegelstand-daten` |

5. „Advanced“ ignorieren → ganz unten **Deploy Web Service**.
6. Das Protokoll (Logs) läuft 2–4 Minuten. Am Ende steht:
   ```
   Speicher: GitHub Jiggler67/pegelstand-daten/data.json (neu)
   Admin bereit.
   Pegelstand läuft auf http://localhost:10000
   ==> Your service is live 🎉
   ```
   „localhost“ ist normal (Sicht des Servers). „(neu)“ steht nur beim allerersten Start.
7. Kontrolle auf GitHub: Im Repository `pegelstand-daten` liegt nach ein paar Sekunden die Datei `data.json`.
8. Oben links bei Render steht die Adresse, z. B. **https://pegelstand.onrender.com** → öffnen.

✅ Pegelstand ist online.

---

## Teil 4 – Erste Anmeldung als Admin (2 Min.)

1. Pegelstand öffnen → Fenster **Willkommen**.
2. **„Ich habe schon ein Profil“** wählen – **nicht** „Neu hier“ (dein Admin-Profil gibt es schon).
3. Admin-Name und Admin-Passwort eingeben → **Weiter**.
4. Jetzt gibt es den Bereich **Verwaltung** (Handy: unten rechts, Computer: oben). Nur du siehst ihn.
5. Bei **Person** deine Daten eintragen (Geschlecht, Alter, Grösse, Gewicht).
6. Test: **Verwaltung → Seite** → „Hinweis oben für alle“ ausfüllen → **Speichern** → erscheint gelb oben.
   Danach wieder leeren und speichern.

---

## Teil 5 – Freunde einladen

1. Adresse schicken, z. B. per WhatsApp: `https://pegelstand.onrender.com`
2. Alle wählen **„Neu hier“**, Name und Passwort (mind. 4 Zeichen). Damit kommen sie auch auf
   einem anderen Handy wieder in ihr Profil.
3. **Teilen-Knopf** oben (Personen-Symbol):
   - Neue Profile **teilen von Anfang an**: neue Getränke sehen die anderen unter **Gruppe**.
   - Der Knopf zeigt immer, was ein Tippen bewirkt: **„Nicht mehr teilen“** (Schloss) → ab jetzt privat,
     **„Teilen“** (Personen) → ab jetzt wieder geteilt.
   - Bei jedem Getränk mit dem Personen-/Schloss-Knopf nachträglich umstellen, mit **×** löschen.
4. **Wie eine App:** Seite öffnen → **Teilen** (iPhone/Safari) bzw. **⋮** (Android/Chrome) →
   **„Zum Home-Bildschirm“**.
5. Sind alle drin: **Verwaltung → „Neue Profile dürfen sich anmelden“** ausschalten → **Speichern**.

---

## Was du als Admin kannst (Verwaltung)

- Alle Profile mit aktuellem Promillewert und **allen** Getränken sehen, auch privaten.
- Pro Person (Name antippen):
  - Name, neues Passwort, Geschlecht/Alter/Grösse/Gewicht → **Speichern**
  - Teilen-Modus ein/aus
  - **Überall abmelden**, **Profil löschen**
  - Getränk **eintragen** (Getränk und Uhrzeit wählen)
  - einzelne Getränke löschen oder privat/geteilt umstellen
- Hinweis für alle, Anmeldungen sperren, **Alle Daten herunterladen**.
- Die anderen merken nicht, dass es einen Admin gibt.

---

## Später etwas ändern

**Neue Version hochladen** (z. B. eine neue `index.html` von mir):
GitHub → Repository `pegelstand` → Ordner `public` → **Add file → Upload files** → Datei hineinziehen →
**Commit changes**. Render baut die Seite in 2–3 Minuten neu, die Daten bleiben erhalten.
`server.js` gleich, aber im Hauptordner.

**Admin-Passwort oder -Name ändern:** Render → `pegelstand` → links **Environment** → Wert bei
`ADMIN_PASSWORD` bzw. `ADMIN_NAME` ändern → **Save, rebuild, and deploy**.

**Schlüssel läuft ab:** GitHub schickt vorher eine E-Mail. Dann
<https://github.com/settings/personal-access-tokens> → Schlüssel `pegelstand` → **Regenerate token** →
neuen Schlüssel kopieren → bei Render `GITHUB_TOKEN` ersetzen → **Save, rebuild, and deploy**.

**Daten ansehen / alte Version zurückholen:** Repository `pegelstand-daten` → `data.json` → **History**.
Passwörter stehen dort nur verschlüsselt.

---

## Gut zu wissen

- **Erster Aufruf langsam:** Nach 15 Minuten ohne Besucher schläft die Gratis-Version ein. Der nächste
  Aufruf dauert bis zu 1 Minute. Tipp: vor dem Ausgang einmal öffnen.
- **Kosten:** alles gratis, keine Kreditkarte.
- **Daten bleiben:** Gespeichert wird 3 Sekunden nach jeder Änderung und beim Einschlafen.
- **Passwörter** sind verschlüsselt gespeichert – du kannst sie nicht lesen, aber neue setzen.

---

## Wenn etwas nicht klappt

Fehlermeldungen findest du bei Render → `pegelstand` → links **Logs**.

| Problem | Lösung |
|---|---|
| Render zeigt nur `aaregou`, nicht `pegelstand` | Teil 3, Schritt 2: Render auf GitHub Zugriff geben. |
| Log: `npm ERR! … package.json` | `package.json` liegt nicht direkt im Repository `pegelstand`. Liegt alles in einem Unterordner `online`: Render → **Settings** → **Root Directory** = `online` → speichern. |
| Seite zeigt „Not Found“ oder ist leer | Ordner `public` mit `index.html` fehlt → Teil 1, Schritt 6. |
| Log: `Speicher: Datei …` | `GITHUB_TOKEN` oder `GITHUB_REPO` fehlt oder ist falsch geschrieben → **Environment** prüfen. |
| Log: `GitHub 401` | Schlüssel falsch kopiert oder abgelaufen → neuen machen (Teil 2 B). |
| Log: `GitHub 404` oder `403` | `GITHUB_REPO` muss genau `Jiggler67/pegelstand-daten` heissen, und der Schlüssel braucht Zugriff auf `pegelstand-daten` mit **Contents: Read and write**. |
| Seite startet dauernd neu | Bei `GITHUB_REPO` steht `pegelstand` statt `pegelstand-daten`. |
| Log: `Kein Admin gesetzt` | `ADMIN_NAME` oder `ADMIN_PASSWORD` fehlt, oder das Passwort ist kürzer als 4 Zeichen. |
| Admin-Anmeldung klappt nicht | „Ich habe schon ein Profil“ wählen. Name und Passwort genau wie bei Render. |
| Keine „Verwaltung“ sichtbar | Mit anderem Profil angemeldet → Einstellungen → **Abmelden** → als Admin anmelden. |
| Jemand hat das Passwort vergessen | Verwaltung → Person → „Neues Passwort“ → **Speichern** → der Person sagen. |
| „Zu viele Versuche. Warte ein paar Minuten.“ | Schutz gegen Passwort-Raten: 10 Minuten warten. |

---

## Variante mit Datenbank (optional)

Statt `GITHUB_TOKEN` und `GITHUB_REPO` geht auch eine Gratis-Datenbank von <https://neon.tech>
(Anmeldung mit GitHub → Projekt in Region Frankfurt → **Connect** → Text `postgresql://…` kopieren).
Den Text bei Render als `DATABASE_URL` eintragen. Ist `DATABASE_URL` gesetzt, wird die Datenbank benutzt.

## Lokal ausprobieren (optional)

Mit Node.js im Ordner `online`:

```powershell
$env:ADMIN_NAME="Admin"; $env:ADMIN_PASSWORD="test1234"; node server.js
```

Dann <http://localhost:3000> öffnen. Ohne GitHub-Schlüssel und Datenbank landen die Daten in
`data/data.json` (nur zum Testen).
