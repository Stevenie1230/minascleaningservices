# minascleaningservices.net

The website for Mina's Cleaning Services. Plain HTML, CSS and JavaScript with nothing to build: GitHub Pages serves these files as they are.

- `index.html`: all the text, the services and the contact details
- `styles.css`: colors, type and layout
- `main.js`: the client type picker (production, residential, private and commercial), the services filter and the quote form
- `intro.js`: the foggy window intro. A squeegee writes MINA'S through the fog, then clears the window. It plays once per visit, can be skipped, and is off for visitors who ask for less motion or whose browser has no WebGL 2. It uses `images/view.jpg`, `images/view-fog.jpg` and `images/squeegee-*.webp`.
- `logo.svg`, `favicon.svg`: the logo, traced from a 500 px PNG. Replace them if the original vector file turns up.
- `images/`: photos. The current ones are licensed stock, credited in the page footer. Swap in real job photos under the same file names, then update the credits.
- `og.png`: the picture shown when someone shares the link
- `CNAME`: ties the site to its domain. Don't delete it.

The phone number and email appear in several places in `index.html`, and once in `main.js`. Search for them and change every one.

The quote form writes an email in the visitor's own email app. Nothing is stored or sent by the site itself.

To preview: run `python3 -m http.server` in this folder and open http://localhost:8000.
