// Library data: researched from official provider documentation, last checked 26 Dec 2026. GitHub was also tested hands-on.
// who: "agent" = an agent can do it, "you" = a human with the account must do it, "both" = agent prepares, human confirms.
window.GUIDES = [
{
 id:"github", name:"GitHub", site:"github.com", category:"Developer tools", difficulty:1, label:"Easy",
 verdict:"Ready in about 10 minutes. An OAuth app needs no review or approval: any GitHub user can authorize it as soon as it exists.",
 ready:{own:"10 minutes", public:"10 minutes (no review)"},
 timeline:[{phase:"Register the app",lo:0.2,hi:0.5,unit:"hours",who:"both"},{phase:"Provider approval",lo:0,hi:0,unit:"none",who:"none"},{phase:"Org owner approval (only if the org restricts OAuth apps)",lo:1,hi:72,unit:"hours",who:"you"}],
 requirements:["A GitHub account (personal, or admin of the organization that will own the app)","Homepage URL and at least one redirect URI (up to 10 allowed)","Scopes are requested at authorization time, not on the registration form"],
 steps:[
  {t:"Choose OAuth app or GitHub App",who:"agent",d:"GitHub recommends a GitHub App for new builds: fine-grained repository permissions, short-lived tokens and several callback URLs. Pick an OAuth app only if you need classic user scopes."},
  {t:"Open Settings > Developer settings > OAuth apps > New OAuth App",who:"you",d:"Requires being signed in as the owning account or org admin."},
  {t:"Fill in name, homepage URL, description and redirect URIs",who:"agent",d:"An agent can prepare these values from your product details; only public information belongs here. Leave wildcard matching off unless you control every matching URL."},
  {t:"Enable Device Flow if the agent runs without a browser",who:"you",d:"Needed for CLI or headless agents that use the device authorization grant."},
  {t:"Generate a client secret and store it in a secrets manager",who:"you",d:"No secret exists until you click Generate a new client secret on the app page; it is shown once."},
  {t:"Implement the web flow with state and PKCE, requesting the fewest scopes",who:"agent",d:"GitHub's docs mark code_challenge (PKCE) as strongly recommended. Expiring user tokens are on by default for new apps, so handle refresh tokens."}
 ],
 nuances:["OAuth apps now accept up to 10 redirect URIs, with optional wildcard matching; older guides that say one callback URL are out of date.","New apps show users trust labels on the consent screen: not owned by GitHub, created recently, fewer than 10 users. Expect some drop-off until the app has history.","Classic scopes are broad: repo grants access to every repository the user can reach.","Organizations with third-party access restrictions hide their data until an org owner approves the app."],
 blockers:[{issue:"Organization data missing after a successful sign-in",fix:"Ask an org owner to approve the app under the organization's third-party access settings."},{issue:"\"The redirect_uri is not associated with this application\"",fix:"Send a redirect_uri that exactly matches one of the registered redirect URIs, or turn on wildcard matching only if you control every matching URL."}],
 agent:["Draft the registration values","Write the OAuth and PKCE code","Pick minimal scopes"],
 human:["Create the app while signed in","Store the client secret","Get org owner approval where required"],
 evidence:{tested:["26 Dec 2026: registered a test OAuth app on a personal account. It was created instantly with a Client ID and no review step.","The registration form accepted up to 10 redirect URIs and had Expire user access tokens switched on by default; no client secret existed until one was generated.","Opening the authorize URL showed a working consent screen immediately, with trust labels: not owned by GitHub, created less than a day ago, fewer than 10 users. Authorization itself was not completed.","An authorize URL with an unregistered redirect_uri was rejected with \"The redirect_uri is not associated with this application\"."],sourced:[{t:"GitHub Docs: Creating an OAuth app",u:"https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app"},{t:"GitHub Docs: Authorizing OAuth apps",u:"https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps"}],uncertain:["Time for an org owner to approve depends entirely on the customer's organization."]}
},
{
 id:"notion", name:"Notion", site:"notion.so", category:"Docs & knowledge", difficulty:1, label:"Easy",
 verdict:"Ready the same day. A public connection can be installed in any workspace once created; Notion's security review applies only if you want a Marketplace listing.",
 ready:{own:"15 minutes", public:"Same day; Marketplace listing adds a review"},
 timeline:[{phase:"Create the public connection",lo:0.25,hi:0.5,unit:"hours",who:"both"},{phase:"Provider approval to use",lo:0,hi:0,unit:"none",who:"none"},{phase:"Marketplace security review (optional)",lo:null,hi:null,unit:"not published",who:"you"}],
 requirements:["A Notion account and workspace","Redirect URI for the OAuth flow","Product details for the public listing form (name, logo, website, privacy policy, terms)"],
 steps:[
  {t:"Open the Developer portal and create a connection",who:"you",d:"Build > Connections. Choose the installation scope: any workspace (public) or selected workspaces."},
  {t:"Pick capabilities instead of scopes",who:"agent",d:"Read, update and insert content; user information with or without email. Choose the minimum."},
  {t:"Add the redirect URI and copy the client ID and secret",who:"you",d:"Keep the secret out of source control."},
  {t:"Implement OAuth; users choose pages in the page picker",who:"agent",d:"The integration only sees pages the user shares during authorization."},
  {t:"Optional: submit for Marketplace listing",who:"you",d:"Requires Notion's security review."}
 ],
 nuances:["Installation scope cannot be changed after creation. To go from selected workspaces to public, create a new connection.","Notion uses a page picker, not OAuth scopes: missing pages are a sharing problem, not a token problem.","Actions are attributed to the integration's bot identity, not the individual user."],
 blockers:[{issue:"object_not_found on a page the user can see",fix:"The page was not shared with the integration; ask the user to re-authorize and add it."}],
 agent:["Choose capabilities","Write the OAuth code and page-sharing prompts"],
 human:["Create the connection","Fill in company and policy details","Submit for Marketplace review if listing"],
 evidence:{tested:[],sourced:[{t:"Notion Developers: Public integrations",u:"https://developers.notion.com/guides/connections-and-tokens/public-integrations/overview"},{t:"Notion Developers: OAuth integrations",u:"https://developers.notion.com/guides/connections-and-tokens/oauth-integrations/overview"}],uncertain:["Notion does not publish a turnaround time for the Marketplace security review.","One Notion page notes the Authorization URL field fills after a public connection is submitted; whether that step is a review gate for unlisted use needs a live test."]}
},
{
 id:"slack", name:"Slack", site:"slack.com", category:"Messaging", difficulty:2, label:"Easy to medium",
 verdict:"Other workspaces can install the app within an hour through unlisted public distribution. A Slack Marketplace listing is optional and adds a review whose estimated turnaround appears in your app settings.",
 ready:{own:"30 minutes", public:"Under an hour unlisted (tested: no review); Marketplace review on top"},
 timeline:[{phase:"Create the app, scopes and redirect URLs",lo:0.5,hi:1,unit:"hours",who:"both"},{phase:"Activate public distribution (unlisted)",lo:0.1,hi:0.2,unit:"hours",who:"you"},{phase:"Marketplace review (optional)",lo:null,hi:null,unit:"shown in app settings",who:"you"}],
 requirements:["A Slack workspace to create the app in","HTTPS for every OAuth redirect URL","Bot and user scopes","For a listing: privacy policy, support channel, listing copy, OAuth state parameter, direct-install redirect to slack.com/oauth/v2/authorize"],
 steps:[
  {t:"Create the app at api.slack.com/apps",who:"agent",d:"An agent can write the app manifest (scopes, redirect URLs, events) for you to paste."},
  {t:"Install to your own workspace and test",who:"you",d:"New apps can only be installed in their home workspace until distribution is on."},
  {t:"Manage Distribution: remove hard-coded tokens and activate public distribution",who:"you",d:"This makes the app installable by other workspaces without a listing."},
  {t:"Implement oauth.v2.access with a state parameter",who:"agent",d:"Store each workspace's token separately."},
  {t:"Optional: submit to the Slack Marketplace",who:"you",d:"Preliminary review of the listing, then a functional review."}
 ],
 nuances:["Broad *:history scopes are unlikely to be approved for a listing without a clear use case.","In preliminary review, each resubmission puts you back in the queue, so fix all feedback in one pass.","Once listed, the live version is locked: scope or config changes need a new review.","Workspaces with app approval turned on need an admin to approve each install.","Deactivating public distribution later removes the app from every workspace that installed it, and they must reinstall if you turn it back on.","Create the test app in a workspace you own: an app created in a company workspace is visible to that workspace's admins."],
 blockers:[{issue:"Add to Slack button and shareable URL are greyed out",fix:"Save at least one HTTPS redirect URL under OAuth & Permissions; the share link stays disabled until one exists."},{issue:"Install blocked by workspace admin approval",fix:"The user requests the app; a workspace admin approves it in the app management settings."},{issue:"Marketplace feedback on scopes",fix:"Drop unused scopes or justify each one against a visible feature."}],
 agent:["Create the app from a manifest, or follow Slack's ready-made coding-agent prompt","Write the manifest","Pick minimal scopes","Write the OAuth handler","Draft listing copy"],
 human:["Create and install the app","Activate distribution","Submit and answer reviewer feedback"],
 evidence:{tested:["26 Dec 2026: created a test app in a personal workspace. The Create new app dialog offers templates (AI agent, starter app), manifest import and a ready-made prompt for coding agents; the app was created instantly with no review.","Manage Distribution showed a 4-item checklist: features enabled, OAuth redirect URL added, hard-coded information removed (a self-declaration checkbox), HTTPS used. Even the install link for your own workspace stays off until a redirect URL is saved.","After adding one HTTPS redirect URL and ticking the declaration, Activate Public Distribution worked immediately: an Add to Slack button and shareable authorize URL appeared, with no review.","The app list shows a Slack Marketplace Agreement banner; it only applies to apps going into the Marketplace and was not needed for public distribution."],sourced:[{t:"Slack: App lifecycle & distribution",u:"https://docs.slack.dev/app-management/distribution/"},{t:"Slack: Marketplace review process",u:"https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide"},{t:"Slack: Marketplace guidelines and requirements",u:"https://docs.slack.dev/slack-marketplace/slack-marketplace-app-guidelines-and-requirements/"},{t:"WorkOS: What shipping an OAuth app on Slack, Microsoft and Atlassian takes (Aug 2026)",u:"https://workos.com/blog/oauth-app-approval-slack-microsoft-atlassian"}],uncertain:["Slack shows the expected review time only inside the submission page, so no fixed figure is given here."]}
},
{
 id:"hubspot", name:"HubSpot", site:"hubspot.com", category:"CRM", difficulty:2, label:"Easy to medium",
 verdict:"Any HubSpot account can install a public app as soon as you create it. A HubSpot Marketplace listing needs at least 3 active installs first and a manual review that can take up to 60 days.",
 ready:{own:"1 hour", public:"1 hour unlisted; listing needs 3 installs plus review"},
 timeline:[{phase:"Developer account and app setup",lo:0.5,hi:1,unit:"hours",who:"both"},{phase:"Reach 3 active unaffiliated installs (listing only)",lo:null,hi:null,unit:"depends on customers",who:"you"},{phase:"Initial listing review (listing only)",lo:0,hi:10,unit:"business days",who:"you"},{phase:"Feedback rounds until approval (listing only)",lo:0,hi:60,unit:"days",who:"both"}],
 requirements:["A free HubSpot developer account and a test account","Redirect URL and required/optional scopes","For a listing: OAuth as the only auth method, 3 active installs in the past 30 days, live support, privacy and terms URLs, setup documentation, and agreement to the App Partner Program terms"],
 steps:[
  {t:"Create a developer account and an app",who:"you",d:"On the current developer platform, apps are created as projects (UI or HubSpot CLI)."},
  {t:"Configure auth: redirect URLs, required and optional scopes",who:"agent",d:"Use optional scopes for features that depend on the customer's HubSpot tier."},
  {t:"Install into a developer test account",who:"you",d:"Confirms the consent screen and scopes."},
  {t:"Implement OAuth with token refresh",who:"agent",d:"Access tokens are short-lived; refresh before expiry."},
  {t:"Optional: build the listing and submit",who:"you",d:"Reviewed manually by HubSpot's Ecosystem Quality team."}
 ],
 nuances:["AI connectors listed on the Marketplace must use user-level permissions and be built with HubSpot's MCP server.","Classic CRM cards stopped being supported for listings on 16 June 2025.","Scopes a customer's tier does not include will fail the install unless marked optional."],
 blockers:[{issue:"Install fails on some customer accounts",fix:"Move tier-specific scopes to optional scopes."},{issue:"Listing kept in draft",fix:"Make listing content integration-specific and document every scope in the shared-data table."}],
 agent:["Map features to scopes","Write OAuth and refresh logic","Draft listing and shared-data table"],
 human:["Create the developer account","Recruit 3 real installs","Accept partner terms and submit"],
 evidence:{tested:[],sourced:[{t:"HubSpot: App Marketplace listing requirements",u:"https://developers.hubspot.com/docs/apps/developer-platform/list-apps/listing-your-app/app-marketplace-listing-requirements"},{t:"HubSpot: App partner set-up",u:"https://developers.hubspot.com/app-partners/set-up"}],uncertain:["HubSpot commits to an initial review within 10 business days and the full feedback process within 60 days; typical end-to-end times are not published."]}
},
{
 id:"zoom", name:"Zoom", site:"zoom.us", category:"Meetings", difficulty:3, label:"Medium",
 verdict:"Works right away inside your own Zoom account. Letting outside users authorize needs either Zoom-approved beta access (3–4 business days) or Marketplace publication. In December 2026 Zoom's Marketplace team put the first review response at about 10 days and the security review at about 10 more.",
 ready:{own:"1 hour", public:"About 1–4 weeks"},
 timeline:[{phase:"Build a general app and test in your account",lo:1,hi:2,unit:"hours",who:"both"},{phase:"Beta approval for outside testers",lo:3,hi:4,unit:"business days",who:"you"},{phase:"Marketplace review to publish",lo:7,hi:20,unit:"business days",who:"you"}],
 requirements:["A Zoom account with developer access","General app: user-managed or admin-managed","OAuth redirect URL and allow list","Minimal scopes, domain validation, test plan, technical design and security information, support and privacy URLs","Production credentials for reviewers on first publish"],
 steps:[
  {t:"Create a General app in the Zoom App Marketplace build flow",who:"you",d:"Choose user-managed or admin-managed; this decides who can install."},
  {t:"Set redirect URL, allow list and scopes",who:"agent",d:"Request only scopes used by visible features: reviewers check this."},
  {t:"Test with development credentials in your own account",who:"both",d:"Private apps inside your account need no review."},
  {t:"Request beta access for outside testers",who:"you",d:"Production > Beta Test. Zoom answers within 3–4 business days."},
  {t:"Complete the publish section and submit",who:"both",d:"Agent drafts the test plan and listing; you validate domains and submit."},
  {t:"Answer review notes, then publish",who:"you",d:"If you chose to publish yourself, click Approve after the app passes."}
 ],
 nuances:["Beta authorization URLs stop working once the app is published.","Beta sharing is capped: 10 outside accounts for account-level apps or 100 users for user-level apps, for up to 90 days including extensions.","Updates to a published app go back through review.","A missing or vague test plan is a common reason for slow reviews."],
 blockers:[{issue:"Outside users cannot authorize during review",fix:"Request beta access while the publish review runs."},{issue:"Rejected for unnecessary scopes",fix:"Remove them or tie each one to a feature in the test plan."}],
 agent:["Pick scopes","Write the test plan and listing","Write the OAuth code"],
 human:["Create the app","Validate domains","Request beta and submit for review"],
 evidence:{tested:[],sourced:[{t:"Zoom: App review process",u:"https://developers.zoom.us/docs/distribute/app-review-process/"},{t:"Zoom: Sharing private and beta apps",u:"https://developers.zoom.us/docs/distribute/sharing-private-and-beta-apps/"},{t:"Zoom: Publish",u:"https://developers.zoom.us/docs/build-flow/publish/"},{t:"Zoom: Authorization URL FAQ (beta limits)",u:"https://developers.zoom.us/docs/distribute/app-submission/authorization-url-faq/"},{t:"Zoom Developer Forum: Marketplace review response times (Zoom Marketplace Operations, Dec 2026)",u:"https://devforum.zoom.us/t/marketplace-app-review-update-current-response-times-and-what-were-doing-about-it/148842"}],uncertain:["The 3–4 business day beta response is in Zoom's docs; Marketplace review times come from a Zoom forum update, not a formal SLA, and change with volume."]}
},
{
 id:"microsoft", name:"Microsoft 365 (Entra ID / Graph)", site:"microsoft.com", category:"Productivity", difficulty:3, label:"Medium",
 verdict:"Registering an app takes minutes. For users in other organizations to consent, the app needs publisher verification (a Microsoft AI Cloud Partner Program account plus a verified domain), and high-privilege Graph permissions always need a tenant admin.",
 ready:{own:"15 minutes", public:"Days to weeks (publisher verification), then per-customer admin consent"},
 timeline:[{phase:"Register a multi-tenant app",lo:0.25,hi:0.5,unit:"hours",who:"both"},{phase:"Partner Program enrolment and publisher verification",lo:null,hi:null,unit:"days to weeks",who:"you"},{phase:"Admin consent in each customer tenant",lo:null,hi:null,unit:"depends on customer",who:"you"}],
 requirements:["A Microsoft Entra tenant","App registration set to accounts in any organizational directory (add personal accounts if needed)","Redirect URIs per platform","Delegated or application Graph permissions","Client secret or certificate","Verified publisher domain and a Microsoft AI Cloud Partner Program ID"],
 steps:[
  {t:"Entra admin center > App registrations > New registration",who:"you",d:"Pick supported account types; multi-tenant for SaaS."},
  {t:"Add redirect URIs and a certificate or secret",who:"you",d:"Secrets expire; set a rotation reminder."},
  {t:"Choose Graph permissions",who:"agent",d:"Prefer delegated, least-privilege permissions. Application permissions always need admin consent."},
  {t:"Set and verify the publisher domain",who:"both",d:"Agent prepares the DNS or file check; you publish it."},
  {t:"Join the Partner Program and add the Partner ID under Branding & properties",who:"you",d:"This gives the blue verified badge on the consent screen."},
  {t:"Give customer admins an admin consent link",who:"agent",d:"Built from your client ID and the adminconsent endpoint."}
 ],
 nuances:["Since November 2020, users cannot consent to new multi-tenant apps from unverified publishers; tenant consent policies may tighten this further.","Entra ID B2C tenants do not support publisher verification.","Consent can be flagged as risky without a verified publisher (AADSTS900941)."],
 blockers:[{issue:"Need admin approval prompt for every user",fix:"Send the tenant admin the admin consent link, or reduce to user-consentable delegated permissions."},{issue:"Publisher verification fails",fix:"Use an MFA-enabled account in a tenant associated with the Partner Program account."}],
 agent:["Pick least-privilege permissions","Generate the admin consent link","Prepare domain verification"],
 human:["Register the app","Enrol in the Partner Program","Verify the domain","Win admin consent at each customer"],
 evidence:{tested:[],sourced:[{t:"Microsoft Learn: Mark app as publisher verified",u:"https://learn.microsoft.com/en-us/entra/identity-platform/mark-app-as-publisher-verified"},{t:"Microsoft Learn: Application consent experience",u:"https://learn.microsoft.com/entra/identity-platform/application-consent-experience"},{t:"Microsoft Entra blog: Publisher verification and consent policies",u:"https://techcommunity.microsoft.com/t5/microsoft-entra-blog/publisher-verification-and-app-consent-policies-are-now/ba-p/1257374"}],uncertain:["Microsoft does not publish a time for Partner Program verification; it depends on business documentation."]}
},
{
 id:"linkedin", name:"LinkedIn", site:"linkedin.com", category:"Social / B2B", difficulty:4, label:"Hard",
 verdict:"Sign in with LinkedIn (OpenID Connect) and Share on LinkedIn are self-serve. Almost everything else (Advertising, Community Management, Lead Sync, Sales Navigator, Talent) needs LinkedIn's approval, and restricted APIs are reviewed case by case with no fixed timeline.",
 ready:{own:"Same day for sign-in and sharing", public:"Weeks or longer for partner APIs; no guaranteed outcome"},
 timeline:[{phase:"Create the app and verify the Company Page",lo:1,hi:24,unit:"hours",who:"you"},{phase:"Self-serve products (OIDC, Share)",lo:0,hi:0.1,unit:"hours",who:"you"},{phase:"Partner API vetting (Development tier, then Standard tier)",lo:null,hi:null,unit:"no fixed timeline",who:"you"}],
 requirements:["A LinkedIn member account","A LinkedIn Company Page associated with the app; a Page admin must verify it","App logo, privacy policy URL, redirect URLs","For partner APIs: vetting survey, use-case description, programme terms"],
 steps:[
  {t:"Create the app in the LinkedIn Developer Portal",who:"you",d:"My Apps > Create App, linked to your Company Page."},
  {t:"Get a Page admin to verify the app",who:"you",d:"Without this, products cannot be requested."},
  {t:"Add redirect URLs on the Auth tab",who:"agent",d:"Agent supplies the exact values."},
  {t:"Add self-serve products",who:"you",d:"Sign in with LinkedIn using OpenID Connect; Share on LinkedIn."},
  {t:"Request partner products and complete the vetting survey",who:"both",d:"Agent drafts the use-case answers; you submit and respond."},
  {t:"Build in Development tier, then request Standard tier",who:"both",d:"Standard tier unlocks production limits."}
 ],
 nuances:["A 403 usually means the product is not approved for your app, not a token bug.","Marketing APIs are versioned monthly through a version header; old versions are sunset.","Identity vetting denials can be appealed through the support contact form."],
 blockers:[{issue:"Access Denied or Pending on a product",fix:"Check the Products tab status; appeal identity vetting denials through LinkedIn's contact form."},{issue:"Need data beyond sign-in and posting",fix:"Plan for partner programme approval or choose a different data source."}],
 agent:["Draft vetting answers","Write OIDC sign-in and sharing code","Track version headers"],
 human:["Own the Company Page","Submit vetting and appeals","Accept programme terms"],
 evidence:{tested:[],sourced:[{t:"Microsoft Learn (LinkedIn): Getting access to LinkedIn APIs",u:"https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access"},{t:"Microsoft Learn (LinkedIn): Increasing access (Marketing)",u:"https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access"},{t:"Microsoft Learn (LinkedIn): API partner support guide",u:"https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide"}],uncertain:["No published timeline for partner API approval; outcomes depend on LinkedIn's view of partnership fit."]}
},
{
 id:"google", name:"Google (Gmail, Drive, Calendar)", site:"google.com", category:"Productivity", difficulty:5, label:"Very hard (restricted scopes)",
 verdict:"Basic sign-in goes live after a short brand check. Sensitive scopes add a 3–5 business day review. Restricted scopes such as full Gmail or Drive access need verification plus an annual third-party security assessment (CASA): plan for several weeks and US$500–4,500 in assessor fees.",
 ready:{own:"About 30 minutes (tested; testing mode, listed test users only)", public:"Days for sensitive scopes; several weeks for restricted scopes"},
 timeline:[{phase:"Project, consent screen and OAuth client",lo:1,hi:2,unit:"hours",who:"both"},{phase:"Brand verification (if branding changed)",lo:2,hi:3,unit:"business days",who:"you"},{phase:"Sensitive scope verification",lo:3,hi:5,unit:"business days",who:"you"},{phase:"Restricted scopes: CASA security assessment",lo:10,hi:30,unit:"business days",who:"you"}],
 requirements:["A Google Cloud project with the APIs enabled","OAuth consent screen (branding, audience, data access) with homepage and privacy policy on a domain you have verified","A demo video showing how users grant and use each sensitive or restricted scope","A written justification per scope that follows Google's minimum-scope and Limited Use rules","For restricted scopes: a CASA assessment by an authorised assessor, renewed every year"],
 steps:[
  {t:"Create the project, enable APIs and configure the consent screen",who:"both",d:"Start with External audience in Testing mode."},
  {t:"Create a Web OAuth client with exact redirect URIs",who:"you",d:"Copy the client ID and secret into your secrets manager."},
  {t:"Pick the narrowest scopes",who:"agent",d:"Narrower scopes (for example drive.file instead of full Drive) can avoid restricted-scope verification entirely."},
  {t:"Verify your domain and publish the privacy policy",who:"you",d:"The homepage and policy must be on a verified domain."},
  {t:"Record the demo video and write scope justifications",who:"both",d:"Agent drafts the script and justifications; you record the video."},
  {t:"Submit for verification; complete CASA if restricted",who:"you",d:"Respond to Google Trust and Safety emails quickly, or access can be cut."}
 ],
 nuances:["Unverified apps using sensitive or restricted scopes hit a 100 new-user cap, after which Google sign-in is disabled.","Restricted-scope apps must be re-verified every year.","Every OAuth client in a project with restricted scopes must be ready for verification together.","The 100-user testing cap is counted over the app's whole lifetime, not per month.","Copy the client secret when the client is created: Google no longer shows it again after the dialog closes.","New client settings can take from 5 minutes to a few hours to take effect, so a fresh redirect URI may fail at first."],
 blockers:[{issue:"redirect_uri_mismatch right after creating the client",fix:"Wait: Google notes new settings can take 5 minutes to a few hours. Check the URI matches exactly, including the trailing path."},{issue:"Rejected for requesting more access than needed",fix:"Swap to narrower scopes and resubmit with updated justifications."},{issue:"Users see the unverified app screen",fix:"Submit for verification; keep testers on the test-user list meanwhile."}],
 agent:["Choose narrower scopes","Draft justifications and the video script","Prepare the CASA questionnaire answers"],
 human:["Verify the domain","Record the demo video","Pay for and pass CASA","Answer reviewer emails"],
 evidence:{tested:["26 Dec 2026: on a personal Google account, the first visit to Google Cloud asked the owner to accept the Google Cloud Terms of Service and pick a country before a project could be created.","Google Auth Platform setup took four steps (app information, audience, contact information, finish) and ended with a required tick: I agree to the Google API Services: User Data Policy.","Audience: Internal is only for Google Workspace organisations, so a personal account must choose External, which starts in Testing.","Testing mode showed a 100-user cap counted over the entire lifetime of the app, with only listed test users allowed; Publish app stayed disabled until the Branding page is complete.","Creating a Web OAuth client was instant. The confirmation said the client secret cannot be viewed or downloaded again after the dialog closes, and the form noted settings can take 5 minutes to a few hours to take effect.","The client form now has a Use this client for an AI-powered agent option.","Data Access sorts scopes into non-sensitive, sensitive and restricted. No sensitive or restricted scope was submitted, so the review and CASA steps remain sourced, not tested."],sourced:[{t:"Google: Sensitive scope verification",u:"https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification"},{t:"Google: Restricted scope verification",u:"https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification"},{t:"Google Cloud Help: OAuth verification FAQ",u:"https://support.google.com/cloud/answer/13463817"},{t:"Google Health API: App verification (CASA timing and fees)",u:"https://developers.google.com/health/app-verification"}],uncertain:["CASA timing (2–3 weeks for tier 2, 4–6 weeks for tier 3) and fees are quoted on Google's Health API page and may differ by app."]}
}
];
