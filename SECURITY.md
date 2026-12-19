# Security policy

## Scope

This repository is a static site served by GitHub Pages from `main`. It has no server code, accounts, forms, cookies, browser storage, analytics or third-party scripts. The page scripts read only the page and its URL and make no network requests.

Reports that matter here include:

- script injection through URL parameters or fragments, for example `?stage=` and `?from=` read by `chapter-return.js`;
- links that lead to a hijacked or malicious site;
- personal, customer or other non-public data in the pages or the PDF downloads;
- workflow changes that widen the permissions of the CI token.

## Report a vulnerability

Use [GitHub private vulnerability reporting](https://github.com/apolenkov/onec-ai-guide-site/security/advisories/new). Do not open a public issue.

Include the page or file, the steps to reproduce, the expected impact and a suggested fix if you have one. The maintainer replies in the advisory thread and coordinates the fix and disclosure there.

## Data in examples

Examples and templates use synthetic data only. The sample row in `templates/pilot.csv` is marked `SYNTHETIC_DEMO`. Report any real personal or customer data through the same private channel.
