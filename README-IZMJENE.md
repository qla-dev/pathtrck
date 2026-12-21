# SmartFreight — kompaktniji prikaz

Izmjene od 20. decembra 2026. obuhvataju navigaciju, tabele i detalje tereta u SmartFreightu. Širina bočnog menija i razmaci između elemenata usklađeni su s aplikacijom Deklarant.ba. Backend, baza podataka i izvorni kod Deklaranta ostali su nepromijenjeni.

## Lokalni pregled

| Adresa | Namjena |
| --- | --- |
| [Demo na bosanskom](http://127.0.0.1:3001/?lang=bs) | Berza sa 24 testna tereta. Klik na red otvara detalje. Prijava nije potrebna. |
| [Kategorije i nepoznato polazište](http://127.0.0.1:3001/?categories&lang=bs) | U koloni **Preuzimanje** pogledaj drugi i treći red. Pomjeri tabelu udesno do kolone **Vrsta robe** za primjere s jednom, dvije i tri oznake. |
| [Administratorski meni u demu](http://127.0.0.1:3001/?role=superadmin&lang=en) | Provjera prikaza naziva „Warehouse Companies” u jednom redu. |
| [Poređenje bočnih menija](http://127.0.0.1:3001/screens/sidebar-comparison-expanded-superadmin.png) | Lijevo je SmartFreight, desno Deklarant s istim probnim nazivima i ikonama. |
| [Prije i poslije](http://127.0.0.1:3001/poredjenje.html) | Izaberi berzu, detalje tereta ili tabele i mijenjaj prikaz dugmadima **Prije** i **Poslije**. |
| [Globalno praćenje](http://127.0.0.1:3001/?shipments&lang=bs) | Tabela s 24 pošiljke. U drugom redu zadrži miš na cijeni za puni iznos. Treći red nema polazište, a četvrti nema poznatu državu. [Administratorski prikaz](http://127.0.0.1:3001/screens/shipmentsAdmin.png) |
| [Detalji pošiljke](http://127.0.0.1:3001/?tracking&lang=bs) | Primjer detalja pošiljke i kontrolne liste. |
| [Tabele](http://127.0.0.1:3001/?tables) | Tri primjera tabela s istim testnim podacima. |
| [Flota](http://127.0.0.1:3001/?fleet) | Deset vozila s različitim statusima, modelima i dužinama naziva. |
| [Dugi opisi](http://127.0.0.1:3001/?longTables) | Prikaz pravnih izvora i carinskih tarifa s dugim tekstom. |
| [Raspodjela troškova](http://127.0.0.1:3001/?invoice) | Tabela za unos troškova unutar ulaznog računa. |
| [SmartFreight frontend](http://127.0.0.1:3000/) | Razvojna aplikacija sa stvarnim API-jem. |

**Za isprobavanje koristi port 3001.** Demo radi lokalno, simulira API i ne čuva izmjene na serveru. Zastave za probne pošiljke učitavaju se iz lokalnih kopija slika s [FlagCDN-a](https://flagcdn.com/). Vanjske karte su isključene, pa se na karti vide oznake i linija rute bez geografske podloge.

**Port 3000 koristi produkcijski API** prema postojećoj konfiguraciji ovog računara. Nakon prijave upis može promijeniti stvarne podatke. Lokalni Laravel server za SmartFreight nije pokrenut.

## Izmjene po dijelovima aplikacije

| Dio aplikacije | Šta se promijenilo |
| --- | --- |
| Navigacija | Stavke bočnog menija imaju isti font i razmake kao Deklarant. Nazivi ostaju u jednom redu. Predugi nazivi završavaju trotačkom, a prelaskom miša preko teksta vidi se puni naziv. Meni se može skrolati i kad je skupljen. |
| Berza tereta | Kompaktnija pretraga, filteri i izbor prikaza. Pri skrolanju zaglavlje prati kolone, a akcija ostaje dostupna uz desnu ivicu. |
| Vrsta robe | Prve tri različite kategorije dijele kolonu na jednake dijelove u jednom redu. Duži nazivi završavaju trotačkom. Prelaskom miša preko oznake prikazuju se puni naziv i pripadajući HS kodovi. |
| Preuzimanje | Za prazno polazište prikazuju se bijela zastava, tekst „Nepoznato” i crtica umjesto kilometraže. Ako uz poznati grad stoji oznaka države XX, ostaju naziv grada i bijela zastava. |
| Detalji tereta | Manje kartice s podacima. Na širem ekranu su karta i stanice jedna pored druge. Skladišni zahtjev bez polazišta prikazuje samo lokaciju skladišta. |
| Ponude i rezervacije | Manji razmaci između polja. Na telefonu se sažetak ponude otvara dodirom tako da su cijena i ostala polja odmah dostupni. |
| Globalno praćenje | Pri otvaranju se prikazuje tabela. Prečica **Mapa** otvara kartu. Uz grad preuzimanja i dostave vide se zastava i oznaka države. Ako nema polazišta, prikazuju se bijela zastava i „Nepoznato”. |
| Kolone praćenja | **Cijena** ima širinu 112 px. Duži iznosi i nazivi završavaju trotačkom. Prelaskom miša vidi se cijeli sadržaj, a iznad datuma i vrijeme. Na telefonu se tabela može pomjerati vodoravno. |
| Detalji pošiljke | Kraća navigacija kroz detalje, kompaktnija kontrolna lista i pregled statusa ponude. |
| Flota | Kolona **Akcija** ostaje uz desni rub tabele pri vodoravnom pomjeranju. Vozila imaju kratke oznake statusa u jednom redu. U engleskom prikazu statusi `active`, `available` i `idle` prikazuju se kao Active, Available i Idle. Vrijednosti na serveru ostaju iste. |
| Tabele | Redovi podataka imaju zajedničku visinu od 44 px. Sadržaj se prikazuje u jednoj liniji ili kao naziv s dodatnim podatkom ispod. Duži tekst se skraćuje, a šire tabele se mogu pomjerati vodoravno. |
| Zajedničke komponente | Ujednačene visine zaglavlja stranica, kartica, dijaloga i polja. Promjene se primjenjuju i u finansijama, skladištima, prikazu kompanije i profilu. |

U [BidSummary.tsx](src/components/load/BidSummary.tsx) je zajednički sažetak transportnih i skladišnih ponuda. [LoadInfoTile.tsx](src/components/load/LoadInfoTile.tsx) prikazuje pojedinačne podatke u detaljima tereta. Razmaci i visine redova definisani su u [DataTable.tsx](src/components/ui/DataTable.tsx), [RecordTable.tsx](src/components/ui/RecordTable.tsx) i [ServerDataTable.tsx](src/components/ui/ServerDataTable.tsx).

## Mjerenja

U otvorenom meniju i SmartFreight i Deklarant koriste sljedeće mjere pri osnovnoj veličini fonta u pregledniku.

| Dio stavke | Mjera |
| --- | --- |
| Visina stavke i razmak do sljedeće | 40 px i 4 px |
| Odmak stavke od ivice menija | 8 px |
| Unutrašnji razmaci | 8 px lijevo i desno, 10 px gore i dolje |
| Ikona i razmak do teksta | 18 × 18 px i 12 px |
| Početak teksta od lijeve ivice menija | 46 px |
| Tekst | 14 px, debljina 500, visina linije 20 px, normalan razmak slova |

Poređenje je urađeno na istim testnim podacima na ekranu od 1280 × 800 px, na engleskom jeziku. Mjere redova odnose se na tijelo tabele, bez zaglavlja, podnožja i poruka za praznu tabelu.

| Mjera | Prije | Poslije |
| --- | ---: | ---: |
| Širina otvorenog menija | 256 px | 192 px |
| Širina skupljenog menija | 80 px | 52 px |
| Visina gornjeg zaglavlja | 105 px | 64 px |
| Bočni razmak glavnog sadržaja berze | 24 px | 12 px |
| Početak tabele od vrha ekrana | 418 px | 264 px |
| Visina prvog reda berze | 93 px | 44 px |
| Broj vidljivih redova berze | oko 4 | oko 11 |
| Visina reda obične tabele | 45 px | 44 px |
| Visina reda guste tabele | 41 px | 44 px |
| Visina reda tabele sa serverskom paginacijom | 49 px | 44 px |

## Ponovno pokretanje

Sljedeće komande su za PowerShell iz korijenskog direktorija projekta `smartfrieght`. Pokreni ih samo ako odgovarajući server već ne radi. Za oba servera koriste se Node.js i instalirane zavisnosti iz direktorija `frontend`. Na novoj instalaciji prvo pokreni `npm.cmd ci` iz direktorija `frontend`.

**Razvojna aplikacija na portu 3000**

```powershell
Set-Location -LiteralPath frontend
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 3000 --strictPort
```

**Izolovani demo na portu 3001** pokreće se u drugom terminalu. Lokalna mapa `exports/compact-preview` nalazi se uz direktorij `frontend` i nije dio njegovog Git repozitorija. Nakon izmjena izvornog koda ponovo izgradi demo komandom `node build.mjs`.

```powershell
Set-Location -LiteralPath exports/compact-preview
node build.mjs
node serve.cjs
```

Server pokrenut u terminalu zaustavlja se kombinacijom **Ctrl+C**. Za server koji radi u pozadini možeš provjeriti PID naredbom `Get-NetTCPConnection -State Listen -LocalPort 3000,3001`, pa u Upravitelju zadataka zaustaviti odgovarajući proces nakon provjere njegove komandne linije. Snimke možeš pregledati i bez servera otvaranjem datoteke `exports/compact-preview/poredjenje.html`.

## Provjere i ograničenja

U direktoriju `exports/compact-preview` pokreni `node check.cjs --rows` za mjerenje redova u Chromeu. Provjera prijavljuje odstupanja od 44 px na prikazima flote, berze, skladišta, praćenja, računa, pravnih izvora, tarifa i zajedničkih tabela.

- `node check.cjs --sidebar` provjerava svih 20 administratorskih stavki na pet aktivnih jezika. `node check.cjs --sidebar-match` poredi otvoreni i skupljeni meni s lokalnim uzorkom iz Deklarantovog `App.jsx`, `IconButton.tsx` i `v2.css`. Uzorak je izrađen sa istim probnim nazivima i ikonama za poređenje razmaka. Može se obnoviti naredbom `node sidebar-reference.cjs "<putanja do deklarant.ba>\app-service-laravel\resources\react"`.
- `node check.cjs --shipments` provjerava početni prikaz, zastave, cijene i visinu 24 reda na svih pet aktivnih jezika. Na 1280 i 1600 px svih osam kolona stane bez vodoravnog pomjeranja. [Na telefonu](http://127.0.0.1:3001/screens/shipments390.png) su filteri i odabir prikaza u dva reda. [Pomjeranjem udesno](http://127.0.0.1:3001/screens/shipments390right.png) vide se cijena, vrsta tereta i status.
- `node check.cjs --tracking-admin` provjerava ulazak kroz administratorski meni, otvaranje filtera i karte, povratak u tabelu i otvaranje detalja pošiljke.
- Provjera visine redova obuhvatila je 21 prikaz na testnim podacima. Svih 286 izmjerenih redova imalo je 44 px. Prošlo je i 16 ciljanih testova flote i detalja tereta.
- U pregledniku je otvorena početna stranica na portu 3000. Javni katalog potreban za pokretanje vratio je HTTP 200. Na portu 3001 provjereni su prikaz 24 testna tereta i prebacivanje snimaka prije i poslije izmjena.
- Vizuelno su provjereni odabrani prikazi na 1600 × 960, 1280 × 800 i 390 × 844 px. Posebno su provjereni skupljeni meni, skrolanje, otvaranje ponude, mobilni sažetak i tamna tema.
- TypeScript, produkcijska izgradnja i provjera razmaka u Git izmjenama prošli su. Vite je prijavio upozorenje za postojeći CSS `@import` unutar `@layer`.
- Prošlo je 98 od 100 frontend testova, uključujući sva četiri nova testa za [tabelu praćenja](src/components/tracking/TrackingLoadsTable.test.tsx). Oba neuspjeha potvrđena su i na kodu prije izmjena.
  - [checklistTracking.test.ts](tests/checklistTracking.test.ts#L87) za status `sent` očekuje GPS vozila, a dobija koordinate pošiljke.
  - [fleetTourImport.test.ts](src/lib/fleetTourImport.test.ts#L7) dobija dodatno polje `source_data` s vrijednošću `undefined`.
- Nisu provjeravani prijava stvarnim računom, upisi na produkciju ni sve kombinacije uloga i podataka.
