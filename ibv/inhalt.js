/* Alle Lerninhalte. Markierung: **fett**, "- " Liste, "1. " Schritte, "> " Merksatz, "= " Rechnung, "| a | b |" Tabelle */
(function (g) {
  const E = g.E, { Z, W, T } = E, I = {};

  /* ---------- Themen und Bausteine ---------- */
  I.TH = {
    basis: { t: 'Grundlagen' }, vorrat: { t: 'Vorräte', seite: 'a' }, ford: { t: 'Forderungen', seite: 'a' },
    kap: { t: 'Kapitalerhöhung', seite: 'p' }, erg: { t: 'Ergebnisverwendung', seite: 'p' }, verb: { t: 'Verbindlichkeiten', seite: 'p' } };
  I.SK = {
    netto: { t: 'Brutto in netto', th: 'basis', g: 'netto' },
    oe: { t: 'Ø-Wert-Tabelle', th: 'vorrat', g: 'vorratL' }, v5: { t: 'Die 5 Schritte', th: 'vorrat', g: 'vorrat' }, vb: { t: 'Verbrauch und Veränderung', th: 'vorrat', g: 'vorrat' },
    kurs: { t: 'Währung umrechnen', th: 'ford', g: 'fo' }, rlz: { t: 'Restlaufzeit', th: 'ford', g: 'fo' }, fo: { t: 'Forderung bewerten', th: 'ford', g: 'fo' },
    vk: { t: 'Schulden bewerten', th: 'verb', g: 'vk' }, ifrs: { t: 'IFRS', th: 'verb', g: 'vk' },
    kv: { t: 'Kapitalerhöhung vorwärts', th: 'kap', g: 'kapv' }, kr: { t: 'Kapitalerhöhung rückwärts', th: 'kap', g: 'kapr' }, bf: { t: 'Beteiligungsfinanzierung', th: 'kap', g: 'kapr' },
    p150: { t: '§ 150 AktG', th: 'erg', g: 'ruecklage' }, p58: { t: '§ 58 AktG', th: 'erg', g: 'ruecklage' }, dv: { t: 'Bilanzgewinn und Dividende', th: 'erg', g: 'erg' }, ek: { t: 'Eigenkapital zeigen', th: 'erg', g: 'erg' }, jr: { t: 'Jahresüberschuss rückwärts', th: 'erg', g: 'juer' },
    satz: { t: 'Begründungen schreiben', th: 'basis', g: 'satz' } };

  /* ---------- Sätze für die Begründung ---------- */
  I.SAETZE = {
    S1: { th: 'vorrat', w: 'Vorräte: Der Wert ist gesunken (RW > bW)', s: 'Es gilt das strenge Niederstwertprinzip (§ 253 Abs. 4 HGB). Der niedrigere Wert muss angesetzt werden. Die Dauer der Wertminderung ist egal.', p: ['strenges Niederstwertprinzip', 'niedrigerer Wert muss angesetzt werden', 'Dauer egal'] },
    S2: { th: 'vorrat', w: 'Vorräte: Der Wert ist gestiegen (RW < bW)', s: 'Es gilt das Anschaffungswertprinzip (§ 253 Abs. 1 HGB). Die Anschaffungskosten sind die Obergrenze. Nicht realisierte Gewinne dürfen nicht ausgewiesen werden.', p: ['Anschaffungswertprinzip', 'Anschaffungskosten sind die Obergrenze', 'Gewinn nicht realisiert'] },
    F1: { th: 'ford', w: 'Forderung sinkt (Kursverlust)', s: 'Es gilt das strenge Niederstwertprinzip. Der nicht realisierte Verlust muss erfasst werden. Die Restlaufzeit ist egal.', p: ['strenges Niederstwertprinzip', 'Verlust muss erfasst werden', 'Restlaufzeit egal'] },
    F2: { th: 'ford', w: 'Forderung steigt, Restlaufzeit bis 1 Jahr', s: 'Nach § 256a HGB muss der nicht realisierte Gewinn erfasst werden. Die Anschaffungskosten sind hier nicht die Obergrenze.', p: ['§ 256a HGB', 'Gewinn muss erfasst werden', 'Anschaffungskosten nicht die Obergrenze'] },
    F3: { th: 'ford', w: 'Forderung steigt, Restlaufzeit über 1 Jahr', s: 'Es gilt das Anschaffungswertprinzip. Der nicht realisierte Gewinn darf nicht erfasst werden.', p: ['Anschaffungswertprinzip', 'Gewinn darf nicht erfasst werden'] },
    V1: { th: 'verb', w: 'Verbindlichkeit steigt (Kursverlust)', s: 'Es gilt das Höchstwertprinzip. Der nicht realisierte Verlust muss erfasst werden. Die Restlaufzeit ist egal.', p: ['Höchstwertprinzip', 'Verlust muss erfasst werden', 'Restlaufzeit egal'] },
    V2: { th: 'verb', w: 'Verbindlichkeit sinkt, Restlaufzeit bis 1 Jahr', s: 'Nach § 256a HGB muss der nicht realisierte Gewinn erfasst werden. Das Vorsichtsprinzip wird hier durchbrochen.', p: ['§ 256a HGB', 'Gewinn muss erfasst werden', 'Vorsichtsprinzip durchbrochen'] },
    V3: { th: 'verb', w: 'Verbindlichkeit sinkt, Restlaufzeit über 1 Jahr', s: 'Es gilt das Höchstwertprinzip. Der höhere Wert bleibt. Der nicht realisierte Gewinn darf nicht erfasst werden.', p: ['Höchstwertprinzip', 'höherer Wert bleibt', 'Gewinn darf nicht erfasst werden'] },
    I1: { th: 'verb', w: 'Bewertung nach IFRS', s: 'Nach IFRS gilt immer der Stichtagskurs. Auch nicht realisierte Gewinne werden erfasst.', p: ['immer der Stichtagskurs', 'auch nicht realisierte Gewinne'] },
    I2: { th: 'verb', w: 'HGB oder IFRS? Die AG will wenig Gewinn zeigen. Es gibt einen Kursgewinn, Restlaufzeit über 1 Jahr.', s: 'Nach HGB darf der Kursgewinn nicht erfasst werden. Nach IFRS muss er erfasst werden. Deshalb ist HGB hier besser. Der Gewinn bleibt niedriger.', p: ['HGB: Gewinn nicht erfassen', 'IFRS: Gewinn erfassen', 'Entscheidung: HGB'] },
    I3: { th: 'verb', w: 'Erläutere den Unterschied zwischen HGB und IFRS.', s: 'HGB schützt die Gläubiger. Es gilt das Vorsichtsprinzip. Nicht realisierte Gewinne werden nur bei einer Restlaufzeit bis 1 Jahr erfasst. IFRS informiert die Investoren. Es gilt immer der aktuelle Wert. Auch nicht realisierte Gewinne werden erfasst.', p: ['HGB: Gläubiger schützen, Vorsichtsprinzip', 'HGB: Gewinn nur bei Restlaufzeit bis 1 Jahr erfassen', 'IFRS: Investoren informieren, immer der Stichtagswert'] },
    R1: { th: 'erg', w: '§ 150 AktG: Die 10 % sind schon erreicht', s: 'Kapitalrücklage und gesetzliche Rücklage erreichen zusammen 10 % des Grundkapitals. Es ist keine Einstellung nötig.', p: ['Kapitalrücklage + gesetzliche Rücklage', '10 % des Grundkapitals erreicht', 'keine Einstellung nötig'] },
    B1: { th: 'kap', w: 'Welche Finanzierungsart ist eine Kapitalerhöhung?', s: 'Es ist eine Beteiligungsfinanzierung. Sie ist Außenfinanzierung, weil das Geld von außen kommt. Sie ist Eigenfinanzierung, weil das Eigenkapital steigt.', p: ['Beteiligungsfinanzierung', 'Außenfinanzierung: Geld von außen', 'Eigenfinanzierung: Eigenkapital steigt'] },
    B2: { th: 'kap', w: 'Neue Aktien statt Kredit: Nenne zwei Vorteile und einen Nachteil.', s: 'Es gibt keine festen Zinsen und keine Rückzahlung. Das schont die Liquidität. Das Eigenkapital steigt. Deshalb geben Banken leichter Kredit. Ein Nachteil ist: Neue Aktionäre stimmen mit.', p: ['keine Zinsen oder keine Rückzahlung: schont die Liquidität', 'mehr Eigenkapital: bessere Kreditwürdigkeit', 'Nachteil: neue Aktionäre stimmen mit'] } };

  /* ---------- Nachschlagen ---------- */
  I.ZETTEL = [
    { id: 'basis', t: 'Grundlagen', md: `**Bilanz** = Tabelle vom 31.12. Links steht, was die Firma hat (Aktiva). Rechts steht, woher das Geld kommt (Passiva).

> Vorsichtsprinzip: Verluste zeigst du sofort. Gewinne zeigst du erst, wenn sie sicher sind.

= Netto = brutto : 1,19

| Wort | Bedeutung |
| Bilanzstichtag | Tag der Bilanz, meistens der 31.12. |
| Umlaufvermögen (UV) | Dinge, die schnell wechseln, z. B. Rohstoffe |
| Anlagevermögen (AV) | Dinge, die lange bleiben, z. B. Maschinen |
| Eigenkapital (EK) | Geld, das den Eigentümern gehört |
| Fremdkapital (FK) | Schulden der Firma |
| Rückstellung | Schuld, deren Höhe noch unsicher ist (Fremdkapital) |
| Gläubiger | Hat der Firma Geld geliehen und will es zurück |
| Liquidität | Die Firma kann ihre Rechnungen bezahlen |
| Rohstoff | Hauptmaterial, z. B. Aluminium |
| Hilfsstoff | Kleines Zusatzmaterial, z. B. Schrauben |
| Betriebsstoff | Hilft nur der Maschine, z. B. Schmieröl |
| Bilanzansatz (BA) | Wert, der in der Bilanz steht |
| Inventur | Die Firma zählt am 31.12. ihr Lager |
| Anschaffungskosten | So viel hat die Firma für die Ware bezahlt |
| Umsatzsteuer | Kommt beim Kauf dazu, meist 19 % |
| Aufwand | Macht den Gewinn kleiner |
| Ertrag | Macht den Gewinn größer |
| Gewinnausweis | Der Gewinn, den die Firma zeigt |
| Tsd. | Tausend, also 3 Nullen |
| Mio. | Million, also 6 Nullen |
| HGB | Handelsgesetzbuch, Regeln für die Bilanz |
| AktG | Aktiengesetz, Regeln für die AG |
| Grundkapital | So heißt das Gez. Kapital im Gesetz |` },
    { id: 'vorrat', t: 'Vorräte', md: `> Der niedrigere Wert gewinnt immer.

= Ø-Wert = Summe Wert : Summe Menge
= RW = Ø-Wert × Schlussbestand
= bW = Marktpreis × Schlussbestand
= Verbrauch in kg = Summe Menge − Schlussbestand
= Verbrauch in € = Summe Wert − BA
= Bestandsveränderung = BA − Anfangsbestand

Positiv heißt Mehrung. Negativ heißt Minderung.

| Vorgang | kg | € |
| Anfangsbestand | + | + |
| Einkauf | + | + |
| Rabatt, Nachlass, Skonto, Treuebonus | | − |
| Bezugskosten, z. B. Fracht (netto) | | + |
| Rücksendung | − | − |

**Die 5 Schritte**

1. Zuordnung: Rohstoffe gehören zum Umlaufvermögen.
2. Werte: RW und bW berechnen.
3. Fall: RW > bW ist eine Wertherabsetzung. RW < bW ist eine Werterhöhung.
4. Prinzip nennen und begründen.
5. BA mit Datum aufschreiben.

| Preis | Bedeutung |
| Listenpreis | Preis vor dem Rabatt |
| Einstandspreis | So viel zahlt die Firma für die Ware |
| Marktpreis | So viel kostet die Ware am 31.12. |
| Börsenpreis | Marktpreis an der Börse, rechne gleich |

**Typische Fallen**

- Bezugskosten sind oft brutto. Dann durch 1,19 teilen.
- Rücksendung nach Rabatt: Rechne mit dem Preis nach Rabatt.
- „Bezugskosten nicht gekürzt“: Sie bleiben voll in der Tabelle.
- „Bezugskosten anteilig gekürzt“: Den Anteil auch abziehen.
- Auf der Rechnung stehen auch Schrauben? Nimm nur den Rohstoff.
- Schlussbestand fehlt? Anfangsbestand ± Veränderung oder Summe Menge − Verbrauch.` },
    { id: 'fw', t: 'Fremdwährung', md: `= Euro = Fremdwährung : Kurs
= Kurs = Fremdwährung : Euro

| Wort | Bedeutung |
| Wechselkurs | So viel Fremdwährung gibt es für 1 € |
| Forderung | Ein Kunde schuldet dir Geld (Umlaufvermögen) |
| Verbindlichkeit | Du schuldest Geld (Fremdkapital) |
| Entstehungsbetrag | Wert am Rechnungstag (alter Wert) |
| Stichtagswert | Wert am 31.12. (neuer Wert) |
| Stichtagskurs | Kurs vom 31.12. |
| Restlaufzeit (RLZ) | Zeit vom 31.12. bis zum Zahltag |

> HGB: Fast immer gilt der Stichtagswert. Nur bei Kursgewinn und RLZ über 1 Jahr bleibt der Entstehungsbetrag.

> IFRS: Es gilt immer der Stichtagswert.

| Forderung | BA nach HGB | Prinzip |
| sinkt | Stichtagswert | strenges Niederstwertprinzip |
| steigt, bis 1 Jahr | Stichtagswert | § 256a HGB |
| steigt, über 1 Jahr | Entstehungsbetrag | Anschaffungswertprinzip |

| Verbindlichkeit | BA nach HGB | Prinzip |
| steigt | Stichtagswert | Höchstwertprinzip |
| sinkt, bis 1 Jahr | Stichtagswert | § 256a HGB |
| sinkt, über 1 Jahr | Entstehungsbetrag | Höchstwertprinzip |

**HGB und IFRS**

| Frage | HGB | IFRS |
| Ziel | Gläubiger schützen | Investoren informieren |
| Kursverlust | erfassen | erfassen |
| Kursgewinn, bis 1 Jahr | erfassen | erfassen |
| Kursgewinn, über 1 Jahr | nicht erfassen | erfassen |

**Starker Euro:** 1 € bringt mehr Dollar. Forderungen und Schulden in Dollar sinken.

**Typische Fallen**

- Verkauft die Firma? Dann ist es eine Forderung. Kauft sie? Dann ist es eine Verbindlichkeit.
- „Nach HGB und IFRS“ heißt: Schreib zwei Bilanzansätze auf.
- Ein Teil ist schon bezahlt? Bewerte nur den Rest.
- Nie mal rechnen, wenn der Kurs „1 € = …“ heißt.
- Die Restlaufzeit zählt ab 31.12., nicht ab dem Rechnungstag.
- Genau 1 Jahr zählt noch als „bis 1 Jahr“.
- Bei Schulden heißt es Höchstwertprinzip, nicht Niederstwertprinzip.` },
    { id: 'kap', t: 'Kapitalerhöhung', md: `= Agio = Ausgabekurs − Nennwert
= Alte Aktien = Gez. Kapital : Nennwert
= Junge Aktien = alte Aktien : alt × jung
= Gez. Kapital: + junge Aktien × Nennwert
= Kapitalrücklage: + junge Aktien × Agio
= Bank: + junge Aktien × Ausgabekurs

**Rückwärts**

= Junge Aktien = Zunahme Gez. Kapital : Nennwert
= Ausgabekurs = beide Zunahmen : junge Aktien

> Bezugsverhältnis 4:1 heißt immer alt : jung. Für 4 alte Aktien gibt es 1 junge.

**„Erhöhung um 20 %“:** Zunahme Gez. Kapital = 20 % × Gez. Kapital.

**Ordentliche Kapitalerhöhung:** Die AG verkauft neue Aktien. Im Text steht oft „ordentliche Kapitalerhöhung“.

**Beteiligungsfinanzierung** = Geld aus neuen Aktien. Das ist Außenfinanzierung und Eigenfinanzierung.

| Wort | Bedeutung |
| Außenfinanzierung | Das Geld kommt von außen |
| Innenfinanzierung | Das Geld kommt aus dem eigenen Gewinn |
| Eigenfinanzierung | Der Geldgeber ist Eigentümer |
| Fremdfinanzierung | Der Geldgeber ist Gläubiger, z. B. Kredit |

| Vorteile gegenüber Kredit | Nachteile |
| Keine festen Zinsen, keine Rückzahlung | Neue Aktionäre stimmen mit |
| Mehr Eigenkapital, Banken geben leichter Kredit | Die Dividende geht an mehr Aktien |
| | Zinsen senken die Steuer, Dividenden nicht |

| Ziel (Skript S. 71) | Bedeutung |
| Rentabilität | Das Geld bringt viel Gewinn |
| Unabhängigkeit | Fremde reden nicht mit |
| Liquidität | Die Firma kann ihre Rechnungen bezahlen |
| Sicherheit | Das Risiko ist klein |

**Typische Fallen**

- Ins Gez. Kapital kommt nur der Nennwert.
- Agio gibt es nur für die jungen Aktien.
- Gilt das Gez. Kapital schon nach der Erhöhung? Bei 5:2 sind alle Aktien 7 Teile.
- 18.000 Tsd. € sind 18.000.000 €.` },
    { id: 'erg', t: 'Ergebnisverwendung', md: `| Das Schema | |
| Jahresüberschuss (JÜ) | |
| + Gewinnvortrag oder − Verlustvortrag | |
| − Einstellung gesetzliche Rücklage | § 150 |
| − Einstellung andere Gewinnrücklagen | § 58 |
| = Bilanzgewinn | |
| − Dividende | |
| = Gewinnvortrag (neu) | |

**Gesetzliche Rücklage (§ 150 AktG)**

1. Grenze = 10 % vom Gez. Kapital
2. Vorhanden = Kapitalrücklage + gesetzliche Rücklage
3. Grenze erreicht? Dann 0.
4. Sonst 5 % × (JÜ − Verlustvortrag)
5. Nie mehr als die Lücke.

**Andere Gewinnrücklagen (§ 58 AktG)**

= höchstens 50 % × (JÜ − Verlustvortrag − Einstellung gesetzliche Rücklage)

> Ein Gewinnvortrag zählt bei § 150 und § 58 nicht mit.

**Dividende**

- Volle Cent: Bilanzgewinn : Aktien, abrunden, dann × Aktien.
- Ganze Prozent: Bilanzgewinn : Gez. Kapital × 100, abrunden.
- „6 % Dividende“: 6 % × Gez. Kapital.
- Junge Aktien nur zeitanteilig: Dividende × Monate : 12.
- „Voll dividendenberechtigt“: Junge Aktien bekommen so viel wie alte.

**Eigenkapital in drei Ständen**

| Stand | vor Verwen­dung | teil­weise | voll­ständig |
| Gez. Kapital, Kapitalrücklage | gleich | gleich | gleich |
| Rücklagen | alt | alt + Einstellung | alt + Einstellung |
| JÜ und Vortrag alt | da | weg | weg |
| Bilanzgewinn | | da | weg |
| Gewinnvortrag neu | | | da |

> Kontrolle: Summe vorher − Dividende = Summe nach vollständiger Verwendung.

Die Dividende ist dann eine kurzfristige Schuld.

**Jahresüberschuss rückwärts**

= JÜ = Bilanzgewinn + Einstellungen − Gewinnvortrag
= JÜ = Bilanzgewinn + Einstellungen + Verlustvortrag

**Noch zwei Wörter**

- **Offene Selbstfinanzierung** = JÜ − Dividende. So viel bleibt in der Firma.
- **Entnahme:** Geld kommt aus einer Rücklage zurück. So reicht es für die Dividende.` }];

  /* ---------- Kurze Fragen zum Wiederholen ---------- */
  const Q = (id, th, s, q, o, r, e) => ({ id, th, s, q, o, r, e });
  I.FRAGEN = [
    Q('b1', 'basis', 'v5', 'Was steht links in der Bilanz?', ['Was die Firma hat', 'Woher das Geld kommt', 'Der Gewinn vom Jahr'], 'Was die Firma hat', 'Links stehen die Aktiva: Maschinen, Vorräte, offene Rechnungen, Bank.'),
    Q('b2', 'basis', 'v5', 'Was sagt das Vorsichtsprinzip?', ['Verluste sofort zeigen, Gewinne erst, wenn sie sicher sind', 'Gewinne sofort zeigen, Verluste später', 'Immer den Mittelwert nehmen'], 'Verluste sofort zeigen, Gewinne erst, wenn sie sicher sind', 'Eine Firma rechnet sich lieber zu arm als zu reich.'),
    Q('b3', 'basis', 'netto', 'Fracht: 238 € brutto. Wie viel ist das netto?', ['200 €', '192,78 €', '283,22 €'], '200 €', '238 € : 1,19 = 200 €. Nicht 19 % abziehen.'),
    Q('b4', 'basis', 'netto', 'Bezugskosten: 595 € brutto. Was kommt in die Tabelle?', ['500 €', '595 €', '481,95 €'], '500 €', '595 € : 1,19 = 500 €.'),
    Q('v1', 'vorrat', 'oe', 'Du bekommst 10 % Rabatt. Was ändert sich in der Tabelle?', ['Nur der Wert in €', 'Nur die Menge in kg', 'Menge und Wert'], 'Nur der Wert in €', 'Die Ware ist noch da. Sie war nur billiger.'),
    Q('v2', 'vorrat', 'oe', 'Du schickst Ware zurück. Was ziehst du ab?', ['Menge und Wert', 'Nur den Wert', 'Nur die Menge'], 'Menge und Wert', 'Die Ware ist weg und du bekommst Geld zurück.'),
    Q('v3', 'vorrat', 'oe', 'Summe Wert 9.000 €, Summe Menge 3.000 kg. Wie hoch ist der Ø-Wert?', ['3,00 €/kg', '0,33 €/kg', '6.000 €/kg'], '3,00 €/kg', '9.000 € : 3.000 kg = 3 €/kg.'),
    Q('v4', 'vorrat', 'oe', 'Erst 20 % Rabatt, dann Rücksendung. Mit welchem Preis rechnest du bei der Rücksendung?', ['Preis nach Rabatt', 'Preis vor Rabatt', 'Marktpreis'], 'Preis nach Rabatt', 'Du hast die Ware nur zum günstigeren Preis bezahlt.'),
    Q('v5', 'vorrat', 'v5', 'RW 4.000 €, bW 3.700 €. Was ist der Bilanzansatz?', ['3.700 €', '4.000 €', '3.850 €'], '3.700 €', 'Der niedrigere Wert gewinnt.'),
    Q('v6', 'vorrat', 'v5', 'RW 4.000 €, bW 4.400 €. Welches Prinzip gilt?', ['Anschaffungswertprinzip', 'strenges Niederstwertprinzip', 'Höchstwertprinzip'], 'Anschaffungswertprinzip', 'Der Wert ist gestiegen. Die Anschaffungskosten sind die Obergrenze.'),
    Q('v7', 'vorrat', 'v5', 'Wie rechnest du den RW aus?', ['Ø-Wert × Schlussbestand', 'Marktpreis × Schlussbestand', 'Ø-Wert × Summe Menge'], 'Ø-Wert × Schlussbestand', 'RW ist der alte Wert vom Rest im Lager.'),
    Q('v8', 'vorrat', 'vb', 'Summe Menge 5.000 kg, Schlussbestand 600 kg. Wie viel wurde verbraucht?', ['4.400 kg', '5.600 kg', '600 kg'], '4.400 kg', 'Was nicht mehr da ist, wurde verbraucht: 5.000 − 600.'),
    Q('v9', 'vorrat', 'vb', 'Anfangsbestand 2.000 €, Bilanzansatz 3.500 €. Was ist passiert?', ['Mehrung um 1.500 €', 'Minderung um 1.500 €', 'Mehrung um 5.500 €'], 'Mehrung um 1.500 €', '3.500 − 2.000 = + 1.500 €. Positiv heißt Mehrung.'),
    Q('v10', 'vorrat', 'oe', 'Am 01.01. lagen 700 kg im Lager. Am 31.12. sind es 200 kg weniger. Wie hoch ist der Schlussbestand?', ['500 kg', '900 kg', '200 kg'], '500 kg', '700 − 200 = 500 kg.'),
    Q('v11', 'vorrat', 'oe', 'Auf der Rechnung stehen Stahl (Rohstoff) und Schrauben (Hilfsstoff). Bewertet wird Stahl. Was nimmst du?', ['Nur den Stahl', 'Beides', 'Den Rechnungsbetrag'], 'Nur den Stahl', 'Nur der gefragte Rohstoff kommt in die Tabelle.'),
    Q('v12', 'vorrat', 'oe', 'Schmieröl für die Maschine: Was ist das?', ['Betriebsstoff', 'Hilfsstoff', 'Rohstoff'], 'Betriebsstoff', 'Es steckt nicht im Produkt. Es hilft nur der Maschine.'),
    Q('k1', 'kap', 'kv', 'Nennwert 5 €, Ausgabekurs 12 €. Wie hoch ist das Agio?', ['7 €', '17 €', '12 €'], '7 €', 'Agio = Ausgabekurs − Nennwert.'),
    Q('k2', 'kap', 'kv', 'Wohin kommt das Agio?', ['Kapitalrücklage', 'Gezeichnetes Kapital', 'Gewinnrücklage'], 'Kapitalrücklage', 'Der Nennwert kommt ins Gez. Kapital, das Agio in die Kapitalrücklage.'),
    Q('k3', 'kap', 'kv', '600.000 alte Aktien, Verhältnis 3:1. Wie viele junge Aktien gibt es?', ['200.000', '1.800.000', '150.000'], '200.000', 'Für 3 alte gibt es 1 junge: 600.000 : 3.'),
    Q('k4', 'kap', 'kv', '100.000 junge Aktien, Nennwert 5 €, Kurs 8 €. Wie viel Geld kommt auf die Bank?', ['800.000 €', '500.000 €', '300.000 €'], '800.000 €', 'Junge Aktien × Ausgabekurs.'),
    Q('k5', 'kap', 'kr', 'Gez. Kapital + 2.000.000 €, Nennwert 10 €. Wie viele junge Aktien gab es?', ['200.000', '20.000.000', '2.000'], '200.000', '2.000.000 € : 10 € = 200.000.'),
    Q('k6', 'kap', 'bf', 'Kapitalerhöhung: Woher kommt das Geld?', ['Von außen: Außenfinanzierung', 'Aus dem Gewinn: Innenfinanzierung', 'Von der Bank: Fremdfinanzierung'], 'Von außen: Außenfinanzierung', 'Die Käufer der Aktien bringen neues Geld in die Firma.'),
    Q('k7', 'kap', 'bf', 'Warum ist die Kapitalerhöhung eine Eigenfinanzierung?', ['Weil das Eigenkapital steigt', 'Weil die AG sich selbst Geld leiht', 'Weil Zinsen anfallen'], 'Weil das Eigenkapital steigt', 'Die Geldgeber werden Eigentümer.'),
    Q('k8', 'kap', 'bf', 'Welcher Vorteil gegenüber einem Kredit stimmt?', ['Keine festen Zinsen, keine Rückzahlung', 'Die alten Aktionäre behalten allein die Kontrolle', 'Die Dividende senkt die Steuer'], 'Keine festen Zinsen, keine Rückzahlung', 'Das schont die Liquidität, also die Zahlungsfähigkeit.'),
    Q('k9', 'kap', 'kr', 'Was gehört nicht zum Eigenkapital?', ['Rückstellungen', 'Kapitalrücklage', 'Gewinnrücklagen'], 'Rückstellungen', 'Das sind Schulden, deren Höhe noch unsicher ist. Sie gehören zum Fremdkapital.'),
    Q('e1', 'erg', 'dv', 'Was ist der Bilanzgewinn?', ['Der Betrag, der verteilt werden kann', 'Der ganze Gewinn vom Jahr', 'Das Geld auf der Bank'], 'Der Betrag, der verteilt werden kann', 'Erst kommen die Rücklagen weg, dann bleibt der Bilanzgewinn.'),
    Q('e2', 'erg', 'dv', 'Bilanzgewinn je Aktie: 0,4789 €. Gefragt sind volle Cent. Wie hoch ist die Dividende?', ['0,47 €', '0,48 €', '0,40 €'], '0,47 €', 'Immer abrunden. Sonst reicht das Geld nicht.'),
    Q('e3', 'erg', 'dv', 'Bilanzgewinn je Aktie: 1,38 €. Gefragt sind volle 10 Cent. Wie hoch ist die Dividende?', ['1,30 €', '1,40 €', '1,38 €'], '1,30 €', 'Auf volle 10 Cent abrunden.'),
    Q('e4', 'erg', 'p150', 'Gez. Kapital 9.000. Wie hoch ist die Grenze nach § 150?', ['900', '450', '4.500'], '900', '10 % vom Gez. Kapital.'),
    Q('e5', 'erg', 'p150', 'Grenze 900, vorhanden 950. Wie hoch ist die Einstellung?', ['0', '50', '5 % vom JÜ'], '0', 'Die Grenze ist schon erreicht.'),
    Q('e6', 'erg', 'p150', 'Die 5 % sind 80. Die Lücke ist 30. Wie viel stellst du ein?', ['30', '80', '110'], '30', 'Nie mehr als die Lücke.'),
    Q('e7', 'erg', 'p58', 'Zählt der Gewinnvortrag bei § 58 mit?', ['Nein, nur der Verlustvortrag wird abgezogen', 'Ja, er wird addiert', 'Ja, zur Hälfte'], 'Nein, nur der Verlustvortrag wird abgezogen', '50 % × (JÜ − Verlustvortrag − Einstellung gesetzliche Rücklage).'),
    Q('e8', 'erg', 'ek', 'Wo steht die Dividende nach der vollständigen Verwendung?', ['Bei den kurzfristigen Schulden', 'Im Eigenkapital', 'In der Kapitalrücklage'], 'Bei den kurzfristigen Schulden', 'Die AG schuldet das Geld jetzt den Aktionären.'),
    Q('e9', 'erg', 'ek', 'Welcher Posten bleibt am Ende im Eigenkapital übrig?', ['Der neue Gewinnvortrag', 'Der Jahresüberschuss', 'Der Bilanzgewinn'], 'Der neue Gewinnvortrag', 'Der JÜ und der Bilanzgewinn sind verteilt.'),
    Q('e10', 'erg', 'dv', '18.000 Tsd. € sind …', ['18.000.000 €', '18.000 €', '1.800.000 €'], '18.000.000 €', 'Tsd. heißt Tausend: × 1.000.'),
    Q('e11', 'erg', 'jr', 'Bilanzgewinn 300, Einstellungen 250, alter Gewinnvortrag 30. Wie hoch war der Jahresüberschuss?', ['520', '580', '80'], '520', 'Rückwärts: 300 + 250 − 30 = 520.'),
    Q('e12', 'erg', 'dv', 'Kapitalerhöhung am 01.10. Junge Aktien bekommen die Dividende zeitanteilig. Wie viel ist das?', ['Ein Viertel', 'Die Hälfte', 'Drei Viertel'], 'Ein Viertel', 'Oktober bis Dezember sind 3 von 12 Monaten.'),
    Q('f1', 'ford', 'kurs', '1 € = 1,25 USD. Wie viel Euro sind 5.000 USD?', ['4.000 €', '6.250 €', '5.000 €'], '4.000 €', '5.000 : 1,25 = 4.000 €. Immer geteilt.'),
    Q('f2', 'ford', 'rlz', 'Stichtag 31.12.2026, Zahltag 15.02.2028. Restlaufzeit?', ['über 1 Jahr', 'bis 1 Jahr'], 'über 1 Jahr', 'Vom 31.12.2026 bis zum 15.02.2028 sind es mehr als 12 Monate.'),
    Q('f3', 'ford', 'rlz', 'Ab wann zählst du die Restlaufzeit?', ['Ab dem 31.12.', 'Ab dem Rechnungstag', 'Ab dem Zahltag'], 'Ab dem 31.12.', 'Der Bilanzstichtag zählt.'),
    Q('f4', 'ford', 'fo', 'Forderung: alt 100 €, neu 80 €. Zahltag in 2 Jahren. Bilanzansatz?', ['80 €', '100 €', '90 €'], '80 €', 'Kursverlust. Den zeigst du immer sofort.'),
    Q('f5', 'ford', 'fo', 'Forderung: alt 100 €, neu 120 €. Zahltag in 2 Jahren. Bilanzansatz nach HGB?', ['100 €', '120 €', '110 €'], '100 €', 'Kursgewinn und über 1 Jahr: Der alte Wert bleibt.'),
    Q('f6', 'ford', 'fo', 'Forderung: alt 100 €, neu 120 €. Zahltag in 2 Monaten. Bilanzansatz nach HGB?', ['120 €', '100 €', '110 €'], '120 €', 'Bis 1 Jahr gilt § 256a HGB: Der Gewinn muss erfasst werden.'),
    Q('f7', 'ford', 'fo', 'Welches Prinzip gilt, wenn eine Forderung sinkt?', ['strenges Niederstwertprinzip', 'Höchstwertprinzip', 'Anschaffungswertprinzip'], 'strenges Niederstwertprinzip', 'Forderungen gehören zum Umlaufvermögen, wie Vorräte.'),
    Q('s1', 'verb', 'vk', 'Schuld: alt 100 €, neu 120 €. Ist das gut oder schlecht?', ['Schlecht: Kursverlust', 'Gut: Kursgewinn', 'Egal'], 'Schlecht: Kursverlust', 'Du musst mehr zahlen.'),
    Q('s2', 'verb', 'vk', 'Schuld: alt 100 €, neu 80 €. Zahltag in 2 Jahren. Bilanzansatz nach HGB?', ['100 €', '80 €', '90 €'], '100 €', 'Kursgewinn und über 1 Jahr: Der höhere Wert bleibt.'),
    Q('s3', 'verb', 'vk', 'Wie heißt das Prinzip bei Schulden?', ['Höchstwertprinzip', 'Niederstwertprinzip', 'Anschaffungswertprinzip'], 'Höchstwertprinzip', 'Bei Schulden gewinnt der höhere Wert.'),
    Q('s4', 'verb', 'ifrs', 'Welcher Wert gilt nach IFRS?', ['Immer der Stichtagswert', 'Immer der Entstehungsbetrag', 'Immer der niedrigere Wert'], 'Immer der Stichtagswert', 'IFRS will den aktuellen Wert zeigen.'),
    Q('s5', 'verb', 'ifrs', 'Wann liefern HGB und IFRS verschiedene Werte?', ['Bei Kursgewinn und Restlaufzeit über 1 Jahr', 'Bei jedem Kursverlust', 'Immer'], 'Bei Kursgewinn und Restlaufzeit über 1 Jahr', 'Sonst gilt bei beiden der Stichtagswert.'),
    Q('s6', 'verb', 'vk', 'Der Euro wird stark: 1 € bringt mehr Dollar. Was passiert mit deinen Dollar-Schulden?', ['Sie sinken in Euro', 'Sie steigen in Euro', 'Sie bleiben gleich'], 'Sie sinken in Euro', 'Du brauchst weniger Euro für die gleichen Dollar.'),
    Q('s7', 'verb', 'vk', 'Die AG bekommt eine Eingangsrechnung über 5.000 CHF. Was ist das für sie?', ['Eine Verbindlichkeit', 'Eine Forderung', 'Ein Ertrag'], 'Eine Verbindlichkeit', 'Sie hat etwas gekauft und muss zahlen.')];

  /* ---------- Aufgaben aus deinen Blättern ---------- */
  const A = I.A = {};
  const br = (v, n, l = 'Bezugskosten', i) => ({ l, i: i || `${E.z(v, 2)} € brutto`, m: null, w: n, br: 1, tip: 'Brutto geteilt durch 1,19.', rw: `${E.z(v, 2)} € : 1,19 = ${E.z(n)} €`, f: [[v, 'Das ist noch brutto. Teile durch 1,19.'], [E.R(v * 0.81), 'Nicht 19 % abziehen. Teile durch 1,19.']] });
  const nutraAng = ['Die NutraVita AG bewertet einen Pflanzenextrakt.', 'Anfangsbestand 01.01.2024: 60.000 kg für 28.800 €', '1. Halbjahr: 180.000 kg zu 0,52 €/kg netto. Transport und Labor: 6.480 € netto', '12.09.: 90.000 kg für 50.400 € netto, 8 % Mengenrabatt. Davon gehen 1.500 kg verunreinigt zurück.', '05.12.: 160.000 kg für 82.560 € netto', 'Inventur 31.12.2024: 140.000 kg. Marktpreis: 0,57 €/kg'];
  const nutraRows = [
    { l: 'Anfangsbestand', i: '60.000 kg für 28.800 €', m: 60000, w: 28800, vm: 1, vw: 1 },
    { l: '1. Halbjahr: Einkauf', i: '180.000 kg zu 0,52 €/kg', m: 180000, w: 93600, vm: 1, tip: 'Menge × Preis je kg.', rw: '180.000 × 0,52 € = 93.600 €' },
    { l: 'Transport und Labor', i: '6.480 € netto', m: null, w: 6480, tip: 'Der Betrag ist schon netto. Du musst nichts umrechnen.', rw: '6.480 € sind schon netto', f: [[E.R(6480 / 1.19), 'Die 6.480 € sind schon netto. Nicht mehr teilen.']] },
    { l: '12.09. Einkauf', i: '90.000 kg für 50.400 €', m: 90000, w: 50400, vm: 1, vw: 1 },
    { l: 'Mengenrabatt', i: '8 % auf 50.400 €', m: null, w: -4032, tip: '8 % von 50.400 €.', rw: '50.400 € × 8 % = 4.032 €', f: [[46368, 'Trag nur den Rabatt ein, nicht den Rest.']] },
    { l: 'Rücksendung', i: '1.500 kg, Preis nach Rabatt', m: -1500, w: -772.8, tipm: 'So viele kg gehen zurück.', tip: 'Preis nach Rabatt: 46.368 € für 90.000 kg. Davon 1.500 kg.', rw: '46.368 € : 90.000 × 1.500 = 772,80 €', f: [[840, 'Rechne mit dem Preis nach Rabatt.']] },
    { l: '05.12. Einkauf', i: '160.000 kg für 82.560 €', m: 160000, w: 82560, vm: 1, vw: 1 }];
  A.nutraT = () => E.vorrat({ id: 'nutraT', t: 'NutraVita AG', q: 'Übungsblatt, Übung 1.2', ang: nutraAng, rows: nutraRows, sb: 140000 });
  A.nutraS = () => E.vorrat({ id: 'nutraS', t: 'NutraVita AG', q: 'Übungsblatt, Übung 1.2', ang: ['Ø-Wert: 0,53 €/kg (257.035,20 € : 488.500 kg)', 'Schlussbestand 31.12.2024: 140.000 kg', 'Marktpreis: 0,57 €/kg'], rows: nutraRows, sb: 140000, mp: 0.57, st: '31.12.2024', ohneTabelle: 1, verbrauch: 1 });
  const trekRows = [
    { l: 'Anfangsbestand', i: '800 kg zu 9,00 €/kg', m: 800, w: 7200, vm: 1, tip: 'Menge × Preis je kg.', rw: '800 × 9,00 € = 7.200 €' },
    { l: '10.02. Einkauf', i: '2.000 kg zu 9,40 €/kg', m: 2000, w: 18800, vm: 1, tip: 'Menge × Preis je kg.', rw: '2.000 × 9,40 € = 18.800 €' },
    { l: '15.06. Einkauf', i: '2.500 kg zu 9,80 €/kg', m: 2500, w: 24500, vm: 1, tip: 'Menge × Preis je kg.', rw: '2.500 × 9,80 € = 24.500 €' },
    { l: 'Rabatt', i: '4 % auf die Lieferung vom 15.06.', m: null, w: -980, tip: '4 % von 24.500 €.', rw: '24.500 € × 4 % = 980 €' },
    { l: '05.11. Einkauf', i: '1.200 kg zu 10,50 €/kg', m: 1200, w: 12600, vm: 1, tip: 'Menge × Preis je kg.', rw: '1.200 × 10,50 € = 12.600 €' },
    { l: 'Rücksendung', i: '10 % der Ware vom 05.11.', m: -120, w: -1260, tipm: '10 % von 1.200 kg.', rwm: '1.200 × 10 % = 120 kg', tip: 'Zurückgeschickte kg × 10,50 €.', rw: '120 × 10,50 € = 1.260 €' },
    br(714, 600, 'Fracht', '714 € brutto für alle Lieferungen')];
  const trekAng = ['Die TrekkingPro AG bewertet Aluminiumrohr.', 'Am 31.12.2025 lagen 800 kg auf Lager, bewertet mit 9,00 €/kg.', '10.02.2026: 2.000 kg zu 9,40 €/kg netto', '15.06.2026: 2.500 kg zu 9,80 €/kg netto, 4 % Rabatt', '05.11.2026: 1.200 kg zu 10,50 €/kg netto. 10 % sind verbogen und gehen zurück.', 'Fracht für alle Lieferungen: 714 € brutto. Sie wird nicht erstattet.', 'Der Bestand am 31.12.2026 ist um 400 kg niedriger als am Jahresanfang.', 'Marktpreis: 9,30 €/kg'];
  A.trekT = () => E.vorrat({ id: 'trekT', t: 'TrekkingPro AG', q: 'Übungsblatt, Übung 1.3 a)', ang: trekAng, rows: trekRows, sb: 400, sbf: { tip: 'Anfangsbestand 800 kg. Am Ende 400 kg weniger.', rw: '800 − 400 = 400 kg', f: [[1200, 'Der Bestand ist niedriger, nicht höher.']] } });
  A.trekS = () => E.vorrat({ id: 'trekS', t: 'TrekkingPro AG', q: 'Übungsblatt, Übung 1.3 b)', ang: ['Ø-Wert: 9,63 €/kg (61.460 € : 6.380 kg)', 'Schlussbestand: 400 kg', 'Marktpreis am 31.12.2026: 9,30 €/kg'], rows: trekRows, sb: 400, mp: 9.3, st: '31.12.2026', ohneTabelle: 1 });
  A.trekV = () => { const a = E.vorrat({ id: 'trekV', t: 'TrekkingPro AG', q: 'Übungsblatt, Übung 1.3 c) und d)', ang: ['Summe: 6.380 kg und 61.460 €', 'Anfangsbestand: 800 kg für 7.200 €', 'Schlussbestand: 400 kg. BA 31.12.2026: 3.720 €', 'RW: 3.852 €'], rows: trekRows, sb: 400, mp: 9.3, st: '31.12.2026', ohneTabelle: 1, verbrauch: 1, bv: 1 }); const d = E.vorrat({ rows: trekRows, sb: 400, mp: 10, st: '31.12.2026', ohneTabelle: 1, kurzSchritte: 1 }).teile[0]; d.t = 'Was wäre bei 10,00 €/kg?'; d.x = 'Der Marktpreis ist jetzt 10,00 €/kg.'; d.fs = d.fs.filter(f => f.id !== 'rw').map(f => ({ ...f, id: f.id + 'd' })); a.teile = [...a.teile.slice(1), d]; return a; };
  A.schoki = () => E.vorrat({ id: 'schoki', t: 'Schoki AG', q: 'Skript S. 37, Nr. 1', st: '31.12.2016', sb: 1500,
    ang: ['Die Schoki AG verarbeitet Kakao. Alle Preise sind netto.', 'Anfangsbestand 01.01.2016: 4.000 kg für 8.800 €', '30.01.: 7.000 kg für 16.800 €. Bezugskosten: 1.900 €', '20.04.: 4.000 kg für 9.200 €. Bezugskosten: 1.000 €', '24.04.: 10 % der Ware vom 20.04. gehen zurück. Die Bezugskosten werden anteilig gekürzt.', '30.12.: Der Lieferant gibt einen Treuebonus von 2.370 €.', 'Am 31.12.2016 liegen noch 1.500 kg im Lager.'],
    rows: [{ l: 'Anfangsbestand', i: '4.000 kg für 8.800 €', m: 4000, w: 8800, vm: 1, vw: 1 }, { l: '30.01. Einkauf', i: '7.000 kg für 16.800 €', m: 7000, w: 16800, vm: 1, vw: 1 }, { l: 'Bezugskosten', i: '1.900 € netto', w: 1900, vw: 1 }, { l: '20.04. Einkauf', i: '4.000 kg für 9.200 €', m: 4000, w: 9200, vm: 1, vw: 1 }, { l: 'Bezugskosten', i: '1.000 € netto', w: 1000, vw: 1 },
      { l: '24.04. Rücksendung', i: '10 % der Ware vom 20.04.', m: -400, w: -920, tipm: '10 % von 4.000 kg.', rwm: '4.000 × 10 % = 400 kg', tip: '10 % von 9.200 €.', rw: '9.200 € × 10 % = 920 €' }, { l: 'Bezugskosten gekürzt', i: 'anteilig, also auch 10 %', w: -100, tip: '„Anteilig gekürzt“ heißt: auch hier 10 % abziehen.', rw: '1.000 € × 10 % = 100 €' }, { l: 'Treuebonus', i: '2.370 € vom Lieferanten', w: -2370, tip: 'Ein Bonus macht die Ware billiger.', rw: '2.370 € abziehen' }],
    faelle: [{ mp: 1.5, t: 'Fall 1: 1,50 €/kg', x: 'Der Kakao wurde schlecht gelagert. Er ist nur noch 1,50 €/kg wert.' }, { mp: 2.2, t: 'Fall 2: 2,20 €/kg', x: 'Der Börsenpreis ist 2,20 €/kg.' }, { mp: 2.5, t: 'Fall 3: 2,50 €/kg', x: 'Der Börsenpreis ist 2,50 €/kg.' }] });
  A.fitness = () => E.vorrat({ id: 'fitness', t: 'FITNESS AG', q: 'Skript S. 38, Nr. 3 (Abi 2007)', st: '31.12.2016', sb: 12600, mp: 4.58,
    sbf: { tip: 'Summe Menge minus Verbrauch.', rw: '27.000 − 14.400 = 12.600 kg', f: [[14400, 'Das ist der Verbrauch. Gesucht ist der Rest.']] },
    ang: ['Die FITNESS AG bewertet Edelstahlrohlinge.', 'Anfangsbestand 01.01.2016: 12.000 kg zu 4,50 €/kg', '07.04.: 4.800 kg für 20.471,24 € netto', '19.07.: 6.400 kg für 28.436,40 € netto', '13.12.: 4.000 kg, Listenpreis 4,60 €/kg, 10 % Rabatt, Transport 475 € netto. Skonto: 2 % bei Zahlung in 10 Tagen', '20.12.: 5 % dieser Lieferung gehen zurück. Der Transport wird nicht erstattet.', '21.12.: Die Rechnung wird bezahlt.', 'Verbrauch 2016: 14.400 kg. Marktpreis am 31.12.: 4,58 €/kg'],
    rows: [{ l: 'Anfangsbestand', i: '12.000 kg zu 4,50 €/kg', m: 12000, w: 54000, vm: 1, tip: 'Menge × Preis je kg.', rw: '12.000 × 4,50 € = 54.000 €' }, { l: '07.04. Einkauf', i: '4.800 kg für 20.471,24 €', m: 4800, w: 20471.24, vm: 1, vw: 1 }, { l: '19.07. Einkauf', i: '6.400 kg für 28.436,40 €', m: 6400, w: 28436.4, vm: 1, vw: 1 },
      { l: '13.12. Einkauf', i: '4.000 kg zu 4,60 €/kg, minus 10 % Rabatt', m: 4000, w: 16560, vm: 1, tip: 'Erst 4.000 × 4,60 €. Dann 10 % abziehen.', rw: '18.400 € − 1.840 € = 16.560 €', f: [[18400, 'Zieh noch die 10 % Rabatt ab.']] }, { l: 'Transport', i: '475 € netto, nicht gekürzt', w: 475, vw: 1 },
      { l: '20.12. Rücksendung', i: '5 % der Lieferung', m: -200, w: -828, tipm: '5 % von 4.000 kg.', rwm: '4.000 × 5 % = 200 kg', tip: '5 % vom Preis nach Rabatt.', rw: '16.560 € × 5 % = 828 €', f: [[920, 'Rechne mit dem Preis nach Rabatt.']] },
      { l: '21.12. Skonto', i: '2 %, bezahlt nach 8 Tagen', w: -314.64, tip: '2 % vom Rest nach der Rücksendung: 16.560 € − 828 €.', rw: '15.732 € × 2 % = 314,64 €', f: [[331.2, 'Zieh erst die Rücksendung ab. Dann 2 %.'], [368, 'Rechne vom Preis nach Rabatt und Rücksendung.']] }] });
  A.stahl = () => E.vorrat({ id: 'stahl', t: 'Baustahl', q: 'Skript S. 37, Nr. 2', st: '31.12.2016', eh: 't', sb: 50, mp: 870, kurz: 1,
    ang: ['Eine Firma bewertet den Rohstoff Baustahl. Alle Preise sind netto.', 'Anfangsbestand: 35 t zu 940 €/t', '04.03.: 12 t zu 1.000 €/t, 10 % Rabatt. Fracht: 463,60 €', '17.06.: 36 t zu 880 €/t, 2 % Skonto. Fracht: 1.440 €', '18.09.: 16 t zu 960 €/t. Fracht: 240 €', '20.09.: 4 t der Lieferung vom 18.09. gehen zurück. Die Fracht wird anteilig gekürzt.', 'Schlussbestand 31.12.2016: 50 t. Marktpreis: 870 €/t'],
    rows: [{ l: 'Anfangsbestand', i: '35 t zu 940 €', m: 35, w: 32900 }, { l: '04.03. Einkauf nach Rabatt', i: '12.000 € − 10 %', m: 12, w: 10800 }, { l: 'Fracht', i: '463,60 €', w: 463.6 }, { l: '17.06. Einkauf nach Skonto', i: '31.680 € − 2 %', m: 36, w: 31046.4 }, { l: 'Fracht', i: '1.440 €', w: 1440 }, { l: '18.09. Einkauf', i: '16 t zu 960 €', m: 16, w: 15360 }, { l: 'Fracht', i: '240 €', w: 240 }, { l: '20.09. Rücksendung', i: '4 t zu 960 €', m: -4, w: -3840 }, { l: 'Fracht anteilig', i: '240 € : 16 × 4', w: -60 }] });

  /* Kapitalerhöhung */
  A.miniKap = () => ({ id: 'miniKap', t: 'Jetzt du', q: 'Mini-Aufgabe', ang: ['Eine AG verkauft 20 neue Aktien.', 'Nennwert: 10 €. Ausgabekurs: 12 €.'], teile: [{ t: 'Aufteilen', fs: [
    Z('b', 'Geld auf der Bank', 240, { u: '€', s: 'kv', tip: 'Aktien × Ausgabekurs.', rw: '20 × 12 € = 240 €' }), Z('g', 'Davon ins Gez. Kapital', 200, { u: '€', s: 'kv', tip: 'Aktien × Nennwert.', rw: '20 × 10 € = 200 €' }), Z('k', 'Davon in die Kapitalrücklage', 40, { u: '€', s: 'kv', tip: 'Aktien × Agio. Das Agio ist 2 €.', rw: '20 × 2 € = 40 €' })] }] });
  A.kap1 = () => E.kapVor({ id: 'kap1', t: 'Übung: vorwärts', q: 'Eigene Übung', gk: 4e6, nw: 5, a: 4, b: 1, kurs: 9, ang: ['Gez. Kapital: 4.000.000 €', 'Nennwert je Aktie: 5 €', 'Verhältnis: 4:1', 'Ausgabekurs: 9 €'] });
  A.buero = () => ({ id: 'buero', t: 'Büro AG', q: 'Skript S. 62, Einstieg 1', ang: ['Gez. Kapital: 100 Mio. €', 'Es soll um 10 % erhöht werden.', 'Nennwert: 1 €. Ausgabekurs: 30 €.'], teile: [
    { t: 'Aktien und Geld', fs: [Z('j', 'Junge Aktien', 10, { u: 'Mio. Stück', s: 'kv', tip: '10 % von 100 Mio. € sind 10 Mio. €. Teile durch den Nennwert.', rw: '10 Mio. € : 1 € = 10 Mio. Stück' }), Z('z', 'So viel Geld kommt rein', 300, { u: 'Mio. €', s: 'kv', tip: 'Junge Aktien × Ausgabekurs.', rw: '10 Mio. × 30 € = 300 Mio. €', f: [[10, 'Das ist nur der Nennwert. Der Käufer zahlt 30 € je Aktie.']] }), Z('a', 'Agio je Aktie', 29, { u: '€', s: 'kv', tip: 'Ausgabekurs minus Nennwert.', rw: '30 € − 1 € = 29 €' })] },
    { t: 'So ändert sich die Bilanz', fs: [Z('g', 'Gez. Kapital: Zunahme', 10, { u: 'Mio. €', s: 'kv', tip: 'Junge Aktien × Nennwert.', rw: '10 Mio. × 1 € = 10 Mio. €' }), Z('k', 'Kapitalrücklage: Zunahme', 290, { u: 'Mio. €', s: 'kv', tip: 'Junge Aktien × Agio.', rw: '10 Mio. × 29 € = 290 Mio. €' }), Z('b', 'Bank: Zunahme', 300, { u: 'Mio. €', s: 'kv', tip: 'Beide zusammen.', rw: '10 + 290 = 300 Mio. €' })] }] });
  A.creativ = () => ({ id: 'creativ', t: 'CREATIV Möbel AG', q: 'Skript S. 66, Nr. 5.2', ang: ['Gez. Kapital: 20.000.000 €. Kapitalrücklage: 0 €', 'Kapitalerhöhung um 20 %', 'Nennwert: 50 €. Ausgabekurs: 280 €.'], teile: [
    { t: 'Aktien zählen', fs: [Z('d', 'Gez. Kapital: Zunahme', 4e6, { u: '€', s: 'kv', tip: '20 % von 20.000.000 €.', rw: '20 % × 20.000.000 € = 4.000.000 €' }), Z('j', 'Junge Aktien', 80000, { u: 'Stück', s: 'kv', tip: 'Zunahme Gez. Kapital geteilt durch Nennwert.', rw: '4.000.000 € : 50 € = 80.000', f: [[E.R(4e6 / 280), 'Teile durch den Nennwert, nicht durch den Ausgabekurs.']] }), Z('a', 'Agio je Aktie', 230, { u: '€', s: 'kv', tip: 'Ausgabekurs minus Nennwert.', rw: '280 € − 50 € = 230 €' })] },
    { t: 'Neue Beträge', fs: [Z('g', 'Gez. Kapital (neu)', 24e6, { u: '€', s: 'kv', tip: 'Alt plus Zunahme.', rw: '20.000.000 + 4.000.000 = 24.000.000 €' }), Z('k', 'Kapitalrücklage (neu)', 18.4e6, { u: '€', s: 'kv', tip: 'Junge Aktien × Agio.', rw: '80.000 × 230 € = 18.400.000 €' }), Z('b', 'Bank: Zunahme', 22.4e6, { u: '€', s: 'kv', tip: 'Junge Aktien × Ausgabekurs.', rw: '80.000 × 280 € = 22.400.000 €' })] }] });
  A.holz62 = () => ({ id: 'holz62', t: 'Holz AG', q: 'Skript S. 62, Einstieg 2', ang: ['Passivseite am 31.12.:', '| in Mio. € | 2006 | 2007 |', '| Gez. Kapital | 180 | 200 |', '| Kapitalrücklage | 320 | 364 |', '| Gewinnrücklagen | 224 | 210 |', '| Bilanzgewinn | 30 | 26 |', 'Nennwert: 5 €'], teile: [
    { t: 'Rückwärts rechnen', fs: [Z('d', 'Zunahme Gez. Kapital', 20, { u: 'Mio. €', s: 'kr', tip: '2007 minus 2006.', rw: '200 − 180 = 20 Mio. €' }), Z('j', 'Junge Aktien', 4, { u: 'Mio. Stück', s: 'kr', tip: 'Zunahme Gez. Kapital geteilt durch Nennwert.', rw: '20 Mio. € : 5 € = 4 Mio. Stück' }), Z('k', 'Zunahme Kapitalrücklage', 44, { u: 'Mio. €', s: 'kr', tip: '2007 minus 2006.', rw: '364 − 320 = 44 Mio. €' }), Z('a', 'Ausgabekurs', 16, { u: '€', s: 'kr', tip: 'Beide Zunahmen zusammen, geteilt durch die jungen Aktien.', rw: '(20 + 44) Mio. € : 4 Mio. = 16 €', f: [[11, 'Das ist nur das Agio. Der Nennwert fehlt noch.']] })] },
    { t: 'Eigenkapital 2007', fs: [Z('e', 'Eigenkapital am 31.12.2007', 800, { u: 'Mio. €', s: 'ek', tip: 'Zähl alle vier Positionen von 2007 zusammen.', rw: '200 + 364 + 210 + 26 = 800 Mio. €' })] }] });
  A.zweirad = () => { const a = E.kapVor({ id: 'zweirad', t: 'ZWEIRAD AG', q: 'Skript S. 75, Nr. 1.1.1', gk: 35e6, nw: 50, a: 5, b: 2, kurs: 130, nach: 1, fak: 1000, u: 'Tsd. €', x2: 'Trag die Änderungen in Tsd. € ein.', ang: ['Die Bilanz vom 31.12.2002 zeigt: Gez. Kapital 35.000 Tsd. €.', 'Im Jahr 2002 gab es eine Kapitalerhöhung im Verhältnis 5:2.', 'Nennwert: 50 €. Ausgabekurs: 130 €.', 'Achtung: Die 35.000 Tsd. € gelten schon nach der Erhöhung.'] });
    a.teile.push({ t: 'Welche Finanzierungsart?', fs: [W('f1', 'Woher kommt das Geld?', ['Außenfinanzierung', 'Innenfinanzierung'], 'Außenfinanzierung', { s: 'bf', tip: 'Die Käufer der Aktien sind nicht die Firma selbst.', rw: 'Das Geld kommt von außen.' }), W('f2', 'Was wird aus dem Geldgeber?', ['Eigentümer: Eigenfinanzierung', 'Gläubiger: Fremdfinanzierung'], 'Eigentümer: Eigenfinanzierung', { s: 'bf', tip: 'Wer Aktien kauft, dem gehört ein Teil der Firma.', rw: 'Das Eigenkapital steigt.' })] }); return a; };

  /* Ergebnisverwendung */
  A.miniErg = () => ({ id: 'miniErg', t: 'Jetzt du', q: 'Mini-Aufgabe', ang: ['Eine AG macht 200 € Gewinn.', 'Die Hälfte bleibt in der Firma.', 'Es gibt 30 Aktien. Die Dividende wird auf ganze Euro abgerundet.'], teile: [{ t: 'Gewinn verteilen', fs: [
    Z('r', 'Rücklage', 100, { u: '€', s: 'dv', tip: 'Die Hälfte vom Gewinn.', rw: '200 € : 2 = 100 €' }), Z('b', 'Bilanzgewinn', 100, { u: '€', s: 'dv', tip: 'Gewinn minus Rücklage.', rw: '200 − 100 = 100 €' }), Z('s', 'Dividende je Aktie', 3, { u: '€', s: 'dv', tip: 'Bilanzgewinn geteilt durch Aktien. Dann abrunden.', rw: '100 € : 30 = 3,33 €, abgerundet 3 €', f: [[3.33, 'Runde auf ganze Euro ab.'], [4, 'Immer abrunden.']] }), Z('d', 'Dividende insgesamt', 90, { u: '€', s: 'dv', tip: 'Dividende je Aktie × Aktien.', rw: '30 × 3 € = 90 €' }), Z('g', 'Gewinnvortrag', 10, { u: '€', s: 'dv', tip: 'Was übrig bleibt.', rw: '100 − 90 = 10 €' })] }] });
  A.welt = () => ({ id: 'welt', t: 'WELT AG', q: 'Skript S. 82, Nr. 8.1 (Abi 2017)', ang: ['Eigenkapital am 31.12.2016 vor Verwendung:', '| Position | € |', '| Gez. Kapital | 12.500.000 |', '| Kapitalrücklage | 750.000 |', '| Gewinnrücklagen | 550.000 |', '| Gewinnvortrag | 70.000 |', '| Jahresüberschuss | 940.000 |', 'In die Gewinnrücklagen kommen 367.000 €.', 'Ausgeschüttet wird die höchste Dividende in vollen Cent.', 'Nennwert: 5 €'], teile: [
    { t: 'Bilanzgewinn und Dividende', fs: [Z('bg', 'Bilanzgewinn', 643000, { u: '€', s: 'dv', tip: 'JÜ + Gewinnvortrag − Einstellung.', rw: '940.000 + 70.000 − 367.000 = 643.000 €', f: [[573000, 'Der Gewinnvortrag fehlt noch.']] }), Z('ak', 'Anzahl Aktien', 2.5e6, { u: 'Stück', s: 'dv', tip: 'Gez. Kapital geteilt durch Nennwert.', rw: '12.500.000 € : 5 € = 2.500.000' }), Z('st', 'Dividende je Aktie', 0.25, { u: '€', d: 2, s: 'dv', tip: 'Bilanzgewinn geteilt durch Aktien. Auf volle Cent abrunden.', rw: '643.000 : 2.500.000 = 0,2572 €, abgerundet 0,25 €', f: [[0.26, 'Immer abrunden.']] }), Z('di', 'Dividende insgesamt', 625000, { u: '€', s: 'dv', tip: 'Abgerundete Dividende × Aktien.', rw: '0,25 € × 2.500.000 = 625.000 €' }), Z('gn', 'Gewinnvortrag (neu)', 18000, { u: '€', s: 'dv', tip: 'Bilanzgewinn minus Dividende.', rw: '643.000 − 625.000 = 18.000 €' })] },
    { t: 'Selbstfinanzierung', x: '**Offene Selbstfinanzierung** heißt: So viel vom Jahresüberschuss bleibt in der Firma.', fs: [Z('os', 'Offene Selbstfinanzierung', 315000, { u: '€', s: 'dv', tip: 'JÜ minus Dividende.', rw: '940.000 − 625.000 = 315.000 €', f: [[367000, 'Rechne JÜ minus Dividende.']] })] },
    { t: 'Eigenkapital nach vollständiger Verwendung', fs: [Z('gr', 'Gewinnrücklagen', 917000, { u: '€', s: 'ek', tip: 'Alt plus Einstellung.', rw: '550.000 + 367.000 = 917.000 €' }), Z('su', 'Summe Eigenkapital', 14185000, { u: '€', s: 'ek', tip: 'Gez. Kapital + Kapitalrücklage + Gewinnrücklagen + neuer Gewinnvortrag.', rw: '12.500.000 + 750.000 + 917.000 + 18.000 = 14.185.000 €', f: [[14810000, 'Zieh die Dividende noch ab. Sie ist jetzt eine Schuld.']] })] },
    { t: 'Vorteile (Nr. 8.2.3)', x: 'Die WELT AG braucht 4 Mio. €. Sie kann Aktien verkaufen oder einen Kredit nehmen.', fs: [T('vo', 'Nenne zwei Vorteile der Beteiligungsfinanzierung gegenüber dem Kredit.', 'Es gibt keine festen Zinsen und keine Rückzahlung. Das schont die Liquidität. Das Eigenkapital steigt. Banken geben dann leichter Kredit.', ['Keine Zinsen oder keine Rückzahlung: Das schont die Liquidität', 'Mehr Eigenkapital: bessere Kreditwürdigkeit'], { s: 'bf' })] }] });
  A.holz65 = () => ({ id: 'holz65', t: 'Holz AG', q: 'Skript S. 65, Nr. 4', ang: ['Eigenkapital am 31.12.04 vor Verwendung:', '| Position | Mio. € |', '| Gez. Kapital | 300 |', '| Kapitalrücklage | 65 |', '| Gesetzliche Rücklage | 10 |', '| Andere Gewinnrücklagen | 35 |', '| Verlustvortrag | − 2 |', '| Jahresüberschuss | 15 |', 'In die anderen Gewinnrücklagen kommen 6 Mio. €.', 'Ausgeschüttet wird der höchste ganze Prozentsatz vom Gez. Kapital.'], teile: [
    { t: 'Bilanzgewinn und Dividende', fs: [Z('bg', 'Bilanzgewinn', 7, { u: 'Mio. €', s: 'dv', tip: 'JÜ − Verlustvortrag − Einstellung.', rw: '15 − 2 − 6 = 7 Mio. €', f: [[11, 'Ein Verlustvortrag wird abgezogen.'], [9, 'Der Verlustvortrag fehlt noch.']] }), Z('pr', 'Dividende in ganzen Prozent', 2, { u: '%', s: 'dv', tip: 'Bilanzgewinn : Gez. Kapital × 100. Dann abrunden.', rw: '7 : 300 × 100 = 2,33 %, abgerundet 2 %', f: [[2.33, 'Runde auf ganze Prozent ab.'], [3, 'Immer abrunden.']] }), Z('di', 'Dividende insgesamt', 6, { u: 'Mio. €', s: 'dv', tip: '2 % vom Gez. Kapital.', rw: '2 % × 300 = 6 Mio. €' }), Z('gn', 'Gewinnvortrag (neu)', 1, { u: 'Mio. €', s: 'dv', tip: 'Bilanzgewinn minus Dividende.', rw: '7 − 6 = 1 Mio. €' })] },
    { t: 'Eigenkapital zu 4 Zeitpunkten', fs: [Z('a', 'a) am 01.01.04', 408, { u: 'Mio. €', s: 'ek', tip: 'Noch ohne den neuen Jahresüberschuss.', rw: '300 + 65 + 10 + 35 − 2 = 408 Mio. €', f: [[412, 'Der Verlustvortrag wird abgezogen.'], [410, 'Der Verlustvortrag fehlt noch.']] }), Z('b', 'b) am 31.12.04 vor Verwendung', 423, { u: 'Mio. €', s: 'ek', tip: 'Jetzt kommt der Jahresüberschuss dazu.', rw: '408 + 15 = 423 Mio. €' }), Z('c', 'c) nach teilweiser Verwendung', 423, { u: 'Mio. €', s: 'ek', tip: 'Es wird nur umgebucht. Noch fließt kein Geld ab.', rw: '300 + 65 + 10 + 41 + 7 = 423 Mio. €', f: [[417, 'Die Dividende ist noch nicht weg.']] }), Z('d', 'd) nach vollständiger Verwendung', 417, { u: 'Mio. €', s: 'ek', tip: 'Jetzt geht die Dividende weg.', rw: '423 − 6 = 417 Mio. €' })] },
    { t: 'Zwei Varianten', x: '**Entnahme** heißt: Geld kommt aus einer Rücklage zurück. So reicht es für die Dividende. Bei 4.4 wird nichts in die Rücklagen eingestellt.', fs: [Z('s', '4.3 Dividende je Aktie in vollen Cent (Nennwert 5 €)', 0.11, { u: '€', d: 2, s: 'dv', tip: 'Aktien: 300 Mio. € : 5 €. Dann 7 Mio. € geteilt durch die Aktien, abrunden.', rw: '7 Mio. € : 60 Mio. = 0,1167 €, abgerundet 0,11 €', f: [[0.12, 'Immer abrunden.']] }), Z('t', '4.3 Dividende insgesamt', 6.6, { u: 'Mio. €', s: 'dv', tip: '0,11 € × 60 Mio. Aktien.', rw: '0,11 € × 60 Mio. = 6,6 Mio. €' }), Z('e', '4.4 Entnahme aus Rücklagen, damit 5 % Dividende gehen', 2, { u: 'Mio. €', s: 'dv', tip: 'Nötig sind 5 % × 300. Vorhanden sind 15 − 2. Nichts wird eingestellt.', rw: '15 − 13 = 2 Mio. €', f: [[8, 'Wenn Geld fehlt, stellst du nichts in die Rücklagen ein.']] })] }] });
  A.r150a = () => ({ ...E.ergebnis({ id: 'r150a', t: 'Übung: § 150', q: 'Eigene Übung', gk: 8000, nw: 5, kr: 300, gr: 200, agr: 900, vv: 100, jue: 1200, div: 'cent', ang: ['| Position | Tsd. € |', '| Gez. Kapital | 8.000 |', '| Kapitalrücklage | 300 |', '| Gesetzliche Rücklage | 200 |', '| Verlustvortrag | − 100 |', '| Jahresüberschuss | 1.200 |'] }) });
  A.nur150a = () => { const a = A.r150a(); a.teile = [a.teile[0]]; return a; };
  A.nur58 = () => { const a = A.r150a(); a.id = 'nur58'; a.t = 'Übung: § 58'; a.ang = ['Die Firma aus „Übung: § 150“. Werte in Tsd. €:', 'Jahresüberschuss 1.200, Verlustvortrag 100', 'Einstellung in die gesetzliche Rücklage: 55']; a.teile = [a.teile[1]]; return a; };
  A.nur150b = () => { const a = E.ergebnis({ id: 'nur150b', t: 'Übung: kleine Lücke', q: 'Eigene Übung', gk: 6000, nw: 5, kr: 400, gr: 160, agr: 800, gv: 50, jue: 1500, div: 'cent', ang: ['| Position | Tsd. € |', '| Gez. Kapital | 6.000 |', '| Kapitalrücklage | 400 |', '| Gesetzliche Rücklage | 160 |', '| Gewinnvortrag | 50 |', '| Jahresüberschuss | 1.500 |'] }); a.teile = [a.teile[0]]; return a; };
  A.buerofit = () => ({ id: 'buerofit', t: 'Bürofit AG', q: 'Skript S. 91, Nr. 20', ang: ['| Position | € |', '| Gez. Kapital | 492.000.000 |', '| Kapitalrücklage | 14.760.000 |', '| Gesetzliche Rücklage | 28.000.000 |', '| Verlustvortrag | − 3.000.000 |', '| Jahresüberschuss | 68.000.000 |', 'Nennwert: 50 €', 'In die anderen Gewinnrücklagen kommen 30.875.000 €.', 'Dividende: 6 % vom Gez. Kapital'], teile: [
    { t: 'Aktien und § 150 AktG', fs: [Z('ak', 'Anzahl Aktien', 9840000, { u: 'Stück', s: 'dv', tip: 'Gez. Kapital geteilt durch Nennwert.', rw: '492.000.000 € : 50 € = 9.840.000' }), Z('gz', 'Grenze (10 %)', 49.2e6, { u: '€', s: 'p150', tip: '10 % vom Gez. Kapital.', rw: '10 % × 492.000.000 = 49.200.000 €' }), Z('vh', 'Schon vorhanden', 42.76e6, { u: '€', s: 'p150', tip: 'Kapitalrücklage plus gesetzliche Rücklage.', rw: '14.760.000 + 28.000.000 = 42.760.000 €' }), Z('ei', 'Einstellung gesetzliche Rücklage', 3.25e6, { u: '€', s: 'p150', tip: '5 % × (JÜ − Verlustvortrag). Prüf dann die Lücke.', rw: '5 % × 65.000.000 = 3.250.000 €. Die Lücke ist 6.440.000 €. Es passt.', f: [[3.4e6, 'Zieh zuerst den Verlustvortrag ab.'], [6.44e6, 'Das ist die Lücke. Die 5 % sind kleiner.']] })] },
    { t: 'Bilanzgewinn und Dividende', fs: [Z('bg', 'Bilanzgewinn', 30.875e6, { u: '€', s: 'dv', tip: 'JÜ − Verlustvortrag − beide Einstellungen.', rw: '68.000.000 − 3.000.000 − 3.250.000 − 30.875.000 = 30.875.000 €' }), Z('di', 'Dividende insgesamt', 29.52e6, { u: '€', s: 'dv', tip: '6 % vom Gez. Kapital.', rw: '6 % × 492.000.000 = 29.520.000 €' }), Z('st', 'Dividende je Aktie', 3, { u: '€', s: 'dv', tip: '6 % vom Nennwert.', rw: '6 % × 50 € = 3 €' }), Z('gn', 'Gewinnvortrag (neu)', 1355000, { u: '€', s: 'dv', tip: 'Bilanzgewinn minus Dividende.', rw: '30.875.000 − 29.520.000 = 1.355.000 €' })] }] });
  A.wertholz = () => ({ id: 'wertholz', t: 'Wertholz AG', q: 'Skript S. 68, Nr. 8', ang: ['Eigenkapital nach teilweiser Verwendung:', '| in Tsd. € | 2009 | 2010 |', '| Gez. Kapital | 15.000 | 17.000 |', '| Kapitalrücklage | 600 | 1.400 |', '| Gesetzliche Rücklage | 260 | ? |', '| Andere Gewinnrücklagen | 2.500 | ? |', '| Bilanzgewinn | 1.080 | ? |', 'Nennwert: 50 €', '2009: höchste Dividende in ganzen Prozent', '2010: Der Jahresüberschuss ist 1.300 Tsd. €.', '2010: In die gesetzliche Rücklage kommen 40 Tsd. €.', '2010: Die Dividende ist 4 € je Aktie. Es bleibt kein Vortrag.'], teile: [
    { t: 'Zuerst 2009', fs: [Z('p9', 'Dividende 2009 in ganzen Prozent', 7, { u: '%', s: 'dv', tip: '1.080 : 15.000 × 100. Dann abrunden.', rw: '7,2 %, abgerundet 7 %', f: [[7.2, 'Runde auf ganze Prozent ab.']] }), Z('d9', 'Dividende 2009', 1050, { u: 'Tsd. €', s: 'dv', tip: '7 % vom Gez. Kapital 2009.', rw: '7 % × 15.000 = 1.050' }), Z('v9', 'Gewinnvortrag aus 2009', 30, { u: 'Tsd. €', s: 'dv', tip: 'Bilanzgewinn minus Dividende.', rw: '1.080 − 1.050 = 30' })] },
    { t: 'Dann 2010', fs: [Z('ak', 'Aktien 2010', 340000, { u: 'Stück', s: 'dv', tip: '17.000.000 € geteilt durch 50 €.', rw: '17.000.000 € : 50 € = 340.000' }), Z('di', 'Dividende 2010', 1360, { u: 'Tsd. €', s: 'dv', tip: 'Aktien × 4 €. Achte auf Tsd. €.', rw: '340.000 × 4 € = 1.360.000 €' }), Z('bg', 'Bilanzgewinn 2010', 1360, { u: 'Tsd. €', s: 'dv', tip: 'Es bleibt kein Vortrag. Alles wird ausgeschüttet.', rw: 'Bilanzgewinn = Dividende = 1.360' }), Z('en', 'Entnahme aus anderen Gewinnrücklagen', 70, { u: 'Tsd. €', s: 'dv', tip: 'JÜ + Gewinnvortrag − 40 reicht nicht. Wie viel fehlt bis 1.360?', rw: '1.360 − (1.300 + 30 − 40) = 70' })] },
    { t: 'Fehlende Positionen 2010', fs: [Z('gr', 'Gesetzliche Rücklage', 300, { u: 'Tsd. €', s: 'ek', tip: 'Alt plus 40.', rw: '260 + 40 = 300' }), Z('ar', 'Andere Gewinnrücklagen', 2430, { u: 'Tsd. €', s: 'ek', tip: 'Alt minus Entnahme.', rw: '2.500 − 70 = 2.430', f: [[2570, 'Eine Entnahme wird abgezogen.']] })] }] });
  A.juer1 = () => E.jueRueck({ id: 'juer1', t: 'Übung: rückwärts', q: 'Eigene Übung', gk: 8000, nw: 5, kr: 300, r0: 200, r1: 260, a0: 900, a1: 1470, b0: 520, b1: 610, dp: 6 });
  A.bos = () => ({ id: 'bos', t: 'BOS AG', q: 'Skript S. 77, Nr. 3', ang: ['Bilanz nach teilweiser Verwendung:', '| in Mio. € | 2001 | 2002 |', '| Gez. Kapital | 700 | 900 |', '| Kapitalrücklage | 300 | 700 |', '| Bilanzgewinn | | 200 |', 'Nennwert: 5 €', 'Dividende: höchster Betrag in vollen 10 Cent', 'Anfang Juli 2002 gab es eine Kapitalerhöhung. Die jungen Aktien bekommen die halbe Dividende.'], teile: [
    { t: 'Gewinnvortrag (3.1)', fs: [Z('al', 'Alte Aktien', 140, { u: 'Mio. Stück', s: 'dv', tip: 'Gez. Kapital 2001 geteilt durch 5 €.', rw: '700 Mio. € : 5 € = 140 Mio.' }), Z('ju', 'Junge Aktien', 40, { u: 'Mio. Stück', s: 'kr', tip: 'Zunahme Gez. Kapital geteilt durch 5 €.', rw: '200 Mio. € : 5 € = 40 Mio.' }), Z('st', 'Dividende je alte Aktie', 1.2, { u: '€', d: 2, s: 'dv', tip: 'Junge zählen halb: 140 + 20. Dann auf volle 10 Cent abrunden.', rw: '200 Mio. € : 160 Mio. = 1,25 €, abgerundet 1,20 €', f: [[1.25, 'Gefragt sind volle 10 Cent. Runde ab.'], [1.1, 'Die jungen Aktien zählen nur halb.']] }), Z('di', 'Dividende insgesamt', 192, { u: 'Mio. €', s: 'dv', tip: 'Alte × 1,20 € plus junge × 0,60 €.', rw: '168 + 24 = 192 Mio. €' }), Z('gn', 'Gewinnvortrag', 8, { u: 'Mio. €', s: 'dv', tip: 'Bilanzgewinn minus Dividende.', rw: '200 − 192 = 8 Mio. €' })] },
    { t: 'Ausgabekurs (3.2)', fs: [Z('ku', 'Ausgabekurs', 15, { u: '€', s: 'kr', tip: 'Beide Zunahmen zusammen, geteilt durch die jungen Aktien.', rw: '(200 + 400) Mio. € : 40 Mio. = 15 €', f: [[10, 'Das ist nur das Agio.']] })] }] });
  A.haman = () => ({ id: 'haman', t: 'HAMAN AG', q: 'Skript S. 84, Nr. 10 (Abi 2019)', ang: ['Bilanz am 31.12.2017:', '| Position | Tsd. € |', '| Gez. Kapital | 2.250 |', '| Kapitalrücklage | 250 |', '| Gesetzliche Rücklage | 100 |', '| Andere Gewinnrücklagen | 900 |', '| Bilanzgewinn | 320 |', 'Nennwert: 5 €. Dividende für 2017: 0,69 € je Aktie', 'September 2018: Kapitalerhöhung 3:1. Ausgabekurs: 12 €', 'Jahresüberschuss 2018: 425 Tsd. €', 'Vorschlag 1: 70 Tsd. € kommen in die Gewinnrücklagen. Alte Aktien bekommen 0,69 €. Junge Aktien bekommen die Dividende zeitanteilig.'], teile: [
    { t: 'Vorarbeit: 2017 und Kapitalerhöhung', fs: [Z('al', 'Alte Aktien', 450000, { u: 'Stück', s: 'kv', tip: 'Gez. Kapital in € geteilt durch 5 €.', rw: '2.250.000 € : 5 € = 450.000' }), Z('ju', 'Junge Aktien', 150000, { u: 'Stück', s: 'kv', tip: '3:1 heißt: Für 3 alte gibt es 1 junge.', rw: '450.000 : 3 = 150.000' }), Z('gv', 'Gewinnvortrag aus 2017', 9.5, { u: 'Tsd. €', s: 'dv', tip: 'Bilanzgewinn 320 minus Dividende (450.000 × 0,69 €).', rw: '320 − 310,5 = 9,5' }), Z('gk', 'Gez. Kapital (neu)', 3000, { u: 'Tsd. €', s: 'kv', tip: 'Alt plus junge Aktien × 5 €.', rw: '2.250 + 750 = 3.000' }), Z('kr', 'Kapitalrücklage (neu)', 1300, { u: 'Tsd. €', s: 'kv', tip: 'Alt plus junge Aktien × Agio (7 €).', rw: '250 + 1.050 = 1.300' })] },
    { t: '§ 150 und Ergebnisverwendung (10.1.1)', fs: [Z('gz', 'Grenze nach § 150', 300, { u: 'Tsd. €', s: 'p150', tip: '10 % vom neuen Gez. Kapital.', rw: '10 % × 3.000 = 300', f: [[225, 'Nimm das neue Gez. Kapital.']] }), Z('vh', 'Schon vorhanden', 1400, { u: 'Tsd. €', s: 'p150', tip: 'Neue Kapitalrücklage plus gesetzliche Rücklage.', rw: '1.300 + 100 = 1.400. Keine Einstellung nötig.' }), Z('bg', 'Bilanzgewinn 2018', 364.5, { u: 'Tsd. €', s: 'dv', tip: 'JÜ + Gewinnvortrag − 70.', rw: '425 + 9,5 − 70 = 364,5' }), Z('sj', 'Dividende je junge Aktie', 0.23, { u: '€', d: 2, s: 'dv', tip: 'September bis Dezember sind 4 von 12 Monaten.', rw: '0,69 € × 4 : 12 = 0,23 €', f: [[0.17, 'Der September zählt mit. Das sind 4 Monate.']] }), Z('di', 'Dividende insgesamt', 345, { u: 'Tsd. €', s: 'dv', tip: 'Alte × 0,69 € plus junge × 0,23 €.', rw: '310,5 + 34,5 = 345' }), Z('gn', 'Gewinnvortrag (neu)', 19.5, { u: 'Tsd. €', s: 'dv', tip: 'Bilanzgewinn minus Dividende.', rw: '364,5 − 345 = 19,5' })] },
    { t: 'Eigenfinanzierung (10.1.2)', x: 'Eigenfinanzierung = Beteiligungsfinanzierung + offene Selbstfinanzierung', fs: [Z('bf', 'Beteiligungsfinanzierung', 1800, { u: 'Tsd. €', s: 'bf', tip: 'Junge Aktien × Ausgabekurs.', rw: '150.000 × 12 € = 1.800.000 €' }), Z('os', 'Offene Selbstfinanzierung', 80, { u: 'Tsd. €', s: 'dv', tip: 'JÜ minus Dividende.', rw: '425 − 345 = 80' }), Z('su', 'Zusammen', 1880, { u: 'Tsd. €', s: 'bf', tip: 'Beide addieren.', rw: '1.800 + 80 = 1.880' }), T('na', '10.2: Vorschlag 2 zahlt 1,00 € je Aktie. Nenne einen Nachteil für die AG.', 'Es fließen 600 Tsd. € statt 345 Tsd. € ab. Die Liquidität und die Rücklagen sinken.', ['Mehr Geld fließt ab oder die Rücklagen sinken', 'Folge genannt: weniger Liquidität oder weniger Eigenkapital'], { s: 'satz' })] }] });

  /* Fremdwährung */
  A.kurs1 = () => ({ id: 'kurs1', t: 'Umrechnen', q: 'Skript S. 39 und S. 42', ang: ['Rechnung 1: 235.400 USD. Kurs: 1 € = 1,10 USD', 'Rechnung 2: 88.000 RON sind 20.000 €. Der Kurs ist gesucht.'], teile: [{ t: 'Rechne in Euro um', fs: [Z('a', 'Rechnung 1 in Euro', 214000, { u: '€', s: 'kurs', tip: 'Betrag geteilt durch Kurs.', rw: '235.400 : 1,10 = 214.000 €', f: [[258940, 'Du hast mal gerechnet. Rechne geteilt.']] }), Z('b', 'Kurs von Rechnung 2 (1 € = … RON)', 4.4, { u: 'RON', d: 2, s: 'kurs', tip: 'Fremdwährung geteilt durch Euro.', rw: '88.000 : 20.000 = 4,40', f: [[E.R(20000 / 88000), 'Umgekehrt: Fremdwährung geteilt durch Euro.']] })] }] });
  A.creativF = () => { const a = E.waehr({ id: 'creativF', t: 'CREATIV AG', q: 'Skript S. 39, Nr. 3', art: 'F', b: 235400, cur: 'USD', ka: 1.1, kb: 0.8, lang: 1, faellig: '01.02.2018', ebVor: 1, ang: ['Ein Kunde schuldet der CREATIV AG 235.400 USD.', 'Am Rechnungstag gebucht: 214.000 €', 'Kurs am 31.12.2016: 1 € = 0,80 USD', 'Zahltag: 01.02.2018'] }); a.teile[0].t = 'Schritt 2: Werte'; return a; };
  A.transyl = () => { const e = { a: 'Anschaffungswertprinzip', n: 'strenges Niederstwertprinzip', p: '§ 256a HGB: Gewinn muss erfasst werden' }, op = [e.n, e.p, e.a];
    const c = (id, l, ba, p, tip) => [Z('b' + id, l + ': BA', ba, { u: '€', s: 'fo', tip, rw: `BA = ${E.z(ba)} €`, f: [[42000 - ba === ba ? 0 : (ba === 20000 ? 22000 : 20000), 'Prüf: Gewinn oder Verlust? Und wie lange noch?']] }), W('p' + id, l + ': Prinzip', op, p, { s: 'fo', tip, rw: p })];
    return { id: 'transyl', t: 'TRANSYLVAN GmbH', q: 'Skript S. 42, Nr. 4', ang: ['Die BOS AG verkauft am 12.12.01 Ware für 88.000 RON.', 'Kurs am 12.12.01: 1 € = 4,40 RON', 'Kurs am 31.12.01: Fall 4.1: 4,00 RON. Fall 4.2: 5,00 RON', 'Zahltag: jeweils einmal 01.04.02 und einmal 27.12.03'], teile: [
      { t: 'Umrechnen', fs: [Z('e', 'Entstehungsbetrag', 20000, { u: '€', s: 'kurs', tip: '88.000 geteilt durch 4,40.', rw: '88.000 : 4,40 = 20.000 €', f: [[387200, 'Du hast mal gerechnet. Rechne geteilt.']] }), Z('s1', 'Stichtagswert bei 4,00', 22000, { u: '€', s: 'kurs', tip: '88.000 geteilt durch 4,00.', rw: '88.000 : 4,00 = 22.000 €' }), Z('s2', 'Stichtagswert bei 5,00', 17600, { u: '€', s: 'kurs', tip: '88.000 geteilt durch 5,00.', rw: '88.000 : 5,00 = 17.600 €' })] },
      { t: 'Kurs 4,00: Die Forderung steigt', fs: [...c('1', '4.1.1 Zahltag 01.04.02', 22000, e.p, 'Kursgewinn, bis 1 Jahr.'), ...c('2', '4.1.2 Zahltag 27.12.03', 20000, e.a, 'Kursgewinn, über 1 Jahr.')] },
      { t: 'Kurs 5,00: Die Forderung sinkt', fs: [...c('3', '4.2.1 Zahltag 01.04.02', 17600, e.n, 'Kursverlust. Den zeigst du immer.'), ...c('4', '4.2.2 Zahltag 27.12.03', 17600, e.n, 'Kursverlust. Die Restlaufzeit ist egal.')] }] }; };
  A.uluru = () => ({ id: 'uluru', t: 'ULURU Ltd.', q: 'Skript S. 42, Nr. 7', ang: ['Die BOS AG verkauft am 30.11.01 Ware für 300.000 AUD.', 'Kurs am 30.11.01: 1,60 AUD je €', 'Am 31.12.01 bucht sie einen Ertrag von 12.500 €.'], teile: [
    { t: 'Rückwärts zum Kurs', fs: [Z('e', 'Entstehungsbetrag', 187500, { u: '€', s: 'kurs', tip: '300.000 geteilt durch 1,60.', rw: '300.000 : 1,60 = 187.500 €' }), Z('b', 'Bilanzansatz am 31.12.01', 200000, { u: '€', s: 'fo', tip: 'Der Ertrag kommt dazu.', rw: '187.500 + 12.500 = 200.000 €', f: [[175000, 'Ein Ertrag macht die Forderung größer.']] }), Z('k', 'Kurs am 31.12.01 (AUD je €)', 1.5, { u: 'AUD', d: 2, s: 'kurs', tip: '300.000 AUD geteilt durch den neuen Wert.', rw: '300.000 : 200.000 = 1,50' })] },
    { t: 'Begründen', fs: [W('j', 'In welchem Jahr ist die Forderung fällig?', ['Jahr 02', 'Jahr 03', 'Jahr 04'], 'Jahr 02', { s: 'rlz', tip: 'Der Kursgewinn wurde erfasst. Wann darf man das?', rw: 'Ein Kursgewinn wird nur bei einer Restlaufzeit bis 1 Jahr erfasst.' }), W('w', 'Der Euro wird zum Jahresende stärker. Was passiert mit offenen Forderungen in fremder Währung?', ['Sie verlieren Wert: Aufwand', 'Sie gewinnen Wert: Ertrag', 'Nichts'], 'Sie verlieren Wert: Aufwand', { s: 'fo', tip: 'Für 1 € brauchst du dann mehr Fremdwährung.', rw: 'Starker Euro: Die Forderung ist in Euro weniger wert.' })] }] });
  A.mad = () => { const a = E.waehr({ id: 'mad', t: 'CREATIV Möbel AG', q: 'Skript S. 46, Nr. 1.3', art: 'V', b: 118800, cur: 'MAD', ka: 10.8, kb: 10, lang: 0, faellig: '01.03.2021', ebVor: 1, wirk: 1, ang: ['Die AG kauft Rohstoffe in Marokko für 118.800 MAD (Dirham).', 'Am Rechnungstag gebucht: 11.000 €', 'Kurs am 31.12.2020: 1 € = 10 MAD', 'Zahltag: 01.03.2021'] }); a.teile[0].t = 'Schritt 2: Werte'; return a; };
  A.luecken = () => { const o1 = ['Entstehungsbetrag', 'Stichtagswert'], o2 = ['darf nicht erfasst werden', 'muss erfasst werden'];
    return { id: 'luecken', t: 'Lücken auf S. 45', q: 'Skript S. 45', ang: ['Hier füllst du die leere Tabelle zu den Verbindlichkeiten aus.'], teile: [
      { t: 'Die Schuld sinkt, über 1 Jahr', fs: [W('a', 'Der nicht realisierte Gewinn …', o2, o2[0], { s: 'vk', tip: 'Kursgewinn und über 1 Jahr.', rw: o2[0] }), W('b', 'Bilanzansatz ist der …', o1, o1[0], { s: 'vk', tip: 'Der höhere, alte Wert bleibt.', rw: o1[0] })] },
      { t: 'Die Schuld sinkt, bis 1 Jahr', fs: [W('c', 'Der nicht realisierte Gewinn …', o2, o2[1], { s: 'vk', tip: 'Bis 1 Jahr gilt § 256a HGB.', rw: o2[1] }), W('d', 'Bilanzansatz ist der …', o1, o1[1], { s: 'vk', tip: 'Es zählt der 31.12.', rw: o1[1] }), W('e', 'Das Vorsichtsprinzip wird …', ['durchbrochen', 'eingehalten'], 'durchbrochen', { s: 'vk', tip: 'Ein unsicherer Gewinn wird hier gezeigt.', rw: 'durchbrochen (§ 256a HGB)' })] },
      { t: 'Die Schuld steigt', fs: [W('f', 'Der nicht realisierte Verlust …', o2, o2[1], { s: 'vk', tip: 'Verluste zeigst du immer.', rw: o2[1] }), W('g', 'Bilanzansatz ist der …', o1, o1[1], { s: 'vk', tip: 'Der höhere, neue Wert.', rw: o1[1] }), W('h', 'Der Gewinn der Firma …', ['steigt', 'sinkt', 'bleibt gleich'], 'sinkt', { fix: 1, s: 'vk', tip: 'Es entsteht ein Aufwand.', rw: 'sinkt, weil ein Aufwand entsteht' })] }] }; };
  A.yen = () => { const P = ['Höchstwertprinzip: Verlust muss erfasst werden', '§ 256a HGB: Gewinn muss erfasst werden', 'Höchstwertprinzip: Gewinn darf nicht erfasst werden'];
    return { id: 'yen', t: 'Yen-Rechnung', q: 'Skript S. 49, Nr. 8', ang: ['Die BOS AG kauft Ware für 4.620.000 JPY (Yen).', 'Kurs am 01.11.01: 125 JPY je €', 'Kurs am 31.12.01: Fall 8.1: 120. Fall 8.2: 140', 'Fällig (ab 31.12.01) in a) 6 Wochen, b) 16 Wochen, c) 66 Wochen'], teile: [
      { t: 'Umrechnen', fs: [Z('e', 'Entstehungsbetrag', 36960, { u: '€', s: 'kurs', tip: '4.620.000 geteilt durch 125.', rw: '4.620.000 : 125 = 36.960 €' }), Z('s1', 'Stichtagswert bei 120', 38500, { u: '€', s: 'kurs', tip: '4.620.000 geteilt durch 120.', rw: '4.620.000 : 120 = 38.500 €' }), Z('s2', 'Stichtagswert bei 140', 33000, { u: '€', s: 'kurs', tip: '4.620.000 geteilt durch 140.', rw: '4.620.000 : 140 = 33.000 €' })] },
      { t: 'Fall 8.1: Kurs 120', fs: [Z('b1', 'BA für a), b) und c)', 38500, { u: '€', s: 'vk', tip: 'Die Schuld steigt. Das ist ein Verlust.', rw: 'In allen drei Fällen 38.500 €', f: [[36960, 'Einen Verlust musst du immer erfassen.']] }), W('p1', 'Prinzip', P, P[0], { s: 'vk', tip: 'Bei Schulden gewinnt der höhere Wert.', rw: P[0] })] },
      { t: 'Fall 8.2: Kurs 140', fs: [Z('b2', 'BA für a) und b)', 33000, { u: '€', s: 'vk', tip: 'Kursgewinn, bis 1 Jahr.', rw: '33.000 € (§ 256a HGB)' }), W('p2', 'Prinzip für a) und b)', P, P[1], { s: 'vk', tip: 'Kursgewinn, bis 1 Jahr.', rw: P[1] }), Z('b3', 'BA für c)', 36960, { u: '€', s: 'vk', tip: '66 Wochen sind mehr als 1 Jahr.', rw: '36.960 € bleiben', f: [[33000, '66 Wochen sind mehr als 1 Jahr.']] }), W('p3', 'Prinzip für c)', P, P[2], { s: 'vk', tip: 'Kursgewinn, über 1 Jahr.', rw: P[2] })] }] }; };
  A.bukowina = () => { const S = 1406060.61; return { id: 'bukowina', t: 'BUKOWINA AG', q: 'Skript S. 46, Nr. 3', ang: ['Rechnung vom 12.12.2018: 13.920.000 NOK (Kronen)', 'Kurs am 12.12.2018: 1 € = 9,60 NOK', 'Kurs am 31.12.2018: 1 € = 9,90 NOK', 'Nr. 3.1: Zahltag 05.04.2020. Nr. 3.2: Zahltag 15.02.2019'], teile: [
    { t: 'Umrechnen', fs: [Z('e', 'Entstehungsbetrag', 1450000, { u: '€', s: 'kurs', tip: 'Betrag geteilt durch 9,60.', rw: '13.920.000 : 9,60 = 1.450.000 €' }), Z('s', 'Stichtagswert', S, { u: '€', d: 2, s: 'kurs', tip: 'Betrag geteilt durch 9,90. Auf Cent runden.', rw: '13.920.000 : 9,90 = 1.406.060,61 €' }), W('f', 'Was ist passiert?', ['Die Schuld sinkt: Kursgewinn', 'Die Schuld steigt: Kursverlust'], 'Die Schuld sinkt: Kursgewinn', { s: 'vk', tip: 'Musst du mehr oder weniger Euro zahlen?', rw: 'Kursgewinn' })] },
    { t: '3.1: Zahltag 05.04.2020', fs: [Z('h1', 'BA nach HGB', 1450000, { u: '€', s: 'vk', tip: 'Kursgewinn und über 1 Jahr.', rw: 'Höchstwertprinzip: 1.450.000 € bleiben', f: [[S, 'Die Restlaufzeit ist über 1 Jahr. Der Gewinn darf nicht erfasst werden.']] }), Z('i1', 'BA nach IFRS', S, { u: '€', d: 2, s: 'ifrs', tip: 'Immer der Stichtagswert.', rw: '1.406.060,61 €' })] },
    { t: '3.2: Zahltag 15.02.2019', fs: [Z('h2', 'BA nach HGB', S, { u: '€', d: 2, s: 'vk', tip: 'Kursgewinn und bis 1 Jahr.', rw: '§ 256a HGB: 1.406.060,61 €', f: [[1450000, 'Die Restlaufzeit ist jetzt unter 1 Jahr.']] }), Z('i2', 'BA nach IFRS', S, { u: '€', d: 2, s: 'ifrs', tip: 'Immer der Stichtagswert.', rw: '1.406.060,61 €' })] }] }; };

  A.nettoMini = () => ({ id: 'nettoMini', t: 'Jetzt du', q: 'Mini-Aufgabe', ang: ['Fracht: 357 € brutto', 'Bezugskosten: 59,50 € brutto'], teile: [{ t: 'Netto ausrechnen', fs: [Z('a', 'Fracht netto', 300, { u: '€', s: 'netto', tip: '357 geteilt durch 1,19.', rw: '357 : 1,19 = 300 €', f: [[289.17, 'Nicht 19 % abziehen. Teile durch 1,19.']] }), Z('b', 'Bezugskosten netto', 50, { u: '€', s: 'netto', tip: '59,50 geteilt durch 1,19.', rw: '59,50 : 1,19 = 50 €', f: [[48.2, 'Nicht 19 % abziehen. Teile durch 1,19.']] })] }] });
  A.miniOe = () => ({ id: 'miniOe', t: 'Jetzt du', q: 'Mini-Aufgabe', ang: ['Einkauf 1: 20 kg für 40 €', 'Einkauf 2: 30 kg für 110 €'], teile: [{ t: 'Ø-Wert ausrechnen', fs: [Z('m', 'Summe Menge', 50, { u: 'kg', s: 'oe', tip: 'Beide Mengen zusammen.', rw: '20 + 30 = 50 kg' }), Z('w', 'Summe Wert', 150, { u: '€', s: 'oe', tip: 'Beide Beträge zusammen.', rw: '40 + 110 = 150 €' }), Z('o', 'Ø-Wert', 3, { u: '€/kg', d: 2, s: 'oe', tip: 'Summe Wert geteilt durch Summe Menge.', rw: '150 € : 50 kg = 3 €/kg', f: [[0.33, 'Umgekehrt: Teile den Wert durch die Menge.'], [2.83, 'Nicht die beiden Preise mitteln. Teile die Summen.']] })] }] });
  A.miniBa = () => ({ id: 'miniBa', t: 'Jetzt du', q: 'Mini-Aufgabe', ang: ['Ø-Wert: 3 €/kg', 'Am 31.12. liegen noch 10 kg im Lager.', 'Heute kostet 1 kg 3,50 €.'], teile: [{ t: 'Welcher Wert kommt in die Bilanz?', fs: [Z('r', 'Alter Wert (RW)', 30, { u: '€', s: 'v5', tip: 'Ø-Wert mal die 10 kg im Lager.', rw: '3 € × 10 = 30 €' }), Z('b', 'Neuer Wert (bW)', 35, { u: '€', s: 'v5', tip: 'Heutiger Preis mal die 10 kg im Lager.', rw: '3,50 € × 10 = 35 €' }), Z('a', 'Das kommt in die Bilanz (Bilanzansatz)', 30, { u: '€', s: 'v5', tip: 'Der niedrigere Wert gewinnt.', rw: '30 € ist niedriger', f: [[35, 'Das ist der höhere Wert. Der niedrigere gewinnt.']] })] }] });

  /* ---------- Einheiten ---------- */
  const X = (t, md, b) => ({ k: 'text', t, md, b }), F = (id) => ({ k: 'quiz', f: id }), QQ = (s, q, o, r, e) => ({ k: 'quiz', f: { id: '', s, q, o, r, e } });
  const G = a => ({ k: 'auf', a }), N = (n, t) => ({ k: 'neu', n, t }), O = (t, x, items, s) => ({ k: 'ordnen', t, x, items, s }), S = (...ids) => ({ k: 'satz', ids }), WD = (...th) => ({ k: 'wdh', th });
  /* Fassung 2: Diese Schritte kamen später dazu. app.js schiebt damit gemerkte Kartennummern weiter. */
  const NEU = (...l) => l.map(s => ({ ...s, neu: 1 }));
  I.FASSUNG = 2;
  const SCHRITTE = ['Zuordnung', 'Werte: RW und bW', 'Fall: steigt oder sinkt', 'Prinzip mit Begründung', 'Bilanzansatz (BA) mit Datum'];
  const SCHEMA = ['Jahresüberschuss (JÜ)', 'Gewinnvortrag dazu oder Verlustvortrag weg', 'Einstellung gesetzliche Rücklage weg', 'Einstellung andere Gewinnrücklagen weg', 'Bilanzgewinn', 'Dividende weg', 'Gewinnvortrag (neu)'];
  I.EH = [
    { n: 1, t: 'Grundlagen und Ø-Wert', d: '2026-12-26', bis: 1, min: 70, th: 'vorrat', s: [
      X('Alles beginnt mit der Bilanz', `Die **Bilanz** ist eine Tabelle vom 31.12. Dieser Tag heißt **Bilanzstichtag**.

- **Aktiva** (links): Das hat die Firma.
- **Passiva** (rechts): Daher kommt das Geld.

Rechts gibt es zwei Arten Geld:

- **Eigenkapital** gehört den Eigentümern.
- **Fremdkapital** ist geliehen. Das sind Schulden.

Beide Seiten sind immer gleich groß.`, 'bilanz'),
      QQ('v5', 'Im Lager liegt Holz für 5.000 €. Wo steht es in der Bilanz?', ['Links: Das hat die Firma', 'Rechts: Daher kommt das Geld'], 'Links: Das hat die Firma', 'Das Holz gehört der Firma. Also links.'),
      QQ('v5', 'Die Firma hat 20.000 € Schulden bei der Bank. Wo steht das?', ['Rechts: Daher kommt das Geld', 'Links: Das hat die Firma'], 'Rechts: Daher kommt das Geld', 'Schulden sind geliehenes Geld. Sie heißen Fremdkapital.'),
      X('Deine Themen sind Teile der Bilanz', `Jedes Thema stellt eine einfache Frage:

- **Vorräte:** Was ist der Rest im Lager wert?
- **Fremdwährung:** Was ist eine Rechnung in Dollar in Euro wert?
- **Kapitalerhöhung:** Wie viel Geld bringen neue Aktien?
- **Ergebnisverwendung:** Was macht die Firma mit ihrem Gewinn?`, 'themen'),
      X('Eine Regel erklärt fast alles', `Eine Firma rechnet sich lieber **zu arm als zu reich**. Das heißt **Vorsichtsprinzip**.

- Fällt ein Wert, zeigst du den Verlust **sofort**.
- Steigt ein Wert nur auf dem Papier, zeigst du den Gewinn **meistens nicht**.`),
      QQ('v5', 'Dein Holz war 15 € wert. Heute ist es nur noch 12,50 € wert. Was steht in der Bilanz?', ['12,50 €', '15 €', '13,75 €, also die Mitte'], '12,50 €', 'Der Wert ist gefallen. Den Verlust zeigst du sofort.'),
      QQ('v5', 'Dein Holz war 15 € wert. Heute ist es 18 € wert. Was steht in der Bilanz?', ['15 €', '18 €', '16,50 €, also die Mitte'], '15 €', 'Du hast noch nichts verkauft. Der Gewinn steht nur auf dem Papier.'),
      X('Brutto und netto', `Beim Kauf kommt eine Steuer dazu. Sie heißt **Umsatzsteuer**. Meist sind es 19 %.

- **Brutto:** mit Steuer
- **Netto:** ohne Steuer

In deinen Aufgaben zählt immer **netto**.

= Netto = brutto : 1,19

Beispiel: 119 € : 1,19 = **100 €**

> Falle: Zieh nicht 19 % ab. Teile immer durch 1,19.

**Bezugskosten** zahlst du für die Lieferung, z. B. **Fracht**. Sie stehen oft brutto da.`),
      G('nettoMini'),
      X('Vorräte: ein kleines Beispiel', `Eine Firma baut Tische. Holz ist ihr Hauptmaterial, also ihr **Rohstoff**. Sie kauft zweimal:

| Einkauf | Menge | Wert |
| 1 | 10 kg | 20 € |
| 2 | 10 kg | 40 € |
| Summe | 20 kg | 60 € |

= 60 € : 20 kg = 3 €/kg

Das ist der **Ø-Wert**. Er sagt, was 1 kg im Durchschnitt gekostet hat.`),
      G('miniOe'),
      X('Und was kommt in die Bilanz?', `Am 31.12. liegen noch **5 kg** Holz im Lager.

- Alter Wert, kurz **RW**: 3 € × 5 = **15 €**
- Heute kostet 1 kg nur 2,50 €. Das ist der **Marktpreis**.
- Neuer Wert, kurz **bW**: 2,50 € × 5 = **12,50 €**

> Der niedrigere Wert gewinnt. In die Bilanz kommen 12,50 €.

Der Wert in der Bilanz heißt **Bilanzansatz (BA)**.`, 'zweiwerte'),
      G('miniBa'),
      X('Die Tabelle wird länger', `In echten Aufgaben passiert mehr als ein Einkauf. Du schreibst alles in eine Tabelle:

| Vorgang | kg | € |
| Anfangsbestand (AB) | + | + |
| Einkauf | + | + |
| Rabatt, Nachlass, Skonto | | − |
| Bezugskosten, also Fracht (netto) | | + |
| Rücksendung | − | − |

- **Rabatt, Nachlass, Skonto:** Die Ware wird billiger.
- **Anfangsbestand (AB):** Das lag am 01.01. schon im Lager.
- **Schlussbestand (SB):** Das liegt am 31.12. noch da.
- **Inventur:** Die Firma zählt am 31.12. ihr Lager.

= Ø-Wert = Summe Wert : Summe Menge`),
      F('v1'), F('v2'),
      ...NEU(X('Rücksendung: Nimm den echten Preis', `Du schickst Ware zurück. Dann zählt der Preis, den du **wirklich bezahlt** hast.

Beispiel: 100 kg für 500 €, dazu 10 % Rabatt. Später gehen 20 kg zurück.

1. Rabatt abziehen: 500 € − 50 € = 450 €
2. Preis je kg: 450 € : 100 = 4,50 €
3. Rücksendung: 20 × 4,50 € = **90 €**

In der Tabelle ziehst du 20 kg **und** 90 € ab.

> Erst der Rabatt, dann die Rücksendung.`), F('v4')),
      G('nutraT'),
      ...NEU(X('Und die Fracht bei einer Rücksendung?', `Du hast 100 € Fracht bezahlt. Dann gehen 10 % der Ware zurück.

- **„Nicht gekürzt“** oder **„nicht erstattet“:** Du machst nichts. Die 100 € bleiben stehen.
- **„Anteilig gekürzt“:** Du ziehst auch 10 % der Fracht ab. Das sind 10 €.

**Anteilig** heißt: Du nimmst den gleichen Anteil wie bei der Ware.

> Lies den Satz genau. Bei „nicht gekürzt“ rechnest du nichts.`),
      X('Der Schlussbestand fehlt?', `Manchmal steht der Schlussbestand nicht da. Dann rechnest du ihn aus.

Beispiel: Anfangsbestand 700 kg, Summe Menge 5.000 kg

| Das steht in der Aufgabe | Schlussbestand |
| um 200 kg niedriger als am Jahresanfang | 700 − 200 = 500 kg |
| um 200 kg höher als am Jahresanfang | 700 + 200 = 900 kg |
| Verbrauch: 4.400 kg | 5.000 − 4.400 = 600 kg |

**Verbrauch** heißt: So viel hat die Firma benutzt. Es ist nicht mehr da.`), F('v10')),
      G('trekT')] },
    { n: 2, t: 'Vorräte: die 5 Schritte', d: '2026-12-27', min: 100, th: 'vorrat', s: [WD('basis', 'vorrat'),
      X('Alter Wert und neuer Wert', `Am 31.12. vergleichst du zwei Werte:

= RW = Ø-Wert × Schlussbestand
= bW = Marktpreis × Schlussbestand

- **RW** heißt Regelwert. Das ist der alte Wert.
- **bW** heißt beizulegender Wert. Das ist der neue Wert.

> Der niedrigere Wert gewinnt immer.`, 'zweiwerte'),
      X('Die 5 Schritte', `So schreibst du es in der Schulaufgabe auf:

1. **Zuordnung:** Der Rohstoff gehört zum **Umlaufvermögen**. Das sind Dinge, die schnell wechseln.
2. **Werte:** RW und bW ausrechnen.
3. **Fall:** RW > bW heißt Wertherabsetzung. RW < bW heißt Werterhöhung.
4. **Prinzip:** Prinzip nennen und begründen.
5. **BA:** Bilanzansatz mit Datum.

Für jeden Schritt gibt es Punkte. Lass keinen weg.

**Anlagevermögen** ist das Gegenteil von Umlaufvermögen. Es bleibt lange in der Firma, z. B. Maschinen.`),
      O('Bring die 5 Schritte in die richtige Reihenfolge', 'Tippe sie der Reihe nach an.', SCHRITTE, 'v5'),
      X('Zwei Prinzipien reichen', `**Der Wert sinkt (RW > bW):** Es gilt das **strenge Niederstwertprinzip** (§ 253 Abs. 4 HGB). Der niedrigere Wert muss angesetzt werden. Die Dauer ist egal.

**Der Wert steigt (RW < bW):** Es gilt das **Anschaffungswertprinzip** (§ 253 Abs. 1 HGB). Die Anschaffungskosten sind die Obergrenze. Der Gewinn ist nicht realisiert.

- **HGB:** Handelsgesetzbuch. Dort stehen die Regeln für die Bilanz.
- **Anschaffungskosten:** So viel hast du für die Ware bezahlt.
- **Nicht realisiert:** Der Gewinn steht nur auf dem Papier. Du hast noch nichts verkauft.
- **Höchstwertprinzip:** Das gilt nur bei Schulden. Es kommt in Einheit 7.`),
      ...NEU(X('Wie viel wurde verbraucht?', `**Verbrauch** ist alles, was nicht mehr da ist:

= Verbrauch in kg = Summe Menge − Schlussbestand
= Verbrauch in € = Summe Wert − BA

Beispiel: Die Summe ist 20 kg und 60 €. Am Ende liegen 5 kg da. Der BA ist 12,50 €.

- 20 − 5 = **15 kg** Verbrauch
- 60 € − 12,50 € = **47,50 €** Verbrauch

> Nimm für € nicht den Ø-Wert. Rechne Summe Wert minus BA.`)),
      G('nutraS'), S('S1', 'S2'), G('trekS'),
      X('Ist mehr oder weniger da?', `Die **Bestandsveränderung** vergleicht Ende und Anfang. Du rechnest in €:

= Veränderung = BA − Anfangsbestand

- Positiv heißt **Mehrung**. Am Ende ist mehr da.
- Negativ heißt **Minderung**. Am Ende ist weniger da.

Beispiel: Anfangsbestand 2.000 €, BA 3.500 €

= 3.500 − 2.000 = + 1.500 €

Das ist eine Mehrung um 1.500 €.`),
      G('trekV'),
      ...NEU(X('Wörter in langen Aufgaben', `| Wort | Bedeutung |
| Listenpreis | Preis vor dem Rabatt |
| Einstandspreis | So viel zahlt die Firma für die Ware |
| Börsenpreis | Marktpreis an der Börse |
| Treuebonus | Geld zurück vom Lieferanten |

Die **Börse** ist ein großer Handelsplatz. Mit dem Börsenpreis rechnest du wie mit dem Marktpreis.

> Einen Bonus ziehst du ab wie einen Rabatt.`)),
      G('schoki'),
      X('Was ist Skonto?', `**Skonto** ist ein kleiner Rabatt fürs schnelle Zahlen.

- Bezahlt die Firma in der Frist? Dann ziehst du Skonto ab.
- Bezahlt sie zu spät? Dann gibt es kein Skonto.

> Reihenfolge: erst Rabatt, dann Rücksendung, dann Skonto.`),
      G('fitness'),
      X('Nimm nur den Rohstoff', `Auf einer Rechnung stehen oft mehrere Dinge:

- **Rohstoff:** das Hauptmaterial, z. B. Stahl
- **Hilfsstoff:** kleines Zusatzmaterial, z. B. Schrauben
- **Betriebsstoff:** hilft nur der Maschine, z. B. Schmieröl

> Die Aufgabe fragt nach dem Rohstoff. Dann lässt du alles andere weg.`),
      F('v11'), ...NEU(F('v12')), N('vorratL', 'Jetzt mit neuen Zahlen')] },
    { n: 3, t: 'Kapitalerhöhung', d: '2026-12-28', min: 105, th: 'kap', s: [WD('vorrat', 'basis'),
      X('Eine AG braucht Geld', `Eine **Aktiengesellschaft (AG)** gehört vielen Leuten. Jeder hat Anteile. Diese Anteile heißen **Aktien**. Die Besitzer heißen **Aktionäre**. Eine AG zählt zu den **Kapitalgesellschaften**.

Braucht die AG Geld, kann sie **neue Aktien verkaufen**. Das heißt **Kapitalerhöhung**. In Aufgaben steht oft **ordentliche Kapitalerhöhung**.

Die neuen Aktien heißen **junge Aktien**.`),
      X('Der Preis teilt sich auf', `Auf der Aktie steht 5 €. Das ist der **Nennwert**. Verkauft wird sie für 8 €. Das ist der **Ausgabekurs**. Der Aufpreis von 3 € heißt **Agio**.

- Nennwert: kommt ins **Gezeichnete Kapital**, kurz **Gez. Kapital**
- Agio: kommt in die **Kapitalrücklage**
- alles zusammen: kommt auf die **Bank**

Gez. Kapital und Kapitalrücklage gehören beide zum **Eigenkapital**.

> Verwechsle sie nicht mit der Gewinnrücklage. Das ist gesparter Gewinn aus Einheit 4.`, 'aktie'),
      F('k1'), F('k2'), G('miniKap'),
      X('Was heißt 4:1?', `Das ist das **Bezugsverhältnis**. Es heißt immer **alt : jung**.

**4:1** heißt: Für 4 alte Aktien gibt es 1 junge.

Beispiel: 1.200.000 alte Aktien, Verhältnis 4:1

= 1.200.000 : 4 × 1 = 300.000 junge Aktien`),
      X('Vorwärts rechnen', `Gez. Kapital 6.000.000 €, Nennwert 5 €, 4:1, Kurs 8 €

| Schritt | Rechnung |
| Alte Aktien | 6.000.000 : 5 = 1.200.000 |
| Junge Aktien | 1.200.000 : 4 = 300.000 |
| Gez. Kapital | 300.000 × 5 € = + 1.500.000 € |
| Kapitalrücklage | 300.000 × 3 € = + 900.000 € |
| Bank | 300.000 × 8 € = + 2.400.000 € |

> Kontrolle: Gez. Kapital + Kapitalrücklage = Bank`),
      G('kap1'),
      ...NEU(X('Erhöhung um 20 %', `Manchmal steht kein Verhältnis da. Dann heißt es: „Das Gez. Kapital wird um 20 % erhöht.“

Beispiel: Gez. Kapital 60 Mio. €, Nennwert 2 €

1. Zunahme: 20 % × 60 Mio. € = 12 Mio. €
2. Junge Aktien: 12 Mio. € : 2 € = 6 Mio. Stück

Danach rechnest du weiter wie immer.

- **Tsd.** heißt Tausend. Das sind 3 Nullen.
- **Mio.** heißt Million. Das sind 6 Nullen.`)),
      G('buero'), G('creativ'),
      X('Rückwärts rechnen', `Oft siehst du nur zwei Bilanzen. Gesucht ist der Ausgabekurs.

= Junge Aktien = Zunahme Gez. Kapital : Nennwert
= Kurs = beide Zunahmen : junge Aktien

Beispiel EUROPA AG (Abi 2015): Gez. Kapital + 3.000.000 €, Kapitalrücklage + 600.000 €, Nennwert 50 €

1. 3.000.000 : 50 = 60.000 junge Aktien
2. 3.600.000 : 60.000 = **60 €** Ausgabekurs

> Achte auf die Einheit. Tsd. € heißt mal 1.000. Mio. € heißt mal 1.000.000.`),
      F('e10'),
      ...NEU(X('Was gehört zum Eigenkapital?', `Rechts in der Bilanz stehen viele Posten. Nur diese gehören zum **Eigenkapital**:

| Posten | Was ist das? |
| Gez. Kapital | Nennwert der Aktien |
| Kapitalrücklage | Agio der Aktien |
| Gewinnrücklagen | gesparter Gewinn |
| Bilanzgewinn | Gewinn, der verteilt werden kann |

**Rückstellungen** gehören zum **Fremdkapital**. Das sind Schulden, deren Höhe noch unsicher ist. Ein Beispiel sind Betriebsrenten (Pensionen).

> Rücklage = Eigenkapital. Rückstellung = Fremdkapital.`), F('k9')),
      G('holz62'),
      X('Das Fachwort dafür', `Geld aus neuen Aktien heißt **Beteiligungsfinanzierung**. Zwei Fragen helfen dir:

**Woher kommt das Geld?**

- Von außen: **Außenfinanzierung**. Das passt hier.
- Aus dem eigenen Gewinn: **Innenfinanzierung**

**Was wird aus dem Geldgeber?**

- Eigentümer: **Eigenfinanzierung**. Das passt hier.
- Gläubiger: **Fremdfinanzierung**, z. B. ein Kredit

Ein **Gläubiger** hat Geld verliehen. Er will es zurück.`),
      F('k6'),
      ...NEU(X('Neue Aktien oder Kredit?', `| Vorteile neuer Aktien | Nachteile |
| Keine festen Zinsen | Neue Aktionäre stimmen mit |
| Keine Rückzahlung | Gewinn geht an mehr Aktien |
| Mehr Eigenkapital | Dividende senkt die Steuer nicht. Zinsen schon. |

Zwei Fachwörter bringen dir Punkte:

- **Liquidität:** Die Firma kann ihre Rechnungen bezahlen.
- **Kreditwürdigkeit:** Banken leihen der Firma gern Geld.

> Schreib immer den Grund dazu: „Keine Rückzahlung. Das schont die Liquidität.“`)),
      F('k8'), S('B1'),
      ...NEU(S('B2'), X('Vier Ziele bei der Finanzierung', `Im Skript (S. 71) stehen vier Buchstaben. Das sind die Ziele:

| Ziel | Bedeutung |
| **R**entabilität | Das Geld bringt viel Gewinn |
| **U**nabhängigkeit | Fremde reden nicht mit |
| **L**iquidität | Rechnungen können bezahlt werden |
| **S**icherheit | Das Risiko ist klein |

Neue Aktien helfen bei Liquidität und Sicherheit. Bei der Unabhängigkeit schaden sie.`)),
      X('Achtung, Falle', `Manchmal gilt das Gez. Kapital in der Bilanz schon **nach** der Erhöhung.

Bei **5:2** sind dann alle Aktien zusammen **7 Teile**. Davon sind 2 Teile jung.

= Junge Aktien = alle Aktien : 7 × 2`),
      G('zweirad'), N('kapv', 'Neue Zahlen: vorwärts'), N('kapr', 'Neue Zahlen: rückwärts')] },
    { n: 4, t: 'Ergebnisverwendung', d: '2026-12-29', min: 100, th: 'erg', s: [WD('vorrat', 'kap'),
      X('Was macht die AG mit dem Gewinn?', `Eine kleine AG macht **100 € Gewinn**. Sie hat 40 Aktien.

1. Die Hälfte bleibt in der Firma: 50 € **Rücklage**.
2. 50 € sind zum Verteilen da. Das ist der **Bilanzgewinn**.
3. 50 € : 40 Aktien = 1,25 €. Abgerundet: 1 € je Aktie.
4. Die Aktionäre bekommen 40 €. Das ist die **Dividende**. Sie wird **ausgeschüttet**, also ausgezahlt.
5. 10 € bleiben übrig. Das ist der **Gewinnvortrag**.`, 'gewinn'),
      G('miniErg'),
      X('Das Schema', `In der Schulaufgabe schreibst du es immer so auf:

| Rechnung | Tsd. € |
| Jahresüberschuss (JÜ) | 900 |
| + Gewinnvortrag oder − Verlustvortrag | − 100 |
| − Einstellung gesetzliche Rücklage | − 40 |
| − Einstellung andere Gewinnrücklagen | − 380 |
| = Bilanzgewinn | 380 |
| − Dividende | − 300 |
| = Gewinnvortrag (neu) | 80 |

- **Jahresüberschuss (JÜ):** der Gewinn vom ganzen Jahr
- **Gewinnvortrag:** der Rest vom Vorjahr
- **Verlustvortrag:** das Minus vom Vorjahr
- **Einstellung:** Geld kommt in eine Rücklage.
- **Gesetzliche Rücklage:** Das Gesetz zwingt die AG zum Sparen.
- **Andere Gewinnrücklagen:** Die AG spart freiwillig.`),
      O('Bring das Schema in die richtige Reihenfolge', 'Tippe die Zeilen der Reihe nach an.', SCHEMA, 'dv'),
      X('Dividende: Lies genau', `**„Höchste Dividende in vollen Cent“**

= Bilanzgewinn : Aktien, dann abrunden, dann × Aktien

**„Höchster ganzer Prozentsatz“**

= Bilanzgewinn : Gez. Kapital × 100, dann abrunden

**„6 % Dividende“**

= 6 % × Gez. Kapital, oder je Aktie: 6 % × Nennwert

> Immer abrunden. Sonst reicht das Geld nicht.`),
      F('e2'), F('e3'),
      ...NEU(X('Drei Stände vom Eigenkapital', `**Verwendung** heißt: Der Gewinn wird verteilt. Das Beispiel ist das gleiche wie im Schema.

| Tsd. € | vorher | teil­weise | voll­ständig |
| Gez. Kapital | 5.000 | 5.000 | 5.000 |
| Kapitalrücklage | 200 | 200 | 200 |
| Gesetzliche Rücklage | 100 | 140 | 140 |
| Andere Gewinnrücklagen | 600 | 980 | 980 |
| Jahresüberschuss | 900 | weg | weg |
| Verlustvortrag | − 100 | weg | weg |
| Bilanzgewinn | | 380 | weg |
| Gewinnvortrag | | | 80 |
| Summe | 6.700 | 6.700 | 6.400 |

- **Vorher** heißt: vor Verwendung. Der ganze JÜ steht noch da.
- **Teilweise** verwendet: Die Rücklagen sind gefüllt. Der Bilanzgewinn steht da.
- **Vollständig** verwendet: Auch die Dividende ist weg. Sie ist jetzt eine Schuld.`),
      X('Geld aus dem eigenen Gewinn', `Nicht der ganze Gewinn fließt ab. Der Rest bleibt in der Firma. Das heißt **offene Selbstfinanzierung**.

= Offene Selbstfinanzierung = JÜ − Dividende

Beispiel: 900 − 300 = **600**

Das Geld kommt von innen. Es ist also **Innenfinanzierung**.`)),
      G('welt'),
      X('Eigenkapital mit allen Positionen', `Oft heißt es: „Stellen Sie das Eigenkapital mit allen Positionen dar.“ So gehst du vor:

1. Schreib Gez. Kapital und Kapitalrücklage ab. Sie bleiben gleich.
2. Rechne jede Rücklage neu: alt plus Einstellung.
3. Schreib den neuen Gewinnvortrag dazu.
4. Lass JÜ und Bilanzgewinn weg.
5. Bilde die Summe.

So machst du es nach **vollständiger** Verwendung. Nach **teilweiser** steht statt Schritt 3 der Bilanzgewinn da.

= Kontrolle: Summe vorher − Dividende = Summe nachher

Im Beispiel: 6.700 − 300 = 6.400`),
      ...NEU(X('Wenn der Gewinn nicht reicht', `Die AG will 360 Dividende zahlen. Sie hat aber nur 300 Gewinn. Also holt sie 60 aus einer Rücklage. Das heißt **Entnahme**.

| Rechnung | Tsd. € |
| Jahresüberschuss | 300 |
| + Entnahme aus anderen Gewinnrücklagen | + 60 |
| = Bilanzgewinn | 360 |
| − Dividende | − 360 |
| = Gewinnvortrag (neu) | 0 |

> Einstellung: Geld geht in die Rücklage. Entnahme: Geld kommt heraus.`)),
      G('holz65'), F('e8'), N('divi', 'Jetzt mit neuen Zahlen')] },
    { n: 5, t: 'Rücklagen: § 150 und § 58', d: '2026-12-31', min: 105, th: 'erg', s: [WD('erg', 'kap'),
      X('Das Gesetz zwingt zum Sparen', `Eine AG muss für schlechte Zeiten sparen. Das steht in **§ 150 AktG**.

Sie spart, bis das hier erreicht ist:

= Kapitalrücklage + gesetzliche Rücklage = 10 % vom Gez. Kapital

Danach muss sie nichts mehr einstellen.

- **AktG:** Aktiengesetz
- **Grundkapital:** So heißt das Gez. Kapital im Gesetz.`, 'grenze'),
      X('§ 150 Schritt für Schritt', `Gez. Kapital 5.000, Kapitalrücklage 200, gesetzliche Rücklage 100, JÜ 900, Verlustvortrag 100

1. Grenze: 10 % × 5.000 = **500**
2. Vorhanden: 200 + 100 = **300**
3. Grenze erreicht? Nein. (Wenn ja: Einstellung 0.)
4. 5 % × (JÜ − Verlustvortrag): 5 % × (900 − 100) = **40**
5. Lücke: 500 − 300 = 200. Die 40 passen.

> Nimm nie mehr als die Lücke.`),
      G('nur150a'), G('nur150b'), F('e5'), S('R1'),
      X('§ 58: höchstens die Hälfte', `Der Vorstand leitet die AG. Der Aufsichtsrat kontrolliert ihn. Beide zusammen dürfen noch mehr zurücklegen. **§ 58 AktG** sagt: höchstens die Hälfte.

= 50 % × (JÜ − Verlustvortrag − Einstellung gesetzliche Rücklage)

Beispiel: 50 % × (900 − 100 − 40) = **380**

> Ein Gewinnvortrag zählt hier nicht mit.

Der Gewinn, den die Firma zeigt, heißt **Gewinnausweis**. Soll er klein sein? Dann nimm die volle Hälfte.`),
      F('e7'), G('nur58'), G('buerofit'), G('wertholz'),
      ...NEU(X('Rückwärts: Der Jahresüberschuss fehlt', `Du siehst zwei Bilanzen nach teilweiser Verwendung. Gesucht ist der JÜ 2026. Dann läuft das Schema rückwärts:

= JÜ = Bilanzgewinn + Einstellungen − Gewinnvortrag

| Tsd. € | 2025 | 2026 |
| Gez. Kapital | 5.000 | 5.000 |
| Gesetzliche Rücklage | 100 | 140 |
| Andere Gewinnrücklagen | 600 | 980 |
| Bilanzgewinn | 270 | 400 |

Dividende für 2025: 5 %

1. Dividende 2025: 5 % × 5.000 = 250
2. Gewinnvortrag aus 2025: 270 − 250 = 20
3. Einstellungen 2026: 40 + 380 = 420
4. JÜ 2026: 400 + 420 − 20 = **800**

> Die Einstellung siehst du an der Rücklage: neu minus alt.

Gab es einen Verlustvortrag? Den rechnest du dazu.`), F('e11'), G('juer1')),
      N('erg', 'Jetzt alles zusammen mit neuen Zahlen')] },
    { n: 6, t: 'Fremdwährung: Forderungen', d: '2027-01-03', min: 95, th: 'ford', s: [WD('erg', 'vorrat'),
      X('Eine Rechnung in Dollar', `Du verkaufst Ware für **120 USD**. Der Kunde zahlt erst später.

Am Rechnungstag gilt: 1 € = 1,20 USD

= 120 : 1,20 = 100 €

Bis zum 31.12. ändert sich der Kurs. Dann ist die Rechnung mehr oder weniger wert.`),
      X('So rechnest du um', `Der **Wechselkurs**, kurz Kurs, sagt: So viel Fremdwährung bekommst du für 1 €.

= Euro = Fremdwährung : Kurs
= Kurs = Fremdwährung : Euro

> Falle: Rechne nie mal, wenn der Kurs „1 € = …“ heißt.`),
      F('f1'), G('kurs1'),
      X('Vier Wörter', `- **Forderung:** Ein Kunde schuldet dir Geld. Sie gehört zum Umlaufvermögen.
- **Entstehungsbetrag:** Wert am Rechnungstag. Das ist der alte Wert.
- **Stichtagswert:** Wert am 31.12. Das ist der neue Wert.
- **Restlaufzeit (RLZ):** Zeit vom 31.12. bis zum Zahltag.`),
      F('f2'), QQ('rlz', 'Stichtag 31.12.2026, Zahltag 31.12.2027. Restlaufzeit?', ['bis 1 Jahr', 'über 1 Jahr'], 'bis 1 Jahr', 'Genau 1 Jahr zählt noch als „bis 1 Jahr“.'),
      X('Die Regel nach HGB', `Frag dich zuerst: **Verlust oder Gewinn?**

- **Kursverlust:** Du nimmst immer den Stichtagswert.
- **Kursgewinn:** Jetzt zählt die Restlaufzeit.

> Nur bei Kursgewinn und über 1 Jahr bleibt der alte Wert.`, 'baum'),
      ...NEU(X('Welches Prinzip nennst du?', `Zwei Prinzipien kennst du schon von den Vorräten. Neu ist **§ 256a HGB**.

| Die Forderung | So begründest du |
| sinkt | strenges Niederstwertprinzip |
| steigt, bis 1 Jahr | § 256a HGB: Gewinn muss erfasst werden |
| steigt, über 1 Jahr | Anschaffungswertprinzip |

**§ 256a HGB** ist eine Ausnahme vom Vorsichtsprinzip. Der Zahltag ist nah. Deshalb zeigst du sogar den Gewinn.`)),
      F('f4'), F('f5'), F('f6'), G('creativF'), S('F1', 'F2', 'F3'), G('transyl'),
      X('Was passiert mit dem Gewinn?', `- Kursverlust erfasst: Es entsteht ein **Aufwand**. Der Gewinn sinkt.
- Kursgewinn erfasst: Es entsteht ein **Ertrag**. Der Gewinn steigt.
- Kursgewinn nicht erfasst: Der Gewinn bleibt gleich.`),
      ...NEU(X('Starker Euro, schwacher Euro', `Ein Kunde schuldet dir 120 USD. Am Rechnungstag gilt 1 € = 1,20 USD. Das sind 100 €.

| Kurs am 31.12. | Der Euro ist | Deine Forderung |
| 1 € = 1,50 USD | stärker | 80 €, Verlust |
| 1 € = 1,00 USD | schwächer | 120 €, Gewinn |

> Starker Euro: Eine Forderung in Dollar ist weniger wert.

Fehlt der Kurs? Dann rechnest du rückwärts:

= Kurs = Fremdwährung : Wert in Euro`)),
      G('uluru'), G('stahl'), N('foH', 'Jetzt mit neuen Zahlen')] },
    { n: 7, t: 'Verbindlichkeiten und IFRS', d: '2027-01-04', min: 100, th: 'verb', s: [WD('ford', 'erg', 'kap'),
      X('Jetzt schuldest du das Geld', `Du kaufst Ware für **120 USD** und zahlst später. Am Rechnungstag sind das 100 €. So eine Schuld heißt **Verbindlichkeit**. Sie gehört zum Fremdkapital.

| Kurs am 31.12. | Deine Schuld | |
| 1 € = 1,00 USD | 120 € | mehr Schuld: Verlust |
| 1 € = 1,50 USD | 80 € | weniger Schuld: Gewinn |

> Bei Schulden ist es umgekehrt: Steigt der Wert, ist das schlecht.`),
      ...NEU(F('s6'), X('Forderung oder Verbindlichkeit?', `Prüf das in jeder Aufgabe zuerst. Sonst ist das ganze Prinzip falsch.

| In der Aufgabe steht | Das ist es |
| verkauft Ware, Ausgangsrechnung | Forderung |
| kauft Ware, Eingangsrechnung | Verbindlichkeit |

**Schon ein Teil bezahlt?** Dann bewertest du nur den Rest.

Beispiel: 10.000 USD Schuld, davon sind 4.000 USD bezahlt. Kurs am 31.12.: 1 € = 1,20 USD

= 6.000 : 1,20 = 5.000 €`), F('s7')),
      X('Das Höchstwertprinzip', `Bei Schulden bist du vorsichtig, wenn du den **höheren** Wert zeigst.

| Die Schuld | BA nach HGB |
| steigt | Stichtagswert |
| sinkt, bis 1 Jahr | Stichtagswert (§ 256a HGB) |
| sinkt, über 1 Jahr | Entstehungsbetrag |

> Es ist die gleiche Ausnahme: Kursgewinn und über 1 Jahr.`, 'baum'),
      F('s1'), F('s2'), G('mad'), S('V1', 'V2', 'V3'), G('luecken'), G('yen'),
      X('Und nach IFRS?', `**HGB** ist das deutsche Gesetz. Es schützt die **Gläubiger**. Das sind Leute, denen die Firma Geld schuldet.

**IFRS** sind internationale Regeln. Sie zeigen **Investoren** den aktuellen Wert.

> IFRS: Es gilt immer der Stichtagswert.

Der Kurs vom 31.12. heißt auch **Stichtagskurs**.

HGB und IFRS unterscheiden sich nur in einem Fall: **Kursgewinn und über 1 Jahr**.`),
      F('s5'),
      ...NEU(X('HGB und IFRS vergleichen', `| Frage | HGB | IFRS |
| Ziel | Gläubiger schützen | Investoren informieren |
| Kursverlust | erfassen | erfassen |
| Kursgewinn, bis 1 Jahr | erfassen | erfassen |
| Kursgewinn, über 1 Jahr | nicht erfassen | erfassen |

Steht „nach HGB und IFRS“ in der Aufgabe? Dann schreib **zwei** Bilanzansätze auf.

> Die AG will wenig Gewinn zeigen? Beim Kursgewinn über 1 Jahr nimmt sie HGB.`)),
      G('bukowina'), S('I1', 'I2'), ...NEU(S('I3')),
      X('Junge Aktien bekommen oft weniger', `Junge Aktien gibt es erst seit der Kapitalerhöhung. Deshalb bekommen sie oft nur einen Teil der Dividende. Das heißt **zeitanteilig**.

= Teil = Monate seit der Erhöhung : 12

Beispiel: Erhöhung am 01.07., also 6 von 12 Monaten. Junge Aktien zählen **halb**.

100 alte Aktien, 40 junge Aktien, Bilanzgewinn 240 €:

1. Aktien zählen: 100 + 40 × 0,5 = 120
2. Dividende je alte Aktie: 240 € : 120 = **2 €**
3. Dividende je junge Aktie: 2 € × 0,5 = **1 €**`),
      ...NEU(X('Welche Monate zählen?', `Zähl bis Dezember. Im Skript (S. 84) zählt der Monat der Erhöhung mit.

| Erhöhung im | Das bekommen junge Aktien |
| Juli | 6 von 12 Monaten, also die Hälfte |
| September | 4 von 12 Monaten, also ein Drittel |
| Oktober | 3 von 12 Monaten, also ein Viertel |

Steht da **„voll dividendenberechtigt“**? Dann bekommen junge Aktien so viel wie alte.

> Lies diesen Satz genau. Er ändert die ganze Dividende.`), F('e12')),
      G('bos'), N('vk', 'Jetzt mit neuen Zahlen')] },
    { n: 8, t: 'Probe 1: VESTA AG', d: '2027-01-05', min: 100, probe: 'p1', s: [{ k: 'probe', p: 'p1' }] },
    { n: 9, t: 'Fehler üben', d: '2027-01-07', min: 90, th: 'erg', s: [{ k: 'schwach', n: 4 }, G('haman'), ...NEU(N('juer', 'Rückwärts zum Jahresüberschuss')), N('erg', 'Zum Schluss: alles zusammen')] },
    { n: 10, t: 'Probe 2: TALWIND AG', d: '2027-01-10', min: 100, probe: 'p2', s: [{ k: 'probe', p: 'p2' }] },
    { n: 11, t: 'Wiederholen', d: '2027-01-11', min: 45, th: 'basis', s: [
      O('Die 5 Schritte aus dem Kopf', 'Tippe sie der Reihe nach an.', SCHRITTE, 'v5'), O('Das Schema aus dem Kopf', 'Tippe die Zeilen der Reihe nach an.', SCHEMA, 'dv'),
      S('S1', 'S2', 'F1', 'F2', 'F3', 'V1', 'V2', 'V3', 'I1', 'R1'), ...NEU(S('I3', 'B2')), { k: 'schwach', n: 2 },
      X('So holst du morgen alle Punkte', `- **Ermitteln, Berechnen:** Rechenweg, Ergebnis und Einheit
- **Begründen:** Prinzip nennen und einen Satz dazu
- **Erläutern:** Unterschied in ganzen Sätzen
- **Geben Sie an:** Nur das Ergebnis

**Zeit:** 2 Minuten pro Punkt (BE). Bleibst du hängen, mach weiter und komm zurück.

**Einpacken:** Taschenrechner, Lineal, zwei Stifte. Nimm die Merkhilfe mit, wenn sie erlaubt ist.`)] }];

  /* ---------- Proben ---------- */
  const vesta1 = () => E.vorrat({ id: 'vesta1', t: 'Aufgabe 1', st: '31.12.2025', sb: 450, mp: 10.2, kurz: 1, be: 1, bv: 1, ang: [], rows: [{ l: 'Anfangsbestand', i: '190 kg', m: 190, w: 2337 }, { l: '15.04. Einkauf', i: '1.400 kg', m: 1400, w: 17500 }, { l: 'Fracht', i: '436,73 € : 1,19', w: 367 }, { l: '21.04. Preisnachlass', i: '20 % von 17.500 €', w: -3500 }, { l: '25.08. Einkauf', i: '300 kg × 11,80 €', m: 300, w: 3540 }, { l: 'Bezugskosten', i: '27,37 € : 1,19', w: 23 }, { l: 'Rücksendung', i: '30 %: 90 kg × 11,80 €', m: -90, w: -1062 }, { l: '02.11. Einkauf', i: 'nur das Carbon', m: 100, w: 1030 }] });
  const tal1 = () => E.vorrat({ id: 'tal1', t: 'Aufgabe 1', st: '31.12.2026', sb: 750, mp: 8.7, kurz: 1, be: 1, bv: 1, ang: [], rows: [{ l: 'Anfangsbestand', i: '500 kg', m: 500, w: 4100 }, { l: '12.03. Einkauf', i: '2.000 kg × 8,50 €', m: 2000, w: 17000 }, { l: 'Fracht', i: '357,00 € : 1,19', w: 300 }, { l: '18.03. Preisnachlass', i: '10 % von 17.000 €', w: -1700 }, { l: '09.07. Einkauf', i: '1.500 kg × 8,90 €', m: 1500, w: 13350 }, { l: 'Bezugskosten', i: '166,60 € : 1,19', w: 140 }, { l: '14.07. Rücksendung', i: '20 %: 300 kg × 8,90 €', m: -300, w: -2670 }, { l: '04.11. Einkauf', i: 'nur Aluminium', m: 800, w: 7280 }] });
  const vesta3 = () => E.ergebnis({ gk: 18000, nw: 10, kr: 1850, gr: 80, agr: 2500, gv: 10, jue: 5200, div: '10cent', be: 1, ek: 1 });
  const tal3 = () => E.ergebnis({ gk: 10000, nw: 5, kr: 700, gr: 240, agr: 2000, gv: 12, jue: 2420, div: 'cent', jung: 400000, anteil: 0.5, be: 1, ek: 1 });
  I.PROBEN = {
    p1: { t: 'Probe 1: VESTA AG', ziel: 22, max: 32, min: 65, intro: 'Die **VESTA AG** mit Sitz in Oberpfaffenhofen ist ein führender europäischer Hersteller von Komponenten für die Luft- und Raumfahrtindustrie. Das Unternehmen gilt als große Kapitalgesellschaft im Sinne des Handelsgesetzbuches (HGB). Die Bewertung erfolgt nach den Vorschriften des HGB (Geschäftsjahr 01.01. bis 31.12.). Die VESTA AG schöpft stets alle Möglichkeiten aus, um den Gewinnausweis zu minimieren.', auf: () => { const v = vesta1(), e = vesta3(); return [
      { t: 'Aufgabe 1', be: 10, md: `Die VESTA AG bezieht den Rohstoff Carbon über die SGL Carbon. Es liegt folgende (letzte) Rechnung vom 02.11.2025 vor:

| Bezeichnung | kg | €/kg netto | Gesamt netto |
| Carbon (Rohstoff) | 100 | 10,30 | 1.030,00 € |
| Spezialschrauben (Hilfsstoff) | 50 | 8,90 | 445,00 € |
| Spezialnieten (Hilfsstoff) | 80 | 7,90 | 632,00 € |

Weiterhin sind folgende Vorgänge zu berücksichtigen:

Die erste Lieferung des Rohstoffes erfolgte am 15.04.2025 zum Einstandspreis von insgesamt 17.500,00 € netto. Es wurden 1.400 kg Carbon geliefert. Dabei fielen Frachtkosten in Höhe von 436,73 € (brutto) an.

Am 21.04.2025 wurde aufgrund eines Farbfehlers ein Preisnachlass von 20 % auf die Ware aus der Lieferung vom 15.04.2025 gewährt.

Am 25.08.2025 erfolgte eine weitere Lieferung über 300 kg zu 11,80 € netto pro Kilo. Auf der Rechnung wurden zusätzlich 27,37 € (brutto) Bezugskosten ausgewiesen. Aufgrund eines Mangels müssen 30 % der Ware zurückgesendet werden. Die Bezugskosten wurden dabei nicht anteilsmäßig gekürzt.

Laut Schlussbilanz vom 31.12.2024 waren 190 kg Carbon im Lager, die mit 2.337,00 € angesetzt wurden. Durch die Inventur am 31.12.2025 wurde ein Schlussbestand von 450 kg Carbon ermittelt. Der Marktpreis beläuft sich auf 10,20 €/kg.`, teile: [
        { nr: '1.1', q: 'Ermitteln und begründen Sie unter Nennung des anzuwendenden Prinzips den Bilanzansatz des Rohstoffes zum 31.12.2025.', be: 8, fs: [...v.teile[0].fs, ...v.teile[1].fs], tab: v.teile[0].rows },
        { nr: '1.2', q: 'Ermitteln Sie Art und Höhe der wertmäßigen Bestandsveränderung von Carbon in Euro.', be: 2, fs: v.teile[2].fs }] },
      { t: 'Aufgabe 2', be: 8, md: `Die VESTA AG hat am 13. November 2025 hochwertige Fremdbauteile von einem Schweizer Unternehmen gekauft. Die Eingangsrechnung beläuft sich auf 88.000,00 CHF (Schweizer Franken). Der Wechselkurs betrug an diesem Tag 1,00 EUR = 0,9244 CHF. Die Zahlung wird am 20. Januar 2027 fällig. Die Rechnung ist am 31.12.2025 noch offen. Der Wechselkurs zum Bilanzstichtag beträgt 1 EUR = 0,93 CHF.`, teile: [
        { nr: '2.1', q: 'Ermitteln und begründen Sie die Höhe des Bilanzansatzes der Fremdwährungsverbindlichkeit zum 31.12.2025 nach HGB und IFRS.', be: 5, fs: [
          Z('eb', 'Entstehungsbetrag', 95196.88, { u: '€', d: 2, be: 1, s: 'kurs', rw: '88.000 : 0,9244 = 95.196,88 €' }), Z('sw', 'Stichtagswert', 94623.66, { u: '€', d: 2, be: 1, s: 'kurs', rw: '88.000 : 0,93 = 94.623,66 €' }),
          T('sz2', 'Begründung für HGB und IFRS', 'HGB: Es gilt das Höchstwertprinzip. Die Restlaufzeit ist über 1 Jahr. Der nicht realisierte Gewinn darf nicht erfasst werden. IFRS: Es gilt immer der Stichtagskurs.', ['HGB: Höchstwertprinzip, Restlaufzeit über 1 Jahr, Gewinn darf nicht erfasst werden', 'IFRS: Es gilt immer der Stichtagskurs'], { be: 2, s: 'satz' }),
          Z('bh', 'BA nach HGB', 95196.88, { u: '€', d: 2, be: 0.5, s: 'vk', rw: 'Der höhere Wert bleibt: 95.196,88 €' }), Z('bi', 'BA nach IFRS', 94623.66, { u: '€', d: 2, be: 0.5, s: 'ifrs', rw: 'Stichtagswert: 94.623,66 €' })] },
        { nr: '2.2', q: 'Erläutern Sie die Unterschiede der Bewertungsmethode zwischen der Rechnungslegung nach HGB und nach IFRS. Treffen Sie eine begründete Entscheidung, ob im vorliegenden Fall HGB oder IFRS zu bevorzugen ist, um einen möglichst geringen Gewinn auszuweisen.', be: 3, fs: [
          T('sz3', 'Deine Erläuterung', 'HGB schützt die Gläubiger. Es gilt das Vorsichtsprinzip. Bei einer Restlaufzeit über 1 Jahr dürfen nicht realisierte Gewinne nicht erfasst werden. IFRS informiert die Investoren. Es gilt immer der aktuelle Wert. Auch nicht realisierte Gewinne werden erfasst. Entscheidung: HGB. Nach IFRS entsteht ein Ertrag von 573,22 €. Nach HGB entsteht kein Ertrag. So ist der Gewinn niedriger.', ['HGB erklärt: Vorsichtsprinzip, Gewinn über 1 Jahr nicht erfassen', 'IFRS erklärt: immer der Stichtagswert, auch nicht realisierte Gewinne', 'Entscheidung HGB mit Grund: kein Ertrag, also weniger Gewinn'], { be: 3, s: 'ifrs' })] }] },
      { t: 'Aufgabe 3', be: 14, md: `Die Bilanzen der VESTA AG weisen jeweils zum 31.12. folgende Passivpositionen aus (Werte in Tsd. €):

| Passivpositionen | 2023 | 2024 |
| Gezeichnetes Kapital | 12.000 | 18.000 |
| Kapitalrücklage | 1.500 | 1.850 |
| Gesetzliche Rücklage | 80 | 80 |
| Andere Gewinnrücklagen | 900 | 2.500 |
| Gewinnvortrag | 20 | 10 |
| Jahresüberschuss | 3.500 | 5.200 |
| Pensionsrückstellungen | 9.000 | 9.500 |
| Sonstige Rückstellungen | 2.500 | 2.800 |
| Langfristige Verbindlichkeiten | 14.000 | 15.500 |
| Verbindlichkeiten aus Lieferung/Leistung | 10.500 | 11.200 |
| Sonst. kurzfristige Verbindlichkeiten | 8.000 | 8.870 |
| Summe der Passiva | 62.000 | 75.510 |

Alle Aktien haben einen Nennwert von 10,00 € je Aktie. Am 15.02.2024 erfolgte eine ordentliche Kapitalerhöhung.

Die Einstellung in die gesetzliche Rücklage erfolgt nach den Vorschriften des § 150 Aktiengesetz (AktG). Darüber hinaus soll für das Jahr 2024 unter Berücksichtigung des § 58 AktG der höchstmögliche Teil des Jahresüberschusses im Unternehmen gehalten werden. Der verbleibende Betrag soll als höchstmögliche Dividende, gerundet auf volle 10 Ct, ausgeschüttet werden, wobei die neuen Aktien voll dividendenberechtigt sind.`, teile: [
        { nr: '3.1', q: 'Erstellen Sie für das Geschäftsjahr 2024 die vollständige Ergebnisverwendungsrechnung und überprüfen Sie die Einstellung in die gesetzliche Rücklage rechnerisch.', be: 8, fs: [...e.teile[0].fs, ...e.teile[1].fs, ...e.teile[2].fs] },
        { nr: '3.2', q: 'Stellen Sie das Eigenkapital zum 01.01.2025 mit allen Positionen dar, wenn die Ergebnisverwendung wie in 2024 geplant beschlossen wurde.', be: 3, fs: e.teile[3].fs },
        { nr: '3.3', q: 'Im März des Jahres 2025 hat die VESTA AG erneut eine ordentliche Kapitalerhöhung im Verhältnis 3:1 durchgeführt. Der Ausgabekurs je junger Aktie betrug 11,50 €. Geben Sie die Höhe der betroffenen Bilanzpositionen nach der Ausgabe junger Aktien an.', be: 3, fs: [
          Z('kj', 'Junge Aktien', 600000, { u: 'Stück', be: 1, s: 'kv', rw: '1.800.000 : 3 = 600.000' }), Z('kg', 'Gez. Kapital (neu)', 24000, { u: 'Tsd. €', be: 1, s: 'kv', rw: '600.000 × 10 € = 6.000 Tsd. €. Neu: 18.000 + 6.000 = 24.000' }), Z('kk', 'Kapitalrücklage (neu)', 2750, { u: 'Tsd. €', be: 1, s: 'kv', rw: '600.000 × 1,50 € = 900 Tsd. €. Neu: 1.850 + 900 = 2.750' })] }] }]; } },
    p2: { t: 'Probe 2: TALWIND AG', ziel: 28, max: 32, min: 65, intro: 'Die **TALWIND AG** baut Fahrradanhänger. Sie ist eine große Kapitalgesellschaft und bilanziert nach HGB. Sie will den Gewinnausweis so gering wie möglich halten. (Firma und Zahlen sind erfunden. Der Aufbau ist wie beim VESTA-Blatt.)', auf: () => { const v = tal1(), e = tal3(); return [
      { t: 'Aufgabe 1', be: 10, md: `Bewertet wird der Rohstoff Aluminium. Es liegen folgende Daten vor:

- Schlussbilanz 31.12.2025: 500 kg Aluminium, angesetzt mit 4.100,00 €.
- 12.03.2026: Lieferung über 2.000 kg zu 8,50 €/kg netto. Die Frachtkosten betragen 357,00 € (brutto).
- 18.03.2026: Preisnachlass von 10 % auf die Ware vom 12.03.2026 wegen Kratzern.
- 09.07.2026: Lieferung über 1.500 kg zu 8,90 €/kg netto. Die Bezugskosten betragen 166,60 € (brutto).
- 14.07.2026: 20 % der Ware vom 09.07.2026 gehen wegen eines Mangels zurück. Die Bezugskosten werden nicht gekürzt.
- 04.11.2026: letzte Rechnung des Jahres:

| Bezeichnung | kg | €/kg netto | Gesamt netto |
| Aluminium (Rohstoff) | 800 | 9,10 | 7.280,00 € |
| Nieten (Hilfsstoff) | 60 | 6,50 | 390,00 € |
| Schmierfett (Betriebsstoff) | 40 | 4,20 | 168,00 € |

Der Bestand am 31.12.2026 ist um 250 kg höher als am Jahresanfang. Der Marktpreis am 31.12.2026 beträgt 8,70 €/kg.`, teile: [
        { nr: '1.1', q: 'Ermitteln und begründen Sie den Bilanzansatz des Rohstoffes Aluminium zum 31.12.2026.', be: 8, fs: [...v.teile[0].fs, ...v.teile[1].fs], tab: v.teile[0].rows },
        { nr: '1.2', q: 'Ermitteln Sie Art und Höhe der wertmäßigen Bestandsveränderung.', be: 2, fs: v.teile[2].fs }] },
      { t: 'Aufgabe 2', be: 8, md: `Am 10.11.2026 verkauft die TALWIND AG Anhänger an einen Kunden in den USA. Die Rechnung lautet auf 138.000,00 USD. Der Wechselkurs beträgt an diesem Tag 1,00 EUR = 1,20 USD. Die Zahlung ist am 15.02.2028 fällig. Am 31.12.2026 ist die Rechnung noch offen. Der Wechselkurs beträgt dann 1,00 EUR = 1,15 USD.`, teile: [
        { nr: '2.1', q: 'Ermitteln und begründen Sie den Bilanzansatz der Forderung zum 31.12.2026 nach HGB und nach IFRS.', be: 5, fs: [
          Z('eb', 'Entstehungsbetrag', 115000, { u: '€', be: 1, s: 'kurs', rw: '138.000 : 1,20 = 115.000 €' }), Z('sw', 'Stichtagswert', 120000, { u: '€', be: 1, s: 'kurs', rw: '138.000 : 1,15 = 120.000 €' }),
          T('sz2', 'Begründung für HGB und IFRS', 'HGB: Es gilt das Anschaffungswertprinzip. Die Restlaufzeit ist über 1 Jahr. Der nicht realisierte Gewinn darf nicht erfasst werden. IFRS: Es gilt immer der Stichtagskurs.', ['HGB: Anschaffungswertprinzip, Restlaufzeit über 1 Jahr, Gewinn darf nicht erfasst werden', 'IFRS: Es gilt immer der Stichtagskurs'], { be: 2, s: 'satz' }),
          Z('bh', 'BA nach HGB', 115000, { u: '€', be: 0.5, s: 'fo', rw: 'Es bleibt beim Entstehungsbetrag: 115.000 €' }), Z('bi', 'BA nach IFRS', 120000, { u: '€', be: 0.5, s: 'ifrs', rw: 'Stichtagswert: 120.000 €' })] },
        { nr: '2.2', q: 'Angenommen, die Zahlung ist schon am 15.02.2027 fällig. Ermitteln und begründen Sie den Bilanzansatz nach HGB. Geben Sie auch die Wirkung auf den Gewinn an.', be: 3, fs: [
          Z('b2', 'BA nach HGB', 120000, { u: '€', be: 1, s: 'fo', rw: 'Restlaufzeit unter 1 Jahr: 120.000 €' }), T('sz3', 'Begründung', 'Die Restlaufzeit ist jetzt unter 1 Jahr. Nach § 256a HGB muss der nicht realisierte Gewinn erfasst werden.', ['§ 256a HGB: Restlaufzeit unter 1 Jahr, der Gewinn muss erfasst werden'], { be: 1, s: 'satz' }), Z('er', 'Ertrag, also mehr Gewinn', 5000, { u: '€', be: 1, s: 'fo', rw: '120.000 − 115.000 = 5.000 €' })] }] },
      { t: 'Aufgabe 3', be: 14, md: `Die Bilanzen der TALWIND AG zeigen zum 31.12. vor Ergebnisverwendung folgende Werte (in Tsd. €):

| Passivposition | 2025 | 2026 |
| Gezeichnetes Kapital | 8.000 | 10.000 |
| Kapitalrücklage | 500 | 700 |
| Gesetzliche Rücklage | 150 | 240 |
| Andere Gewinnrücklagen | 1.200 | 2.000 |
| Gewinnvortrag | 30 | 12 |
| Jahresüberschuss | 1.800 | 2.420 |

Alle Aktien haben einen Nennwert von 5,00 €. Am 01.07.2026 gab es eine ordentliche Kapitalerhöhung. Die jungen Aktien bekommen für 2026 nur die halbe Dividende.

Die Einstellung in die gesetzliche Rücklage erfolgt nach § 150 AktG. In die anderen Gewinnrücklagen kommt der höchstmögliche Betrag nach § 58 AktG. Der Rest wird als höchstmögliche Dividende in vollen Cent ausgeschüttet.`, teile: [
        { nr: '3.1', q: 'Erstellen Sie für 2026 die vollständige Ergebnisverwendungsrechnung. Prüfen Sie dabei die gesetzliche Rücklage rechnerisch.', be: 8, fs: [...e.teile[0].fs, ...e.teile[1].fs, ...e.teile[2].fs] },
        { nr: '3.2', q: 'Stellen Sie das Eigenkapital nach vollständiger Ergebnisverwendung mit allen Positionen dar.', be: 3, fs: e.teile[3].fs },
        { nr: '3.3', q: 'Ermitteln Sie Bezugsverhältnis und Ausgabekurs der Kapitalerhöhung 2026. Geben Sie Höhe und Fachbegriff der Finanzierungsart an.', be: 3, fs: [
          W('ve', 'Bezugsverhältnis', ['4:1', '1:4', '5:1'], '4:1', { be: 1, s: 'kr', rw: '1.600.000 : 400.000 = 4:1' }), Z('ku', 'Ausgabekurs', 5.5, { u: '€', d: 2, be: 1, s: 'kr', rw: '2.200.000 € : 400.000 = 5,50 €' }),
          Z('bf', 'Höhe der Finanzierung', 2200, { u: 'Tsd. €', be: 0.5, s: 'bf', rw: '2.000 + 200 = 2.200 Tsd. €' }), W('bn', 'Fachbegriff', ['Beteiligungsfinanzierung', 'Selbstfinanzierung', 'Kreditfinanzierung'], 'Beteiligungsfinanzierung', { be: 0.5, s: 'bf', rw: 'Beteiligungsfinanzierung (Außen- und Eigenfinanzierung)' })] }] }]; } } };

  E.neu.divi = () => { for (; ;) {
    const a = E.neu.erg(), o = a.o; if (a.erg.luecke > 0) continue; const agrE = Math.floor(o.jue * 0.4 / 10) * 10, p = { ...o, id: 'g-divi', einst: 0, agrE, p150: false, ek: 1 }, r = E.erg(p);
    if ((o.div === '10cent' && r.st < 0.1) || (o.div === 'cent' && r.st < 0.02) || (o.div === 'prozent' && r.pro < 1)) continue;
    p.ang = [...o.ang.slice(0, 9), 'Die gesetzliche Rücklage ist hoch genug. Dort kommt nichts dazu.', `In die anderen Gewinnrücklagen kommen ${E.z(agrE)} Tsd. €.`, o.ang[11]]; return E.ergebnis(p); } };

  /* Ab welcher Einheit eine Frage oder ein Satz bekannt ist */
  const AB = { basis: 1, vorrat: 1, kap: 3, erg: 4, ford: 6, verb: 7, v6: 2, v12: 2, e11: 5, e12: 7, v7: 2, v8: 2, v9: 2, v11: 2, e4: 5, e5: 5, e6: 5, e7: 5, e10: 3, S1: 2, S2: 2, R1: 5 };
  I.FRAGEN.forEach(f => { f.ab = AB[f.id] || AB[f.th]; });
  Object.entries(I.SAETZE).forEach(([k, x]) => { x.ab = AB[k] || AB[x.th]; });

  g.I = I;
  if (typeof module !== 'undefined') module.exports = I;
})(typeof globalThis !== 'undefined' ? globalThis : this);
