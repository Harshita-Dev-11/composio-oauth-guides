# Development notes: OAuth app readiness guides

Composio APM (Integrations) take-home · Harshita Upadhyay · December 2026

This document records how the project was built: the problem framing, research method, product and technical decisions, how it was tested, and what remains open.

---

## 1. Brief and problem framing

**Brief (summarised):** build a working experience that gives developers guidance on setting up and getting approval for OAuth apps. It should include a library of guides for a few varied apps and a live agent that investigates any submitted app and writes a shareable guide in real time. Guides must show difficulty, time and effort including approval waits, requirements and nuances, what an agent can do versus where a human takes over, and be clear about what is tested, sourced or uncertain.

**The user's real question.** A developer adding an integration to an agent product needs one answer before writing code:

> Can people outside my own account connect to this app today, and if not, what is in the way?

Registering an OAuth client usually takes under an hour. The expensive and poorly documented part is everything after: scope verification, partner programmes, marketplace queues, security assessments and tenant admin consent. These are spread across several provider pages and often discovered only after the build. The product is built around surfacing that gap early.

**Two readiness states.** Every guide separates:
- **Working in your own account:** how long until the developer can test with their own login.
- **Ready for public users:** how long until any outside user can authorize the app.

Most confusion in provider docs comes from blending these two, or from treating "listed in the marketplace" as "usable by others".

---

## 2. Research method

### 2.1 Choosing the library apps

Apps were chosen to cover each distinct approval model once, rather than picking the eight most popular names:

| Approval model | App | Difficulty |
|---|---|---|
| No review at all | GitHub | 1 |
| Review only for an optional listing | Notion | 1 |
| Unlisted public distribution, optional marketplace review | Slack | 2 |
| Install-count gate before listing | HubSpot | 2 |
| Beta approval for outside testers, then marketplace review | Zoom | 3 |
| Publisher verification and tenant admin consent | Microsoft 365 (Entra ID / Graph) | 3 |
| Partner vetting for most APIs | LinkedIn | 4 |
| Scope verification and paid third-party security assessment | Google | 5 |

### 2.2 Sources and rules

- Each guide was written from the provider's own developer documentation and published review timelines. Links are stored in `evidence.sourced`.
- Forums and third-party articles were used only for timing where providers publish nothing, and are labelled as such.
- Where no figure is published, the timeline uses `null` with a short phrase (for example "no fixed timeline") instead of an estimate.
- Anything vague, contradictory or likely to change is listed in `evidence.uncertain`.

### 2.3 Difficulty scale

| Score | Meaning |
|---|---|
| 1 | No provider review before outside users can authorize |
| 2 | Usable without review; review only for an optional listing or after a usage threshold |
| 3 | A provider approval step (beta access, publisher verification) before broad use |
| 4 | Partner vetting or contract for most useful APIs |
| 5 | Security assessment or similar paid, multi-week process for key scopes |

---

## 3. Guide data model

All guides, hand-written or generated, share one structure. This keeps the page, the Markdown export and the live agent consistent.

```json
{
  "id": "slack",
  "name": "Slack",
  "site": "slack.com",
  "category": "Messaging",
  "difficulty": 2,
  "label": "Easy to medium",
  "verdict": "Two sentences: how easy it is and the main gate.",
  "ready": { "own": "...", "public": "..." },
  "timeline": [
    { "phase": "Create the app", "lo": 0.5, "hi": 1, "unit": "hours", "who": "you" }
  ],
  "requirements": ["..."],
  "steps": [{ "t": "Short step", "who": "agent | you | both", "d": "Detail" }],
  "nuances": ["..."],
  "blockers": [{ "issue": "...", "fix": "..." }],
  "agent": ["What an agent can do"],
  "human": ["What the developer must do"],
  "evidence": { "tested": [], "sourced": [{ "t": "Title", "u": "https://..." }], "uncertain": ["..."] }
}
```

Field decisions:
- **`timeline` uses ranges (`lo`, `hi`)**, because provider SLAs are ranges and real waits vary. `unit: "none"` marks a step with no wait; `null` values mark "no published time" and render as a striped bar.
- **`who` on every step and phase** (agent, you, both, none) answers the brief's "what can an agent do vs. where a human takes over" at the level of individual steps, not as a general statement.
- **`evidence.tested`** lists only what was done hands-on. It is filled for GitHub and empty elsewhere; the server always empties it for generated guides (see section 6).

---

## 4. Architecture

```
Browser (public/index.html)
   │  GET  /api/guides, /api/guides/:id
   │  POST /api/generate { q }
   ▼
Node server (server.js, no dependencies)
   ├── serves public/ (page + guides.js library)
   ├── reads/writes data/guides.json (saved generated guides)
   └── calls Claude Messages API with the web_search tool
```

