# Thesicare

Herramientas clínicas y calculadoras para profesionales de salud.

## Agregar una escala

1. Copia `plantilla-escala.html` en esta misma carpeta y dale un nombre nuevo, por ejemplo `nueva-escala.html`. Conserva la plantilla original.
2. Cambia el título, la descripción y los campos de ejemplo por los datos de la escala. Añade su método, población, limitaciones y fuentes.
3. Implementa y prueba la lógica de cálculo y la validación para esa escala. La plantilla es solo visual: no calcula y sus controles están desactivados. No reutilices `script.js` sin adaptarlo: contiene la lógica específica de CKD-EPI.
4. Valida clínicamente la escala y comprueba su funcionamiento antes de publicarla. Cuando esté lista, habilita los controles, retira la etiqueta `noindex` de la copia y agrega un enlace a ella en `escalas.html`.
5. Haz commit y sincroniza los cambios con GitHub para publicarlos.

La plantilla no aparece en la lista de escalas y no debe usarse para atención clínica.
