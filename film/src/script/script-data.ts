/**
 * THE FINE PRINT — the script. "Anatomy of the RIA Takeover" (Who Owns
 * Your Wealth Advisor) encoded as chapters → beats → scenes.
 *
 * Every spoken word below is verbatim from the film script in the repo
 * root (Who_Owns_Your_Wealth_Advisor.md). [VISUAL]/[SRC]/[BEAT] cues
 * became scene props and source tags; they are not spoken.
 */

export interface BeatSpec {
  vo: string;
  pauseAfter?: number;
  voStyle?: 'neutral' | 'calm' | 'urgent' | 'reveal' | 'quote';
  dropOut?: boolean;
  scene: { type: string; sceneKey: string } & Record<string, unknown>;
}

export interface ChapterSpec {
  id: string;
  numeral: string;
  title: string;
  sub: string;
  tone: 'seal' | 'slate' | 'verdant' | 'gilt' | 'ink';
  mood: 'paper' | 'law' | 'engine' | 'seal' | 'steel' | 'clock' | 'dark';
  /** chapters whose card is skipped (the cold open runs cardless) */
  noCard?: boolean;
  beats: BeatSpec[];
}

export const SCRIPT: ChapterSpec[] = [
  // ─────────────────────────────── COLD OPEN ────────────────────────────────
  {
    id: 'cold',
    numeral: '§',
    title: 'The Paragraph',
    sub: 'cold open · 00:00',
    tone: 'seal',
    mood: 'paper',
    noCard: true,
    beats: [
      {
        vo: 'Somewhere in the paperwork of a sale you were never quite told about, there is a paragraph that reads, in substance, like this:',
        pauseAfter: 500,
        voStyle: 'calm',
        scene: { type: 'letterCold', sceneKey: 'c0-letter', stage: 'desk' },
      },
      {
        vo: '"If we do not hear from you by the date below, we will assume you consent to the assignment of your advisory agreement to the new owner of this firm."',
        pauseAfter: 900,
        voStyle: 'quote',
        dropOut: true,
        scene: { type: 'letterCold', sceneKey: 'c0-letter', stage: 'clause' },
      },
      {
        vo: 'That is a negative-consent letter. It is the single moment in an entire acquisition when the law requires someone to ask your permission. And it is designed, politely and legally, to be skimmed past. Because the default answer — the answer you give by doing nothing — is yes.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'letterCold', sceneKey: 'c0-letter', stage: 'explain' },
      },
      {
        vo: 'You have probably audited your fees. Almost nobody has audited the sentence that changes who owns the person giving you advice. This film is about that sentence, and about the clock running behind it.',
        pauseAfter: 300,
        voStyle: 'reveal',
        dropOut: true,
        scene: { type: 'letterCold', sceneKey: 'c0-letter', stage: 'close' },
      },
    ],
  },

  // ─────────────────────────────── ACT ONE ──────────────────────────────────
  {
    id: 'act1',
    numeral: 'I',
    title: 'The Signature You Didn\u2019t Know You Gave',
    sub: 'the law · the scale · the queue you were never shown',
    tone: 'slate',
    mood: 'law',
    beats: [
      {
        vo: 'Start with the law, because the law is the only part of this that is not negotiable. Section 205(a)(2) of the Investment Advisers Act says an advisory contract cannot be assigned — handed from one owner to another — without the client\u2019s consent. When your advisor\u2019s firm is sold, your contract is, in the legal sense, a different contract with a different principal. Someone has to ask you. The industry\u2019s preferred way of asking is the letter we just read: silence means agreement.',
        pauseAfter: 300,
        voStyle: 'neutral',
        scene: { type: 'statutePlate', sceneKey: 'c1-statute' },
      },
      {
        vo: 'Now the scale, because this is not a niche event. In the first half of 2026, private-equity-backed buyers executed 107 of 120 announced RIA deals. Eighty-nine percent. In the first quarter of 2026 alone, the industry set a record: roughly 1.67 trillion dollars in transacted assets.',
        pauseAfter: 300,
        voStyle: 'neutral',
        scene: { type: 'scaleNumbers', sceneKey: 'c1-scale', stage: 'deals' },
      },
      {
        vo: 'And underneath the headline deals, a quieter machine ran — recapitalizations of the largest PE-backed platforms, around 99 billion dollars in assets changing hands at the investor level, not the client level.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'scaleNumbers', sceneKey: 'c1-scale', stage: 'recaps' },
      },
      {
        vo: 'Here is what those numbers do not tell you, and what almost no one tells the client. When a founder sells their firm to a private-equity platform, the founder does not simply walk away with a check. A large slice of the price is paid in shares of the buyer — shares that sit at the very bottom of a queue.',
        pauseAfter: 300,
        voStyle: 'neutral',
        scene: { type: 'capStack', sceneKey: 'c1-capstack', stage: 'build' },
      },
      {
        vo: 'Above them sits the sponsor\u2019s preferred equity, often carrying a compounding, cumulative preferred return. The dossier\u2019s example is twelve percent. Twelve percent, compounding, that must be satisfied before a single residual dollar reaches the common shares your advisor holds.',
        pauseAfter: 400,
        voStyle: 'reveal',
        scene: { type: 'capStack', sceneKey: 'c1-capstack', stage: 'hurdle' },
      },
      {
        vo: 'Which means the person you trust with your family\u2019s money may own a piece of paper whose value depends entirely on whether the platform clears a hurdle set by someone you have never met.',
        pauseAfter: 500,
        voStyle: 'neutral',
        scene: { type: 'capStack', sceneKey: 'c1-capstack', stage: 'meaning' },
      },
      {
        vo: 'The advisor is not the owner. The advisor is the asset.',
        pauseAfter: 800,
        voStyle: 'reveal',
        dropOut: true,
        scene: { type: 'epigram', sceneKey: 'c1-epigram', lines: ['The advisor is not the owner.', 'The advisor is the asset.'], punch: 2 },
      },
      {
        vo: 'One correction before we go further, because a number is circulating that deserves precision. You will see it written that private equity now backs about ninety percent of all RIA deals. That sentence collapses three different measurements.',
        pauseAfter: 300,
        voStyle: 'neutral',
        scene: { type: 'denominators', sceneKey: 'c1-denominators', stage: 'claim' },
      },
      {
        vo: 'The primary deal-count research puts full-year 2025 at roughly seventy-two percent of transactions. The ninety-two percent figure is the share of transacted assets in the fourth quarter of 2025 — dollars, not deals. The eighty-nine percent figure is the deal count for the first half of 2026. Three denominators, three periods.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'denominators', sceneKey: 'c1-denominators', stage: 'three' },
      },
      {
        vo: 'The takeover is real. But the honest sentence is: PE backs roughly seven in ten deals by count, and a far larger share of the dollars. If someone quotes you one number for all of it, they are selling you a headline.',
        pauseAfter: 500,
        voStyle: 'reveal',
        scene: { type: 'denominators', sceneKey: 'c1-denominators', stage: 'honest' },
      },
      {
        vo: 'So the ownership has already changed. The question that actually matters is not whether it happened. It is: who is the new owner, what did they promise their investors, and when does that promise come due?',
        pauseAfter: 200,
        voStyle: 'neutral',
        scene: { type: 'hostFrame', sceneKey: 'c1-bridge', gesture: 'present', headline: 'WHO IS THE NEW OWNER?', kick: 'WHAT WAS PROMISED · AND WHEN IS IT DUE' },
      },
    ],
  },

  // ─────────────────────────────── ACT TWO ──────────────────────────────────
  {
    id: 'act2',
    numeral: 'II',
    title: 'The Engine: How a Fee Becomes a Coupon',
    sub: 'the leveraged buyout of a recurring fee',
    tone: 'verdant',
    mood: 'engine',
    beats: [
      {
        vo: 'To understand what your advisor will do next, you have to understand how the buyer gets paid. And the buyer\u2019s model is older than wealth management. It is the leveraged buyout, applied to the one thing a wealth firm reliably produces: a recurring fee.',
        pauseAfter: 300,
        voStyle: 'neutral',
        scene: { type: 'feePipe', sceneKey: 'c2-pipe', stage: 'intro' },
      },
      {
        vo: 'A typical purchase price is assembled in three layers. Sixty to seventy percent is cash at closing — and that cash is frequently borrowed, sourced from senior debt facilities placed against the firm itself. Fifteen to twenty-five percent is rollover equity: the seller takes shares instead of cash, deferring capital gains under Section 721 of the tax code. And ten to twenty percent is an earnout — a promise to pay more later, if certain things happen.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'considerationBars', sceneKey: 'c2-consideration' },
      },
      {
        vo: 'In plain terms: the buyer borrows against your advisor\u2019s future fees, hands the founder a check partly funded by that borrowing, and keeps the founder hooked in with shares and a bonus that only pays if clients stay. Your monthly fee is no longer just compensation for advice. It is the coupon on someone else\u2019s leverage.',
        pauseAfter: 400,
        voStyle: 'reveal',
        scene: { type: 'feePipe', sceneKey: 'c2-pipe', stage: 'coupon' },
      },
      {
        vo: 'The human stake is simple: the firm now has a fixed obligation it must meet every quarter, whether or not markets cooperate, and the pressure to meet it lands on the person who manages your money.',
        pauseAfter: 300,
        voStyle: 'neutral',
        scene: { type: 'hostFrame', sceneKey: 'c2-stake', gesture: 'brace', headline: 'A FIXED OBLIGATION. EVERY QUARTER.', kick: 'THE PRESSURE LANDS ON YOUR ADVISOR' },
      },
      {
        vo: 'The price of these firms has climbed hard. The median valuation moved from about eight times EBITDA in 2020 to roughly 11.6 times in 2025. EBITDA, for clarity, is the firm\u2019s operating profit before the accountants get clever — the recurring earnings a buyer is really purchasing. Paying eleven times those earnings only works if the earnings grow, or if you can sell to someone willing to pay twelve.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'multipleRamp', sceneKey: 'c2-multiple' },
      },
      {
        vo: 'This is where the rollover equity gets interesting, and where the founder\u2019s interests quietly diverge from yours. Those shares are valued by the buyer\u2019s own internal formula — typically a multiple applied to the buyer\u2019s own EBITDA — with little ability for the seller to verify it. They sit behind the sponsor\u2019s preferred. And they are wrapped in operating agreements full of transfer restrictions, unilateral repurchase rights held by the buyer, and forfeiture clauses that can wipe them out if the advisor leaves.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'rolloverCard', sceneKey: 'c2-rollover' },
      },
      {
        vo: 'The founder is aligned, yes — but aligned to the platform\u2019s exit, on the platform\u2019s terms, on the platform\u2019s timetable.',
        pauseAfter: 500,
        voStyle: 'reveal',
        dropOut: true,
        scene: { type: 'epigram', sceneKey: 'c2-epigram', lines: ['Aligned to the platform\u2019s exit,', 'on the platform\u2019s terms,', 'on the platform\u2019s timetable.'], punch: 3 },
      },
      {
        vo: 'The earnout tells you what your advisor is being paid to do right now. Retention earnouts run twelve to twenty-four months and pay for keeping clients intact through the transition. Growth earnouts can run three years and pay for net new assets or recurring revenue.',
        pauseAfter: 300,
        voStyle: 'neutral',
        scene: { type: 'earnoutMeters', sceneKey: 'c2-earnout', stage: 'windows' },
      },
      {
        vo: 'And here is the tell: a dollar of growth earnout is worth less, probability-weighted, than a dollar of retention earnout, because keeping an existing client is far more predictable than winning a new one. So in the first two years after a sale, your advisor is disproportionately paid to keep you. After that, the incentive rotates toward gathering assets — sometimes by moving you into the platform\u2019s own products.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'earnoutMeters', sceneKey: 'c2-earnout', stage: 'rotate' },
      },
      {
        vo: 'The market rewards one thing above all: growth that does not depend on the founder\u2019s charm. Buyers now ask a single underwriting question — "Is this growth repeatable without the founder?" Firms that can prove a systematic client-acquisition engine trade at valuations roughly two hundred percent higher than comparable firms without one.',
        pauseAfter: 300,
        voStyle: 'neutral',
        scene: { type: 'growthPremium', sceneKey: 'c2-growth', stage: 'premium' },
      },
      {
        vo: 'Concretely: three-year organic growth above ten percent, net of market movement, earns a premium of about one to one-and-a-half turns of EBITDA over a peer growing below three percent. For a firm with three million dollars of EBITDA, that is three to four-and-a-half million dollars of extra enterprise value — created not by better advice, but by a better sales machine.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'growthPremium', sceneKey: 'c2-growth', stage: 'math' },
      },
      {
        vo: 'In plain terms: the platform is paying for a process that turns strangers into clients without the founder in the room. The human stake: the warmer, more systematic the welcome you receive after a sale, the more likely it is engineered — and the more your relationship is being measured as a repeatable unit of revenue.',
        pauseAfter: 400,
        voStyle: 'reveal',
        scene: { type: 'hostFrame', sceneKey: 'c2-welcome', gesture: 'think', headline: 'THE WARMER THE WELCOME,', kick: 'THE MORE LIKELY IT IS ENGINEERED' },
      },
      {
        vo: 'So the engine is built. It runs on your fee, it is levered against your advisor\u2019s future, and it rewards growth. But every engine like this has a fuel gauge. Every fund has a deadline. And that deadline, not your relationship, is what sets the clock.',
        pauseAfter: 200,
        voStyle: 'reveal',
        dropOut: true,
        scene: { type: 'hostFrame', sceneKey: 'c2-clockbridge', gesture: 'checkWatch', headline: 'EVERY FUND HAS A DEADLINE.', kick: 'THE DEADLINE SETS THE CLOCK' },
      },
    ],
  },

  // ─────────────────────────────── ACT THREE ────────────────────────────────
  {
    id: 'act3',
    numeral: 'III',
    title: 'The Exit That Isn\u2019t',
    sub: 'fund deadlines · continuation vehicles · Savant',
    tone: 'seal',
    mood: 'seal',
    beats: [
      {
        vo: 'A private-equity fund has a lifespan. Typically about ten years, and a promise to return capital to its own investors — the pensions, endowments and family offices that funded it. It was never meant to be a permanent owner. The vintages that bought wealth firms in 2020, 2021 and 2022 are now walking toward the end of that life. They need exits. And the exit is where your advisor\u2019s story gets strange.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'fundClock', sceneKey: 'c3-fundclock', stage: 'life' },
      },
      {
        vo: 'The traditional exit is a sale to another buyer. But a new mechanism has become dominant: the continuation vehicle. The sponsor moves a prized company out of the old fund and into a new fund — managed by the same sponsor — capitalized by new secondary investors. The old fund\u2019s investors get liquidity. The sponsor keeps control. The company keeps its board, its leverage, its plan.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'cvFlow', sceneKey: 'c3-cvflow', stage: 'mechanics' },
      },
      {
        vo: 'In plain terms: the firm is "sold," but the seller and the buyer are the same people. The human stake: your advisor may tell you, truthfully, that "nothing is changing" — because for the operating business, nothing is. What changed is invisible to you: a new set of owners with a new deadline, and a fresh hurdle their returns must clear. The relationship feels continuous. The ownership is not.',
        pauseAfter: 400,
        voStyle: 'reveal',
        scene: { type: 'cvFlow', sceneKey: 'c3-cvflow', stage: 'samepeople' },
      },
      {
        vo: 'Here is the case that makes it concrete. Savant Wealth Management, a large independent advisory firm, had a private-equity backer whose fund was maturing. The textbook move would be to sell Savant to the next buyer. Instead, Hamilton Lane funded a continuation vehicle of roughly 270 million dollars. The original fund\u2019s investors cashed out. Savant itself — the management, the platform — rolled forward, remaining invested in its own growth. The "exit" was a refinancing of the same promise, with new money and a new clock.',
        pauseAfter: 500,
        voStyle: 'neutral',
        scene: { type: 'caseFile', sceneKey: 'c3-savant', case: 'savant' },
      },
      {
        vo: 'Read that again, because it is the reversal at the center of this industry. The day the firm was "sold," the people running it did not change. The clients did not change. The logo did not change. What changed is that a fund that needed to return money to its investors found a way to do so without actually letting go.',
        pauseAfter: 400,
        voStyle: 'reveal',
        dropOut: true,
        scene: { type: 'epigram', sceneKey: 'c3-epigram', lines: ['The exit is not a sale.', 'It is a refinancing.'], punch: 2 },
      },
      {
        vo: 'And this is not a curiosity. GP-led secondaries were already fifty-two percent of the entire secondary market by 2021. Continuation vehicles were about nineteen percent of all private-equity asset sales in the first half of 2025, and projections put them at thirty to forty percent of all PE exits across 2026 and 2027. Single-asset deals like Savant are fifty-three to sixty-eight percent of that volume. The exit that isn\u2019t an exit is becoming the default.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'cvStats', sceneKey: 'c3-cvstats' },
      },
      {
        vo: 'Now, the guardrails — because this is where the fiduciary question gets sharp. In August 2023 the SEC adopted a rule requiring an independent fairness or valuation opinion for any adviser-led secondary transaction. In June 2024, a three-judge panel of the Fifth Circuit unanimously struck that rule down. What remains is the bedrock: Sections 206(1) and 206(2) of the Advisers Act, a non-waivable fiduciary duty.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'guardrailTimeline', sceneKey: 'c3-guardrails', stage: 'rule' },
      },
      {
        vo: 'Into the gap stepped the Institutional Limited Partners Association, which in January 2026 published a continuation-fund disclosure template, and in May 2026 proposed guidance that rolling investors be no worse off than if the asset had simply been sold. And the regulator has teeth: in 2023 the SEC settled with American Infrastructure Funds for more than 1.6 million dollars over undisclosed conflicts and compensation in a continuation-fund transfer.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'guardrailTimeline', sceneKey: 'c3-guardrails', stage: 'ilpa' },
      },
      {
        vo: 'In plain terms: the specific rule that would have forced an independent price check on these self-deals was deleted, and what protects investors now is a general duty not to cheat, plus voluntary templates. The human stake: when your advisor\u2019s owner sells to itself, the price is set by the buyer and the seller — who are the same party — and the only backstop is a fiduciary principle and a disclosure form. That is a thin railing on a high balcony.',
        pauseAfter: 400,
        voStyle: 'reveal',
        scene: { type: 'balcony', sceneKey: 'c3-balcony' },
      },
      {
        vo: 'So if the exit can be a refinancing, and the price can be set by the same people on both sides, what actually changes for you, at the level of the person who answers your call? That is the next question. And it is the one with a human face.',
        pauseAfter: 200,
        voStyle: 'neutral',
        scene: { type: 'hostFrame', sceneKey: 'c3-bridge', gesture: 'present', headline: 'WHAT CHANGES FOR YOU?', kick: 'THE QUESTION WITH A HUMAN FACE' },
      },
    ],
  },

  // ─────────────────────────────── ACT FOUR ─────────────────────────────────
  {
    id: 'act4',
    numeral: 'IV',
    title: 'What Changes at the Kitchen Table',
    sub: 'the shelf · the fee · the voice on the phone',
    tone: 'verdant',
    mood: 'engine',
    beats: [
      {
        vo: 'Ownership does not arrive as a press release. It arrives as a new product shelf, a new fee line, and — sometimes — a new person on the other end of the phone.',
        pauseAfter: 300,
        voStyle: 'neutral',
        scene: { type: 'kitchenTable', sceneKey: 'c4-table', stage: 'arrive' },
      },
      {
        vo: 'First, the structure. Not all platforms are the same. A "pure aggregator" leaves the acquired firm its own regulatory identity and brand — maximum autonomy. An "integrator" fully absorbs the firm; it operates as a branch, under the parent\u2019s compliance framework, reporting through the parent\u2019s ADV. A hybrid sits between. Which door your advisor walked through determines how much of your relationship is still theirs, and how much now belongs to a platform you have never met.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'doorModels', sceneKey: 'c4-doors' },
      },
      {
        vo: 'Then the shelf. The platform\u2019s growth playbook is bundling: tax planning, trust services, outsourced chief-investment-officer work, family-office services, and above all, private markets. The demand is real — an AssetMark survey found ninety-one percent of advisors consider access to private-market investments critical for differentiation, and sixty-eight percent of RIAs not yet offering them would switch platforms to get them.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'shelfBundling', sceneKey: 'c4-shelf' },
      },
      {
        vo: 'But bundling carries a conflict that is structural, not accidental. When a platform recommends its own private fund to a client already paying an advisory fee, the firm often waives one of the two fees to look clean. Yet the carried interest — the performance fee the manager keeps — remains. And that carry is a powerful, quiet incentive to recommend the internal product.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'feeConflict', sceneKey: 'c4-conflict', stage: 'carry' },
      },
      {
        vo: 'The SEC has censured and fined firms for exactly this family of conflict: for failing to offset advisory fees against payments an affiliated broker-dealer received from fund managers; for undisclosed SPAC sponsor shares whose value depended on a deal closing. The regulator\u2019s 2026 examination priorities name the impartiality of advice, the suitability of complex and illiquid products, "cherry-picking" favorable trades into proprietary accounts, undisclosed revenue sharing, cash-sweep programs, and higher-cost fund share classes.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'feeConflict', sceneKey: 'c4-conflict', stage: 'sec' },
      },
      {
        vo: 'In plain terms: the house product is the house\u2019s favorite product, and the fee you can see is not the only fee being earned. The human stake: the recommendation that sounds most tailored may be the one that pays the platform most. You are entitled to know which is which.',
        pauseAfter: 400,
        voStyle: 'reveal',
        scene: { type: 'hostFrame', sceneKey: 'c4-house', gesture: 'present', headline: 'THE HOUSE PRODUCT IS', kick: 'THE HOUSE\u2019S FAVORITE PRODUCT' },
      },
      {
        vo: 'Now the case that shows what this does to the people. LPL Financial — a public company, not a PE fund, but the cleanest large-scale example of consolidation mechanics — acquired Commonwealth Financial Network. Its chief executive, Rich Steinmeier, set a ninety percent advisor-retention target, openly acknowledging it was ambitious against the eighty percent retention seen in a prior acquisition. Analysts were skeptical. When the deal closed in August 2025, LPL\u2019s shares fell, and the company warned that moving Commonwealth\u2019s advisors off Fidelity\u2019s clearing would take two extra quarters.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'caseFile', sceneKey: 'c4-lpl', case: 'lpl' },
      },
      {
        vo: 'The prize was margin: LPL projected Commonwealth\u2019s run-rate EBITDA could reach roughly 415 million dollars once fully integrated, largely by removing an intermediary layer between Commonwealth\u2019s platform and Fidelity\u2019s clearing. And Steinmeier tied the retention bet to a regulatory headwind — an SEC proposal to lift the "small entity" AUM threshold from one hundred million dollars to one billion, which would make staying independent more expensive and push more advisors to stay inside a corporate structure.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'caseFile', sceneKey: 'c4-lpl2', case: 'lpl2' },
      },
      {
        vo: 'Notice the shape of the promise. The platform tells advisors it will keep ninety percent of them. The previous deal kept eighty. The gap between those numbers is not a rounding error; it is several hundred human beings deciding whether their clients\u2019 trust is transferable. And the data says the trust is not as transferable as the spreadsheet assumes.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'retentionGauge', sceneKey: 'c4-retention' },
      },
      {
        vo: 'The investment bank DeVoe & Company found nearly twenty percent of advisory firms reporting "somewhat" higher advisor departures, and almost ten percent reporting "much higher" — a marked rise year over year. The driver here is clarity, not compensation. Sixty-eight percent of next-generation team members asked for a well-defined career path; only thirty-eight percent of RIAs had articulated one, down from fifty percent in 2024. The most vulnerable people in an acquisition are the partner-track advisors who did not make partner — the ones who feel the promise was broken.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'attritionBars', sceneKey: 'c4-attrition', stage: 'advisors' },
      },
      {
        vo: 'On the client side, firms that sold equity in 2023 saw client turnover of 8.4 percent, against 3.2 percent for firms that did not sell. Large firms above a billion in assets lost clients at 4.3 percent; smaller firms, at 1.4 percent. The bigger and more visible the deal, the more clients walk.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'attritionBars', sceneKey: 'c4-attrition', stage: 'clients' },
      },
      {
        vo: 'And then the quietest case, which tells you where this is all heading. Vanguard\u2019s reported 4.6-billion-dollar acquisition of Altruist, a leading RIA custodian, was a move to vertically integrate — to own the plumbing beneath the advice. The telling detail: because Altruist\u2019s technology was the point, Vanguard kept it as a standalone business rather than absorbing it. The integrator chose not to integrate.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'caseFile', sceneKey: 'c4-vanguard', case: 'vanguard' },
      },
      {
        vo: 'The strategic logic was to bypass the revenue-sharing and "pay-for-play" arrangements that custodians like Fidelity and Schwab increasingly demand for ETF assets. Schwab, for its part, took a minority stake in Dynasty Financial Partners, backed by BlackRock, JPMorgan and Fortress. The custodians are buying the advisory channel, because front-end ticket charges have been eliminated and the money now lives in back-end revenue sharing and shelf-space fees.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'custodyPipes', sceneKey: 'c4-custody' },
      },
      {
        vo: 'In plain terms: the companies that hold your assets are buying the companies that advise you, so they can control what gets recommended and what gets paid. The human stake: the "independent" advice you receive may sit on a shelf owned by the same institution that profits when you pick the house fund. Independence, in this market, is a structure — not a feeling.',
        pauseAfter: 400,
        voStyle: 'reveal',
        scene: { type: 'epigram', sceneKey: 'c4-epigram', lines: ['Independence is a structure —', 'not a feeling.'], punch: 2 },
      },
      {
        vo: 'So ownership shows up as shelf, as fee, as the person who answers the phone. Which raises the honest question we have been circling: is any of this actually good for you? Because the answer is not simply no. And a film that pretended otherwise would be selling you a different kind of headline.',
        pauseAfter: 200,
        voStyle: 'neutral',
        scene: { type: 'hostFrame', sceneKey: 'c4-bridge', gesture: 'shrug', headline: 'IS ANY OF THIS GOOD FOR YOU?', kick: 'THE ANSWER IS NOT SIMPLY NO' },
      },
    ],
  },

  // ─────────────────────────────── ACT FIVE ─────────────────────────────────
  {
    id: 'act5',
    numeral: 'V',
    title: 'The Case for the Platform',
    sub: 'the steelman, argued at full strength',
    tone: 'gilt',
    mood: 'steel',
    beats: [
      {
        vo: 'Start with the problem the platform actually solves. Sixty-nine percent of financial advisors are fifty-five or older. A large share of them have no viable succession plan. For a founder with aging partners, a fragmented client book and no one to hand the firm to, a well-capitalized platform is often the only buyer who can keep the firm alive, keep the staff employed, and keep clients served. The romantic alternative — a noble independent boutique forever — is rarely available. The realistic alternative, frequently, is a quiet wind-down.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'steelman', sceneKey: 'c5-succession', card: 'succession' },
      },
      {
        vo: 'Then compliance, which is a real and rising cost. The same SEC proposal to lift the small-entity threshold from one hundred million to a billion dollars would force many smaller firms into federal registration and, in some cases, state-by-state registration. The SEC\u2019s 2026 examination priorities explicitly target recently merged firms for billing errors and outdated agreements — but they also target cybersecurity, where phishing attacks on advisory firms rose thirty-two percent year over year and only twenty-nine percent of RIAs have fully implemented zero-trust architecture. A small firm cannot easily afford the compliance and security infrastructure a platform spreads across thousands of advisors. Scale, here, is genuinely protective.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'steelman', sceneKey: 'c5-compliance', card: 'compliance' },
      },
      {
        vo: 'Then capability. A Cerulli survey found fifty-five percent of advisors rank an integrated technology platform among the most-valued services a consolidator offers. A Deloitte survey found sixty-eight percent of U.S. RIAs had adopted AI tools by 2025, up from forty-two percent in 2024. And the economics of client acquisition improve dramatically inside a platform: advisors who move from third-party lead brokers — charging three hundred to five hundred dollars per lead — to an owned organic-growth engine see customer-acquisition costs fall to the forty-five-to-eighty-dollar range. For the client, that can mean better tools, faster service, and access to private markets they genuinely want.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'steelman', sceneKey: 'c5-capability', card: 'capability' },
      },
      {
        vo: 'Then governance, which is better than the founder\u2019s kitchen table. PE platforms build lean boards of five to seven members, with independent directors, formal audit, compensation and risk committees, and documented charters. That structure de-risks the firm, raises its valuation, and — crucially — makes it more likely to survive a transition intact. The dossier\u2019s own evidence is that strong governance is a value driver, not a tax on the business.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'steelman', sceneKey: 'c5-governance', card: 'governance' },
      },
      {
        vo: 'And here is the case that should make any skeptic pause — because it shows the failure is fixable, and cheaply. A lower-middle-market add-on acquisition, run without dedicated integration leadership, captured only sixty percent of its projected synergies. Six hundred thousand dollars of annual EBITDA improvement went unrealized. At a ten-times exit multiple, that is six million dollars of enterprise value, gone — and a drag on investment returns of two to three hundred basis points.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'synergyGauge', sceneKey: 'c5-pmi', stage: 'gap' },
      },
      {
        vo: 'The fix was not a bigger strategy. It was a person: an interim integration leader, hired for nine to twelve months at a cost of one hundred fifty to two hundred thousand dollars, who lifted synergy capture from sixty percent to eighty-five. The cheapest line item in the deal recovered the most value.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'synergyGauge', sceneKey: 'c5-pmi', stage: 'fix' },
      },
      {
        vo: 'In plain terms: most of the value destroyed in these deals is destroyed by sloppy integration, and most of it can be saved by competent management. The human stake cuts both ways. A well-run platform can give your advisor better tools, a clearer career path, and a firmer that outlives its founder. A badly run one can burn the very relationship you paid for. The real risk in this story is undisclosed, unpriced ownership risk — not the platform itself.',
        pauseAfter: 400,
        voStyle: 'reveal',
        scene: { type: 'hostFrame', sceneKey: 'c5-stake', gesture: 'grip', headline: 'THE REAL RISK IS UNPRICED', kick: 'OWNERSHIP RISK — NOT THE PLATFORM' },
      },
      {
        vo: 'So concede the point fully: for many founders, and for many clients, the platform is the better answer. The succession is real. The compliance relief is real. The technology is real. The danger is ignorance, not ownership: not knowing who owns your advisor, on what terms, and against which deadline. Which means the useful skill is reading the clock, not suspicion.',
        pauseAfter: 300,
        voStyle: 'reveal',
        dropOut: true,
        scene: { type: 'epigram', sceneKey: 'c5-epigram', lines: ['The danger is ignorance,', 'not ownership.'], punch: 2 },
      },
    ],
  },

  // ─────────────────────────────── ACT SIX ──────────────────────────────────
  {
    id: 'act6',
    numeral: 'VI',
    title: 'The Ownership Clock',
    sub: 'four dates · four questions · four red flags',
    tone: 'slate',
    mood: 'clock',
    beats: [
      {
        vo: 'You cannot control who owns your advisor. You can read the clock that owner is running on. Everything in this film reduces to four dates. Put them on one page, ask one question at each, and watch for one red flag. This is the Ownership Clock. It is organized by time, not by layers or tiers — because ownership is a schedule, and schedules predict behavior.',
        pauseAfter: 400,
        voStyle: 'reveal',
        scene: { type: 'ownershipClock', sceneKey: 'c6-clock', trigger: 0 },
      },
      {
        vo: 'Date one: the fund\u2019s expiry. Take the year your advisor\u2019s owner raised the fund that bought the firm, and add roughly ten. That is the exit window. The question to ask: "What year does your owner\u2019s fund end?" The red flag: they cannot answer, or will not. A sponsor with a 2027 deadline behaves very differently from one with a 2032 deadline — and you are entitled to know which one is steering your relationship.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'ownershipClock', sceneKey: 'c6-clock', trigger: 1 },
      },
      {
        vo: 'Date two: the preferred hurdle. Find the rate on the sponsor\u2019s preferred equity — the dossier\u2019s example is twelve percent, compounding — and ask what must be paid before your advisor\u2019s own shares are worth anything. The question: "What has to be paid out before my advisor\u2019s equity has value?" The red flag: your advisor cannot describe the capital stack above them. If they do not know where they sit in the queue, they cannot tell you whose interests they are really serving.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'ownershipClock', sceneKey: 'c6-clock', trigger: 2 },
      },
      {
        vo: 'Date three: the earnout window. Ask whether your advisor is currently paid to retain you or to grow assets — and when that window closes. Retention earnouts run twelve to twenty-four months; growth earnouts up to three years. The question: "Right now, are you paid to keep me, or to grow?" The red flag: growth targets tied to the platform\u2019s own products. That is the moment the shelf stops being a menu and starts being a quota.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'ownershipClock', sceneKey: 'c6-clock', trigger: 3 },
      },
      {
        vo: 'Date four: the next liquidity event. Ask what happens at the next sale, continuation vehicle or minority recapitalization — and whether you will get a new consent letter. The question: "At the next sale, what changes on my shelf, and do I get a vote?" The red flag: "nothing will change," offered without a written commitment. After Savant, you know that "nothing will change" can be literally true about the logo and completely false about the ownership.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'ownershipClock', sceneKey: 'c6-clock', trigger: 4 },
      },
      {
        vo: 'Here is how to use it in ten minutes. Send your advisor four questions — fund expiry, preferred hurdle, earnout basis, next-sale plan. Plot the four answers on one line. You now have a schedule of the pressures acting on your relationship: when the exit pressure peaks, when the retention incentive expires, when the growth quota begins, and when the next letter will land on your desk. You do not need to be a private-equity analyst. You need four dates and the willingness to ask.',
        pauseAfter: 400,
        voStyle: 'neutral',
        scene: { type: 'clockHowTo', sceneKey: 'c6-howto' },
      },
      {
        vo: 'Which brings us back to the paragraph we started with. The next time a negative-consent letter arrives, you will know which date on the clock produced it. You will know whether it is a fund expiry, a continuation vehicle, or a growth-driven reshuffle. And you will know that the default answer — silence — is the one the structure is built to receive. You can still consent. You can still say yes. But you will say it knowing who needs to get paid, and when.',
        pauseAfter: 500,
        voStyle: 'reveal',
        dropOut: true,
        scene: { type: 'letterReturn', sceneKey: 'c6-return' },
      },
      {
        vo: 'The question is not what you pay. It is who needs to get paid.',
        pauseAfter: 800,
        voStyle: 'reveal',
        dropOut: true,
        scene: { type: 'epigram', sceneKey: 'c6-epigram', lines: ['The question is not what you pay.', 'It is who needs to get paid.'], punch: 2 },
      },
      {
        vo: 'Two questions I would genuinely like answered in the comments, because neither has a clean answer.',
        pauseAfter: 400,
        voStyle: 'calm',
        scene: { type: 'endCard', sceneKey: 'c6-end', stage: 'intro' },
      },
      {
        vo: 'First, a trade-off with a real cost. Two advisors. Same fee, same performance. One owns fifteen percent of his firm and answers to a sponsor whose fund expires in 2029. The other owns one hundred percent, answers to no one, is sixty-one years old, and has no successor. Which relationship is actually riskier for your family\u2019s next twenty years — and what does your answer cost you?',
        pauseAfter: 500,
        voStyle: 'calm',
        scene: { type: 'endCard', sceneKey: 'c6-end', stage: 'q1' },
      },
      {
        vo: 'Second, a question only your own paperwork can answer. Pull up your advisory agreement and find the assignment clause. What does it say happens to your contract when the firm is sold — and have you ever actually been asked to consent? If you cannot find that clause in ten minutes, the absence is itself the answer.',
        pauseAfter: 400,
        voStyle: 'calm',
        scene: { type: 'endCard', sceneKey: 'c6-end', stage: 'q2' },
      },
    ],
  },
];

export const FILM_TITLE = 'Who Owns Your Wealth Advisor?';
export const FILM_SUB = 'The Private-Equity Clock Behind the Logo';
export const FILM_NO = 11;

export function totalBeats(): number {
  return SCRIPT.reduce((n, c) => n + c.beats.length, 0);
}
