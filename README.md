# Sigge

**Programmering som är kul, för svenska skolan.**

Det här är en MVP. Elever i åk 7–9 lär sig programmering genom att lägga pusselbitar, och lärare får färdiga lektioner som täcker programmeringen i matematik (Lgr22). Läraren behöver ingen förberedelse och inga konton.

- **Spel 1: Rita med kod.** Sköldpaddan Sigge (med solglasögon – ett fjäll på skalet blir guld per märke) ritar på en yta och styrs med pusselbitar. Det finns fem nivåer: sekvens, loop, yttervinkel, att generalisera algoritmen och att laga kod.
- **Lära sig på riktigt.** Med knappen *Steg* körs programmet en bit i taget, och biten som körs lyser upp. En orange båge med gradtal visar hur mycket Sigge svänger, så att yttervinkeln syns. Farten kan sättas till 🐢, 🚶 eller 🚀. En introduktion i tre steg visas första gången. Ctrl/Cmd + Enter kör programmet.
- **Dagens Sigge (för läraren).** Fem minuter matte med programmering på tavlan, utan förberedelse: klassen gissar (A, B eller C), Sigge kör och visar svaret, sedan en förklaring och en fråga att fundera vidare på. 15 uppgifter i vinklar, multiplikation, mönster, omkrets, riktning och bråk samt buggjakt, för åk 1–3, 4–6 och 7–9. Facit kontrolleras automatiskt av testerna. Fungerar med presentationsklicker (pil höger) och i helskärm. Innehållet finns i `content/daily.json`.
- **Se koden leva.** Dra i ett tal på en bit (åt höger blir det större, åt vänster mindre) så ritar Sigge om bilden direkt medan du drar. Med *Tidsresa*-reglaget under ritytan spolar man fram och tillbaka genom programmet: Sigge står där den var efter varje steg och biten som körs lyser. Allt tolkas av spelets egen tolk – ingen elevkod körs som JavaScript.
- **Belöningar.** Konfetti och en glad, hoppande Sigge när en nivå är klar. Ett märke per nivå (🧱 🔁 📐 🌀 🐞), frivilliga extrautmaningar som ger guldstjärnor, fyrverkeri och troféruta när alla nivåer är klara, ett diplom att skriva ut, hattar till Sigge som låses upp med märken, och ett fritt ritläge med fyra hemliga märken där bilden kan sparas som PNG.
- **Vinkellabbet** (`#/spel/rita-med-kod/vinkellabbet`). Reglage för vinkel, antal varv, längd och tillväxt; figuren ritas om direkt och centreras. En ruta förklarar matten (t.ex. 5 · 144° = 720° = 2 hela varv). Programmet visas som pusselbitar och som Python.
- **Tavelläget för läraren** (`#/larare/rita-med-kod/tavla`). Läraren visar det på projektorn och klickar sig fram i fyra steg: *Start* (tre steg för eleverna och knappen **▶ Kör igång!**), *Bygg* (stor timer som startar av sig själv och en ”Fastnat?”-ruta), *Prata* (reflektionsfrågorna en i taget) och *Märken* (läraren klickar på ett märke och klassen räcker upp handen, avsluta med fyrverkeri). ”Säg så här” visar lärarens manus när man vill. Piltangenterna och en presenterare fungerar. Texterna finns i `content/lessons/*.json` under `board`.
- **Mina märken** (`#/spel/rita-med-kod/marken`, 🏅 i spelets huvud). Stora märken som eleven kan visa upp, med guldstjärnor, hemliga märken och diplomet.
- **Pusselredigeraren (`src/puzzle`).** Stora bitar som släpps på plats. Tryck på en bit i lådan så hamnar den i det rosa hålet (”Nästa bit hamnar här”). En ny loop tar emot nästa bitar inuti sig. Talen ändras med snabbval (t.ex. 60, 72, 90, 120) eller −/+, så eleven behöver inte skriva. Bitar kan dras med handtaget ⠿, flyttas med ”Flytta upp/ner” (tangentbord) och tas bort med ✕ eller genom att dras till lådan. På mobilen är lådan en rad som man sveper i. Programmet sparas i samma format som tidigare, så gamla sparade program fungerar. Blockly finns kvar i `src/blockly` men används bara för formatet och laddas inte i appen.
- **NPF-anpassat.** En sak i taget och alltid ett tydligt nästa steg (det rosa hålet). Korta meningar med konkreta tal, inga tidsgränser och inga minuspoäng. Uppläsning: tryck en gång på 🔊 vid uppgiften så läser Sigge sedan själv upp svar och tips (kan stängas av med 📢). Ljud och effekter kan stängas av. Första nivån klaras med en enda bit, och ”Steg” dyker upp först när programmen blir längre. Rörelser följer ”minska rörelse”. Humorn finns i Sigges repliker, inte i instruktionerna.
- **Live-skugga i fritt läge.** Medan eleven bygger visar en streckad linje vad Sigge kommer att rita. (Inte på nivåerna – där ska eleven förutsäga först.)
- **Lätt att komma igång (7–15 år).** Första gången visas en kort hälsning från Sigge, sedan pekar en pulserande ring ut första biten och Kör. Det som saknas i figuren blinkar orange på ritytan, det som ritats i onödan visas rött. 🔊 läser upp uppgift, svar och ledtrådar (webbläsarens inbyggda svenska röst). ↶ Ångra och ↷ Gör om fungerar även på pekskärm.
- **Mobil och surfplatta.** Tryck på ett block i listan så fästs det sist i programmet. På smala skärmar ligger blocklistan längs nederkanten.
- **Lärarsidor.** `#/larare/rita-med-kod` är en lektion på 40 minuter med manus. `#/larare` är en Lgr-översikt som går att skriva ut som underlag till rektorn.

