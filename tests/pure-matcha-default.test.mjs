import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
// Owner decision 4 Dec 2026: Pure Matcha is 4 g matcha + 40 g whisk water.
// What a fresh device (seed) or an upgraded legacy device (migrate) sees must
// not present the old 5 g formula as locked. The 5 g record stays as history.
const src=readFileSync(new URL("../src/main.jsx",import.meta.url),"utf8");
const seedSrc=src.slice(src.indexOf("const seed=")+"const seed=".length,src.indexOf("const ingredientMaster=")).trim().replace(/;$/,"");
const seed=new Function("return "+seedSrc)();
const migSrc=src.slice(src.indexOf("function migrate(a)"),src.indexOf("function read(raw)"));
const migrate=new Function(migSrc+";return migrate")();
const loadSrc=src.slice(src.indexOf("function load()"),src.indexOf("const empty="));
for(const [label,data] of [["seed",seed],["migrate(seed)",migrate(seed)],["legacy upgrade",migrate([{id:"PM-02",menu:"Pure Matcha",status:"SENSORY_LOCKED"}])]]){
  test(label+": no 5 g Pure Matcha is shown as locked",()=>{
    for(const x of data.filter(o=>o.menu==="Pure Matcha"&&/\b5 g\b/.test(o.formula||"")))assert.notEqual(x.status,"SENSORY_LOCKED",x.id);
  });
}
test("seed has a SENSORY_LOCKED Pure Matcha at 4 g with 40 g whisk water, no invented scores",()=>{
  const pm=seed.find(x=>x.id==="PM-03");
  assert.ok(pm);assert.equal(pm.status,"SENSORY_LOCKED");
  assert.match(pm.formula,/\b4 g\b/);assert.match(pm.formula,/water 40 g/);
  assert.equal(pm.t0+pm.t5+pm.t10,"");
});
test("the former 5 g baseline is kept as history, not deleted",()=>{
  const old=migrate(seed).find(x=>x.id==="PM-02");
  assert.ok(old);assert.equal(old.status,"HOLD");assert.ok(old.t0,"original tasting notes kept");
});
test("a fresh device loads the seed without the legacy migration",()=>{
  assert.match(loadSrc,/return seed\}/);
});
