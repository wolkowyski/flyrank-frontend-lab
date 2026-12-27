<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/logo-dark.svg"><img src="docs/img/logo-light.svg" alt="Frontend lab, al lado de cuatro luces unidas: roja, azul, verde y una violeta más grande" width="440"></picture>

# FlyRank Frontend Lab

**Seis páginas web chicas, cada una armada alrededor de un solo problema de front-end.**

Mis trabajos del recorrido Front-end AI Engineering de la pasantía de FlyRank AI. Vengo del backend, así que elegí lo que desde ahí se suele saltear.<br><b><a href="https://wolkowyski.github.io/flyrank-frontend-lab/">Abrir el sitio</a></b>: todo se puede usar ahí mismo, sin instalar nada. Es donde se abren los ejercicios de <a href="https://wolkowyski.github.io/flyrank/">mi portafolio</a>. La interfaz está en inglés.

<a href="#en-windows"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/es/download-windows-dark.svg"><img src="docs/img/es/download-windows-light.svg" alt="Correrlo en Windows" height="46"></picture></a>
<a href="#en-linux-y-macos"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/es/download-linux-dark.svg"><img src="docs/img/es/download-linux-light.svg" alt="Correrlo en Linux" height="46"></picture></a>

<a href="https://wolkowyski.github.io/flyrank-frontend-lab/"><img src="https://img.shields.io/badge/en%20l%C3%ADnea-GitHub%20Pages-6B3A8A?style=flat-square" alt="en línea: GitHub Pages"></a>
<a href="https://github.com/wolkowyski/flyrank-frontend-lab/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/wolkowyski/flyrank-frontend-lab/ci.yml?branch=main&style=flat-square&label=pruebas" alt="CI"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/licencia-MIT-6e7681?style=flat-square" alt="licencia: MIT"></a>

<img src="https://img.shields.io/badge/React%2019-087EA4?style=flat-square&logo=react&logoColor=white" alt="React 19">
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
<img src="https://img.shields.io/badge/Vite%208-6B3A8A?style=flat-square&logo=vite&logoColor=white" alt="Vite 8">
<img src="https://img.shields.io/badge/three.js-18201D?style=flat-square&logo=threedotjs&logoColor=white" alt="three.js">
<img src="https://img.shields.io/badge/WebGL2-7E2D27?style=flat-square&logo=webgl&logoColor=white" alt="WebGL2">
<img src="https://img.shields.io/badge/Next.js%2016-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16">
<img src="https://img.shields.io/badge/Vitest-4C6026?style=flat-square&logo=vitest&logoColor=white" alt="Vitest">
<img src="https://img.shields.io/badge/Playwright-2E7D32?style=flat-square" alt="Playwright">

[English](README.md) · **Español**

