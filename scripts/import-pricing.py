#!/usr/bin/env python3
"""
Regenerate the centralized 2027 pricing data from the owner's workbook.

Source of truth : "Price List" sheet, cached formula values only.
Never invents a price. A cell that Excel cached as text (e.g. "On request")
is emitted as `null` plus an explicit status flag - never as 0 and never as a
monetary string.

Usage
-----
    npm run prices:import              # regenerate lib/pricing-2027.generated.ts
    npm run prices:verify              # fail if the committed file drifted
    python scripts/import-pricing.py --workbook "C:/path/to/book.xlsx"

The workbook is only ever opened read-only; it is never written back.
"""

from __future__ import annotations

import argparse
import datetime as dt
import re
import sys
from pathlib import Path

try:
    import openpyxl
except ImportError:  # pragma: no cover
    sys.exit("openpyxl is required: python -m pip install openpyxl")

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_WORKBOOK = (
    Path.home()
    / "Downloads"
    / ("Bahari Asili Safaris " + "\u2013" + " Full Price List 2027.xlsx")
)
OUT_DATA = ROOT / "lib" / "pricing-2027.generated.ts"
OUT_REPORT = ROOT / "docs" / "pricing-2027-reconciliation.md"

SAFARI_SHEET = "Price List"
SAFARI_ROWS = range(12, 57)      # K01..K30, T01..T05, Z01..Z02, U01..U06, R01..R02
EXCURSION_ROWS = range(60, 77)   # E01..E17
TRANSFER_ROWS = range(80, 85)    # TR1..TR5
JKIA_ROW = 85

EXPECTED_SAFARIS = 45
EXPECTED_EXCURSIONS = 17
EXPECTED_TRANSFERS = 5


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------
def num(value):
    """Return a cached numeric value, or None when the cell is text/blank."""
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        f = float(value)
        if f != f or f in (float("inf"), float("-inf")):
            return None
        return int(round(f))
    return None


def text(value):
    if value is None:
        return None
    s = str(value).replace("\u21d2", "=>").strip()
    return s or None


def ts_number(value):
    return "null" if value is None else str(value)


def ts_string(value):
    if value is None:
        return "null"
    escaped = value.replace("\\", "\\\\").replace("'", "\\'")
    return "'" + escaped + "'"


def slug_from_url(url):
    if not url:
        return None
    path = url.split("bahariasilisafaris.co.ke", 1)[-1]
    path = path.split("?", 1)[0].split("#", 1)[0].rstrip("/")
    if "/safaris/" in path:
        return path.split("/safaris/", 1)[1] or None
    return None


def normalise_title(value):
    if not value:
        return ""
    s = value.lower()
    s = s.replace("\u2013", " ").replace("\u2014", " ").replace("\u2019", "'")
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


# --------------------------------------------------------------------------
# site catalogue (for matching + reconciliation)
# --------------------------------------------------------------------------
CATALOGUE_FILES = [
    ROOT / "lib" / "tours-data.ts",
    ROOT / "lib" / "safari-catalogue-additions.ts",
    ROOT / "lib" / "regional-safaris.ts",
]


def extract_catalogue_entries(paths):
    """Pull id/name pairs out of the TypeScript catalogue literals."""
    entries = []
    for path in paths:
        if not path.exists():
            continue
        source = path.read_text(encoding="utf-8")
        for match in re.finditer(r"id:\s*(['\"])([^'\"]+)\1", source):
            tail = source[match.end(): match.end() + 400]
            name_match = re.search(r"name:\s*(['\"])(.+?)\1", tail)
            if name_match:
                entries.append(
                    {
                        "id": match.group(2),
                        "name": name_match.group(2),
                        "file": path.name,
                    }
                )
    return entries


def descriptive_slugs():
    """Legacy catalogue ids are published under a descriptive route slug."""
    path = ROOT / "lib" / "safari-slugs.ts"
    mapping = {}
    if path.exists():
        for match in re.finditer(r"^\s*'?([a-z0-9-]+)'?:\s*'([a-z0-9-]+)'", path.read_text(encoding="utf-8"), re.M):
            mapping[match.group(1)] = match.group(2)
    return mapping


