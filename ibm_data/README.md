# IBM Iron Ore MCDR Labels — Module C Grading Dataset

Audited mining-lease labels derived from **Indian Bureau of Mines (IBM) MCDR Inspection Reports** for satellite-based iron ore quality ranking (**Module C**).

For full source data, PDF extraction scripts, EDA plots, and pipeline documentation, see the upstream extraction repository:
**https://github.com/ayushmaansingh77/data_Scraper_ibm**

---

## Included Files

| File | Rows × Cols | Purpose |
|---|---:|---|
| `module_c_labels_with_classes.csv` | 220 × 22 | **Primary modelling table** (continuous target, tercile classes, coordinates, CV groups, and eligibility flags) |
| `module_c_qgis_input.csv` | 101 × 8 | **QGIS spatial pilot input** (decimal-degree `TIER_A_PIT` coordinates only) |
| `labels_audited.csv` | 220 × 104 | **Full audited master table** (all 91 extracted columns + validation statuses, `s2_dry_season_window`, and `audit_notes`) |

---

## 1. `module_c_labels_with_classes.csv` (Primary Modelling Dataset)

One row per unique `(mine_id, data_fy)` across **131 unique mines** (`128` spatial `cv_group_id` clusters).

- **Key columns:**
  - Identifiers & provenance: `mine_id`, `mine_name`, `state`, `reporting_year` (IBM portal listing year), `data_fy` (actual financial year of production figures, e.g. `2023-24`), `report_id`.
  - Production & targets: `rom_t_col2`, `saleable_t_col2`, `reject_qty_t_col2`, `reject_share_calculated` (`reject_qty_t_col2 / rom_t_col2`), `ore_quality_class` (`High` / `Medium` / `Low`), `fe_weighted_label`, `fe_label_type`.
  - Spatial & CV: `latitude`, `longitude` (WGS84 decimal degrees), `spatial_tier` (`TIER_A_PIT` vs. `TIER_B_NON_PIT`), `cv_group_id` (groups `< 500 m` neighboring leases for leakage-free Leave-One-Mine-Out CV).
  - Audit & filtering flags: `label_validation_status`, `spatial_match_status`, `label_modelling_eligible`, `satellite_modelling_eligible`, `modelling_eligible`.
- **Tercile thresholds (`n = 75` verified nonzero `reject_share` obs, `51` mines):**
  - `High` (`<= 0.0627`): `25` obs (`21` mines)
  - `Medium` (`0.0627–0.2105`): `25` obs (`22` mines)
  - `Low` (`> 0.2105`): `25` obs (`20` mines)
- **How to filter:**
  - `modelling_eligible == True` → **`40` obs / `27` unique mines** (verified `reject_share` + `TIER_A_PIT` coordinates, ready for Sentinel-2 extraction).
  - `label_modelling_eligible == True` → **`75` obs / `51` unique mines** (all verified `reject_share` labels, including `24` mines awaiting pit polygon digitization in QGIS).

---

## 2. `module_c_qgis_input.csv` (QGIS Spatial Input)

Filtered subset of `101` rows across **`66` unique mines** with `coordinate_validation_status == "VERIFIED"` (`TIER_A_PIT`) and non-null WGS84 decimal-degree coordinates (`longitude` = X, `latitude` = Y).

- **Columns:** `mine_id`, `mine_name`, `state`, `latitude`, `longitude`, `data_fy`, `reject_share_sorted`, `coordinate_validation_status`.

---

## 3. `labels_audited.csv` (Full Master Audit Table)

Contains all `91` original extracted fields plus programmatic audit columns:
- Validation statuses: `reject_share_validation`, `quantity_validation_status`, `fe_validation_status`, `coordinate_validation_status`, `overall_audit_status` (`VERIFIED`: `33`, `PENDING`: `131`, `NOT_AVAILABLE`: `29`, `EXCLUDED`: `27`).
- Extra provenance useful for Sentinel-2 alignment: `s2_dry_season_window` (Nov–Mar window matching `data_fy`), `audit_notes`, `sal_plus_rej_to_rom`, `sal_sub_rej_to_rom`, `nearby_mine_flag`, and raw Section 3 snippets (`s3_3b_text`–`s3_3g_text`).

---

## Important Methodological Notes
- **Never treat `0` / `Nil` reject as high quality:** Karnataka mines predominantly report `0` rejects (`saleable ≈ ROM`), so `reject_share_sorted` / `ore_quality_class` only includes verified nonzero sorting mines (mostly Odisha).
- **Use `data_fy` (not `reporting_year`) for Sentinel-2 composites:** In `209 / 220` reports (`95%`), production figures cover `reporting_year - 1`.
- **Group CV by `cv_group_id`:** Prevents spatial leakage across multi-year observations and `< 500 m` adjacent leases.
- **Keep `fe_weighted_label` separate:** Weighted Fe is derived from grade-bracket midpoints and must not be mixed with `reject_share` or point reject grades.