"use strict";

function calculateEgfr(age, sex, creatinine) {
  if (!Number.isSafeInteger(age) || age < 18) {
    throw new Error("Ingresa una edad válida en años cumplidos, de 18 o más.");
  }
  if (sex !== "female" && sex !== "male") {
    throw new Error("Selecciona el sexo para el cálculo.");
  }
  if (!Number.isFinite(creatinine) || creatinine <= 0) {
    throw new Error("Ingresa una creatinina sérica válida mayor que cero, en mg/dL.");
  }

  const female = sex === "female";
  const kappa = female ? 0.7 : 0.9;
  const alpha = female ? -0.241 : -0.302;
  const ratio = creatinine / kappa;
  const result = 142 * Math.pow(Math.min(ratio, 1), alpha)
    * Math.pow(Math.max(ratio, 1), -1.2)
    * Math.pow(0.9938, age)
    * (female ? 1.012 : 1);

  if (!Number.isFinite(result) || result <= 0) {
    throw new Error("No se pudo calcular el resultado. Revisa los valores ingresados.");
  }
  return result;
}

function parseCreatinine(value) {
  const normalized = value.trim().replace(",", ".");
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) {
    return NaN;
  }
  return Number(normalized);
}

if (typeof document !== "undefined") {
  const form = document.getElementById("calculator-form");
  const error = document.getElementById("form-error");
  const empty = document.getElementById("result-empty");
  const result = document.getElementById("result-value");
  const output = document.getElementById("egfr");

  function clearResult() {
    empty.hidden = false;
    result.hidden = true;
    output.textContent = "";
    error.hidden = true;
    error.textContent = "";
  }

  form.addEventListener("input", clearResult);
  form.addEventListener("change", clearResult);
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearResult();

    const ageInput = document.getElementById("age");
    const sexInput = document.getElementById("sex");
    const creatinineInput = document.getElementById("creatinine");
    const age = Number(ageInput.value);
    const creatinine = parseCreatinine(creatinineInput.value);

    try {
      const egfr = calculateEgfr(age, sexInput.value, creatinine);
      output.textContent = new Intl.NumberFormat("es", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
      }).format(egfr);
      empty.hidden = true;
      result.hidden = false;
    } catch (validationError) {
      if (!(validationError instanceof Error)) throw validationError;
      error.textContent = validationError.message;
      error.hidden = false;
    }
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { calculateEgfr, parseCreatinine };
}
