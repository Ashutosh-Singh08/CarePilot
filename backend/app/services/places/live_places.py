from __future__ import annotations

import asyncio
import math
import time
from typing import Any
from urllib.parse import quote_plus

import httpx

USER_AGENT = "CarePilot-Healthcare-Navigator/1.0 (https://localhost:3000)"
NOMINATIM_BASE = "https://nominatim.openstreetmap.org"
OVERPASS_URLS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]

# Simple in-memory cache: key -> (expires_at, data)
_CACHE: dict[str, tuple[float, Any]] = {}
CACHE_TTL_SECONDS = 300  # 5 minutes

GOVT_NAME_HINTS = (
    "govt",
    "government",
    "primary health",
    "phc",
    "chc",
    "district hospital",
    "civil hospital",
    "general hospital",
    "aiims",
    "esic",
    "esi hospital",
    "municipal",
    "sarkari",
    "medical college",
    "bbmp",
    "taluk hospital",
)


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _bbox_for_radius(lat: float, lon: float, radius_km: float) -> str:
    """Return Nominatim viewbox string: left,top,right,bottom (lon_min,lat_max,lon_max,lat_min)."""
    lat_delta = radius_km / 111.0
    lon_scale = max(0.2, abs(math.cos(math.radians(lat))))
    lon_delta = radius_km / (111.0 * lon_scale)
    left = lon - lon_delta
    right = lon + lon_delta
    top = lat + lat_delta
    bottom = lat - lat_delta
    return f"{left:.5f},{top:.5f},{right:.5f},{bottom:.5f}"


def _cache_get(key: str) -> Any | None:
    entry = _CACHE.get(key)
    if not entry:
        return None
    expires_at, data = entry
    if time.time() > expires_at:
        _CACHE.pop(key, None)
        return None
    return data


def _cache_set(key: str, data: Any) -> None:
    if len(_CACHE) > 200:
        _CACHE.clear()
    _CACHE[key] = (time.time() + CACHE_TTL_SECONDS, data)


async def geocode_location(query: str) -> dict[str, Any] | None:
    q = (query or "").strip()
    if not q:
        return None

    cache_key = f"geo:{q.lower()}"
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached

    async with httpx.AsyncClient(timeout=12.0, headers={"User-Agent": USER_AGENT}) as client:
        resp = await client.get(
            f"{NOMINATIM_BASE}/search",
            params={"format": "json", "limit": 1, "q": q, "addressdetails": 1},
        )
        resp.raise_for_status()
        items = resp.json()
        if not items:
            return None
        top = items[0]
        result = {
            "lat": float(top["lat"]),
            "lon": float(top["lon"]),
            "display_name": top.get("display_name", q),
        }
        _cache_set(cache_key, result)
        return result


async def reverse_geocode(lat: float, lon: float) -> str:
    cache_key = f"rev:{round(lat, 3)}:{round(lon, 3)}"
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached

    try:
        async with httpx.AsyncClient(timeout=8.0, headers={"User-Agent": USER_AGENT}) as client:
            resp = await client.get(
                f"{NOMINATIM_BASE}/reverse",
                params={"format": "json", "lat": lat, "lon": lon},
            )
            resp.raise_for_status()
            data = resp.json()
            addr = data.get("address", {})
            parts = [
                addr.get("suburb") or addr.get("neighbourhood") or addr.get("quarter"),
                addr.get("city") or addr.get("town") or addr.get("county") or addr.get("state_district"),
                addr.get("state"),
            ]
            label = ", ".join([p for p in parts if p]) or data.get("display_name") or f"{lat:.4f}, {lon:.4f}"
            _cache_set(cache_key, label)
            return label
    except Exception:
        return f"{lat:.4f}, {lon:.4f}"


