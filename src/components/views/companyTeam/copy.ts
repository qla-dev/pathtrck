import type { TeamRole } from './team';
import type { Language } from '../../../types';
import { toSerbianCyrillic } from '../../../lib/serbianCyrillic';

const labels = {
  title: ['Team and licences', 'Team und Lizenzen', 'Tim i licence', 'Tim i licence', 'Tim i licence'],
  available: ['Available licences', 'Freie Lizenzen', 'Slobodne licence', 'Slobodne licence', 'Slobodne licence'],
  upgrade: ['Upgrade plan', 'Paket erweitern', 'Povećaj paket', 'Povećaj paket', 'Povećaj paket'],
  ownerOnly: ['The company owner can upgrade the plan.', 'Der Firmeninhaber kann das Paket erweitern.', 'Paket može povećati vlasnik firme.', 'Paket može povećati vlasnik tvrtke.', 'Paket može povećati vlasnik firme.'],
  usage: ['Active members including the owner use one licence each. Pending invitations do not use licences.', 'Jedes aktive Mitglied einschließlich Inhaber belegt eine Lizenz. Offene Einladungen belegen keine Lizenz.', 'Svaki aktivni član, uključujući vlasnika, koristi jednu licencu. Pozivnice na čekanju ne zauzimaju licencu.', 'Svaki aktivni član, uključujući vlasnika, koristi jednu licencu. Pozivnice na čekanju ne zauzimaju licencu.', 'Svaki aktivni član, uključujući vlasnika, koristi jednu licencu. Pozivnice na čekanju ne zauzimaju licencu.'],
  inactivePlan: ['Inactive plan', 'Inaktives Paket', 'Neaktivan paket', 'Neaktivan paket', 'Neaktivan paket'],
  unavailable: ['Licence count unavailable', 'Lizenzanzahl nicht verfügbar', 'Broj licenci nije dostupan', 'Broj licenci nije dostupan', 'Broj licenci nije dostupan'],
  unlimited: ['Unlimited', 'Unbegrenzt', 'Neograničeno', 'Neograničeno', 'Neograničeno'],
  plan: ['Plan', 'Paket', 'Paket', 'Paket', 'Paket'],
  full: ['No free licences', 'Keine freien Lizenzen', 'Nema slobodnih licenci', 'Nema slobodnih licenci', 'Nema slobodnih licenci'],
  people: ['Team members', 'Teammitglieder', 'Članovi tima', 'Članovi tima', 'Članovi tima'],
  activeMembers: ['Active members', 'Aktive Mitglieder', 'Aktivni članovi', 'Aktivni članovi', 'Aktivni članovi'],
  activeLicences: ['Active licences', 'Aktive Lizenzen', 'Aktivne licence', 'Aktivne licence', 'Aktivne licence'],
  pending: ['Pending invitations', 'Offene Einladungen', 'Pozivnice na čekanju', 'Pozivnice na čekanju', 'Pozivnice na čekanju'],
  managers: ['Managers', 'Manager', 'Menadžeri', 'Menadžeri', 'Menadžeri'],
  all: ['All', 'Alle', 'Svi', 'Svi', 'Svi'],
  active: ['Active', 'Aktiv', 'Aktivan', 'Aktivan', 'Aktivan'],
  invited: ['Invited', 'Eingeladen', 'Pozvan', 'Pozvan', 'Pozvan'],
  inactive: ['Inactive', 'Inaktiv', 'Neaktivan', 'Neaktivan', 'Neaktivan'],
  expired: ['Expired', 'Abgelaufen', 'Istekla', 'Istekla', 'Istekla'],
  member: ['Member', 'Mitglied', 'Član', 'Član', 'Član'],
  role: ['Role', 'Rolle', 'Uloga', 'Uloga', 'Uloga'],
  status: ['Status', 'Status', 'Status', 'Status', 'Status'],
  username: ['Username', 'Benutzername', 'Korisničko ime', 'Korisničko ime', 'Korisničko ime'],
  phone: ['Phone', 'Telefon', 'Telefon', 'Telefon', 'Telefon'],
  country: ['Country', 'Land', 'Država', 'Država', 'Država'],
  joined: ['Member since', 'Mitglied seit', 'Član od', 'Član od', 'Član od'],
  actions: ['Actions', 'Aktionen', 'Akcije', 'Akcije', 'Akcije'],
  edit: ['Edit', 'Bearbeiten', 'Uredi', 'Uredi', 'Uredi'],
  editMember: ['Edit team member', 'Teammitglied bearbeiten', 'Uredi člana tima', 'Uredi člana tima', 'Uredi člana tima'],
  save: ['Save', 'Speichern', 'Sačuvaj', 'Spremi', 'Sačuvaj'],
  search: ['Search name or email', 'Name oder E-Mail suchen', 'Pretraži po imenu ili e-mailu', 'Pretraži po imenu ili e-pošti', 'Pretraži po imenu ili e-mailu'],
  searchMembers: ['Search team members', 'Teammitglieder suchen', 'Pretraži članove tima', 'Pretraži članove tima', 'Pretraži članove tima'],
  empty: ['No results', 'Keine Treffer', 'Nema rezultata', 'Nema rezultata', 'Nema rezultata'],
  invite: ['Invite member', 'Mitglied einladen', 'Pozovi člana', 'Pozovi člana', 'Pozovi člana'],
  send: ['Create invitation', 'Einladung erstellen', 'Kreiraj pozivnicu', 'Izradi pozivnicu', 'Kreiraj pozivnicu'],
  created: ['Invitation created. Copy the code from the member list.', 'Einladung erstellt. Kopiere den Code aus der Mitgliederliste.', 'Pozivnica je kreirana. Kopiraj kod s liste članova.', 'Pozivnica je izrađena. Kopiraj kod s popisa članova.', 'Pozivnica je kreirana. Kopiraj kod sa liste članova.'],
  existing: ['Find an existing user', 'Benutzer suchen', 'Pronađi postojećeg korisnika', 'Pronađi postojećeg korisnika', 'Pronađi postojećeg korisnika'],
  duplicate: ['Already a member or invited.', 'Bereits Mitglied oder eingeladen.', 'Korisnik je već član ili je već pozvan.', 'Korisnik je već član ili je već pozvan.', 'Korisnik je već član ili je već pozvan.'],
  retry: ['Try again', 'Erneut versuchen', 'Pokušaj ponovo', 'Pokušaj ponovno', 'Pokušaj ponovo'],
  roleStats: ['Members by role', 'Mitglieder nach Rolle', 'Članovi po ulogama', 'Članovi po ulogama', 'Članovi po ulogama'],
  statusStats: ['Members by status', 'Mitglieder nach Status', 'Članovi po statusu', 'Članovi po statusu', 'Članovi po statusu'],
  responsibilities: ['Responsibilities', 'Aufgaben', 'Zaduženja', 'Zaduženja', 'Zaduženja'],
  modules: ['Module access', 'Modulzugriff', 'Pristup modulima', 'Pristup modulima', 'Pristup modulima'],
  memberDetails: ['Member details', 'Mitgliedsdetails', 'Detalji člana', 'Detalji člana', 'Detalji člana'],
  viewDetails: ['View details', 'Details ansehen', 'Prikaži detalje', 'Prikaži detalje', 'Prikaži detalje'],
  profile: ['Profile', 'Profil', 'Profil', 'Profil', 'Profil'],
  roleAccess: ['Role and access', 'Rolle und Zugriff', 'Uloga i pristup', 'Uloga i pristup', 'Uloga i pristup'],
  recordEmpty: ['No records for this employee.', 'Keine Einträge für diesen Mitarbeiter.', 'Nema zapisa za ovu osobu.', 'Nema zapisa za ovu osobu.', 'Nema zapisa za ovu osobu.'],
  email: ['E-mail', 'E-Mail', 'E-mail', 'E-pošta', 'E-pošta'],
  close: ['Close', 'Schließen', 'Zatvori', 'Zatvori', 'Zatvori'],
  reference: ['Platform roles are shown for reference. Accounting permissions are set separately for each company.', 'Übersicht der Plattformrollen. Buchhaltungsrechte werden pro Unternehmen vergeben.', 'Ovo je pregled uloga na platformi. Računovodstvene ovlasti dodjeljuju se zasebno za svaku firmu.', 'Ovo je pregled uloga na platformi. Računovodstvene ovlasti dodjeljuju se zasebno za svaku tvrtku.', 'Ovo je pregled uloga na platformi. Računovodstvena ovlašćenja dodeljuju se zasebno za svaku firmu.'],
  company: ['Owner', 'Inhaber', 'Vlasnik', 'Vlasnik', 'Vlasnik'],
  manager: ['Manager', 'Manager', 'Menadžer', 'Menadžer', 'Menadžer'],
  dispatcher: ['Dispatcher', 'Disponent', 'Dispečer', 'Dispečer', 'Dispečer'],
  customs_officer: ['Forwarder', 'Spediteur', 'Špediter', 'Špediter', 'Špediter'],
  finance: ['Accountant', 'Buchhalter', 'Računovođa', 'Računovođa', 'Računovođa'],
  driver: ['Carrier', 'Frachtführer', 'Prevoznik', 'Prijevoznik', 'Prevoznik'],
  warehouse: ['Warehouse operator', 'Lagermitarbeiter', 'Skladištar', 'Skladištar', 'Skladištar'],
  user: ['Member', 'Mitglied', 'Član', 'Član', 'Član'],
} satisfies Record<string, [string, string, string, string, string]>;