[El problema](#-el-problema) &nbsp;·&nbsp;
[Qué hace](#-qué-hace) &nbsp;·&nbsp;
[Instalación](#-instalación) &nbsp;·&nbsp;
[Funciones](#-funciones) &nbsp;·&nbsp;
[Cómo funciona](#-cómo-funciona) &nbsp;·&nbsp;
[Cómo se controla la calidad](#-cómo-se-controla-la-calidad) &nbsp;·&nbsp;
[Límites](#-límites) &nbsp;·&nbsp;
[Preguntas](#-preguntas)

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/all-phone.webp">
  <img src="docs/img/all.webp" alt="Las seis piezas andando a la vez: una pared oscura con obras, un chat que diseña una luz, un diálogo que se maneja con el teclado, dos botones que cambian de estado, un monitor con una tira LED en 3D y cuatro luces unidas al lado de un nombre" width="100%">
</picture>

<sub>Seis segundos de cada pieza, grabados del sitio.</sub>

</div>

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/problem-dark.svg"><img src="docs/img/icons/problem-light.svg" alt="" width="26" align="absmiddle"></picture> El problema

| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/window-dark.svg"><img src="docs/img/icons/window-light.svg" alt="" width="36" align="absmiddle"></picture><br>Botones que no dicen nada | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/keys-dark.svg"><img src="docs/img/icons/keys-light.svg" alt="" width="36" align="absmiddle"></picture><br>Páginas que piden mouse | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/speed-dark.svg"><img src="docs/img/icons/speed-light.svg" alt="" width="36" align="absmiddle"></picture><br>Gráficos para todos |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
|                                                                   Apretás, la pantalla queda igual y apretás de nuevo. El pedido salió dos veces.                                                                    |                                                       Se abre un diálogo y el teclado queda atrás. Quien no usa mouse no puede entrar, o no puede salir.                                                       |                                                     Un motor 3D se descarga en un teléfono que pidió ahorrar datos, y sigue dibujando cuando nadie mira.                                                     |

En una captura no se ve nada de esto, así que cada pieza del laboratorio toma uno de estos problemas y lo resuelve donde lo podés probar.

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/what-dark.svg"><img src="docs/img/icons/what-light.svg" alt="" width="26" align="absmiddle"></picture> Qué hace

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/img/es/map-phone-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/img/es/map-phone-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/es/map-dark.svg">
  <img src="docs/img/es/map-light.svg" alt="Cinco páginas estáticas en GitHub Pages y una app en Vercel. Light hunt lee el Cleveland Museum of Art. Strip bench y Light designer comparten bledom.ts, una versión de mi driver de OpenRGB" width="100%">
</picture>

Cada carpeta es una pieza, con su página, sus pruebas y sus notas. Dos manejan lo mismo, la tira LED de atrás de mi monitor, con el protocolo del [driver que escribí para ella](https://github.com/wolkowyski/OpenRGB_Custom).

| Semana | Pieza                                                                                                 | Qué muestra                                                                                                                                         |
| :----: | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
|   1    | Este repositorio                                                                                      | Licencia, reglas para un asistente de IA y commits con convención desde el primer día. [Una crítica](docs/fe-01/README.md)                          |
|   2    | [Escenas guardadas, hechas dos veces](https://wolkowyski.github.io/flyrank-frontend-lab/strip-bench/) | La misma función pedida en una línea y con una especificación, comparadas. [El método](docs/fe-04/WORKFLOW.md)                                      |
|   3    | [Light hunt](https://wolkowyski.github.io/flyrank-frontend-lab/light-hunt/)                           | Una app en React hecha con IA, de a un pedido chico por vez. [Pedidos y arreglos](light-hunt/README.md)                                             |
|   3    | [Light designer](https://light-designer-rouge.vercel.app)                                             | Un chat que contesta palabra por palabra y usa una herramienta del servidor. Lleva siete de los quince trabajos. [README](light-designer/README.md) |
|   4    | [Accessible components](https://wolkowyski.github.io/flyrank-frontend-lab/playground/)                | Un diálogo, pestañas y un desplegable a mano, al lado de shadcn/ui. [Lo que me faltó](playground/NOTES.md)                                          |
|   6    | [Buttons with a brain](https://wolkowyski.github.io/flyrank-frontend-lab/buttons/)                    | Todos los estados a la vista, y movimiento que se puede cortar. [Tiempos](buttons/README.md)                                                        |
|   7    | [Strip bench](https://wolkowyski.github.io/flyrank-frontend-lab/strip-bench/)                         | Mi tira LED en 3D, con el protocolo real. [Rendimiento](strip-bench/README.md)                                                                      |
|   8    | [Signature hero](https://wolkowyski.github.io/flyrank-frontend-lab/hero/)                             | Un shader a pantalla completa escrito desde cero. [El shader](hero/hero.frag)                                                                       |
|   8    | [Cursada](https://cursada-wolkowyski.vercel.app)                                                      | El proyecto final del recorrido, una agenda de estudio en su propio repositorio. [Repositorio](https://github.com/wolkowyski/cursada)               |

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/install-dark.svg"><img src="docs/img/icons/install-light.svg" alt="" width="26" align="absmiddle"></picture> Instalación

Para probarlo no hay que instalar nada: [abrí el sitio](https://wolkowyski.github.io/flyrank-frontend-lab/). Para correr tu propia copia hacen falta [Node.js](https://nodejs.org) 22 o más nuevo y [Git](https://git-scm.com). Sin cuentas y sin claves.

### En Windows

```powershell
git clone https://github.com/wolkowyski/flyrank-frontend-lab.git
cd flyrank-frontend-lab
npm ci
npm run dev
```

### En Linux y macOS

```bash
git clone https://github.com/wolkowyski/flyrank-frontend-lab.git
cd flyrank-frontend-lab
npm ci
npm run dev
```

Abrí [localhost:5173](http://localhost:5173) y elegí una pieza.

<details>
<summary><b>El light designer, que es una app aparte</b></summary>

Tiene un servidor, así que corre aparte. Desde la misma carpeta:

```bash
cd light-designer
npm ci
npm run dev
```

Abrí [localhost:3000](http://localhost:3000). Sin clave contesta en **modo demo**: reglas fijas, por la misma ruta, la misma transmisión y la misma herramienta que el modelo real, y la pantalla lo avisa. Para usar el modelo, copiá `.env.example` como `.env.local` y pegá una [clave gratis de Groq](https://console.groq.com/keys), que no pide tarjeta.

</details>

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/features-dark.svg"><img src="docs/img/icons/features-light.svg" alt="" width="26" align="absmiddle"></picture> Funciones

### ¿Qué está haciendo mi botón?

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/buttons-phone.webp">
  <img src="docs/img/buttons.webp" alt="Se aprieta Send cuatro veces: dice Sending, cuenta tres clics descartados y termina en Sent. Después Deploy falla, se pone rojo, dice Retry deploy y a la segunda anda" width="100%">
</picture>

Dos botones que muestran cada estado: listo, trabajando, hecho y fallado, cada uno con su color, su ícono y su texto. Un clic que llega mientras trabajan se cuenta y se descarta, así que apretar rápido nunca manda dos veces. Debajo de cada botón, un mapa de sus estados enciende el que está pasando. Con «reducir movimiento» se va el movimiento y quedan todos los estados.

### ¿Qué bytes manda este color?

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/bench-phone.webp">
  <img src="docs/img/bench.webp" alt="Un escritorio en 3D con un monitor y una luz detrás. La luz respira en violeta, pasa a naranja, amarillo y verde, la vista gira hacia un costado y después salta entre siete colores. La tabla de abajo muestra los bytes de cada ajuste" width="100%">
</picture>

La tira LED de atrás de mi monitor, rehecha en el navegador. Elegís un efecto, un color, una velocidad y un brillo, y la tabla lista las tramas de nueve bytes que mi driver le escribiría a la tira real, y enciende los bytes que cambiaron. También muestra lo que la tira no puede: para sus efectos conoce siete colores, así que el tuyo pasa a ser el más cercano.

### ¿Puedo pedir una luz con palabras?

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/designer-phone.webp">
  <img src="docs/img/designer.webp" alt="Alguien pide algo calmo que respire. Aparece una tarjeta con la tira apagada, después encendida en azul con sus ajustes y sus tramas, y la explicación llega palabra por palabra. Apply to strip enciende la vista previa, que empieza a respirar" width="100%">
</picture>

Describís un clima y la respuesta llega palabra por palabra. El modelo llama a una herramienta del servidor, el servidor controla cada valor, y nada llega a la tira hasta que apretás el botón. Se puede frenar a la mitad, y cada falla dice qué pasó y cómo seguir. Esta grabación está en modo demo.

### ¿Qué hay colgado hoy en la pared?

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/hunt-phone.webp">
  <img src="docs/img/hunt.webp" alt="Una pared oscura con obras debajo de lamparitas de bronce. Se guardan dos y sus lámparas alumbran más, y la vista Saved muestra solo esas dos" width="100%">
</picture>

Hasta veinte obras sobre la luz, elegidas al azar en el [Cleveland Museum of Art](https://openaccess-api.clevelandart.org/), distintas en cada visita. Se puede buscar en la colección, y lo que guardás queda en tu navegador. La hice con una IA en seis pasos chicos, y sus notas tienen cada pedido y los ocho errores que arreglé.

### ¿Se puede usar sin mouse?

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/playground-phone.webp">
  <img src="docs/img/playground.webp" alt="Solo con el teclado: las flechas cambian de pestaña y dan la vuelta, Enter abre una sección y después un diálogo, Shift Tab va al último botón, Tab vuelve al primer campo y Esc regresa al botón que lo abrió" width="100%">
</picture>

Un diálogo, pestañas y un desplegable escritos a mano a partir de los [patrones WAI-ARIA](https://www.w3.org/WAI/ARIA/apg/), con los mismos de shadcn/ui al lado. Después de hacer los míos leí el código de la biblioteca, y las notas cuentan qué resolvía y yo no. La página también muestra qué tecla estás apretando; los nombres grandes se agregaron a la grabación.

### ¿Quién soy, en cuatro luces?

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/hero-phone.webp">
  <img src="docs/img/hero.webp" alt="Una página oscura con el nombre Braian Wolkowyski y cuatro luces unidas, roja, azul, verde y violeta, que derivan y se inclinan despacio hacia el puntero" width="100%">
</picture>

Las cuatro áreas de mi portafolio, unidas como los nodos de una máquina NUMA. Es un [fragment shader](hero/hero.frag) escrito desde cero, con cada parte comentada. La página entera son 10 kB de código, y se frena cuando nadie la mira.

### Y además

<table><tr><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/window-dark.svg"><img src="docs/img/icons/window-light.svg" alt="" width="22" align="absmiddle"></picture> &nbsp;<b>Claro&nbsp;y&nbsp;oscuro</b></td><td>Sigue al sistema, o lo que hayas elegido en mi portafolio: los dos sitios comparten la dirección.</td></tr><tr><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/notes-dark.svg"><img src="docs/img/icons/notes-light.svg" alt="" width="22" align="absmiddle"></picture> &nbsp;<b>Escenas</b></td><td>Strip bench y Light designer guardan hasta ocho escenas cada uno, en tu navegador, y dos pestañas abiertas las comparten.</td></tr><tr><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/branch-dark.svg"><img src="docs/img/icons/branch-light.svg" alt="" width="22" align="absmiddle"></picture> &nbsp;<b>Hecho&nbsp;dos&nbsp;veces</b></td><td>Las dos ramas <code>drill/</code> conservan las dos versiones del ejercicio de la semana 2, para compararlas.</td></tr><tr><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/shield-dark.svg"><img src="docs/img/icons/shield-light.svg" alt="" width="22" align="absmiddle"></picture> &nbsp;<b>Fallas</b></td><td>Agregale <code>?sabotage=429</code>, <code>midstream</code> o <code>badjson</code> a light designer, y el próximo mensaje falla de esa forma.</td></tr><tr><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/activity-dark.svg"><img src="docs/img/icons/activity-light.svg" alt="" width="22" align="absmiddle"></picture> &nbsp;<b>Estado</b></td><td><a href="https://light-designer-rouge.vercel.app/health">Qué versión está publicada</a>, si pasaron las pruebas y qué modelo contesta.</td></tr><tr><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/report-dark.svg"><img src="docs/img/icons/report-light.svg" alt="" width="22" align="absmiddle"></picture> &nbsp;<b>Registro</b></td><td>La página de los botones anota cada cambio con su hora, para comparar el movimiento con los números.</td></tr></table>

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/how-dark.svg"><img src="docs/img/icons/how-light.svg" alt="" width="26" align="absmiddle"></picture> Cómo funciona

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/img/es/loading-phone-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/img/es/loading-phone-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/es/loading-dark.svg">
  <img src="docs/img/es/loading-light.svg" alt="Strip bench se abre con un dibujo. El 3D se descarga si hay WebGL2, nadie pidió menos movimiento o datos y está por verse; después dibuja solo a la vista y cuando algo se mueve" width="100%">
</picture>

La vista 3D es lo más pesado de todo, así que espera su turno. Si no puede arrancar, o falla la descarga, queda el dibujo y los controles y la tabla andan igual. Con un color fijo deja de dibujar hasta que toques algo.

<details>
<summary><b>Cuánto baja cada página</b></summary>

| Página                       | Comprimido |
| ---------------------------- | ---------: |
| Índice                       |      11 kB |
| Signature hero               |      10 kB |
| Light hunt                   |      81 kB |
| Buttons with a brain         |      83 kB |
| Accessible components        |     121 kB |
| Strip bench, con la vista 3D |     274 kB |

Primera visita al sitio compilado, en Chrome, comprimido con gzip como lo hace GitHub Pages. Cuenta el código. La letra suma 47 kB y las imágenes llegan a medida que bajás; una grabación se descarga solo si apretás play. React ocupa unos 70 kB en cada página que lo usa.

</details>

<details>
<summary><b>Los estados de un botón</b></summary>

```mermaid
stateDiagram-v2
    direction LR
    [*] --> idle
    idle --> loading: clic
    loading --> success: anduvo
    loading --> error: falló
    success --> idle: un momento después
    error --> loading: clic, el reintento
    loading --> loading: clic, descartado
```

Lo que no está en el dibujo se ignora. Es una función pura en [`machine.ts`](buttons/machine.ts), así que cada regla se prueba sin navegador.

</details>

<details>
<summary><b>De una frase a una luz</b></summary>

```mermaid
sequenceDiagram
    actor Vos
    participant Página
    participant Servidor
    participant Modelo
    Vos->>Página: algo calmo que respire
    Página->>Servidor: toda la conversación
    Servidor->>Servidor: límites, y solo texto y escenas
    Servidor->>Modelo: mensaje y herramienta
    Modelo-->>Servidor: designScene(breathing, azul, 20, 35)
    Servidor->>Servidor: controla los valores, arma las tramas
    Servidor-->>Página: la tarjeta de la escena
    Modelo-->>Página: por qué queda bien, palabra por palabra
    Vos->>Página: Apply to strip
```

La clave queda en el servidor. El modelo es el plan gratis de Groq, o las reglas fijas del modo demo. [Más en su README](light-designer/README.md#architecture), en inglés.

</details>

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/check-dark.svg"><img src="docs/img/icons/check-light.svg" alt="" width="26" align="absmiddle"></picture> Cómo se controla la calidad

Cada push corre los mismos controles en [GitHub Actions](.github/workflows/ci.yml), y el sitio se publica solo si pasan todos.

- **Formato, lint y tipos.** Prettier, oxlint con las reglas de React y de accesibilidad, y TypeScript en modo estricto, sin `any`.
- **Pruebas de unidades y componentes.** Vitest con Testing Library, que busca las cosas por su rol y su nombre, como un lector de pantalla. La lógica está en funciones puras: el botón, las tramas, los tiempos del shader.
- **De punta a punta.** Playwright sobre el sitio compilado, en tamaño de computadora y de teléfono. Cada página carga sin errores, entra en la pantalla y pasa axe en WCAG 2.2 AA, en claro y en oscuro. Light designer corre también en Firefox y en el motor de Safari.

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/limits-dark.svg"><img src="docs/img/icons/limits-light.svg" alt="" width="26" align="absmiddle"></picture> Límites

- Strip bench no se conecta con una tira de verdad. Las tramas son las del driver, pero la velocidad de los efectos es una aproximación: la tira no la publica.
- La vista 3D se gira solo con el mouse o con el dedo. Todo lo demás anda con el teclado.
- Las escenas guardadas quedan en el navegador donde se guardaron: no hay cuentas, así que no te siguen a otro dispositivo.
- No se probó en un iPhone de verdad, solo en el motor de Safari y con el tamaño de un iPhone.

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/questions-dark.svg"><img src="docs/img/icons/questions-light.svg" alt="" width="26" align="absmiddle"></picture> Preguntas

<details>
<summary><b>¿Algo de esto cuesta plata?</b></summary>

No. GitHub Pages y el plan hobby de Vercel son gratis, el museo no pide clave, y el modelo corre en el plan gratis de Groq, en una cuenta sin tarjeta. Si se acaba el cupo, el chat lo dice.

</details>

<details>
<summary><b>¿Por qué hay un CLAUDE.md en el repositorio?</b></summary>

Fue el primer trabajo: dejar escrito con qué está hecho y qué reglas tiene que seguir acá un asistente de IA. Creció con los errores del ejercicio de la semana 2. [Leelo](CLAUDE.md), en inglés.

</details>

<details>
<summary><b>¿Qué parte tuvieron las herramientas de IA?</b></summary>

Trabajar con ellas es lo que enseña el recorrido. Tres textos cuentan qué pedí, qué volvió mal y qué cambié: [Light hunt](light-hunt/README.md#what-i-fixed-by-hand), [Light designer](light-designer/README.md#how-ai-tools-built-this) y [la misma función dos veces](docs/fe-04/WORKFLOW.md), en inglés.

</details>

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/dev-dark.svg"><img src="docs/img/icons/dev-light.svg" alt="" width="26" align="absmiddle"></picture> Contribuir

```bash
npm run format:check && npm run lint && npm run typecheck
npm test                # unidades y componentes, también de light designer
npm run build
npm run e2e             # en el Chrome que tengas instalado
```

Los tipos y las pruebas incluyen a light designer, así que antes corré una vez `npm ci` dentro de `light-designer/`. Sus pruebas de punta a punta están en [su README](light-designer/README.md#run-it), en inglés.

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/license-dark.svg"><img src="docs/img/icons/license-light.svg" alt="" width="26" align="absmiddle"></picture> Licencia

[MIT](LICENSE), de Braian Wolkowyski. Las obras y sus datos son del [Cleveland Museum of Art Open Access](https://openaccess-api.clevelandart.org/), CC0. El diálogo, las pestañas y el botón de `playground/shadcn/` los generó [shadcn/ui](https://ui.shadcn.com), también MIT.
