"use strict";

const assert = require("node:assert/strict");
const { calculateSofa } = require("./sofa.js");

const normal = {
  pao2: "100", fio2: "21", support: "no", platelets: "150",
  bilirubin: "1", "bilirubin-unit": "mg", map: "70",
  dopamine: "0", dobutamine: "0", epinephrine: "0", norepinephrine: "0",
  gcs: "15", creatinine: "1", "creatinine-unit": "mg", urine: "500",
  "baseline-mode": "zero", baseline: ""
};
const score = changes => calculateSofa({ ...normal, ...changes });
assert.equal(score({}).total, 0);

for (const [ratio, support, expected] of [
  [400, "yes", 0], [399, "yes", 1], [299, "yes", 2], [199, "yes", 3],
  [99, "yes", 4], [99, "no", 2], [200, "yes", 2], [100, "yes", 3]
]) {
  assert.equal(score({ pao2: String(ratio), fio2: "100", support }).components.Respiratorio, expected);
}
for (const [value, expected] of [[150, 0], [149, 1], [99, 2], [49, 3], [19, 4]]) {
  assert.equal(score({ platelets: String(value) }).components.Coagulación, expected);
}
for (const [unit, thresholds] of [["mg", [1.2, 2, 6, 12]], ["umol", [20, 33, 102, 204]]]) {
  thresholds.forEach((value, i) => assert.equal(score({ bilirubin: String(value), "bilirubin-unit": unit }).components.Hepático, i + 1));
}
for (const [changes, expected] of [
  [{ map: "69" }, 1], [{ dopamine: "5" }, 2], [{ dobutamine: "0,1" }, 2],
  [{ dopamine: "5,01" }, 3], [{ epinephrine: "0,1" }, 3],
  [{ norepinephrine: "0,101" }, 4], [{ dopamine: "15" }, 3], [{ dopamine: "15,01" }, 4]
]) assert.equal(score(changes).components.Cardiovascular, expected);
for (const [gcs, expected] of [[15, 0], [14, 1], [12, 2], [9, 3], [5, 4]]) {
  assert.equal(score({ gcs: String(gcs) }).components.Neurológico, expected);
}
for (const [unit, thresholds] of [["mg", [1.2, 2, 3.5, 5]], ["umol", [110, 171, 300, 440]]]) {
  thresholds.forEach((value, i) => assert.equal(score({ creatinine: String(value), "creatinine-unit": unit }).components.Renal, i + 1));
}
assert.equal(score({ urine: "499" }).components.Renal, 3);
assert.equal(score({ urine: "199" }).components.Renal, 4);
assert.equal(score({ creatinine: "5", urine: "500" }).components.Renal, 4);
assert.equal(score({ creatinine: "", urine: "100" }).renalIncomplete, true);
assert.equal(score({ urine: "", creatinine: "1" }).renalIncomplete, true);
assert.equal(score({ platelets: "19", "baseline-mode": "known", baseline: "6" }).delta, -2);
for (const changes of [
  { pao2: "" }, { fio2: "20" }, { support: "" }, { platelets: "-1" },
  { bilirubin: "NaN" }, { "bilirubin-unit": "" }, { dopamine: "" }, { gcs: "2" },
  { creatinine: "", urine: "" }, { "creatinine-unit": "" }, { "baseline-mode": "" },
  { "baseline-mode": "known", baseline: "25" }
]) assert.throws(() => score(changes));
console.log("Pruebas de SOFA clásico correctas.");
