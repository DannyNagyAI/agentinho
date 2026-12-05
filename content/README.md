# Innehåll

Allt innehåll i bygga. ligger här som JSON. Appen läser in filerna vid bygget
(`import.meta.glob`), så nya spel, nivåer och lektioner kräver ingen kodändring.

```
content/
  lgr.json                    Lgr-rader (verified: false tills de kontrollerats mot Skolverket)
  stages.json                 Stadier som visas (7-9 nu, 1-3 och 4-6 senare)
  games/<spel-id>/game.json   Spelets titel, stadium, Lgr-rader, nivåordning och återkopplingstexter
  games/<spel-id>/levels/*.json
  lessons/<lektion-id>.json   Lärarlektion (plan, ”Säg så här”, vanliga fel …)
```

## Lägga till en nivå
1. Skapa `games/<spel-id>/levels/<nivå-id>.json` (kopiera en befintlig).
2. Lägg till nivå-id:t i `levels` i `game.json` i den ordning den ska spelas.
3. Kör `npm test` – testerna kontrollerar att varje nivås målfigur klarar sin egen kontroll.

### Nivåfält
- `start`: `{ x, y, heading }` – rutan är 400 × 400, heading 0 = uppåt, 90 = höger.
- `target`: program (samma kommandon som blocken ger) som ritar målfiguren.
- `startProgram`: program som redan ligger i arbetsytan (t.ex. ett program med fel).
- `toolbox`: vilka block som finns: `forward`, `turnRight`, `turnLeft`, `repeat`, `penUp`, `penDown`, `color`.
- `check`: `{ "mode": "match" }` (linjerna ska täcka målet) eller
  `{ "mode": "regularPolygon", "minSides": 3 }`. Båda kan ha `"mustUse": ["repeat"]`.
- `hints`: exakt tre ledtrådar, från vag till tydlig.
- `badge`: `{ "name": "Loopmästare", "icon": "🔁" }` – märket som eleven får när nivån är klar.
- `bonus` (frivillig extrautmaning, ger guldstjärna): `{ "text": "…", "maxBlocks": 3 }`,
  `{ "minSides": 10 }` eller `{ "turnDir": "left" }`. Testerna kontrollerar att varje extrautmaning går att klara.

### Kommandon
```json
{ "op": "forward", "n": 100 }
{ "op": "turn", "dir": "right", "deg": 90 }
{ "op": "repeat", "n": 4, "body": [ ... ] }
{ "op": "penUp" }  { "op": "penDown" }  { "op": "color", "color": "#c2185b" }
```

## Lgr-rader
Formuleringarna i `lgr.json` ska verifieras ordagrant mot Skolverkets kursplan innan lansering.
Hitta inte på egna formuleringar.
