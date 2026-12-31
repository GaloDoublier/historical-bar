# Historical Bar — Rediseño visual del menú y creador (A1.5)

**Fecha:** 2026-12-23 · **Estado:** especificación histórica A1.5. Frontend V1 integrado en main (PR #3); no asumir que cada detalle de esta propuesta fue implementado. La siguiente fase se rige por [backend y Gemini](backend-llm-plan.md). No reactivar este rediseño como parte de la integración. Los valores concretos de layout, tipografía y tiempos son una propuesta de diseño para ejecutar y ajustar tras inspección visual, no una maqueta final aprobada.

## 1. Encargo y límites

Refaccionar únicamente la experiencia existente de **Inicio (/)** y **Crear/editar personaje (/characters/new, incluido ?edit=...)**, incluido el selector de personajes guardados y el modal de configuración facial. Las funciones ya existen: no reconstruir desde cero, no crear otro editor, no introducir una ruta adicional.

El objetivo es una demo de portfolio pulida: al entrar, sentir el menú de un videojuego narrativo; al crear un personaje, entender en segundos qué hacer y qué falta. La interfaz debe parecer diseñada deliberadamente, con tipografía nítida, jerarquía clara y arte consistente.

**Queda fuera de esta refacción:** sala de conversación, diseño de cuerpo/torso/brazos/bebida, sprites/poses y su sincronización con el rostro, nuevo chat, LLM, TTS nuevo, RAG, API, servidor, usuarios, persistencia remota, ingesta real, cambios en el contrato del rig y selección de vestuario o bar. La sala provisional existente debe conservar su navegación y funcionalidad; no implementar ni retocar su aspecto en esta tarea. La futura presentación tipo novela visual (escena arriba, texto progresivo e input abajo) se discutirá en una fase separada.

Esta especificación sustituye las instrucciones del viejo oeste, Red Dead Redemption, tablones y cursor western para estas dos superficies. Los documentos y capturas de octubre son antecedentes, no diseños que deban reproducirse. Las referencias de sala antigua quedan para el futuro diseño de la conversación.

## 2. Dirección artística: bar clásico, cinematográfico y atemporal

Un bar de otra época en el que se podría encontrar a cualquier personaje histórico: íntimo, silencioso, elegante y un poco misterioso. No es una cantina del oeste, ni una taberna de fantasía, ni obligatoriamente un salón de lectura: **es un bar con bebidas**.

- Interior clásico, madera de nogal/roble oscuro, latón discreto, cuero, lámparas antiguas, botellas y estantería de bar. Una mesa o espacio vacío en primer plano invita a entrar; dos o tres personas a distancia en el fondo, no una multitud ni rostros protagonistas. Luz ambiente tenue, focos cálidos ámbar, sombras con detalle; cámara fija y composición cuidada.
- Arte realista o semirrealista cinematográfico de alta calidad, sin pixel art, filtros de baja resolución ni estética de textura gastada. No fijamos aún el grado de realismo del cuerpo de conversación; no hace falta resolverlo para estas pantallas.
- Referencia principal de presentación: [The Room: Old Sins (Fireproof Games)](https://www.fireproofgames.com/games/theroomoldsins). Tomar la sensación de menú de juego: nombre grande arriba, escena dominante, pocas opciones precisas, misterio y aparición pausada. **No copiar** su logotipo, composición exacta, arte, tipografía distintiva, fondos ni interfaz. Historical Bar debe tener su propia identidad.
- Inspiración de la creación: editores de personaje con preview grande y controles agrupados (por ejemplo Ruler Designer de Crusader Kings III). Extraer la separación entre controles y resultado, no su densidad ni su aspecto.

### Qué significa evitar el aspecto genérico de una página hecha por IA

No usar patrones automáticos como hero de marketing con badges, tarjetas repetidas con iconos decorativos, chips, gradientes púrpura/azules, glassmorphism, luces de neón, sombras excesivas, botones gigantes redondeados, métricas falsas, textos de relleno, marcos ornamentales o exceso de detalles dorados. No usar fondos generativos saturados de objetos imposibles, texturas borrosas, líneas de texto rasterizadas, marcas de agua, caras/manos deformes ni objetos que cambien de forma en loops. Eliminar Rye, máscara worn-ink, títulos erosionados, textura/planchas de madera en acciones y cursor de vaquero de las pantallas refaccionadas. No simular envejecido en el texto; el carácter histórico está en la escena, no en dificultar la lectura.

Cada elemento de interfaz debe aportar una acción, una orientación o un estado. Sin adornos por llenar espacio. Primero construir una buena composición y luego usar ornamentación mínima.

## 3. Design system compartido

Punto de partida; ajustar tonos con el fondo real y medir contraste, no cubrir la escena de una capa negra uniforme para esconder sus defectos.

| Token | Valor orientativo | Uso |
|---|---|---|
| Fondo | #141311 | Raíz oscura cálida / fallback |
| Superficie | #201E1A | Formulario, modal, selector |
| Superficie elevada | #29251F | Inputs, preview, elementos activos |
| Texto primario | #EEE8DC | Encabezados y texto |
| Texto secundario | #B8AFA0 | Ayudas y metadatos |
| Borde | #50463A | Separaciones de baja intensidad |
| Acento | #C1A16C | Acción principal, foco, selección |
| Acento hover | #D6BB87 | Estados interactivos |
| Error | #E5A094 | Error + texto explícito |
| Confirmado | #A5BA99 | Estado válido + texto/icono funcional |

- Título del juego: serif editorial elegante (por ejemplo Cormorant Garamond o Libre Baskerville; preferir fuente local con licencia documentada, fallback Georgia). No imitar lettering propietario. Mayúsculas opcionales con tracking moderado, no comprimido ni erosionado.
- Interfaz de uso, especialmente editor: sans-serif legible (por ejemplo Inter o system-ui), cuerpo 15–16 px, ayudas 13–14 px como mínimo razonable, line-height 1.45–1.6. Encabezados 28–40 px según pantalla; no mezclar más de dos familias. No usar cursiva para información esencial.
- Escala de espaciado 4/8/12/16/24/32/48/64; radios discretos 4–8 px; bordes finos, sin textura artificial. Una acción primaria inequívoca (latón suave con texto oscuro contrastado) y secundarias simples con borde o texto.
- Texto normal contrastado al menos 4.5:1 y componentes/indicadores esenciales 3:1; comunicar estados también con texto, no sólo color. Focus visible, teclado, objetivos táctiles de ~44 px, estados loading/error/disabled. Cursor nativo adecuado al control. Todo debe leerse aun sin imágenes, animaciones o audio.
- Reutilizar tokens/primitivas ligeras, sin añadir una biblioteca de UI o animación por defecto. Importante: CSS del chat comparte clases/tokens globales con el creador. Encapsular cambios en módulos/clases de las superficies nuevas, no modificar inadvertidamente la sala al quitar estilos globales. Mantener lo necesario para el chat.

## 4. Menú principal

### Composición

Pantalla escénica de viewport completo (min-height 100svh y fallback), sin navbar, dashboard ni tarjetas flotantes. Diseño base original:

    ┌──────────────────────────────────────────────────────┐
    │                  HISTORICAL BAR                      │
    │                                                      │
    │       Fondo clásico de bar, visible y con profundidad│
    │                                                      │
    │                  Nuevo personaje                     │
    │                 Cargar conversación                  │
    │                                                      │
    │                                           v1.x (opc.)│
    └──────────────────────────────────────────────────────┘

- Título grande arriba, preferentemente centrado en el tercio superior con margen respirable (desktop ~64–104 px responsive; móvil ~40–56 px, evitando recorte). La escena es protagonista y las dos acciones forman un grupo claro, centrado debajo, manteniendo espacio visual entre título y opciones. Se puede ajustar el eje ligeramente si la composición original lo pide. Una sola frase breve, opcional y sólo si suma; no forzar un slogan.
- Acciones legibles tipo menú de juego: no tablones, iconos de relleno ni cards comerciales. Usar botones de texto con foco/selectores sobrios o un acento de latón, altura útil, hover de color/subrayado o cambio muy leve; sin rebote ni gran escala. Mantener las etiquetas funcionales actuales: **Nuevo personaje** y **Cargar conversación**. La versión pequeña puede conservarse discretamente si es útil; nunca ocupar el foco.
- Ajustar encuadre y zonas de contraste por breakpoint; mantener bar reconocible y no tapar con overlay opaco. Crear un fondo original de alta calidad, preferentemente master 16:9 1920×1080 o superior; servir variantes adecuadas para densidades/tamaños. Revisar anatomía, perspectiva, bordes, ruido, compresión y detalle al 100 %. No servir una miniatura estirada ni usar screenshot de otro juego. Si hay un fondo existente que cumple, reutilizar; si no, documentar reemplazo/procedencia y licencia. No es requisito usar IA para generar arte.
- Fondo fijo aceptable y preferible a un video malo. Si hay loop ambiental, cámara inmóvil, movimientos mínimos (luces, algún bartender), sin zoom, corte de iluminación ni saltos; video local con poster/fallback estático consistente y ratio/resolución coherentes. No bloquear interacción esperando el video ni descargar más de lo necesario. Reducir movimiento pausa/evita video decorativo y anula transitions.
- Entrada cinematográfica: fondo visible desde el primer momento; fade del título (~600–1000 ms) y aparición de opciones (~150–300 ms posterior). Nada de pantalla de espera artificial ni animaciones que bloqueen el click/teclado. Hover/focus ~150–200 ms, feedback inmediato. Con prefers-reduced-motion no iniciar oculto ni esperar animaciones.
- Audio ambiental/música **opcional**, no requisito de esta refacción ni decisión de pista cerrada. Si se incorpora tras disponer de pista original o licenciada, iniciar sólo tras interacción explícita, mostrar control de silencio/volumen accesible, no competir con contenido. No autoplay audible, no depender de red externa. No añadir música existente sin permiso.

### Selector de personajes

El menú ya consulta IndexedDB. Conservar la lectura, ID estable y rutas. Diferenciar: cargando, sin guardados, error (reintentar o volver), guardados disponibles. El estado vacío debe explicarse sin hover obligatorio y nunca navegar a un ID inválido. Al pulsar, abrir selector tipo lista/modal compacto con nombre y retrato si existe, sin inventar conversaciones, datos ni personajes precargados. Selección abre /chat/[characterId] actual. Si el selector es modal, foco, Escape, cierre, retorno de foco y scroll de listas largas; si es panel inline, aria-expanded/controls y foco coherente. Reutilizar los datos existentes, no alterar la DB.

## 5. Creador — formulario simple y orientado a completar

No convertir la creación en una herramienta profesional de edición ni en múltiples rutas. Pantalla tranquila y funcional, mismo lenguaje visual del menú pero fondo/superficies sólidos; sin video decorativo detrás de inputs. Título directo **Crear personaje** (o **Editar personaje**), regreso a Inicio; eliminar frases ceremoniales, kickers 01/02/03 decorativos y descripciones ambiguas.

    ┌─────────────────────────────────────────────────┐
    │ ‹ Volver al inicio               Historical Bar │
    │ Crear personaje                                 │
    │ ┌───────────────────────┐ ┌───────────────────┐ │
    │ │ Nombre                │ │ Vista previa      │ │
    │ │ [                 ]   │ │                   │ │
    │ │ Fotografía del rostro │ │ [    retrato    ] │ │
    │ │ [Elegir foto]         │ │                   │ │
    │ │ Configurar rostro     │ │ Nombre + estado   │ │
    │ │ Fuentes (opcional)    │ └───────────────────┘ │
    │ │ [Agregar documentos]  │                       │
    │ └───────────────────────┘                       │
    │              [Guardar y abrir conversación]     │
    └─────────────────────────────────────────────────┘

- Desktop: ancho de lectura limitado (aprox. 1050–1200 px), dos columnas 55/45, formulario a la izquierda y preview a la derecha. Columna de preview visible sin distraer, idealmente sticky sólo si no oculta contenido. No es una vista previa de cuerpo/sala, sólo el retrato real. Recortar responsive sin cambiar la imagen/rig guardados.
- Mobile: una columna, nombre y carga primero, preview inmediatamente después de cargar/configurar, bibliografía y acción final. Evitar que una preview vacía ocupe toda la primera pantalla. CTA visible y fácil de localizar, no tapar campos ni errores con footer fijo. Con teclado abierto el formulario/modal siguen utilizables.
- Nombre requerido, foto requerida, configuración facial válida requerida. Mostrar junto a foto estado concreto: «Sin foto», «Falta configurar el rostro», «Rostro listo», con botón claro «Configurar rostro» / «Editar rostro» y opción de reemplazar foto. No llamar «listo» a un rig no válido/no confirmado. Al reemplazar/cancelar preservar el retrato anterior confirmado cuando exista; cancelar el editor no debe aplicar borradores ni perder los campos del formulario.
- Mantener validaciones existentes: nombre hasta 80 caracteres; JPEG/PNG/WebP hasta 20 MB, imagen decodificable (64 px mínimos por lado y máximo 32 MP). Ayuda concisa junto a carga: retrato frontal, boca cerrada, mentón completo. Estado cargando, error útil junto al campo y reintento. No inventar validación de IA.
- Fuentes **opcionales**: enlace/área de seleccionar archivos, lista legible con nombre/tamaño y quitar. Dejar claro: «Por ahora sólo se conservan los datos de los archivos; no se suben ni procesan». No mostrar una ingestión falsa. No introducir nuevos requisitos de bibliografía, prompt, voz, vestuario, fondo o capacidades futuras.
- Una acción primaria «Guardar y abrir conversación» (en edición conservar ID); inactiva si faltan requisitos, explicación contextual visible y específica, no sólo botón gris. Mostrar guardando y errores; no permitir duplicar envío. Al completar, usar navegación y persistencia existentes. Si algo falla no perder la edición. Mantener accesible el flujo con teclado y lector de pantalla.

## 6. Modal del rostro: simplificar la experiencia, conservar la potencia

Es el mismo editor determinístico, dentro del formulario. No reescribir el renderer, historial, validaciones matemáticas ni esquema PuppetRigV1. El rediseño debe hacer explícito el camino para un usuario sin conocimiento de rigging.

**Propuesta de recorrido en el modal (paneles/secciones, no rutas nuevas):**
1. **Preparar la foto:** ver imagen y recomendaciones; zoom/encuadre para trabajar sin editar destructivamente el original; no afirmar que se recortó si sólo cambió la vista.
2. **Mandíbula:** mostrar contorno activo y una instrucción ilustrada/pequeña contextual: comisura izquierda de la imagen → centro bajo labio superior → comisura derecha → mentón. Conservar mínimo/orden según validación existente; explicar labios y pivote en lenguaje simple.
3. **Ojos y cejas:** 4 regiones con nombre claro y estado real de validez (izquierdo/derecho **en la imagen**). Mostrar una región activa, guía diferenciada; permite pasar a cualquier región y revisar las ya hechas. No pretender que estén ajustadas automáticamente.
4. **Probar y confirmar:** preview limpia, apertura de boca, expresiones actuales y parpadeo, errores concretos asociados a región. Volver a cualquier sección para corregir. Confirmación sólo con rig válido; conservar valores y deshacer al navegar.

Desktop: modal amplio (máx. ~1200 px, altura limitada al viewport), encabezado con título y cerrar, selector de secciones/estado de regiones, área grande de edición izquierda, preview derecha siempre visible cuando sea viable, y footer fijo dentro del modal con Cancelar/Anterior/Siguiente o Confirmar según contexto. No mostrar todos los controles avanzados y párrafos de ayuda simultáneamente. En móvil: modal casi a pantalla completa, una vista de trabajo dominante con alternancia clara Editar/Previsualizar si ambas no caben, barra de herramientas utilizable y footer alcanzable; no ocultar errores/confirmación.

**Controles:** conservar insertar, seleccionar, mano, eliminar, arrastrar vértices, zoom y ajustar a vista, pivote, deshacer/rehacer, restaurar región y todo, edición numérica accesible, acción de cierre/cancelación y atajos existentes. Etiquetar iconos con texto/tooltip accesible. Avanzados (coordenadas exactas, recorrido, rotación, contador de puntos del labio) agrupados en un panel «Ajustes avanzados», nunca eliminados; destacar si un ajuste requiere corrección. Usar una explicación corta para la herramienta/region activa en vez de un manual largo. Mantener precisión, colores visibles en fotos claras/oscuras y puntos seleccionables; no dejar que overlays intercepten gestos incorrectamente.

El preview utiliza el mismo renderer que el chat (incluye mandíbula, máscara de ojos, parpadeo y expresiones de cejas actuales). No prometer labios fonéticos, IA o reconstrucción perfecta; ciertas fotos muestran costuras. Mantener zoom, historial y datos al moverse entre secciones. Confirmar normaliza/valida el rig conforme al código actual. Si existen regiones inválidas, enfocar o destacar la primera y ofrecer corrección inmediata, sin esconder errores bajo acordeones. Cerrar con cambios no confirmados debe descartar sólo el borrador y, si corresponde, advertir sin perder el formulario/rig anterior. Restablecimientos destructivos deben ser reversibles por historial.

## 7. Handoff al agente y mapa de implementación existente

Trabajar en **historical-bar**, partir de su main actual. Leer código real antes de refactorizar, no tratar las capturas de octubre como versión deseada. No añadir dependencias salvo necesidad.

- Inicio: src/app/page.tsx, src/features/characters/main-menu.tsx, main-menu.module.css, load-character-button.tsx.
- Formulario: src/app/characters/new/page.tsx, src/features/characters/character-form.tsx y storage.ts.
- Modal/preview: src/features/puppet/editor.tsx, portrait.tsx, rig.ts, editor-history.ts, renderer.ts, face-renderer.ts, expressions.ts. Preservar contratos y comportamiento.
- CSS compartido: src/app/globals.css; cuidado con .workshop-page, .quiet-button, .action-link, cursores y variables usadas en chat. Limitar la nueva identidad a las pantallas de este encargo, no romper la sala.
- Assets: public/assets/main-menu/ y public/assets/fonts/ son producción; docs/references/ sólo inspiración. Conservar las referencias históricas; activos nuevos con licencias/procedencia y dimensiones/peso en notas. No copiar imágenes de juegos. Si no hay asset cinematográfico adecuado, reportar la carencia y pedir/crear uno original para aprobación; no entregar con fondo feo oculto, falsa evidencia de asset ni imágenes externas frágiles.
- Fotos de personajes siguen locales en IndexedDB como Blob + PuppetRigV1; conservar ID, createdAt, fuentes metadata-only y compatibilidad con guardados existentes. No borrar datos ni migrar sin necesidad.
- Ver estado inicial y tomar capturas antes de tocar código; luego implementar menú y selector, después formulario/modal, verificar y pulir. No ejecutar milestones históricos ni adaptar conversación por iniciativa propia.

## 8. Checklist de aceptación visual, funcional y técnica

- [ ] Menú ya no parece western ni landing SaaS. Título claramente legible arriba, fondo clásico de alta calidad con iluminación cálida y pocas personas al fondo, dos opciones claras. Tipos/arte propios, no copia de referencia.
- [ ] Fade deliberado, controles usables de inmediato, fallback de imagen si falla video, sin saltos perceptibles, reduced-motion verificado; si hay sonido autorizado, opt-in.
- [ ] Crear personaje se entiende sin asistencia: nombre → foto/configurar → fuentes opcionales → guardar. Preview ayuda a entender resultado. No hay relleno, elementos repetidos ni estados engañosos.
- [ ] Modal presenta flujo progresivo, región activa y preview; teclado/touch; todos los controles de editor existentes siguen disponibles y undo/redo, validación, cancelar, confirmar conservan comportamiento y datos.
- [ ] Probar nombre vacío, carga inválida, reemplazo/cancelación, rig incompleto, rig válido, guardar/editar con mismo ID, fuentes opcionales, volver/recargar, lista vacía/carga/error/lista guardada y apertura de sala original. Sin prometer persistencia de conversaciones en servidor.
- [ ] Verificar 320/390/768/1440/1920 px, al menos pantalla móvil pequeña, desktop y modal con zoom; sin scroll horizontal, recortes de título/CTA/error ni texto diminuto. Contraste/focus coherentes; sin acumulación de sombras o filtros que degraden el arte.
- [ ] Ejecutar npm test (Node compatible), npm run lint, npm run typecheck, npm run build y smoke en navegador. Inspeccionar capturas de menú, selector, creador vacío/retrato configurado, modal y mobile; revisar regresiones de navegación /chat/[characterId]. Reportar comandos realmente ejecutados, diferencias visuales y limitaciones pendientes.
- [ ] No cambiar la implementación de la sala, RAG, backend, datos o modelos fuera de alcance. Entregar un cambio de frontend verificable, no otra planificación.

La decisión de arte es la dirección, no una autorización a inventar funcionalidades. Si la prueba visual revela que la imagen o la tipografía elegida no cumplen, iterar esos recursos primero.
