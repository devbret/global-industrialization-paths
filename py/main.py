from __future__ import annotations

import json

import pandas as pd

from .cleaning import clean_str, drop_aggregates
from .config import (
    CSV_PATH,
    COUNTRY_CODE_COL_CANDIDATES,
    COUNTRY_NAME_COL,
    DROP_AGGREGATES,
    DROP_IF_MISSING_XY,
    ELEMENT_COL,
    FLAG_DESCRIPTIONS,
    INDICATORS,
    ITEM_COL,
    MIN_RADIUS_IF_MISSING_R,
    OUT_JSON_PATH,
    UNIT_COL,
    YEAR_MAX,
    YEAR_MIN,
)
from .schema import find_first_existing_col, year_value_columns
from .transform import (
    build_by_year,
    build_long_frame,
    ensure_indicator_columns,
    pivot_wide,
    select_indicators,
)


def main() -> None:
    if not CSV_PATH.exists():
        raise FileNotFoundError(f"CSV not found: {CSV_PATH.resolve()}")

    df = pd.read_csv(CSV_PATH, dtype=str, low_memory=False)

    code_col = find_first_existing_col(df, COUNTRY_CODE_COL_CANDIDATES)
    if COUNTRY_NAME_COL not in df.columns:
        raise KeyError(f"Expected column '{COUNTRY_NAME_COL}' not found in CSV.")

    year_cols = year_value_columns(df)
    if not year_cols:
        raise ValueError(
            "No year value columns found (expected columns like Y1970, Y1971, ...)."
        )

    years_all = [int(c[1:]) for c in year_cols]
    y_min = YEAR_MIN if YEAR_MIN is not None else min(years_all)
    y_max = YEAR_MAX if YEAR_MAX is not None else max(years_all)
    year_cols = [f"Y{y}" for y in range(y_min, y_max + 1) if f"Y{y}" in df.columns]
    flag_cols = [f"{c}F" for c in year_cols if f"{c}F" in df.columns]

    for c in [code_col, COUNTRY_NAME_COL, ITEM_COL, ELEMENT_COL, UNIT_COL]:
        if c in df.columns:
            df[c] = df[c].map(clean_str)

    sub_df = select_indicators(df)

    if DROP_AGGREGATES:
        sub_df = drop_aggregates(sub_df)

    sub_df = sub_df.reset_index(drop=True)
    sub_df["_row"] = sub_df.index

    long_df = build_long_frame(sub_df, code_col, year_cols, flag_cols)
    wide = pivot_wide(long_df, code_col)

    ensure_indicator_columns(wide)

    if DROP_IF_MISSING_XY:
        wide = wide.dropna(subset=["x", "y"], how="any")

    if MIN_RADIUS_IF_MISSING_R is not None:
        wide["r"] = wide["r"].fillna(float(MIN_RADIUS_IF_MISSING_R))

    wide["code"] = wide[code_col].astype(str).str.strip()
    wide["area"] = wide[COUNTRY_NAME_COL].astype(str).str.strip()

    by_year = build_by_year(wide, y_min, y_max)

    empty_years = [y for y, recs in by_year.items() if not recs]
    if empty_years:
        print(
            f"Dropped {len(empty_years)} year(s) with no data: {', '.join(empty_years)}"
        )
    by_year = {y: recs for y, recs in by_year.items() if recs}
    years = [int(y) for y in by_year]
    if not years:
        raise ValueError("No year has any data after filtering.")

    used_flags = sorted(
        {
            f
            for recs in by_year.values()
            for rec in recs
            for f in (rec["xf"], rec["yf"], rec["rf"])
            if f
        }
    )
    flags_meta = {f: FLAG_DESCRIPTIONS.get(f, f) for f in used_flags}

    out = {
        "years": years,
        "byYear": by_year,
        "meta": {"indicators": INDICATORS, "flags": flags_meta},
    }

    OUT_JSON_PATH.write_text(
        json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"Wrote: {OUT_JSON_PATH.resolve()}")
    print(
        f"Years: {years[0]}..{years[-1]} | Frames: {sum(len(v) for v in by_year.values()):,} points"
    )


if __name__ == "__main__":
    main()
