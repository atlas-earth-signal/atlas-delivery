# Third-Party Licenses

This project includes derived geographic data from the sources below.
Each data file also carries its own attribution header, and generated
alert images carry a footer attribution.

## Natural Earth

- Used in: `src/geo-data.ts` (world coastline rings for map insets)
- Source: Natural Earth, `ne_50m_admin_0_countries`
  (https://www.naturalearthdata.com)
- License: Public domain
- Changes: Antarctica omitted, Douglas-Peucker simplification
  (tolerance 0.16 degrees), coordinates quantized to 0.001 degrees
  and delta-encoded.

## MLIT National Land Numerical Information (N03)

- Used in: `src/municipality-data.ts` (municipality boundaries)
- Source: Ministry of Land, Infrastructure, Transport and Tourism,
  National Land Numerical Information download site,
  Administrative Area Data (N03, 2025 edition, as of 2025-01-01)
  https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html
- License: Open data under CC BY 4.0
  (https://creativecommons.org/licenses/by/4.0/)
- Changes: Douglas-Peucker simplification (tolerance 0.006 degrees),
  small islands removed, coordinates quantized to 0.001 degrees
  and delta-encoded.

## JMA Forecast Area GIS Data

- Used in: `src/region-data.ts` (intensity region names and the
  municipality-to-region assignment table; polygons are not included)
- Source: Japan Meteorological Agency, Forecast Area GIS Data,
  subdivided areas (`20240520_AreaForecastLocalE_GIS.zip`)
  https://www.data.jma.go.jp/developer/gis.html
- License: Public Data License, version 1.0
  (公共データ利用規約 第1.0版)
- Changes: Assignment derived by area-majority sampling of
  municipality polygons; only region names and the assignment
  table are included.
