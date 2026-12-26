# OAuth app readiness guides

Composio APM (Integrations) take-home · Harshita Upadhyay

A developer building an agent integration usually needs one answer before writing code: **can users outside my own account connect to this app today, and if not, what is in the way?** This project answers that with a library of setup and approval guides and a live agent that researches any other app on request.

Approach note: [`docs/approach-note.pdf`](docs/approach-note.pdf) · Development notes: [`DEVELOPMENT.md`](DEVELOPMENT.md)

## What it does

- **Guide library (8 apps):** GitHub, Notion, Slack, HubSpot, Zoom, Microsoft 365, LinkedIn and Google, chosen so each kind of approval process appears once, from no review (GitHub) to a paid security assessment (Google restricted scopes).
- **Live lookup:** type any app name or website. The server asks Claude, with web search turned on, to read the provider's current developer docs and return a guide in the same structure. Each new guide is saved to `data/guides.json`, so the next lookup opens instantly.
- **Every guide shows:** difficulty (1–5), a one-line verdict, time to work in your own account vs. time until public users can authorize, a timeline split by phase and owner, requirements, steps tagged *agent / you / both*, nuances, common blockers with fixes, and evidence (tested, sourced, uncertain).
- **Know what to do next:** a Start here / Next step box points to the first unfinished step, and steps can be ticked off as you go.
- **Shareable:** each guide has its own link (`#app-<id>` or `#gen-<id>`) and can be copied as Markdown.

## Run it

Needs Node.js 18 or later. There are no npm dependencies.

```bash
cp .env.example .env        # then add your ANTHROPIC_API_KEY to .env
npm start                   # http://localhost:3000
```

In VS Code: open the folder, open `server.js`, press **F5** and choose **Node.js**. The server reads `.env` itself.

Without a key, the library and saved guides still work; only the live lookup is turned off.

## Project layout

```
server.js            Node server: static files + /api routes + research agent
public/index.html    The page (library, guide view, lookup form)
public/guides.js     The 8 researched library guides
data/guides.json     Guides written by the live agent (Calendly included)
docs/approach-note.pdf
```

### API

| Route | Purpose |
|---|---|
| `GET /api/health` | Whether the live agent is configured |
| `GET /api/guides` | All saved generated guides |
| `GET /api/guides/:id` | One saved guide |
| `POST /api/generate` `{ "q": "Calendly" }` | Research an app and save the guide |

## Tested, sourced, uncertain

- **Tested:** no OAuth app was registered or submitted for review with any provider. Every guide's *tested* list is empty for that reason, and the server forces it to empty for generated guides.
- **Sourced:** library content comes from each provider's developer documentation and published review times; links are in each guide.
- **Uncertain:** each guide lists what the docs leave vague or what is likely to change.
- The live lookup was checked end to end with Calendly (about 30 seconds, 10 cited sources).

## Next steps

1. Run real submissions for Google, Microsoft and LinkedIn and record actual wait times.
2. Ask developers how long approval took them and show that next to the official figure.
3. Re-check sources on a schedule and flag guides whose source pages changed.
4. Measure time from opening a guide to the first outside user authorizing the app.
