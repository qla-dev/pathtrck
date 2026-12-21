import type { Language } from '../../types';
import { toSerbianCyrillic } from '../../lib/serbianCyrillic';

const labels = {
  company: ['Company', 'Unternehmen', 'Kompanija', 'Tvrtka', 'Kompanija'],
  personal: ['Personal', 'Privat', 'Lični profil', 'Osobni profil', 'Lični profil'],
  switching: ['Switching to', 'Wechsel zu', 'Prebacujem na', 'Prebacujem na', 'Prebacujem na'],
  search: ['Find a workspace', 'Arbeitsbereich suchen', 'Pronađi radni prostor', 'Pronađi radni prostor', 'Pronađi radni prostor'],
  empty: ['No results', 'Keine Treffer', 'Nema rezultata', 'Nema rezultata', 'Nema rezultata'],
  back: ['Back', 'Zurück', 'Nazad', 'Natrag', 'Nazad'],
  error: ['Unable to open the workspace.', 'Arbeitsbereich konnte nicht geöffnet werden.', 'Radni prostor nije dostupan.', 'Radni prostor nije dostupan.', 'Radni prostor nije dostupan.'],
  retry: ['Try again', 'Erneut versuchen', 'Pokušaj ponovo', 'Pokušaj ponovno', 'Pokušaj ponovo'],
  accountant: ['Accounting', 'Buchhaltung', 'Računovodstvo', 'Računovodstvo', 'Računovodstvo'],
  requestAccess: ['Ask the company owner for access to the books.', 'Bitte den Unternehmensinhaber um Zugriff auf die Buchhaltung.', 'Zatraži pristup poslovnim knjigama od vlasnika firme.', 'Zatraži pristup poslovnim knjigama od vlasnika tvrtke.', 'Zatraži pristup poslovnim knjigama od vlasnika firme.'],
  permissionsSaved: ['Permissions saved.', 'Berechtigungen gespeichert.', 'Ovlasti su sačuvane.', 'Ovlasti su spremljene.', 'Ovlašćenja su sačuvana.'],
  join: ['Join a company', 'Unternehmen beitreten', 'Pridruži se firmi', 'Pridruži se tvrtki', 'Pridruži se firmi'],
  code: ['Invitation code', 'Einladungscode', 'Kod pozivnice', 'Kod pozivnice', 'Kod pozivnice'],
  codeHint: ['Paste the 64-character code from the company.', 'Füge den 64-stelligen Code des Unternehmens ein.', 'Zalijepi kod od 64 znaka koji ti je poslala firma.', 'Zalijepi kod od 64 znaka koji ti je poslala tvrtka.', 'Nalepi kod od 64 znaka koji ti je poslala firma.'],
  close: ['Close', 'Schließen', 'Zatvori', 'Zatvori', 'Zatvori'],
  confirm: ['Accept invitation', 'Einladung annehmen', 'Prihvati poziv', 'Prihvati poziv', 'Prihvati poziv'],
  cancel: ['Cancel', 'Abbrechen', 'Otkaži', 'Odustani', 'Otkaži'],
  copy: ['Copy invitation code', 'Einladungscode kopieren', 'Kopiraj kod pozivnice', 'Kopiraj kod pozivnice', 'Kopiraj kod pozivnice'],
  copied: ['Code copied', 'Code kopiert', 'Kod kopiran', 'Kod kopiran', 'Kod kopiran'],
  invalid: ['Check the invitation code, expiry and account email.', 'Prüfe Einladungscode, Gültigkeit und E-Mail-Adresse.', 'Provjeri kod, rok važenja poziva i e-mail računa.', 'Provjeri kod, rok valjanosti poziva i e-poštu računa.', 'Provjeri kod, rok važenja poziva i e-mail naloga.'],
  unassigned: ['Unassigned warehouses', 'Nicht zugeordnete Lager', 'Neraspoređena skladišta', 'Neraspoređena skladišta', 'Neraspoređena skladišta'],
  link: ['Link warehouse to', 'Lager zuordnen zu', 'Poveži skladište s firmom', 'Poveži skladište s tvrtkom', 'Poveži skladište sa firmom'],
  migration: ['Warehouse assignment requires a database update.', 'Die Lagerzuordnung erfordert ein Datenbankupdate.', 'Za povezivanje skladišta s firmom potrebno je ažurirati bazu.', 'Za povezivanje skladišta s tvrtkom potrebno je ažurirati bazu.', 'Za povezivanje skladišta sa firmom potrebno je ažurirati bazu.'],
  member: ['Company member', 'Teammitglied', 'Član firme', 'Član tvrtke', 'Član firme'],
  findMember: ['Search by name or email', 'Name oder E-Mail suchen', 'Pretraži po imenu ili e-mailu', 'Pretraži po imenu ili e-pošti', 'Pretraži po imenu ili e-mailu'],
};

export function workspaceText(lang: Language, key: keyof typeof labels) {
  const index = ['en', 'de', 'bs', 'hr', 'sr'].indexOf(lang || 'en');
  const value = labels[key][index] ?? labels[key][0];
  return lang === 'sr' ? toSerbianCyrillic(value) : value;
}
