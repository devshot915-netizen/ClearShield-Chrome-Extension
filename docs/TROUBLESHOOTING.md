# Troubleshooting

## Popup or dashboard does not open

Open `chrome://extensions`, locate ClearShield, select **Errors**, and inspect the service-worker console. Reload the extension after a new build.

## Cosmetic filtering does not run

Cosmetic filtering is off by default and requires optional site access. Enable it from the Rules page and approve the Chrome permission prompt. A newly registered script may run after the next page navigation; reload an already-open page if it does not appear immediately.

## A website stops working

Turn off tracking protection first, then disable ClearShield for that website or add the domain to the allowlist. Custom blocklist entries can block required hosts; remove the problematic domain.

## YouTube playback is affected

Turn off YouTube protection independently. The YouTube ruleset is deliberately small and may become incompatible as the platform changes.

## Statistics show a dash

Network rule-match inspection requires the optional `declarativeNetRequestFeedback` permission. Without it, ClearShield displays no network total. With it, Chrome provides recent matches only, not a lifetime blocked-request count.
