# Promillerechner online stellen – Schritt für Schritt

Du hast schon ein Konto bei **GitHub** und bei **Render**. Neu brauchst du nur noch **Neon**
(eine Gratis-Datenbank, Anmeldung mit GitHub in 1 Minute).

**Wofür ist was?**

| Dienst | Aufgabe |
|---|---|
| GitHub | bewahrt die Dateien der Webseite auf |
| Neon | speichert Profile und Getränke dauerhaft |
| Render | führt die Webseite aus und gibt ihr eine Adresse (`….onrender.com`) |

Warum Neon? Render löscht bei der Gratis-Version bei jedem Neustart alle Dateien auf dem Server.
Ohne Datenbank wären alle Profile nach dem nächsten Einschlafen weg.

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

## Teil 2 – Datenbank bei Neon erstellen (5 Min.)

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

✅ Fertig mit Neon. Tabellen musst du keine anlegen – das macht die Webseite beim ersten Start selbst.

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
   und diese **drei** Einträge machen (Namen genau so, in Grossbuchstaben):

   | NAME_OF_VARIABLE | value |
   |---|---|
   | `DATABASE_URL` | den kopierten Text von Neon (`postgresql://…`) |
   | `ADMIN_NAME` | dein Admin-Name aus Teil 0 |
   | `ADMIN_PASSWORD` | dein Admin-Passwort aus Teil 0 |

   Achte darauf, dass vor und nach den Werten **keine Leerzeichen** stehen.
6. Den Bereich „Advanced“ kannst du ignorieren.
7. Ganz unten **Deploy Web Service** klicken.
8. Jetzt siehst du das Protokoll („Logs“). Das dauert 2–4 Minuten. Am Ende sollte stehen:
   ```
   Speicher: PostgreSQL
   Admin bereit.
   Promillerechner läuft auf http://localhost:10000
   ==> Your service is live 🎉
   ```
   („localhost“ ist hier normal – das ist die Sicht des Servers.)
   Steht statt `Speicher: PostgreSQL` die Zeile `Speicher: Datei …`, fehlt `DATABASE_URL` → siehe Fehlertabelle unten.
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

---

## Gut zu wissen

- **Erster Aufruf ist langsam:** Die Gratis-Version von Render schläft nach 15 Minuten ohne Besucher ein.
  Der nächste Aufruf dauert dann bis zu 1 Minute. Danach ist sie wieder schnell.
  Am besten vor dem Ausgang einmal kurz öffnen.
- **Kosten:** Render Free und Neon Free sind gratis, ohne Kreditkarte.
  Neon Free (0,5 GB) reicht für sehr, sehr viele Getränke.
- **Daten sind sicher gespeichert:** Auch wenn Render schläft oder neu startet, bleiben alle Profile in Neon.
- **Passwörter** werden verschlüsselt gespeichert – auch du als Admin siehst sie nicht,
  kannst aber jederzeit ein neues setzen.

---

## Wenn etwas nicht klappt

| Problem | Lösung |
|---|---|
| Render-Log: `npm ERR! … package.json` oder `Cannot find module` | `package.json` liegt nicht ganz oben im Repository. Liegt alles in einem Unterordner `online`: Render → **Settings** → **Root Directory** = `online` → speichern. |
| Seite zeigt nur „Not Found“ oder ist leer | Ordner `public` mit `index.html` fehlt auf GitHub → Teil 1, Schritt 9. |
| Log: `Speicher: Datei …` | `DATABASE_URL` fehlt oder ist falsch geschrieben. Render → **Environment** prüfen → **Save, rebuild, and deploy**. |
| Log: `password authentication failed` oder `ENOTFOUND` | `DATABASE_URL` falsch kopiert. In Neon nochmals **Connect** → Passwort anzeigen → neu kopieren → in Render ersetzen → **Save, rebuild, and deploy**. |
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
