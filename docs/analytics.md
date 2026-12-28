# Analytics reporting

The shared `assets/js/analytics.js` sends page views to `G-7VD1EYD8FM` only after consent, on the production domains. Page titles, content groups and canonical reporting URLs are explicit, rather than inferred from inconsistent legacy titles.

| Reporting path | Page label (followed by “\| Rektopuss Media”) | Content group |
| --- | --- | --- |
| `/` | Sākumlapa | Sākumlapa |
| `/saderam/` | Saderam? | Šovi |
| `/svece/` | Svece | Interaktīvās lapas |
| `/bonusi/` | Bonusi un atlaides | Piedāvājumi |
| `/asv/` | ASV TRIPS v2 — Ziedojumi | Ziedojumi |
| `/smm/` | Sociālo tīklu pārvaldība un video saturs | Pakalpojumi |
| `/smm/paldies/` | Paldies par ziņu | Pakalpojumi |
| `/upene/` | U-PENE — Tavs upeņu mirklis | Produkti |
| `/turnirs/` | 3x3 hokeja turnīrs — Rezultāti | Turnīri |
| `/turnirs/schedule.html` | 3x3 hokeja turnīrs — Spēļu grafiks | Turnīri |
| `/giveaway/` | Skaties un laimē — Balvas | Piedāvājumi |
| `/watchmewin/` | WatchMeWin — Pāreja uz partnera lapu | Piedāvājumi |

`www`, directory URLs and `index.html` variants report under `https://rektopussmedia.com`. `/donations/` is the same campaign as `/asv/` and reports under `/asv/`. This normalization changes reporting, without redirecting visitors.

Known internal referrers preserve their normalized page path. External referrers retain the origin only. Page URLs exclude queries and fragments. Standard UTM labels are passed separately using Google's `campaign_*` fields, with source/medium lowercased; arbitrary parameters are excluded. Use campaign labels, never personal information, in UTM values.

All 13 public HTML documents are tracked after analytics consent, with 12 reporting identities because `/donations/` shares `/asv/`. U-PENE uses the same site-wide consent choice and shows the cookie banner when no valid choice exists. Local previews, `?test` campaign previews, OBS overlays and the tournament admin are untracked. Unknown routes require a deliberate entry in the reporting map. The former `/3x3/` registration page is no longer present in this checkout.

No Google Analytics script or measurement queue is created before an explicit acceptance or a valid saved acceptance. Rejection, withdrawal and expiry disable tracking, update an already-loaded Google tag to denied consent, and remove accessible analytics cookies. Reacceptance restores consent without injecting another Google script or issuing another initialization page view.

There is one automatic page view per tag initialization, with no additional manual page-view call. Policy dialogs and consent controls do not generate page views. Google's automatically collected/enhanced-measurement event names are managed by Google and the property's settings. No new lead, purchase or donation-completion events are asserted: a thank-you page visit or an outbound payment click alone does not verify a transaction.

## Button and link clicks

Functional actions use `data-analytics-action` or predefined selectors. Unmapped buttons and links use generic labels. A shared capture listener records `button_click` only while consent is valid, on tracked production pages. It works for keyboard activation, nested icons and buttons rendered later by the donation dashboard. It does not delay or change navigation.

Event parameters:

| Parameter | Meaning |
| --- | --- |
| `button_id` | Stable action ID, e.g. `open_usa_campaign`, `social_instagram`, `donate` |
| `button_label` | Curated Latvian label, e.g. “Atvērt ASV ziedojumu kampaņu” |
| `page_title`, `page_location`, `content_group` | The page's standard reporting identity |

Coverage includes the home-page cards and social links, partner offers and bonus rules, donation buttons and campaign video links, SMM navigation/contact buttons and service descriptions, giveaway links, the partner redirect fallback, and the schedule reset button. Each SMM service has its own action ID. Pages with Analytics disabled remain untracked. The registration form inside Google's cross-origin iframe cannot be observed by this page's click listener. Privacy controls and age-gate answers are excluded.

