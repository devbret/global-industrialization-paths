from __future__ import annotations

import re
from typing import Optional

import pandas as pd

from .config import AGGREGATE_AREA_CODE_MIN, COUNTRY_NAME_COL, FAO_AREA_CODE_COL


def clean_str(x) -> str:
    if pd.isna(x):
        return ""
    s = str(x).strip()
    s = s.lstrip("'").strip('"').strip()
    s = re.sub(r"\s+", " ", s)
    return s


def to_number_series(s: pd.Series) -> pd.Series:
    s2 = (
        s.astype(str)
        .str.replace(",", "", regex=False)
        .str.strip()
        .replace({"": None, "nan": None, "None": None})
    )
    return pd.to_numeric(s2, errors="coerce")


def flag_or_none(v) -> Optional[str]:
    s = clean_str(v)
    return s or None


def drop_aggregates(df: pd.DataFrame) -> pd.DataFrame:
    if FAO_AREA_CODE_COL not in df.columns:
        print(
            f"Warning: column '{FAO_AREA_CODE_COL}' not found; "
            "regional aggregates cannot be identified and were kept."
        )
        return df

    fao_code = pd.to_numeric(df[FAO_AREA_CODE_COL].map(clean_str), errors="coerce")
    is_aggregate = fao_code >= AGGREGATE_AREA_CODE_MIN
    dropped = sorted(df.loc[is_aggregate, COUNTRY_NAME_COL].unique())
    if dropped:
        print(f"Dropped {len(dropped)} aggregate areas: {', '.join(dropped)}")
    return df[~is_aggregate].copy()