# --------------------------------------------------------------------------
# note keys (localized in lib/pricing-i18n.ts)
# --------------------------------------------------------------------------
def note_keys_for(code, country, mode):
    mode_l = (mode or "").lower()
    if country == "Kenya":
        if code in {f"K{i:02d}" for i in range(16, 27)}:
            return ["flightsIncluded"]
        if code in {"K27", "K28", "K29", "K30"} or "land-only from nairobi" in mode_l:
            return ["landOnlyNairobi"]
        return ["roadFromWatamu"]
    if country == "Tanzania":
        return ["landOnlyArusha"]
    if country == "Zanzibar":
        return ["stoneTown"]
    if country == "Uganda":
        if code == "U03":
            return ["landOnlyUganda", "gorillaPermit"]
        if code == "U04":
            return ["landOnlyUganda", "gorillaPermitAndCanoe"]
        return ["landOnlyEntebbe"]
    if country == "Rwanda":
        return ["landOnlyKigali"]
    return []


# --------------------------------------------------------------------------
# extraction
# --------------------------------------------------------------------------
def read_workbook(workbook_path: Path):
    wb = openpyxl.load_workbook(workbook_path, data_only=True)
    price = wb[SAFARI_SHEET]
    inputs = wb["Safari Inputs"]
    rates = wb["Rates & Fees"]

    warnings: list[str] = []

    # --- supporting inputs, keyed by code -----------------------------------
    input_rows = {}
    for row in range(7, inputs.max_row + 1):
        code = text(inputs.cell(row=row, column=2).value)
        if not code or not re.fullmatch(r"[A-Z]\d{2}", code):
            continue
        input_rows[code] = {
            "name": text(inputs.cell(row=row, column=3).value),
            "days": num(inputs.cell(row=row, column=4).value),
            "country": text(inputs.cell(row=row, column=6).value),
            "mode": text(inputs.cell(row=row, column=7).value),
            "url": text(inputs.cell(row=row, column=43).value),
        }

    # --- safaris ------------------------------------------------------------
    safaris = []
    for row in SAFARI_ROWS:
        code = text(price.cell(row=row, column=2).value)
        if not code:
            continue
        if not re.fullmatch(r"[A-Z]\d{2}", code):
            continue
        name = text(price.cell(row=row, column=3).value)
        days = num(price.cell(row=row, column=4).value)
        country = text(price.cell(row=row, column=5).value)
        low = [num(price.cell(row=row, column=c).value) for c in (6, 7, 8)]
        high = [num(price.cell(row=row, column=c).value) for c in (9, 10, 11)]
        support = input_rows.get(code, {})
        route_slug = slug_from_url(support.get("url"))

        resident_cell = price.cell(row=row, column=14).value
        citizen_cell = price.cell(row=row, column=15).value
        resident = num(resident_cell)
        citizen = num(citizen_cell)
        on_request = isinstance(resident_cell, str) or isinstance(citizen_cell, str)

        record = {
            "code": code,
            "name": name,
            "days": days if days is not None else support.get("days"),
            "country": country or support.get("country"),
            "routeSlug": route_slug,
            "mode": support.get("mode"),
            "low": low,
            "high": high,
            "singleSupplementHigh": num(price.cell(row=row, column=12).value),
            "eurPerPersonHigh4": num(price.cell(row=row, column=13).value),
            "residentKesHigh4": resident,
            "citizenKesHigh4": citizen,
            "residentOnRequest": on_request,
            "noteKeys": note_keys_for(code, country or support.get("country"), support.get("mode")),
        }
        if not route_slug:
            warnings.append(f"{code}: no website URL in 'Safari Inputs' (column AQ).")
        for label, value in zip(
            ["low2", "low4", "low6", "high2", "high4", "high6"], low + high
        ):
            if value is None:
                warnings.append(f"{code}: missing numeric price for {label}.")
        if resident is None and not on_request:
            warnings.append(f"{code}: resident KES price is blank (not 'On request').")
        if citizen is None and not on_request:
            warnings.append(f"{code}: citizen KES price is blank (not 'On request').")
        safaris.append(record)

    # --- excursions ---------------------------------------------------------
    site_excursions = [
        e
        for e in extract_catalogue_entries([ROOT / "lib" / "tours-data.ts"])
        if e["id"]
        not in {
            "experience", "inside", "nala", "simba-timon", "zazu", "twiga", "rafiki",
            "tumbili", "tembo", "sarabi", "mufasa",
        }
    ]
    by_title = {}
    for entry in site_excursions:
        by_title.setdefault(normalise_title(entry["name"]), entry)
        cleaned = normalise_title(entry["name"].replace("Real Africa", ""))
        by_title.setdefault(cleaned, entry)

    excursions = []
    for row in EXCURSION_ROWS:
        code = text(price.cell(row=row, column=2).value)
        if not code or not code.startswith("E"):
            continue
        name = text(price.cell(row=row, column=3).value)
        target = by_title.get(normalise_title(name))
        if target is None:
            warnings.append(f"{code}: no matching website excursion for '{name}'.")
        excursions.append(
            {
                "code": code,
                "name": name,
                "duration": text(price.cell(row=row, column=4).value),
                "id": target["id"] if target else None,
                "siteName": target["name"] if target else None,
                "p2": num(price.cell(row=row, column=6).value),
                "p4": num(price.cell(row=row, column=7).value),
                "p6": num(price.cell(row=row, column=8).value),
                "eur4": num(price.cell(row=row, column=9).value),
                "residentKes4": num(price.cell(row=row, column=10).value),
                "citizenKes4": num(price.cell(row=row, column=11).value),
            }
        )

    # --- transfers ----------------------------------------------------------
    transfers = []
    for row in TRANSFER_ROWS:
        code = text(price.cell(row=row, column=2).value)
        if not code or not code.startswith("TR"):
            continue
        transfers.append(
            {
                "code": code,
                "route": text(price.cell(row=row, column=3).value),
                "saloonUsd": num(price.cell(row=row, column=6).value),
                "saloonKes": num(price.cell(row=row, column=7).value),
                "minivanUsd": num(price.cell(row=row, column=8).value),
                "minivanKes": num(price.cell(row=row, column=9).value),
                "landCruiserUsd": num(price.cell(row=row, column=10).value),
                "landCruiserKes": num(price.cell(row=row, column=11).value),
                "returnMinivanKes": num(price.cell(row=row, column=12).value),
            }
        )

    jkia = {
        "code": "JKIA",
        "label": text(price.cell(row=JKIA_ROW, column=3).value),
        "perPerson2Guests": num(price.cell(row=JKIA_ROW, column=6).value),
        "perPerson4Guests": num(price.cell(row=JKIA_ROW, column=8).value),
    }

    settings = {
        "kesPerUsd": float(rates.cell(row=6, column=3).value)
        if isinstance(rates.cell(row=6, column=3).value, (int, float))
        else None,
        "eurPerUsd": float(rates.cell(row=7, column=3).value)
        if isinstance(rates.cell(row=7, column=3).value, (int, float))
        else None,
        "childRate": float(rates.cell(row=15, column=3).value)
        if isinstance(rates.cell(row=15, column=3).value, (int, float))
        else None,
    }

    return {
        "safaris": safaris,
        "excursions": excursions,
        "transfers": transfers,
        "jkia": jkia,
        "settings": settings,
        "warnings": warnings,
    }


