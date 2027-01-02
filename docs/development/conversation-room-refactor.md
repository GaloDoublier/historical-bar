# Refacción de la sala de conversación — escena, diálogo y ambientes

**Fecha:** 2027-01-01 · **Estado:** alcance aprobado, pendiente de implementación y entrega de assets.  
**Baseline revisada:** `main` en [bb38560](https://github.com/GaloDoublier/historical-bar/commit/bb385603955851f636200da1858321f0b9b84483), después de PR #8.  
**Ámbito:** exclusivamente sala `/chat/[characterId]` y sus componentes/estilos/assets frontend. Esta especificación reemplaza las restricciones visuales históricas de A1 para dicha sala. Complementa, no reemplaza, el [motor de actuación](conversation-performance.md) y el [plan de backend/LLM](backend-llm-plan.md).

## 1. Intención de producto y requisitos no negociables

La sala debe sentirse como una novela visual interactiva, no como un chatbot genérico junto a una imagen. Conservar la ambientación clásica, cálida, íntima y de videojuego narrativo; priorizar el interlocutor y sus palabras. Interfaz original, sobria, con tipografía legible y materiales/colores congruentes con el menú. Evitar cards rectangulares con bordes duros, burbujas de chat convencionales, glassmorphism excesivo, ornamentación automática, efectos brillantes y partículas distractoras.

- **Mantener el diálogo lateral actual:** a la izquierda en desktop, personaje en su composición actual a la derecha. No centrar el diálogo sobre el personaje, no convertirlo en una banda inferior ni moverlo a la derecha por seguir una referencia. En pantallas angostas conservar la adaptación vertical existente (escena y texto sin tapar el rostro); es una excepción responsive, no un nuevo diseño desktop.
- La imagen/ambiente cubre el viewport de la sala sin franjas ni cuadros negros por diferencia de proporciones. Los fondos oscuros intencionales y gradientes de legibilidad sí son válidos.
- Toda capa que deba alinearse con otra comparte el mismo espacio de coordenadas y escalado uniforme. No estirar cada imagen independientemente para llenar la pantalla.
- En vista predeterminada, solo la intervención actual del personaje, en texto grande y progresivo sobre una superficie de bordes disueltos, tipo humo.
- Scroll hacia arriba da acceso al historial completo mediante una disolución del texto y de la nube; el último mensaje también está allí. Regreso reversible a diálogo actual.
- Rediseñar historial y campo de escritura como un conjunto visual coherente. Composer estable durante la transición.
- Independizar el fondo del torso y ofrecer selector de escenarios en el sector inferior a la derecha, debajo del menú/panel de acciones (Ajustes → Actuación); preservar todos los controles actuales. El propietario suministrará los assets iniciales.

## 2. Inspección del estado real

| Archivo (relativo a la raíz) | Situación observada y punto de intervención |
|---|---|
| `frontend/src/features/chat/scene.tsx` | Cuatro placas JPG completas `idle/speaking/thinking/drinking` con ambiente incorporado; alternan por visibility. Monta Portrait si validRig. SVG de brazos ante el rostro en thinking/drinking, viewBox 1536×1024 y filtro de chroma-key sobre JPEG casi negro. |
| `frontend/src/features/chat/room.css` | .tavern negra, 100dvh y overflow hidden; .stage 3:2 centrado, ancho limitado por viewport y altura menos 90px. Esta geometría no cubre todo el viewport y explica el letterboxing potencial; el fondo negro queda expuesto fuera del stage. .plate estira al tamaño del stage; .head left 59.7%, top 2%, width 22%, height 44%; canvas 125% de altura y origin 50% 68%. Gradiente hacia el diálogo izquierdo. Media query 6/5 y alturas cortas. |
| `frontend/src/features/chat/framing.ts`, `frontend/src/features/puppet/portrait.tsx` | Encuadre legacy del retrato y canvas con preparación del rig, animación RAF y composición de emoción, acción, habla y parpadeo; controles x/y/zoom aplicados al contenedor head. No confundir framePortrait (recorte local de cara) con el escalado de toda la escena. |
| `frontend/src/features/chat/conversation-room.tsx` | Room/Table organiza petición, history/messages/visible, pose, controles, AbortController, source, speech y reveal. chat-log siempre muestra todo el hilo; ResizeObserver sigue el fondo cuando follow está activo (umbral de 16px). Dialog a left:5%, ancho min(36vw,500px); form absoluto inferior centrado y compartido. |
| `frontend/src/features/chat/timeline.ts` | play revela grafemas acumulados con Intl.Segmenter, ritmo y marcas TTS; respeta eventos/pausas y reduced motion. finish limpia visible, aunque la respuesta completa ya se encuentra en messages/history. No agregar un segundo typewriter. |
| `frontend/src/features/chat/dashboard.tsx` | Actuación dentro de Ajustes/nav details/aside; prueba local de diálogo, emociones, gestos, modalidades, pausas, feedback sticky y Detener. No sustituir por otro dashboard. |
| `frontend/src/features/chat/history.ts`, `frontend/src/features/characters/presets.ts` | Turnos completos con roles y modo en localStorage por ID; saludo estático fuera de turnos enviados. Chat real/mock devuelve reply/events; manda últimos diez mensajes y emoción. No cambiar esquema ni contrato. |
| `frontend/public/assets/images/assets-conversacion/` | Cuatro bases JPG y dos placas BRAZO JPG. No se identificó aún un conjunto de fondo independiente más cuerpos transparentes listo para usar. |

La inspección es de fuente; no se verificó el resultado visual en un navegador en esta etapa de documentación. Antes de implementar capturar el baseline de ambos personajes y comprobar dimensiones reales de los seis archivos, además de los anclajes y recortes. No asumir que los archivos nuevos ya existen.

## 3. Responsive stage y composición

### 3.1. Geometría

Usar como referencia inicial **1536×1024 (3:2)**, que coincide con el viewBox de brazos y el aspect-ratio CSS existente; verificar dimensiones reales antes de fijar el contrato de los nuevos assets. No migrar arbitrariamente a 1920×1080: perdería los anclajes existentes. Definir un stage lógico único con tamaño de referencia, origen, escala y desplazamiento compartidos. Por ejemplo, para un rectángulo disponible W×H y una referencia W0×H0, `contain = min(W/W0,H/H0)` o `cover = max(W/W0,H/H0)`; elegir una escala uniforme y un offset/anclaje único. Un contenedor escalado mediante CSS o dimensiones proporcionales es suficiente; no se exige una técnica específica.

Separar dos responsabilidades:

1. **Environment visual:** fondo a viewport completo, cover con focal point controlado, sin deformación ni bandas vacías. Si necesita extenderse más allá del encuadre calibrado, utilizar composición/overscan del propio fondo o extensión ambiental coherente (gradiente/textura del borde como fallback temporal). No duplicar visualmente el personaje ni espejar zonas reconocibles.
2. **Foreground calibrado:** torso/mesa/objetos y cabeza/puppet y oclusiones comparten un mismo rectángulo lógico. El canvas, el SVG de brazos y las placas conservan la misma transformación del grupo. La escala y el offset del retrato manual siguen siendo locales dentro de este sistema, no compensaciones por cada resolución.

Si el nuevo fondo contiene elementos que deban coincidir exactamente con la mesa o el contacto con el personaje, mantener el registro con el stage en su zona central y extender/cropear únicamente lo no crítico: no aplicar cover a cada placa independiente. Preferir preservar encuadre, cabeza, mandíbula en apertura máxima, manos y vaso; ajustar anclaje y escala global si cover de todo el grupo los cortaría. No ocultar la desalineación bajo el chat. En portrait/móvil o formatos extremos, mantener personaje legible con fondo a sangre detrás del resto del layout; el scroll/texto y teclado no deben inutilizar el control ni desplazar capas independientemente.

### 3.2. Orden de dibujo (adaptar a assets reales)

De atrás hacia adelante: fondo intercambiable → pose corporal transparente con cuello/ropa/mesa/objetos cuando corresponda → rostro y puppet (con sus canales actuales) → oclusiones delanteras (p. ej. brazo y vaso de thinking/drinking) → tratamiento ambiental de legibilidad → UI. Separar mesa/objetos solo cuando sea necesario por oclusión o reutilización; no inventar siete archivos por pose ni cambiar el orden actual de los brazos que pasan frente al rostro. Preservar el espacio extra del canvas para el mentón, el recorte corregido y la rotación/pivote; no usar overflow hidden que cercene el mentón en apertura normal.

No remonte Portrait ni reinicie su RAF, timeline, TTS ni emoción al cambiar tamaño, fondo o modo de diálogo. No regenerar canvas/rig por pixel de resize o por cada carácter revelado. Aprovechar las capas precargadas y cambiar visibilidad de poses sin flashes; dimensionar el canvas coherentemente con su renderer. Usar CSS responsive primero; ResizeObserver solo si realmente hace falta para medir escena, con cleanup y sin bucles.

## 4. Contrato y migración de assets

El propietario aportará los fondos y material de poses/capas compatibles; Codex se encarga de integración, arquitectura y verificación. No generar ni sustituir arte final por iniciativa propia. Acordar con el propietario qué archivos faltan y si corresponde preparar recortes técnicos de los assets que entregue. Un fondo vacío por sí solo no permite cambiar el ambiente mientras las poses sigan siendo opacas.

- Fondo clásico predeterminado sin torso, cara, brazos o vaso incorporados. Otros escenarios son opcionales hasta que existan archivos entregados; sin opciones ficticias. Preferiblemente misma perspectiva, altura, distancia, punto de fuga, temperatura/dirección de luz y escala que las poses; reservar espacio para personaje y UI izquierda. Fondo opaco de resolución suficiente y, si es necesario, overscan.
- Cuatro poses de cuerpo con transparencia real (PNG o WebP alpha), en el canvas lógico y la misma escala de origen. Mantener cuello/cuerpo estáticos donde corresponda, la mesa y los objetos consistentes. El cuerpo puede incluir mesa si va delante del fondo y no contiene pixels del ambiente fijo. No recortar automáticamente cada pose a su bounding box ni reencuadrarla individualmente; si el formato viene recortado, registrar offsets exactos.
- Oclusiones del brazo/mano/vaso en poses correspondientes, con transparencia real preferida. Se puede conservar temporalmente el filtro SVG actual si coincide exactamente con el stage validado; no confundir negros legítimos de la ropa con fondo. Mantener cabeza preparada, registros de rig y retratos actuales sin regeneración.
- Comprobar tamaño/aspecto, alpha, halos, bordes del cuello, contacto con mesa, posiciones de manos y vaso, consistencia de luz y continuidad al alternar las cuatro poses. Documentar nombres, dimensiones y posiciones por pack en un manifiesto simple.
- Guardar assets de producción bajo `frontend/public/assets/images/` siguiendo la organización existente. Resolver paths y caché sin depender de URLs remotas. Evitar subir duplicados gigantescos; optimizar sin introducir artefactos de alpha.
- **Migración segura:** conservar las placas legacy y bar funcional mientras no exista un pack completo. Puede desarrollarse el stage/registro/selector con fixtures de prueba explícitos, pero no presentar un cambio de fondo inexistente como funcional ni mostrar un nuevo fondo detrás de un torso opaco. Eliminar el negro en legacy con extensión/degradado coherente sin estirar las placas. No borrar archivos anteriores hasta que el pack real pase regresiones. Si falta un asset obligatorio, reportar bloqueo y lista concreta; no declarar completada la independencia de fondos.

## 5. Selector de fondo

Registro frontend centralizado y tipado de escenarios: ID estable, etiqueta, ruta de imagen, miniatura opcional, punto de enfoque/registro si necesario y compatibilidad del pack. Nombres y estructura concretos son flexibles; no crear servicio/DB ni hardcodear varias ramas de Scene por escenario. Añadir un fondo compatible debe requerir solo el archivo y su registro. El bar actual es default y fallback.

Ubicación: en la zona inferior derecha, inmediatamente debajo del bloque de acciones de la interfaz existente (Ajustes → Actuación), en el mismo flujo del panel, accesible sin tapar rostro/dialogue; conservar Voz, Gestos, Encuadre temporal y Editar personaje. No mover el diálogo para alojarlo ni crear otra pantalla. En móvil adaptar al scroll de Ajustes y mantener el control utilizable. Etiquetas claras, miniaturas si hay assets reales y estado seleccionado perceptible por teclado/lector; evitar una grilla enorme.

Al escoger un ambiente, precargar/decodificar y hacer crossfade corto y discreto solo del fondo (aprox. 250–350 ms como punto de partida); mantener pose, rostro, emoción, acciones, audio, reveal, historial, input, zoom y demás ajustes. Permitir cambiar de fondo incluso durante un turno, sin segunda llamada al LLM y sin que el scheduler se reinicie. Ante error conservar último fondo válido y comunicarlo; en cambios rápidos gana la última selección. Reduced motion: cambio sin disolución animada.
La selección es estado visual local a la sala; no se envía al backend. Persistencia tras recarga no es requisito aprobado: mantener default al entrar si no se acuerda otra política. No reutilizar las claves de historial/emoción para ambientación.

## 6. Diálogo lateral — vista principal

Mantener columna izquierda, encabezado/nombre y estado de personaje sin invadir la cara. En el espacio del log, mostrar solo el último mensaje del personaje: saludo al entrar sin historial, última respuesta completa si se reabre una conversación existente (no repetir voz ni typing), y respuesta actual durante su actuación. No mostrar preguntas anteriores ni todas las burbujas. Mientras espera a Gemini, conservar última intervención legible y mostrar Pensando… de forma sutil; cuando llega reply preparar la nueva intervención, sin revelar prematuramente su contenido antes del primer evento de texto. Durante la reproducción mostrar exactamente el acumulado `visible` de la secuencia; las pausas/acciones bloqueantes mantienen lo revelado y no precipitan el siguiente fragmento. Al terminar, o detener una respuesta ya recibida, mostrar la respuesta completa guardada; no dejar pantalla vacía cuando finish resetea visible. En petición fallida/cancelada antes de reply mantener la última respuesta válida, conservar recuperación del input actual y no persistir turno incompleto.

Texto grande, de lectura cómoda, con line-height natural y ancho de columna apropiado (Georgia/serif existente como punto de partida, ajustar tras pruebas; controles con fuente legible). Evitar efecto de letras en bloque, salto constante al cambiar línea, blur permanente sobre glifos o texto que se corte; una intervención larga admite desplazamiento/lectura propia o expansión contenida sin perder palabras, con affordance inequívoca para acceder al historial.

Nube: tratamiento visual abstracto, no globo de cómic ni silueta dibujada. Superficie semitransparente oscura y orgánica con radial/linear gradients, máscaras suaves y capas de color cálido; centro con contraste suficiente, perímetro que se pierde en el ambiente. No marcar contorno rectangular ni usar sombras duras. No difuminar la escena entera; el fondo del diálogo puede tener textura muy sutil. Verificar legibilidad sobre todos los escenarios aprobados y foco/contraste de controles (como referencia, WCAG AA).

## 7. Historial y transición tipo humo

Dos estados de presentación (diálogo e historial) y transición reversible, sobre la **misma columna**, no otro chat, modal ni página. Compartir mensajes, identidad, estado de petición y un único timeline; no duplicar persistencia ni ejecutar audio/gestos por navegar. Usar los roles reales de history y saludo/turno pendiente derivados de messages; respetar distinción mock. Con historial visible, incluir el último mensaje exactamente una vez: durante reproducción reflejar reveal de esa intervención (no otra animación independiente), cuando termine o se detenga mostrar su texto completo. Los mensajes ya completados siempre íntegros.

- Detectar intención de desplazarse hacia arriba en el área de diálogo (rueda/trackpad y gesto táctil). En diálogo puede no existir overflow, por lo que no basta un listener de scroll del log anterior. No capturar scroll global, del input o de Ajustes. En texto largo permitir lectura normal y transición deliberada, no forzarla por el primer tick si se está desplazando la intervención. Incluir control visible/discreto «Ver historial», activable con teclado y tacto.
- Al entrar, el texto pierde opacidad, adquiere blur ligero mientras desaparece y la nube se difumina/expande como humo que se dispersa; el historial gana nitidez y opacidad suavemente en el mismo espacio. Usar CSS opacity/filter/mask/gradient y easing; no motor de partículas, no animación mágica exagerada. Duración sugerida 250–350ms, ajustar según prueba visual; no detener lectura, audio ni actuación. Evitar dos textos superpuestos legibles a la vez.
- Abrir el historial cerca del último mensaje, visible en contexto, y permitir continuar el desplazamiento hacia los anteriores. Mantener scroll anchor cuando el usuario se aleja del fondo; el ResizeObserver y follow existentes deben adaptarse a la vista activa (sin observar nodos desmontados), no arrastrar al lector por cada grafema. Mantener autosigue solo cuando corresponde. Al llegar otra respuesta mientras se revisa historia, no cambiar de modo ni saltar al final; puede indicarse discretamente que hay nuevo texto.
- Volver por gesto deliberado hacia abajo al llegar nuevamente al final (tolerancia pequeña, evitando oscilación al abrir historial originalmente en el final) o botón explícito «Volver al diálogo». Invertir la disolución con el texto que correspondería al estado actual. Debounce/histéresis o estado de transición impiden parpadeo por trackpad o gestos rápidos. No perder posición de lectura injustificadamente. En reduced motion cambiar inmediatamente o con fade breve sin blur/desplazamiento.
- Ajustar aria-live/role=log para que solo una vista activa anuncie mensajes, sin repetir el texto en cada grafema ni presentar los dos árboles a tecnologías de asistencia. Mantener selección de texto, foco, navegación por teclado y control de regreso.

### 7.1. Estilo del historial

Mantener funcionamiento actual del chat, no su aspecto. Convertirlo en un registro narrativo: charla completa en orden, nombre/rol en jerarquía sutil, personaje a la izquierda y usuario a la derecha, tono/color discretamente distinto y separación con espacio/ritmo tipográfico; sin burbujas de rectángulos puntiagudos ni bordes laterales agresivos. Fondo gradual, bordes imperceptibles, scrollbar fina coherente y suficiente contraste. No ocultar avisos de error, modo demo/mock (actual «Sin conexión a Gemini» y «Pregrabado») ni estado de envío; estilizar en el mismo lenguaje visual. Conservar los mensajes largos y saltos de línea.

### 7.2. Composer compartido

Una sola instancia del formulario estable, visible y utilizable en ambos modos y durante la disolución. Mantener su rol inferior en la sala, ajustar geometría/anchura para integrarlo con el lateral actual sin tapar intérprete ni selector; no saltar por el cambio de modo. Superficie cálida oscura con transparencia, esquinas suaves sin borde duro ni caja de botón separada; envío integrado, foco visible (halo tenue u otro indicador accesible). Mantener texto del usuario, selección, foco, Enter/submit normal, límite 1000, estado readonly en thinking, bloqueos de busy/checking, Detener, errores y navegación con teclado móvil. No duplicar drafts entre vistas ni convertir el envío en una llamada nueva. Si usuario envía voluntariamente desde historial, conservar el modo y llevarlo al nuevo turno solo conforme a intención explícita, no por actualización del LLM. Ajustar safe areas y viewport dinámico; no ocultar el composer tras teclado virtual.

## 8. Plan de ejecución para Codex

Realizar en fases pequeñas y verificables. Antes de empezar releer AGENTS.md, este documento, motor de actuación, y fuentes/tests actuales; respetar los cambios posteriores al baseline. Ninguna fase modifica backend, contratos, catálogo de emociones/acciones, formato de rig, datos locales de otros personajes, menú ni editor. No introducir dependencias nuevas sin necesidad justificada.

1. **Stage responsive (independiente de los nuevos assets):** capturar baseline de resoluciones/poses/rigs. Unificar sistema de coordenadas y escalar en conjunto conservando encuadre; cubrir huecos legacy de forma coherente. Verificar la mandíbula/ojos/brazos con las cuatro poses y ajustes x/y/zoom. Añadir pruebas de geometría donde sean útiles.
2. **Fondo independiente:** definir registro y contrato de assets; integrar pack real cuando se entregue, transición solo de fondo, selector bajo Actuación y fallback. Si assets faltan, documentar el inventario y dejar esta fase parcialmente pendiente sin bloquear las mejoras visuales de diálogo. Probar todas las poses sobre al menos dos fondos reales cuando estén disponibles.
3. **Diálogo + historial + composer:** extraer vistas y lógica de transición de Table si facilita testear; conservar única fuente de turnos y `timeline.play`. Introducir nube lateral, reveal grande, transición y affordances; rediseñar el historial y formulario. Probar estados concurrentes, texto largo, teclado, resize y reduced motion.
4. **Pulido:** comprobar integración de ambos módulos, errores, accesibilidad, performance, mobile y escritorio, sin mover el diálogo ni rediseñar otras rutas. Revisar capturas de estados y ajustar valores artísticos. Documentar verificación y assets pendientes.

## 9. Criterios de aceptación y regresiones

**Escena y ambientes**
- [ ] Desktop 1366×768, 1920×1080, 2560×1080 (ultrawide), 4:3, portrait móvil y viewport bajo: sin negro por letterboxing ni deformación del personaje; diálogo izquierdo en desktop y rostro no tapado. Resize/orientación no altera el alineamiento relativo.
- [ ] Comparar ambas identidades (San Martín/Messi, rigs originales y personalizados) en idle/thinking/speaking/drinking, con x/y/zoom, mandíbula abierta y gestos extremos. No deriva de cabeza, recorte erróneo del mentón, saltos de torso, pérdida de vaso ni brazo detrás de cara.
- [ ] Fondo default funcional al entrar; selector real debajo de Actuación. Cada fondo compatible cambia exclusivamente el ambiente, también durante acción/voz; no se repite saludo ni se pierde estado. Fallback ante asset faltante, cambios rápidos y resize sin flashes. Al menos dos fondos reales antes de declarar completada esta parte.
- [ ] No se agregan gestos autónomos; se conservan parpadeo y trago existentes, toda actuación manual y proveniente de LLM.

**Diálogo e historial**
- [ ] Al entrar únicamente saludo o último mensaje del personaje, no historial. Al recibir respuesta, vista principal grande revela progresivamente y respeta pausas/acciones; texto completo visible al final o al detener playback. No muestra acotaciones del LLM ni frases de prueba manual en la conversación.
- [ ] Scroll arriba y control equivalente activan disolución suave hacia historial lateral, con saludo, usuario, respuestas y última intervención una sola vez. Scroll atrás/retorno explícito recupera el diálogo actual; probar movimientos rápidos y respuestas largas.
- [ ] Si se consulta historial durante generación, lectura/reveal siguen sin saltos; volver no reinicia timeline ni TTS. Al finalizar/recargar, mensaje completo sin replay; historial y emoción permanecen por personaje. Avisos mock y errores siguen comprensibles; reset limpia historial/emoción según implementación existente.
- [ ] Estilo sin contornos duros, con buena legibilidad en fondos claros/oscuros; composer siempre fijo, conserva borrador, foco y controles, no se tapa con teclado ni Ajustes.
- [ ] Probar envío, límite 1000, Detener en thinking/speaking/manual, error y retry, modo checking/mock/Gemini configurado, ausencia/error de voz, pausas, acciones bloqueantes/concurrentes, reinicio, navegación y cambio de personaje. No se añade ninguna solicitud HTTP por modo visual o fondo ni se altera el presupuesto.
- [ ] Preferencia reduced motion, teclado, lector de pantalla, touch/trackpad/rueda: acceso completo; anuncios no duplicados, foco perceptible y sin atraparlo.

**Verificación técnica al implementar**
- [ ] Desde raíz: `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm build`. Extender tests de framing y room controls o añadir pruebas de geometry/selector/transición/reveal y scroll anchor; conservar chat-history, acting, speech-motion, face-rotation, crop-cadence y puppet, y tests backend.
- [ ] Smoke real en navegador para ambos personajes y resoluciones, incluyendo 2 fondos compatibles, captura de los cuatro estados corporales, comparación antes/después de oclusión y mandíbula, nube, disolución y historial; verificar TTS real si disponible, y simulado/fallback sin consumo de Gemini para interacciones repetidas. Reportar resultados efectivamente observados y cualquier prueba no ejecutada.
- [ ] Sin cambios en backend/API/LLM, storage de rig/historial/emoción, ni regresiones en menú/creador; no introducir auth, base de datos, RAG, iluminación dinámica ni generación automática de escenarios.

## 10. Decisiones flexibles y entregables

Los requisitos visuales/ubicaciones, separación de fondo, preservación de capas y comportamiento son obligatorios. Las técnicas CSS, nombres de componentes, tamaños exactos de fuentes, offsets finales, duraciones y elección de cover/contain para el grupo son propuestas ajustables después de medir y ver assets. La implementación deberá entregar código frontend, pruebas y breve registro de QA; esta entrega de context engineering no los implementa ni altera los assets.
