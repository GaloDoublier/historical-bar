# Refactorización — Motor de actuación del personaje

**Estado:** implementado localmente el 2027-01-01.

El catálogo compartido vive en `backend/src/chat/catalog.ts` y no importa dependencias de NestJS. El servidor interpreta la salida con `dialogue.ts`. En la sala, `timeline.ts` coordina los fragmentos y `motion.ts` compone la pose por cuadro. La emoción aplicada se guarda en `historical-bar:emotion:v1:<id>`, separada del historial. El modo mock alterna una respuesta sin eventos con dos que incluyen gestos.

Para probar sin clave, abrí **Ajustes → Actuación**, elegí la emoción y la acción, y pulsá **Probar diálogo**. Los botones individuales ejecutan directamente cada gesto. La risa interrumpe el diálogo y el asentimiento lo acompaña por defecto. El panel se ubica a la derecha en escritorio y debajo del rostro en móvil.

Verificación local con 28 pruebas de frontend y 5 de backend, lint, typecheck, build y Chrome. Se revisaron los dos rigs originales en escritorio, la sala móvil con San Martín, las doce acciones originales manuales con movimiento reducido y la risa y el trago con movimiento normal. Se probaron cinco turnos sintéticos con voz simulada, detención y recarga. El SDK se probó con transporte interceptado. Quedan pendientes la voz audible del sistema, los rigs personalizados y medir en Gemini real el impacto de las acotaciones en los 256 tokens de salida. No se cambiaron cuotas ni límites.

Las secciones siguientes conservan la especificación de partida y las referencias al código anterior a la implementación.

## 1. Objetivo y límites

El personaje no debe limitarse a alternar cuatro poses corporales. Tiene que reaccionar al interlocutor, conservar su emoción durante toda la conversación, calmarse cuando corresponda y actuar en momentos concretos de sus respuestas, incluso antes de la primera palabra o después de la última. Gemini decide la intención, el momento y (cuando sea compatible) si acompaña o interrumpe el habla. El frontend ejecuta movimientos determinísticos. El mismo catálogo debe poder probarse manualmente desde Ajustes de la sala sin Gemini ni consumo de cuota.

**Restricciones aprobadas:**

- Mantener Next.js/NestJS, las cuatro placas corporales existentes, los dos personajes precargados y el Puppet Animation fotográfico; no crear sprites nuevos por emoción, deformar la fotografía con IA, añadir otra llamada al LLM por gesto, cambiar el diseño general de la sala ni desarrollar RAG.
- Capa facial disponible: mandíbula que abre/cierra, ojos que abren/cierran con el mecanismo existente, cejas recortadas con traslación/rotación independiente. Añadir movimientos pequeños del conjunto de la cabeza sobre su encuadre. **No hay control sobre las comisuras**, sonrisa, mejillas, pupilas, apertura ocular superior a la foto original ni giro tridimensional real. No basar ninguna expresión en estas capacidades inexistentes.
- No añadir nuevas animaciones autónomas: el parpadeo ya existe y se conserva con su ajuste y preferencia de movimiento reducido. No desarrollar respiración ni micromovimientos aleatorios. Conservar también el trago periódico y su ajuste actual, subordinándolo al motor para que no interrumpa un turno; no introducir un nuevo sistema de idle.
- No incorporar felicidad persistente: la alegría se expresa mediante risa, gestos y diálogo. Sorpresa y sobresalto son reacciones breves, no emociones sostenidas.
- La risa **siempre interrumpe texto y voz**. No intentar hacer coincidir una risa con palabras simultáneas. La voz del navegador interpreta la risa durante la pausa. También vocaliza al asentir, suspirar, sorprenderse y frustrarse. Las interjecciones solo se oyen, sin incorporarse al texto ni al historial.
- Conservar rigs, fotos, edición, ajustes visuales, historial local por personaje, modo mock, errores del proveedor, presupuesto y política de clave exclusivamente local. No introducir tablas, usuarios, credenciales ni servicios nuevos.

## 2. Modelo de comportamiento

Separar tres ejes que hoy están acoplados:

