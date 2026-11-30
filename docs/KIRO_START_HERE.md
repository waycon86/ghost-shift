# Open Ghost Shift in Kiro

This workspace has not used Kiro to build Ghost Shift. The existing `.kiro` starter documents are human/assistant-authored planning material, not evidence of Kiro usage. Kiroween requires a working project built with Kiro and a truthful explanation of its use.

## Open the project

1. Download and unzip the project package.
2. Install the Kiro IDE from https://kiro.dev/docs/getting-started/installation/ and sign in with your own account.
3. In Kiro choose **Open Folder**, then select the extracted `ghost-shift` folder. It should contain `dist`, `tests`, and the hidden `.kiro` directory.
4. Use Kiro on a meaningful feature. The prompt below gives it a concrete starting point. Review its work and keep a record of what Kiro actually did.

## Prompt to give Kiro

> Help me improve Ghost Shift, a fictional EMS shift-check prototype. Use a spec-driven workflow to build a local shift-history feature. Let a crew save a timestamped, read-only snapshot of a check and review previous snapshots for the active truck. Clearly label the record as a user-entered prototype record, not proof of a physical check. Preserve all existing browser-local truck profiles, practice data, medication alerts, and QR handoffs. Do not add patient information or claim agency approval. Include a way to remove a saved practice snapshot with confirmation, add meaningful automated tests for profile isolation and retention of flagged and unchecked items, and explain your design and changes in the project. Ask before destructive data migrations.

This prompt is a proposed task, not a claim that the feature is already built. If you choose a different meaningful Kiro feature, document the actual work instead.

## Verify and prepare submission

- Run `node --test tests/*.test.cjs` in the project folder, or ask Kiro to run it and show you the results.
- Preserve the actual `.kiro` files and explain honestly which features, specs, hooks, or tools you used. Do not put credentials or personal/patient data into the repository.
- Kiroween requires a public GitHub repository with the source, an open-source license, and the `.kiro` directory. This package has not yet been published to GitHub.
- Check the current official rules and provide a working judge-accessible app and a public demo video. The existing ChatGPT Site is a private preview.
