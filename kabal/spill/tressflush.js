// Tress og flush: fem runder med ti kort, der du kan ta opptil tre kort fra kastebunken. Bordet og turene ligger i felles/kontrakt.js,
// reglene i felles/kontrakt-regler.js. Her er det som er særegent: rundene, poengene, innstillingene og hjelpeteksten.
(function () {
  'use strict';
  const S = window.Spill, R = S.KontraktRegler;
  const RUNDER = [
    { kort: 10, krav: { tress: 2 } }, { kort: 10, krav: { tress: 1, flush: 1 } }, { kort: 10, krav: { flush: 2 } }, { kort: 10, krav: { tress: 3 } },
    { kort: 10, krav: { tress: 2, flush: 1 }, alt: true }];
  const rad = (n, t) => '<tr><td>' + n + '</td><td>' + t + '</td></tr>';
  S.kontrakt({
    id: 'tressflush', navn: 'Tress og flush', om: 'Fem runder med tress og flush, 2–4 spillere', kort: '12-2', key: 'tressflush-v1', spillere: [2, 4],
    kjop: 'bunke', maksBunke: 3, runder: RUNDER,
    poeng: id => R.erJoker(id) ? 20 : R.rank(id) === 1 || R.rank(id) >= 11 ? 10 : R.rank(id),
    innst: [
      { k: 'nJoker', t: 'Hvor mange jokere er med?', valg: [[4, '4 jokere'], [6, '6 jokere']], std: 4 },
      { k: 'nye', h: 'Etter at du har lagt ned', t: 'Legge ned nye grupper', s: 'Når du har lagt ned det runden krever, kan du også legge ned nye tress og flush av kortene på hånden. Er dette av, kan du bare legge kort på gruppene som alt ligger på bordet.', std: true },
      { k: 'bytt', h: 'Jokere på bordet', t: 'Bytte ut joker', s: 'Når du har lagt ned, kan du bytte en joker på bordet mot et kort som passer der. Jokeren får du på hånden.', std: true }],
    hjelp: '<h3>Slik spiller du Tress og flush</h3>'
      + '<p><b>Mål:</b> spillet går over fem runder. I hver runde gjelder det å bli kvitt alle kortene på hånden. Kortene du sitter igjen med når en annen blir ferdig, gir deg straffepoeng. Den som har færrest poeng etter fem runder, vinner.</p>'
      + '<p><b>Kortene:</b> dere spiller med to kortstokker og jokere, og alle får ti kort i hver runde. Alle kort finnes to ganger.</p>'
      + '<p><b>Tress:</b> minst tre kort med samme verdi, for eksempel tre 7-ere eller fire damer. Fargen har ingenting å si.</p>'
      + '<p><b>Flush:</b> minst fire kort i samme farge, for eksempel hjerter 2, 6, 9 og dame. Verdiene har ingenting å si, og to helt like kort kan godt være med.</p>'
      + '<p><b>Joker:</b> en joker kan stå for hvilket kort som helst. To konger og en joker er en tress, og tre spar og en joker er en flush. I hver tress og hver flush må minst to av kortene være vanlige kort.</p>'
      + '<p><b>Rundene:</b> hver runde har en kontrakt. Den sier hva du må ha for å kunne legge kort på bordet.</p>'
      + '<table class="stats ktrt"><tbody><tr><th>Runde</th><th>Dette må legges ned</th></tr>'
      + rad(1, '2 tress') + rad(2, '1 tress og 1 flush') + rad(3, '2 flush') + rad(4, '3 tress') + rad(5, '2 tress og 1 flush, med alle kortene på en gang')
      + '</tbody></table>'
      + '<p><b>På din tur</b> gjør du dette, i denne rekkefølgen: Først tar du kort, fra stokken eller fra kastebunken. Så kan du legge ned, hvis du har det kontrakten krever. Til slutt kaster du ett kort i kastebunken.</p>'
      + '<p><b>Å ta fra kastebunken:</b> de tre øverste kortene i kastebunken ligger i vifte, så du ser dem. I stedet for å trekke ett kort fra stokken kan du ta det øverste, de to øverste eller de tre øverste. Men for hvert kort du tar mer enn ett, må du også trekke ett kort fra stokken. Tar du to fra bunken, trekker du ett fra stokken i tillegg og får tre nye kort. Tar du tre, trekker du to i tillegg og får fem nye kort. Du kaster uansett bare ett kort.</p>'
      + '<p><b>Å legge ned:</b> har du det kontrakten krever, kan du legge det åpent på bordet. Du må legge ned hele kontrakten på en gang, verken mer eller mindre. Det er lov å vente.</p>'
      + '<p><b>Å legge på:</b> når du har lagt ned, kan du i samme tur og i alle turer etterpå legge enkeltkort på det som ligger på bordet, både hos deg selv og hos de andre. En 7-er kan legges på en tress med 7-ere, og en hvilken som helst hjerter på en flush i hjerter.</p>'
      + '<p><b>Nye grupper:</b> når du har lagt ned det runden krever, kan du også legge ned en ny tress eller flush av kortene du har på hånden: velg kortene og trykk «Legg ned». Det er på når du starter, og kan slås av under Regler.</p>'
      + '<p><b>Å bytte ut en joker:</b> ligger det en joker i en tress eller flush på bordet, og du har et kort som passer der, kan du legge kortet ditt der og ta jokeren på hånden. Du må ha lagt ned først. Dette kan slås av under Regler i menyen.</p>'
      + '<p><b>Siste runde:</b> i runde fem må alle kortene på hånden være med når du legger ned. Da er du ferdig med en gang, uten å kaste.</p>'
      + '<p><b>Runden slutter</b> med en gang en spiller ikke har flere kort. De andre får straffepoeng for kortene de har igjen: joker gir 20 poeng, ess, knekt, dame og konge gir 10, og de andre kortene gir det tallet de viser.</p>'
      + '<p><b>Hvem vinner:</b> den som har færrest poeng til sammen etter fem runder.</p>'
      + '<p><b>Slik gjør du det:</b> trykk på stokken for å trekke ett kort. Trykk på kastebunken for å ta kort derfra. Da får du knappene «Ta 1», «Ta 2» og «Ta 3». Når du kan legge ned, kommer knappen «Legg ned». Appen løfter opp kortene den foreslår, og du trykker «Legg ned» en gang til for å godta. Vil du velge kortene selv, trykker du på dem og så på «Legg ned valgte». For å legge på trykker du på kortet og så på gruppen på bordet, eller du drar kortet dit. For å kaste trykker du på kortet og så på «Kast» eller på kastebunken.</p>'
  });
})();