## Integritet
- Inga konton, ingen spårning, ingen analys och inga personuppgifter.
- Framstegen sparas bara i elevens webbläsare (`localStorage`, nycklar som börjar på `bygga.v1.`).
- Appen hämtar inget från tredje part. Typsnittet (Lexend) och Blocklys bilder ligger i bygget. `public/_headers` sätter en CSP som stoppar alla externa anrop.

## Köra lokalt
Kräver Node 20 eller senare (testat med Node 22).

```bash
npm install
npm run dev        # utvecklingsserver på http://localhost:5173
npm test           # testerna (kontroll, tolk, generatorer, innehåll)
npm run build      # typkontroll och statiskt bygge i dist/
npm run preview    # visa bygget lokalt på http://localhost:4173
```

## Publicera statiskt
Bygget i `dist/` är helt statiskt. Appen använder hash-routing (`/#/larare`), så det behövs inga omskrivningsregler.

**Netlify**
1. Koppla repot under *Add new site → Import an existing project*.
2. `netlify.toml` sätter redan byggkommandot (`npm ci && npm test && npm run build`) och mappen `dist`.
3. Alternativ utan Git: kör `npm run build` och dra mappen `dist/` till Netlify Drop.

**Cloudflare Pages**
1. Välj *Workers & Pages → Create → Pages → Connect to Git*.
2. Ställ in byggkommandot `npm run build`, utdatamappen `dist` och miljövariabeln `NODE_VERSION=22`.
3. Alternativ utan Git: `npx wrangler pages deploy dist`.

`public/_headers` följer med i bygget. Både Netlify och Cloudflare Pages läser den filen.

