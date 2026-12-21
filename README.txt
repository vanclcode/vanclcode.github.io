Skin Deep: Turing pattern background

Files: index.html, style.css, script.js, turing-settings.json (example)
Upload them all to the same folder on your host.

Using your own defaults:
1. Open the page, adjust the controls, press "Export JSON".
2. Save the result as turing-settings.json (replace the example file).
3. In script.js, near the top, change
     var SETTINGS_URL = null;
   to
     var SETTINGS_URL = "turing-settings.json";
   (or paste the JSON into INLINE_SETTINGS instead).
When defaults are used, the controls are hidden and only the
"Background settings" link in the footer opens them.

Note: loading the JSON file needs a web server (or your host); opening
index.html straight from disk blocks it in most browsers. INLINE_SETTINGS
works from disk too.
