import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {januaryCampaignLink} from "./januaryCampaign.ts";
test("SITE19: seasonal opt-in never opens the retired lead landing",()=>{
 for(const v of [undefined,"false","https://other.example"])assert.equal(januaryCampaignLink(v,"home"),null);
 for(const placement of ["home","menu"] as const)assert.equal(januaryCampaignLink("true",placement),"/demo");
 const home=readFileSync("src/components/home-v82/HomeV82Content.tsx","utf8"),header=readFileSync("src/components/Header.tsx","utf8");
 assert.match(home,/href=\{campaign\}/);assert.match(header,/href=\{campaign\}/);
 assert.doesNotMatch(home,/Garanta 2 meses grátis/);
});
