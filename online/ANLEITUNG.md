# Promillerechner online stellen – Schritt für Schritt

Du brauchst nur deine Konten bei **GitHub** und **Render**. Keine Datenbank nötig.

**Wofür ist was?**

| Ort | Aufgabe |
|---|---|
| GitHub-Repository `promillerechner` | die Dateien der Webseite |
| GitHub-Repository `promille-daten` (privat) | der „Aushang“: hier speichert die Seite Profile und Getränke als Datei `data.json` |
| Render | führt die Webseite aus und gibt ihr eine Adresse (`….onrender.com`) |

Warum ein zweites Repository? Render löscht bei der Gratis-Version bei jedem Neustart alle Dateien
auf dem Server. Darum legt die Seite ihre Daten nach jeder Änderung (nach 3 Sekunden) auf GitHub ab
und holt sie beim Aufwachen wieder. Es muss ein **eigenes** Repository sein: Würde sie ins
Repository `promillerechner` speichern, würde Render bei jeder Speicherung die Seite neu starten.

(Wer lieber eine richtige Datenbank will: siehe ganz unten „Variante mit Neon“.)

Dauer: etwa 20–30 Minuten. Am besten am Computer, nicht am Handy.

---

## Teil 0 – Vorbereitung (2 Min.)

1. Öffne im Explorer den Ordner
   `Dokumente\Privat\Webseiten\Promillerechner\online`.
2. Darin müssen liegen:
   - `server.js`
   - `package.json`
   - `.gitignore`
   - `.env.example`
   - `ANLEITUNG.md` (diese Datei)
   - Ordner `public` mit der Datei `index.html` darin
3. Falls dort ein Ordner `data` oder `node_modules` liegt: **nicht** mit hochladen (das sind nur Testdaten).
4. Überlege dir jetzt schon:
   - **Admin-Name:** z. B. `Joachim` (2–20 Zeichen; Buchstaben, Zahlen, Leerzeichen, `.`, `_`, `-`).
     Mit diesem Namen meldest du dich später an. Die anderen sehen ihn wie jeden anderen Namen.
   - **Admin-Passwort:** lang und nur für diese Seite, z. B. 4 zufällige Wörter.
     Schreib es dir sicher auf (Passwort-Manager).

---

## Teil 1 – Dateien auf GitHub hochladen (5 Min.)

1. Gehe auf <https://github.com> und melde dich an.
2. Oben rechts auf das **+** klicken → **New repository**.
3. Ausfüllen:
   - **Repository name:** `promillerechner`
   - **Description:** leer lassen
   - **Private** anklicken (wichtig, dann sieht niemand den Code)
   - „Add a README file“: **nicht** anhaken
   - „.gitignore“ und „license“: **None** lassen
4. Unten grün **Create repository**.
5. Es erscheint eine fast leere Seite mit „Quick setup“. Dort im Satz
   „…or create a new file or **uploading an existing file**“ auf den blauen Link
   **uploading an existing file** klicken.
6. Im Explorer den Ordner `online` öffnen, mit **Strg + A** alles markieren
   (die Dateien **und** den Ordner `public`) und alles zusammen in das GitHub-Fenster
   („Drag files here…“) ziehen.
   - Wichtig: den **Inhalt** von `online` hineinziehen, **nicht** den Ordner `online` selbst.
   - In der Liste muss danach `public/index.html` stehen, nicht nur `index.html`.
7. Warten, bis alle Dateien fertig geladen sind (Balken verschwinden).
8. Unten grün **Commit changes** klicken.
9. Kontrolle: Auf der Startseite des Repositorys müssen jetzt `server.js`, `package.json` und
   ein **Ordner** `public` zu sehen sein. Ein Klick auf `public` zeigt `index.html`.
   - Fehlt `public` oder liegt `index.html` direkt neben `server.js`:
     Oben **Add file → Upload files** → den Ordner `public` als Ganzes hineinziehen → **Commit changes**.
     Eine falsch platzierte `index.html` neben `server.js` anklicken → **…** → **Delete file** → **Commit changes**.

