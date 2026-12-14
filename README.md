# Trading Office app

Both parts only send signals. Nothing here places a trade.

1. **The app** (`index.html`): the office. Open it on your phone and choose Install or Add to Home Screen.
   It reads the scanner's latest results (`scanner/latest.json`), so it needs no key.
2. **The background scanner** (`scanner/scan.mjs`): runs on GitHub Actions every hour, even when your
   phone is off. It scans XAUUSD, US30, NAS100, GER30, BTCUSD and ETHUSD on 1H candles from Yahoo Finance
   (gold GC=F, Dow YM=F, Nasdaq NQ=F, DAX ^GDAXI, BTC-USD, ETH-USD) and sends a push notification through
   ntfy when a new signal appears.

## Setup from a phone (about 15 minutes)

1. Install the **ntfy** app and subscribe to a long random topic, for example `office-k3x9q27fz`.
2. Make a free GitHub account and a new **public** repository.
3. Add every file in this folder. In GitHub choose Add file, Create new file, type the full path as the name
   (for example `.github/workflows/scan.yml`) and paste the contents. Upload the two icon images as files.
4. Settings, Secrets and variables, Actions: add `NTFY_TOPIC` (your topic).
5. Actions tab, scan, Run workflow. You should get a "Scan test" notification listing all six markets.
6. Settings, Pages: deploy from the main branch. Open the page link on your phone and install it.

## Know the limits

- Yahoo Finance has no official API for this. It can change or block GitHub's servers at any time. If that
  happens the scanner logs it and the app keeps showing the last good results.
- Gold, Dow and Nasdaq come from futures, so prices differ a little from your broker's CFDs. Use the signal
  as a heads-up and check your own chart before trading.
- GitHub can delay scheduled runs by several minutes. For instant alerts on your own charts use
  `SMC_Scanner.mq5` with `InpPush` on.
