# Unity Developer Portfolio

[Open the portfolio in English](https://aboutme.podvallove.org/?lang=en) · [Reviewed application revision](https://github.com/ofeerist/AboutMe/commit/a7cdacbc1d885542ccda35c51859a6faa7f09bbf) · [Cloudflare build result](https://github.com/ofeerist/AboutMe/runs/143534110588)

## 1. Requirements review

Visitors can learn about the developer and try his Unity shader studies on a single page. An instructor with the supplied account can see additional work in the same sections. The scope covers one account, three interface languages and deployment to Cloudflare Workers. Account registration and in-browser project editing are outside this release.

| ID | User story | Acceptance criterion | Priority | Status |
| --- | --- | --- | --- | --- |
| R01 | As a guest, I want to explore the public portfolio. | The homepage shows two demos, three project credits, two engineering notes and education. Its HTML contains no private asset paths. | Core | Implemented |
| R02 | As a visitor, I want to choose a language. | EN, RU and KK change the navigation and demo controls. The choice persists when I revisit the homepage. | Core | Implemented |
| R03 | As a player, I want to try a shader. | I can trigger a sonar pulse, change its speed with the keyboard and reset it to 30. | Core | Implemented |
| R04 | As an instructor, I want to sign in with the supplied account. | A wrong password produces an error. Valid credentials return me to the homepage in my selected language. | Core | Implemented |
| R05 | As an instructor, I want to see additional work in context. | A third demo follows the public pair. Two projects and three engineering notes follow the public entries. A portrait appears in the profile. | Core | Implemented |
| R06 | As a phone user, I want to read the page and reach its navigation. | At the tested widths of 360, 390 and 1280 px, the page fits the viewport and all navigation links remain within its bounds. | Core | Implemented |
| R07 | As the owner, I want private files to require an active session. | An authenticated portrait response has a no-store directive. After sign-out, the page shows two demos and direct requests for the portrait and private JavaScript return HTTP 401 with empty bodies. | Core | Implemented |
| R08 | As an instructor, I want to open the portfolio from a public link. | The HTTPS homepage returns 200, displays the demos and links to the sign-in form. | Core | Implemented |

**Remaining backlog item.** Present the portfolio and record the instructor’s decision for each checkpoint. Record any requested change as a backlog item with an acceptance criterion. Instructor approval is pending.

## 2. Design review

### Sitemap and access

| Route | Guest | Signed-in visitor |
| --- | --- | --- |
| Homepage `/` | Profile, shader lab, experience, engineering notes and education | The same sections in the same order, with extra entries at the end of the relevant lists |
| `GET /login` | Two-field sign-in form | Redirect to the homepage |
| `POST /login` | Validate credentials and establish a session on success | Submitting valid credentials starts a new session |
| `POST /logout` | Return to the homepage | End the session, expire the cookie and return to the homepage |
| `/private` | Redirect to sign-in | Redirect to the third demo on the homepage |
| `/private/<file>` | HTTP 401 | Serve an allowed file from the encrypted bundle |

### Wireframes

```text
Guest homepage              Signed-in homepage           Sign-in form
Menu | language | Sign in   Menu | language | Sign out   Home link | language
Name | biography            Name | portrait and bio      Heading and instructions
Shader 1                    Shader 1                     Username [          ]
Shader 2                    Shader 2                     Password [          ]
                            Shader 3                     [ Sign in ]
Experience     3 projects   Experience     5 projects    Error after invalid entry
Engineering    2 notes      Engineering    5 notes
Education                   Education
```

On narrow screens, the profile and the shader preview use a single-column layout. Navigation links can wrap onto a second row. The reading order stays the same.

### UML sequence diagram

```mermaid
sequenceDiagram
    actor U as Visitor
    participant B as Browser
    participant W as Cloudflare Worker
    participant V as Encrypted bundle
    participant S as Session Durable Object
    U->>B: Submit sign-in form
    B->>W: POST /login
    alt Invalid credentials
        W-->>B: HTTP 401 and sign-in error
    else Valid credentials
        W->>V: Open bundle with password-derived key
        W->>S: Store key and session expiry
        W-->>B: Set session cookie and redirect (303)
        B->>W: GET / with cookie
        W->>S: Read active session
        S-->>W: Return key
        W-->>B: Render homepage with additional work
        B->>W: POST /logout
        W->>S: Delete session data
        W-->>B: Expire cookie and redirect to homepage (303)
    end
```

The Worker renders HTML and authorizes each private asset request. The browser runs the WebGL demos. Cloudflare serves public assets from `public/`. Each session lasts up to four hours. Git contains the encrypted bundle. The owner keeps the editable originals and sign-in details in the local working copy.

**Localization plan.** Provide English, Russian and Kazakh versions of navigation, forms, errors, descriptions, control labels, hints and technical notes. Public page copy lives in `server/pages.js`. Public demo labels live in `public/scene-copy.js` and `public/exhibit.js`. Update private translations before packing the bundle. The Worker checks the explicit language parameter first, then the saved cookie, then browser preferences. Russian is the fallback. T02 exercises the visible switcher and revisits the homepage.

## 3. Prototype review

The first responsive portfolio appeared in `10f6414`, interactive studies in `df6e9a0` and the deployment configuration in `ff08e69`. Revision `413f588` introduced sign-in and three languages. The application version reviewed here is `a7cdacb`. The README gives the local preview command.

| Repository component | Responsibility |
| --- | --- |
| `public/` | Styles, public images, WebGL rendering and controls |
| `server/worker.js`, `server/pages.js` | Routing, sessions, language selection and HTML rendering |
| `server/crypto.js`, `server/vault.json` | Key derivation and encrypted content |
| `scripts/private.mjs` | Pack and restore private materials locally |
| `wrangler.jsonc` | Static assets, session storage and sign-in rate limiting |
| `tests/portfolio_e2e.py` | Local browser scenarios and a guest check on the deployed site |

| Risk | Mitigation | Remaining exposure or verification |
| --- | --- | --- |
| Previously published content remains in Git history | Publish new private materials in an encrypted bundle. | Earlier public commits remain accessible. The owner must assess the sensitivity of those historical versions. |
| A visitor requests a private file by URL | Check the session on every private file request. | T07 verifies authorized delivery and refusal after sign-out. |
| The password is lost | Keep sign-in details out of Git and provide a local unpack command. | The owner needs a separate password backup to restore the bundle on another computer. |
| A device lacks WebGL or has a small display | Provide a WebGL error message and allow navigation to wrap. | Three Chromium viewport sizes were checked. Physical devices and other browser engines were outside that run. |

## 4. Quality review

The December 3, 2026 run used Chromium 145. T01–T07 ran locally in Russian at 1280 × 840, English at 390 × 840 and Kazakh at 360 × 840. T08 ran separately on the published English site in a guest browser. All 21 local case executions and the live check passed.

| Requirement and test | Observed result |
| --- | --- |
| R01 → T01 | Two public demos appeared in order. Three projects and two notes were present. Guest HTML contained no private resource paths. |
| R02 → T02 | The language persisted. The document language, menu label and slider label matched the selected locale. |
| R03 → T03 | An arrow key changed the speed from 30 to 31. Reset restored 30. The sonar and painting opened without a WebGL error message. |
| R04 → T04 | An incorrect password returned 401 with a visible error. Successful sign-in returned to the homepage in the selected language. |
| R05 → T05 | The page contained three demos, five projects and five notes. Public entries kept their order, the portrait loaded and the engineering link and refresh worked. |
| R06 → T06 | Navigation stayed in the viewport. There was no horizontal page overflow or JavaScript execution error during the scenario. |
| R07 → T07 | The browser received the portrait with no-store. Sign-out restored the guest lists. Both private resource requests returned 401. |
| R08 → T08 | The public HTTPS homepage returned 200 and showed two demos, three language links and a working sign-in form. A guest request for the portrait returned 401. |

### Reproduce the checks

Start `npx wrangler dev` on port 8787 in the first terminal. The local suite uses the owner’s `.portfolio-login.txt`. Run the following commands in a second terminal:

```sh
python -m pip install playwright==1.58.0
python -m playwright install chromium
python tests/portfolio_e2e.py --report /tmp/portfolio-local.json
python tests/portfolio_e2e.py --live --report /tmp/portfolio-live.json
```

The live mode performs guest checks and does not read credentials. On success the process exits with code 0. Each JSON report records the target, browser version, timestamp and completed checks. Russian and Kazakh strings in the test fixtures are expected user-interface labels used to verify those translations.

### Defects, agent review and corrections

| Finding | Correction | Verification |
| --- | --- | --- |
| The first sign-in flow opened a separate page and removed the public work from view. | Revision `9a8938a` returned signed-in visitors to the homepage. | T04 checks the return URL. |
| Private work appeared in its own block. The author wanted the extra shader immediately after the public pair. | Revision `a7cdacb` appended private items to the corresponding public lists. | T05 checks order and counts before and after sign-in. |
| During agent-assisted test review, the first T07 run stopped when a separate HTTP client tried to verify an authenticated image on local HTTP. | Capture the browser’s image response during reload. Check the direct refusal separately after sign-out. | The corrected T07 passed in all three configurations. |

## 5. Launch review

Cloudflare deployed the application from `main`. The live URL, reviewed revision and successful build are linked at the top of this document. The instructor packet contains a report, screenshots, an English-captioned demo and test results. The owner supplies credentials separately.

**Reflection.** A separate private page made it easy to test authentication, but the instructor lost sight of the public projects on sign-in. Moving the content to its own block on the homepage still put the third shader outside the lab. The final layout keeps the public reading order and extends each list in place. The browser suite now compares both states. For a future iteration, the guest and signed-in wireframes should be reviewed together before the routes are implemented.

**Short demonstration.** Open the English homepage, trigger a sonar pulse and visit the lighthouse painting. Sign in, show the profile portrait, then visit the third shader and the two additional experience entries. Sign out and confirm that the public demos remain. For a live Q&A, open the private portrait URL as a guest to show the 401 response.

**Instructor decision.** Evidence for all five checkpoints is ready for review. The instructor records the decision, date and comments after the presentation.