✅ Fertig mit GitHub.

---

## Teil 2 – Daten-Repository und Schlüssel erstellen (5 Min.)

**A) Zweites Repository für die Daten**

1. GitHub → oben rechts **+** → **New repository**.
2. **Repository name:** `promille-daten`
3. **Private** anklicken (sehr wichtig – hier liegen die Daten aller Leute).
4. **Add a README file** anhaken (dann ist das Repository nicht leer).
5. **Create repository**. Mehr musst du hier nicht machen – die Datei `data.json` legt die Seite selbst an.

**B) Schlüssel (Token), damit die Seite in dieses Repository schreiben darf**

1. Öffne <https://github.com/settings/personal-access-tokens/new>
   (oder: Profilbild oben rechts → **Settings** → ganz unten links **Developer settings** →
   **Personal access tokens** → **Fine-grained tokens** → **Generate new token**).
2. Ausfüllen:
   - **Token name:** `promillerechner`
   - **Expiration:** das Längste, was angeboten wird (z. B. 1 Jahr). Notier dir das Ablaufdatum –
     dann musst du einen neuen Schlüssel machen (siehe „Später etwas ändern“).
   - **Repository access:** **Only select repositories** → bei „Select repositories“ **nur**
     `promille-daten` auswählen.
   - **Permissions** → **Repository permissions** (bzw. „Add permissions“) → **Contents** →
     **Read and write**. (Metadata: Read-only wird automatisch mit gesetzt.) Sonst nichts.
3. Unten **Generate token** (ggf. nochmals bestätigen).
4. Der Schlüssel beginnt mit `github_pat_…`. **Sofort kopieren** und kurz in Notepad einfügen –
   GitHub zeigt ihn nur dieses eine Mal.
   **Dieser Schlüssel ist geheim.** Nicht verschicken, nirgends hochladen. Er erlaubt nur, in
   `promille-daten` zu lesen und zu schreiben.

✅ Fertig. Weiter mit Teil 3.

---

## Variante mit Neon (statt Teil 2, nur falls gewünscht)

Statt des Daten-Repositorys geht auch eine Gratis-Datenbank bei Neon. Dann brauchst du
`GITHUB_TOKEN` und `GITHUB_REPO` nicht, sondern nur `DATABASE_URL`.

1. Gehe auf <https://neon.tech> → **Sign up** → **Continue with GitHub** → Zugriff erlauben.
2. Falls nach einem Plan gefragt wird: **Free** wählen (keine Kreditkarte nötig).
3. **Create project** (bzw. das Formular, das direkt erscheint):
   - **Project name:** `promillerechner`
   - **Postgres version:** Standard lassen
   - **Cloud provider:** AWS (Standard)
   - **Region:** **AWS Europe Central 1 (Frankfurt)** – nahe bei Render Frankfurt, dann ist die Seite schnell
   - **Create project** klicken.
4. Danach siehst du das Dashboard. Klicke oben rechts auf **Connect**
   (falls das Fenster nicht schon offen ist).
5. Im Fenster „Connect to your database“:
   - **Branch** `main`, **Database** `neondb`, **Role** `neondb_owner` – so lassen.
   - Darunter steht ein langer Text, der so beginnt:
     `postgresql://neondb_owner:…@ep-…eu-central-1.aws.neon.tech/neondb?sslmode=require`
   - Falls das Passwort darin als `********` versteckt ist: auf **Show password** klicken.
   - Auf das Kopier-Symbol bzw. **Copy snippet** klicken.
6. Füge den Text kurz in einen Editor (z. B. Notepad) ein, damit du ihn gleich wieder hast.
   **Dieser Text ist geheim** – er ist der Schlüssel zur Datenbank. Nicht verschicken, nicht auf GitHub hochladen.

