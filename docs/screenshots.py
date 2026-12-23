"""Writes docs/screenshots.json, the plan for the README's screenshots (see hass-screenshots).

A wet and windy afternoon in late September, with made-up data shaped like real FMI data. Run it after changing the
data, then shoot the images: python3 docs/screenshots.py && npm run shoot -- <this repo> in hass-screenshots.
"""

import json
import math
import random
from datetime import UTC, datetime, timedelta, timezone
from itertools import pairwise
from pathlib import Path

random.seed(20260924)
LOCAL = timezone(timedelta(hours=3))
CLOCK = datetime(2026, 9, 24, 14, 0, tzinfo=LOCAL)
NOW = CLOCK.astimezone(UTC)
ATTR = "Data provided by Finnish Meteorological Institute (FMI)"


def iso(t: datetime) -> str:
    return t.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%S+00:00")


def hours(days: float) -> list[datetime]:
    """Hour starts from days ago up to the last full hour."""
    count = int(days * 24)
    return [NOW - timedelta(hours=h) for h in range(count, 0, -1)]


def smooth_noise(n: int, step: float, keep: float = 0.85) -> list[float]:
    """Red noise: each value leans on the one before it."""
    value, out = 0.0, []
    for _ in range(n):
        value = value * keep + random.gauss(0, step)
        out.append(value)
    return out


def local_hour(t: datetime) -> int:
    return t.astimezone(LOCAL).hour


def days_ago(t: datetime) -> float:
    return (NOW - t).total_seconds() / 86400


# --- Rain: which days it rained over the last month, in mm. Today's 6.2 mm so far.
RAIN_DAYS = {
    29: 3.1,
    27: 0.4,
    26: 11.8,
    25: 2.2,
    21: 0.6,
    20: 7.4,
    19: 1.0,
    15: 0.2,
    12: 4.6,
    11: 14.3,
    10: 1.8,
    6: 0.8,
    5: 3.5,
    2: 0.3,
    1: 2.4,
}
TODAY_RAIN = 6.2
RAIN_RATE = 1.4


def rain_statistics() -> list[list]:
    """A daily total that resets at midnight, as hourly rows."""
    rows = []
    for t in hours(31):
        local = t.astimezone(LOCAL)
        day_index = (CLOCK.date() - local.date()).days
        if day_index == 0:
            # Rain since 10 this morning.
            fraction = max(0.0, min(1.0, (local.hour - 9) / 4))
            total = round(TODAY_RAIN * fraction, 1)
        else:
            amount = RAIN_DAYS.get(day_index, 0.0)
            start_hour = 6 + (day_index * 7) % 12
            fraction = max(0.0, min(1.0, (local.hour + 1 - start_hour) / 5))
            total = round(amount * fraction, 1)
        rows.append([iso(t), total])
    return rows


def rained_on(t: datetime) -> bool:
    local = t.astimezone(LOCAL)
    day_index = (CLOCK.date() - local.date()).days
    if day_index == 0:
        return local.hour >= 10
    amount = RAIN_DAYS.get(day_index, 0.0)
    start_hour = 6 + (day_index * 7) % 12
    return amount > 1 and start_hour <= local.hour < start_hour + 5


# --- Air quality: low most of the time, a dusty spell and a smoky one, washed clean by today's rain.
def particles(base: float, episodes: dict[float, float], noise: float) -> list[list]:
    stamps = hours(30)
    wobble = smooth_noise(len(stamps), noise)
    rows = []
    for t, w in zip(stamps, wobble, strict=True):
        traffic = 1 + 0.5 * math.exp(-((local_hour(t) - 8) ** 2) / 4) + 0.4 * math.exp(-((local_hour(t) - 17) ** 2) / 5)
        episode = sum(peak * math.exp(-((days_ago(t) - day) ** 2) / 0.6) for day, peak in episodes.items())
        value = base * traffic + episode + w
        if rained_on(t):
            value *= 0.45
        rows.append([iso(t), round(max(0.3, value), 1)])
    return rows


def dose_rate() -> list[list]:
    stamps = hours(30)
    wobble = smooth_noise(len(stamps), 0.0015, 0.7)
    rows = []
    for t, w in zip(stamps, wobble, strict=True):
        # Rain brings radon's daughters down, and the dose rate rises for a few hours.
        value = 0.108 + w + (0.012 if rained_on(t) else 0)
        rows.append([iso(t), round(value, 3)])
    return rows


# --- UV at Helsinki Kumpula: the sun a little lower every day, and dimmer still on the rainy ones.
KUMPULA = math.radians(60.2)


