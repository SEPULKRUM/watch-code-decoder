import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import zlib from 'node:zlib';

const root=new URL('../',import.meta.url),read=name=>fs.readFileSync(new URL(name,root));
const catalogBytes=zlib.gunzipSync(Buffer.concat(['catalog.json.gz.part-00','catalog.json.gz.part-01'].map(read)));
const indexBytes=zlib.gunzipSync(read('search-index.json.gz'));
const catalog=JSON.parse(catalogBytes),index=JSON.parse(indexBytes),report=JSON.parse(read('reconciliation-report.json'));
const models=['GW-M5610U-1B','GW-M5610U-1C','GW-M5610U-2','GW-M5610UBC-1','GW-5000HS-1','GW-5000HS-7'];
const fields=['dimensions_mm','weight_g','case_material','band_material','glass','water_resistance_rating','water_resistance_bar','module_id'];

test('six priority squares expose only their own archived exact-model checks',()=>{
 for(const id of models){
  const row=catalog.models[id];assert.ok(row,id);
  for(const field of fields){
   const fact=row.specs[field];assert.equal(fact.status,'verified',id+'/'+field);
   assert.equal(fact.review.method,'automated_source_cross_check');
   assert.match(fact.sources[0].url,new RegExp('^https://web\\.archive\\.org/web/[0-9]{14}/https://www\\.casio\\.com/jp/watches/gshock/product\\.'+id.replaceAll('-','\\-')+'/'));
   assert.equal(fact.sources[0].displayed_model,id+'JF');
  }
 }
 assert.equal(catalog.models['GW-M5610UBC-1'].specs.weight_g.value,102);
 assert.equal(catalog.models['GW-5000HS-1'].specs.weight_g.value,74);
 assert.equal(catalog.models['GW-5000HS-7'].specs.weight_g.value,74);
 assert.equal(catalog.models['GW-M5610U-2'].specs.weight_g.value,52);
});

test('reviewed public values are English and the module relation remains separate from module functions',()=>{
 for(const id of models){
  const row=catalog.models[id];
  for(const field of ['case_material','band_material','glass','water_resistance_rating'])assert.doesNotMatch(row.specs[field].value,/[^\x00-\x7F]/,id+'/'+field);
  assert.equal(row.specs.module_id.value,'3495');
  assert.equal(row.specs.module_id.value in (catalog.modules['3495']?.specs||{}),false);
 }
});

test('search and reconciliation remain complete after the bounded archive promotion',()=>{
 for(const id of models){const row=index.records.find(record=>record.id===id);assert.ok(row,id);assert.equal(row.category,'watch');assert.equal(row.has_checked_fields,true)}
 assert.equal(report.missing_model_count,0);
 assert.equal(report.distinct_individual_watch_identifiers,index.counts.watch);
 assert.equal(report.index_sha256,crypto.createHash('sha256').update(indexBytes).digest('hex'));
 assert.deepEqual(report.priority_square_archive_cross_check.models,[...models].sort());
 assert.equal(report.priority_square_archive_cross_check.verified_field_count,48);
});