7. In Teil 3 trägst du dann statt `GITHUB_TOKEN` und `GITHUB_REPO` die Variable
   `DATABASE_URL` mit diesem Text ein. Tabellen legt die Webseite selbst an.

---

## Teil 3 – Webseite bei Render erstellen (10 Min.)

1. Gehe auf <https://dashboard.render.com> und melde dich an.
2. Oben rechts **+ New** → **Web Service**.
3. Bei „Source Code“ **GitHub** wählen.
   - Steht dein Repository `promillerechner` in der Liste → auswählen → **Connect**.
   - Steht es **nicht** da (weil Render bisher nur Zugriff auf andere Repositories hat, z. B. die Wettbude):
     auf **Configure account** / „Configure GitHub“ klicken → GitHub öffnet sich →
     bei „Repository access“ entweder **All repositories** wählen oder bei „Only select repositories“
     zusätzlich `promillerechner` hinzufügen → **Save** → zurück zu Render, Seite neu laden,
     dann `promillerechner` auswählen → **Connect**.
4. Das Formular ausfüllen:

   | Feld | Eintrag |
   |---|---|
   | **Name** | `promillerechner` → wird die Adresse `promillerechner.onrender.com`. Ist der Name besetzt, hängt Render Zeichen an, oder du nimmst z. B. `promille-joachim`. |
   | **Project** | Standard lassen |
   | **Language** | **Node** |
   | **Branch** | `main` |
   | **Region** | **Frankfurt (EU Central)** |
   | **Root Directory** | **leer lassen** (weil `package.json` direkt oben im Repository liegt) |
   | **Build Command** | `npm install` |
   | **Start Command** | `npm start` |
   | **Instance Type** | **Free** |

5. Weiter unten bei **Environment Variables** auf **+ Add Environment Variable** klicken
   und diese **vier** Einträge machen (Namen genau so, in Grossbuchstaben):

   | NAME_OF_VARIABLE | value |
   |---|---|
   | `ADMIN_NAME` | dein Admin-Name aus Teil 0 |
   | `ADMIN_PASSWORD` | dein Admin-Passwort aus Teil 0 |
   | `GITHUB_TOKEN` | der Schlüssel aus Teil 2 B (`github_pat_…`) |
   | `GITHUB_REPO` | `DEIN-GITHUB-NAME/promille-daten`, z. B. `Jiggler67/promille-daten` |

   Achte darauf, dass vor und nach den Werten **keine Leerzeichen** stehen.
6. Den Bereich „Advanced“ kannst du ignorieren.
7. Ganz unten **Deploy Web Service** klicken.
8. Jetzt siehst du das Protokoll („Logs“). Das dauert 2–4 Minuten. Am Ende sollte stehen:
   ```
   Speicher: GitHub Jiggler67/promille-daten/data.json (neu)
   Admin bereit.
   Promillerechner läuft auf http://localhost:10000
   ==> Your service is live 🎉
   ```
   („localhost“ ist hier normal – das ist die Sicht des Servers. „(neu)“ steht nur beim allerersten Start.)
   Steht stattdessen `Speicher: Datei …`, fehlt `GITHUB_TOKEN` oder `GITHUB_REPO` → siehe Fehlertabelle unten.
   Ein paar Sekunden nach dem Start liegt im Repository `promille-daten` eine neue Datei `data.json`.
9. Oben links unter dem Namen steht die Adresse, z. B.
   **https://promillerechner.onrender.com** – anklicken.

✅ Die Webseite ist online.

---

## Teil 4 – Erste Anmeldung als Admin (2 Min.)

1. Die Webseite öffnen. Es erscheint das Fenster **Willkommen**.
2. Oben **„Ich habe schon ein Profil“** wählen (nicht „Neu hier“ – dein Admin-Profil existiert schon).
3. Name = dein `ADMIN_NAME`, Passwort = dein `ADMIN_PASSWORD` → **Weiter**.
4. Jetzt siehst du in der Navigation den zusätzlichen Bereich **Verwaltung**
   (am Handy unten rechts, am Computer oben). **Nur du** siehst ihn.
