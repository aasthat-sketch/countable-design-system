import type { WorkspaceDoc } from "./documents";

/* Demo data only: sample text and sheets for the document preview. Amounts tie to the sample financial statements.
   Text pages, one array per page: "# " title · "## " heading · "~ " centred line · "- " list item · "_ " signature line · "a | b" table row. */

type Text = string[][];
export type Cell = string | number | null;
export interface Sheet {
  name: string;
  /** Column widths in px */
  widths: number[];
  rows: Cell[][];
  /** Row numbers (from 1) in bold: titles, headings and totals */
  bold: number[];
}

export interface EngagementFacts {
  client: string;
  /** "December 31, 2025" */
  yearEnd: string;
}

const MONTHS: Record<string, string> = { Jan: "January", Feb: "February", Mar: "March", Apr: "April", May: "May", Jun: "June", Jul: "July", Aug: "August", Sep: "September", Oct: "October", Nov: "November", Dec: "December" };

/** The year end is the last part of an engagement ID: AUD-NPM-Dec312025 */
export const engagementFacts = (client: string, code: string): EngagementFacts => {
  const [, month, day, year] = code.match(/([A-Z][a-z]{2})(\d{1,2})(\d{4})$/) ?? [];
  return { client, yearEnd: MONTHS[month] ? `${MONTHS[month]} ${Number(day)}, ${year}` : "December 31, 2024" };
};

const letter = ({ client }: EngagementFacts, subject: string, body: string[], closing: string[]): Text => [
  ["~ MAPLE GROVE ACCOUNTING", "~ Chartered Professional Accountants", "October 10, 2025", `The Board of Directors\n${client}\n120 Harbour Street, Suite 400\nToronto, Ontario M5J 0B6`, `# ${subject}`, "Dear Directors,", ...body],
  [...closing, "Yours truly,", "_ Maple Grove Accounting", "Acknowledged and agreed on behalf of the company:", "_ Name and title", "_ Date"],
];

const LETTERS: Record<string, (f: EngagementFacts) => Text> = {
  "Engagement Letter": (f) => letter(f, "Engagement Letter", [
    `You have asked us to compile the financial information of ${f.client}, which comprises the balance sheet as at ${f.yearEnd}, the statements of income and cash flows for the year then ended, and a note describing the basis of accounting.`,
    "## Our responsibilities",
    "We will perform the engagement in accordance with Canadian Standard on Related Services (CSRS) 4200, Compilation Engagements. We will help you prepare the financial information from the records you provide. We will not perform an audit or a review, so we will not express an opinion or a conclusion.",
    "## Your responsibilities",
    "- Keeping accurate and complete accounting records",
    "- Choosing a basis of accounting suited to the intended users",
    "- Giving us all the information and explanations we ask for",
    "- Approving the final financial information",
  ], [
    "## Use of the financial information",
    "The financial information is intended for management and the shareholders. Please tell us before you share it with a lender or another third party, so we can confirm they understand the basis of accounting.",
    "## Timing and fees",
    "We expect to deliver a draft within three weeks of receiving your records. Our fees are based on time spent at our regular rates, plus expenses and taxes. Invoices are due on receipt.",
    "If these terms match your understanding, please sign and return a copy of this letter.",
  ]),
  "Management Responsibility Letter": (f) => letter(f, "Management Responsibility and Acknowledgement", [
    `This letter confirms management's responsibility for the compiled financial information of ${f.client} for the year ended ${f.yearEnd}.`,
    "## Management acknowledges that it has",
    "- Provided all accounting records and supporting documents",
    "- Reviewed and approved the adjusting entries",
    "- Selected the basis of accounting described in the notes",
    "- Told us about all related party transactions",
    "- Told us about events after the year end that affect the financial information",
  ], [
    "## Approval",
    "Management has read the financial information, takes responsibility for it, and agrees that it is ready to be issued.",
  ]),
  "Communication of Significant Matters Letter": (f) => letter(f, "Communication of Significant Matters", [
    `While compiling the financial information of ${f.client} for the year ended ${f.yearEnd}, we noted the matters below. Please review them before you approve the final version.`,
    "## Matters noted",
    "Matter | Amount",
    "Legal fees not accrued at year end | $8,500",
    "Management fees paid to a related company | $48,000",
    "Current portion of the term loan | $45,000",
  ], [
    "## What we need from you",
    "- Confirm that the legal fees relate to services received before the year end",
    "- Confirm the terms of the management fees with the related company",
    "- Send the latest loan statement from the bank",
    "These matters do not change our role. We have not performed an audit or a review.",
  ]),
  "Independence Disclosure Letter": (f) => letter(f, "Independence Disclosure", [
    `CSRS 4200 does not require us to be independent of ${f.client}. When we are not independent, our professional rules require us to say so and explain why.`,
    "## Services that affect our independence",
    "- We prepared adjusting entries that management reviewed and approved",
    "- We provided monthly bookkeeping support during the year",
  ], [
    "## Safeguards",
    "Management approved every entry before it was posted, and a second partner reviewed the file. The compilation report will describe these services.",
  ]),
};

