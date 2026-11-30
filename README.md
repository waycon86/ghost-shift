# Ghost Shift

A small, mobile-friendly prototype for checking equipment, flagging low or missing supplies, and creating a handoff for the next shift. It starts with clearly labeled sample supplies. Items and handoff notes are stored in the current browser on the current device; there is no account, server-side storage, or automatic sharing.

**Prototype only:** The sample checklist is not a clinical or operational checklist. Do not enter patient details or use it as a substitute for your organization's procedures.

## Try it locally

From the project root, start any static server. For example:

```sh
python3 -m http.server 8000 --directory dist
```

Then visit http://localhost:8000. A service worker caches the app for repeat offline access after it has been loaded successfully. Clipboard and camera access require a secure context and browser permission. Browser storage can be cleared by the browser or user; profiles are local to that browser and are not synced between devices.

## Use the prototype

1. Choose Ready, Low, Missing, or To check for each item.
2. Add your own items and categories, or use the search and filters to narrow the list.
3. Add an optional crew note and copy or download the handoff summary. Summaries include unchecked items as well as low or missing items.
4. Start a new check to reset statuses and the handoff note while keeping the equipment list. Remove an item using the × beside it.

Equipment and medications have separate checklists, filters, and progress bars. Choose the airway bag, trauma bag, medication bag, truck loadout, or unassigned items; use Edit to move an existing item. Example bag items are optional and explicitly require agency review. Each local truck profile has its own inventory, state selection, and handoff. Previous inventory is migrated non-destructively to the first truck, with the original browser data retained as a backup.

Enter a numeric on-hand count and agency-set minimum to flag shortages. An entered expiration date is flagged when expired, due today, or within 30 days; each batch with a different expiration should be a separate item. These flags are reminders shown in the app, not background notifications or clinical decisions. Checking an item as ready does not erase a stock or expiration warning.

Create a QR handoff snapshot containing flagged and unchecked items. A receiver who has access to the app can scan the QR with a phone camera or paste the link into the app, review the snapshot, and mark entries resolved locally. This does not change or sync the sender’s inventory. Names and notes are not encrypted in the QR; never include patient information. Large handoffs may be too dense to render as a QR but can still be shared by link or copied/downloaded as text. Some browsers cannot open compressed links; use the text summary when necessary. Do not treat a handoff as evidence that a physical check occurred.

To restock, choose **Restock** beside an item, or link a product barcode in Edit and use **Scan / restock**. Enter the confirmed current count and the number added; the app records the new count and a local recent restock history only after saving. Marking an item ready is an explicit choice, and stock or expiration warnings still apply. When dated stock is already present, the added stock must have the same expiration date; add different or unknown batches as separate items. Minimums and counts are tracked per entry, not pooled across batches.

Select **QR** beside an item to create a downloadable label showing the item and truck name. Opening that label in the same browser that holds the truck opens the restock form; it never changes a count by itself. Item labels do not synchronize inventory between devices. In-app barcode and QR scanning uses the browser’s BarcodeDetector support and camera permission; where unsupported, use manual product-code entry or scan an item QR with the phone camera. Product barcodes must be linked to saved items first. The app does not fetch a drug database or read expiration dates from product codes.

The state selector includes all 50 states and the District of Columbia. Abbreviated reference prompts are available for Virginia, Colorado, and Maryland. For the remaining jurisdictions, users can enter agency-approved equipment and medication inventory; direct official resource links are available for Michigan and D.C., and an EMS office directory is linked for other locations. Switching states changes the reference library only; it does not replace the active truck’s checklist. This is not nationwide certification of equipment, stock, medication scope, or regulatory compliance.

The shift overview puts flagged and unchecked items near the top, with links to the relevant equipment or medication check. An optional quick guide explains the workflow, while the state reference library remains available below the checklists. The ghost mascot wears a stethoscope.

## Fictional practice shift

Select **Try a practice shift** to create or reopen a separate practice truck with fictional bag items and a medication reminder. The practice guide opens the tourniquet and medication entries directly. Mark the tourniquet missing, then open **Share handoff by QR** and choose **Try receiving on this device** to review and resolve a snapshot on the practice truck. A practice label remains visible and is included in handoff text and QR sender names. Reset practice replaces the practice truck only after confirmation; other profiles are preserved. Practice statuses, counts, and dates are fictional and are not an agency-approved checklist. See [the phone test](docs/PRACTICE_TEST.md) and [the demo script](docs/DEMO_SCRIPT.md).

## Smart cabinets

