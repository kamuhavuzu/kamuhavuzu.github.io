"use strict";
const assert = require("node:assert/strict");
const { resmiAlanAdi } = require("../kaynak-guven.js");

for (const host of [
  "www.ornek.gov.tr",
  "personel.universite.edu.tr",
  "belediye.bel.tr",
  "www.tsk.tr",
  "pa.edu.tr",
  "okul.k12.tr",
  "www.bddk.org.tr",
  "www.tse.org.tr",
  "kariyer.turksat.com.tr",
  "kariyer.halkbank.com.tr",
  "kariyer.ibb.istanbul"
]) {
  assert.equal(resmiAlanAdi(host), true, host + " resmî olarak tanınmalı");
}

for (const host of [
  "memurlar.net",
  "kamupersonel.com.tr",
  "fakegovtr.com",
  "gov.tr.attacker.example",
  "",
  "example.com"
]) {
  assert.equal(resmiAlanAdi(host), false, host + " otomatik resmî sayılmamalı");
}

console.log("Resmî kaynak alan adı testleri başarılı.");
