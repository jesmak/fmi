# FMI Open Data for Home Assistant

A Home Assistant integration for the Finnish Meteorological Institute's open data. Observations and forecasts from
FMI's stations, a weather forecast for any place, FMI's weather warnings and the lightning near a place.

[![GitHub Release][releases-shield]][releases] [![GitHub Release Date][release-date-shield]][releases] [![Downloads][downloads-shield]][releases] [![Marketplace][marketplace-shield]][marketplace] [![License][license-shield]](LICENSE)

<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/dashboard-light.png#gh-light-mode-only" width="1280" alt="A dashboard with the weather, a wind warning and a traffic warning on a timeline, the rain in Tampere and a map of the regions and sea areas with a warning, the air quality with a month of particles and the dose rate, the sea level in Hanko with its forecast, the water temperatures of the summer and the wave heights, and a low UV index under the sinking daily peaks of September">
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/dashboard-dark.png#gh-dark-mode-only" width="1280" alt="A dashboard with the weather, a wind warning and a traffic warning on a timeline, the rain in Tampere and a map of the regions and sea areas with a warning, the air quality with a month of particles and the dose rate, the sea level in Hanko with its forecast, the water temperatures of the summer and the wave heights, and a low UV index under the sinking daily peaks of September">

The data in the picture is made up.

## What is it?

FMI publishes almost everything it measures as open data. That is the weather at some 200 stations, rain, snow
depth, sea level, waves, water temperature, sea ice, air quality, solar radiation and STUK's radiation measurements, along
with FMI's forecasts and weather warnings. The weather integrations usually give you the temperature and the forecast. This one
gives you the rest as well.

You add **stations** and **places** to it. A station is one of FMI's stations, with the measurements you want from
it, each a sensor. You start from what you want to measure, such as precipitation, and the integration offers the
stations that measure it, nearest first. A place is a point on a map with FMI's weather forecast for it, the weather
warnings in force there, the lightning strikes around it, or any of them. Each station and place is a device in Home
Assistant, so it can be put in an area.

For a one-off chart or a script, an action reads any station's observations over a time range without a sensor.