In the fictional practice truck, choose **Load cabinet bins** to add Airway, Trauma, Medications, and PEDS. **Take one** and **Return one** simulate sensor reports for individual bins. In Trauma, take two of the three gauze packs to trigger a low-stock flag in the shift overview and handoff. Return a pack to reach the minimum and clear the current flag. Previously shared handoffs keep their original counts. Cabinet counts are stored with the practice truck on this device.

## Checks

```sh
node --test tests/*.test.cjs
```

## Kiroween 2026

This is a newly started prototype for the Frankenstein category. The `.kiro` folder contains starter planning material and has not yet been used to demonstrate Kiro development. **Meaningful work in Kiro remains necessary for eligibility.** Open the project in Kiro, develop and document meaningful improvements using its real features, and preserve the generated `.kiro` materials. Do not claim features or Kiro usage that did not happen. Before submitting, review the official rules and publish the source to a public GitHub repository; the private preview repository is not a public GitHub repository.

Suggested Kiro task: build an optional local shift-history feature that preserves existing profiles and clearly explains that a saved record does not verify a physical check. See [Kiro start here](docs/KIRO_START_HERE.md).

## License

MIT. See [LICENSE](LICENSE).

## Virginia EMS reference library

The EMT-B/BLS ground-ambulance option adds 65 inventory prompts based on [12VAC5-31-860 B](https://law.lis.virginia.gov/admincode/title12/agency5/chapter31/section860/). AEMT and paramedic add the BLS prompts and 13 ALS prompts based on 12VAC5-31-860 D. The descriptions are abbreviated prompts; the actual rule contains specifications, quantities, and alternatives that are not reproduced in full. A vehicle's permit and equipment package, and the agency's policies, determine its actual contents. Importing a reference preserves existing entries and never marks new prompts ready.

The medication names are examples from the [LFEMS regional medication accountability document](https://lfems.vaems.org/index.php/documents-all/regional-plans-programs/drug-exchange/202-lfems-medication-narcotic-accountability-policy-2024/file) and oral glucose from the Virginia equipment rule. This historical regional example is not a statewide or Northern Virginia stocking list. Names are not filtered by certification and do not establish authorization, dose, route, or stock requirements. The [2024 Virginia scope formulary](https://www.vdh.virginia.gov/content/uploads/sites/23/2024/09/Scope-of-Practice-Formulary-7-30-2024-3.pdf) is linked as a dated practice-maximum reference; verify current agency protocols and medical direction. Item details can include quantity, package, and expiration date; entered dates and stock minimums are used for in-app reminder flags.

No medication or equipment list in this prototype has been reviewed or approved by an EMS medical director. Do not enter patient information or use it for operational checks.

## Colorado EMS reference library

The Colorado option provides abbreviated review prompts based on the Secretary of State's [6 CCR 1015-3](https://www.sos.state.co.us/CCR/GenerateRulePdf.do?fileName=6+CCR+1015-3&ruleVersionId=11494), chapter 4, sections 13.2 (all ambulances) and 13.3 (ALS or critical care). The rules describe required capabilities and depend on service-specific protocols and policies; these prompts do not reproduce every requirement or constitute an approved vehicle inventory. Select BLS or ALS based on the vehicle's permitted service, independently of provider certification.

The Colorado medication reference offers a **small set of examples**, filtered to rows marked `Y` for the selected provider level in chapter 2, Appendix B of the linked state rule. Each example retains the table and context shown in the rule. The sample is not comprehensive; verbal-order rows, waivers, EMT-I, clinical and interfacility transport provisions, other medications, and other indications are not represented. A `Y` is subject to the rule's supervision and other requirements, and is not itself authorization, a statement of required stock, or guidance to administer. Consult the complete rule, agency protocol, and medical director. Do not use this prototype for clinical decisions or operational checks.

State references are additive. Switching references never removes existing items or notes; adding a second state's equipment can introduce similar item names that need manual review. Each imported prompt includes its source. Selections and checklist data are saved only in the current browser.

## Maryland EMS reference library

The Maryland starting points are selected, abbreviated inventory prompts based on the [Maryland Voluntary Ambulance Inspection Program 2026–27 lists](https://www.miemss.org/home/vaip). The medication examples are names from its BLS ambulance list, not a complete formulary and not filtered by provider level. The ALS prompts are selected examples from the associated ALS list. The program is voluntary; these prompts do not reproduce all quantities, alternatives, optional items, jurisdictional conditions, or medical director requirements. Review the official source and current agency procedures before use.

The QR encoder in `dist/vendor/qrcode.js` is based on Kazuhiko Arase's QRCode for JavaScript and is included under the MIT license in `dist/vendor/LICENSE-QRCode.txt`.
