"use strict";

const assert = require("node:assert/strict");
const { calculateEgfr, parseCreatinine } = require("./script.js");

// Reference cases from National Kidney Foundation table S1, rounded to integers.
for (const [age, sex, creatinine, expected] of [
  [18, "male", 0.90, 127],
  [18, "male", 0.91, 125],
  [18, "female", 0.70, 128],
  [18, "female", 0.71, 126],
  [90, "male", 0.50, 97],
  [90, "male", 1.50, 44],
  [90, "female", 0.50, 89],
  [90, "female", 1.50, 33]
]) {
  assert.equal(Math.round(calculateEgfr(age, sex, creatinine)), expected);
}

for (const age of [17, 18.5, NaN, Infinity]) {
  assert.throws(() => calculateEgfr(age, "female", 1));
}
for (const creatinine of [0, -1, NaN, Infinity]) {
  assert.throws(() => calculateEgfr(45, "female", creatinine));
}
assert.throws(() => calculateEgfr(45, "", 1));
assert.equal(parseCreatinine(" 0,85 "), 0.85);
assert.equal(parseCreatinine("0.85"), 0.85);
for (const input of ["", "1,2.3", "-1", "1e2", "1 mg/dL"]) {
  assert.ok(Number.isNaN(parseCreatinine(input)));
}
console.log("Pruebas de CKD-EPI y validación correctas.");
