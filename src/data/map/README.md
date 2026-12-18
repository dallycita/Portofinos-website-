# Datos del mapa del entorno

Geometrías viales **reales** de OpenStreetMap, descargadas una sola vez y
guardadas aquí. En el navegador no se consulta ninguna API: el sitio solo lee
estos archivos.

## `entorno-conectividad.json`

La red dorada del recorrido general (Quetzaltenango → aeropuerto → Portofino →
Salcajá → Cuatro Caminos). Incluye los índices de cada parada dentro de la
polilínea, que es lo que usa `map/connectivity-tour.js` para encender cada
marcador cuando el trazo llega.

## `tiempos-rutas.json`

Las ocho rutas del explorador de tiempos: desde Portofino hasta cada destino
aprobado. Se regenera con:

```sh
node scripts/build-travel-routes.mjs
```

El script pide la ruta a OSRM (`routing.openstreetmap.de`, datos de
OpenStreetMap), la simplifica con Douglas-Peucker (~13 m de tolerancia) y
escribe el archivo. Las coordenadas de los destinos están verificadas en
Nominatim y viven dentro del script, no se inventan.

### Tiempos: los publicados no son los del motor

Los tiempos que se muestran son los **comerciales que entregó el cliente**
(`src/data/travel-times.js`), no los que calcula OSRM. El motor solo aporta la
geometría de la carretera. La diferencia es sistemática —el cliente estima con
holgura— y conviene revisarla antes de publicar:

| Destino               |    km |    OSRM |  Publicado |
| --------------------- | ----: | ------: | ---------: |
| Quetzaltenango centro |  10.6 |   9 min |     20 min |
| Cuatro Caminos (CA-1) |   8.7 |   9 min |     15 min |
| Totonicapán           |  15.0 |  17 min |     30 min |
| San Marcos            |  59.5 |  45 min | 1 h 20 min |
| Retalhuleu            |  61.6 |  62 min | 1 h 15 min |
| Huehuetenango         |  81.4 |  60 min | 1 h 30 min |
| Frontera (Tecún Umán) | 103.3 |  90 min | 2 h 30 min |
| Ciudad de Guatemala   | 190.3 | 164 min | 3 h 30 min |

OSRM calcula con tráfico libre, así que es esperable que quede por debajo. El
aviso «Tiempos aproximados. Pueden variar según las condiciones de
circulación.» acompaña siempre a estas cifras.

## Atribución

Obligatoria y ya presente en la esquina del mapa:
«© OpenStreetMap · OSRM | OpenFreeMap © OpenMapTiles».
