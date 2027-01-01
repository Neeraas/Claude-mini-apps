# Anettes Ess

Reklamefrie kortspill for iPad og iPhone, på norsk og uten nett etter første besøk. For én: Kabal, Pyramide og Frikabal. For flere eller mot maskinen: Idiot, Olsen, Casino, Gin rummy, Take it, Tress og flush og Rummy med brikker.

**Adresse:** https://neeraas.github.io/Claude-mini-apps/kabal/

## Funksjoner
- **Spillmeny:** åpne menyen (tre streker) og velg «Bytt spill» for å bytte til **Idiot** (2–4 spillere, mennesker og maskiner på samme skjerm, hver på sin kant). Plass 1 er nederst, 2 øverst, 3 til venstre og 4 til høyre, og turen går med klokka. Hånden ligger midtstilt nederst som en vifte, med bordkortene i en mindre rad over (store i byttefasen og når de skal spilles). Maskinenes kort vises alltid rett vei for deg. Hjelp-knappen slår hint og aktivitet (hva hver spiller gjorde sist) av og på. Sjansekort kan trekkes når som helst på din tur så lenge kortstokken har kort (valgfritt også fra den utstikkede bunken). Valgfrie regler (i den rekkefølgen de kommer inn i spillet): Første runde: Bytt om kort, Fritt opp til 5, Serie (f.eks. 3-4-5 på én gang), Legg på nytt etter en 2-er, Sjansekort og Sjansekort når kortstokken er tom. Når bunken stikkes ut (10-er eller fire like), løftes kortene og kastes på en rotete bunke til høyre.
- **Bare spill som kan vinnes:** hvert kabalspill sjekkes av en løser (`spill/kabal-loser.js`) i bakgrunnen før det deles ut.
- **Historikk:** hvert kabalspill har en ID (f.eks. `9151-A537`), kan startes på nytt og spilles igjen, med poengtavle per spill.
- **Hva spiller du om?** Sju mål i kabal: Klassisk, På tid (−2 poeng hvert 10. sekund, stor tidsbonus), Vegas (−52 kr, +5 kr per kort, begrenset antall runder i bunken, valgfri samlet konto), Færrest trekk, Fargepar (kløver på hjerter og spar på ruter gir bonus), Åpen kabal (alle kort synlige) og Avslappet (uten poeng og klokke).
- **Egne bilder:** velg bilder fra enheten til baksiden og til hvert bildekort (ess, knekt, dame, konge i hver farge). Bildene lagres bare på enheten.
- **Felles verktøylinje** øverst i begge spill, alltid på én rad. Ikoner og tall skalerer med skjermen.
- Poeng, tid og antall trekk kan slås av og på.
- Trykk for å flytte eller velg-og-legg, automatisk opplegging av sikre kort og «Legg opp alle».
- Seks illustrerte baksider pluss en enkel, kortforsider med symboler, store tall eller enkel stil, J/Q/K eller Kn/D/K.
- Venstrehendt oppsett, animasjoner og lyd kan slås av og på.
- Statistikk per spillmål. Fungerer i stående og liggende format på alle iPhone- og iPad-størrelser.

Kortkunsten er laget med Nano Banana Pro i Higgsfield. Hver farge er en «familie»: spar (svart hår, gotisk), hjerter (blond, rødt), ruter (kobberrødt hår, gull og brokade) og kløver (kastanjebrunt hår, nordisk). Tallkortene har like mange symboler som tallet.

## Slik er koden delt
Hvert spill ligger for seg i `spill/`: `<spill>.js` har bord, regler, tekster, innstillinger og lagring, `<spill>-regler.js` rene regler, `<spill>-ai.js` maskinen og `<spill>-nivaa.js` ferdig løste spill. Et spill snakker bare med `Spill` (fellesdelen) og aldri med et annet spill.

`felles/` kjenner ingen spilleregler: `kort.js` (kortenes utseende, egne bilder, lyd), `skall.js` (meny, bytte av spill, dialoger), `spillere.js` (hvem som spiller, hint, resultat), `solo.js` (motor for kabaler: angre, historikk, nivåer, statistikk, tips), `bordmotor.js` (motor for bordspill: plasser, hender, dra og slipp) og `proving.js` (prøvespilling for «Vanskelig»).

`node tools/skille.js` stopper med feil hvis et spill bruker navn, elementer eller lagring fra et annet. Nytt spill: lag filen i `spill/`, kall `Spill.solo({...})`, `Spill.bordmotor({...})` eller `Spill.reg({...})`, legg den til i `index.html` og `FILER` i `sw.js`.