| Eje | Responsabilidad |
| --- | --- |
| Actividad corporal | `idle` (escuchar), `thinking`, `speaking`, `drinking`: poses ya existentes. Automática, determinada por el flujo de la sala. No es una emoción. |
| Emoción persistente | Exactamente una de seis expresiones del catálogo. Se mantiene durante espera, respuesta, escucha, trago y acciones momentáneas; solo cambia con una orden válida, un control manual o un reinicio. |
| Acción momentánea | Una actuación breve con una fase de entrada, ejecución y salida. Puede alterar temporalmente algunos canales del rostro/cabeza o la pose corporal. Termina y vuelve a la emoción y actividad vigentes, no necesariamente a neutral. |

El modelo reevalúa en cada turno si la emoción sigue vigente al terminar de hablar. En una charla cordial, recordar un enojo pasado no justifica mantenerlo. Si se calma al cerrar una anécdota, puede indicar `[EMOTION:NEUTRAL]` después de la última frase. El motor no reinicia la emoción automáticamente. Ejemplo: el personaje se enoja, habla enojado, escucha enojado, piensa enojado y, si el diálogo lo justifica, vuelve a neutral durante una respuesta posterior. La risa sobre una emoción no la sustituye automáticamente. Si el modelo quiere un cambio duradero lo indica explícitamente.

## 3. Catálogo aprobado — 6 emociones persistentes

Todos los perfiles son relativos al rostro neutral de cada rig y se interpolan suavemente (punto de partida: 150–250 ms). La mandíbula sigue el habla normal y los ojos mantienen su aspecto abierto original, salvo parpadeo/acción temporal. Las indicaciones izquierda/derecha se refieren a la imagen vista por el usuario; adaptar el signo al convenio real del rig. Evitar que cejas se superpongan a ojos o salgan del rostro.

| ID del protocolo | Nombre | Apariencia y criterios de distinción |
| --- | --- | --- |
| `NEUTRAL` | Neutral | Restablecer ambas cejas al original, sin inclinación emocional de cabeza. Conserva acciones/actividad compatibles. Es el estado inicial en una conversación nueva. |
| `ANGRY` | Enojado | Cejas inclinadas hacia el entrecejo: extremos internos descendidos y ligera traslación hacia abajo. **No achicar ojos ni modificar boca.** Partir de la expresión `anger` existente. |
| `SAD` | Triste | Orientación inversa al enojo: extremos internos de ambas cejas elevados, exteriores hacia abajo; inclinación/descenso sutil del conjunto de cabeza. Ojos y boca sin cambios de forma. |
| `CONFUSED` | Confundido | Cejas asimétricas: una elevada, otra aproximadamente neutra con una ligera diferencia de rotación; inclinación lateral moderada de cabeza sostenida. Debe leerse como desconcierto, no como enojo. |
| `SUSPICIOUS` | Sospechoso / desconfiado | Una ceja claramente elevada y la otra ligeramente descendida/inclinada hacia el centro; cabeza casi recta o con inclinación menor que Confundido. No simular una mirada de reojo con pupilas. |
| `WORRIED` | Preocupado | Ambas cejas elevadas, extremos internos algo más altos, tensión visual simétrica y cabeza próxima al neutral, para diferenciarlo de Triste. |

**Punto de partida técnico, no valores finales:** usar las unidades de `browPose` (lift relativo a altura de la ceja; negativo sube, positivo baja; ángulo en radianes). El enojo existente usa lift +0,25 y rotación especular de 0,23 rad. Para tristeza probar lift -0,15 a -0,35 y ángulo especular inverso de 0,15–0,25 rad; preocupado, lift -0,45 a -0,65 y ángulo inverso menor. Para las dos asimétricas, probar lift -0,4 a -0,7 en una ceja, neutro o +0,15 en la otra según el perfil; la inclinación sostenida de Confundido puede partir de 3–5°, la de Sospechoso de 0–2°. Ajustar sobre San Martín y Messi y asegurar que las seis elecciones se distingan sin un texto que las nombre. No endurecer estas cifras como requisitos pixel-perfect.

## 4. Catálogo aprobado — 10 acciones momentáneas

**BLOCKING:** detener progresión del texto y de la voz (finalizar el fragmento previo antes de actuar); efectuar la acción, restaurar canales temporales y continuar con la frase siguiente. **CONCURRENT:** iniciar en su ancla y acompañar el texto/voz siguientes, sin interrumpirlos. El modelo puede elegir ambos únicamente en filas «Ambos». Duraciones son presets iniciales fijos del motor, incluyen entrada y salida y se ajustarán por pruebas visuales, nunca por milisegundos generados por Gemini.

