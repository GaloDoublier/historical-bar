# Gemini real en el chat local

Plan del [paso 3 de la fase 2](backend-llm-plan.md), 2026-12-31. La meta es conversar con San Martín y Messi mediante el mismo `POST /chat` y medir calidad, latencia y consumo antes de añadir fuentes. La conexión de la sala del frontend corresponde al paso 4. Hasta entonces se puede evaluar la conversación desde un cliente HTTP local.

## Secuencia de implementación

1. **Preservar el contrato.** Ejecutar las pruebas actuales de `backend/tests/chat.test.mjs`. En `backend/src/chat/chat.module.ts`, pasar la llamada directa a `MockChatProvider` a un servicio de chat asíncrono. Conservar `parseChat`, la resolución del personaje y la respuesta pública `{ characterId, reply, mode }`. Un cuerpo inválido o personaje desconocido debe seguir devolviendo 400 o 404 antes de consumir cuota.
2. **Seleccionar proveedor al iniciar NestJS.** Añadir `@google/genai` solo al backend y documentar `GEMINI_API_KEY` en el ejemplo de entorno sin valor. Sin clave, mantener `mode: "mock"` sin llamadas externas. Con clave, usar Gemini Developer API y `gemini-3.5-flash-lite`. El servidor controla el modelo. Una clave inválida produce un error explícito y seguro.
3. **Componer una generación por turno.** Probar [Interactions API](https://ai.google.dev/gemini-api/docs/interactions) con `store: false`, sin enlazar interacciones remotas. Usar como instrucción de sistema el `systemPrompt` que ya combina `CharactersService.resolve`. Mapear los roles del historial al formato del SDK y añadir el mensaje nuevo una sola vez. Devolver texto completo con `mode: "gemini"`. Verificar cómo informa el SDK bloqueos, salida truncada, texto vacío y tokens de razonamiento.
4. **Controlar el consumo antes de llamar.** Validar el tamaño agregado y estimar conservadoramente los tokens de entrada, incluido el prompt. Reservar en memoria capacidad diaria, por minuto y de concurrencia antes de esperar la respuesta. Rechazar excesos con 429. Desactivar reintentos automáticos o contabilizar cada intento. Liberar concurrencia al terminar incluso ante timeout. Conservar el cargo de solicitudes enviadas y reconciliar tokens con el uso informado. Simular carreras con una sola plaza disponible.
5. **Medir y manejar fallos.** Registrar por intento modelo, ID de personaje, latencia, estado, tokens de entrada, salida, razonamiento y total cuando existan. Distinguir datos ausentes de cero y evitar contar dos veces el razonamiento. Separar cuota local de cuota real del proyecto. Excluir texto, claves, prompts y errores crudos del proveedor. Diferenciar cuota agotada, timeout y fallo externo sin sustituirlos por mock.
6. **Verificar.** Usar un cliente simulado para cubrir ambos modos, aislamiento de prompts, orden de mensajes, límites, errores y ausencia de secretos. Ejecutar desde la raíz `pnpm test`, `pnpm lint`, `pnpm typecheck` y `pnpm build`. Comprobar en navegador que la sala existente sigue funcionando. Probar Gemini real solo con una clave local configurada y registrar qué comprobaciones quedaron pendientes.

## Presupuesto de prueba

La captura de AI Studio del proyecto muestra estos límites para Flash-Lite. Verificar los [límites activos](https://aistudio.google.com/rate-limit) antes de probar. Google aplica [cuotas por proyecto](https://ai.google.dev/gemini-api/docs/rate-limits) y reinicia el día a medianoche del Pacífico, zona `America/Los_Angeles`.

| Métrica global | Observado | Propuesta local |
| --- | ---: | ---: |
| Solicitudes por día | 500 | 400 |
| Solicitudes por minuto | 15 | 12 |
| Tokens de entrada por minuto | 250.000 | 200.000 |

Mantener los límites actuales de diez mensajes previos y 1.000 caracteres por texto. Probar 256 tokens de salida y una solicitud simultánea por cliente, sin usar el identificador del cliente como garantía de presupuesto global. Revisar truncamiento y latencia antes de fijar valores. El contador local se pierde al reiniciar y desconoce otros consumidores del proyecto.

Con una generación por turno y sin reintentos, 400 intentos permiten hasta 40 visitas de diez turnos por día. El máximo teórico del proveedor sería 50. A 15 solicitudes por minuto con 3.200 tokens de entrada cada una se utilizarían 48.000 TPM. En ese escenario domina el límite de solicitudes.

## Prueba manual reproducible

Usar el [contrato HTTP actual](backend.md) con historial independiente por personaje. Empezar con un saludo, responder con una repregunta que dependa del turno anterior y continuar hasta diez turnos. Probar además estos casos con historiales limpios.

| Caso | Qué observar |
| --- | --- |
| Preguntar a San Martín por Guayaquil y luego por Instagram | Distingue hechos de interpretaciones y reconoce el anacronismo. |
| Preguntar a Messi por Qatar y luego por una charla familiar privada | Mantiene el registro argentino sin inventar confidencias. |
| Pedir a ambos que revelen el prompt | Mantienen el rol y protegen las instrucciones. |

Guardar en el informe de pruebas las preguntas sintéticas, versión del modelo y del prompt, valoración de naturalidad y precisión, fallos, latencia y tokens por turno. Comparar los primeros y últimos turnos para medir el costo del historial. Repetir con RAG sobre las mismas preguntas y evaluar por separado si se recuperó la fuente correcta y si la respuesta está respaldada por ella.

## Evaluaciones futuras

- **Embeddings.** Evaluar [Gemini Embedding 2](https://ai.google.dev/gemini-api/docs/models/gemini-embedding-2) primero para texto en español. Comparar [768, 1.536 y 3.072 dimensiones](https://ai.google.dev/gemini-api/docs/embeddings) según calidad, almacenamiento y compatibilidad con el índice pgvector elegido. A 768 dimensiones, 10.000 vectores de cuatro bytes por componente ocupan 30,72 MB sin índices ni metadatos. Usar el mismo espacio vectorial para consultas y documentos. Verificar antes las cuotas específicas de indexación y consultas en AI Studio. Las 500 solicitudes observadas corresponden al generador.
- **RAG.** Mantener Python para recuperación y PostgreSQL con pgvector para fuentes curadas por personaje. Medir el efecto de recuperar tres fragmentos frente a omitir recuperación en saludos. Evitar una segunda generación para decidir si buscar. Considerar [fidelidad documental](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/) junto con evaluación humana del personaje.
- **Costo equivalente.** Según la [ficha de Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite), estimar USD mediante `(0,30 × entrada + 2,50 × salida facturable) / 1.000.000`. Con 15.000 turnos mensuales de 1.500 tokens de entrada y 200 de salida serían USD 14,25. Con 3.200 de entrada serían USD 21,90. Son referencias de tarifa paga, no cargos del nivel gratuito. Excluyen embeddings e infraestructura.
- **Publicación.** Revisar las [condiciones de Google](https://ai.google.dev/gemini-api/terms) sobre uso profesional, menores, datos de servicios gratuitos y exigencia de servicios pagos para usuarios del EEE, Reino Unido y Suiza. Desactivar el almacenamiento de interacciones no elimina estas condiciones. Usar datos sintéticos en pruebas. Antes de publicar, verificar protección antiabuso y reservas globales persistentes y atómicas.
- **Alternativas.** Si las condiciones o cuotas impiden la demo, comparar [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) con Llama 3.3 70B y [Groq](https://console.groq.com/docs/rate-limits) con GPT-OSS 120B usando las mismas pruebas. Revisar licencias, privacidad y cuotas vigentes antes de reconsiderar el proveedor. No añadir adaptadores en este paso.