### 4.1 Front end (`public/index.html`)

- Single page, no framework or build step.
- **Library view:** card grid with difficulty meters and Easy / Medium / Hard filters.
- **Guide view:** verdict, readiness panel, timeline bars, steps with role badges, requirements and nuances, blockers, agent vs human, sources and evidence.
- **Routing by URL hash:** `#app-<id>` for library guides and `#gen-<id>` for generated ones, so every guide has a shareable link.
- **Copy as Markdown** turns any guide into text for a ticket, doc or README.
- **Start here / Next step:** each guide highlights the first step not yet done. Steps can be ticked off; progress is kept in the browser (per guide), so a developer can come back and continue.
- All dynamic text is escaped before rendering, and only `https://` links are rendered as links.

### 4.2 Server (`server.js`)

- Built on Node's `http` module with built-in `fetch`; no npm packages to install.
- Reads `.env` on start, so it runs the same way from the terminal, `npm start` or VS Code's Run (F5).
- **`POST /api/generate`:**
  1. Normalises the app name into an id (`slug`).
  2. Returns the saved guide if one exists, so repeat lookups are instant and free.
  3. Refuses a second request for the same app while one is in progress.
  4. Calls Claude with the research prompt and the `web_search` tool (up to 8 searches). If the model pauses mid-research (`stop_reason: pause_turn`), the server continues the turn, up to 3 times.
  5. Extracts the JSON guide, merges cited URLs from the search results into `evidence.sourced` (https only, max 10), forces `evidence.tested` to empty, stamps the date and saves it.
- The API key stays on the server and is never sent to the browser.

### 4.3 Research prompt (summary)

The agent is asked to read the provider's current official developer docs and report: how to register an OAuth app, available scopes, whether any review, verification, partner approval, listing or security assessment is needed before outside users can authorize, how long each step takes, and common blockers. Rules in the prompt:
- Prefer official docs; use forums only for timing and say so.
- Never invent a review time; use `null` with a phrase when none is published.
- Cite at least two real sources.
- Put anything unconfirmed in `uncertain`; `tested` must be empty.
- Write in a neutral, impersonal tone.
- If the app has no public OAuth, say so and suggest the closest alternative.

---

## 5. Build log