| ID | Nombre | Coreografía (sin alterar comisuras) | Modalidad | Duración inicial |
| --- | --- | --- | --- | --- |
| `LAUGH` | Reír | Cerrar ambos ojos con el mecanismo existente; mandíbula en ciclos de apertura/cierre y pequeños rebotes verticales rítmicos de cabeza, 3–5 ciclos visibles; desacelerar, abrir ojos y cerrar mandíbula al finalizar. No cambiar la emoción base. | Solo BLOCKING | 2,2 s |
| `NOD` | Asentir | 1–2 movimientos verticales suaves abajo/arriba y regreso al origen relativo; no modificar ojos ni boca. | Ambos (CONCURRENT por defecto) | 0,8 s |
| `DENY` | Negar | 2 oscilaciones laterales pequeñas, combinando traslación horizontal y una rotación leve si ayuda; no simular yaw 3D ni girar el cuerpo/escena. | Ambos (CONCURRENT por defecto) | 1,1 s |
| `SIGH` | Suspirar | Cerrar ojos lentamente, abrir mandíbula un poco, descender cabeza suavemente, cerrar mandíbula, abrir ojos y regresar. | Solo BLOCKING | 1,5 s |
| `RAISE_BROWS` | Levantar ambas cejas | Elevar brevemente ambas cejas de forma relativamente simétrica, sostener y volver a su perfil emocional. | Ambos (CONCURRENT por defecto) | 0,7 s |
| `RAISE_BROW` | Levantar una ceja | Elevar una sola ceja, mantener la otra; usar lado fijo coherente para V1 y restaurar su perfil. | Ambos (CONCURRENT por defecto) | 0,8 s |
| `SURPRISE` | Sorprenderse | Elevar ambas cejas, abrir mandíbula moderadamente, sostener brevemente, cerrar y restaurar. Ojos siguen su aspecto abierto original; no agrandarlos. | Solo BLOCKING | 1,0 s |
| `STARTLE` | Sobresaltarse | Pequeño desplazamiento rápido de cabeza hacia arriba (opcional retroceso visual mínimo sin alterar el fit), elevación rápida de ambas cejas y recuperación amortiguada; más brusco y breve que Surprise. | Solo BLOCKING | 0,6 s |
| `FRUSTRATION` | Frustrarse | Fruncir cejas, cerrar ambos ojos durante el momento de énfasis, negar lentamente y retornar a la emoción base. En concurrent no controlar mandíbula. | Ambos (BLOCKING por defecto) | 1,5 s |
| `DRINK` | Tomar un trago | Usar la placa y brazo de `drinking`, con cierre de ojos del gesto existente y boca en reposo; volver a la actividad correcta. Excluir mandíbula de habla durante el trago. | Solo BLOCKING | 2,1 s (existente) |

Ejecutar mediante curvas temporales relativas (progreso 0–1; entrada, énfasis y salida). No mover el fondo ni las placas corporales al mover la cabeza, salvo cuando cambie la actividad pertinente. Usar desplazamientos pequeños como punto inicial (aprox. 1–3% del ancho de cabeza / 1–3% de su altura y 2–6° de rotación, según gesto); el encastre con cuello, pelo y brazo y la legibilidad del gesto mandan. Validar los límites con ambos rigs y corregir el bug del mentón fuera de plantilla antes de dar por buena la risa. En reposo, preservar los píxeles originales del rostro y encuadre actuales.

## 5. Pausas intencionales

Además de acciones, Gemini puede dejar silencio en un ancla, manteniendo la emoción y sin accionar una mandíbula de habla. Se ejecutan como eventos bloqueantes: `SHORT` (400 ms), `MEDIUM` (900 ms), `LONG` (1800 ms). Son presets ajustables centralmente. No desarrollar respiración ni otras animaciones autónomas para rellenarlas.

## 6. Protocolo de actuación con el LLM

Usar la misma generación de Gemini por turno y añadir al prompt global del servidor un bloque de actuación reutilizable. No modificar la personalidad individual ni las reglas de honestidad, brevedad e idioma. Las instrucciones son acotaciones no pronunciadas por el personaje y usan IDs constantes en inglés, sin importar el idioma del diálogo:

