import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {charlesDarwin,applyCharlesDarwin,canonicalCharlesDarwinReference} from '../charles-darwin.mjs';
import {decodeModel} from '../decoder.mjs';
import {searchUnified,validateSearchIndex} from '../unified-search.mjs';
import {regionalGroupFor} from '../regional-models.mjs';
import {master2026} from '../master-2026-data.mjs';
import {applyMaster2026} from '../master-2026.mjs';
import {createDetailHarness} from './helpers/detail-harness.mjs';
import {applyRangeman3410} from '../rangeman3410.mjs';
import zlib from 'node:zlib';import crypto from 'node:crypto';import {applyCatalog1983} from '../catalog-1983.mjs';
import {researchPdfs} from '../research-pdfs-data.mjs';
import {moduleComparison} from '../module-comparison-data.mjs';
import {metalSquares} from '../metal-squares-data.mjs';
import {specialVariants} from '../special-variants-data.mjs';
import {seriesPdfs} from '../series-pdfs-data.mjs';
import {mudFrog} from '../mud-frog-data.mjs';
import {oceanWave} from '../ocean-wave-data.mjs';
import {dwHeritage} from '../dw-heritage-data.mjs';
import {worldwide} from '../worldwide-data.mjs';
const read=n=>fs.readFileSync(new URL('../'+n,import.meta.url));const cat=JSON.parse(zlib.gunzipSync(Buffer.concat(['catalog.json.gz.part-00','catalog.json.gz.part-01'].map(read)))), bytes=zlib.gunzipSync(read('search-index.json.gz')),idx=JSON.parse(bytes),r=JSON.parse(read('reconciliation-report.json'));idx._sha256=crypto.createHash('sha256').update(bytes).digest('hex');let p=applyCatalog1983(cat,idx,r);
p=applyCatalog1983(p.catalog,p.index,p.report,researchPdfs,'research_pdf_evidence');
p=applyCatalog1983(p.catalog,p.index,p.report,moduleComparison,'module_comparison_evidence');
p=applyCatalog1983(p.catalog,p.index,p.report,metalSquares,'metal_square_evidence');
p=applyCatalog1983(p.catalog,p.index,p.report,specialVariants,'special_variant_evidence');
p=applyCatalog1983(p.catalog,p.index,p.report,seriesPdfs,'series_pdf_evidence');
p=applyCatalog1983(p.catalog,p.index,p.report,mudFrog,'series_pdf_evidence');
p=applyCatalog1983(p.catalog,p.index,p.report,oceanWave,'series_pdf_evidence');
p=applyCatalog1983(p.catalog,p.index,p.report,dwHeritage,'series_pdf_evidence');
p=applyCatalog1983(p.catalog,p.index,p.report,worldwide,'worldwide_evidence');
p=applyMaster2026(p.catalog,p.index,p.report);p=applyRangeman3410(p.catalog,p.index,p.report);p=applyCharlesDarwin(p.catalog,p.index,p.report);const c=p.catalog,i=p.index;
const exacts=charlesDarwin.variants.flatMap(row=>[row.model,...row.aliases]);

test('all 15 exact watches and nine JR aliases remain searchable without merging different colorways',()=>{
 assert.equal(charlesDarwin.variants.length,15);assert.ok(charlesDarwin.updates.every(u=>u.kind==='model'),'Supplied module supplements may add evidence, but cannot overwrite active shared-function fields');assert.equal(exacts.length,24);assert.equal(new Set(exacts).size,24);
 for(const row of charlesDarwin.variants)for(const query of [row.model,...row.aliases]){
  assert.equal(canonicalCharlesDarwinReference(query),row.model);
  const found=searchUnified(i,c,{query,groupRegional:true});assert.ok(found.records.some(r=>r.regional_ids.includes(query)),query);
  const decoded=decodeModel(query,c);assert.equal(decoded.normalized,query);assert.equal(decoded.segments.map(s=>s.token).join(''),query.replaceAll('-',''));
  assert.equal(decodeModel(query.replaceAll('-','').toLowerCase(),c).normalized,query);
  assert.equal(regionalGroupFor(i,c,query).key,regionalGroupFor(i,c,row.model).key);
 }
 assert.notEqual(regionalGroupFor(i,c,'AW-500D-9E1T').key,regionalGroupFor(i,c,'AW-500D-9E2T').key);
 assert.notEqual(regionalGroupFor(i,c,'GW-B5600CD-1A2').key,regionalGroupFor(i,c,'GW-B5600CD-1A3').key);
 assert.equal(i.records.find(r=>r.id==='DW-9350DJ-2T').category,'watch','A confirmed watch identity remains in All models while its collaboration is provisional');
});

