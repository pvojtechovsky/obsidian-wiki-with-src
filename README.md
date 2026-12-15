# Wiki with sources

Obsidian plugin pro čtení wiki ve vaultu `Books`. Klik na odkaz na zdroj (`[[GA115C02#^p015]]`) otevře v postranním panelu český překlad kapitoly na citovaném odstavci.

- Klik na českou větu v panelu ukáže nebo skryje její německý originál, tlačítko **DE** ho ukáže u všech vět.
- Když za odkazem stojí citát (`[[GA9C01_4#^p040]] „Er ist von Lebenskraft durchdrungen…“`), panel ho sám najde a zvýrazní.
- Vyhledávací pole hledá v celé kapitole česky i německy. Enter přejde na další výskyt, Shift+Enter na předchozí.
- Ctrl+klik na odkaz otevře německý soubor.
- Text v panelech Zdroj i Čtení má stejné písmo, velikost a řádkování jako editor Obsidianu.
- Řádek N překladu musí odpovídat řádku N originálu.

## Kopírování textu

V panelech Zdroj i Čtení jde text vybrat myší a zkopírovat Ctrl+C. Pravý klik nabídne kopírování v němčině nebo v češtině, i když německý originál není zobrazený:

- na větě: celá věta nebo celý odstavec,
- na výběru: samotný výběr, nebo všechny věty, do kterých výběr zasahuje.

Věty a odstavce se z nabídky kopírují jako souvislý text bez značek poznámek pod čarou.

## Čtení knihy

Ikona **Číst knihu** v ribbonu (nebo stejnojmenný příkaz) otevře panel **Čtení**. V jeho hlavičce:

- tlačítko s číslem knihy (`GA 115`) nabídne knihy; bez překladu jsou označené „(jen DE)“,
- tlačítko s kapitolou nabídne kapitoly podle obsahu knihy, první položka je **Obsah**,
- ← / → přejdou na předchozí / další kapitolu.

Kliknutím na kapitolu v obsahu se kapitola otevře v panelu. Panel si pamatuje knihu, kapitolu a první viditelný odstavec a při dalším otevření pokračuje tam. Hledání, DE, kopírování a odkazy na wiki fungují stejně jako ve Zdroji. Klik na odkaz ve wiki mění jen panel Zdroj.

## Vývoj

```bash
npm install
npm run dev    # průběžný překlad do main.js
npm run build  # kontrola typů a produkční main.js
npm run lint
npm test       # testy src/*.test.ts (node --test)
```

### Plugin ve vaultu

Build po každém úspěšném překladu zkopíruje `main.js`, `manifest.json` a `styles.css` do složky `OBSIDIAN_PLUGIN_DIR`. Proměnnou nastav v prostředí, nebo v souboru `.env` (není v gitu):

```
OBSIDIAN_PLUGIN_DIR=/ws/ObsidianTexts/Books/.obsidian/plugins/wiki-with-src
```

Při `npm run dev` pak po změně stačí plugin v Obsidianu vypnout a zapnout.

- Obsidian běží jako flatpak a vidí jen složku vaultu. Odkaz (symlink) z vaultu do tohoto projektu proto nefunguje a Obsidian se kvůli němu nespustí.
- Plugin ve vaultu nesmí spravovat BRAT, jinak ho při startu přepíše verzí z GitHubu.

### Ladění

Chyby pluginu jsou v konzoli Obsidianu (Ctrl+Shift+I). Aby ji mohl číst i agent, spusť Obsidian s `--remote-debugging-port=9222` (u flatpaku `flatpak run md.obsidian.Obsidian --remote-debugging-port=9222`). Výraz v běžícím Obsidianu pak vyhodnotí `scripts/obsidian-eval.mjs` a vypíše i chyby z konzole:

```bash
node scripts/obsidian-eval.mjs 'app.plugins.plugins["wiki-with-src"]?.manifest.version'
```

Skript spustí v Obsidianu libovolný kód. Po změně pluginu ho znovu načte např. `app.plugins.disablePlugin("wiki-with-src").then(() => app.plugins.enablePlugin("wiki-with-src"))`.

GitHub Actions při každém pushi a PR spustí build, lint a testy (`.github/workflows/build.yml`).

## Release

Release sestaví GitHub Actions (`.github/workflows/release.yml`) po pushnutí tagu. Tag musí být přesně verze z `manifest.json`, bez `v` (např. `1.0.1`). Jinak workflow skončí chybou.

1. Pokud plugin potřebuje novější Obsidian, uprav ručně `minAppVersion` v `manifest.json` a commitni to.
2. S čistým pracovním stromem zvyš verzi:
   ```bash
   npm version patch   # nebo minor / major
   ```
   Upraví verzi v `package.json`, `manifest.json` a `versions.json`, udělá commit a tag.
3. Pushni commit i tag:
   ```bash
   git push --follow-tags
   ```
4. Na GitHubu v záložce *Actions* počkej na „Release Obsidian plugin“. Workflow založí **draft** release s `main.js`, `manifest.json` a `styles.css` a s automaticky vygenerovanými poznámkami.
5. V *Releases* draft otevři, uprav poznámky a klikni na **Publish release**. Dokud není publikovaný, uživatelé ho nevidí.

První verzi `1.0.0` (už je v `manifest.json`) vydáš bez `npm version`:

```bash
git tag -a 1.0.0 -m 1.0.0
git push origin 1.0.0
```

Pokud release spadne s chybou 403, nastav v repozitáři *Settings → Actions → General → Workflow permissions* na „Read and write permissions“.