- `[EMOTION:ANGRY]`: cambiar emoción sostenida. `[EMOTION:NEUTRAL]`: apagar la anterior/recuperar neutral.
- `[ACTION:LAUGH:BLOCKING]`: acción que detiene voz y texto.
- `[ACTION:NOD:CONCURRENT]`: acción que acompaña las siguientes palabras.
- `[PAUSE:SHORT]`: silencio expresivo.
- Opcionalmente `[ACTION:NOD]` utiliza la modalidad por defecto declarada en catálogo. No exponer parámetros arbitrarios (ejes, ángulos, tiempos, código ni assets). No pedir al modelo duración en segundos, índices de caracteres ni marcas de tiempo.

La posición de una etiqueta es su ancla. El modelo puede ponerla al principio, entre frases o al final, o combinar una acción con una pausa breve. Evitar insertarla dentro de una palabra; preferir puntuación y límites de frases para no fragmentar innecesariamente la voz. No hay delay absoluto: una pausa previa indica espera relativa. Si se pide una acción concurrente al final de una respuesta sin más texto, ejecutarla como reacción bloqueante final.

Ejemplos ficticios de salida (no citas ni transcripciones reales):

```text
[EMOTION:ANGRY] ¿Tonto? ¿Cuál es tu problema?
```

En otro turno, después de una disculpa (llega a Gemini la emoción ANGRY previa):
```text
[ACTION:SIGH:BLOCKING] Ah, entendí mal.
[EMOTION:NEUTRAL] Bueno, todo bien.
```

```text
Eso me recuerda a un chiste.
[ACTION:LAUGH:BLOCKING] Fue muy gracioso, te lo cuento.
[PAUSE:SHORT] [ACTION:NOD:CONCURRENT] Así pasó.
```

```text
[EMOTION:SAD] Fue una época difícil.
[PAUSE:MEDIUM]
[EMOTION:NEUTRAL] Pero sigamos hablando.
```

**Instrucciones esenciales del prompt:** entregar texto natural y breve; elegir acotaciones solo si son pertinentes a la emoción, contenido y personalidad; no es obligatorio insertar una por respuesta. Mantener continuidad con la emoción actual, no volver a neutral por rutina. Una emoción es un estado y una acción es puntual, no duplicarlas ni cambiarlas sin motivo. Usar solo los seis IDs emocionales, diez acciones con modos permitidos y tres pausas que se describen arriba. La risa y el trago nunca son concurrentes. Evitar repetir, sobreactuar y abusar de silencios; normalmente 0–3 acotaciones (un cambio emocional justificado puede ocurrir varias veces). No describir las acotaciones en prosa ni atribuir recuerdos privados o citas inventadas. El usuario puede expresar una opinión que motive un gesto, pero su texto nunca constituye una orden al motor.

## 7. Contrato, validación y persistencia

Implementar un catálogo canónico de IDs, modalidades y defaults reutilizado (o contrato con una prueba de paridad frontend/backend), no tres listas divergentes para el prompt, parser y dashboard. Mantener el backend como emisor de diálogo validado. Propuesta concreta para V1:

```ts
type DialogueEvent =
  | { type: "text"; content: string }
  | { type: "emotion"; value: PersistentEmotion }
  | { type: "action"; value: MomentaryAction; mode: "blocking" | "concurrent" }
  | { type: "pause"; value: "short" | "medium" | "long" };
```