test('collaboration tokens remain atomic, historical modifiers unresolved, and JR is decoded only when entered',()=>{
 for(const row of charlesDarwin.variants){const short=decodeModel(row.model,c);assert.ok(!short.segments.some(s=>s.type==='market'));
  if(row.year>=2023){assert.ok(short.segments.some(s=>s.token===row.collaboration_modifier),row.model);const jp=decodeModel(row.jdm_model,c);assert.equal(jp.segments.at(-1).token,'JR');assert.equal(jp.segments.filter(s=>s.token===row.collaboration_modifier).length,1)}
  else {for(const part of row.prefix_breakdown.filter(p=>p.status==='unresolved')){const actual=short.segments.find(s=>s.token===part.code);assert.ok(actual);assert.equal(actual.status,'unresolved');assert.match(actual.description,/unresolved/)}assert.ok(!short.segments.some(s=>/Bluetooth Mobile Link|Charles Darwin Foundation collaboration identifier/.test(s.description)))}
 }
 assert.deepEqual(decodeModel('GW-B5600CDF-4JR',c).segments.map(s=>s.token),['G','W','B','5600','CDF','4','JR']);
 assert.ok(!decodeModel('GA-B2100CD-9',c).segments.some(s=>/Charles Darwin Foundation collaboration identifier/.test(s.description)),'Unregistered colorway cannot inherit exact-model collaboration interpretation');
 assert.equal(decodeModel('DW-9350DJ-2T',c).moduleAssociation,undefined);
});

test('only two 2026 records enter the release master; historical and prior modern collections retain dates and unknowns',()=>{
 assert.equal(master2026.current_identifiers.length,206);
 const scope=new Set(charlesDarwin.variants.map(r=>r.model));assert.deepEqual(master2026.current_identifiers.filter(id=>scope.has(id)).sort(),['GA-B2100CDF-2A','GW-B5600CDF-4']);
 assert.equal(charlesDarwin.models_2026.length,2);
 for(const row of charlesDarwin.variants){assert.equal(row.release_japan.length,{year:4,month:7,day:10}[row.release_precision]);if(row.year===1999){const specs=c.models[row.model].specs;for(const field of ['dimensions_mm','weight_g','band_material','case_material','glass'])assert.equal(specs[field],undefined,row.model+' / '+field);assert.equal(row.watch_specifications.dimensions_mm,null);assert.equal(row.watch_specifications.weight_g,null);assert.notEqual(specs.module_id?.value,'5416')}
  assert.equal(row.watch_specifications.production_quantity,null);
 }
 const candidate=c.models['DW-9350DJ-2T'].specs;assert.equal(candidate.module_id,undefined);assert.equal(candidate.reported_module_claim.value.reported_module,'1584');assert.match(candidate.charles_darwin_evidence.value.verification_status,/candidate/);
 assert.ok(!charlesDarwin.watch_identifiers.includes('AW-9350DJ-2T'));
});