def uv_index() -> list[list]:
    clouds = {day: 0.4 if day == 0 or RAIN_DAYS.get(day, 0) > 1 else random.uniform(0.7, 1.0) for day in range(32)}
    rows = []
    for t in hours(31):
        local = t.astimezone(LOCAL)
        declination = math.radians(23.44) * math.sin(2 * math.pi * (284 + local.timetuple().tm_yday) / 365)
        # The middle of the hour, from the solar noon in Helsinki at about 10.20 UTC.
        hour_angle = math.radians(15 * (t.hour + 0.5 - 10.33))
        elevation = math.sin(KUMPULA) * math.sin(declination) + math.cos(KUMPULA) * math.cos(declination) * math.cos(hour_angle)
        clear_sky = 11 * max(0.0, elevation) ** 2.4
        rows.append([iso(t), round(clear_sky * clouds[(CLOCK.date() - local.date()).days], 1)])
    return rows


# --- The sea: a summer of water temperatures, with an upwelling at Hanko in mid-August.
def sea_temperature(peak: float, end: float, lag: float, upwelling: float = 0.0) -> list[list]:
    stamps = hours(90)
    wobble = smooth_noise(len(stamps), 0.03, 0.99)
    rows = []
    for t, w in zip(stamps, wobble, strict=True):
        d = 90 - days_ago(t)  # days since late June
        season = end + (peak - end) * math.exp(-(((d - 32 - lag) / 38) ** 2)) if d > 32 + lag else 15.2 + (peak - 15.2) * (d / (32 + lag))
        dip = upwelling * math.exp(-(((d - 51) / 3.5) ** 2))
        daily = 0.15 * math.sin((local_hour(t) - 9) / 24 * 2 * math.pi)
        rows.append([iso(t), round(season - dip + daily + w, 1)])
    return rows


def wave_height(calm: float, storm: float) -> list[list]:
    stamps = hours(7)
    wobble = smooth_noise(len(stamps), 0.05, 0.9)
    rows = []
    for t, w in zip(stamps, wobble, strict=True):
        d = days_ago(t)
        swell = calm * (1 + 0.6 * math.sin(d * 1.7)) + storm * math.exp(-((d - 0) ** 2) / 0.25)
        rows.append([iso(t), round(max(0.2, swell + w), 1)])
    return rows


def sea_level() -> tuple[list[list], list[dict]]:
    """Measured in mm for the past two days, and FMI's forecast in cm from six hours back to two days ahead."""

    def level(d: float) -> float:
        # The south-westerly pushes water in, peaking tonight, then a slow seiche.
        return 6 + 4 * math.sin(d * 2.4) + 38 * math.exp(-((d + 0.4) ** 2) / 0.35) - 8 * math.exp(-((d + 1.6) ** 2) / 0.3)

    stamps = hours(2)
    wobble = smooth_noise(len(stamps), 0.7, 0.8)
    measured = [[iso(t), round((level(days_ago(t)) + w) * 10)] for t, w in zip(stamps, wobble, strict=True)]
    forecast = []
    for h in range(-6, 49):
        t = NOW + timedelta(hours=h)
        forecast.append({"time": iso(t), "value": round(level(-h / 24) + 1.5, 1)})
    return measured, forecast


# --- The weather: rain and a strong south-westerly today, clearing towards the weekend.
DAILY = [
    ("rainy", 12.1, 8.4, 9.8, 100, 9.6),
    ("pouring", 10.4, 7.2, 14.6, 95, 11.2),
    ("cloudy", 9.8, 4.9, 0.6, 40, 5.1),
    ("partlycloudy", 11.3, 2.8, 0.0, 10, 3.4),
    ("sunny", 12.7, 1.9, 0.0, 5, 2.8),
]


def daily_forecast() -> list[dict]:
    day0 = CLOCK.replace(hour=0)
    return [
        {
            "datetime": (day0 + timedelta(days=d)).isoformat(),
            "condition": c,
            "temperature": hi,
            "templow": lo,
            "precipitation": p,
            "precipitation_probability": pp,
            "wind_speed": ws,
            "wind_bearing": 225,
        }
        for d, (c, hi, lo, p, pp, ws) in enumerate(DAILY)
    ]


def hourly_forecast() -> list[dict]:
    out = []
    for h in range(1, 25):
        t = CLOCK + timedelta(hours=h)
        hour = t.hour
        rain = 1.6 if h < 8 else (0.4 if h < 12 else 0.0)
        condition = "pouring" if 3 <= h <= 5 else "rainy" if rain else ("cloudy" if hour < 22 or hour > 5 else "night")
        out.append(
            {
                "datetime": t.isoformat(),
                "condition": condition,
                "temperature": round(11.2 - 2.6 * math.sin(min(h, 14) / 14 * math.pi / 2) + (0.8 if hour >= 9 else 0), 1),
                "precipitation": rain,
                "wind_speed": round(9.4 - h * 0.25, 1),
                "wind_bearing": 225,
            }
        )
    return out


def warning(
    identifier, kind, level, event, onset, expires, headline, description, impacts, parameters, areas=("Pirkanmaa",), probability=None
):
    return {
        "id": f"urn:oid:fi.fmi.warning.2.1.{identifier}",
        "type": kind,
        "level": level,
        "event": event,
        "severity": {"yellow": "Moderate", "orange": "Severe", "red": "Extreme"}[level],
        "onset": onset,
        "expires": expires,
        "headline": headline,
        "description": description,
        "impacts": impacts,
        "probability": probability,
        "areas": list(areas),
        "parameters": parameters,
    }


