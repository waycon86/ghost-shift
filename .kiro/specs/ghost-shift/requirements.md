# Ghost Shift: initial project requirements

Status: Human/assistant-created starter document, not evidence of Kiro use. Open this project in Kiro and use Kiro to develop and document meaningful improvements before a Kiroween submission.

## Purpose

Help shift workers check a customizable, sample equipment list, flag issues, and produce an accurate handoff. This is an early demonstration, not an operational or medical system.

## Requirements

1. An item can be marked ready, low, missing, or not checked.
2. The progress count does not treat not-checked items as complete.
3. Users can add or remove items and filter or search them.
4. A handoff includes flagged items, unchecked items, and the optional crew note.
5. Truck profiles and checklists remain in the browser. Sharing requires an explicit QR, link, copy, or download action; received handoffs are separate snapshots and do not change the sender’s data.
6. The application is usable on phone and desktop and identifies its sample data.
7. A new check resets statuses and the handoff note without deleting items.
8. No patient details are requested. This prototype must not be represented as a substitute for official procedures.

9. Equipment and medications can be assigned to the airway bag, trauma bag, medication bag, truck loadout, or an unassigned location.
10. Entered expiry dates and explicit numeric stock minimums create visible review flags; a ready status never clears those flags.
11. Barcode lookup uses camera detection only where supported, with a manual fallback. Scanning never changes item status.
12. A practice scenario is opt-in, stored in a separate local profile, and clearly marked as fictional. Practice handoffs retain a visible practice label. Resetting a practice profile requires confirmation and must not alter other trucks.
13. An item QR label or linked barcode can locate an item for an explicitly confirmed restock. Record a whole-number current count and quantity added; do not silently combine different or unknown expiration batches, infer an expiration from a barcode, mark an item ready, or claim cross-device synchronization. Existing expiration and stock alerts remain effective.

## Candidate Kiro feature

Use Kiro to design and implement a safe shift-history feature with explicit crew sign-off, local timestamps, and a clear warning that a digital record does not verify a physical check. Preserve existing truck and handoff data, document browser storage limits, and add tests. This candidate has not been built with Kiro; the Kiro session and actual contributions must be documented honestly.

## EMS reference library addition

- Provide additive, abbreviated equipment and medication examples for Virginia, Colorado, and Maryland, with citations and no automatic readiness status. Maryland examples come from a voluntary 2026–27 inspection list.
- Keep medication names as sourced examples for explicit user review, never as permission, standing order, or a universal stocking list.
- Provide state-office resources for other jurisdictions and direct official links for D.C. and Michigan without implying the app contains complete lists.
- Support editable quantities and expiration dates and flag entered dates and numeric minimums; do not infer quantities from free-text notes.
- Preserve an existing local list when importing references. Do not imply the demo is operationally approved.