def _build_address(tags: dict[str, Any]) -> str:
    if tags.get("addr:full"):
        return str(tags["addr:full"])
    parts = [
        tags.get("addr:housenumber") or tags.get("house_number"),
        tags.get("addr:street") or tags.get("road"),
        tags.get("addr:suburb") or tags.get("suburb") or tags.get("neighbourhood"),
        tags.get("addr:city") or tags.get("city") or tags.get("town") or tags.get("state_district"),
        tags.get("addr:postcode") or tags.get("postcode"),
    ]
    return ", ".join([str(p).strip() for p in parts if p and str(p).strip()])


def _is_government_facility(name: str, tags: dict[str, Any]) -> bool:
    op_type = str(tags.get("operator:type") or tags.get("ownership") or "").lower()
    if any(k in op_type for k in ("government", "public", "municipal", "state")):
        return True
    op_name = str(tags.get("operator") or "").lower()
    combined = f"{name} {op_name}".lower()
    return any(hint in combined for hint in GOVT_NAME_HINTS)


def _make_facility(
    *,
    fid: str,
    name: str,
    amenity: str,
    lat: float,
    lon: float,
    origin_lat: float,
    origin_lon: float,
    address: str,
    tags: dict[str, Any],
) -> dict[str, Any]:
    distance_km = round(_haversine_km(origin_lat, origin_lon, lat, lon), 2)
    is_govt = _is_government_facility(name, tags)
    has_emergency = str(tags.get("emergency") or "").lower() in ("yes", "true", "24/7")
    phone = tags.get("phone") or tags.get("contact:phone") or tags.get("contact:mobile") or None
    website = tags.get("website") or tags.get("contact:website") or None
    opening_hours = tags.get("opening_hours") or None
    specialties_raw = str(tags.get("healthcare:speciality") or tags.get("speciality") or "")
    specialties = [s.strip().replace("_", " ").title() for s in specialties_raw.split(";") if s.strip()]

    price_status = "subsidized_govt" if is_govt else "not_published"
    price_label = (
        "Govt / subsidized OPD (confirm fee at counter)"
        if is_govt
        else "OPD fee not published — call clinic to confirm"
    )
    maps_query = quote_plus(f"{name}, {address}" if address else f"{lat},{lon}")

    return {
        "id": fid,
        "name": name,
        "facility_type": amenity,
        "is_government": is_govt,
        "has_emergency": has_emergency,
        "operator": tags.get("operator") or None,
        "address": address or f"Near {lat:.4f}, {lon:.4f}",
        "distance_km": distance_km,
        "lat": lat,
        "lon": lon,
        "phone": str(phone) if phone else None,
        "website": str(website) if website else None,
        "opening_hours": str(opening_hours) if opening_hours else None,
        "specialties": specialties,
        "price_status": price_status,
        "price_label": price_label,
        "consultation_fee_paise": None,
        "maps_url": f"https://www.google.com/maps/search/?api=1&query={maps_query}",
        "source": "OpenStreetMap",
    }


async def _fetch_via_nominatim(
    lat: float,
    lon: float,
    radius_km: float,
) -> list[dict[str, Any]]:
    viewbox = _bbox_for_radius(lat, lon, radius_km)
    results: list[dict[str, Any]] = []

    async with httpx.AsyncClient(timeout=12.0, headers={"User-Agent": USER_AGENT}) as client:
        for idx, query_term in enumerate(("hospital", "clinic")):
            if idx > 0:
                await asyncio.sleep(0.25)
            try:
                resp = await client.get(
                    f"{NOMINATIM_BASE}/search",
                    params={
                        "format": "json",
                        "q": query_term,
                        "viewbox": viewbox,
                        "bounded": 1,
                        "limit": 35,
                        "extratags": 1,
                        "addressdetails": 1,
                    },
                )
                resp.raise_for_status()
                items = resp.json()
            except Exception:
                continue

            if not isinstance(items, list):
                continue

            for item in items:
                name = (item.get("name") or "").strip()
                if not name:
                    display = (item.get("display_name") or "").strip()
                    name = display.split(",")[0].strip() if display else ""
                if not name:
                    continue

                item_lat = float(item["lat"])
                item_lon = float(item["lon"])
                dist = _haversine_km(lat, lon, item_lat, item_lon)
                if dist > radius_km * 1.15:
                    continue

                addr_dict = item.get("address") or {}
                extratags = item.get("extratags") or {}
                merged_tags = {**addr_dict, **extratags}
                address = _build_address(merged_tags) or (item.get("display_name") or "")
                amenity = str(item.get("type") or query_term).lower()
                if amenity not in ("hospital", "clinic", "doctors"):
                    amenity = query_term

                results.append(
                    _make_facility(
                        fid=f"osm-{item.get('osm_type', 'node')}-{item.get('osm_id')}",
                        name=name,
                        amenity=amenity,
                        lat=item_lat,
                        lon=item_lon,
                        origin_lat=lat,
                        origin_lon=lon,
                        address=address,
                        tags=merged_tags,
                    )
                )

    return results


