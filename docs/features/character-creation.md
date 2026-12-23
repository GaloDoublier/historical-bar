# Creación de personaje — Historical Bar

**Estado (2026-12-23):** formulario, persistencia local y editor manual de rostro ya implementados en historical-bar. Rediseño A1.5 pendiente. Leer primero la [especificación de rediseño](../development/frontend-visual-redesign.md), que define la UX, jerarquía, recorrido guiado, responsive y criterios de aceptación. No rehacer la funcionalidad ni ejecutar el plan de prototipo anterior.

## Objetivo y flujo
Crear o editar un personaje histórico mediante nombre, foto frontal preparada con puppet y fuentes bibliográficas opcionales. Formulario simple con preview del retrato, no del cuerpo. Mantener /characters/new y ?edit=...; nombre y foto requeridos, rig válido confirmado requerido para guardar. Al cargar foto válida abrir el modal integrado; confirmar regresa al formulario con preview. Fuentes opcionales, guardar y abrir /chat/[characterId] usando el flujo actual. La edición conserva el ID. Mostrar estados, validaciones y errores donde ayudan.

No añadir campos de personalidad, prompts, voz, cuerpo, fondo, cuenta, selección de vestuario, nueva ruta o procesamiento de documentos. La sala de conversación y el pipeline de sprites se abordarán después.

## Editor modal de rostro (ya existe)
- Modal integrado, no otra ruta. Organizar en preparar foto, mandíbula, ojos/cejas y prueba/confirmación. Una región activa y orientación contextual, controles avanzados plegables, preview clara; permitir volver sin perder el borrador.
- Conservar zoom/pan, insertar/seleccionar/arrastrar/eliminar puntos, pivote, coordenadas normalizadas, restauración de región/total, undo/redo, validación, atajos, controles manuales de apertura/recorrido/rotación/puntos de labio, preview de expresiones y parpadeo.
- Mandíbula: primeros puntos comisura izquierda, centro bajo labio superior y comisura derecha, continuar contorno alrededor de mentón con al menos 2 puntos extra; si se modifica número de puntos de labio, ajustar el contador. Cuatro regiones separadas (ojos/cejas). Usar la validación existente de PuppetRigV1, no inventar un algoritmo de detección.
- Vista previa mediante el mismo renderer Canvas 2D del chat: mandíbula, parpadeo y expresiones faciales existentes. Determinístico, sin reconocimiento facial ni IA; posibles costuras según foto y contornos. No confundir zoom de trabajo con recorte destructivo.
- Confirmación explícita con rig válido; cancelar descarta borrador, no pierde nombre, fuentes o rig previo. Errores de región orientan al usuario. Mantener controles accesibles, no sacrificar precisión al simplificar.
- JPEG/PNG/WebP ≤20 MB, al menos 64 px por lado, máximo 32 MP; validar decodificación y nombre ≤80 caracteres según código existente. Mostrar solución para imagen corrupta y error de almacenamiento.

## Fuentes y datos
- Archivo: nombre/tamaño/tipo y quitar. **No procesado**: sólo metadatos locales, no subida, no extracción, no embeddings, ni uso real para responder. No bloquear por falta de fuentes. La eventual ingesta real y sus límites pertenecen a una fase futura.
- Implementación existente: Character con id, name, image (Blob), rig (PuppetRigV1), backgroundId, outfitId, sources (metadata-only, status: not-processed), createdAt. Se guarda en IndexedDB. Preservar registros existentes; no guardar imágenes grandes en localStorage ni modificar el esquema.
- Conservar separación conceptual de rostro, fondo y cuerpo sin implementar ahora packs de poses ni selectores.

## Criterios
- Crear, configurar, probar, cancelar, guardar, cargar y editar personaje funcionan como antes o mejor; foto y rig persisten tras recargar. CTA claro con requisitos, error y guardando.
- Formulario, preview y modal ordenados, responsive y accesibles. Ningún control existente esencial desaparece. Probar cinco regiones y preview, fuentes y estados vacíos/error.
- Leer y ejecutar la lista de aceptación A1.5; mantener contrato con la sala existente. Sin backend, LLM, RAG, ni cambios en sala de conversación.