WARNINGS = [
    warning(
        "20260924.1102",
        "wind",
        "yellow",
        "Wind warning for land areas",
        "2026-09-24T12:00:00+03:00",
        "2026-09-25T03:00:00+03:00",
        "Yellow wind warning for land areas: Pirkanmaa, Thu 12.00 - Fri 3.00",
        "South-westerly gusts of up to 20 m/s.",
        "Falling trees may cause power cuts and disrupt traffic.",
        {"windIntensity": 20, "windIntensityUom": "m/s", "windDirection": 225},
    ),
    warning(
        "20260924.1131",
        "trafficWeather",
        "yellow",
        "Traffic weather warning",
        "2026-09-25T06:00:00+03:00",
        "2026-09-25T12:00:00+03:00",
        "Yellow traffic weather warning: Pirkanmaa, Fri 6.00 - 12.00",
        "Heavy rain and standing water make driving conditions poor.",
        "Driving conditions may be difficult. Allow more time for the journey.",
        {},
    ),
]

# The warnings card's own screenshots: a stormy day inland and at sea, and a place with none.
CARD_WARNINGS = {
    "Lahti": [
        warning(
            "20260924.0815",
            "trafficWeather",
            "yellow",
            "Traffic weather warning",
            "2026-09-24T09:00:00+03:00",
            "2026-09-24T21:00:00+03:00",
            "Yellow traffic weather warning: Päijät-Häme, Thu 9.00 - 21.00",
            "Driving conditions are poor because of heavy rain and strong wind.",
            "Standing water may make roads slippery.",
            {},
            areas=("Päijät-Häme",),
        ),
        warning(
            "20260924.1104",
            "wind",
            "orange",
            "Wind warning for land areas",
            "2026-09-24T12:00:00+03:00",
            "2026-09-25T03:00:00+03:00",
            "Orange wind warning for land areas: Päijät-Häme, Thu 12.00 - Fri 3.00",
            "South-westerly gusts of 20–25 m/s.",
            "Trees may fall. Power cuts are likely.",
            {"windIntensity": 25, "windIntensityUom": "m/s", "windDirection": 225},
            areas=("Päijät-Häme",),
            probability=60,
        ),
        warning(
            "20260924.1140",
            "pedestrianSafety",
            "yellow",
            "Pedestrian weather warning",
            "2026-09-25T06:00:00+03:00",
            "2026-09-25T12:00:00+03:00",
            "Yellow pedestrian weather warning: Päijät-Häme, Fri 6.00 - 12.00",
            "Wet leaves make pavements very slippery in places.",
            "Falls are more likely than usual.",
            {},
            areas=("Päijät-Häme",),
        ),
    ],
    "Pori": [
        warning(
            "20260924.0532",
            "seaWind",
            "orange",
            "Wind warning for sea areas",
            "2026-09-24T06:00:00+03:00",
            "2026-09-25T15:00:00+03:00",
            "Orange wind warning for sea areas: The Bothnian Sea, Thu 6.00 - Fri 15.00",
            "Storm warning: south-westerly wind 25 m/s.",
            "Dangerous for all vessels.",
            {"windIntensity": 25, "windIntensityUom": "m/s", "windDirection": 225},
            areas=("Southern Bothnian Sea",),
            probability=80,
        ),
        warning(
            "20260924.0547",
            "seaWaveHeight",
            "yellow",
            "Wave height warning",
            "2026-09-24T09:00:00+03:00",
            "2026-09-25T18:00:00+03:00",
            "Yellow wave height warning: The Bothnian Sea, Thu 9.00 - Fri 18.00",
            "Significant wave height up to 5 metres.",
            "Dangerous for small vessels.",
            {},
            areas=("Southern Bothnian Sea",),
        ),
        warning(
            "20260924.0603",
            "seaWaterHeight",
            "yellow",
            "Sea level warning",
            "2026-09-25T00:00:00+03:00",
            "2026-09-26T06:00:00+03:00",
            "Yellow sea level warning: Pori, Fri 0.00 - Sat 6.00",
            "The sea level rises to 80–100 cm above the mean.",
            "Low-lying shores may flood.",
            {},
            areas=("Pori",),
        ),
    ],
    "Turku": [],
}
CARD_TYPES = {
    "Lahti": ["wind", "thunderstorm", "rain", "trafficWeather", "pedestrianSafety"],
    "Pori": ["seaWind", "seaThunderstorm", "seaWaveHeight", "seaWaterHeight", "seaIcing"],
    "Turku": ["wind", "thunderstorm", "rain"],
}


