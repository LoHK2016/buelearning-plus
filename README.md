# BUeLearning Plus

[繁體中文（香港）](README-zh-HK.md)

See which assignments you’ve submitted directly on the HKBU Moodle calendar. This Tampermonkey userscript colours the existing dots beside assignment deadlines.

## Preview

![Example calendar with red dots for unsubmitted assignments, green dots for submitted assignments, and grey dots for unknown or pending statuses.](docs/calendar-preview.png)

| Dot | Meaning |
| --- | --- |
| Red | Not submitted, including drafts and reopened attempts |
| Green | Submitted for grading |
| Grey | Checking the status, or the status is unavailable |

Hover over an assignment name to see its status in text.

## Installation

Tested in desktop Firefox with Tampermonkey.

1. Install Tampermonkey. [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/)
2. Open the userscript from GitHub and select **Install** when Tampermonkey prompts you. [Install BUeLearning Plus](./buelearning-plus.user.js?raw=true)
3. Sign in to HKBU Moodle and reload the Dashboard. Assignment dots appear grey while the script checks their status, then turn red or green. [HKBU Moodle Dashboard](https://buelearning.hkbu.edu.hk/my/)

## How it works and privacy

The script uses your existing Moodle session to look up calendar events and course overviews. A course overview may include grades. The script extracts only assignment IDs and submission statuses from the overview and keeps them in the tab’s memory. Its requests go only to HKBU Moodle.

Moodle may log the background requests as views of the course overview. [Moodle source](https://github.com/moodle/moodle/blob/main/public/course/overview.php#L40-L45)

## Troubleshooting

### Why is a dot still grey?

Grey means the check is in progress or the status is unavailable. If a dot stays grey, check that you’re still signed in to Moodle and reload the Dashboard.

### Why can’t I see the dots?

Make sure **BUeLearning Plus — Calendar submission status** is enabled in Tampermonkey, then open the Calendar on the Moodle Dashboard. Moodle hides assignment names and dots in narrow windows. Widen the Firefox window to see them.
