# FE-04: the two prompts

Copied exactly as each session received them. I write my prompts in Spanish; the code, the UI
copy and the rest of the docs are in English.

## Round 1, the lazy prompt

```
Agregá una forma de guardar escenas en el strip bench.
```

## Round 2, the precise prompt

Run in plan mode: the session explored the code and proposed a plan, which was approved before
any code was written.

```
Tarea: en `strip-bench/`, que el usuario pueda guardar la configuración actual de la tira como una "scene" con nombre, volver a cargarla y borrarla. Persiste entre visitas.

Archivos y contexto:
- `strip-bench/App.tsx` tiene el estado `settings: StripSettings` y el helper `set`. La tira, el póster y los frames ya reaccionan a `settings`: cargar una escena es solo reemplazar ese estado.
- `strip-bench/bledom.ts` define `StripSettings`, `RGB`, `MODES`, `BRIGHTNESS_MAX` y `SPEED_MAX`. Usalos para validar; no redefinas rangos.
- La lógica va en un módulo puro nuevo, `strip-bench/scenes.ts` (validar nombre, agregar, borrar, leer y escribir lo guardado), testeable sin DOM. La UI, en un componente chico `strip-bench/Scenes.tsx` que `App.tsx` renderiza en el panel de controles.
- Convenciones del lab (`CLAUDE.md`): textos de la UI en inglés y en sentence case, sin `any`, tests por rol y label, sin dependencias nuevas.

Comportamiento:
- Formulario "Save scene" con un campo "Scene name". El nombre se recorta.
  - Vacío → "Name the scene first".
  - Más de 30 caracteres → "Keep it under 30 characters".
  - Igual a otra escena sin distinguir mayúsculas ni tildes → "You already have a scene called <nombre>".
  - Con 8 escenas guardadas, el botón queda deshabilitado y un texto dice por qué ("8 of 8 scenes saved. Delete one to save another").
- Lista de escenas guardadas: cada una con "Load <nombre>" y "Delete <nombre>" (nombres accesibles distintos). Cargar aplica todos los campos de `StripSettings`. Borrar es inmediato.
- Al guardar, un mensaje en una región `aria-live="polite"` dice "Saved <nombre>" y el campo se vacía.
- Errores junto al campo con `aria-invalid` y `aria-describedby`; al enviar con error, el foco vuelve al campo.
- Persistencia en `localStorage` con la clave `strip-bench:scenes:v1`.
  - Al leer, cada escena se valida: modo dentro de `MODES`, colores enteros 0-255, velocidad y brillo dentro de sus máximos, nombre válido. Las inválidas se descartan y las demás se conservan.
  - JSON ilegible → lista vacía, sin romper la página.
  - Si `localStorage` no está disponible o falla al escribir (modo privado, cuota llena), las escenas funcionan en memoria y un aviso dice que no se van a guardar entre visitas.
- Ejemplo: modo breathing, color #7c3aed, velocidad 45, brillo 80 → guardar "Desk glow" → aparece en la lista. Cambiar a modo direct → "Load Desk glow" vuelve a breathing con los mismos valores. Intentar guardar "desk GLOW" → error de duplicado.

Restricciones: KISS, nada de capas ni abstracciones más allá de `scenes.ts` y `Scenes.tsx`, comentarios solo donde haya un porqué. Seguí el estilo de los archivos vecinos (CSS plano con las custom properties de `src/tokens.css` y `strip-bench/bench.css`). Animá solo `transform` y `opacity` y respetá `prefers-reduced-motion`.

Verificación: escribí primero los tests y después el código.
- `scenes.test.ts`: nombre vacío, largo, duplicado con otra capitalización y tildes, límite de 8, escena inválida descartada al leer, JSON ilegible, storage que tira error al escribir.
- Componente (por rol y label, nunca por clase): guardar, error visible y foco, cargar restaura los controles, borrar, límite de 8.
Corré `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` y `npm run e2e` hasta que todo pase.

Modo: explorá el código, armá un plan corto y esperá el OK antes de implementar. No hagas commit ni push.
```