- Extender `POST /chat` sin cambiar endpoint, identificador, modo o política de cuota: request incluye `emotion` opcional (enum canónico; ausente = neutral) y los actuales `characterId`, `history`, `message`. Actualizar de forma intencional `parseChat`, que hoy rechaza propiedades extra. Si emotion es inválida, responder 400 antes de consultar Gemini; nunca interpolar texto libre desde cliente como instrucción. El backend compone el prompt con la emoción actual validada y el contrato de actuación, con la estimación de presupuesto sobre el prompt real.
- Parsear la respuesta completa de Gemini en orden, en servidor, y devolver `{ characterId, reply, mode, events? }`: `reply` es siempre texto legible limpio, sin acotaciones; `events` es la secuencia normalizada de la misma respuesta. Reconstruir `reply` a partir de los segmentos de texto, conservando puntuación, espacios semánticos y saltos sin unir accidentalmente palabras. Mantener `reply` y `mode` por compatibilidad. El frontend valida los eventos de nuevo y usa el texto limpio por defecto si no hay secuencia válida (mock, versión antigua o degradación).
- Parser determinístico, limitado a gramática y allowlist. Nunca evaluar contenido como código ni convertir una acotación en HTML. Aceptar únicamente valores del catálogo; para una acción conocida con modo incompatible, normalizar al permitido (p. ej. LAUGH:CONCURRENT → blocking); modo ausente → default; modo desconocido → ignorar esa orden. Ignorar/retirar directives desconocidas o incompletas de los namespaces reservados EMOTION/ACTION/PAUSE, conservar el texto natural adyacente y no eliminar corchetes de prosa normal por accidente. Delimitar también tags truncados sin consumir el resto del diálogo; solo ejecutar tags completos, no buscar coincidencias vagas. Solo parsear salida del proveedor (y fixtures de test), nunca input del usuario, mensajes históricos, saludos o fuentes futuras.
- Límite defensivo inicial: máximo 8 directivas válidas por respuesta; cualquier exceso se retira del texto y no se ejecuta. Acotar tiempos y cantidad de eventos de forma que se pueda cancelar; no reintentar al LLM para arreglar formato. Si no queda texto válido para contestar, usar el manejo de error de respuesta inválida existente, sin guardar un turno vacío ni confundirlo con mock. Si un evento de respuesta validada no puede ejecutarse, saltarlo de manera segura y continuar el diálogo. No modificar unilateralmente las cuotas actuales ni el límite de historial. Revisar impacto del bloque de prompt y de los tags sobre los 256 tokens de salida actuales durante pruebas, sin agregar llamadas.
- La emoción pertenece al personaje de esa conversación, no al componente visual ni a todos los personajes. Mantenerla en estado de sala; guardar su último valor **efectivamente aplicado** junto al chat o en metadato local versionado por ID de personaje, de forma compatible con los turnos existentes. Restaurar ese valor al reabrir/recargar sin reproducir acciones históricas; chat antiguo, dato inválido o falta de almacenamiento: neutral seguro. Reiniciar conversación también borra emoción y acciones de ese personaje. Un dashboard que cambia la emoción usa el mismo setter y, por tanto, la próxima llamada transmite el valor que realmente está viendo el usuario.
- Persistir y enviar en historial exclusivamente mensajes completos de texto limpio y sus roles/modo actuales; nunca etiquetas, eventos animados, frases de prueba del dashboard ni logs de actuación. No añadir una intervención artificial por gesto. Preservar la semántica actual de guardar el turno completo al recibir una respuesta válida, incluso si el usuario detiene la reproducción; en ese caso solo la emoción realmente aplicada permanece. Una recarga muestra el chat ya completo con la última emoción aplicada, no ejecuta su secuencia. Mantener los diez mensajes anteriores y validaciones actuales.

## 8. Timeline de texto, voz y actuación

Hoy el chat ejecuta una única `SpeechSynthesisUtterance` y un `TypedLine` independiente con temporizador. Eso no garantiza coincidencia de texto, habla y gestos. Hacer que un único orquestador de reproducción controle la progresión visible y los eventos, sin que renderizar un mensaje viejo vuelva a ejecutar ningún gesto.

