import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACTION_EXPLANATIONS } from "../content/copy";

const BANNED_TERMS: readonly string[] = [
	"dirty",
	"bad neighborhood",
	"bad neighbourhood",
	"bad district",
	"buy trust",
	"buy their trust",
	"buys trust",
	"buying trust",
	"buying their trust",
	"bought trust",
	"purchase trust",
	"purchase their trust",
	"purchasing trust",
	"purchasing their trust",
	"pay for trust",
	"filthy",
	"unclean",
	"unhygienic",
	"slum",
	"ghetto",
	"primitive",
	"backward",
	"uncivilized",
	"ignorant",
	"irresponsible",
	"noncompliant",
	"non-compliant",
	"diseased",
	"infested",
	"victim",
	"winner",
	"loser",
	"punish",
];

const escape = (term: string) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PATTERNS = BANNED_TERMS.map((term) => ({ term, pattern: new RegExp(`\\b${escape(term)}`, "i") }));

const findBannedTerms = (text: string) => PATTERNS.filter(({ pattern }) => pattern.test(text)).map(({ term }) => term);

const dir = (path: string) => new URL(`../${path}/`, import.meta.url);
const COPY_FILES = [
	...readdirSync(dir("content")).map((name) => new URL(name, dir("content"))),
	...readdirSync(dir("components")).map((name) => new URL(name, dir("components"))),
	new URL("../game/narrative.ts", import.meta.url),
];

describe("copy ethics", () => {
	it.each(COPY_FILES.map((url) => [url.pathname.split("/src/")[1], url] as const))(
		"src/%s uses no banned term",
		(_, url) => {
			expect(findBannedTerms(readFileSync(url, "utf8"))).toEqual([]);
		},
	);

	it.each(BANNED_TERMS)("fails on a planted %s", (term) => {
		expect(findBannedTerms(`This line plants ${term.toUpperCase()} on purpose.`)).toContain(term);
	});

	it("describes co-design residents as collaborators with expertise", () => {
		expect(ACTION_EXPLANATIONS.coDesign).toMatch(/collaborators with expertise/);
	});

	it("says rehydration supplies do not reduce new infections and treatment points mean rehydration and referral", () => {
		expect(ACTION_EXPLANATIONS.orsSupplies).toMatch(/do not reduce new infections/);
		expect(ACTION_EXPLANATIONS.treatmentPoint).toMatch(/access to rehydration and referral/);
	});
});
