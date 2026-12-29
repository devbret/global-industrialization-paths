from __future__ import annotations

import re
from typing import Dict, List

import pandas as pd

from .cleaning import clean_str
from .config import ELEMENT_COL, ITEM_COL, UNIT_COL


def find_first_existing_col(df: pd.DataFrame, candidates: List[str]) -> str:
    for c in candidates:
        if c in df.columns:
            return c
    raise KeyError(f"None of these columns exist in CSV: {candidates}")


def year_value_columns(df: pd.DataFrame) -> List[str]:
    cols = []
    for c in df.columns:
        if re.fullmatch(r"Y\d{4}", str(c).strip()):
            cols.append(c)
    cols_sorted = sorted(cols, key=lambda x: int(x[1:]))
    return cols_sorted


def indicator_mask(df: pd.DataFrame, spec: Dict[str, str]) -> pd.Series:
    return (
        (df[ITEM_COL] == clean_str(spec["Item"]))
        & (df[ELEMENT_COL] == clean_str(spec["Element"]))
        & (df[UNIT_COL] == clean_str(spec["Unit"]))
    )