## Kabal på stående skjerm
Tid, trekk og poeng øverst, essene til venstre, kortstokken til høyre, sju kolonner kant i kant og knappene nederst. Kortdesignet «Stort i midten» gjelder bare spill som melder seg med `midt: true` (nå bare kabal).

## Pyramide
To kort som blir 13 tas bort, kongen alene. Én, tre eller fritt antall omganger, og seier når pyramiden eller alle kortene er borte. De to øverste kortene i bunken kan tas sammen. Nivåene er regnet ut som færrest mulige trekk (`tools/niva/pyramide.c`).

## Frikabal
Vanlig FreeCell med fire ledige plasser. Å flytte en hel rekke er ett trekk. Nivåene bygger på korteste løsning funnet (`tools/niva/frikabal.c`). Alle løsningene i nivålistene er spilt gjennom med spillets egne regler.

## Casino
2–4 spillere. Fra hånden er ess 14, spar 2 er 15 og ruter 10 er 16. Poeng: ess 1, spar 2 1, ruter 10 2, flest spar, flest kort, siste stikk og tabbe 1 hver. Bygging: et kort fra hånden legges oppå et kort på bordet, og summen (bordverdier, høyst 16) er bare til å ta med et kort som er verdt akkurat det. Byggeren må ha kortet selv (kan slås av). Andres bygg kan økes, egne ikke. Hele byggingen kan slås av. I egen tur kan kort på bordet legges sammen på prøve, med summen på et skilt, uten at det er et trekk. Slike bunker kan også bygges på under ett. Valgfritt: ess også som 1, 2 poeng for flest spar, hvilke poeng som teller, og poengmål. Kilder: Store norske leksikon «kasino (kortspill)», pagat.com «Nordic Casino».

## Gin rummy
For to. Bank med 10 eller mindre i løse kort, gin 20 poeng ekstra, kontra 10, spill til 100. Valgfritt: 25/25, Oklahoma, 50 eller 150 poeng. Kilde: pagat.com «Gin Rummy».

## Take it og Tress og flush
Kontraktrummy for 2–4 med to kortstokker og jokere. Felles kode i `felles/kontrakt-regler.js` (regler), `felles/kontrakt-ai.js` (maskinen) og `felles/kontrakt.js` (bordet); hvert spill er et oppsett i `spill/`.
Take it (husregler fra utgave 62): seks runder, alltid ti kort, 3–4 spillere (maskiner fyller opp). Kontrakter: 2 tress; 1 tress + 1 serie; 2 serier; 3 tress; 2 tress + 1 serie; 1 tress + 2 serier. Kjøp («Take it») utenom tur mot ett straffekort: høyst to per spiller per runde, ikke før alle har hatt én tur, og ikke i runde seks, der den første som legger ned, vinner runden. Den som har lagt ned, kan ikke ta fra kastebunken og kan ikke nekte andre å kjøpe. Siste kort kan ikke kastes: det må legges på bordet, ellers går turen videre uten kast. Joker på bordet kan ikke byttes ut. Hånden kan sorteres etter verdi eller farge, eller ordnes ved å dra (lagres bare på enheten, nøkkel `takeit-v1-hand`). Poeng 5/10/20/50. Alt dette er brytere i `def` til `felles/kontrakt.js` (`maksRop`, `kjopEtterForste`, `nedeIkkeBunke`, `ikkeKastUt`, `sorter`, og `ingenKjop`/`forstUt` per runde), så Tress og flush er uendret.
Tress og flush: fem runder med ti kort, tress og flush, ta opptil tre fra kastebunken mot ekstra kort fra stokken. Poeng: tallverdi, 10 for ess og bildekort, 20 for joker. Kilde: kortregler.no/innlegg/733.
Egne valg der kildene tier: minst to vanlige kort i hver kombinasjon, bytte av joker kan slås av, 4 eller 6 jokere. Test: `node tools/kontrakt-test.js`.

## Rummy med brikker (fra utgave 59)
Tallbrikker i stedet for kort: 1–13 i fire farger, to av hver, og to jokere. 14 brikker hver, 2–4 spillere. Kombinasjoner på minst tre: rekke (samme farge, tall etter hverandre) eller gruppe (samme tall, ulike farger). Første utlegg må være verdt minst 30 poeng med egne brikker (kan settes til 50 eller ingen krav). Etterpå kan bordet bygges om fritt, så lenge alt er gyldig når turen er ferdig og minst én egen brikke er lagt. Kan man ikke legge, trekker man én brikke.