5. Unter **Person** deine Daten (Geschlecht, Alter, Grösse, Gewicht) eintragen.
6. Kurz testen: **Verwaltung → Seite** → bei „Hinweis oben für alle“ etwas eintragen → **Speichern**.
   Der Text erscheint gelb oben auf der Seite. Danach wieder leeren und speichern.

---

## Teil 5 – Mit Freunden teilen

1. Schick ihnen die Adresse (z. B. per WhatsApp).
2. Jede Person wählt **„Neu hier“** und gibt einen Namen und ein Passwort (mind. 4 Zeichen) ein.
   Mit Name und Passwort kommt sie später auch auf einem anderen Handy wieder in ihr Profil.
3. **Teilen-Knopf** oben (Personen-Symbol):
   - **gelb / „an“**: neue Getränke sehen die anderen unter **Gruppe**.
   - **„aus“**: neue Getränke bleiben privat.
   - Bei jedem Getränk in der Liste kann man mit dem Personen-/Schloss-Knopf nachträglich
     zwischen geteilt und privat wechseln und es mit **×** löschen.
4. **Tipp fürs Handy:** Seite öffnen → **Teilen** (iPhone, Safari) bzw. **⋮** (Android, Chrome) →
   **„Zum Home-Bildschirm“**. Dann sieht sie aus wie eine App.
5. Wenn alle drin sind und niemand Fremdes dazukommen soll:
   **Verwaltung → „Neue Profile dürfen sich anmelden“** ausschalten → **Speichern**.

---

## Was du als Admin alles kannst (Verwaltung)

- Alle Profile sehen, mit aktuellem Promillewert und **allen** Getränken (auch privaten).
- Pro Person (auf den Namen tippen, dann klappt es auf):
  - Name, neues Passwort (z. B. wenn jemand seins vergessen hat), Geschlecht/Alter/Grösse/Gewicht → **Speichern**
  - Teilen-Modus ein/aus
  - **Überall abmelden**
  - **Profil löschen** (mit allen Getränken)
  - Getränk für die Person **eintragen** (Getränk und Uhrzeit wählen)
  - einzelne Getränke löschen oder zwischen geteilt/privat umstellen
- **Alle Daten herunterladen** (Sicherungskopie als JSON-Datei).
- Die anderen merken nicht, dass es einen Admin gibt: Für sie existiert die Verwaltung nicht.

---

## Später etwas ändern

**Neue Version der Webseite hochladen** (z. B. wenn ich dir eine geänderte `index.html` mache):
1. GitHub → Repository `promillerechner` → Ordner `public` öffnen.
2. **Add file → Upload files** → die neue `index.html` hineinziehen → **Commit changes**.
   Gleicher Dateiname = die alte Datei wird ersetzt.
3. Render merkt das automatisch und baut die Seite in 2–3 Minuten neu. Die Daten bleiben erhalten.
   Für `server.js` gleich, nur im Hauptordner statt in `public`.

**Admin-Passwort ändern:** Render → dein Service → links **Environment** → bei `ADMIN_PASSWORD`
auf **Edit** → neuer Wert → **Save, rebuild, and deploy**. Danach mit dem neuen Passwort anmelden.

**Admin-Name ändern:** genauso bei `ADMIN_NAME`. Der alte Name verliert die Admin-Rechte automatisch.

**Schlüssel läuft ab:** GitHub schickt vorher eine E-Mail. Dann wie in Teil 2 B einen neuen Schlüssel
erstellen (oder beim alten auf **Regenerate token** klicken) und in Render bei `GITHUB_TOKEN` ersetzen →
**Save, rebuild, and deploy**. Die Daten bleiben erhalten.