const TEXT: Record<string, (f: EngagementFacts) => Text> = {
  rental: ({ client }) => [
    ["# Commercial Lease Agreement", "This lease is made as of July 1, 2023 between Riverside Properties Ltd. (the \"Landlord\") and " + `${client} (the "Tenant").`, "## 1. Premises", "The Landlord leases to the Tenant the warehouse and office space at 2280 Meadowpine Boulevard, Mississauga, Ontario, with a rentable area of about 8,400 square feet.", "## 2. Term", "The term is five years, from July 1, 2023 to June 30, 2028. The Tenant may renew for one further term of five years by giving at least six months' written notice.", "## 3. Use", "The Tenant will use the premises only for warehousing, light assembly and related office work."],
    ["## 4. Rent", "Rent is payable in advance on the first day of each month.", "Calendar year | Annual rent", "2025 | $48,000", "2026 | $48,000", "2027 | $50,400", "2028 (six months) | $25,200", "## 5. Additional rent", "The Tenant pays its proportionate share of property taxes, building insurance and common area costs. The Landlord sends an estimate each January and adjusts to actual by April 30.", "## 6. Deposit", "The Tenant has paid a deposit of $8,000, which the Landlord holds without interest."],
    ["## 7. Repairs", "The Tenant keeps the premises in good repair, except for reasonable wear and tear. The Landlord is responsible for the roof, foundation and structure.", "## 8. Insurance", "The Tenant carries commercial general liability insurance of at least $2,000,000 for each occurrence.", "## 9. Signatures", "_ Riverside Properties Ltd.", `_ ${client}`],
  ],
  shareholders: ({ client }) => [
    ["# Unanimous Shareholders Agreement", `This agreement is made as of January 14, 2018 between the shareholders of ${client} (the "Company") and the Company.`, "## 1. Shareholdings", "Shareholder | Common shares", "Founding shareholder | 600", "Family trust | 250", "Key employee holding company | 150", "Total | 1,000", "## 2. Board of directors", "The Company has three directors. Each shareholder holding at least 25% of the common shares may appoint one director."],
    ["## 3. Decisions needing unanimous approval", "- Issuing or redeeming shares", "- Borrowing more than $250,000", "- Selling substantially all of the Company's assets", "- Paying dividends beyond the annual policy", "## 4. Transfer of shares", "A shareholder who wants to sell must first offer the shares to the other shareholders, in proportion to their holdings, for 30 days.", "## 5. Valuation", "Fair market value is set each year by the board within 120 days of the year end. If the board cannot agree, an independent valuator decides."],
    ["## 6. Death or disability", "The Company will buy the shares of a shareholder who dies or is disabled for more than twelve months, using insurance proceeds first.", "## 7. Confidentiality", "Shareholders keep the Company's business information confidential during and after their ownership.", "## 8. Signatures", "_ Founding shareholder", "_ Trustee, family trust", "_ Key employee holding company"],
  ],
  certificate: ({ client }) => [
    ["~ Canada Business Corporations Act", "# Certificate of Incorporation", "~ Sample document for demonstration", `## ${client}`, "Corporation number | 1068842-3", "Date of incorporation | January 14, 2018", "Registered office | Toronto, Ontario", "Number of directors | Minimum 1, maximum 7", "This certifies that the corporation named above, whose articles of incorporation are attached, was incorporated under the Canada Business Corporations Act.", "_ Director"],
  ],
  "account-terms": ({ client }) => [
    ["# Business Operating Account Terms", `Account holder: ${client}`, "## 1. Account details", "Account type | Business operating", "Currency | Canadian dollars", "Account number | ••••4821", "Statement cycle | Monthly", "## 2. Fees", "Service | Fee", "Monthly plan, up to 150 transactions | $65.00", "Each additional transaction | $0.65", "Outgoing wire, Canada | $30.00", "Cheque returned unpaid | $45.00"],
    ["## 3. Signing authority", "Two signatures are needed for any payment above $25,000. One authorized signature is enough for all others.", "## 4. Statements", "The account holder has 30 days from the statement date to report an error.", "## 5. Overdraft", "The approved overdraft limit is $100,000. Interest is charged daily at prime plus 2.00%.", "_ Authorized signature"],
  ],
  business: ({ client }) => [
    ["# Knowledge of the Business", `${client} · Year ended December 31, 2024`, "## Nature of operations", "The company distributes industrial components to manufacturers in Ontario and Quebec. It was incorporated in January 2018 and operates from an office in Toronto and a leased warehouse in Mississauga.", "## Ownership and management", "The company is privately held. The founding shareholder runs daily operations with a controller and a warehouse manager.", "## Main sources of revenue", "Source | Share of revenue", "Component sales | 82%", "Light assembly | 13%", "Freight recoveries | 5%"],
    ["## Accounting system", "Transactions are recorded in cloud accounting software. The controller reconciles the bank accounts each month, and the owner approves all payments above $25,000.", "## Matters to consider this year", "- Slow-moving inventory in the fastener line", "- One customer accounts for 21% of receivables", "- Management fees paid to a related company", "- Term loan covenants tested at year end", "## Basis of accounting", "Historical cost with accruals for accounts receivable, accounts payable, inventory, depreciation and income taxes."],
  ],
  bylaws: ({ client }) => [
    ["# Restated By-law No. 1", `A by-law relating generally to the business and affairs of ${client}.`, "## 1. Registered office", "The registered office is in the City of Toronto, Ontario.", "## 2. Directors", "The board has at least one and at most seven directors. Directors are elected at each annual meeting and hold office until the next one.", "## 3. Meetings of directors", "Meetings may be held in person or electronically with at least two days' notice. A majority of directors is a quorum.", "## 4. Officers", "The board appoints a president and a secretary, and may appoint other officers."],
    ["## 5. Meetings of shareholders", "The annual meeting is held within six months of the year end. Notice is sent at least 21 days before the meeting.", "## 6. Dividends", "The board may declare dividends when the company meets the solvency tests in the Act.", "## 7. Banking", "The board decides who may sign cheques and give banking instructions.", "Approved by the board and confirmed by the shareholders.", "_ President", "_ Secretary"],
  ],
};

