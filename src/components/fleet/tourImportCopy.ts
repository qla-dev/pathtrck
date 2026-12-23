import type { Language } from '../../types';
import { fleetCopy } from './fleetCopy';

// The fleet dictionary supplies shared labels. Keep the import instructions together.
const labels: Record<string, [string, string]> = {
  'Provjeri datum, depo i partnera prije potvrde.': ['Check the date, depot and partner before confirming.', 'Datum, Depot und Partner vor der Bestätigung prüfen.'],
  'Podaci o turama': ['Tour details', 'Tourdetails'],
  'Podaci vrijede za sve ture u ovom uvozu.': ['These details apply to all tours in this import.', 'Diese Angaben gelten für alle Touren dieses Imports.'],
  'Izaberi depo': ['Select a depot', 'Depot auswählen'],
  'Naziv partnera': ['Partner name', 'Name des Partners'],
  'Pretraga': ['Search', 'Suchen'],
  'Nema rezultata.': ['No results.', 'Keine Ergebnisse.'],
  'Uvoz tura': ['Tour import', 'Tourenimport'],
  'Učitaj datoteku ili ručno unesi šifre tura.': ['Upload a file or enter tour IDs manually.', 'Datei hochladen oder Tour-IDs manuell eingeben.'],
  'Učitaj datoteku s turama.': ['Upload a file with tours.', 'Datei mit Touren hochladen.'],
  'Učitaj izvoz ruta iz sistema Amazon DSP.': ['Upload the route export from Amazon DSP.', 'Routenexport aus Amazon DSP hochladen.'],
  'Uvezi datoteku': ['Import file', 'Datei importieren'],
  'Odaberi ili prevuci datoteku': ['Choose or drop a file', 'Datei auswählen oder hierher ziehen'],
  'Ukloni datoteku': ['Remove file', 'Datei entfernen'],
  'Ručni unos': ['Manual entry', 'Manuelle Eingabe'],
  'Jedna šifra ture po redu': ['One tour ID per line', 'Eine Tour-ID pro Zeile'],
  'Kolone datoteke': ['File columns', 'Dateispalten'],
  'Provjeri odabrani radni list i kolone prije uvoza.': ['Check the sheet and columns before importing.', 'Tabellenblatt und Spalten vor dem Import prüfen.'],
  'Radni list': ['Worksheet', 'Tabellenblatt'],
  'Kolona ID ture': ['Tour ID column', 'Spalte für die Tour-ID'],
  'Kolona vozača': ['Driver column', 'Fahrerspalte'],
  'Kolona datuma': ['Date column', 'Datumsspalte'],
  'Odaberi kolonu': ['Select a column', 'Spalte auswählen'],
  'Bez vozača': ['No driver', 'Ohne Fahrer'],
  'Koristi odabrani datum': ['Use selected date', 'Gewähltes Datum verwenden'],
  'Prepoznaj kolone': ['Recognize columns', 'Spalten erkennen'],
  'Provjeri uvoz': ['Preview import', 'Import prüfen'],
  'Potvrdi uvoz': ['Confirm import', 'Import bestätigen'],
  'Pregled uvoza': ['Import preview', 'Importvorschau'],
  'Spremno za uvoz': ['Ready to import', 'Importbereit'],
  'Duplikati': ['Duplicates', 'Duplikate'],
  'Neispravni redovi': ['Invalid rows', 'Ungültige Zeilen'],
  'Drugi datumi': ['Other dates', 'Andere Tage'],
  'Prijedlog vozača': ['Suggested driver', 'Fahrervorschlag'],
  'Nedostaje ID ture.': ['Missing tour ID.', 'Tour-ID fehlt.'],
  'Datoteka ne smije biti veća od 20 MB.': ['The file cannot exceed 20 MB.', 'Die Datei darf maximal 20 MB groß sein.'],
  'Datoteku nije moguće pročitati.': ['Unable to read this file.', 'Die Datei kann nicht gelesen werden.'],
  'Datoteka nema podataka.': ['The file has no data.', 'Die Datei enthält keine Daten.'],
  'Odaberi radni list s Amazon DSP rutama.': ['Select a worksheet with Amazon DSP routes.', 'Ein Tabellenblatt mit Amazon DSP-Routen auswählen.'],
  'Odaberi kolonu sa šifrom ture.': ['Select the tour ID column.', 'Spalte für die Tour-ID auswählen.'],
  'Red': ['Row', 'Zeile'],
  'Datum mora biti u formatu DD.MM.GGGG ili GGGG-MM-DD.': ['Use DD.MM.YYYY or YYYY-MM-DD for the date.', 'Datum als TT.MM.JJJJ oder JJJJ-MM-TT eingeben.'],
  'Odjednom možeš uvesti najviše 3000 tura.': ['Import up to 3,000 tours at a time.', 'Maximal 3.000 Touren pro Import.'],
  'Za odabrani datum nema tura.': ['No tours for the selected day.', 'Keine Touren für den gewählten Tag.'],
  'Nema tura za uvoz.': ['No tours to import.', 'Keine Touren zum Importieren.'],
  'Odaberi aktivni depo.': ['Select an active depot.', 'Ein aktives Depot auswählen.'],
};

export function tourImportCopy(lang: Language) {
  const fallback = fleetCopy(lang);
  return (key: string) => {
    const translations = labels[key];
    if (!translations) return fallback(key);
    return lang === 'de' ? translations[1] : lang === 'en' || !lang ? translations[0] : key;
  };
}