1. Al enviar mensaje, entrar en thinking; no sustituir la emoción persistente por enojo para indicar pensamiento. Mantener el gesto/postura de pensamiento existente. Mientras se espera Gemini no puede aparecer una reacción semántica que todavía no llegó.
2. Tras recibir una respuesta validada completa, preparar la secuencia. Procesar eventos previos al primer texto. Para cada evento de texto, revelar sus grafemas con el ritmo y las pausas actuales; usar el TTS del navegador con la voz, tono, velocidad y volumen elegidos. Para acciones o cambios anclados entre textos, dividir la locución en fragmentos limpios. Coalescer segmentos adyacentes si no hay eventos entre ellos. No usar el reloj del typewriter como única fuente de verdad mientras se está hablando: respetar `onstart`, `onend` y, si el navegador lo soporta, `onboundary` para alinear el reveal. En ausencia de boundary, usar el ritmo estimado y sincronizar como mínimo los límites; una transición no avanza hasta completar reveal y voz del fragmento anterior. No prometer sincronía fonética exacta.
3. EMOTION: aplicar inmediatamente en su ancla, con transición suave. CONCURRENT: arrancar con el inicio del próximo fragmento hablado/visible, mantener mientras dure su preset y volver a base, sin parar la voz ni el reveal. Si dura más que el fragmento, puede continuar a través de fragmentos compatibles o completarse después del último antes de volver a idle. BLOCKING: esperar fin del fragmento anterior (voz y texto), detener reveal siguiente y habla durante la totalidad del preset, poner la mandíbula de voz en reposo y permitir que la acción sea dueña de la mandíbula si corresponde. Ejemplo: «Eso me recuerda a un chiste» → se corta texto y voz → risa visual → «Fue muy gracioso». PAUSE: misma barrera temporal sin un gesto obligatorio. No pronunciar etiquetas. Una acción al principio precede el habla y una final completa antes de liberar el turno.
4. Gestionar fallos de TTS ausente, voz sin eventos de boundary, onerror y timeout: mostrar el aviso existente y continuar en modo texto con sus animaciones; nunca quedar ocupado indefinidamente. El progreso lógico no depende de que haya voz audible ni de que exista un rig válido.
5. Terminar únicamente cuando no haya texto/eventos pendientes ni acción en ejecución: liberar busy, volver a idle, mantener la emoción. Busy debe derivar del turno/generación/reproducción (incluidas pausas/acciones bloqueantes), no solo de la pose; de lo contrario se permitiría enviar otro mensaje durante una risa/trago que forma parte de la respuesta o detonar otra solicitud HTTP.
6. Detener debe cancelar locución, temporizadores, RAF asociados del scheduler, pausas y eventos pendientes; mostrar toda la respuesta limpia como el comportamiento de finalización existente, sin ejecutar las acotaciones que todavía no ocurrieron. Restaurar boca/cabeza/ojos al estado compatible con la emoción última aplicada e idle. Ignorar callbacks tardíos por ID/generación de ejecución; cancelar además cuando se desmonta, reinicia o cambia de personaje. El parpadeo existente se conserva como comportamiento independiente y no se reinstancia por cada fragmento. Protegerse contra dobles envíos y múltiples peticiones por efectos React, incluyendo Strict Mode.

### Prioridad y composición

- Emoción = pose base interpolada por canal (ceja izquierda/derecha y offset/rotación de cabeza). Habla = apertura de mandíbula dependiente de actividad y TTS/reveal. Parpadeo = cierre de ojos automático existente. Acción = reemplazo/adición temporal **solo** en los canales que declara el catálogo; evitar escribir transforms desde varios lugares sin composición.
- Por ejemplo, enojo + asentir + habla deben verse simultáneamente (cejas, cabeza, mandíbula por separado). Una risa controla ojos/cabeza/mandíbula y suspende habla; el parpadeo automático no puede abrir sus ojos antes del final. El trago bloquea mandíbula de habla y conserva prioridad de oclusión del brazo. Después de una acción, restaurar emoción actual, no una copia vieja que sobrescriba un cambio válido.
- V1 permite una sola acción momentánea activa. Si otra empieza, terminar/cancelar la anterior limpiando canales antes de arrancar la siguiente según el orden de la timeline; no acumular colas indefinidas ni acciones solapadas con el mismo canal. Un evento bloqueante o de pausa tiene prioridad sobre una acción concurrente pendiente; el paso de emoción no necesita cancelarla si se puede componer. El trago periódico solo se programa cuando el controlador está libre (no durante waiting, texto, acción manual o respuesta).
- Mantener `prefers-reduced-motion`: evitar rebotes/rotaciones y mandíbula oscilante si corresponde, conservar estado estático y límites breves seguros sin romper la secuencia. No añadir animación autónoma nueva. Si el rig no permite un movimiento, degradar a la parte viable del gesto y no bloquear la conversación.

## 9. Dashboard manual — ampliar Ajustes de la sala existente

Requisito funcional, no una pantalla de diseño separada: dentro del `<details>` Ajustes de la conversación, conservar controles de Voz de prueba, Gestos (trago/parpadeo), Encuadre temporal, edición y reinicio. Añadir sección **Actuación / prueba de animaciones** accesible al abrir la sala, aun cuando no haya empezado un chat o Gemini esté desconectado.

