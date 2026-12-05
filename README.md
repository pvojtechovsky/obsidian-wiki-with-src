# Wiki with sources

Obsidian plugin pro čtení wiki ve vaultu `Books`. Klik na odkaz na zdroj (`[[GA115C02#^p015]]`) otevře v postranním panelu český překlad kapitoly na citovaném odstavci.

- Klik na větu v panelu ukáže její německý originál, tlačítko **DE** ho ukáže u všech vět.
- Když za odkazem stojí citát (`[[GA9C01_4#^p040]] „Er ist von Lebenskraft durchdrungen…“`), panel ho sám najde a zvýrazní.
- Vyhledávací pole hledá v celé kapitole česky i německy. Enter přejde na další výskyt, Shift+Enter na předchozí.
- Ctrl+klik na odkaz otevře německý soubor.
- Řádek N překladu musí odpovídat řádku N originálu.

## Vývoj

```bash
npm install
npm run dev    # průběžný překlad do main.js
npm run build  # kontrola typů a produkční main.js
npm run lint
```

Vault `Books` používá tuto složku přes junction `.obsidian/plugins/wiki-with-src`. Po změně plugin v Obsidianu vypni a zapni.