## Hur det fungerar
```
Block (Blockly) ──► stateToProgram() ──► JSON-kommandon ──► run() ──► steg och linjer ──► animation på canvas
                                              │                                │
                                              └► toPython() (bara visning)     └► check() mot målfiguren
```
- **Ingen elevkod körs med `eval`.** `src/blockly/generator.ts` läser Blocklys JSON-tillstånd och gör om det till kommandon som `{ "op": "forward", "n": 100 }`. `src/engine/interpreter.ts` spelar upp kommandona. Tolken har ett tak på 5 000 steg så att en loop inte kan hänga sidan.
- **Kontrollen** (`src/engine/checker.ts`) provtar de ritade linjerna och målets linjer med 3 enheters mellanrum. Sedan jämför den åt båda hållen: hur stor del av målet som saknas och hur stor del av det ritade som hamnar utanför, med 6 enheters tolerans. Ordning, ritriktning och linjer som ritas två gånger spelar ingen roll. Nivå 4 använder läget `regularPolygon`. Där kontrolleras att figuren är sluten, att sidorna är lika långa, att svängarna är lika stora och att figuren går exakt ett varv.
- **Python-vyn** (`src/engine/python.ts`) visar samma program som `turtle`-kod och är skrivskyddad.

### Filstruktur
```
content/               Allt innehåll som data (se content/README.md)
  lgr.json             Lgr-rader, "verified": false
  stages.json          Stadier (lägg till 1-3 och 4-6 här senare)
  games/rita-med-kod/  game.json och levels/*.json
  lessons/             Lärarlektioner
src/
  engine/              Kommandon, tolk, kontroll, Python – ren TypeScript och testad
  blockly/             Blockdefinitioner (svenska), generator, editor
  game/                Spelsidan: ritytan, Sigge, prickar, ledtrådar, Python-dialog
  teacher/             Lgr-översikt och lektionssida
  pages/               Startsida
  lib/storage.ts       localStorage (allt i try/catch)
public/
  _headers             CSP och säkerhetshuvuden
  blockly-media/       Blocklys bilder, lokalt (Apache-2.0, se LICENSE i mappen)
```

### Lägga till innehåll
Nya nivåer, spel, lektioner och stadier läggs till som JSON i `content/` och kräver ingen kodändring. Se [content/README.md](content/README.md). Kör `npm test` efteråt. Testerna kontrollerar till exempel att varje nivås målfigur klarar sin egen kontroll och ryms i rutan.

En ny *typ* av spel, till exempel micro:bit, behöver en egen spelkomponent. Innehållsstrukturen (`games/<id>/game.json`, `stage`, `lgr`, `lesson`) är gjord för att klara det.

## Belöningar och effekter
- Det finns **aldrig** minuspoäng, tidspress eller nedräkningar. Extrautmaningarna är frivilliga och visas först när nivån är klar.
- **Ljud** skapas i webbläsaren med Web Audio (inga ljudfiler) och är **av** från början. Eleven slår på det med knappen "Ljud".
- **Effekter** (konfetti, glitterspår, hopp, blinkningar) är på, utom om enheten är inställd på minskad rörelse. De stängs av med knappen "Effekter". Valet sparas lokalt.
- Märken, extrautmaningar, hejarop och idéer för fritt läge ligger i `content/` (`badge`, `bonus`, `cheers`, `freeDraw`).
- Diplomet sparar inget namn. Eleven skriver namnet för hand efter utskrift.

## Tillgänglighet
- Typsnittet är Lexend, klickytor är minst 44 px, kontrasten följer WCAG AA (kontrollerat med axe) och fokusmarkeringen syns.
- Layouten är densamma på varje nivå. Det finns ingen tidspress och inga minuspoäng.
- Svaren efter Kör läses upp för skärmläsare (`aria-live`). Om webbläsaren är inställd på *minskad rörelse* spelas animationen upp snabbare.
- Blockly 13 har inbyggd tangentbordsstyrning. Tabba in i blocklistan eller arbetsytan och använd piltangenterna för att flytta mellan block. Enter väljer ett block och sätter in det, Esc avbryter.

## Innan lansering
- [ ] **Verifiera Lgr-raderna** i `content/lgr.json` ordagrant mot Skolverkets kursplan och sätt `"verified": true`.
- [ ] Testa på riktiga Chromebooks och iPads som skolan använder, med pek, mus och tangentbord.
- [ ] Låt en lärare och några elever prova lektionen.