def card_place(label: str) -> dict:
    """A warnings place that only the card's own shots show."""
    warnings = CARD_WARNINGS[label]
    now = [w for w in warnings if w["onset"] <= CLOCK.isoformat() < w["expires"]]
    levels = ["none", "yellow", "orange", "red"]
    return {
        "state": max((w["level"] for w in now), key=levels.index, default="none"),
        "attributes": {
            "friendly_name": f"{label} Warning level",
            "device_class": "enum",
            "options": levels,
            "attribution": ATTR,
            "icon": "mdi:alert",
            "label": label,
            "language": "eng",
            "warning_types": CARD_TYPES[label],
            "active_warnings": len(now),
            "warnings": warnings,
        },
    }


def card_shot(name: str, width: int, place: str, **options) -> dict:
    return {
        "name": f"warnings-{name}",
        "width": width,
        "card": {"type": "custom:fmi-warnings-card", "entity": f"sensor.{place.lower()}_warning_level", **options},
    }


# The warning map: FMI's outlines of thirteen regions and sea areas (docs/warning_areas.json, simplified as the
# integration does), with made-up warnings that agree with the places' above.
MAP_COLORS = {"yellow": "#f2c200", "orange": "#ef6c00", "red": "#d32f2f"}
THU, FRI, SAT = "2026-09-24T", "2026-09-25T", "2026-09-26T"
WIND = ("Wind warning for land areas", THU + "12:00", FRI + "03:00")
TRAFFIC = ("Traffic weather warning", FRI + "06:00", FRI + "12:00", "Heavy rain and standing water make driving conditions poor.")
SEA_WIND = ("Wind warning for sea areas", THU + "06:00", FRI + "15:00")
YELLOW_WIND = ("yellow", *WIND, "South-westerly gusts of up to 20 m/s.")
ORANGE_WIND = ("orange", *WIND, "South-westerly gusts of 20–25 m/s.")
YELLOW_SEA_WIND = ("yellow", *SEA_WIND, "Gale warning: south-westerly wind 18 m/s.")
MAP_WARNINGS = {
    "FI-11": [YELLOW_WIND, ("yellow", *TRAFFIC)],
    "FI-16": [
        (
            "yellow",
            "Traffic weather warning",
            THU + "09:00",
            THU + "21:00",
            "Driving conditions are poor because of heavy rain and strong wind.",
        ),
        ORANGE_WIND,
        ("yellow", "Pedestrian weather warning", FRI + "06:00", FRI + "12:00", "Wet leaves make pavements very slippery in places."),
    ],
    "FI-06": [ORANGE_WIND],
    "FI-17": [YELLOW_WIND],
    "FI-08": [YELLOW_WIND],
    "FI-04": [YELLOW_WIND],
    "FI-02": [YELLOW_WIND],
    "FI-03": [("yellow", *TRAFFIC)],
    "FI-12": [("yellow", *TRAFFIC)],
    "B3S": [
        ("orange", *SEA_WIND, "Storm warning: south-westerly wind 25 m/s."),
        ("yellow", "Wave height warning", THU + "09:00", FRI + "18:00", "Significant wave height up to 5 metres."),
    ],
    "B3N": [YELLOW_SEA_WIND],
    "B4E": [YELLOW_SEA_WIND],
    "B5W": [YELLOW_SEA_WIND],
}


def map_moment(time: str) -> str:
    return datetime.fromisoformat(time).strftime("%a %H:%M")


def map_area(code: str, area: dict) -> dict:
    """An area as the integration writes it: coloured by its highest level in force, or coming when none is."""
    levels = ["yellow", "orange", "red"]
    clock = CLOCK.strftime("%Y-%m-%dT%H:%M")
    warnings = sorted(MAP_WARNINGS[code], key=lambda w: w[2])
    in_force = [w for w in warnings if w[2] <= clock]
    top = max(in_force or warnings, key=lambda w: levels.index(w[0]))
    level, event, onset, expires, _ = top
    status = f"in force until {map_moment(expires)}" if in_force else f"starts {map_moment(onset)}"
    properties = {
        "name": area["name"],
        "kind": "weather.warning",
        "subtitle": ", ".join(dict.fromkeys(w[1] for w in [top, *warnings])),
        "color": MAP_COLORS[level],
        "list": {"text": f"{event} · {status}", "value": level.capitalize()},
        "details": [
            {
                "label": w[1],
                "value": f"{map_moment(w[2])}–{map_moment(w[3])[4:]}"
                if w[2][:10] == w[3][:10]
                else f"{map_moment(w[2])} – {map_moment(w[3])}",
                "tag": {"text": w[0].capitalize(), "tone": "item" if w is top else "neutral"},
            }
            for w in warnings
        ],
        "notices": list(dict.fromkeys(w[4] for w in warnings if w[4])),
        "level": level,
        "level_rank": levels.index(level) + 1,
        "active": bool(in_force),
        "link": {"url": "https://en.ilmatieteenlaitos.fi/warnings", "label": "Warnings on ilmatieteenlaitos.fi"},
    }
    if not in_force:
        properties["opacity"] = 0.45
    return {
        "type": "Feature",
        "id": f"area:{code}",
        "geometry": {"type": "MultiPolygon", "coordinates": [[ring] for ring in area["rings"]]},
        "properties": properties,
    }


