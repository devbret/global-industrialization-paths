from __future__ import annotations

from pathlib import Path
from typing import Dict, Optional

CSV_PATH = Path("data.csv")
OUT_JSON_PATH = Path("bubble_data.json")

INDICATORS = {
    "x": {
        "Item": "Gross Domestic Product",
        "Element": "Value US$ per capita",
        "Unit": "USD",
    },
    "y": {
        "Item": "Value Added (Total Manufacturing)",
        "Element": "Share of GDP US$",
        "Unit": "%",
    },
    "r": {
        "Item": "Gross Domestic Product",
        "Element": "Value US$",
        "Unit": "million USD",
    },
}

COUNTRY_CODE_COL_CANDIDATES = ["Area Code (M49)", "Area Code"]
COUNTRY_NAME_COL = "Area"
ITEM_COL = "Item"
ELEMENT_COL = "Element"
UNIT_COL = "Unit"

FAO_AREA_CODE_COL = "Area Code"
AGGREGATE_AREA_CODE_MIN = 5000
DROP_AGGREGATES = True

FLAG_DESCRIPTIONS: Dict[str, str] = {
    "A": "Official figure",
    "B": "Time series break",
    "E": "Estimated value",
    "I": "Imputed value",
    "M": "Missing value (data cannot exist, not applicable)",
    "P": "Provisional value",
    "T": "Unofficial figure",
    "X": "Figure from international organizations",
}

YEAR_MIN: Optional[int] = None
YEAR_MAX: Optional[int] = None

DROP_IF_MISSING_XY = True
MIN_RADIUS_IF_MISSING_R = None

TOP_N_PER_YEAR: Optional[int] = None
