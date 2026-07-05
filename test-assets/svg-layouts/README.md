# TicketBox SVG Layout Test Assets

Use these SVG files to test Organizer concert layout upload and ticket type configuration.

## Files

- `00-overview-concert-map.svg`: overview map with zone ids:
  - `zone_svip`
  - `zone_vip`
  - `zone_cat1`
  - `zone_cat2`
  - `zone_ga`
- `01-svip-seating-detail.svg`: seating detail, seat ids like `svip_A1`.
- `02-vip-seating-detail.svg`: seating detail, seat ids like `vip_A1`.
- `03-cat1-seating-detail.svg`: seating detail, seat ids like `cat1_A1`.
- `04-ga-standing-detail.svg`: standing detail, no seat ids.

## Suggested Organizer Setup

Create ticket types:

| Code | Name | Type | svg_ref | detailed SVG | Seat batch |
| --- | --- | --- | --- | --- | --- |
| SVIP | SVIP | SEATING | `zone_svip` | `01-svip-seating-detail.svg` | rows A/B/C, start 1, quantity 10, prefix `svip` |
| VIP | VIP | SEATING | `zone_vip` | `02-vip-seating-detail.svg` | rows A/B, start 1, quantity 12, prefix `vip` |
| CAT1 | CAT1 | SEATING | `zone_cat1` | `03-cat1-seating-detail.svg` | rows A/B, start 1, quantity 10, prefix `cat1` |
| GA | GA Standing | STANDING | `zone_ga` | `04-ga-standing-detail.svg` | no seat batch |

Upload SVG detail files through Organizer ticket type form.
