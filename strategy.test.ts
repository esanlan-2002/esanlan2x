import { test } from "node:test";
import assert from "node:assert/strict";
import { decide, targetForDecision, type Snapshot, type Decision } from "./racer.js";
import { sizeAndStops } from "./risk.js";
import { regimeOf } from "./regime.js";

function fixture(direction = 1, width = 0.009): Snapshot {
  return {
    asset: "BTC", interval: "4h", funding: 0,
    candles: Array.from({length: 120}, (_, i) => {
      const c = 100 * Math.exp(direction * i * 0.003 + 0.001 * Math.sin(i));
      return { t: i*14_400_000, o:c, h:c*(1+width), l:c*(1-width), c, v:100 };
    })
  };
}
const flat: Decision = {action:"flat",size:0,stop:null,take:null,reason:"test"};
test("reject 1m and 5m without closing positions", async () => {
  for (const interval of ["1m","5m"]) assert.equal(targetForDecision(await decide({...fixture(),interval})),null);
});
test("short history holds", async () => assert.equal(targetForDecision(await decide({...fixture(),candles:[]})),null));
test("invalid prices hold", async () => {
  const s=fixture(); s.candles[0].c=NaN;
  assert.equal(targetForDecision(await decide(s)),null);
});
test("valid neutral exits; invalid flat holds", () => {
  assert.equal(targetForDecision(flat),0);
  assert.equal(targetForDecision({...flat,hold:true}),null);
});
test("established long and short", async () => {
  assert.equal((await decide(fixture(1))).action,"long");
  assert.equal((await decide(fixture(-1))).action,"short");
});
test("confirmed volatile long and short", async () => {
  for(const direction of [1,-1]){
    const s=fixture(direction,0.02);
    assert.equal(regimeOf(s),"volatile");
    assert.equal((await decide(s)).action,direction === 1?"long":"short");
  }
});
test("volatile with no direction stays flat", async () => {
  const s=fixture(0,0.02);
  assert.equal(regimeOf(s),"volatile");
  assert.equal((await decide(s)).action,"flat");
});
test("funding crowding blocks entry", async () => assert.equal((await decide({...fixture(),funding:0.001})).action,"flat"));
test("signed targets and cap", () => {
  assert.equal(targetForDecision({...flat,action:"long",size:.04}),.04);
  assert.equal(targetForDecision({...flat,action:"short",size:2}),-1);
});
test("no floor; high volatility scales exposure down", () => {
  const sig={bias:"long" as const,strength:.6,reason:"test"};
  const base=sizeAndStops(fixture(1),sig).size;
  const hi=sizeAndStops(fixture(1,.06),sig).size;
  assert.ok(hi>0 && hi<.1 && hi<base);
  assert.ok(base>0 && base<=1);
});
test("correct stop and take geometry", () => {
  const s=fixture(); const p=s.candles.at(-1)!.c;
  for(const bias of ["long","short"] as const){
    const r=sizeAndStops(s,{bias,strength:.8,reason:"test"});
    assert.ok(bias==="long"?r.stop<p&&r.take>p:r.stop>p&&r.take<p);
  }
});
test("invalid or tiny directional size produces no order", () => {
  for (const size of [NaN,0,.001]) assert.equal(targetForDecision({...flat,action:"long",size}),null);
});