/* ── Sheets ── */
const total = (rows: Cell[][], col: number) => rows.reduce((sum, r) => sum + (typeof r[col] === "number" ? (r[col] as number) : 0), 0);

const TB_ACCOUNTS: Cell[][] = [
  [1010, "Cash, operating account", 245300, null], [1100, "Accounts receivable", 412800, null], [1200, "Inventory", 186500, null], [1300, "Prepaid expenses", 22400, null],
  [1500, "Property, plant and equipment", 1845600, null], [1590, "Accumulated depreciation", null, 600000], [1700, "Intangible assets", 78900, null],
  [2010, "Accounts payable", null, 198400], [2100, "Accrued liabilities", null, 76200], [2400, "Long-term debt, current portion", null, 45000], [2500, "Long-term debt", null, 385000],
  [3100, "Share capital", null, 1000], [3200, "Retained earnings, opening", null, 1422420], [3300, "Dividends", 200820, null],
  [4000, "Revenue", null, 3248500], [5000, "Cost of goods sold", 1842300, null], [6100, "Salaries and benefits", 586400, null], [6200, "Rent and utilities", 142800, null], [6300, "Marketing", 98200, null],
  [6400, "Depreciation", 124600, null], [6500, "Office and administrative", 68400, null], [6600, "Professional fees", 34200, null], [7000, "Income tax expense", 87300, null],
];
const AJES: Cell[][] = [
  ["AJE-1", 6400, "Depreciation", 124600, null], [null, 1590, "Accumulated depreciation", null, 124600],
  ["AJE-2", 6600, "Professional fees", 8500, null], [null, 2100, "Accrued liabilities", null, 8500],
  ["AJE-3", 2500, "Long-term debt", 45000, null], [null, 2400, "Long-term debt, current portion", null, 45000],
];
const ASSETS: Cell[][] = [["Equipment", 1120000, 74600, 372000, 748000], ["Vehicles", 285600, 28000, 118000, 167600], ["Leasehold improvements", 440000, 22000, 110000, 330000]];

const sheet = (name: string, title: string, head: string[], rows: Cell[][], widths: number[], totals?: Cell[]): Sheet => ({
  name, widths, rows: [[title], ["Year ended December 31, 2024"], [], head, ...rows, ...(totals ? [totals] : [])], bold: [1, 4, ...(totals ? [5 + rows.length] : [])],
});
const trialBalance = sheet("Trial balance", "Trial balance", ["Account", "Name", "Debit", "Credit"], TB_ACCOUNTS, [80, 230, 112, 112], [null, "Total", total(TB_ACCOUNTS, 2), total(TB_ACCOUNTS, 3)]);
const adjusting = sheet("Adjusting entries", "Adjusting entries", ["Entry", "Account", "Name", "Debit", "Credit"], AJES, [80, 80, 230, 112, 112], [null, null, "Total", total(AJES, 3), total(AJES, 4)]);

const SHEETS: Record<string, Sheet[]> = {
  "trial-balance": [trialBalance, adjusting],
  "workpaper:Trial Balance": [trialBalance, adjusting],
  "workpaper:Adjusting Entries": [adjusting],
  "workpaper:Capital Asset Amortization": [sheet("Capital assets", "Capital asset amortization", ["Class", "Cost", "Depreciation", "Accumulated", "Net book value"], ASSETS, [190, 112, 112, 112, 120], ["Total", ...[1, 2, 3, 4].map((c) => total(ASSETS, c))])],
  "workpaper:Long Term Debt": [sheet("Term loan", "Long-term debt", ["Item", "Amount"], [["Opening balance", 475000], ["Repayments", -45000]], [230, 120], ["Closing balance", 430000])],
};

export const documentText = (doc: WorkspaceDoc, facts: EngagementFacts): Text | null => {
  const [group, title] = doc.content.split(":");
  return (group === "letter" ? LETTERS[title] : TEXT[doc.content])?.(facts) ?? null;
};
export const documentSheets = (doc: WorkspaceDoc): Sheet[] => SHEETS[doc.content] ?? [];
