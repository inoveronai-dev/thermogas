# THERMOGAS plus – nový web

Statický web (HTML + CSS + JS, bez buildu). Stačí nahrať priečinok na Vercel / hosting alebo otvoriť `index.html`.

## Čo upraviť pred spustením (všetko v `js/main.js` → `CONFIG`)
- `hours` – **otváracie hodiny overiť s klientom** (teraz sú ukážkové Po–Št 7:30–15:30, Pi 7:30–14:00).
- `webhook` – URL n8n / Formspree pre dopyty. Prázdne = formulár otvorí e-mail.
- `heroPhoto` – veľká fotka do úvodu: ulož ako `img/hero.jpg` (ideálne 2400 px na šírku). Keď existuje, termovízia sa z nej po splash screene „zoskenuje“ a ostane ako lupa pod kurzorom.
- Fotky realizácií: `img/ref/<nazov>.jpg` a v poli `REFS` doplň `img: 'img/ref/...'` (Hornbach už má cestu `img/ref/hornbach.jpg`).
- Logo: teraz je vektorový plameň + písmo. Skutočné logo vlož do `#mark` symbolu v `index.html` alebo nahraď `.logo` blok obrázkom.

## Automatizácie, ktoré web robí sám
- Splash screen s logom (raz za návštevu, preskočí sa kliknutím).
- Živý stav otvorené/zatvorené s odpočtom, sviatkami SR (vrátane Veľkej noci a výnimiek pre rok 2026) a týždennou tabuľkou so zvýrazneným dneškom.
- Roky na trhu a počet dní od založenia sa počítajú automaticky (16. 11. 1999); na výročie sa zobrazí poďakovanie.
- Sezónny banner v úvode sa mení podľa mesiaca (deň vykurovacieho obdobia 1. 9. – 31. 5., servis pred sezónou, výmena kotla na jar, podlahovka/solár v lete).
- Termovízny hero s meraním teploty pod kurzorom.
- Kalkulačky: úspora pri výmene kotla, výkon pre halu (infražiariče), servisný pripomienkovač s pridaním do Google Kalendára.
- Dopyt v 3 krokoch s predvyplnením z kalkulačiek a odhadom, kedy sa firma ozve (podľa otváracích hodín).
- Filtrovateľné realizácie s detailom, plniaca sa linka postupu, počítadlá, mobilná lišta Zavolať / Dopyt.
