# Menú principal — Historical Bar

**Estado (2026-12-29):** frontend V1 integrado; este documento describe el alcance anterior A1/A1.5. Para la fase 2, consultar [backend y Gemini](../development/backend-llm-plan.md): ofrecer selección directa de San Martín y Lionel Messi sin login; preservar estética, rutas y datos locales. No ejecutar un nuevo rediseño.

## Propósito
Entrada inmersiva como menú de un videojuego narrativo, con un bar de época clásico, cálido, tenue y ligeramente misterioso. Inspiración de presentación: The Room: Old Sins, con identidad original, no réplica del juego. Fondo clásico de alta calidad con algunas personas lejanas y ambiente tranquilo. Nombre grande arriba, fade de entrada, dos acciones sobrias; interfaz moderna y legible. No tablones, Rye, texturas gastadas, cursor western, iconos de adorno, ni dashboard. Ver layout, tokens, assets y motion en el documento A1.5.

## Interfaz y estados
- Título Historical Bar, frase breve sólo si suma, **Nuevo personaje** y **Cargar conversación**, versión discreta opcional.
- Fondo escénico estático o loop sutil con fallback/poster; no audio audible automático. Música opcional posterior y sólo con interacción y derechos.
- Nuevo personaje navega a /characters/new; Cargar conversación usa los personajes ya guardados en IndexedDB. Distinguir cargando/sin guardados/error y disponibilidad. No depender de hover para indicar estado.
- Selector compacto de guardados con nombre/retrato cuando existe; ID estable independiente del nombre. Seleccionar abre /chat/[characterId]. No crear usuarios ni guardados remotos. La ausencia de persistencia de mensajes era del prototipo A1; fase 2 utiliza localStorage por personaje. No añadir una ruta de selector innecesaria.

## Criterios
- Conservar navegación, persistencia y estados existentes; accesibilidad con teclado y touch.
- Menú legible y original, sin degradar el arte; entradas suaves y reduced-motion, sin bloquear acciones, responsive sin desbordes.
- Revisar la [lista completa de aceptación](../development/frontend-visual-redesign.md#8-checklist-de-aceptación-visual-funcional-y-técnica). No modificar la sala de conversación para completar el menú.
