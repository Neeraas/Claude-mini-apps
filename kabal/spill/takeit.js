// Take it: sju runder med tress og serier, der de andre kan be om kortet i kastebunken. Bordet og turene ligger i felles/kontrakt.js,
// reglene i felles/kontrakt-regler.js. Her er det som er særegent: rundene, poengene, innstillingene og hjelpeteksten.
(function () {
  'use strict';
  const S = window.Spill, R = S.KontraktRegler;
  const RUNDER = [
    { kort: 7, krav: { tress: 2 } }, { kort: 8, krav: { tress: 1, serie: 1 } }, { kort: 9, krav: { serie: 2 } }, { kort: 10, krav: { tress: 3 } },
    { kort: 11, krav: { tress: 2, serie: 1 } }, { kort: 12, krav: { tress: 1, serie: 2 } }, { kort: 13, krav: { tress: 3, serie: 1 }, alt: true }];
  const rad = (n, k, t) => '<tr><td>' + n + '</td><td>' + k + '</td><td>' + t + '</td></tr>';
  S.kontrakt({
    id: 'takeit', navn: 'Take it', om: 'Sju runder med tress og serier, 2–4 spillere', kort: '7-1', key: 'takeit-v1', spillere: [2, 4],
    kjop: 'rop', ropOrd: 'Take it', runder: RUNDER,
    poeng: id => R.erJoker(id) ? 50 : R.rank(id) === 1 ? 20 : R.rank(id) >= 8 ? 10 : 5,
    innst: [
      { k: 'nJoker', t: 'Hvor mange jokere er med?', valg: [[4, '4 jokere'], [6, '6 jokere']], std: 4 },
      { k: 'nye', h: 'Etter at du har lagt ned', t: 'Legge ned nye grupper', s: 'Når du har lagt ned det runden krever, kan du også legge ned nye tress og serier av kortene på hånden. Er dette av, kan du bare legge kort på gruppene som alt ligger på bordet.', std: false },
      { k: 'bytt', h: 'Jokere på bordet', t: 'Bytte ut joker', s: 'Når du har lagt ned, kan du bytte en joker på bordet mot kortet den står for. Jokeren får du på hånden.', std: true },
      { k: 'vent', t: 'Hvor lenge venter spillet på at du sier «Take it»?', s: 'Gjelder når du blir spurt om du vil ha kortet i kastebunken.', valg: [[5, '5 s'], [8, '8 s'], [15, '15 s'], [0, 'Til jeg svarer']], std: 8 },
      { k: 'maksRop', t: 'Hvor mange kort kan hver spiller få med «Take it» i en runde?', valg: [[0, 'Ingen grense'], [3, 'Høyst tre']], std: 0 }],
    hjelp: '<h3>Slik spiller du Take it</h3>'
      + '<p><b>Mål:</b> spillet går over sju runder. I hver runde gjelder det å bli kvitt alle kortene på hånden. Kortene du sitter igjen med når en annen blir ferdig, gir deg straffepoeng. Den som har færrest poeng etter sju runder, vinner.</p>'
      + '<p><b>Kortene:</b> dere spiller med to kortstokker og jokere. Alle kort finnes derfor to ganger.</p>'
      + '<p><b>Tress:</b> minst tre kort med samme verdi, for eksempel tre 7-ere eller fire damer. Fargen har ingenting å si.</p>'
      + '<p><b>Serie:</b> minst fire kort på rad i samme farge, for eksempel hjerter 4, 5, 6 og 7. Esset kan ligge nederst (ess, 2, 3, 4) eller øverst (knekt, dame, konge, ess), men ikke midt i.</p>'
      + '<p><b>Joker:</b> en joker kan stå for hvilket kort som helst. Spar 5, joker, spar 7 og spar 8 er en serie der jokeren er spar 6. To konger og en joker er en tress. I hver tress og hver serie må minst to av kortene være vanlige kort.</p>'
      + '<p><b>Rundene:</b> hver runde har en kontrakt. Den sier hva du må ha for å kunne legge kort på bordet.</p>'
      + '<table class="stats ktrt"><tbody><tr><th>Runde</th><th>Kort</th><th>Dette må legges ned</th></tr>'
      + rad(1, 7, '2 tress') + rad(2, 8, '1 tress og 1 serie') + rad(3, 9, '2 serier') + rad(4, 10, '3 tress') + rad(5, 11, '2 tress og 1 serie') + rad(6, 12, '1 tress og 2 serier') + rad(7, 13, '3 tress og 1 serie, med alle kortene på en gang')
      + '</tbody></table>'
      + '<p><b>På din tur</b> gjør du dette, i denne rekkefølgen: Først tar du ett kort, enten det øverste i stokken eller det øverste i kastebunken. Så kan du legge ned, hvis du har det kontrakten krever. Til slutt kaster du ett kort i kastebunken.</p>'
      + '<p><b>«Take it»:</b> når en annen har tur, og du ikke har lagt ned ennå, kan du si «Take it» hvis du vil ha det øverste kortet i kastebunken. Den som har tur, bestemmer. Enten tar den som har tur kortet selv, og da er det kortet som trekkes i den turen. Eller så får du kortet. Da må du også ta et straffekort fra stokken, så du får to nye kort, og den som har tur, trekker fra stokken. Vil flere ha kortet, går det til den som sitter nærmest etter den som har tur. Du kan ikke be om et kort du nettopp har kastet selv.</p>'
      + '<p><b>Å legge ned:</b> har du det kontrakten krever, kan du legge det åpent på bordet. Du må legge ned hele kontrakten på en gang, verken mer eller mindre. Det er lov å vente.</p>'
      + '<p><b>Å legge på:</b> når du har lagt ned, kan du i samme tur og i alle turer etterpå legge enkeltkort på det som ligger på bordet, både hos deg selv og hos de andre. En 7-er kan legges på en tress med 7-ere, og hjerter 8 på en serie som slutter på hjerter 7.</p>'
      + '<p><b>Nye grupper:</b> når du har lagt ned det runden krever, kan du også legge ned en ny tress eller serie av kortene du har på hånden: velg kortene og trykk «Legg ned». Det er av når du starter, slik det er vanlig i dette spillet, og kan slås på under Regler.</p>'
      + '<p><b>Å bytte ut en joker:</b> ligger det en joker på bordet, og du har kortet den står for, kan du legge kortet ditt der og ta jokeren på hånden. Du må ha lagt ned først. Dette kan slås av under Regler i menyen.</p>'
      + '<p><b>Siste runde:</b> i runde sju må alle kortene på hånden være med når du legger ned. Da er du ferdig med en gang, uten å kaste.</p>'
      + '<p><b>Runden slutter</b> med en gang en spiller ikke har flere kort. De andre får straffepoeng for kortene de har igjen: 2 til 7 gir 5 poeng, 8 til konge gir 10, ess gir 20 og joker gir 50.</p>'
      + '<p><b>Hvem vinner:</b> den som har færrest poeng til sammen etter sju runder.</p>'
      + '<p><b>Slik gjør du det:</b> trykk på stokken eller kastebunken for å ta et kort. Når du kan legge ned, kommer knappen «Legg ned». Appen løfter opp kortene den foreslår, og du trykker «Legg ned» en gang til for å godta. Vil du velge kortene selv, trykker du på dem og så på «Legg ned valgte». For å legge på trykker du på kortet og så på gruppen på bordet, eller du drar kortet dit. For å kaste trykker du på kortet og så på «Kast» eller på kastebunken. Når en annen skal trekke og du kan be om kortet, får du knappene «Take it» og «Nei takk». Under Regler velger du hvor lenge spillet venter på svaret ditt.</p>'
  });
})();
