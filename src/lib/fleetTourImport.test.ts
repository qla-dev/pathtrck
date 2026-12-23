import { test } from 'node:test';
import assert from 'node:assert/strict';
import { amazonExportDate, normalizeTourDate,tourImportRows } from './fleetTourImport';
import { detectMapping, readTourWorkbook } from './tourWorkbook';

test('Amazon DSP headers, station export date and route details are preserved', () => {
  const headers = ['Routencode', 'Transporter-ID', 'DSP', 'Name des Fahrers', 'Geplante Abfahrtszeit'];
  assert.deepEqual(detectMapping(headers), { id: '0', driver: '3', date: '' });
  const date = amazonExportDate('Strecken_DHH1_2026-12-22_20_31 (GMT+1).xlsx');
  assert.equal(date, '2026-12-22');
  assert.equal(amazonExportDate('Strecken_DSY1_2026-02-30_11.xlsx'), null);
  const { rows } = tourImportRows([headers, ['001', 'A1', 'B', 'Željko Čović', '11:30']], {
    source: 'amazon', idColumn: 0, driverColumn: 3, dateColumn: null, date, manual: '',
  });
  assert.deepEqual(rows, [{ tour_code: '001', driver_name: 'Željko Čović',
    source_data: { transporter_id: 'A1', dsp: 'B', departure: '11:30' } }]);
});

test('UTF-8 and Windows-1250 delimited files keep čćžšđ and leading zeroes', async () => {
  const csv = 'Šifra ture;Vozač;Datum\n001;ČćŽšĐ;22.12.2026';
  const legacy = new Uint8Array([...csv].map(c => 'ŠčČćŽšĐ'.includes(c)
    ? [138, 232, 200, 230, 142, 154, 208]['ŠčČćŽšĐ'.indexOf(c)] : c.charCodeAt(0)));
  for (const bytes of [new TextEncoder().encode(csv), legacy]) {
    const book = await readTourWorkbook(new File([bytes], 'ture.csv'));
    const table = Object.values(book.sheets)[0];
    assert.deepEqual(detectMapping(table[0]), { id: '0', driver: '1', date: '2' });
    assert.deepEqual(table[1], ['001', 'ČćŽšĐ', '22.12.2026']);
  }
});

test('only chosen date is imported and leading zero identifiers remain text',()=>{
 const r=tourImportRows([['Tour','Date','Driver'],['000123','2026-11-12','A'],['000124','2026-11-11','B']],{idColumn:0,driverColumn:2,dateColumn:1,date:'2026-11-12',manual:''});
 assert.deepEqual(r.rows,[{tour_code:'000123',driver_name:'A'}]);assert.equal(r.skipped,1);assert.deepEqual(r.invalid,[]);
});
test('ambiguous dates cannot silently become the current day',()=>{
 assert.equal(normalizeTourDate('11/12/26'),null);assert.equal(normalizeTourDate('31.02.2026'),null);
 const r=tourImportRows([['Tour','Date'],['1','11/12/26']],{idColumn:0,driverColumn:null,dateColumn:1,date:'2026-11-12',manual:''});assert.equal(r.invalid.length,1);assert.equal(r.rows.length,0);
});
test('manual input and arbitrary mapped partner columns need no parcel data',()=>{
 assert.deepEqual(tourImportRows([],{idColumn:null,driverColumn:null,dateColumn:null,date:'2026-11-12',manual:'A-001\nB-002\n'}).rows,[{tour_code:'A-001'},{tour_code:'B-002'}]);
 const r=tourImportRows([['Packages','Ablauf','Kennung'],[300,'misc','CA-A123']],{idColumn:2,driverColumn:null,dateColumn:null,date:'2026-11-12',manual:''});assert.equal(r.rows[0].tour_code,'CA-A123');
});
test('blank ID rows remain visible to server preview while fully blank rows are ignored',()=>{
 const r=tourImportRows([['Tour','Driver'],['','A'],['','']],{idColumn:0,driverColumn:1,dateColumn:null,date:'2026-11-12',manual:''});assert.equal(r.rows.length,1);assert.equal(r.rows[0].tour_code,'');
});