# --------------------------------------------------------------------------
# rendering
# --------------------------------------------------------------------------
def season_block(name, values):
    return (
        f"    {name}: {{ p2: {ts_number(values[0])}, p4: {ts_number(values[1])}, "
        f"p6: {ts_number(values[2])} }},\n"
    )


def render(data) -> str:
    s = data["settings"]
    lines: list[str] = []
    add = lines.append

    add("/**")
    add(" * AUTO-GENERATED FILE - DO NOT EDIT BY HAND.")
    add(" *")
    add(" * Source : \"Bahari Asili Safaris \u2013 Full Price List 2027.xlsx\" (draft)")
    add(" * Sheet  : Price List  (cached formula values, data_only=True)")
    add(" * Script : scripts/import-pricing.py")
    add(" * Command: npm run prices:import")
    add(" *")
    add(" * Every value below is read from the workbook. Cells that Excel cached as")
    add(" * text (\"On request\") become null + an explicit status flag. Nothing is")
    add(" * estimated, back-filled or defaulted to zero.")
    add(" */")
    add("")
    add("export interface SeasonPrices {")
    add("  p2: number | null;")
    add("  p4: number | null;")
    add("  p6: number | null;")
    add("}")
    add("")
    add("export interface SafariPriceRecord {")
    add("  code: string;")
    add("  name: string;")
    add("  days: number | null;")
    add("  country: string | null;")
    add("  routeSlug: string | null;")
    add("  low: SeasonPrices;")
    add("  high: SeasonPrices;")
    add("  singleSupplementHigh: number | null;")
    add("  eurPerPersonHigh4: number | null;")
    add("  residentKesHigh4: number | null;")
    add("  citizenKesHigh4: number | null;")
    add("  residentOnRequest: boolean;")
    add("  noteKeys: string[];")
    add("}")
    add("")
    add("export interface ExcursionPriceRecord {")
    add("  code: string;")
    add("  name: string;")
    add("  duration: string | null;")
    add("  id: string | null;")
    add("  siteName: string | null;")
    add("  p2: number | null;")
    add("  p4: number | null;")
    add("  p6: number | null;")
    add("  eur4: number | null;")
    add("  residentKes4: number | null;")
    add("  citizenKes4: number | null;")
    add("}")
    add("")
    add("export interface TransferPriceRecord {")
    add("  code: string;")
    add("  route: string | null;")
    add("  saloonUsd: number | null;")
    add("  saloonKes: number | null;")
    add("  minivanUsd: number | null;")
    add("  minivanKes: number | null;")
    add("  landCruiserUsd: number | null;")
    add("  landCruiserKes: number | null;")
    add("  returnMinivanKes: number | null;")
    add("}")
    add("")
    add("export interface JkiaFlyDriveRecord {")
    add("  code: string;")
    add("  label: string | null;")
    add("  perPerson2Guests: number | null;")
    add("  perPerson4Guests: number | null;")
    add("}")
    add("")
    add("export const PRICING_SOURCE = {")
    add("  workbook: 'Bahari Asili Safaris \u2013 Full Price List 2027.xlsx',")
    add("  sheet: 'Price List',")
    add("  year: 2027,")
    add(f"  generatedAt: '{dt.date.today().isoformat()}',")
    add(f"  kesPerUsd: {s['kesPerUsd'] if s['kesPerUsd'] is not None else 'null'},")
    add(f"  eurPerUsd: {s['eurPerUsd'] if s['eurPerUsd'] is not None else 'null'},")
    add(f"  childRate: {s['childRate'] if s['childRate'] is not None else 'null'},")
    add("} as const;")
    add("")
    add("export const SAFARI_PRICES: SafariPriceRecord[] = [")

    for r in data["safaris"]:
        add("  {")
        add(f"    code: {ts_string(r['code'])},")
        add(f"    name: {ts_string(r['name'])},")
        add(f"    days: {ts_number(r['days'])},")
        add(f"    country: {ts_string(r['country'])},")
        add(f"    routeSlug: {ts_string(r['routeSlug'])},")
        add(season_block("low", r["low"]).rstrip("\n"))
        add(season_block("high", r["high"]).rstrip("\n"))
        add(f"    singleSupplementHigh: {ts_number(r['singleSupplementHigh'])},")
        add(f"    eurPerPersonHigh4: {ts_number(r['eurPerPersonHigh4'])},")
        add(f"    residentKesHigh4: {ts_number(r['residentKesHigh4'])},")
        add(f"    citizenKesHigh4: {ts_number(r['citizenKesHigh4'])},")
        add(f"    residentOnRequest: {'true' if r['residentOnRequest'] else 'false'},")
        add("    noteKeys: [" + ", ".join(ts_string(n) for n in r["noteKeys"]) + "],")
        add("  },")

    add("];")
    add("")
    add("export const EXCURSION_PRICES: ExcursionPriceRecord[] = [")
    for r in data["excursions"]:
        add("  {")
        add(f"    code: {ts_string(r['code'])},")
        add(f"    name: {ts_string(r['name'])},")
        add(f"    duration: {ts_string(r['duration'])},")
        add(f"    id: {ts_string(r['id'])},")
        add(f"    siteName: {ts_string(r['siteName'])},")
        add(f"    p2: {ts_number(r['p2'])},")
        add(f"    p4: {ts_number(r['p4'])},")
        add(f"    p6: {ts_number(r['p6'])},")
        add(f"    eur4: {ts_number(r['eur4'])},")
        add(f"    residentKes4: {ts_number(r['residentKes4'])},")
        add(f"    citizenKes4: {ts_number(r['citizenKes4'])},")
        add("  },")
    add("];")
    add("")
    add("export const TRANSFER_PRICES: TransferPriceRecord[] = [")
    for r in data["transfers"]:
        add("  {")
        add(f"    code: {ts_string(r['code'])},")
        add(f"    route: {ts_string(r['route'])},")
        add(f"    saloonUsd: {ts_number(r['saloonUsd'])},")
        add(f"    saloonKes: {ts_number(r['saloonKes'])},")
        add(f"    minivanUsd: {ts_number(r['minivanUsd'])},")
        add(f"    minivanKes: {ts_number(r['minivanKes'])},")
        add(f"    landCruiserUsd: {ts_number(r['landCruiserUsd'])},")
        add(f"    landCruiserKes: {ts_number(r['landCruiserKes'])},")
        add(f"    returnMinivanKes: {ts_number(r['returnMinivanKes'])},")
        add("  },")
    add("];")
    add("")
    add("export const JKIA_FLY_DRIVE: JkiaFlyDriveRecord = {")
    add(f"  code: {ts_string(data['jkia']['code'])},")
    add(f"  label: {ts_string(data['jkia']['label'])},")
    add(f"  perPerson2Guests: {ts_number(data['jkia']['perPerson2Guests'])},")
    add(f"  perPerson4Guests: {ts_number(data['jkia']['perPerson4Guests'])},")
    add("};")
    add("")
    return "\n".join(lines)


