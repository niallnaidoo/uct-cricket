# UCT Cricket Club — Website

The official website of the **University of Cape Town Cricket Club** — the oldest university cricket club in South Africa.

A static site (plain HTML/CSS/JS, no build step) covering fixtures, squads, the venue, history, alumni, research, partnerships and a live match centre.

## Pages
- **Home** — hero, upcoming fixtures, latest results, photo carousel
- **Management** — professional management team, coaching team, student committee
- **Players** — squad filters (Men's 1st, Women's 1st, U20, Feeder) + season gallery + "Join the Club" form
- **Venue** — The UCT Oval, with a venue-hire booking form
- **History**, **Alumni**, **Research**, **Partnerships**, **Live**

## Run locally
Any static file server works, e.g.:

```bash
python3 -m http.server 3400
```

then open <http://localhost:3400>.

## Hosting
Published with **GitHub Pages** from the `main` branch. Because all asset paths are relative, it works both at the repo root and under a project subpath.

## Adding content
- **Logo** — `Logo/uct-logo.png`
- **Photos** — web-optimised images live in `Photos/web/`
- Placeholder text (fixtures, results, names, "TBC" fields) is ready to be replaced with real content.
