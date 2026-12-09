# 2027 Pricing - Reconciliation Report

Generated 2026-12-09 by `scripts/import-pricing.py`.

## Counts

| Collection | Expected | Extracted | Matched to a page |
| --- | ---: | ---: | ---: |
| Safari packages | 45 | 45 | 45 |
| Excursions | 17 | 17 | 17 |
| Transfers | 5 | 5 | 5 |
| JKIA fly + drive | 1 | 1 | 1 |

## Duplicate codes

- Safari duplicates: none
- Excursion duplicates: none

## Excel records with no website page

- none

## Website packages with no Excel record

- none

## Legacy page ids published under a descriptive slug

These catalogue records keep their historical id (`experience`, `zazu`, ...),
so the workbook URL is matched through `lib/safari-slugs.ts`:

- `experience` -> `/safaris/2-day-tsavo-east-safari`
- `zazu` -> `/safaris/3-day-masai-mara-safari`
- `inside` -> `/safaris/3-day-tsavo-east-amboseli-safari`
- `nala` -> `/safaris/3-day-tsavo-east-taita-hills-safari`
- `tumbili` -> `/safaris/4-day-masai-mara-lake-nakuru-safari`
- `simba-timon` -> `/safaris/4-day-tsavo-amboseli-safari`
- `twiga` -> `/safaris/4-day-tsavo-taita-hills-amboseli-safari`
- `rafiki` -> `/safaris/5-day-tsavo-taita-hills-amboseli-safari`
- `tembo` -> `/safaris/6-day-grand-kenya-safari`
- `sarabi` -> `/safaris/7-day-ultimate-kenya-safari`
- `mufasa` -> `/safaris/8-day-complete-kenya-safari`

## Excursions without a matched website page

- none

## Missing / non-numeric prices

Cells cached by Excel as text ("On request") are expected for the Tanzania, Zanzibar, Uganda and Rwanda resident/citizen columns. They are emitted as `null` with `residentOnRequest: true` and are never rendered as money.

- none

## Spot checks

| Check | Expected | Extracted |
| --- | ---: | ---: |
| K02 low p4 | 450 | 450 |
| K02 high p4 | 490 | 490 |
| K16 high p4 | 2570 | 2570 |
| E01 4 guests | 95 | 95 |
| TR2 minivan USD | 130 | 130 |
| TR2 minivan KES | 16500 | 16500 |
| JKIA 2 guests | 130 | 130 |
| JKIA 4 guests | 120 | 120 |