def warning_map() -> dict:
    areas = json.loads(Path(__file__).with_name("warning_areas.json").read_text(encoding="utf-8"))

    def extent(area: dict) -> float:
        points = [point for ring in area["rings"] for point in ring]
        return (max(p[0] for p in points) - min(p[0] for p in points)) * (max(p[1] for p in points) - min(p[1] for p in points))

    largest_first = sorted(areas.items(), key=lambda item: -extent(item[1]))
    return {
        "state": str(len(areas)),
        "attributes": {
            "friendly_name": "Warning map Warning areas",
            "icon": "mdi:map-marker-alert",
            "attribution": f"{ATTR}, CC BY 4.0",
            "map_feed_version": 1,
            "feed_type": "weather",
            "updated": CLOCK.isoformat(),
            "legend": [{"color": color, "label": level.capitalize()} for level, color in MAP_COLORS.items()],
            "list": {
                "sort": [
                    {"key": "level", "label": "Warning level", "property": "level_rank", "order": "desc"},
                    {"key": "name", "label": "Area", "property": "name"},
                ],
                "default": "level",
                "count": "areas",
                "count_one": "area",
            },
            "geojson": {"type": "FeatureCollection", "features": [map_area(code, area) for code, area in largest_first]},
        },
    }


WARNING_MAP = "sensor.warning_map_warning_areas"

AIR_LIMITS = {
    "pm25": [(11, "Satisfactory"), (26, "Fair"), (51, "Poor"), (75, "Very poor")],
    "pm10": [(21, "Satisfactory"), (51, "Fair"), (101, "Poor"), (200, "Very poor")],
}


def chart(title: str, icon: str, hours_to_show: int, entities: list[dict], **options) -> dict:
    return {
        "type": "custom:sensor-chart-card",
        "title": title,
        "icon": icon,
        "hours_to_show": hours_to_show,
        "entities": entities,
        **options,
    }


def daily_chart(title: str, icon: str, entity: str, highest: str, limits: list[dict], base_name: str, **options) -> dict:
    """A month of each day's highest value, coloured by the limits, with the day's mean as a faint line."""
    return chart(
        title,
        icon,
        720,
        [{"entity": entity, "name": highest, "statistic": "max"}, {"entity": entity, "name": "Mean", "faint": True}],
        color_by_limits=True,
        base_name=base_name,
        limits=limits,
        soft_min=0,
        **options,
    )


def air_chart(title: str, entity: str, limits: list[tuple[int, str]], soft_max: int) -> dict:
    named = [{"value": value, "name": name} for value, name in limits]
    return daily_chart(title, "mdi:blur", entity, "Highest hour", named, "Good", decimals=1, soft_max=soft_max)


# A winter day for the sea ice card, and made-up winters of ice before it, by the day and the ice's and the snow's centimetres.
ICE_CLOCK = "2026-03-05T14:00:00+02:00"
ICE = {
    2025: "12-08 6 0, 12-15 11 2, 12-22 17 4, 12-29 22 6, 01-05 29 5, 01-12 36 9, 01-19 41 12, 01-26 47 10, 02-02 52 14, 02-10 58 17, "
    "02-17 61 15, 02-24 66 18, 03-03 69 16",
    2024: "12-27 5 0, 01-07 9 3, 01-15 14 5, 01-27 12 2, 02-05 19 6, 02-14 26 8, 02-24 31 7, 03-06 34 4, 03-17 30 0, 03-28 22 0",
    2023: "11-24 7 1, 12-04 16 4, 12-14 24 8, 12-27 35 11, 01-08 48 14, 01-19 57 18, 02-01 64 21, 02-13 71 19, 02-26 76 22, 03-11 79 15, "
    "03-24 77 8, 04-08 66 0, 04-19 48 0",
    2022: "12-12 8 2, 12-22 15 5, 01-03 21 7, 01-16 20 3, 01-28 28 6, "
    "02-09 37 9, 02-21 43 12, 03-05 49 13, 03-18 52 9, 04-01 46 1, 04-12 33 0",
    2021: "12-05 9 2, 12-15 19 5, 12-28 28 9, 01-10 37 8, 01-24 44 12, "
    "02-07 53 16, 02-20 59 18, 03-06 63 17, 03-20 61 9, 04-04 52 2, 04-16 38 0",
    2020: "01-11 7 2, 01-21 16 5, 02-01 27 9, 02-13 38 12, 02-24 44 10, 03-08 47 6, 03-21 42 1, 04-02 29 0",
}
RESTRICTIONS = [("2025-12-19", "II 2000"), ("2026-01-09", "I 2000"), ("2026-01-24", "IB 2000"), ("2026-02-14", "IA 2000"), (None, None)]


def ice_winter(winter: int) -> dict:
    rows = [row.split() for row in ICE[winter].split(", ")]
    return {
        "winter": winter,
        "measurements": [
            {"time": f"{winter + (day < '08')}-{day}T08:00:00+00:00", "ice": float(ice), "snow": float(snow)} for day, ice, snow in rows
        ],
    }


