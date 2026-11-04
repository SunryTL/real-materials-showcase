# REAL display material taxonomy v1

This is a display-only classification release. Source workbooks, original releases, frozen training labels, measured values and saved model results remain unchanged.

- `material-taxonomy-v1.json`: rules metadata, source SHA-256 hashes and one composition-based mapping per public sample ID.
- `material-taxonomy-v1_audit.csv`: original classification, canonical family, original host formula, classification formula, phase/series evidence and reproducible sorting order.
- `material-taxonomy-v1_summary.json`: counts, unresolved records and source verification.
- Family order and substitution axes: `content/material-taxonomy-rules.json`.

Classification uses non-zero host constituents in the expanded sample formula, normalized to O12 for comparison. Ce activation, confirmed Cr codoping and process additives are recorded separately. Zero-substitution endpoints return to their endmember host. Original series, phase labels and occupancy evidence are retained without upgrading their confidence. A known HUA23 host-formula discrepancy is explicitly recorded against its expanded composition and site records.

Within each family, samples are ordered by substitution composition, recorded Ce content, recorded processing conditions and sample ID. Missing numeric conditions sort after known values.

Rebuild with a scientific Python environment containing numpy, pandas, scipy, openpyxl and matplotlib, plus the read-only research reporting helpers:

```sh
python scripts/build-material-taxonomy.py --authority-workbook VERIFIED.xlsx --research-root RESEARCH_REPOSITORY --mapping-reference family_mapping.csv
```

The builder verifies the workbook SHA-256, checks all 92 reference mappings, writes separate versioned display releases and refreshes only the public latest/version pointers. PCA coordinates are copied from the original releases. Model records join the classification by sample ID; prediction values, metrics and training groups are not rewritten.