Reglene og maskinspilleren ligger i `spill/brikker-regler.js` (ingen skjerm), bordet og flyttingen i `spill/brikker.js`. Maskinen legger egne kombinasjoner, legger enkeltbrikker rett på, og bygger om de kombinasjonene som ligger nær brikken den vil ha ut. Brikker flyttes med trykk (merk, så trykk på en kombinasjon eller ruten «Legg her») eller ved å dra. Spillet er med i «Spill sammen på nett».

Fra utgave 60: hyllen står i den rekkefølgen brikkene trekkes og kan ordnes fritt ved å dra (rekkefølgen lagres bare på enheten, nøkkel `brikker-orden`), «Sorter» ordner etter farge eller tall. Kravet til første utlegg kan være 30, 40, 50 eller ingen. En joker på bordet byttes ut ved å legge brikken den står for, rett på den; jokeren må legges ut igjen i samme tur. Hvert spill står for seg selv; etter to spill kan «Sammenlagt» åpnes i resultatet. Fra utgave 61 kan jokeren ikke brukes i det første utlegget.

## Olsen (vri åtter)
`spill/olsen.js`. 2–4 spillere, mennesker og maskiner, samme spillerliste som Idiot. Legg samme farge eller tall; 8-er kan alltid legges og velger farge. Standard: 7 kort, trekk opptil 3, flere like samtidig, og «Si Olsen!» med ett kort igjen (3 straffekort). Valgfritt: 5–8 kort, trekk 1, trekk selv om du kan legge, ingen 8-ere i første runde, 2-er gir to kort til neste, stopp når første er ferdig. Kilder: Klikk.no «Hvem blir Olsen?», lex.dk «Olsen».

## Enheter
Tilpasset alle iPhone- og iPad-størrelser fra iPhone SE (1. generasjon) til iPad Pro 13", stående og liggende. I liggende format ligger knapper og poeng i en kolonne til høyre, så kortene får hele høyden. Koden holder seg til JavaScript fra 2018. Den er kontrollert mot det Safari på iOS 16.7 støtter. Det nyeste den bruker av CSS er `:has()`, `accent-color` og `:focus-visible` (iOS 15.4, bare pynt) og mellomrom i flex (`gap`, iOS 14.5). På eldre iOS enn det er appen ikke kontrollert.

## Installere (med nett, én gang)
1. Åpne adressen i Safari og vent et par sekunder.
2. Del-knappen → «Legg til på Hjem-skjerm» → Legg til.
3. Åpne Anettes Ess fra hjemskjermen én gang. Etter det virker ikonet uten internett.

Bruk appen fra Hjem-skjermen, ikke i en vanlig Safari-fane. I Safari kan iOS slette lagrede spill, statistikk og den nettfrie kopien når siden ikke har vært brukt på sju dager med Safari-bruk. Apper på Hjem-skjermen har sin egen teller og rammes ikke.

## Oppdatere
Endre filene og øk `VERSJON` i `sw.js` (nå `kabal-v62`) og `UTGAVE` i `felles/skall.js` til samme tall. Tallet står nederst i Appinnstillinger i appen.

Enheten henter den nye utgaven neste gang appen åpnes med nett. Når den er hentet, lastes appen på nytt av seg selv, og spillet som er i gang, fortsetter. Tre ting sørger for at gammelt og nytt aldri blandes:
- Filene hentes rett fra nettet ved oppdatering (`cache: 'reload'`). Før v34 kunne nettleserens eget mellomlager gi gamle filer de første ti minuttene, og da ble en gammel `index.html` liggende i det nye lageret.
- Åpne sider lastes på nytt når en ny utgave tar over (`sw.js` og `felles/skall.js`). En gammel side som blir stående, ber om filer som ikke finnes lenger, og viser da ikoner for bilder som ikke kunne lastes.
- Står det «Utgave 35 (lagret på enheten: 34)» i Appinnstillinger, er oppdateringen ikke kommet helt inn. Lukk appen helt og åpne den igjen med nett.

## Feilsøking på en enhet
- Tallet nederst i høyre hjørne er utgaven siden kjører. Står det ikke noe tall der, er siden eldre enn utgave 35.
- Feil vises i en hvit rute med rød kant nederst på skjermen: hvilken fil som ikke kunne hentes, eller feilmeldingen med fil og linje. Trykk på ruten for å lukke den.
- En enhet som sitter fast på en gammel side: slett appen fra Hjem-skjermen, slett nettstedsdata for github.io (Innstillinger → Safari → Avansert → Nettstedsdata), åpne adressen i Safari og legg den til på nytt.

## Statistikk
`node tools/stats.js <antall> <1|3> <nodegrense> [frø]` kjører løseren og tre simulerte spillere på samme utdelinger.