Privacy/consent controls are excluded. Events do not copy visible button text, form values, donor records, email addresses or target URLs; only allowlisted action labels are sent. A send-message click is an attempt, and a donation click opens the payment page; neither is counted as a completed lead/payment.

In GA Admin → Data display → Custom definitions, create **event-scoped** dimensions for `button_id` (“Pogas ID”) and `button_label` (“Pogas nosaukums”). Then filter an Exploration to `Event name = button_click`, use Page title and Pogas nosaukums as rows, and Event count as the metric. This account-level step has not been performed. Google may also emit its own outbound `click` events through Enhanced Measurement; use `button_click` alone for this breakdown rather than adding both event counts together.

## GA4 report setup

In the same Custom definitions screen, check for existing event dimensions first. Register missing parameters once per property. Use **Total users** to count distinct measured users for an action and **Event count** for repeats. A person using two browsers may count twice. Consent version 2 asks returning visitors to choose again. No actions before opt-in are replayed.

| Event parameter | Suggested label | Example |
| --- | --- | --- |
| site_route | Lapas ceļš | /donations/ or /asv/ |
| button_area | Pogas atrašanās vieta | header, main, dialog |
| content_id | Saturs | team-reveal, store_3, video_2 |
| episode_id | Sērija | S1 |
| episode_type | Sērijas veids | show, demo |
| question_id | Jautājums | Q1 through Q15 |
| round_id | Pārskata kārta | R1 through R3 |
| percent_scrolled | Ritinājums | 25, 50, 75, 90, 100 |

### Reports to save in Explore

1. **Lapas un pogas**. Rows by site_route, button_label and button_area. Filter button_click. Add Total users and Event count. Use page_view separately to measure reach.
2. **Saderam?**. Filter site_route to /saderam/ and episode_type to show. Use an ordered funnel of episode_view → game_start → answer_submit → game_complete. Break down by episode_id. For people who actually played, use Total users on answer_submit, including returning players. Count game_restart, game_resume and results_revisit separately. A restored final screen never sends game_complete. Compare question_view, answer_submit and answer_reveal by question_id for drop-off. result_shared means the browser share operation resolved. game_error indicates a failed load.
3. **Saturs**. Rows by site_route, Event name and content_id. image_view and video_impression require 50% intersection, section_view 10%. Each eligible asset counts once per document. These are visibility estimates without a minimum duration. CSS backgrounds, map tiles and actions inside third-party frames are outside coverage. Use scroll_depth with percent_scrolled for reading depth.
4. **Darbības**. Filter button_click by candle_add or candle_clear. Inspect candle_place, candle_move and candle_remove separately. filter_change identifies the control without the value. contact_submit indicates a browser submission attempt.

Export each exploration as aggregate CSV with dates, filters, rows, Total users and Event count. Keep daily user counts separate from whole-period unique users. Avoid exporting individual user identifiers. Check [Google’s custom dimensions guide](https://support.google.com/analytics/answer/14240153) before setup.

## Verification and limits

Run `node --test tests/privacy.test.cjs` with `jsdom` available. Tests cover every tracked document, consent, aliases, referrals, campaign attribution and preview exclusions.

These changes apply to future collection after deployment. Previously recorded titles/URLs are not rewritten. The live dashboard, Enhanced Measurement settings, key events, filters and any account-level event transformations were not accessible during this source review. Validate the deployed changes in GA DebugView/Realtime with consent granted.

WatchMeWin immediately redirects externally and suppresses the automatic consent banner. It only collects Analytics when the visitor has already accepted on this site; a missing or rejected choice leaves tracking disabled. A page-view request can be lost during navigation; it must not be treated as a guaranteed partner conversion. Retention settings are also controlled in the Analytics account.

References: [Google's page-view guide](https://developers.google.com/analytics/devguides/collection/ga4/views), [configuration fields](https://developers.google.com/analytics/devguides/collection/ga4/reference/config).