**Daten anschauen / sichern:** Im Repository `promille-daten` liegt `data.json` mit allen Profilen und
Getränken (Passwörter nur verschlüsselt). Unter „History“ siehst du jede frühere Version.

---

## Gut zu wissen

- **Erster Aufruf ist langsam:** Die Gratis-Version von Render schläft nach 15 Minuten ohne Besucher ein.
  Der nächste Aufruf dauert dann bis zu 1 Minute. Danach ist sie wieder schnell.
  Am besten vor dem Ausgang einmal kurz öffnen.
- **Kosten:** Render Free und private GitHub-Repositories sind gratis.
- **Daten bleiben erhalten:** Auch wenn Render schläft oder neu startet, holt die Seite alles aus
  `promille-daten` zurück. Gespeichert wird 3 Sekunden nach jeder Änderung und beim Einschlafen.
- **Passwörter** werden verschlüsselt gespeichert – auch du als Admin siehst sie nicht,
  kannst aber jederzeit ein neues setzen.

---

## Wenn etwas nicht klappt

| Problem | Lösung |
|---|---|
| Render-Log: `npm ERR! … package.json` oder `Cannot find module` | `package.json` liegt nicht ganz oben im Repository. Liegt alles in einem Unterordner `online`: Render → **Settings** → **Root Directory** = `online` → speichern. |
| Seite zeigt nur „Not Found“ oder ist leer | Ordner `public` mit `index.html` fehlt auf GitHub → Teil 1, Schritt 9. |
| Log: `Speicher: Datei …` | `GITHUB_TOKEN` oder `GITHUB_REPO` fehlt oder ist falsch geschrieben. Render → **Environment** prüfen → **Save, rebuild, and deploy**. |
| Log: `GitHub 401` | Schlüssel falsch kopiert oder abgelaufen → neuen Schlüssel (Teil 2 B) in `GITHUB_TOKEN` eintragen. |
| Log: `GitHub 404` oder `Speicherfehler GitHub: … 403` | `GITHUB_REPO` falsch geschrieben (genau `Name/promille-daten`) oder der Schlüssel hat keinen Zugriff auf `promille-daten` bzw. nicht „Contents: Read and write“. Schlüssel in GitHub bearbeiten. |
| Seite startet dauernd neu | Du hast bei `GITHUB_REPO` das Repository `promillerechner` statt `promille-daten` eingetragen. |
| (Neon) `password authentication failed` oder `ENOTFOUND` | `DATABASE_URL` falsch kopiert. In Neon nochmals **Connect** → Passwort anzeigen → neu kopieren → in Render ersetzen. |
| Log: `Kein Admin gesetzt` | `ADMIN_NAME` oder `ADMIN_PASSWORD` fehlt, oder das Passwort hat weniger als 4 Zeichen. |
| Admin-Anmeldung klappt nicht | „Ich habe schon ein Profil“ wählen, nicht „Neu hier“. Name und Passwort genau wie in Render (beim Passwort Gross-/Kleinschreibung beachten). |
| Ich sehe keine „Verwaltung“ | Du bist mit einem anderen Profil angemeldet. Einstellungen → **Abmelden** → als Admin neu anmelden. |
| Jemand hat sein Passwort vergessen | Verwaltung → Person aufklappen → „Neues Passwort“ eintragen → **Speichern** → der Person sagen. |
| „Zu viele Versuche. Warte ein paar Minuten.“ | Schutz gegen Passwort-Raten: 10 Minuten warten. |

Die Protokolle findest du jederzeit in Render → dein Service → links **Logs**.

---

## Lokal ausprobieren (optional)

Mit installiertem Node.js im Ordner `online`:

```powershell
$env:ADMIN_NAME="Admin"; $env:ADMIN_PASSWORD="test1234"; node server.js
```

Dann <http://localhost:3000> öffnen. Ohne `DATABASE_URL` werden die Daten in `data/data.json`
gespeichert (nur zum Testen, nicht hochladen).