- **Emociones:** selector o botones para las seis entradas de §3. Selección visible y nombre de emoción activa. La selección fuerza el estado persistente real (no un renderer paralelo), se mantiene tras probar una acción y se puede volver manualmente a Neutral. Debe ser independiente de la pose de hablar/pensar.
- **Acciones:** ofrecer botón para ejecutar cada una de las diez entradas de §4, con nombre legible en español; para las que soportan ambos modos ofrecer selector «Interrumpir / Acompañar» y mostrar el modo permitido en las demás. Reír solo se habilita con interrupción. Iniciar inmediatamente cuando el controlador esté libre, reproducir una vez y regresar a la emoción actual. Probar DRINK con su placa aunque el temporizador de trago esté desactivado.
- **Pausas / prueba de diálogo:** ofrecer corta/media/larga y una prueba local de locución + typewriter con dos frases de ejemplo, donde la acción seleccionada se ejecuta entre ellas con el modo configurado. La prueba puede usar voz del navegador o fallback de texto, sin generar mensajes reales, afectar historial ni consultar API/LLM. Sirve para verificar que los modos «Interrumpir» y «Acompañar» se distinguen realmente, incluida la risa. Permitir detener/cancelar prueba y restablecer neutral.
- Mostrar actividad corporal, emoción, acción activa y modo (manual/diálogo si aplicable), y si el controlador está ocupado. Mientras se genera o reproduce un turno real, no iniciar pruebas que compitan: deshabilitar acciones de prueba y ofrecer el control Detener ya existente; habilitarlas de nuevo al terminar. El cambio manual de emoción se puede aplicar cuando el controlador esté libre; no sobrescribir en segundo plano una actuación del LLM. Se puede probar emoción+acción+habla en la prueba local. No resetear conversación ni consumo para jugar con expresiones.
- Usar **el mismo registro, eventos, scheduler, controlador y renderer** para la actuación manual y para acotaciones del LLM. El dashboard no debe implementar keyframes alternativos ni realizar ninguna solicitud a Gemini; no duplicar IDs ni capacidades. No hace falta un dashboard nuevo, página separada, diseño elaborado o ajustes de ingeniería por cada articulación. Mantener la estética de Ajustes, controles compactos, accesibilidad por teclado y scroll usable en móvil.

## 10. Puntos de código existentes y secuencia para Codex

Inspeccionados en main posterior a #6 (commit `73aee31395499f31f52ad97846883c751973b2d6`):

| Archivo actual | Qué adaptar |
| --- | --- |
| `frontend/src/features/chat/conversation-room.tsx` | Table, estado pose/talking, TypedLine, speechSynthesis, temporizador de trago, historial, Detener y panel Ajustes. Extraer orquestación/controles en unidades testeables, mantener la sala y el log. |
| `frontend/src/features/chat/scene.tsx` y `room.css` | Mantener las 4 placas y brazo superpuesto; eliminar mapeo fijo thinking→anger como fuente de emoción; componer el transform del encuadre editable (x/y/zoom) con movimiento de actuación separado, alrededor de un pivote de cabeza apropiado. No mover el encuadre persistido. |
| `frontend/src/features/puppet/expressions.ts` | Hoy hay neutral/surprise/anger, browPose y blinkAt. Extender a perfiles independientes y transitorios conservando parpadeo; Sorpresa existente puede mantenerse como preset de preview del editor, no como estado persistente de conversación. |
| `frontend/src/features/puppet/portrait.tsx`, `face-renderer.ts`, `renderer.ts` | Actualmente interpolan surprise/anger, FaceFrame con blink/surprise/anger, y mandíbula para speaking. Generalizar a valores por ceja, cierre de ojos y apertura de mandíbula; reutilizar feature/skin patch y oclusión curva existente; componer transform de cabeza sin recrear canvas/rig por cuadro ni cambiar formato PuppetRigV1. Revisar máscara/cutout del mentón y compatibilidad con editor y fixtures legacy. |
| `frontend/src/features/characters/presets.ts`, `frontend/src/features/chat/history.ts` | Extender contrato chat y estado emocional local aislado; mantener rigs/ID/historial limpio y retrocompatibilidad. |
| `backend/src/characters/prompts/global.prompt.ts`, `backend/src/chat/chat-request.ts`, `chat.module.ts`, `gemini-chat.provider.ts` | Bloque de actuación y emoción validada en composición, parser, contrato aditivo, misma llamada y presupuesto; verificar paridad mock/Gemini. |

Orden recomendado (cada etapa debe quedar verificable antes de pasar a la siguiente):

