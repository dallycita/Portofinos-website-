# Datos del mapa de entorno ("Qué hay cerca")

Esta carpeta guardará las **calles reales de OpenStreetMap** exportadas una sola
vez a GeoJSON simplificado, para dibujar el mapa 3D de entorno con líneas finas
(sin consultar ninguna API en vivo). Ver `docs/BRIEF.md` §4.3.

## Qué falta (pendiente de datos)

El mapa 3D de entorno aún no se renderiza porque faltan datos reales que **no se
deben inventar**:

- **Coordenadas** del parque y de cada destino (`src/data/nearby-places.js`,
  campo `coordinates`, hoy `null`).
- **GeoJSON de calles** del área (este directorio), p. ej. `streets.geojson`,
  tipo `FeatureCollection` de `LineString` con las vías principales y la
  Libramiento de Salcajá (Autopista Los Altos en las vistas) marcado.

Mientras tanto, la sección "Qué hay cerca" funciona con su **lista accesible**
de destinos (la fuente de verdad) y muestra un marcador en lugar del mapa.

## Cómo exportar el GeoJSON (cuando se tengan las coordenadas)

1. En <https://overpass-turbo.eu> consultar las vías del área alrededor del parque.
2. Exportar a GeoJSON y simplificar (p. ej. con mapshaper) para reducir el peso.
3. Guardar aquí como `streets.geojson`.
4. Incluir la atribución obligatoria "© OpenStreetMap contributors" (ya presente
   en la esquina de la sección).