export function teamText(lang: Language) {
  const index = Math.max(0, ['en', 'de', 'bs', 'hr', 'sr'].indexOf(lang || 'en'));
  return (key: keyof typeof labels) => {
    const value = labels[key][index];
    return lang === 'sr' ? toSerbianCyrillic(value) : value;
  };
}

type Tasks = Record<TeamRole, string[]>;

const bs: Tasks = {
  company: ['Upravlja podacima firme', 'Dodjeljuje uloge u timu', 'Određuje računovodstvene ovlasti'],
  manager: ['Poziva članove u tim', 'Dodjeljuje uloge u firmi', 'Prati sastav tima i slobodne licence'],
  dispatcher: ['Raspoređuje terete i vozila', 'Koordinira rad s vozačima', 'Prati pošiljke i ažurira status ruta'],
  customs_officer: ['Priprema carinsku dokumentaciju', 'Obrađuje dokumente dodijeljenih pošiljki', 'Za službene radnje treba dodatnu verifikaciju'],
  finance: ['Pregledava račune i poslovne knjige', 'Priprema i knjiži stavke u okviru dodijeljenih ovlasti', 'Za svaku firmu treba zasebne ovlasti vlasnika'],
  warehouse: ['Evidentira prijem robe', 'Organizuje skladištenje', 'Priprema robu za otpremu'],
  driver: ['Preuzima dodijeljene terete', 'Ažurira status isporuke', 'Šalje dispečeru napomene s rute'],
  user: ['Radi na dodijeljenim zadacima', 'Koristi funkcije za koje ima ovlasti'],
};
const hr: Tasks = {
  ...bs,
  company: ['Upravlja podacima tvrtke', 'Dodjeljuje uloge u timu', 'Određuje računovodstvene ovlasti'],
  manager: ['Poziva članove u tim', 'Dodjeljuje uloge u tvrtki', 'Prati sastav tima i slobodne licence'],
  finance: ['Pregledava račune i poslovne knjige', 'Priprema i knjiži stavke u okviru dodijeljenih ovlasti', 'Za svaku tvrtku treba zasebne ovlasti vlasnika'],
  warehouse: ['Evidentira primitak robe', 'Organizira skladištenje', 'Priprema robu za otpremu'],
};
const sr: Tasks = {
  ...bs,
  company: ['Upravlja podacima firme', 'Dodeljuje uloge u timu', 'Određuje računovodstvena ovlašćenja'],
  manager: ['Poziva članove u tim', 'Dodeljuje uloge u firmi', 'Prati sastav tima i slobodne licence'],
  customs_officer: ['Priprema carinsku dokumentaciju', 'Obrađuje dokumente dodeljenih pošiljki', 'Za službene radnje treba dodatnu verifikaciju'],
  finance: ['Pregleda račune i poslovne knjige', 'Priprema i knjiži stavke u okviru dodeljenih ovlašćenja', 'Za svaku firmu treba zasebna ovlašćenja vlasnika'],
  driver: ['Preuzima dodeljene terete', 'Ažurira status isporuke', 'Šalje dispečeru napomene sa rute'],
  user: ['Radi na dodeljenim zadacima', 'Koristi funkcije za koje ima ovlašćenja'],
};
const en: Tasks = {
  company: ['Manage company information', 'Assign team roles', 'Set accounting permissions'],
  manager: ['Invite team members', 'Assign company roles', 'Track team membership and available licences'],
  dispatcher: ['Assign loads and vehicles', 'Coordinate with drivers', 'Track shipments and update route status'],
  customs_officer: ['Prepare customs paperwork', 'Process documents for assigned shipments', 'Official actions require separate verification'],
  finance: ['Review invoices and books', 'Prepare and post entries within assigned permissions', 'Obtain separate permission from each company owner'],
  warehouse: ['Record incoming goods', 'Organise storage', 'Prepare goods for dispatch'],
  driver: ['Collect assigned loads', 'Update delivery status', 'Send route notes to dispatch'],
  user: ['Work on assigned tasks', 'Use features within granted permissions'],
};
const de: Tasks = {
  company: ['Firmendaten verwalten', 'Teamrollen vergeben', 'Buchhaltungsrechte festlegen'],
  manager: ['Teammitglieder einladen', 'Firmenrollen vergeben', 'Mitglieder und freie Lizenzen im Blick behalten'],
  dispatcher: ['Ladungen und Fahrzeuge zuweisen', 'Fahrereinsätze koordinieren', 'Sendungen verfolgen und Routenstatus aktualisieren'],
  customs_officer: ['Zollunterlagen vorbereiten', 'Dokumente zugewiesener Sendungen bearbeiten', 'Amtliche Vorgänge erfordern eine zusätzliche Verifizierung'],
  finance: ['Rechnungen und Bücher prüfen', 'Buchungen im Rahmen der Berechtigungen vorbereiten und buchen', 'Berechtigungen je Firma vom Inhaber einholen'],
  warehouse: ['Wareneingang erfassen', 'Einlagerung organisieren', 'Versand vorbereiten'],
  driver: ['Zugewiesene Ladungen übernehmen', 'Lieferstatus aktualisieren', 'Routenhinweise an die Disposition senden'],
  user: ['Zugewiesene Aufgaben bearbeiten', 'Freigeschaltete Funktionen nutzen'],
};

export function roleTasks(role: TeamRole, lang: Language): string[] {
  if (lang === 'sr') return sr[role].map(text => toSerbianCyrillic(text));
  const tasks = lang === 'bs' ? bs : lang === 'hr' ? hr : lang === 'de' ? de : en;
  return tasks[role];
}