test('exact modern case materials and specimen observations do not spread between variants or into module profiles',()=>{
 const row=id=>charlesDarwin.variants.find(v=>v.model===id);
 assert.equal(row('GW-B5600CD-1A2').watch_specifications.case_material,'Bio-based resin');assert.equal(row('GW-B5600CDF-4').watch_specifications.case_material,'Resin');assert.equal(row('GW-B5600CDF-4').watch_specifications.bezel_material,'Bio-based resin');
 assert.match(c.models['GW-B5600CD-1A2'].specs.case_material.value,/Bio-based resin case/);assert.match(c.models['GW-B5600CDF-4'].specs.case_material.value,/^Resin case/);
 for(const module of ['380','3540','5689']){const specs=c.modules[module].specs;assert.ok(specs.charles_darwin_evidence);for(const field of ['dimensions_mm','weight_g','case_material','band_material','glass','water_resistance_rating','display_polarity'])assert.equal(specs[field],undefined,module+' / '+field)}
 assert.match(row('GW-B5600CDF-4').country_of_manufacture,/specimen only/);assert.equal(row('GA-B2100CDF-2A').country_of_manufacture,null);assert.equal(row('GA-B2100CDF-2A').observed_caseback,undefined);
 assert.equal(c.models['GW-B5600CDF-4'].specs.display_polarity,undefined,'Supplied photo observation is retained without pretending this turn visually verified it');
 assert.match(row('GW-B5600CDF-4').watch_specifications.lcd_polarity,/user-supplied images/);assert.equal(row('GW-B5600CDF-4').watch_specifications.lcd_technology,null);
});

test('real detail dialogs open every canonical, JR and compact spelling and link all 15 collaboration entries',async()=>{
 const h=await createDetailHarness(c,i,{appUrl:new URL('../app.mjs',import.meta.url)});
 for(const row of charlesDarwin.variants)for(const query of [row.model,...row.aliases,row.model.replaceAll('-','')]){
  h.open(query,false);assert.ok(h.dialog.open);assert.equal(h.body.querySelector('h2').textContent,row.model);assert.match(h.body.textContent,/Charles Darwin Foundation · exact model research/);assert.ok(h.body.textContent.includes(row.release_japan));
  const section=h.body.querySelector('.charles-darwin-detail');const buttons=section.querySelectorAll('button');assert.equal(buttons.length,15);buttons.at(-1).click();assert.equal(h.body.querySelector('h2').textContent,'GA-B2100CDF-2A');
 }
 h.open('DW-9350DJ-2T',false);assert.match(h.body.textContent,/Collaboration candidate/);assert.match(h.body.textContent,/fitted module remain unresolved/);
 h.open('GW-B5600CDF-4',false);assert.match(h.body.textContent,/30,800/);assert.match(h.body.textContent,/specimen only/);
});

test('bounded overlay preserves verified facts and module functions, is immutable and idempotent, and omits no eligible identity',()=>{
 const sentinel={value:777,status:'verified',sources:[]},catalog={models:{'GW-B5600CDF-4':{id:'GW-B5600CDF-4',specs:{weight_g:structuredClone(sentinel)}}},modules:{'3540':{id:'3540',specs:{world_time_cities:{value:39,status:'verified',sources:[]}}},'5689':{id:'5689',specs:{world_time_cities:{value:38,status:'verified',sources:[]}}}}},index={schema_version:1,_sha256:'base',sources:[],records:[],counts:{watch:0}},report={index_sha256:'base',missing_model_count:0,distinct_individual_watch_identifiers:0,total_imported_identifiers:0};
 const before=structuredClone(catalog),p=applyCharlesDarwin(catalog,index,report);validateSearchIndex(p.index,p.catalog);assert.deepEqual(catalog,before);assert.deepEqual(p.catalog.models['GW-B5600CDF-4'].specs.weight_g,sentinel);assert.equal(p.catalog.modules['3540'].specs.world_time_cities.value,39);assert.equal(p.catalog.modules['5689'].specs.world_time_cities.value,38);assert.ok(p.report.charles_darwin_update.superseded_or_retained.some(r=>r.id==='GW-B5600CDF-4'&&r.field==='weight_g'&&r.retained_verified));
 const again=applyCharlesDarwin(p.catalog,p.index,p.report);assert.equal(again.index.records.length,p.index.records.length);assert.equal(again.report.total_imported_identifiers,p.report.total_imported_identifiers);assert.equal(again.report.missing_model_count,0);for(const module of Object.keys(before.modules)){const functions=Object.fromEntries(Object.entries(again.catalog.modules[module].specs).filter(([field])=>field!=='charles_darwin_evidence'));assert.deepEqual(functions,before.modules[module].specs)}for(const id of charlesDarwin.watch_identifiers)assert.ok(again.index.records.some(r=>r.id===id&&r.category==='watch'),id);
});