## Nytt i v20

- Kortene er like opp ned (speilvendt topp og bunn), også bildekortene.
- Idiot: alle bytter kort samtidig, dra og slipp (bytte og legge ut), trykk på nytt fjerner valget, uavgjort start løses med forrige runde, stemming eller trekning.
- Idiot: siste kort på hånden kan følges av like kort (eller neste i serien) fra bordet. Skjulte kort har faste plasser. Uten hint ligger bunken større midt på skjermen.
- Nye valgfrie regler: «Fortsett med trukne kort» og «Snu og velg».

## Nytt i v21

- Tre nye kortdesign, tegnet med kode (`decks.js`): Enkel (standard), Kreativ og Avansert (malte figurer i `decks-art.js`). Hvert har sin egen bakside. Store tall finnes fortsatt (Illustrert er fjernet).
- Idiot: egen serie kan gå forbi 5 med «Fritt opp til 5», snarvei som legger den lengste serien, «Din tur»/«Legg ut» på kantlinjen, og regler og navn kan endres midt i en runde.
- Idiot: snur du ett skjult kort til og det ikke er likt eller neste i serien, blir det liggende åpent til neste tur, og bunken tas ikke opp. Ett felles regelsjekk-punkt (`okSet`) for trykk, dra og snarvei. Fire like midt i en serie stikker ut bunken.
- Én felles meny med sider: Bytt spill, Regler (Idiot) / Spillvarianter (kabal), Utseende, Appinnstillinger, og for kabal Tidligere spill, Statistikk og Slik spiller du. Lukkeknappen er alltid synlig. «Spillere» inneholder bare spillere.
- Tidligere spill: de 200 siste kabalene kan spilles på nytt, med filter for vunnet/uløst.
- Automatisk fullføring når alle kortene fra kortstokken er spilt og alle på bordet er snudd.
- Idiot, bytterunden: kortet du drar avgjør hvor det slippes (ikke fingeren), og målet lyser blått. Zoom: knip med to fingre, ikke dobbelttrykk.
- Vanskelighetsgrader i kabal: `spill/kabal-nivaa.js` har rundt 1240 ferdig løste spill i fem grupper etter hvor få trekk de kan løses på (`tools/niva/lv.c` finner løsningene, `make.js` lager filen). Tallet er den korteste løsningen som ble funnet, ikke nødvendigvis den korteste som finnes.
- Maskinen i Idiot og Olsen har tre nivåer: Lett, Vanlig og Vanskelig. Vanskelig (`spill/idiot-ai.js` og `spill/olsen-ai.js`) prøvespiller valgene på tilfeldige kortfordelinger og bruker bare kort som alle har sett.

## Spill sammen på nett (fra utgave 55)
Menyen har «Spill sammen på nett». Én enhet starter et bord og får en kode på fire bokstaver; de andre blir med ved å skrive koden. Verten velger spill og starter som vanlig, og gjestene får hver sin plass. Plasser som ikke er tatt, spilles av maskiner hos verten.
Slik virker det (`felles/nett.js`): det finnes ingen tjener som holder stillingen. Den som har tur, gjør trekket på sin egen enhet, og den nye stillingen (den samme som spillet lagrer) sendes via verten til alle. Verten kjører maskinene og starter rundene. På hver enhet er de andres plasser merket `fjern` og bordet snudd så en selv sitter nederst; poeng følger plassen hos verten (`Spill.sete`).
Koblingen er direkte mellom enhetene (WebRTC) med biblioteket PeerJS (`felles/peerjs.min.js`, MIT). For å finne hverandre brukes den åpne formidlingstjenesten til PeerJS. Det er ingen reléserver, så noen nett (enkelte mobilnett og gjestenett) slipper ikke forbindelsen gjennom.
Gjelder Casino, Gin rummy, Take it, Tress og flush (via `felles/bordmotor.js`) og Olsen. Idiot er også med: byttingen før start gjør alle samtidig, så der sender hver enhet bare sine egne kort (`nettEgen`), og verten setter dem inn. Likt laveste kort avgjøres med trekning på nett, uten avstemning. Det en spiller gjør utenom tur (si «Olsen!») sendes som en egen melding til verten (`nett.gjor` → `nettGjor`). Et spill kobles på ved å ha `nettInn(d, nySlutt)` og la `aktiv()` se bort fra spillere som er `fjern`.
Test: to nettlesere mot en lokal megler (`npx peerjs --port 9310`, og `localStorage['kort-megler'] = {"host":"127.0.0.1","port":9310,"path":"/","secure":false}`).