| Step | What was done |
|---|---|
| 1 | Read the brief and broke it into required outputs: library, live agent, shareable guides, difficulty, time, requirements, agent vs human, evidence labels. |
| 2 | Researched approval processes across providers and picked 8 apps covering each approval model. |
| 3 | Designed the guide data model and difficulty scale. |
| 4 | Wrote the 8 library guides from provider docs (`public/guides.js`). |
| 5 | Built the page: library grid, filters, guide view, timeline bars, role badges, copy link and Markdown export. |
| 6 | Fixed timeline labels: minutes for sub-hour phases, "Up to N" when the lower bound is zero, plain phrase when no time is published. |
| 7 | Built a hosted version with a live agent and shared storage, and checked it end to end with Calendly. |
| 8 | Noticed generated text used first person ("I found"); added an impersonal-tone rule to the prompt and corrected the saved Calendly guide. |
| 9 | Moved the project to a standalone Node server with a file store, so it runs locally in VS Code with an Anthropic API key. |
| 10 | Wrote the README, approach note and this document. |
| 11 | Cross-checked the build against the brief. Added the Start here / Next step box and step tick-offs, so a developer always sees what to do next. |
| 12 | Re-checked key figures against current provider sources and corrected three guides: Zoom (December 2026 review response times and beta sharing limits), HubSpot (initial listing review within 10 business days) and Google (brand verification of 2–3 business days). |
| 13 | Registered a test GitHub OAuth app to check the guide by doing; corrected the redirect URI limit and added the consent-screen trust labels. |
| 14 | Ran the live agent on asana.com and recorded it as a demo for the README. |
| 15 | Tested Slack and Google hands-on on personal accounts (the owner created the Slack workspace and accepted Google's terms). Findings added to both guides. The static site now explains how to run the agent instead of linking to the author's private copy. |

---

## 6. Testing

| Check | Result |
|---|---|
| Page loads with no script errors (headless Chromium) | Passed |
| Library shows 8 guides; filters work | Passed |
| Library lookup by name opens the existing guide instead of calling the agent | Passed |
| Saved generated guide (Calendly) loads from `/api/guides` and by direct link | Passed |
| `/api/generate` end to end with a mocked Claude response: parse, merge citations, force `tested` to empty, save | Passed |
| Path traversal attempt on static files returns 404 | Passed |
| Server reads `.env` and reports agent status on `/api/health` | Passed |
| Live agent against the real Claude API (hosted version, Calendly) | Passed: about 30 seconds, full guide, 10 sources, 6 uncertain items |
| Live agent, second run (hosted version, input `asana.com`) | Passed: about a minute, full guide, 10 sources, 6 uncertain items; recorded in `docs/evidence/live-agent-demo.gif` |
| Live agent against the real Claude API from the local server | Not yet run; needs an API key in `.env` |
| Mobile layout (headless phone-size viewport) | Checked visually |
| Next step box updates when a step is ticked, and progress survives a reload | Passed |
| Static copy on GitHub Pages loads the library and the saved Calendly guide without the server | Passed |

**Hands-on provider test (GitHub, 26 Dec 2026):**

| Check | Result |
|---|---|
| Register an OAuth app | Created instantly, Client ID issued, no review step |
| Registration form | Up to 10 redirect URIs, optional wildcard matching, Expire user access tokens on by default |
| Client secret | None until generated on the app page |
| Authorize URL with registered redirect URI | Consent screen shown immediately, with trust labels for a new app (not owned by GitHub, created less than a day ago, fewer than 10 users); authorization not completed |
| Authorize URL with unregistered redirect URI | Rejected: "The redirect_uri is not associated with this application" |

This test corrected the guide, which had said OAuth apps allow only one callback URL. Screenshot: `docs/evidence/github-consent-screen.jpg`.

**Hands-on provider test (Slack, 26 Dec 2026, personal workspace):**

| Check | Result |
|---|---|
| Create new app | Created instantly with no review; dialog offers templates, manifest import and a ready-made coding-agent prompt |
| Manage Distribution checklist | Features enabled, OAuth redirect URL, hard-coded information removed (self-declaration), HTTPS |
| Share link before a redirect URL | Disabled until one HTTPS redirect URL is saved |
| Activate public distribution | Worked immediately; Add to Slack button and shareable authorize URL shown; no review |
| Marketplace Agreement banner | Only needed for Marketplace listing; not accepted |

**Hands-on provider test (Google, 26 Dec 2026, personal account):**

| Check | Result |
|---|---|
| First visit to Google Cloud | Owner accepted Google Cloud Terms of Service and picked a country |
| Google Auth Platform setup | Four steps; final step needs agreement to the Google API Services User Data Policy (ticked by the account owner) |
| Audience | Internal only for Workspace organisations; personal account must use External, which starts in Testing |
| Testing mode | 100-user cap over the app's lifetime, test users only; Publish disabled until Branding is complete |
| Create Web OAuth client | Instant; client secret shown once only; settings may take 5 minutes to a few hours; new "AI-powered agent" option |
| Sensitive or restricted scopes | Not submitted; review and CASA steps remain sourced |

Screenshots: `docs/evidence/slack-distribution-active.jpg`, `docs/evidence/google-audience-testing.jpg`.

**What "tested" does not cover:** Notion, HubSpot, Zoom, Microsoft and LinkedIn were not tested hands-on, because they need business accounts, paid partner programmes or review submissions. Google's sensitive-scope review and CASA were not submitted. These claims are sourced from documentation.

---

## 7. Known limitations

- Provider policies change often (Google restricted scopes, Zoom beta process, LinkedIn partner tiers). The library reflects documentation as read in December 2026.
- Generated guides depend on what the agent finds and can be wrong; they are labelled as generated and sourced, never tested.
- The local file store suits one server; a shared deployment would need a database.
- A new guide takes roughly 30–60 seconds and uses API credit; saved guides are reused to keep this low.

---

## 8. Path to 100 guides

The brief's goal is 100 apps. The same pipeline scales without changing the page:

1. **Seed list:** pick 100 apps by integration demand (for example the most requested toolkits on an integrations platform), grouped by approval model.
2. **Generate:** run the live agent over the list in batches; every draft uses the same structure and lands in `data/guides.json`.
3. **Review queue:** a person checks each draft's sources, difficulty score and timeline before it joins the library; drafts with thin sources or many uncertain items get priority.
4. **Test where practical:** for providers with self-serve sign-up, an agent registers a test OAuth app and records what actually happened (fields asked for, warnings shown, whether outside users can authorize), which moves claims from sourced to tested.
5. **Keep fresh:** re-run the agent on a schedule and flag guides whose answers or sources changed.

## 9. Next steps

1. **Sourced → tested:** run real submissions for Google, Microsoft and LinkedIn and record actual waits.
2. **Real wait data:** ask developers how long approval took and show that next to the official figure.
3. **Freshness:** re-check sources on a schedule and flag guides whose source pages changed.
4. **Feedback:** a "this is wrong" control on each guide, feeding a review queue.
5. **Metric:** time from opening a guide to the first outside user authorizing the app.

---

## 10. Running locally

```bash
cp .env.example .env      # add ANTHROPIC_API_KEY
npm start                 # http://localhost:3000
```

Or in VS Code: open the folder, open `server.js`, press **F5** and choose **Node.js**.