# --------------------------------------------------------------------------
# reconciliation
# --------------------------------------------------------------------------
def render_report(data, published_slugs, legacy_map) -> str:
    saf = data["safaris"]
    exc = data["excursions"]
    warnings = data["warnings"]

    matched_slugs = {r["routeSlug"] for r in saf if r["routeSlug"]}
    unmatched_excel = sorted(s for s in matched_slugs if s not in published_slugs)
    unmatched_site = sorted(
        s
        for s in published_slugs
        if s not in matched_slugs and s not in legacy_map
    )
    legacy_note = {
        slug: legacy_id for legacy_id, slug in legacy_map.items() if slug in matched_slugs
    }
    dup_codes = sorted({r["code"] for r in saf if [x["code"] for x in saf].count(r["code"]) > 1})
    dup_exc = sorted({r["code"] for r in exc if [x["code"] for x in exc].count(r["code"]) > 1})
    missing_exc_ids = [r for r in exc if not r["id"]]

    out: list[str] = []
    add = out.append
    add("# 2027 Pricing - Reconciliation Report")
    add("")
    add(f"Generated {dt.date.today().isoformat()} by `scripts/import-pricing.py`.")
    add("")
    add("## Counts")
    add("")
    add(f"| Collection | Expected | Extracted | Matched to a page |")
    add("| --- | ---: | ---: | ---: |")
    add(
        f"| Safari packages | {EXPECTED_SAFARIS} | {len(saf)} | "
        f"{sum(1 for r in saf if r['routeSlug'] in published_slugs)} |"
    )
    add(
        f"| Excursions | {EXPECTED_EXCURSIONS} | {len(exc)} | "
        f"{sum(1 for r in exc if r['id'])} |"
    )
    add(f"| Transfers | {EXPECTED_TRANSFERS} | {len(data['transfers'])} | 5 |")
    add(f"| JKIA fly + drive | 1 | 1 | 1 |")
    add("")
    add("## Duplicate codes")
    add("")
    add(f"- Safari duplicates: {', '.join(dup_codes) if dup_codes else 'none'}")
    add(f"- Excursion duplicates: {', '.join(dup_exc) if dup_exc else 'none'}")
    add("")
    add("## Excel records with no website page")
    add("")
    if unmatched_excel:
        for slug in unmatched_excel:
            add(f"- `{slug}`")
    else:
        add("- none")
    add("")
    add("## Website packages with no Excel record")
    add("")
    if unmatched_site:
        for slug in unmatched_site:
            add(f"- `{slug}`")
    else:
        add("- none")
    add("")
    add("## Legacy page ids published under a descriptive slug")
    add("")
    if legacy_note:
        add("These catalogue records keep their historical id (`experience`, `zazu`, ...),")
        add("so the workbook URL is matched through `lib/safari-slugs.ts`:")
        add("")
        for slug, legacy_id in sorted(legacy_note.items()):
            add(f"- `{legacy_id}` -> `/safaris/{slug}`")
    else:
        add("- none")
    add("")
    add("## Excursions without a matched website page")
    add("")
    if missing_exc_ids:
        for r in missing_exc_ids:
            add(f"- `{r['code']}` {r['name']}")
    else:
        add("- none")
    add("")
    add("## Missing / non-numeric prices")
    add("")
    add(
        "Cells cached by Excel as text (\"On request\") are expected for the "
        "Tanzania, Zanzibar, Uganda and Rwanda resident/citizen columns. They are "
        "emitted as `null` with `residentOnRequest: true` and are never rendered as money."
    )
    add("")
    if warnings:
        for w in warnings:
            add(f"- {w}")
    else:
        add("- none")
    add("")
    add("## Spot checks")
    add("")
    add("| Check | Expected | Extracted |")
    add("| --- | ---: | ---: |")
    lookup = {(r["code"]): r for r in saf}
    idx = {"p2": 0, "p4": 1, "p6": 2}
    for code, season, pax, expected in [
        ("K02", "low", "p4", 450),
        ("K02", "high", "p4", 490),
        ("K16", "high", "p4", 2570),
    ]:
        actual = lookup[code][season][idx[pax]]
        add(f"| {code} {season} {pax} | {expected} | {actual} |")
    e01 = next(r for r in exc if r["code"] == "E01")
    add(f"| E01 4 guests | 95 | {e01['p4']} |")
    tr2 = next(r for r in data["transfers"] if r["code"] == "TR2")
    add(f"| TR2 minivan USD | 130 | {tr2['minivanUsd']} |")
    add(f"| TR2 minivan KES | 16500 | {tr2['minivanKes']} |")
    add(f"| JKIA 2 guests | 130 | {data['jkia']['perPerson2Guests']} |")
    add(f"| JKIA 4 guests | 120 | {data['jkia']['perPerson4Guests']} |")
    add("")
    return "\n".join(out) + "\n"