A **warning map** is every area in the country with a warning, as one sensor that
[Map Feed card](https://github.com/jesmak/map-feed-card) draws on a map.

The integration comes with two cards. The [warnings card](#warnings-card) shows a place's warnings on a timeline, and the
[sea ice card](#sea-ice-card) shows the thickness of the ice at a coastal station, this winter and the earlier ones.

Two other cards suit its measurements, such as those in the picture above. They are cards of their own, installed
separately, and need nothing from this integration, as they work with any sensor of their kind.
[Compact rain gauge card](https://github.com/jesmak/compact-rain-gauge-card) shows the day's rain from a precipitation
sensor as a filling drop, and [Compact UV index card](https://github.com/jesmak/compact-uv-index-card) shows a UV index,
such as the one FMI measures at its radiation stations.

No account or API key is needed. FMI's open data service is used anonymously.

## Installation

### With the Marketplace

1. Open Settings › Marketplace and search for FMI Open Data
2. Open it and choose Install
3. Restart Home Assistant
4. Add FMI Open Data in Settings › Devices & services
5. Refresh your browser to make the [FMI warnings card](#warnings-card) and the [FMI sea ice card](#sea-ice-card) usable
   and visible in the card picker

### Manual

1. Download the source code from the latest release
2. Copy the `custom_components/fmi_open_data` folder to your Home Assistant installation's `config/custom_components`
   folder
3. Restart Home Assistant
4. Add FMI Open Data in Settings › Devices & services
5. Refresh your browser to make the [FMI warnings card](#warnings-card) and the [FMI sea ice card](#sea-ice-card) usable
   and visible in the card picker

## Settings

Adding the integration asks for a language, English or Finnish. FMI's names of queries and parameters, the names
of the measurements it suggests, and the warning texts are in that language. Change it later with **Reconfigure**.

| Name     | Type | Description                           | Default                        |
| -------- | ---- | ------------------------------------- | ------------------------------ |
| Language | enum | The language of FMI's names and texts | Home Assistant's, else English |

### Options

**Configure** on the integration sets when a measurement's data counts as stale. The hours apply to every
measurement that has none of its own (see [Changing a station](#changing-a-station)). Switching the repair issue off
here turns it off for all of them.

| Name                   | Type | Description                                                        | Default |
| ---------------------- | ---- | ------------------------------------------------------------------ | ------- |
| Raise a repair issue   | bool | Tell you with a repair issue when a measurement stops getting data | `true`  |
| Hours without new data | int  | How old the newest data may be before it counts as stale           | 24      |

Daily, monthly and yearly statistics are published only once the day, month or year is over, so for those the
limit is never shorter than three days, two months or two years. For STUK's air radioactivity it is never shorter than
six weeks. FMI lets each query reach back only so far, a week for the 10-minute observations, so a longer limit ends
there. A measurement silent for all of it counts as stale.

### Adding measurements

Choose **Add measurements** on the integration page.

1. **What to measure.** Every parameter of FMI's station queries is in one list, about 380 of them, with the query
   each comes from. Search by name, such as rain or snow, and pick as many as you like.
2. **A station for each.** The stations that have reported the parameter recently, nearest to your home first, with
   their distance. The station you chose for the previous parameter is suggested when it has this one too. Switch on
   **Show all of the query's stations** for the ones that have not reported it lately. A parameter nobody has
   reported lately, such as wave height while the buoys are ashore for the winter, starts from all of them.
   - A model forecast, such as Harmonie or MEPS, is for any point. Pick it on a map and give the place a name.
   - STUK's air radioactivity is measured by place, not by station. Type the place's name, such as Kotka. Its
     samples are collected for about a week and analysed one to four weeks later, and a nuclide below the detection
     limit is left out of a sample. A sensor shows the nuclide's value in the newest sample that has it, with the time
     that sample's collection ended.
   - Sea ice and the snow on it are observed by hand at about 20 coastal stations, about once a week while there is
     ice. The stations that observed them in the past year are offered. In the winter of 2025–2026 the longest gap
     between two observations at a station was a month, and the last observation of the spring was followed by none.
     Give such a measurement [its own settings](#changing-a-station): a limit long enough to keep its value between
     observations, and its repair issue switched off, so that the summer does not raise one.
3. **Names.** Filled in from FMI's description of the parameter, with the period of a daily or hourly query, such
   as "Sademäärä, tunti". Home Assistant shows the station's name in front of it, so the sensor reads
   "Lappeenranta lentoasema Sademäärä, tunti".

A measurement at a station that is already there is added to it. A new station becomes a new device. One run can add
measurements to several stations.

### Changing a station

**Reconfigure** on a station opens a menu:

- **Add measurements:** only what the station has reported is offered.
- **Change a measurement's settings:**

  | Name                   | Type   | Description                                                                                   | Default            |
  | ---------------------- | ------ | --------------------------------------------------------------------------------------------- | ------------------ |
  | Unit                   | string | The unit the values are in. Empty uses FMI's own, which FMI does not give for every parameter | FMI's              |
  | Report -1 as 0         | bool   | For parameters that use -1 for no measurable value, such as daily precipitation               | `false`            |
  | Raise a repair issue   | bool   | A repair issue when this measurement stops getting data                                       | `true`             |
  | Hours without new data | int    | How old its newest data may be before it counts as stale. Empty uses the options'             | The options' hours |
  | Forecast hours         | int    | How many hours ahead a forecast shows                                                         | 36                 |
  | Forecast past hours    | int    | How many hours of the forecast already past it keeps                                          | 5                  |
  | Forecast step          | int    | Minutes between two forecast values                                                           | 30                 |

  A repair issue is raised only when it is on both here and in the [options](#options). A sensor shows its newest
  value until the value is older than its limit. The minimums for statistics and STUK's samples apply here too.
  The forecast settings are only for forecasts.

- **Remove measurements:** a station keeps at least one. To remove it altogether, delete it on the integration page.

The station itself does not change, because a different station is a different device. To rename a measurement, rename its
sensor in Home Assistant.

### Adding a place

Choose **Add place** on the integration page.

| Name             | Type     | Description                                             | Default                        |
| ---------------- | -------- | ------------------------------------------------------- | ------------------------------ |
| Place            | location | The point, and a radius around it for the warnings      | Home, 1 km                     |
| Name             | string   | The place's name, shown in front of its entities' names | Home Assistant's location name |
| Weather forecast | bool     | A weather entity with FMI's forecast for the place      | `true`                         |
| Warning types    | list     | The warnings to follow. Empty follows none              | All                            |

Under **Lightning**:

| Name                         | Type   | Description                                                                         | Default |
| ---------------------------- | ------ | ----------------------------------------------------------------------------------- | ------- |
| Follow lightning             | bool   | [Lightning sensors](#lightning) for the place                                       | `true`  |
| Radius                       | number | How far from the place strikes are counted, 1 to 300 km                             | 50 km   |
| Time window                  | number | How far back strikes are counted and shown, 5 to 360 minutes                        | 60 min  |
| A map entity for each strike | bool   | A [geo_location entity](#lightning-strikes-on-a-map) for each of the newest strikes | `false` |

A place follows any of the forecast, the warnings and lightning. A warning is included when one of its areas covers
the place or comes within the radius on the map. The areas are municipalities for warnings on land and sea areas for
warnings at sea, and a sea area includes its islands. On the shore, a radius of a kilometre or two brings in the nearby
sea area. Lightning has a radius of its own, as a warning's radius of a kilometre or two would catch next to no
strikes.

**Reconfigure** on a place changes any of these. Switching the forecast, the warnings or lightning off removes their
entities. Switching off only the map entities for strikes keeps the lightning sensors.

### Adding a warning map

Choose **Add warning map** on the integration page.

| Name           | Type   | Description                                                             | Default   |
| -------------- | ------ | ----------------------------------------------------------------------- | --------- |
| Name           | string | The map's name, shown in front of its sensor's name                     | See below |
| Warning types  | list   | The warnings on the map                                                 | All       |
| Warnings ahead | int    | How many hours ahead a warning may start and still be on the map, 0–120 | 24        |

The name starts as `Warning map`, or `Varoituskartta` when the integration's language is Finnish. With 0 hours,
the map has only the warnings in force. **Reconfigure** on a map changes any of these. Several maps
can be added, such as one for the land and one for the sea.

## Sensors

Every measurement is a sensor, named after the station and the measurement. An observation's state is the latest
value, a forecast's the next one.

A measurement Home Assistant has a device class for, such as a temperature, a wind speed, a snow depth or fine
particles, gets that class when its unit is one Home Assistant accepts for it. Home Assistant can then show it in the
units you choose. The rest are plain numbers in FMI's unit, spelled as Home Assistant spells it.

| Attribute                                                | Description                                                                           |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `latitude`, `longitude`                                  | Where the station is                                                                  |
| `label`                                                  | The measurement's name                                                                |
| `language`                                               | The language of FMI's texts                                                           |
| `query_id`                                               | FMI's query, such as `fmi::observations::weather::hourly::simple`                     |
| `parameter`                                              | FMI's parameter, such as `PRA_PT1H_ACC`                                               |
| `location_type`, `location_id`                           | How the station is identified (`fmisid`, `geoid`, `place` or `latlon`), and the value |
| `no_data_issue`, `no_data_issue_hours`                   | The stale data settings that apply, the hours after the minimum for the query         |
| `time`, `value`                                          | An observation's time and value                                                       |
| `forecast`                                               | A forecast's values, each with `time` and `value`                                     |
| `forecast_hours`, `forecast_past_hours`, `forecast_step` | A forecast's settings                                                                 |

The `forecast` attribute is not kept in history.

### Normals

A station's air temperature, snow depth and sea level each get a second sensor, which tells what is normal for the time
of year, such as `sensor.lappeenranta_lentoasema_air_temperature_normal`. It is added by itself when there is a normal
for the station, soon after the measurement.

- **FMI's own normals** are from the years 1991–2020, for about half of the weather stations and most of the mareographs.
  They are monthly, and the integration draws them out to the days of the year.
- **An average of the station's own observations** is used at a weather station that FMI gives no normal for. It is from
  the last thirty full years, and needs at least ten of them for each day of the year. A station with gaps in its
  observations gets a less certain one.
- **The sea level's normal in the N2000 system** is corrected for how much the mean water level has moved since those
  years, as the land rises.

| Attribute         | Description                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| `source`          | `fmi` for FMI's own normals, `computed` for an average of the station's observations               |
| `years`           | The years it is from                                                                               |
| `years_with_data` | With `computed`, how many of the years the station has observations from                           |
| `normal`          | The normals from a year back to two weeks ahead, each with `time` and `value`. Not kept in history |

The measurements with a normal are `t2m`, `TA_PT1H_AVG` and `tday`, `snow_aws` and `snow`, and `WATLEV` and
`WLEVN2K_PT1S_INSTANT`. [Sensor chart card](https://github.com/jesmak/sensor-chart-card) draws the `normal` attribute as
a line beside the measurement.

### Stale data

Every measurement also has a diagnostic binary sensor, such as
`binary_sensor.lappeenranta_lentoasema_sademaara_tunti_stale_data`. It is on while the newest data FMI holds for the
measurement is older than its limit, or than FMI lets the query reach back, and it turns off by itself
when data comes back. The age comes from FMI's own timestamps, so restarting Home Assistant does not reset it.

FMI removes parameters from stations, and stations are now and then shut down or renumbered. Neither is an error:
the query just returns nothing. A repair issue then tells you whether the station returns nothing at all, or still
reports but no longer has your parameter, and lists what it does have. Remove the measurement and add a working one,
and the issue clears.

## Weather

A place with the forecast on has a weather entity named after the place. It shows the hour under way, and Home
Assistant's weather cards and voice assistants can use its forecasts:

- **Hourly** for about nine days, as far as FMI's forecast reaches
- **Daily**, a day being the local calendar day
- **Twice daily**, from 6 to 18 and from 18 to 6

A day or a half takes its condition and wind from one hour, 14:00 for a day and a daytime half and 02:00 for a night.
Its temperature is the highest and lowest, its precipitation the sum and its precipitation probability and gust the
highest. The forecast is FMI's edited one, the same that FMI's own site shows, read every 30 minutes. When FMI cannot
be reached, the last forecast is kept for three hours.

## Lightning

A place that follows lightning has three sensors, from the strikes FMI's lightning location network has seen within
the place's radius over its time window. FMI gives the network's area as 49.7 to 73.1 °N and 2.3 to
35.7 °E.

| Sensor            | State                                                                                       | Attributes                                                           |
| ----------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Nearest lightning | The distance to the nearest strike, in km. Unknown when there is none                       | `time`, `bearing` (degrees from north), `peak_current` (kA), `cloud` |
| Lightning strikes | The number of strikes                                                                       | `ground_strikes`, `cloud_strikes`, `radius_km`, `window_minutes`     |
| Latest lightning  | When the newest strike was. It stays after the strike leaves the window, and over a restart |                                                                      |

The strikes are read every minute, the whole window each time, as strikes reach FMI minutes after they happen and a
late one is picked up by the next read. When FMI cannot be reached, the last strikes are kept for ten minutes before
the sensors become unavailable.

### Lightning strikes on a map

With **A map entity for each strike** on, each of the 100 newest strikes within the radius and the window is a
`geo_location` entity. Its state is the distance from the place, its source is `fmi_open_data`, and its attributes are
the strike's time as `publication_date`, `peak_current` (kA), `cloud` (a cloud strike rather than a ground one),
`multiplicity` (the number of strokes) and `error_km` (the longer axis of the location's error ellipse). The entities
come and go with the strikes and are not kept in the entity registry, so a storm leaves nothing behind. When the
sensors become unavailable, the strikes go from the map too.

Home Assistant's map card shows them with its `geo_location_sources` option:

```yaml
type: map
entities:
  - zone.home
geo_location_sources:
  - fmi_open_data
```

## Warnings

### Warning level

A place with warnings has a sensor for the highest warning level in force now, `none`, `yellow`, `orange` or `red`.

| Attribute                         | Description                                                                  |
| --------------------------------- | ---------------------------------------------------------------------------- |
| `label`                           | The place's name                                                             |
| `language`                        | The language of the warning texts                                            |
| `latitude`, `longitude`, `radius` | The place and the radius in metres                                           |
| `warning_types`                   | The warning types followed                                                   |
| `active_warnings`                 | The number of warnings in force now, the first ones in `warnings`            |
| `warnings`                        | Every warning that concerns the place, in force or coming up, earliest first |

The `warnings` attribute is not kept in history.

Each warning, in `warnings` and in the events below, has these fields:

| Field                     | Description                                                                                              |
| ------------------------- | -------------------------------------------------------------------------------------------------------- |
| `id`                      | FMI's identifier for this version of the warning                                                         |
| `type`                    | The warning type, such as `seaWind` or `seaWaveHeight`                                                   |
| `level`                   | `yellow`, `orange` or `red`                                                                              |
| `event`                   | The warning's name, such as `Tuulivaroitus merelle`                                                      |
| `severity`                | `Moderate`, `Severe` or `Extreme`                                                                        |
| `onset`, `expires`        | When the warning comes into force and when it ends                                                       |
| `headline`, `description` | FMI's texts                                                                                              |
| `impacts`                 | The typical impacts, such as `Mahdollisesti vaarallinen huviveneille.`                                   |
| `probability`             | The probability in percent, when FMI gives one                                                           |
| `areas`                   | The warning's areas that concern the place                                                               |
| `parameters`              | The warning type's values, such as `windIntensity: 14`, `windIntensityUom: m/s` and `windDirection: 180` |

The warning types are wind on land and at sea, thunderstorms on land and at sea, heavy rain, traffic weather,
pedestrian weather, forest fire weather, heat, cold, UV, wave height, sea level and ice accretion.

### Warning events

The place's event entity fires when something happens to a warning that concerns it:

| Event type  | When                                                 |
| ----------- | ---------------------------------------------------- |
| `issued`    | A new warning concerns the place                     |
| `updated`   | A warning's level, validity, texts or values changed |
| `cancelled` | A warning was withdrawn before it expired            |

The event data is the warning, with the fields above. FMI republishes its warnings regularly, and one republished
without changes fires nothing. A warning coming into force or running out changes the level instead, and the
warnings already in force when Home Assistant starts fire nothing.

### Warning map

A warning map has one sensor, whose state is the number of areas with a warning. Its attributes are a
[map feed](https://github.com/jesmak/map-feed-card/blob/main/docs/map-feed-format.md), which
[Map Feed card](https://github.com/jesmak/map-feed-card) draws on Home Assistant's map. The card is installed
separately, and needs version 1.7.0 or newer to know the feed as weather warnings.

<p>
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warning-map-light.png#gh-light-mode-only" width="1010" alt="A map of southern Finland with five regions and three sea areas outlined in yellow, two regions and a sea area in orange and two regions fainter, and beside it the selected region's three warnings with their periods, levels and descriptions">
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warning-map-dark.png#gh-dark-mode-only" width="1010" alt="A map of southern Finland with five regions and three sea areas outlined in yellow, two regions and a sea area in orange and two regions fainter, and beside it the selected region's three warnings with their periods, levels and descriptions">
</p>

```yaml
type: custom:map-feed-card
title: Warnings
entities:
  - sensor.warning_map_warning_areas
```

An item on the map is an area, a municipality, a region or a sea area, and not a warning. FMI warns the same area of
several things over several days, so each area is drawn once, in the colour of the highest level in force there. An
area whose warnings are all still ahead is drawn fainter, in the colour of the highest level coming. Selecting an
area shows its warnings with their periods, levels and FMI's descriptions. The card's list, when it is on, has the
areas by level or by name.

The outlines are simplified to about a kilometre, which is plenty for a map of the country and shows as small gaps
between neighbouring areas when zoomed in close. None of the attributes are kept in history.

## Actions

### `fmi_open_data.get_observations`

One station's observations over a time range, straight from FMI, without a sensor for each value. It returns
the station's name and coordinates and one row per time.

| Field      | Description                                                            | Default                 |
| ---------- | ---------------------------------------------------------------------- | ----------------------- |
| Query      | An FMI observation query, such as `fmi::observations::weather::hourly` |                         |
| Station    | The station's FMISID                                                   |                         |
| Parameters | The query's parameters, such as `TA_PT1H_AVG`                          |                         |
| Start      | The start of the time range                                            | 24 hours before the end |
| End        | The end of the time range                                              | Now                     |
| Step       | Minutes between values                                                 | The query's own         |

FMI limits how long a range one request may cover, differently for each query. It is a week for the 10-minute
observations, a month for the hourly ones and a year for the daily ones. A longer range is refused with FMI's own
reason, which tells the limit. A range with nothing in it returns an empty list.

## Warnings card

<p>
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warnings-storm-light.png#gh-light-mode-only" width="400" alt="Weather warnings on a timeline of Thursday to Saturday, a yellow traffic weather warning and an orange wind warning in force now and a yellow pedestrian weather warning on Friday morning, with a row for each warning and its times under the timeline">
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warnings-storm-dark.png#gh-dark-mode-only" width="400" alt="Weather warnings on a timeline of Thursday to Saturday, a yellow traffic weather warning and an orange wind warning in force now and a yellow pedestrian weather warning on Friday morning, with a row for each warning and its times under the timeline">
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warnings-sea-light.png#gh-light-mode-only" width="400" alt="Sea warnings on a timeline, an orange wind warning for sea areas and a yellow wave height warning in force now and a yellow sea level warning from Friday to Saturday, with a row for each warning">
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warnings-sea-dark.png#gh-dark-mode-only" width="400" alt="Sea warnings on a timeline, an orange wind warning for sea areas and a yellow wave height warning in force now and a yellow sea level warning from Friday to Saturday, with a row for each warning">
</p>

The integration comes with a dashboard card for the warnings of one place, those in force now and those coming up in the
next few days, each on a row of its own in its level's colour. Tapping a row opens the warning's level, FMI's
description of it, its typical impacts and its probability. A timeline above the rows shows when each warning starts
and ends.

The integration serves the card itself and adds it to the dashboards' resources when it starts, so the card is always
the integration's own version. With the resources set in YAML (`resource_mode: yaml`), it can't add or update
itself, and the log says which line to add, change or remove.

### Card options

The card has a visual editor. Add **FMI warnings** from the card picker and choose the place's warning level
sensor. The options can also be written by hand, and `rows`, `height` and `hide_scrollbar` only by hand. In a sections
view the layout tab sets the card's rows. `rows` and `height` are for where there is no layout tab, such as a masonry
or panel view, or a stack or other card the card is inside, even in a sections view.

| Name             | Type    | Description                                                                                                                                               | Default                                   |
| ---------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `type`           | string  | `custom:fmi-warnings-card`                                                                                                                                | required                                  |
| `entity`         | string  | A place's [warning level](#warning-level) sensor                                                                                                          | required                                  |
| `layout`         | string  | `full`, or `line` for a single row ([The line](#the-line))                                                                                                | `full`                                    |
| `title`          | string  | The title, or a space for none. With no title and no icon there is no header                                                                              | Weather warnings                          |
| `icon_mode`      | string  | `auto` is the icon of the most severe warning in force, else of the next to start, or a check mark with none. `custom` is `icon`, and no icon without one | `custom` with an `icon`, otherwise `auto` |
| `icon`           | string  | An icon of your own, such as `mdi:alert-outline`, with `icon_mode: custom`                                                                                |                                           |
| `icon_color`     | boolean | Whether the icon takes the colour of that warning's level, or green with none                                                                             | `true`                                    |
| `show_timeline`  | boolean | The timeline of today and the next two days above the rows                                                                                                | `true`                                    |
| `show_past`      | boolean | The last three warnings that have [ended or were cancelled](#warnings-that-have-ended) in 30 days, under the rows                                         | `true`                                    |
| `list_rows`      | number  | The greatest height of the warnings' list in rows of 64 pixels, past which it scrolls under the timeline, while the card follows its content              | `4`                                       |
| `rows`           | number  | Holds the card to that many rows of a sections view, a row being 64 pixels less the last one's 8. At least 3, or 2 without the timeline                   |                                           |
| `height`         | number  | Holds the card to that many pixels, for a dashboard fitted by the pixel. At least 184, or 120 without the timeline. `rows` wins over it                   |                                           |
| `hide_scrollbar` | boolean | Hides the list's scrollbar. Its edge still fades where there is more                                                                                      | `false`                                   |

### The rows

Each warning has a row with a stripe and an icon in the warning level's colour, the warning's name as FMI gives it, and
when it is in force. The rows go by when each warning starts, the more severe first of two starting at once, so those in
force come first and say they started `now`. Those coming up follow, slightly dimmed, with the weekday and time they
start and end. A time a week or more away shows its date instead of its weekday. A warning that ends is dropped within a
minute, without waiting for the sensor's next update. Tapping a row opens it to show the warning's level and details,
and the chevron at its end turns. One row is open at a time, and an opened row is scrolled into view. On a card held to a
height, the warning opens over the card under its title instead, and closes from its close button or with Escape.

The names and texts are in the language the integration was set up in. The card's own texts, such as `now` and the
weekdays, follow Home Assistant's language, and the times follow the 12- or 24-hour clock chosen in your profile.

### The line

<p>
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warnings-line-light.png#gh-light-mode-only" width="400" alt="The line layout, one row with an orange wind warning, a clock icon saying it is in force now, and a plus icon for two more warnings">
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warnings-line-dark.png#gh-dark-mode-only" width="400" alt="The line layout, one row with an orange wind warning, a clock icon saying it is in force now, and a plus icon for two more warnings">
</p>

`layout: line` is always one row of a sections view, six columns wide at least, with no title, timeline or list. It names
the most severe warning in force, or else the next to start, slightly dimmed, with the card's icon, when it is in force
and how many more warnings there are. With none, it says so, with the latest warning that has ended when
`show_past` is on. Where the time doesn't fit in words it becomes an icon with the start, and on the narrowest card it is
left out. Tapping the line opens its warning in a dialog at the card, closed from its close button, with Escape or by
tapping outside it. `title`, `show_timeline` and `list_rows` are not read, and the editor leaves them out.

### The timeline

Today and the two days after it, a bar for each warning, and a line at the current moment. Warnings with enough time
between them share a lane, and those that overlap or meet get lanes of their own. The bars carry the warning type's icon
and a short name when there is room for it, and the icon alone when there isn't. Tapping a bar opens its warning's row.
A warning further ahead than the timeline reaches is in the rows only.

It can be left out with `show_timeline: false`:

<p>
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warnings-no-timeline-light.png#gh-light-mode-only" width="510" alt="The same three weather warnings as rows under the title, without the timeline">
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warnings-no-timeline-dark.png#gh-dark-mode-only" width="510" alt="The same three weather warnings as rows under the title, without the timeline">
</p>

### No warnings

Most days there are none, and the card says so:

<p>
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warnings-no-warnings-light.png#gh-light-mode-only" width="510" alt="The card with a green check mark and the text No active or upcoming warnings">
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warnings-no-warnings-dark.png#gh-dark-mode-only" width="510" alt="The card with a green check mark and the text No active or upcoming warnings">
</p>

To hide the card instead, use the card's visibility settings in Home Assistant (see
[the example](#the-warnings-on-a-dashboard)).

### Warnings that have ended

Under the rows, dimmed and under a heading of their own, the card shows the last three warnings that have ended or were
cancelled in the last 30 days, with when each ended or, for one that was cancelled, when it would have started. They
open like the other rows. They come from the history of the place's [warning event](#warning-events) entity, which the
card finds on the same device as the sensor, so the event entity must be enabled and kept by the recorder, and they
reach only as far back as the recorder keeps its history. A warning FMI updated several times is shown once, as its last
version. They can be left out with `show_past: false`.

### Sizes

The card fills a section by default and can be made as narrow as three quarters of one. It follows its content, with
the warnings' list up to `list_rows` rows tall, past which the list scrolls under the timeline. On automatic rows in a
sections view it ends on whole rows, so the cards under it stay on the rows, and the room left over is at its end, or in
the list when it scrolls. A row opening or shutting takes the card with it. On a card narrower than 434 px the
timeline's bars show their icons only. A row's time moves under its name whenever the two don't fit side by side, and a
name too long for its line is cut short until the row is opened:

<p>
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warnings-narrow-light.png#gh-light-mode-only" width="250" alt="The three weather warnings on a narrow card, the timeline's bars with icons only, each row's name cut short and its time under it">
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warnings-narrow-dark.png#gh-dark-mode-only" width="250" alt="The three weather warnings on a narrow card, the timeline's bars with icons only, each row's name cut short and its time under it">
</p>

When the card is held to rows, in the layout tab of a sections view or by `rows`, or to a `height`, it is that tall
whatever it shows, and the list has the room left under the title and the timeline. When that room is too little for
all the warnings, the timeline keeps the height of one lane, so overlapping warnings share it. Two lanes are thinner
bars with an icon, more are thin bars without one. The title keeps to one line, cut short with its whole text as a tooltip. The card never gets lower than the title, the
timeline and a warning's first line need, with the rest of a warning that takes more lines scrolling:

<p>
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warnings-held-light.png#gh-light-mode-only" width="510" alt="The three weather warnings on a card held to a lower height, the timeline in place above them, the first row whole and the second fading out at the bottom, where the warnings scroll">
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/warnings-held-dark.png#gh-dark-mode-only" width="510" alt="The three weather warnings on a card held to a lower height, the timeline in place above them, the first row whole and the second fading out at the bottom, where the warnings scroll">
</p>

### Colours

The levels use Home Assistant's amber, orange and red. A theme can change them:

| Variable                      | Default                        |
| ----------------------------- | ------------------------------ |
| `--fmi-warnings-yellow-color` | `var(--amber-color, #ffc107)`  |
| `--fmi-warnings-orange-color` | `var(--orange-color, #ff9800)` |
| `--fmi-warnings-red-color`    | `var(--red-color, #f44336)`    |

## Sea ice card

<p>
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/sea-ice-winters-light.png#gh-light-mode-only" width="400" alt="The sea ice in Oulu, 69 cm measured on 3 March, on a chart of the winter with the port's traffic restrictions from class II to IA under it, and the five earlier winters each on a lane of its own with its thickest ice">
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/sea-ice-winters-dark.png#gh-dark-mode-only" width="400" alt="The sea ice in Oulu, 69 cm measured on 3 March, on a chart of the winter with the port's traffic restrictions from class II to IA under it, and the five earlier winters each on a lane of its own with its thickest ice">
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/sea-ice-this-winter-light.png#gh-light-mode-only" width="400" alt="The same card without the earlier winters and the port, a lower card with only this winter's chart">
<img src="https://raw.githubusercontent.com/jesmak/fmi/main/docs/images/sea-ice-this-winter-dark.png#gh-dark-mode-only" width="400" alt="The same card without the earlier winters and the port, a lower card with only this winter's chart">
</p>

The integration's other dashboard card shows the thickness of the sea ice at one coastal station. This winter's
measurements are points on a chart from November to the middle of May, and the five winters before it are under it on
the same time axis, each with its thickest ice. Pointing at a chart, or moving along it with the arrow keys, shows a
measurement's day, the ice and the snow on it.

The ice is measured by hand about once a week, so the thickness at the top is shown only for two weeks after its
measurement. After that the card says there is no recent measurement, with the latest one and its day under the title.
Until a winter's first measurement, the last winter's line is dotted on the chart in its place, when the earlier winters
are shown.

The card needs a station with the ice thickness among its measurements (see
[Adding measurements](#adding-measurements)). It reads the winters straight from FMI, so they are there from the first
day, however short a time the sensor has existed.

### Port restrictions

With `restriction_entity`, the card also shows the restrictions winter navigation sets on a port's traffic by the ships'
ice class, under the ice on the same time axis, and the one in force or coming up at the bottom of the card. It is the
traffic restriction sensor of a port in [Digitraffic Live](https://github.com/jesmak/digitraffic_live), an integration of
its own. Without it the card has only the ice.

### Sea ice card options

The card has a visual editor with every option. Add **FMI sea ice** from the card picker and choose the station's ice
thickness sensor.

| Name                   | Type    | Description                                                                                               | Default                         |
| ---------------------- | ------- | --------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `type`                 | string  | `custom:fmi-sea-ice-card`                                                                                 | required                        |
| `entity`               | string  | A station's ice thickness sensor                                                                          | required                        |
| `title`                | string  | The title, or a space for none                                                                            | Sea ice                         |
| `icon`                 | string  | The icon, or an empty one (`icon: ""`) for none                                                           | `mdi:snowflake`                 |
| `name`                 | string  | The station's name under the title                                                                        | The name of the sensor's device |
| `restriction_entity`   | string  | A port's traffic restriction sensor of Digitraffic Live ([Port restrictions](#port-restrictions))         |                                 |
| `show_earlier_winters` | boolean | The five winters before this one, and the last winter's dotted line until this winter's first measurement | `true`                          |

The card is a section wide at least, and a wider one has a longer chart. It is always 7 rows of a sections view tall, or 5
without the earlier winters.

## Examples

### The sea level, measured and forecast

The water level at a mareograph with FMI's forecast for the same place, in
[Sensor chart card](https://github.com/jesmak/sensor-chart-card). Add the mareograph's water level and the sea level
forecast from the nearest forecast point as measurements, and give them their units (FMI gives none):
millimetres for the observation and centimetres for the forecast.

```yaml
type: custom:sensor-chart-card
title: Sea level
hours_to_show: 48
unit: cm
entities:
  - entity: sensor.hanko_pikku_kolalahti_wlevn2k_pt1s_instant
    name: Measured
    factor: 0.1
    color: blue
  - entity: sensor.hanko_sealeveln2000
    name: Forecast
    attribute: forecast
    hours_ahead: 36
    color: blue
    dashed: true
```

### The warnings on a dashboard

Every warning that concerns a place, in force now or coming up, with the [warnings card](#warnings-card):

```yaml
type: custom:fmi-warnings-card
entity: sensor.cabin_warning_level
title: Weather warnings
```

The card hidden while no warning is in force. The sensor's state is the highest level in force now, so this hides the
card even when a warning is coming up later:

```yaml
type: custom:fmi-warnings-card
entity: sensor.cabin_warning_level
visibility:
  - condition: state
    entity: sensor.cabin_warning_level
    state_not: none
```

### A notification when a warning is issued

```yaml
triggers:
  - trigger: state
    entity_id: event.cabin_warning
    not_from: unavailable
conditions:
  - condition: state
    entity_id: event.cabin_warning
    attribute: event_type
    state: issued
actions:
  - action: notify.mobile_app_phone
    data:
      title: "{{ trigger.to_state.attributes.headline }}"
      message: "{{ trigger.to_state.attributes.description }}"
```

### The past week's daily precipitation

```yaml
action: fmi_open_data.get_observations
data:
  query: fmi::observations::weather::daily
  station: 101124
  parameters:
    - rrday
  start: "{{ now() - timedelta(days=7) }}"
response_variable: rain
```

## Upgrading from the separate warnings card

The warnings card used to be a repository of its own, FMI warnings card. It now comes with the integration, and the
separate repository has been removed. If you installed it, remove it in the Marketplace,
and check that its resource (`/local/community/fmi-warnings-card/…`) is gone from Settings › Dashboards › Resources. Until
it is, the log warns about it at every start. Your dashboards need no changes, as the card's type stays
`custom:fmi-warnings-card`.

## Upgrading the warnings card from 4.3

A card with `height_mode`, `max_height`, `row_step` or `scroll_indicator` shows an error that names them until they
are removed.

- **`height_mode: max` with `max_height`** becomes `list_rows`, the list's greatest height in rows of 64 pixels. The
  card still follows its content.
- **`height_mode: fixed` with `height`** keeps its `height`, from 184 pixels up, once `height_mode` is removed. Rows in
  the layout tab of a sections view, or `rows` elsewhere, do the same in whole rows, where a row is 64 pixels less the
  last one's 8. A card that had `height: 312` is as tall with `rows: 5`.
- **`row_step`** has nothing in its place. The card ends on whole rows.
- **`scroll_indicator: fade`** becomes `hide_scrollbar: true`. The other two values have nothing in their place, as the
  list now always fades its edge and shows its scrollbar.

A card with no `title` now has the title Weather warnings, and one with no `icon` the icon of the warning that matters
most. The header takes 32 pixels, which can make the card a row taller. To have no header, as before, set `title: " "`
and `icon_mode: custom`. An icon of your own now takes the colour of the warning's level, unless `icon_color` is
`false`.

On automatic rows in a sections view, the room left over at the end of a whole row is now at the card's end instead
of under its title.

## Upgrading from 3.x

Version 4.0.0 is a big change, and the names of all the entities change with it.

**The domain is now `fmi_open_data`** instead of `fmi`, which another integration also uses. After updating, add
**FMI Open Data** once in Settings › Devices & services and choose to move the existing setup. Its sensors and
warnings places move to the new integration, and Home Assistant then asks you to delete the old
`custom_components/fmi` folder, which the update leaves behind.

**Sensors become stations and places.** On the first start, the sensors are merged into stations by the station
they read, and the warnings places into places by their coordinates. Two warnings places at the same point are
merged with all the warning types either followed and the larger radius.

**The names change.** Home Assistant puts a device's name in front of its entities' names, so each measurement is
renamed after what it measures, from FMI's description of the parameter, and the station's name comes in front. A
place keeps the name it had, and its level sensor and event are called the warning level and the warning. Rename
anything you like in Home Assistant afterwards.

**What stays:** entity IDs, and with them history, long-term statistics, dashboards and automations. Disabled
entities stay disabled.

**Units:** FMI's metadata has no unit for some parameters, such as the water level and STUK's air radioactivity.
Give them one in the measurement's settings. Home Assistant may then ask under Developer tools › Statistics what to
do with the statistics recorded without a unit. Keep them under the new unit, as the numbers are the same.

The `query_name` attribute is gone.

## Data

The data comes from FMI's [open data service](https://en.ilmatieteenlaitos.fi/open-data) under the
[Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/) licence, which also covers the
Radiation and Nuclear Safety Authority STUK's radiation data and the air quality data published there. Every
entity credits FMI in its attribution.

- **Measurements** are read from FMI's WFS service every five minutes each, STUK's air radioactivity once an hour.
- **Normals** are read once a year and kept over restarts. FMI's own take a request or two a station, and an average of the
  station's own observations about thirty.
- **The weather forecast** is FMI's edited point forecast, read every 30 minutes a place.
- **Lightning** is FMI's lightning observations over a box around the place's radius, read every minute a place.
- **The warnings** are FMI's [CAP warning feed](https://alerts.fmi.fi/cap/feed/atom_fi-FI.xml), asked for every ten
  minutes, downloaded only when it has changed, and shared by every place and warning map. When the feed can't be
  read, a place's last warnings are kept for up to an hour before its entities become unavailable. A warning map
  becomes unavailable at once.
- **The sea ice card's winters** are read when the card is opened, once an hour while it is open and when its sensor
  changes, one request a winter. A winter that is over is kept until Home Assistant restarts.
- **Adding measurements** reads every station query once over Finland to see which stations report what, a small
  request per query, kept for an hour.

## Translating

The texts are in `custom_components/fmi_open_data/translations/`, one JSON file per language, such as `en.json` and
`fi.json`. To add a language, copy `en.json` to the new language's code and translate the values. FMI's own names of
queries, parameters and warnings come from FMI in English or Finnish.

The cards' texts are in `frontend/src/localize/languages/`, in the same way. The cards find a new file by
themselves and use it when Home Assistant is set to that language. A text left out falls back to English. A file may
name a region, such as `pt-br.json`. It is used for `pt-BR`, falling back to a file for the language alone (`pt.json`),
and then to English.

## Development

Requires Python 3.14.

```
python3.14 -m venv .venv
.venv/bin/pip install -r requirements_test.txt
.venv/bin/pytest
.venv/bin/ruff check .
```

The tests run on made-up data and trimmed real responses from FMI's public stations, without network access.

The cards are in `frontend/` and require Node 22.13 or newer:

```
cd frontend
npm install
npm run check
```

`npm run check` typechecks, lints, checks formatting, runs the tests and builds `fmi-warnings-card.js` and
`fmi-sea-ice-card.js` in `custom_components/fmi_open_data/www/`, which are the files the integration serves and are
committed to the repository. The cards carry the integration's version from `manifest.json`. To have git refuse a commit
whose built cards don't match `frontend/`, run `git config core.hooksPath .githooks` once.

| Path                                                      | What it contains                                                       |
| --------------------------------------------------------- | ---------------------------------------------------------------------- |
| `__init__.py`                                             | Setup                                                                  |
| `config_flow.py`                                          | The language, the options, adding and changing stations, places, maps  |
| `catalogue.py`                                            | What can be measured, and which stations report what                   |
| `structure.py`                                            | Stations and places, their devices, and the move from 3.x's subentries |
| `migration.py`                                            | The move from the old `fmi` domain                                     |
| `session.py`                                              | FMI's WFS service                                                      |
| `query_coordinator.py`                                    | Reading a measurement, and noticing stale data                         |
| `weather_coordinator.py`                                  | The point forecast, and its days and halves                            |
| `warning_coordinator.py`, `cap.py`                        | The warning feed and the warnings for a place                          |
| `warning_map.py`                                          | The warning areas of the country as a map feed                         |
| `sensor.py`, `binary_sensor.py`, `event.py`, `weather.py` | The entities                                                           |
| `services.py`                                             | The `get_observations` action                                          |
| `sea_ice.py`                                              | The winters of ice for the sea ice card                                |
| `diagnostics.py`                                          | The diagnostics download, with places left out                         |
| `card.py`, `www/`                                         | Serving the cards and adding them to the dashboards' resources         |
| `translations/<language>.json`                            | Home Assistant UI texts                                                |
| `frontend/`                                               | The cards' source, tests and build                                     |

## Contributing

Pull requests are welcome. Open them against the `dev` branch, where the work for the next release is collected.
`main` holds the latest release and moves only when a new one is made, so this README always describes the released
version.

## Support

Hey dude! Help me out for a couple of :beers: or a :coffee:!

<a href="https://www.buymeacoffee.com/jesmak"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-black.png" height="40" alt="Buy me a coffee"></a>

## License

MIT. The data is FMI's, under CC BY 4.0.

[releases-shield]: https://img.shields.io/github/release/jesmak/fmi.svg?style=for-the-badge
[release-date-shield]: https://img.shields.io/github/release-date/jesmak/fmi?style=for-the-badge
[releases]: https://github.com/jesmak/fmi/releases
[downloads-shield]: https://img.shields.io/github/downloads/jesmak/fmi/total.svg?style=for-the-badge
[marketplace-shield]: https://img.shields.io/badge/Marketplace-Default-green.svg?style=for-the-badge
[marketplace]: https://my.home-assistant.io/redirect/marketplace_repository/?owner=jesmak&repository=fmi&category=integration
[license-shield]: https://img.shields.io/github/license/jesmak/fmi.svg?style=for-the-badge
