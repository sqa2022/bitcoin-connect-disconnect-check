# Bitcoin Connect disconnect control

Browser measurements and a candidate patch for the small gray Disconnect control proposed in [getAlby/bitcoin-connect#131](https://github.com/getAlby/bitcoin-connect/issues/131#issuecomment-1849990508). The fixture mounts the upstream `bc-start` and `bci-connecting` elements with local test state. It exercises the native button without connecting a wallet or sending a payment.

| Connected footer | Upstream `db49600` | Candidate |
| --- | ---: | ---: |
| Icon | 24 × 24 px | 12 × 12 px |
| Space between icon and label | 8 px | 2 px |
| Space below “Connected through Demo” | 2 px | 8 px |
| Native button height | 40 px | 40 px |

These dimensions were the same at 390 and 1,000 CSS pixels wide, in Chrome 158.0.8127.88. Both the connected state and the connecting state responded to keyboard activation, including when there was no connector name. The screenshots show keyboard focus.

| Theme | Upstream | Candidate |
| --- | --- | --- |
| Light | ![Light footer before the change](before-light.png) | ![Light footer with the patch](after-light.png) |
| Dark | ![Dark footer before the change](before-dark.png) | ![Dark footer with the patch](after-dark.png) |

[Patch](compact-disconnect.patch) · [Baseline measurements](before-results.json) · [Candidate measurements](after-results.json)

## Reproduce

Use Node.js 22 or newer, npm, Git and a local Chrome installation. Set `CHROME_BIN` to its executable if Chrome is in a nondefault location. Run from this repository's root.

```sh
npm install --ignore-scripts --no-audit --no-fund
git clone https://github.com/getAlby/bitcoin-connect.git bitcoin-connect
git -C bitcoin-connect checkout db49600eb999af54f52c02a1c454588cdfb09beb
npm --prefix bitcoin-connect install --ignore-scripts --legacy-peer-deps --no-package-lock --no-audit --no-fund

node bundle.cjs before
node browser-check.cjs before
git -C bitcoin-connect apply ../compact-disconnect.patch
node bundle.cjs after
node browser-check.cjs after
```

The test serves the local component on loopback, reads its rendered CSS geometry, sends Enter or Space, and checks that the store leaves the connected or connecting state and closes the modal. External browser requests are blocked. Each run emits a JSON result for all eight combinations and saves two screenshots.
