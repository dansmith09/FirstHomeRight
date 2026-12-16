# FirstHomeRight

A mobile-first web app for Australian first-home buyers. Node 24 runs the app with no external runtime packages. The Mac launchers prefer the Node runtime supplied with Codex because the local Homebrew Node installation currently fails to load ICU.

## Local preview

Open **Start FirstHomeRight.command** in Finder or run `node server.mjs` from this directory. Visit [FirstHomeRight](http://127.0.0.1:4173). Only one instance can listen on this port. If a preview is running, use it directly.

## Set up the owner

Open **Set up admin.command** in Finder or run `node server.mjs admin` in the project directory. Enter an email address that hasn't been registered as a buyer or professional. Save the randomly generated password in a password manager immediately. The command allows one administrator per database. Sign in through the same Sign in button as other users.

Use the admin dashboard to review applicants. Independently verify licence, contact details, identity and the meeting URL before accepting. Approve publishes the business details and email to everyone. Remove listing hides them on subsequent directory loads. Any profile change requires another approval. The directory starts empty.

## Try the workflows

- Edit the example plan, then create a buyer account to save it. Signing into a buyer account with an existing plan loads its saved figures. Guests lose changes on reload.
- Open Assistance, select the FHSS calculator and update the income, employer contributions, eligibility and voluntary amounts. Select Calculate benefit. See How it works for tax assumptions and ATO links. The illustration covers one to four years of new voluntary concessional contributions. Existing FHSS balances and associated earnings are excluded. The timeline uses entered savings and other funds. The six-month or 90% broker prompt is a product choice.
- In a separate browser profile choose Sign in → Apply as a professional. Use business contact details. Check the application as the administrator. Refresh the professional account to see the decision.
- The service stores accounts, sessions and buyer inputs in `data/nest.db`. Keep this directory private. The server uses scrypt password hashes and seven-day HttpOnly cookies. Only consented progress summaries and contact details are available to a connected professional.

## Testing and deployment

See the [production readiness checklist](PRODUCTION.md) before inviting real customers.

Run `node test.cjs` with Playwright on NODE_PATH and Chrome installed. It starts an isolated database on loopback port 43178. Tests cover calculations, sign-up, saved plans, directory visibility, admin approval, profile changes and unauthorised review.

The preview listens only on this Mac. Phone access requires hosting. For a hosted pilot, use a persistent private DATA_DIR, a trusted HTTPS proxy that preserves Host, HTTPS=1 for Secure cookies, and set PORT if necessary. Use Add to Home Screen on iOS or Install app on supported Android browsers. An internet connection is required. There are no native store builds.

Before public use, arrange Australian financial, regulatory and privacy review, validate the calculator against individual circumstances and updated rules, and implement email verification, password recovery, admin MFA, deployment-specific rate limiting, backups, monitoring and data deletion. Do not collect real customer information in the prototype.

Icons are from Lucide. See Lucide-LICENSE.

## Household plans and achievements

Choose Get started to create a buyer account. The three-step setup accepts individual incomes and shared savings, then shows the gap to the deposit and costs target alongside one to four financial years of illustrative FHSS benefits. Each person has their own eligibility, contribution history, employer contributions and tax calculation. Both sets of figures are stored on one buyer account. The initial estimate assumes employer super of 12% of income. The model leaves at least $45,000 taxable income per buyer. The snapshot uses the preset schedules. The initial calculator input normally scales to household savings unless there is a projected cap shortfall. The breakdown flags any annual budget shortfall. Review these assumptions in the FHSS calculator. Changing household type resets the optional budget. Changes in annual income automatically update the take-home estimate.

The optional monthly budget uses the smaller of reported savings and calculated surplus, adds back rent assumed to end, then deducts new ownership costs and reserves. The present value of those monthly payments uses a principal-and-interest loan at the entered rate plus three percentage points. New budgets default to 30 years at 6.85%, two percentage points above the [RBA cash rate](https://www.rba.gov.au/cash-rate-target-overview.html) of 4.85% effective 9 December 2026. Update the dated snapshot in public/household.js and the disclosure in public/budget.js when the rate changes. Saved rates remain editable. The comparison figure takes six times gross household income less other debt limits, floored at zero. [APRA’s lending limits](https://www.apra.gov.au/news-and-publications/update-apras-macroprudential-settings-november-2026) apply to lender portfolios. Neither figure guarantees a loan or establishes an individual borrowing limit.

Achievement progress is stored with the plan. Deposit milestones use the highest recorded percentage, including any change to the target. Meetings, contributions and determinations are self-reported and reversible. Animations honour reduced-motion preferences.


## Guided budget

Each person confirms whether they have outstanding HECS-HELP debt. The estimate applies 2026–27 Australian resident tax rates, the low income tax offset, a flat 2% Medicare levy and [ATO study loan rates](https://www.ato.gov.au/Rates/HELP%2C-TSL-and-SFSS-repayment-thresholds-and-rates/). Salary is treated as repayment income, assuming sufficient loan balance and no extra adjustments. Compare the estimate to payslips. The FHSS benefit comparison remains a separate scenario.

Old spending categories roll into one general total when editing. Housing is split by time, with current rent replaced by ongoing ownership costs and the modelled mortgage. Weekly rent is saved as a monthly equivalent. Editing rent suggests monthly general expenses from take-home pay less rent and usual savings. Confirm or adjust the amount before continuing. The optional ownership allowance is 1% of the target price each year, rounded to monthly dollars. The rate comparison changes only the displayed scenario. The loan settings in step three control the saved plan.

## Progress and support

New plans start at a 5% deposit and $3,000 upfront costs. Existing saved plans keep their settings. Add savings records an increment to cash and confirms the check-in date. Other available funds uses the existing gift field for the combined net value of confirmed gifts, investments, assets and available FHSS proceeds earmarked for the purchase. Count each amount once. Future calculator benefits are never added automatically. Family guarantees are discussed under My Team and never counted as cash. The app does not determine scheme eligibility.

A signed-in buyer sees a reminder on Overview after more than 14 days without a confirmed savings update. Older plans without a recorded date get an initial check-in. The timestamp is set by the server at initial onboarding or when Update plan is submitted. Dismissal lasts for the current page session. No push or email is sent. Deposit progress unlocks badges at each 5% of the total goal. The initial setup and new savings milestones trigger a celebration.

Weekly rent is the default for new budgets. Existing saved monthly amounts keep their frequency. Changes can be made in the budget flow.

## Government assistance

Open Assistance to see the one-to-four-year FHSS benefit range and federal home loan options. Check FHSS eligibility opens the full calculator. Add your purchase area during onboarding or from a scheme tile. Select the area using the official postcode tools if you are near a boundary. The app stores an area selection, not a postcode.

The 2026–27 checks use separate [5% Deposit Scheme price caps](https://firsthomebuyers.gov.au/australian-government-5-percent-deposit-scheme/property-price-caps) and [Help to Buy caps](https://firsthomebuyers.gov.au/help-buy-tools-and-resources/help-buy-property-price-caps). [Help to Buy](https://firsthomebuyers.gov.au/australian-government-help-buy-scheme) uses taxable income on 2025–26 assessments, not the current salary used by the FHSS estimate. The [single-parent and guardian pathway](https://firsthomebuyers.gov.au/australian-government-5-percent-deposit-scheme/single-parents) appears for sole applicants. Switching household type clears applicant-specific scheme answers.

The checks flag missing details, savings gaps and possible exclusions. They do not check exact site boundaries, program availability, valuations, credit policy, every exception, state grants or transfer duty. These rules and thresholds are stored locally in public/schemes.js and require review when official terms change. No government applications are submitted.

## Assistance tiles and form feedback

FHSS stays visible on Assistance. Open a lending scheme to see its conditions and any missing answers. Unanswered fields are highlighted and the first receives focus. You can collapse and reopen a tile without losing its unsaved entries on that page. Use Update my results before leaving or saving another scheme. Shared answers update the other checks. Use Review answers to change a completed check.

Field validation, server errors and connection failures use themed dialogs. Closing a validation message brings the problem field back into view. The Chrome test covers missing fields, sign-in errors and retrying an interrupted initial load.

## Partner referrals and dashboards

Professional applications support a portrait and a 500-character introduction. The browser crops a selected JPEG, PNG or WebP to a square and encodes a 320px JPEG for the listing. The administrator reviews the image, introduction and contact details before publication.

The admin dashboard shows buyer and onboarding totals, completed budgets, active sharing and partner application counts. Filter applications by review status. Approval enables both directory visibility and the professional dashboard. Profile changes pause access. Changing professional name, firm, licence or category, or an admin removing approval, ends connections and invalidates the link.

An approved professional can copy their referral link from the dashboard. To try it locally, sign in as the professional and open the link in another browser profile on the same computer. The referral code identifies an invitation and confers no account access. New buyers who sign up with a valid link automatically see the approved professional on My Team and earn the relevant badge. The automatic connection has no contact payload and stays out of the professional inbox. The signup checkbox is optional. Only a buyer who opts in appears on the progress roster. Buyers can also share after signing in via a link or stop sharing in Account while keeping the team member. Only one professional can receive referral progress at a time. Removing an accepted team member also stops any progress sharing with that person. Existing accounts are unchanged by this signup behaviour.

Only consenting clients of the signed-in approved professional are returned by the server. They share name, email, percentage funded, estimated months remaining, journey stage and completion flags for budget, meetings, contributions and determination. A suggested next action reflects the professional type and readiness. The Email action opens a mail draft. No messages are sent automatically. Refresh to update the dashboard. The local preview links use loopback addresses and require public HTTPS hosting for remote use.

## Home artwork, team requests and FHSS scenarios

Use the pencil on Deposit progress to independently choose a family house, apartment, terraces or cabin and a garden, city, beach, mountain or twilight harbour setting. Preview the combination, then select Save image. Closing the picker cancels the changes. Signed-in buyers keep both selections with their plan. Existing plans default to the original garden scene.

In My Team, expand a role summary for guidance. Choose Add to my team on an approved listing to share a contact name, email, optional phone and note with that professional. The request requires explicit consent and appears in the professional dashboard on refresh or the next 30-second check. No external email, SMS or push message is sent. Team requests and referral sharing are separate. Cancel or remove a request in My Team. Removing a connection cannot recall information already viewed. Declining removes the contact payload.

The FHSS range shows the lowest and highest estimated net tax benefits across four preset scenarios, with release requested in FY 2026–27 through FY 2029–30. The planner opens from the benefit tile. Choose one to four contribution years with release requested in the final year and adjust either buyer’s contributions. Scenarios are temporary unless applied from the calculator’s modal and saved with Calculate benefit. When full room is available, each person can model $15,000 each year for one to three years or $5,000 followed by three years of $15,000. Existing contributions reduce available room. The calculation uses the release-year income after that year’s contributions. It models 15% contributions tax and a 30% offset on the 85% assessable component, excluding associated earnings, prior balances and personal adjustments. It assumes constant salary, other super contributions and cap settings. Individual income limits and other assumptions are explained in the planner. The calculator uses this same forecast with the selected purchase year as the release year.

References include [ATO release amounts](https://www.ato.gov.au/individuals-and-families/super-for-individuals-and-families/super/withdrawing-and-using-your-super/early-access-to-super/first-home-super-saver-scheme/about-fhss-release-amounts) and [ATO reporting in the request year](https://www.ato.gov.au/individuals-and-families/super-for-individuals-and-families/super/withdrawing-and-using-your-super/early-access-to-super/first-home-super-saver-scheme/when-you-want-to-release-your-fhss-amount/step-5-completing-your-tax-return).

## Achievement groups and logo proposals

The buyer dashboard groups deposit, home plan, FHSS, mortgage broker and financial adviser milestones. Accepted professional requests earn a lasting badge by profession, including requests already accepted at migration. The home plan tracks conveyancing, inspections, contract review, making an offer, acceptance, formal finance and settlement. Manual completions can be undone. New milestones are private to the buyer. The existing referral summary continues to share only its previous fields.

Optional FHSS badges cover 2026–27 through 2030–31 and the $50,000 lifetime limit for each person. They are separate from the completion score and tax projection. Record only eligible amounts actually received by the fund. The app prevents future claims and more than three full $15,000 years per person. It cannot verify a buyer’s prior fund history.

Visit [the logo comparison](http://127.0.0.1:4173/brand.html) to preview or download the three logo and favicon pairs. Selecting a preview changes only the comparison tab’s icon. The site headers, favicon and home screen icons use Home Check (Option A) with the smaller tick.


## FHSS modelling assumptions

A Yes answer applies to both buyers. A No answer lets a couple identify one qualifying buyer. The calculator saves annual amounts for each person. Changing the purchase year restores the suggested schedule. The saved keys sacrifice and sacrifice2 remain for compatibility and represent voluntary concessional contributions via either salary sacrifice or a deductible personal contribution.

For each person, the 2026–27 general cap of $32,500 is used to show a possible shortfall. The model assumes the necessary room exists and does not verify unused amounts, carry-forward eligibility, excess contributions or Division 293 tax. The forecast uses the same benchmark for future years. Check the [ATO carry-forward rules](https://www.ato.gov.au/individuals-and-families/super-for-individuals-and-families/super/growing-and-keeping-track-of-your-super/caps-limits-and-tax-on-super-contributions/concessional-contributions-cap). FHSS limits are still applied separately.

At $180,000 taxable income before contributions, $21,600 of other concessional contributions leaves $10,900 under the general cap. The $15,000 illustration requires another $4,100 of room. A release request that same year gives $5,850 less personal tax including Medicare, less $2,250 contributions tax and $1,147.50 estimated release tax, for $2,452.50 net benefit before rounding. The four-year scenario is $6,775 under the same assumptions. Figures exclude associated earnings.