def ice_shot(name: str, **options) -> dict:
    return {
        "name": f"sea-ice-{name}",
        "width": 500,
        "clock": ICE_CLOCK,
        "card": {"type": "custom:fmi-sea-ice-card", "entity": "sensor.oulu_ice_thickness", **options},
    }


def main():
    sea_measured, sea_forecast = sea_level()
    pm25 = particles(2.4, {9.3: 17.0, 21.5: 7.0}, 0.3)
    pm10 = particles(5.0, {9.3: 22.0, 16.0: 38.0, 21.5: 9.0}, 0.5)
    dose = dose_rate()
    temps = {
        "sensor.northern_baltic_water_temperature": sea_temperature(18.4, 13.9, 4),
        "sensor.hanko_water_temperature": sea_temperature(19.6, 12.8, 0, upwelling=5.2),
        "sensor.gulf_of_finland_water_temperature": sea_temperature(18.6, 13.5, 8),
        "sensor.helsinki_water_temperature": sea_temperature(19.9, 13.1, 2),
    }
    waves = {
        "sensor.northern_baltic_wave_height": wave_height(0.9, 1.6),
        "sensor.gulf_of_finland_wave_height": wave_height(0.6, 1.0),
    }
    rain = rain_statistics()
    uv = uv_index()

    def measurement(name: str, value, unit: str, **attributes) -> dict:
        return {
            "state": str(value),
            "attributes": {
                "friendly_name": name,
                "unit_of_measurement": unit,
                "state_class": "measurement",
                "attribution": ATTR,
                **attributes,
            },
        }

    states = {
        "sensor.tampere_warning_level": {
            "state": "yellow",
            "attributes": {
                "friendly_name": "Tampere Warning level",
                "device_class": "enum",
                "options": ["none", "yellow", "orange", "red"],
                "attribution": ATTR,
                "icon": "mdi:alert",
                "label": "Tampere",
                "language": "eng",
                "latitude": 61.4978,
                "longitude": 23.761,
                "radius": 1000,
                "warning_types": ["wind", "thunderstorm", "rain", "trafficWeather", "pedestrianSafety"],
                "active_warnings": 1,
                "warnings": WARNINGS,
            },
        },
        "sensor.tampere_harmala_precipitation_today": measurement(
            "Tampere Härmälä Precipitation today", TODAY_RAIN, "mm", device_class="precipitation"
        ),
        "sensor.tampere_harmala_precipitation_intensity": measurement(
            "Tampere Härmälä Precipitation intensity", RAIN_RATE, "mm/h", device_class="precipitation_intensity"
        ),
        "sensor.tampere_air_quality_index": measurement("Tampere Air quality index", 1, ""),
        "sensor.tampere_pm2_5": measurement("Tampere PM2.5", pm25[-1][1], "µg/m³"),
        "sensor.tampere_pm10": measurement("Tampere PM10", pm10[-1][1], "µg/m³"),
        "sensor.tampere_dose_rate": measurement("Tampere Dose rate", dose[-1][1], "µSv/h"),
        "sensor.helsinki_kumpula_ultraviolet_irradiance": measurement("Helsinki Kumpula Ultraviolet irradiance", uv[-1][1], "index"),
        "sensor.hanko_water_level": measurement("Hanko Water level", sea_measured[-1][1], "mm"),
        "sensor.hanko_sea_level_forecast": measurement(
            "Hanko Sea level forecast", sea_forecast[6]["value"], "cm", forecast=sea_forecast, forecast_hours=48, forecast_past_hours=6
        ),
        **{entity: measurement(entity, rows[-1][1], "°C", device_class="temperature") for entity, rows in temps.items()},
        **{entity: measurement(entity, rows[-1][1], "m") for entity, rows in waves.items()},
    }
    units = {
        "sensor.tampere_harmala_precipitation_today": "mm",
        "sensor.tampere_pm2_5": "µg/m³",
        "sensor.tampere_pm10": "µg/m³",
        "sensor.tampere_dose_rate": "µSv/h",
        "sensor.helsinki_kumpula_ultraviolet_irradiance": "index",
        "sensor.hanko_water_level": "mm",
        **{entity: "°C" for entity in temps},
        **{entity: "m" for entity in waves},
    }
    series = {
        "sensor.tampere_harmala_precipitation_today": rain,
        "sensor.tampere_pm2_5": pm25,
        "sensor.tampere_pm10": pm10,
        "sensor.tampere_dose_rate": dose,
        "sensor.helsinki_kumpula_ultraviolet_irradiance": uv,
        "sensor.hanko_water_level": [[t, v] for t, v in [(row[0], row[1]) for row in sea_measured]],
        **temps,
        **waves,
    }
    statistics = {entity: {"unit": units[entity], "mean": rows} for entity, rows in series.items()}

    gauge = {
        "type": "custom:gauge-card-pro",
        "entity": "sensor.tampere_air_quality_index",
        "header": "Air quality, Tampere",
        "needle": True,
        "min": 0,
        "max": 5.5,
        "round": "small",
        "value_texts": {
            "primary": {
                "value": "{{ ['Unknown', 'Good', 'Satisfactory', 'Fair', 'Poor', 'Very poor']"
                "[states('sensor.tampere_air_quality_index') | int(0)] }}"
            },
            "secondary": {"value": "Air quality index"},
        },
        "segments": [
            {"from": 0, "color": "#009AC7"},
            {"from": 0.5, "color": "#43a047"},
            {"from": 1.5, "color": "#ffdd3a"},
            {"from": 2.5, "color": "#ffa600"},
            {"from": 3.5, "color": "#db4437"},
            {"from": 4.5, "color": "#6400e4"},
        ],
    }
    sections = [
        {
            "type": "grid",
            "cards": [
                {"type": "heading", "heading": "Tampere", "icon": "mdi:weather-pouring"},
                {
                    "type": "weather-forecast",
                    "entity": "weather.tampere",
                    "forecast_type": "daily",
                    "show_current": True,
                    "show_forecast": True,
                },
                {
                    "type": "weather-forecast",
                    "entity": "weather.tampere",
                    "forecast_type": "hourly",
                    "show_current": False,
                    "show_forecast": True,
                },
                {"type": "custom:fmi-warnings-card", "entity": "sensor.tampere_warning_level", "title": "Weather warnings"},
                {
                    "type": "custom:compact-rain-gauge-card",
                    "entity": "sensor.tampere_harmala_precipitation_today",
                    "hourly_rate_entity": "sensor.tampere_harmala_precipitation_intensity",
                    "max_level": 20,
                    "show_yesterday": True,
                    "show_week": True,
                    "show_month": True,
                    "show_daily_chart": True,
                    "grid_options": {"columns": 12, "rows": "auto"},
                },
                {"type": "custom:map-feed-card", "title": "Warnings in Finland", "entities": [WARNING_MAP]},
            ],
        },
        {
            "type": "grid",
            "cards": [
                {"type": "heading", "heading": "Air", "icon": "mdi:weather-windy"},
                gauge,
                air_chart("PM2.5", "sensor.tampere_pm2_5", AIR_LIMITS["pm25"], 30),
                air_chart("PM10", "sensor.tampere_pm10", AIR_LIMITS["pm10"], 60),
                daily_chart(
                    "Dose rate",
                    "mdi:radioactive",
                    "sensor.tampere_dose_rate",
                    "Highest",
                    [{"value": 0.4, "name": "Elevated", "color": "orange"}, {"value": 1, "name": "Significant anomaly", "color": "red"}],
                    "Normal",
                    decimals=2,
                    soft_max=0.5,
                ),
            ],
        },
        {
            "type": "grid",
            "cards": [
                {"type": "heading", "heading": "Sea", "icon": "mdi:waves"},
                # The plan's statistics are hourly, and two days would be drawn from the 5-minute ones.
                chart(
                    "Sea level, Hanko",
                    "mdi:waves",
                    48,
                    [
                        {"entity": "sensor.hanko_water_level", "name": "Measured", "factor": 0.1, "color": "blue"},
                        {
                            "entity": "sensor.hanko_sea_level_forecast",
                            "name": "Forecast",
                            "attribute": "forecast",
                            "hours_back": 5,
                            "hours_ahead": 48,
                            "color": "blue",
                            "dashed": True,
                        },
                    ],
                    period="hour",
                    unit="cm",
                    decimals=0,
                ),
                chart(
                    "Water temperature",
                    "mdi:thermometer-water",
                    2160,
                    [
                        {"entity": "sensor.northern_baltic_water_temperature", "name": "Northern Baltic", "statistic": "max"},
                        {"entity": "sensor.hanko_water_temperature", "name": "Hanko", "statistic": "max"},
                        {"entity": "sensor.gulf_of_finland_water_temperature", "name": "Gulf of Finland", "statistic": "max"},
                        {"entity": "sensor.helsinki_water_temperature", "name": "Helsinki", "statistic": "max"},
                    ],
                    layout="values",
                    decimals=1,
                    chart_rows=3,
                ),
                chart(
                    "Wave height",
                    "mdi:waves",
                    168,
                    [
                        {"entity": "sensor.northern_baltic_wave_height", "name": "Northern Baltic", "color": "blue"},
                        {"entity": "sensor.gulf_of_finland_wave_height", "name": "Gulf of Finland", "color": "orange"},
                    ],
                    layout="values",
                    decimals=1,
                    soft_min=0,
                    chart_rows=3,
                ),
                {"type": "heading", "heading": "Sun", "icon": "mdi:weather-sunny"},
                {
                    "type": "custom:compact-uv-index-card",
                    "entity": "sensor.helsinki_kumpula_ultraviolet_irradiance",
                    "show_yesterday": True,
                    "show_week": True,
                    "show_month": True,
                    "show_daily_chart": True,
                    "grid_options": {"columns": 12, "rows": "auto"},
                },
            ],
        },
    ]
    states |= {f"sensor.{label.lower()}_warning_level": card_place(label) for label in CARD_WARNINGS}
    states[WARNING_MAP] = warning_map()
    states["sensor.oulu_ice_thickness"] = {
        "state": "69",
        "attributes": {
            "unit_of_measurement": "cm",
            "attribution": ATTR,
            "query_id": "fmi::observations::seaice::manual::timevaluepair",
            "parameter": "ICE_PT1S_INSTANT",
        },
    }
    states["sensor.port_of_oulu_traffic_restriction"] = {
        "state": "restricted",
        "attributes": {
            "restrictions": [
                {
                    "start": f"{start}T22:00:00+00:00",
                    "end": end and f"{end}T22:00:00+00:00",
                    "restriction": restriction,
                }
                for (start, restriction), (end, _) in pairwise(RESTRICTIONS)
            ]
        },
    }
    plan = {
        "resources": [
            "https://github.com/benjamin-dcs/gauge-card-pro/releases/download/v2.5.0/gauge-card-pro.js",
            "../../hass-cards/compact-rain-gauge-card/dist/compact-rain-gauge-card.js",
            "../../hass-cards/compact-uv-index-card/dist/compact-uv-index-card.js",
            "../../hass-cards/map-feed-card/dist/map-feed-card.js",
            "../../hass-cards/sensor-chart-card/dist/sensor-chart-card.js",
            "custom_components/fmi_open_data/www/fmi-warnings-card.js",
            "custom_components/fmi_open_data/www/fmi-sea-ice-card.js",
        ],
        "clock": CLOCK.isoformat(),
        "translations": {"fmi_open_data": "custom_components/fmi_open_data/translations"},
        "config": {
            "template": [
                {
                    "weather": [
                        {
                            "name": "Tampere",
                            "unique_id": "tampere_weather",
                            "condition_template": "rainy",
                            "temperature_template": "{{ 11.2 }}",
                            "apparent_temperature_template": "{{ 7.4 }}",
                            "humidity_template": "{{ 94 }}",
                            "pressure_template": "{{ 996 }}",
                            "wind_speed_template": "{{ 9.4 }}",
                            "wind_gust_speed_template": "{{ 18.2 }}",
                            "wind_bearing_template": "{{ 225 }}",
                            "temperature_unit": "°C",
                            "pressure_unit": "hPa",
                            "wind_speed_unit": "m/s",
                            "precipitation_unit": "mm",
                            "attribution_template": ATTR,
                            "forecast_daily_template": "{{ " + json.dumps(daily_forecast()) + " }}",
                            "forecast_hourly_template": "{{ " + json.dumps(hourly_forecast()) + " }}",
                        }
                    ]
                }
            ]
        },
        "entities": {
            "sensor.tampere_warning_level": {"platform": "fmi_open_data", "translation_key": "warning_level"},
            "sensor.oulu_ice_thickness": {"platform": "fmi_open_data", "device_id": "oulu"},
            "sensor.port_of_oulu_traffic_restriction": {
                "platform": "digitraffic_live",
                "translation_key": "port_restriction",
                "device_id": "port_of_oulu",
            },
        },
        "devices": {"oulu": {"name": "Oulu"}, "port_of_oulu": {"name": "Port of Oulu"}},
        "commands": {
            "fmi_open_data/sea_ice": [
                {"with": {"earlier_winters": 5}, "result": {"winters": [ice_winter(winter) for winter in ICE]}},
                {"with": {"earlier_winters": 0}, "result": {"winters": [ice_winter(2025)]}},
            ]
        },
        "states": states,
        "statistics": statistics,
        "shots": [
            {"name": "dashboard", "width": 1280, "view": {"type": "sections", "max_columns": 3, "sections": sections}},
            card_shot("storm", 500, "Lahti", title="Weather warnings"),
            card_shot("sea", 500, "Pori", title="Sea warnings"),
            card_shot("no-warnings", 500, "Turku", title="Weather warnings"),
            card_shot("no-timeline", 500, "Lahti", show_timeline=False),
            card_shot("held", 500, "Lahti", title="Weather warnings", rows=3),
            card_shot("narrow", 240, "Lahti"),
            card_shot("line", 400, "Lahti", layout="line"),
            ice_shot("winters", restriction_entity="sensor.port_of_oulu_traffic_restriction"),
            ice_shot("this-winter", show_earlier_winters=False),
            {
                "name": "warning-map",
                "width": 1000,
                "row": "Päijät-Häme",
                "card": {
                    "type": "custom:map-feed-card",
                    "title": "Warnings in Finland",
                    "list": True,
                    "map_height": 480,
                    "entities": [WARNING_MAP],
                },
            },
        ],
    }
    Path(__file__).with_name("screenshots.json").write_text(json.dumps(plan, indent=4, ensure_ascii=False) + "\n", encoding="utf-8")
    print(sum(len(s["mean"]) for s in statistics.values()), "rows of statistics")


if __name__ == "__main__":
    main()
