# Recipe OS Sound Pack

A cohesive, production-ready set of soft interface, cooking-flow, timer, and notification sounds for Recipe OS.

## Technical specification

- Runtime assets: WAV, 48 kHz, 24-bit PCM, mono
- Loudness mastering: longer cues target approximately -24 LUFS; short transients share an approximately -6 dBFS peak ceiling for consistent tactile weight
- Silence: leading/trailing digital silence trimmed where appropriate
- Design language: restrained organic taps, soft plucks, and minimal tonal cues
- Preview: `preview/preview.mp3` contains every sound in the table order, separated by 350 ms
- Source: Kenney Interface Sounds 1.0, curated and processed for this pack
- License: CC0 1.0 Universal; commercial use and modification permitted; attribution not required

## File manifest

| File name | Purpose | Original source asset | Original source URL | License | Attribution |
|---|---|---|---|---|---|
| `ui/button-click.wav` | Primary button press | `click_001.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/secondary-click.wav` | Lower-emphasis button press | `select_001.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/toggle.wav` | Toggle state change | `toggle_002.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/checkbox-on.wav` | Checkbox checked | `select_002.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/checkbox-off.wav` | Checkbox unchecked | `back_001.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/add.wav` | Ingredient added | `pluck_001.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/remove.wav` | Ingredient removed | `drop_001.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/save.wav` | Recipe saved | `confirmation_001.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/favorite.wav` | Recipe favorited | `confirmation_003.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/unfavorite.wav` | Recipe removed from favorites | `minimize_007.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/open.wav` | Modal or sheet opened | `open_001.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/close.wav` | Modal or sheet closed | `close_001.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/swipe.wav` | Swipe gesture acknowledgement | `scratch_003.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/navigation.wav` | Tab or view navigation | `maximize_007.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/success.wav` | Successful UI action | `confirmation_004.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/warning.wav` | Non-blocking warning | `question_002.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/error.wav` | Failed or invalid action | `error_001.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `ui/loaded.wav` | Loading completed | `maximize_008.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `cooking/cooking-start.wav` | Cooking mode started | `confirmation_002.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `cooking/next-step.wav` | Move to next instruction | `maximize_009.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `cooking/previous-step.wav` | Return to previous instruction | `minimize_009.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `cooking/step-complete.wav` | Current instruction completed | `confirmation_001.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `cooking/recipe-complete.wav` | Entire recipe completed | `confirmation_002.wav` + `pluck_002.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `timer/timer-start.wav` | Timer started | `toggle_003.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `timer/one-minute.wav` | One minute remaining | `question_001.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `timer/thirty-seconds.wav` | Thirty seconds remaining | `question_002.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `timer/tick.wav` | Last-ten-seconds tick | `tick_001.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `timer/timer-finished.wav` | Timer reached zero | `select_006.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `timer/reminder.wav` | Repeating timer reminder | `bong_001.wav` (three-pulse arrangement) | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `notifications/notification.wav` | General notification | `confirmation_002.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `notifications/reminder.wav` | General reminder | `question_001.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `notifications/shopping.wav` | Shopping-list reminder | `glass_004.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `notifications/cooking.wav` | Cooking reminder | `confirmation_004.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |
| `notifications/daily.wav` | Daily recipe reminder | `select_003.wav` | https://kenney.nl/assets/interface-sounds | CC0 1.0 | None required |

## Implementation notes

- Use the timer tick only for the final ten seconds; do not loop it continuously.
- Stop `timer/reminder.wav` as soon as the user acknowledges or dismisses the timer.
- On the web, preload only frequent micro-interactions and lazy-load longer alerts.
- Respect the operating system's silent mode, reduced-sensory preferences, and the app's own sound toggle.
- A copy of the source license is included in `LICENSES/KENNEY-CC0-1.0.txt`.

## Source and provenance

- Official asset page: https://kenney.nl/assets/interface-sounds
- Archival distribution page: https://opengameart.org/content/interface-sounds
- WAV distribution used for processing: https://github.com/Calinou/kenney-interface-sounds
- Author: Kenney (https://kenney.nl)
