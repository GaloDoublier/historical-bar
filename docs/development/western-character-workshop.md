# Creador western y editor por pasos

El creador reutiliza el tablón de madera y la tipografía Rye del menú. Se eliminaron los paneles decorativos y los fondos de las tarjetas; nombre, fotografía, bibliografía opcional y vista previa mantienen sus funciones. Los estilos están acotados al creador y su modal en `character-workshop.css`.

## Recorrido del editor

1. **Cara:** alinear la plantilla facial con los ojos y el mentón. Arrastrar el interior mueve la plantilla y los cuatro puntos permiten cambiar su tamaño. Las flechas mueven la plantilla y Mayús + flechas la redimensiona. «Centrar plantilla» restablece el encuadre 3:4. La vista de prueba y la sala usan la misma silueta, con espacio adicional para el movimiento de la mandíbula. El área debe tener al menos 64 píxeles por lado.
2. **Mandíbula:** dibujar primero el borde del labio y continuar alrededor del mentón. El contador del labio y su explicación aparecen únicamente en este paso.
3. **Ojo derecho de la imagen.**
4. **Ojo izquierdo de la imagen.**
5. **Ceja derecha de la imagen.**
6. **Ceja izquierda de la imagen**, revisión y confirmación.

El stepper es compacto y pertenece sólo a la columna izquierda de edición, encima de «Prepará su rostro»; la vista previa ocupa la derecha. Se puede volver directamente a un paso para corregirlo. «Siguiente» requiere un contorno válido en el paso actual; confirmar revisa todas las regiones. Cada región indica el mínimo de tres puntos; la mandíbula exige además dos puntos de mentón después de los del labio. Las ayudas son breves.

Se quitaron el dropdown de regiones, los campos de punto seleccionado/X/Y y los botones «Ubicar articulación» y «Ajustar a la vista». Insertar, mano, selección, eliminación, zoom, deshacer/rehacer y restauración de guías siguen disponibles. Los cinco botones de herramientas son cuadrados de madera. La rotación utiliza el pivote guardado o predeterminado.

La vista previa es más grande y conserva apertura manual, recorrido, expresiones, parpadeo automático y rotación. El nuevo intervalo de parpadeo permite elegir entre 1 y 12 segundos; la duración del movimiento del párpado no cambia. Sigue respetando movimiento reducido.

## Datos y compatibilidad

`PuppetRigV1` admite dos campos opcionales: `crop` (encuadre normalizado respecto de la fotografía original) y `blinkInterval` (segundos). Los personajes anteriores usan la fotografía completa y el intervalo de 4,6 segundos.

El Blob original no se modifica: el renderer recorta al dibujar y mantiene las regiones normalizadas respecto del encuadre. Al cambiarlo, las guías conservan su posición sobre los mismos píxeles; si una región queda parcialmente fuera, se vacía para volver a marcarla. Ese cambio se incluye en el historial del editor. Cancelar descarta las modificaciones del modal.

La sala usa el mismo renderer para mostrar el rostro recortado y el intervalo guardado. No se rediseñaron el menú ni la sala y no se agregaron dependencias, backend o generación de imágenes.

## Verificación

- Lint, typecheck y build.
- 13 pruebas: las diez existentes y tres nuevas para selección/validación del recorte, conservación de guías y deshacer, e intervalos de parpadeo.
- Render offline: el recorte neutro coincide exactamente con los píxeles de origen; también se conservan las pruebas de mandíbula, expresiones y reposo del prototipo anterior.
- Navegador: carga de fotografía, selección de cara, los seis pasos, inserción de contornos, deshacer/rehacer, restauración individual, selección y Supr, controles de preview, confirmación, guardado y recuperación después de recargar. Se usó un personaje de prueba independiente, sin editar personajes existentes.
- Creador y modal a 390 px sin desborde horizontal. Capturas de revisión en `test-results/western-workshop/` (ignoradas por Git).

El recorte y las guías siguen siendo manuales. La calidad de la animación depende de la fotografía y los contornos; se mantienen las limitaciones de reconstrucción de piel del prototipo.
