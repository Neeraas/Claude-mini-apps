// Take it: seks runder med tress og serier, der de andre kan kjøpe kortet i kastebunken. Bordet og turene ligger i felles/kontrakt.js,
// reglene i felles/kontrakt-regler.js. Her er det som er særegent: rundene, poengene, innstillingene og hjelpeteksten.
(function () {
  'use strict';
  const S = window.Spill, R = S.KontraktRegler;
  // Alle får ti kort i hver runde. I siste runde kan ingen kjøpe, og den første som legger ned, vinner runden.
  const RUNDER = [
    { kort: 10, krav: { tress: 2 } }, { kort: 10, krav: { tress: 1, serie: 1 } }, { kort: 10, krav: { serie: 2 } }, { kort: 10, krav: { tress: 3 } },
    { kort: 10, krav: { tress: 2, serie: 1 } }, { kort: 10, krav: { tress: 1, serie: 2 }, ingenKjop: true, forstUt: true }];
  const rad = (n, t) => '<tr><td>' + n + '</td><td>' + t + '</td></tr>';
  S.kontrakt({
    id: 'takeit', navn: 'Take it', om: 'Seks runder med tress og serier, 3–4 spillere', kort: '7-1', key: 'takeit-v1', spillere: [3, 4],
    kjop: 'rop', ropOrd: 'Take it', runder: RUNDER, maksRop: 2, kjopEtterForste: true, nedeIkkeBunke: true, ikkeKastUt: true, sorter: true,
    poeng: id => R.erJoker(id) ? 50 : R.rank(id) === 1 ? 20 : R.rank(id) >= 8 ? 10 : 5,
    innst: [
      { k: 'nJoker', t: 'Hvor mange jokere er med?', valg: [[4, '4 jokere'], [6, '6 jokere']], std: 4 },
      { k: 'nye', h: 'Etter at du har lagt ned', t: 'Legge ned nye grupper', s: 'Når du har lagt ned det runden krever, kan du også legge ned nye tress og serier av kortene på hånden. Er dette av, kan du bare legge kort på gruppene som alt ligger på bordet.', std: false },
      { k: 'vent', t: 'Hvor lenge venter spillet på at du sier «Take it»?', s: 'Gjelder når du blir spurt om du vil kjøpe kortet i kastebunken.', valg: [[5, '5 s'], [8, '8 s'], [15, '15 s'], [0, 'Til jeg svarer']], std: 8 }],
    hjelp: '<h3>Slik spiller du Take it</h3>'
      + '<p><b>Mål:</b> spillet går over seks runder. I hver runde gjelder det å bli kvitt alle kortene på hånden. Kortene du sitter igjen med når en annen blir ferdig, gir deg straffepoeng. Den som har færrest poeng etter seks runder, vinner.</p>'
      + '<p><b>Spillere og kort:</b> dere er tre eller fire. Er dere færre enn tre mennesker, spiller maskiner på resten av plassene. Dere spiller med to kortstokker og jokere, så alle kort finnes to ganger. Alle får ti kort i hver runde.</p>'
      + '<p><b>Tress:</b> minst tre kort med samme verdi, for eksempel tre 7-ere eller fire damer. Fargen har ingenting å si.</p>'
      + '<p><b>Serie:</b> minst fire kort på rad i samme farge, for eksempel hjerter 4, 5, 6 og 7. Esset kan ligge nederst (ess, 2, 3, 4) eller øverst (knekt, dame, konge, ess), men ikke midt i.</p>'
      + '<p><b>Joker:</b> en joker kan stå for hvilket kort som helst. I hver tress og hver serie må minst to av kortene være vanlige kort. En joker som ligger på bordet, blir liggende. Den kan ikke byttes ut med et annet kort.</p>'
      + '<p><b>Rundene:</b> hver runde har en kontrakt. Den sier hva du må ha for å kunne legge kort på bordet.</p>'
      + '<table class="stats ktrt"><tbody><tr><th>Runde</th><th>Dette må legges ned</th></tr>'
      + rad(1, '2 tress') + rad(2, '1 tress og 1 serie') + rad(3, '2 serier') + rad(4, '3 tress') + rad(5, '2 tress og 1 serie') + rad(6, '1 tress og 2 serier. Ingen kjøp. Den første som legger ned, vinner runden')
      + '</tbody></table>'
      + '<p><b>På din tur</b> gjør du dette, i denne rekkefølgen: Først tar du ett kort, enten det øverste i stokken eller det øverste i kastebunken. Så kan du legge ned, hvis du har det kontrakten krever. Til slutt kaster du ett kort i kastebunken.</p>'
      + '<p><b>Å kjøpe («Take it»):</b> når en annen har tur, og du ikke har lagt ned ennå, kan du kjøpe det øverste kortet i kastebunken ved å si «Take it». Da får du også et straffekort fra stokken, så du får to nye kort. Har den som har tur, ikke lagt ned, bestemmer den: enten tar den kortet selv, og da er det kortet som trekkes i den turen, eller så får du det. Vil flere kjøpe, går kortet til den som sitter nærmest etter den som har tur. Du kan ikke kjøpe et kort du nettopp har kastet selv.</p>'
      + '<p><b>Grenser for kjøp:</b> du kan kjøpe høyst to ganger i hver runde. Ingen kan kjøpe før alle har hatt én tur i runden. I sjette og siste runde kan ingen kjøpe.</p>'
      + '<p><b>Å legge ned:</b> har du det kontrakten krever, kan du legge det åpent på bordet. Du må legge ned hele kontrakten på en gang, verken mer eller mindre. Det er lov å vente.</p>'
      + '<p><b>Når du har lagt ned</b> kan du ikke lenger ta kort fra kastebunken. Du trekker fra stokken. Da kan du heller ikke nekte andre å kjøpe kortet når det er din tur: den som sier «Take it», får det.</p>'
      + '<p><b>Å legge på:</b> når du har lagt ned, kan du i samme tur og i alle turer etterpå legge enkeltkort på det som ligger på bordet, både hos deg selv og hos de andre. En 7-er kan legges på en tress med 7-ere, og hjerter 8 på en serie som slutter på hjerter 7.</p>'
      + '<p><b>Å gå ut:</b> du kan ikke avslutte med å kaste. Det siste kortet ditt må legges på en tress eller serie som ligger på bordet. Har du ett kort igjen som ikke passer, beholder du det og sender turen videre uten å kaste.</p>'
      + '<p><b>Siste runde:</b> i runde seks trengs alle de elleve kortene (de ti du fikk, og det du trekker) til 1 tress og 2 serier. Den første som legger ned, vinner runden.</p>'
      + '<p><b>Nye grupper:</b> under Regler kan dere slå på at den som har lagt ned, også kan legge ned nye tress og serier. Det er av når du starter.</p>'
      + '<p><b>Runden slutter</b> med en gang en spiller ikke har flere kort. De andre får straffepoeng for kortene de har igjen: 2 til 7 gir 5 poeng, 8 til konge gir 10, ess gir 20 og joker gir 50.</p>'
      + '<p><b>Hvem vinner:</b> den som har færrest poeng til sammen etter seks runder.</p>'
      + '<p><b>Å sortere hånden:</b> «Sorter» ordner kortene, annethvert trykk etter verdi (for tress) og etter farge (for serier). Du kan også dra et kort til en annen plass på hånden når det er din tur. Da blir kortene stående slik du setter dem, og nye kort kommer bakerst.</p>'
      + '<p><b>Slik gjør du det:</b> trykk på stokken eller kastebunken for å ta et kort. Når du kan legge ned, kommer knappen «Legg ned». Appen løfter opp kortene den foreslår, og du trykker «Legg ned» en gang til for å godta. Vil du velge kortene selv, trykker du på dem og så på «Legg ned valgte». For å legge på trykker du på kortet og så på gruppen på bordet, eller du drar kortet dit. For å kaste trykker du på kortet og så på «Kast» eller på kastebunken. Når en annen skal trekke og du kan kjøpe kortet, får du knappene «Take it» og «Nei takk». Under Regler velger du hvor lenge spillet venter på svaret ditt.</p>'
  });
})();
