import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { marketPlan, normalizeMarketTrades, buildMarketStats, runMarketStats } from './market_stats.mjs';

const row=(ymd,amt,area=59,extra={})=>({ymd,amt,area,aptNm:'단지',umdNm:'동',jibun:'1',aptSeq:'A',...extra});
test('marketPlan handles Mon-Sun boundaries, leap day and year rollover',()=>{
  const mon=marketPlan('2024-03-04');
  assert.deepEqual(mon.periods.week.current,{from:'2024-02-26',to:'2024-03-03',provisional:true});
  assert.deepEqual(mon.periods.week.previous,{from:'2024-02-19',to:'2024-02-25',provisional:true});
  const sun=marketPlan('2024-03-10');
  assert.deepEqual(sun.periods.week.current,{from:'2024-02-26',to:'2024-03-03',provisional:true});
  assert.deepEqual(sun.periods.week.previous,{from:'2024-02-19',to:'2024-02-25',provisional:true});
  const leap=marketPlan('2024-03-01');
  assert.equal(leap.periods.month.current.from,'2024-02-01'); assert.equal(leap.periods.month.current.to,'2024-02-29');
  const year=marketPlan('2025-01-01');
  assert.equal(year.periods.year.current.from,'2024-12-01'); assert.equal(year.periods.year.previous.from,'2023-12-01');
  assert.throws(()=>marketPlan('2025-02-29'),/잘못된/);
});
test('normalization excludes invalid/canceled rows, preserves direct trades, and deduplicates',()=>{
  const rows=normalizeMarketTrades('11110','202401',[
    row('2024-01-01',100),
    row('2024-01-02',200,59,{cdeal:'O'}), row('2024-01-03',300,59,{cancelDate:'2024-02-01'}),
    row('2024-01-04',0), row('2024-02-01',400), row('2024-01-05',500,59,{sggCd:'11140'}),
    row('2024-01-01',100), row('2024-01-01',101,59,{dealingGbn:'직거래',cancelDate:'-'}),
  ]);
  assert.deepEqual(rows.map(r=>r[4]),[100,101]);
});
function fixture(asOf='2025-04-01'){
 const p=marketPlan(asOf), codes=['11110','11140'], byGM=new Map();
 for(const c of codes) for(const m of p.required) byGM.set(c+'_'+m,[]);
 return {p,codes,byGM};
}
test('metrics weight all transactions, report gains/losses and distinguish missing from zero',()=>{
 const {p,codes,byGM}=fixture();
 const r=(date,price,area=59)=>['x','Apt','동',area,price,date];
 // March is current month period; February previous month period. Three districts would make weighting explicit.
 byGM.set('11110_202503',[r('2025-03-01',100),r('2025-03-02',100),r('2025-03-03',100)]);
 byGM.set('11140_202503',[r('2025-03-01',1000)]);
 byGM.set('11110_202502',[r('2025-02-01',200)]); byGM.set('11140_202502',[r('2025-02-01',200),r('2025-02-02',200),r('2025-02-03',200)]);
 const out=buildMarketStats({gu:Object.fromEntries(codes.map(c=>[c,c])),asOf:'2025-04-01',byGM});
 const m=out.city.metrics.month['59'];
 assert.equal(m.current.avg,325); assert.equal(m.previous.avg,200); assert.ok(m.pricePct>0);
 // All explicitly loaded-but-empty period months produce a real zero count, while absent coverage is null.
 const incomplete=new Map(byGM); incomplete.delete('11110_202503');
 const partial=buildMarketStats({gu:{'11110':'X'},asOf:'2025-04-01',byGM:incomplete});
 assert.equal(partial.city.metrics.month['59'].current.n,null);
 const zero=buildMarketStats({gu:{'11110':'X'},asOf:'2025-04-01',byGM:new Map(p.required.map(x=>['11110_'+x,[]]))});
 assert.equal(zero.city.metrics.month['59'].current.n,0); assert.equal(zero.city.metrics.month['59'].current.avg,null);
});
test('ranking is descending median, deterministic, band-separated, capped at ten with missing-month gaps',()=>{
 const {p,byGM}=fixture('2025-04-01'), code='11110';
 // Ensure >=3 qualifying contracts in ranking window and add a separate 84㎡ leader.
 for(let i=0;i<12;i++) for(let j=0;j<3;j++) byGM.get(code+'_202410').push([`id${i}`,`단지${String(i).padStart(2,'0')}`,'동',59,1000+i*100+j,'2024-10-0'+(j+1)]);
 for(let j=0;j<3;j++) byGM.get(code+'_202410').push(['wide','넓은 단지','동',84,9999+j,'2024-10-0'+(j+1)]);
 const out=buildMarketStats({gu:{[code]:'구'},asOf:'2025-04-01',byGM});
 const rank=out.districts[0].rankings;
 assert.equal(rank['59'].length,10); assert.equal(rank['59'][0].name,'단지11'); assert.ok(rank['59'][0].median>rank['59'][1].median);
 assert.equal(rank['84'].length,1); assert.equal(rank['84'][0].name,'넓은 단지');
 assert.equal(rank['59'][0].series.length,12);
 assert.equal(rank['59'][0].series[p.monthKeys.indexOf('202410')].n,3);
 assert.equal(rank['59'][0].series[p.monthKeys.indexOf('202503')].n,0);
 const partial=new Map(byGM); partial.delete(code+'_202503');
 const withGap=buildMarketStats({gu:{[code]:'구'},asOf:'2025-04-01',byGM:partial});
 assert.deepEqual(withGap.districts[0].rankings['59'][0].series[p.monthKeys.indexOf('202503')],{n:null,median:null});
});
test('incremental runner preserves prior output when any required month fails',async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'market-stats-'));
 try {
  const dir=path.join(root,'out'),cacheDir=path.join(root,'cache'); await mkdir(dir,{recursive:true});
  const target=path.join(dir,'market.json'); await writeFile(target,'previous\n');
  const gu=Object.fromEntries(Array.from({length:25},(_,i)=>[String(11001+i),`구${i}`]));
  const plan=marketPlan('2025-04-01'), all=new Map();
  for(const c of Object.keys(gu)) for(const m of plan.required) all.set(c+'_'+m,[]);
  const missingKey=Object.keys(gu)[0]+'_'+plan.required[0]; all.delete(missingKey);
  const result=await runMarketStats({gu,windowTrades:all,fetchTrades:async()=>{throw Error('offline')},asOf:'2025-04-01',dir,cacheDir});
  assert.equal(result.published,false); assert.ok(result.missing.includes(missingKey)); assert.equal(await readFile(target,'utf8'),'previous\n');
  const retry=await runMarketStats({gu,windowTrades:all,fetchTrades:async()=>[],asOf:'2025-04-01',dir,cacheDir});
  assert.equal(retry.published,true);
  const payload=JSON.parse(await readFile(target,'utf8'));
  assert.equal(payload.districts.length,25);
  assert.deepEqual(payload.coverage.missing,[]);
  assert.equal(payload.city.metrics.week.all.current.n,0);
 } finally { await rm(root,{recursive:true,force:true}); }
});
