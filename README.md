# SAR Operaciones

Hoy funciona para Zárate. Coordinación de rescates por inundación: los equipos marcan incidentes desde el teléfono y el COE los ve en el mapa, asigna zonas y manda equipos.

**Versión de prueba.** No hay contraseñas: usar solo datos inventados. No sirve para emergencias.

- Entrada: https://susekr.github.io/sar-zarate/
- Campo (rescatistas): https://susekr.github.io/sar-zarate/campo/
- COE: https://susekr.github.io/sar-zarate/coe/ (con `?ejemplo` muestra datos inventados sin conectarse)
- Mapa Zárate–Lima (consulta): https://susekr.github.io/sar-zarate/mapa/

## Cómo está armado

HTML, CSS y JavaScript, sin bibliotecas ni compilación.

| Archivo | Qué es |
| --- | --- |
| `index.html` | Entrada con tres botones |
| `campo/` | App del teléfono. `sw.js` la guarda para usarla sin señal |
| `coe/` | Pantalla del COE, y los datos que comparte con Campo |
| `mapa/` | Mapa Zárate–Lima. Cada capa es un archivo de `mapa/datos/` y se baja al prenderla. Abre con la base y la sección "Mayo 2025" (`abre`, en `SECCIONES`). No usa la base de registros |
| `menu.js` | Botón Inicio y el "atrás" del teléfono (`ATRAS`). Lo usan las tres pantallas |
| `nube.js` | Conexión con la base y cálculo de cómo va cada incidente. La usan las dos pantallas |
| `base.json` | Mapa base |

Los registros van a una base Firestore de Firebase, que no está en este repositorio. La altura del río y la lluvia salen de [monitor-sar-argentina](https://github.com/SusekR/monitor-sar-argentina).

## Para trabajar

1. Bajar el repositorio y servir la carpeta: `python3 -m http.server`. Después abrir `http://localhost:8000`. No abrir los archivos con doble clic.
2. Lo que llega a `main` se publica solo en uno o dos minutos. Conviene trabajar en una rama y proponer el cambio con un pull request.

Cuidados:

- **La copia local escribe en la misma base que la publicada.** Para probar el COE sin tocarla, usar `?ejemplo`.
- Si cambia algún archivo de la lista de `campo/sw.js`, subir `VERSION` ahí mismo. Si no, los teléfonos siguen con la versión vieja. Si cambia `nube.js`, subir también su `?v=` en `campo/index.html` y `coe/index.html`. Si cambia `menu.js`, en esas dos y en `mapa/index.html`.
- El "atrás" del teléfono cierra lo que está abierto antes de salir. Cada pantalla guarda sus pasos en `RUTA` y le dice a `ATRAS` cuántos hay (`nivel`) y cómo volver uno (`volver`). Algo nuevo que se abra encima del mapa tiene que sumarse ahí. Volver nunca registra, deshace ni envía nada.
- La zona de un equipo se calcula en `equipos`, dentro de `nube.js`: vale lo último entre la orden del COE y la zona elegida al entrar, por la hora del servidor.
- La zona de un incidente es la del lugar marcado (`zonaEn`, en `nube.js`). El `area` del registro es la del equipo que lo marcó.
- El permiso de ubicación solo lo da la persona. `gpsErr`, en `campo/index.html`, dice en qué está: se puede pedir, está bloqueado o no hay señal. Los pasos por teléfono y navegador están en `pasosUbicacion`: revisarlos si cambian los menús.
- Dónde está una persona fuera del mapa no se guarda ni se envía (`posActual` y `cuidar`, en `campo/index.html`), y el COE la ignora si llega en un registro viejo.
- El COE puede renombrar o mover los puntos de `coe/capas-coe.json`. Cada cambio es un registro de clase `punto` y vale el último, por la hora del servidor (`corregir`, en `nube.js`). El punto se reconoce por su nombre original: si ese nombre cambia en el archivo, se pierden sus cambios. "Empezar de cero" no los borra.
- Los puntos con `"ruta":true` en `coe/capas-coe.json` se ven solo con Caminos prendido.
- En `mapa/`, "Inundaciones por fecha" (`inf_*`) pinta el barrio entero que nombró un diario: no es hasta dónde llegó el agua. Cada barrio lleva su fuente. Uno sin ubicar se nombra en la nota de la capa, no se dibuja a ojo.
- Los centros de evacuados (`evac`) son los de mayo de 2025, no los abiertos hoy. La Provincia y la pizarra del SAR los numeran distinto.
- Una capa nueva de `mapa/` hay que sumarla a una sección de `SECCIONES`, en `mapa/index.html`, o no aparece en el panel.
- Un campo nuevo en los registros hay que sumarlo en `limpiar`, dentro de `nube.js`, o se pierde.
- `campo/` y `coe/` comparten código copiado (zonas, direcciones, ayuda cerca): si cambia en una, cambiarlo en la otra.
- No subir nunca datos de personas reales.

## Créditos

Información reunida por el SAR; puede estar desactualizada. Cartografía © colaboradores de OpenStreetMap (ODbL). Datos de lluvia de Open-Meteo (CC BY 4.0). Letra Inter, con su licencia en `coe/LICENCIA-inter.txt`.
