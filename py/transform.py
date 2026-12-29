from __future__ import annotations

from typing import Dict, List

import pandas as pd

from .cleaning import clean_str, flag_or_none, to_number_series
from .config import COUNTRY_NAME_COL, INDICATORS, TOP_N_PER_YEAR
from .schema import indicator_mask


def select_indicators(df: pd.DataFrame) -> pd.DataFrame:
    keep_frames = []
    for key, spec in INDICATORS.items():
        sub = df[indicator_mask(df, spec)].copy()
        sub["metric"] = key
        keep_frames.append(sub)

    sub_df = pd.concat(keep_frames, ignore_index=True)
    if sub_df.empty:
        raise ValueError(
            "No rows matched your INDICATORS specs. Check Item/Element/Unit strings."
        )
    return sub_df


def build_long_frame(
    sub_df: pd.DataFrame,
    code_col: str,
    year_cols: List[str],
    flag_cols: List[str],
) -> pd.DataFrame:
    long_df = sub_df.melt(
        id_vars=["_row", code_col, COUNTRY_NAME_COL, "metric"],
        value_vars=year_cols,
        var_name="YearCol",
        value_name="Value",
    )
    long_df["Year"] = long_df["YearCol"].str.extract(r"Y(\d{4})").astype(int)
    long_df["Value"] = to_number_series(long_df["Value"])

    if flag_cols:
        flags_long = sub_df.melt(
            id_vars=["_row"],
            value_vars=flag_cols,
            var_name="FlagCol",
            value_name="Flag",
        )
        flags_long["Year"] = flags_long["FlagCol"].str.extract(r"Y(\d{4})F").astype(int)
        flags_long["Flag"] = flags_long["Flag"].map(clean_str)
        long_df = long_df.merge(
            flags_long[["_row", "Year", "Flag"]], on=["_row", "Year"], how="left"
        )
    else:
        long_df["Flag"] = ""
    long_df["Flag"] = long_df["Flag"].fillna("")
    return long_df


def pivot_wide(long_df: pd.DataFrame, code_col: str) -> pd.DataFrame:
    index_cols = [code_col, COUNTRY_NAME_COL, "Year"]
    values_wide = long_df.pivot_table(
        index=index_cols, columns="metric", values="Value", aggfunc="first"
    )
    flags_wide = long_df.pivot_table(
        index=index_cols, columns="metric", values="Flag", aggfunc="first"
    )
    flags_wide.columns = [f"{m}f" for m in flags_wide.columns]
    return values_wide.join(flags_wide, how="left").reset_index()


def ensure_indicator_columns(wide: pd.DataFrame) -> None:
    for key in INDICATORS:
        if key not in wide.columns:
            wide[key] = pd.NA
        if f"{key}f" not in wide.columns:
            wide[f"{key}f"] = ""


def build_by_year(wide: pd.DataFrame, y_min: int, y_max: int) -> Dict[str, List[Dict]]:
    by_year: Dict[str, List[Dict]] = {}
    for y in range(y_min, y_max + 1):
        frame = wide[wide["Year"] == y].copy()

        if TOP_N_PER_YEAR is not None and "r" in frame.columns:
            frame = frame.sort_values(
                by="r", ascending=False, na_position="last"
            ).head(TOP_N_PER_YEAR)

        records = []
        for row in frame.itertuples(index=False):
            rec = {
                "code": getattr(row, "code"),
                "area": getattr(row, "area"),
                "x": None if pd.isna(getattr(row, "x", pd.NA)) else float(getattr(row, "x")),
                "y": None if pd.isna(getattr(row, "y", pd.NA)) else float(getattr(row, "y")),
                "r": None if pd.isna(getattr(row, "r", pd.NA)) else float(getattr(row, "r")),
                "xf": flag_or_none(getattr(row, "xf", "")),
                "yf": flag_or_none(getattr(row, "yf", "")),
                "rf": flag_or_none(getattr(row, "rf", "")),
            }
            records.append(rec)

        by_year[str(y)] = records
    return by_year