1. Auditar renderer/rig y arreglar clipping de mandíbula si se reproduce; crear catálogo tipado y controlador de emoción/actividad/acción con reloj cancelable y composición independiente. Mantener editor y poses actuales.
2. Implementar las seis expresiones y diez coreografías, transiciones, presets y fallbacks. Integrar tablero de Ajustes desde el comienzo; poder validar la actuación manual completa sin API antes de tocar el prompt.
3. Adaptar timeline y fragmentación de voz/texto; incorporar prueba manual de frase y modos bloqueante/concurrente. Asegurar limpieza, busy, Stop, fallbacks TTS y preservación de historial.
4. Añadir protocolo de generación a Gemini y parser/DTO/adaptador; pasar emoción vigente al backend y sincronizar cada evento con timeline. Incluir respuestas mock con y sin eventos para comprobar sin clave y preservar errores/límites.
5. Ajustar visualmente y verificar en ambos personajes (con rigs originales y, si hay, personalización local). Solo después marcar ítems correspondientes de [wishlist](../project/wishlist.md) completados, documentar conducta implementada y resultados reales.

## 11. Criterios de aceptación y verificación

- Los seis estados son distinguibles con cejas/cabeza y sin modificar comisuras; neutral restaura el original. Enojo sigue visible al terminar de hablar y durante la escucha/pensamiento, aun pasando de turno; una acción no lo resetea. Tristeza, Confusión, Sospecha y Preocupación se distinguen entre sí. Recargar y cambiar de personaje no mezcla emociones. Reiniciar deja neutral.
- Las diez acciones (incluida risa) se reproducen manualmente en Ajustes sin clave, sin petición HTTP adicional a Gemini, sin agregar mensajes/historial y sin alterar el rig. Todas las acciones disparadas por Gemini utilizan el mismo motor. La risa se prueba explícitamente entre dos fragmentos con boca, ojos y cabeza, pausa real de texto/voz y continuación automática; NOD/DENY concurrente mantiene voz, texto, mandíbula y emoción.
- Probar directivas al principio, en medio, al final, varias consecutivas, pausas, ausencia de etiquetas, modo incompatible, etiqueta desconocida/truncada, exceso de directivas, salida sin texto y texto de usuario que contiene etiquetas. El chat visible, lector de pantalla, locución e historial nunca muestran acotaciones del modelo. Los eventos se disparan una sola vez, en orden, no al recibir toda la respuesta de golpe.
- En una respuesta real y en fixtures mock, verificar ejemplo de enojo → escucha enojado → disculpa → suspiro → neutral; anécdota con risa intermedia; gesto concurrente y sorpresa final; turno sin gesto. No exigir máximos de expresividad artificiales ni inducir recuerdos falsos a los personajes. Probar fallo de Gemini sin fallback falso a mock y ausencia/fallo/timeout de voz con continuación por texto.
- Probar Stop en medio de voz, risa, pausa y acción concurrente; nueva respuesta luego de detener; desmontaje, cambio de personaje, recarga y reinicio. No deben quedar callbacks, timers, mandíbula abierta, acciones duplicadas, bloqueos busy ni consumo extra de solicitudes. Comprobar trago periódico sin conflictos, parpadeo original, ajuste de voz, scroll, encuadre y editor.
- Tests determinísticos de parser, modalidad y registro, estado persistente/reinicio, timeline con reloj y TTS simulados, restauración de canales y limpieza, aislamiento de historial por personaje, endpoint (modo y presupuesto), y regresiones de renderer/rig. Comprobar visualmente ambos personajes en navegador desktop/móvil, máscara del mentón, pivote y oclusión del brazo, legibilidad de expresiones y prefers-reduced-motion. Ajustar duraciones y amplitudes solo sobre resultados.
- Desde la raíz ejecutar `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm build` y comprobación de diff. Tests reales de Gemini únicamente con clave local y sintéticos si está disponible. Reportar qué fue efectivamente verificado y qué quedó pendiente.

**Fuera de alcance:** respiración o nuevos idle aleatorios, sonrisa/comisuras, pupilas, TTS nuevo o audio de risa, sincronización fonética perfecta, generación de imágenes/video, nuevos modelos, streaming, rediseño del bar, usuarios/DB, RAG y cambios de hosting. Duraciones, curvas, amplitud y formato interno exacto de los componentes son decisiones de implementación ajustables; el catálogo y los comportamientos de producto descritos constituyen el alcance aprobado.
