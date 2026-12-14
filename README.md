# Wiki with sources

Obsidian plugin pro čtení wiki ve vaultu `Books`. Klik na odkaz na zdroj (`[[GA115C02#^p015]]`) otevře v postranním panelu český překlad kapitoly na citovaném odstavci.

- Klik na větu v panelu ukáže její německý originál, tlačítko **DE** ho ukáže u všech vět.
- Když za odkazem stojí citát (`[[GA9C01_4#^p040]] „Er ist von Lebenskraft durchdrungen…“`), panel ho sám najde a zvýrazní.
- Vyhledávací pole hledá v celé kapitole česky i německy. Enter přejde na další výskyt, Shift+Enter na předchozí.
- Ctrl+klik na odkaz otevře německý soubor.
- Řádek N překladu musí odpovídat řádku N originálu.

## Čtení knihy

Ikona **Číst knihu** v ribbonu (nebo stejnojmenný příkaz) otevře panel **Čtení**. V jeho hlavičce:

- tlačítko s číslem knihy (`GA 115`) nabídne knihy; bez překladu jsou označené „(jen DE)“,
- tlačítko s kapitolou nabídne kapitoly podle obsahu knihy, první položka je **Obsah**,
- ← / → přejdou na předchozí / další kapitolu.

Kliknutím na kapitolu v obsahu se kapitola otevře v panelu. Panel si pamatuje knihu, kapitolu a první viditelný odstavec a při dalším otevření pokračuje tam. Hledání, DE a odkazy na wiki fungují stejně jako ve Zdroji. Klik na odkaz ve wiki mění jen panel Zdroj.

## Vývoj

```bash
npm install
npm run dev    # průběžný překlad do main.js
npm run build  # kontrola typů a produkční main.js
npm run lint
```

Vault `Books` používá tuto složku přes junction `.obsidian/plugins/wiki-with-src`. Po změně plugin v Obsidianu vypni a zapni.

GitHub Actions při každém pushi a PR spustí build a lint (`.github/workflows/build.yml`).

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
