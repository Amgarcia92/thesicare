"use strict";

function parseSofaNumber(value, label, options = {}) {
  const text = value.trim().replace(",", ".");
  if (!text && options.optional) return null;
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) {
    throw new Error(`Ingresa un valor válido para ${label}.`);
  }
  const number = Number(text);
  if (!Number.isFinite(number) || number < (options.min ?? 0)
      || (options.max !== undefined && number > options.max)
      || (options.exclusiveMin && number === options.min)
      || (options.integer && !Number.isInteger(number))) {
    throw new Error(`Ingresa un valor válido para ${label}.`);
  }
  return number;
}

function calculateSofa(values) {
  const number = (key, label, options) => parseSofaNumber(values[key], label, options);
  const pao2 = number("pao2", "PaO₂", { min: 0, exclusiveMin: true });
  const fio2 = number("fio2", "FiO₂ (entre 21 y 100 %)", { min: 21, max: 100 });
  if (!["yes", "no"].includes(values.support)) throw new Error("Selecciona si hay soporte respiratorio.");
  const platelets = number("platelets", "plaquetas");
  const bilirubin = number("bilirubin", "bilirrubina");
  if (!["mg", "umol"].includes(values["bilirubin-unit"])) throw new Error("Selecciona la unidad de bilirrubina.");
  const map = number("map", "PAM", { min: 0, exclusiveMin: true });
  const dopamine = number("dopamine", "dopamina");
  const dobutamine = number("dobutamine", "dobutamina");
  const epinephrine = number("epinephrine", "adrenalina");
  const norepinephrine = number("norepinephrine", "noradrenalina");
  const gcs = number("gcs", "Glasgow (3 a 15)", { min: 3, max: 15, integer: true });
  const creatinine = number("creatinine", "creatinina", { optional: true, min: 0, exclusiveMin: true });
  const urine = number("urine", "diuresis de 24 horas", { optional: true });
  if (creatinine === null && urine === null) throw new Error("Ingresa creatinina, diuresis de 24 horas o ambas.");
  if (creatinine !== null && !["mg", "umol"].includes(values["creatinine-unit"])) {
    throw new Error("Selecciona la unidad de creatinina.");
  }
  if (!["known", "zero"].includes(values["baseline-mode"])) throw new Error("Selecciona cómo determinar el SOFA basal.");
  const baseline = values["baseline-mode"] === "zero" ? 0
    : number("baseline", "SOFA basal (0 a 24)", { min: 0, max: 24, integer: true });

  const ratio = pao2 / (fio2 / 100);
  if (!Number.isFinite(ratio)) throw new Error("No se pudo calcular PaO₂/FiO₂. Revisa los valores.");
  const respiratory = ratio < 100 && values.support === "yes" ? 4
    : ratio < 200 && values.support === "yes" ? 3 : ratio < 300 ? 2 : ratio < 400 ? 1 : 0;
  const coagulation = platelets < 20 ? 4 : platelets < 50 ? 3 : platelets < 100 ? 2 : platelets < 150 ? 1 : 0;
  const liverThresholds = values["bilirubin-unit"] === "mg" ? [1.2, 2, 6, 12] : [20, 33, 102, 204];
  const liver = liverThresholds.filter(threshold => bilirubin >= threshold).length;
  const cardiovascular = dopamine > 15 || epinephrine > 0.1 || norepinephrine > 0.1 ? 4
    : dopamine > 5 || epinephrine > 0 || norepinephrine > 0 ? 3
      : dopamine > 0 || dobutamine > 0 ? 2 : map < 70 ? 1 : 0;
  const neurological = gcs < 6 ? 4 : gcs < 10 ? 3 : gcs < 13 ? 2 : gcs < 15 ? 1 : 0;
  const renalThresholds = values["creatinine-unit"] === "mg" ? [1.2, 2, 3.5, 5] : [110, 171, 300, 440];
  const renalCreatinine = creatinine === null ? 0 : renalThresholds.filter(threshold => creatinine >= threshold).length;
  const renalUrine = urine === null ? 0 : urine < 200 ? 4 : urine < 500 ? 3 : 0;
  const renal = Math.max(renalCreatinine, renalUrine);
  const components = { Respiratorio: respiratory, Coagulación: coagulation, Hepático: liver, Cardiovascular: cardiovascular, Neurológico: neurological, Renal: renal };
  const total = Object.values(components).reduce((sum, score) => sum + score, 0);
  return { ratio, components, total, baseline, delta: total - baseline, renalIncomplete: creatinine === null || urine === null };
}

if (typeof document !== "undefined") {
  const form = document.getElementById("sofa-form");
  const mode = document.getElementById("baseline-mode");
  const baselineField = document.getElementById("baseline-field");
  const empty = document.getElementById("sofa-empty");
  const result = document.getElementById("sofa-result");
  const error = document.getElementById("sofa-error");

  function clearResult() {
    empty.hidden = false;
    result.hidden = true;
    error.hidden = true;
    error.textContent = "";
  }

  form.addEventListener("input", clearResult);
  form.addEventListener("change", function () {
    clearResult();
    baselineField.hidden = mode.value !== "known";
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearResult();
    const ids = ["pao2", "fio2", "support", "platelets", "bilirubin", "bilirubin-unit", "map", "dopamine", "dobutamine", "epinephrine", "norepinephrine", "gcs", "creatinine", "creatinine-unit", "urine", "baseline-mode", "baseline"];
    const values = Object.fromEntries(ids.map(id => [id, document.getElementById(id).value]));
    try {
      const score = calculateSofa(values);
      document.getElementById("sofa-total").textContent = score.total;
      document.getElementById("sofa-pf").textContent = `PaO₂/FiO₂: ${new Intl.NumberFormat("es", { maximumFractionDigits: 1 }).format(score.ratio)} mmHg`;
      const list = document.getElementById("sofa-components");
      list.replaceChildren();
      for (const [name, points] of Object.entries(score.components)) {
        const item = document.createElement("li");
        item.textContent = `${name}: ${points} / 4`;
        list.appendChild(item);
      }
      document.getElementById("sofa-delta").textContent = `SOFA basal: ${score.baseline} · ΔSOFA: ${score.delta > 0 ? "+" : ""}${score.delta}`;
      document.getElementById("sofa-interpretation").textContent = score.delta >= 2
        ? "El aumento es ≥ 2 puntos. En presencia de infección sospechada o confirmada, valora si la disfunción orgánica es consecuencia de ella (Sepsis-3)."
        : "El aumento es menor de 2 puntos. Este resultado no descarta sepsis ni sustituye la valoración clínica.";
      const warning = document.getElementById("sofa-renal-warning");
      warning.hidden = !score.renalIncomplete;
      warning.textContent = score.renalIncomplete ? "Solo se ingresó uno de los dos indicadores renales; el SOFA podría estar subestimado." : "";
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
  module.exports = { calculateSofa };
}
