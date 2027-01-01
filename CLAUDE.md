# Vokabeltrainer: Regeln für Claude

## Projekt

- Spanisch-Vokabeltrainer als PWA: React 19, Vite, Tailwind 4, Dexie 4 (IndexedDB), TypeScript, Vitest, ts-fsrs.
- Entscheidungen und Gründe: `spec.md`. Studien: `research.md`.
- `puder-und-pickel/`, `puder-und-pickel-v2/`, `gym/` und `ibv/` sind eigene Apps. Nicht Teil dieses Projekts.
- Deploy: GitHub Pages aus Branch `claude/sharp-feynman-l3vst8` (Default-Branch). Pushen auf `main` ist erlaubt, sein Deploy-Job scheitert aber (Pages erlaubt nur den Default-Branch).
- Keinen Pull Request erstellen.

## Daten

- Lerndaten in IndexedDB dürfen durch Updates **nie verloren gehen**: neue Dexie-Version + Migration + Test (`tests/migration.test.ts`).
- Dateien `vokabeln-*.csv` niemals committen (Repo ist öffentlich).
- Vor allem mit Konto, Server oder Kosten: erst fragen.

## Arbeitsweise

- Tests grün halten. Für neue Logik Tests ergänzen.
- Testabdeckung: `npm run coverage`. Ziel: `src/lib` und `db.ts` bei mindestens 80 % (Zeilen, Zweige, Funktionen), die ganze App mindestens 80 % Zeilen.
- Bildschirm-Tests: `tests/ui/*.test.tsx` (jsdom + Testing Library, Kopfzeile `// @vitest-environment jsdom`, Hilfen in `tests/ui/helpers.tsx`).
- App mit Playwright auf iPhone- und iPad-Größe prüfen: `npm run e2e` (baut, startet `vite preview`, rot bei jedem Problem). Live-Seite: `APP_URL=<url> node e2e/walkthrough.cjs`. Chromium; WebKit ist nicht installiert, nicht installieren.
- `spec.md` aktualisieren, wenn sich Entscheidungen ändern.
- **READMEs immer aktuell halten**, bei allen fünf Apps: Was neu dazukommt, steht im selben Schritt auch in der `README.md` im Hauptordner (kurz) und in der README der App (genau).

## ECC (Plugin `ecc@ecc`, eingetragen in `.claude/settings.json`)

- ECC so gut wie möglich nutzen. **GateGuard bleibt an**: die verlangten Fakten nennen, dann erneut versuchen.
- Nach jeder Code-Änderung: Skill `ecc:code-review` (lokaler Modus).
- React-Dateien geändert: zusätzlich Agent `ecc:react-reviewer`.
- Backup, Sync, Migrationen, `db.ts`: Agent `ecc:silent-failure-hunter`.
- Oberfläche geändert: Agent `ecc:a11y-architect`. Der Nutzer hat LRS: kurze Texte, gut lesbar.
- Berichte der Agenten selbst nachprüfen, bevor etwas geändert wird.
- Das ECC-Werkzeug `chrome-devtools` startet im Cloud-Container nicht. Lighthouse stattdessen so:
  `CHROME_PATH=/opt/pw-browsers/chromium npx -y lighthouse@12.6.1 <url> --form-factor=mobile --chrome-flags="--headless=new --no-sandbox"`