# --------------------------------------------------------------------------
# main
# --------------------------------------------------------------------------
def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--workbook", type=Path, default=DEFAULT_WORKBOOK)
    parser.add_argument(
        "--verify",
        action="store_true",
        help="Fail (exit 1) when the committed generated file differs from the workbook.",
    )
    args = parser.parse_args()

    if not args.workbook.exists():
        print(f"Workbook not found: {args.workbook}", file=sys.stderr)
        return 2

    data = read_workbook(args.workbook)
    rendered = render(data)

    legacy_map = descriptive_slugs()
    core_entries = [
        {"id": "experience", "name": "2-Day Tsavo East Safari"},
        {"id": "inside", "name": "3-Day Tsavo East & Amboseli Safari"},
        {"id": "nala", "name": "3-Day Tsavo East & Taita Hills Safari"},
        {"id": "simba-timon", "name": "4-Day Tsavo & Amboseli Safari"},
        {"id": "zazu", "name": "3-Day Masai Mara Safari"},
        {"id": "twiga", "name": "4-Day Tsavo, Taita Hills & Amboseli Safari"},
        {"id": "rafiki", "name": "5-Day Tsavo, Taita Hills & Amboseli Safari"},
        {"id": "tumbili", "name": "4-Day Masai Mara & Lake Nakuru Safari"},
        {"id": "tembo", "name": "6-Day Grand Kenya Safari"},
        {"id": "sarabi", "name": "7-Day Ultimate Kenya Safari"},
        {"id": "mufasa", "name": "8-Day Complete Kenya Safari"},
    ]
    catalogue = (
        core_entries
        + extract_catalogue_entries(
            [
                ROOT / "lib" / "safari-catalogue-additions.ts",
                ROOT / "lib" / "regional-safaris.ts",
            ]
        )
    )
    published = set()
    for entry in catalogue:
        published.add(entry["id"])
        if entry["id"] in legacy_map:
            published.add(legacy_map[entry["id"]])

    report = render_report(data, published, legacy_map)

    if args.verify:
        current = OUT_DATA.read_text(encoding="utf-8") if OUT_DATA.exists() else ""
        if current.strip() != rendered.strip():
            print("Pricing data is out of date. Run: npm run prices:import", file=sys.stderr)
            return 1
        print("Pricing data matches the workbook.")
        return 0

    OUT_DATA.parent.mkdir(parents=True, exist_ok=True)
    OUT_DATA.write_text(rendered, encoding="utf-8")
    OUT_REPORT.parent.mkdir(parents=True, exist_ok=True)
    OUT_REPORT.write_text(report, encoding="utf-8")

    print(f"Wrote {OUT_DATA.relative_to(ROOT)}")
    print(f"Wrote {OUT_REPORT.relative_to(ROOT)}")
    print(
        f"{len(data['safaris'])} safaris, {len(data['excursions'])} excursions, "
        f"{len(data['transfers'])} transfers, 1 JKIA"
    )
    if data["warnings"]:
        print(f"{len(data['warnings'])} warnings - see the reconciliation report.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