async def _fetch_via_overpass(
    lat: float,
    lon: float,
    radius_km: float,
) -> list[dict[str, Any]]:
    radius_m = int(radius_km * 1000)
    overpass_query = f"""
    [out:json][timeout:10];
    (
      node["amenity"~"^(hospital|clinic|doctors)$"](around:{radius_m},{lat},{lon});
      way["amenity"~"^(hospital|clinic|doctors)$"](around:{radius_m},{lat},{lon});
    );
    out center 60;
    """
    elements: list[dict[str, Any]] = []
    async with httpx.AsyncClient(timeout=12.0, headers={"User-Agent": USER_AGENT}) as client:
        for url in OVERPASS_URLS:
            try:
                resp = await client.post(url, data={"data": overpass_query})
                resp.raise_for_status()
                ctype = (resp.headers.get("content-type") or "").lower()
                if "json" not in ctype and not resp.text.lstrip().startswith("{"):
                    continue
                payload = resp.json()
                elements = payload.get("elements") or []
                if elements:
                    break
            except Exception:
                continue

    results: list[dict[str, Any]] = []
    for el in elements:
        tags = el.get("tags") or {}
        name = (tags.get("name") or tags.get("name:en") or "").strip()
        if not name:
            continue
        el_lat = el.get("lat") or (el.get("center") or {}).get("lat")
        el_lon = el.get("lon") or (el.get("center") or {}).get("lon")
        if el_lat is None or el_lon is None:
            continue
        results.append(
            _make_facility(
                fid=f"osm-{el.get('type', 'node')}-{el.get('id')}",
                name=name,
                amenity=str(tags.get("amenity") or "hospital").lower(),
                lat=float(el_lat),
                lon=float(el_lon),
                origin_lat=lat,
                origin_lon=lon,
                address=_build_address(tags),
                tags=tags,
            )
        )
    return results


async def fetch_nearby_hospitals(
    lat: float,
    lon: float,
    radius_km: float = 5.0,
    limit: int = 30,
) -> list[dict[str, Any]]:
    clamped_radius_km = max(1.0, min(15.0, float(radius_km)))
    cache_key = f"nearby:{round(lat, 3)}:{round(lon, 3)}:{round(clamped_radius_km, 1)}"
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached[:limit]

    # Primary: Nominatim bounded search (fast, reliable JSON without Overpass 502s)
    facilities = await _fetch_via_nominatim(lat, lon, clamped_radius_km)

    # Fallback: Overpass API if Nominatim returned no results
    if not facilities:
        facilities = await _fetch_via_overpass(lat, lon, clamped_radius_km)

    seen: set[str] = set()
    deduped: list[dict[str, Any]] = []
    for item in facilities:
        key = f"{item['name'].lower()}|{round(item['lat'], 3)}|{round(item['lon'], 3)}"
        if key in seen:
            continue
        seen.add(key)
        deduped.append(item)

    deduped.sort(key=lambda x: x["distance_km"])
    _cache_set(cache_key, deduped)
    return deduped[:limit]
