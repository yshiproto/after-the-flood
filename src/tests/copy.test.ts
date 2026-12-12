import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { ACTION_EXPLANATIONS } from "../content/copy";

const BANNED_STEMS: readonly string[] = [
	"dirty",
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

const BANNED_WORDS: readonly string[] = ["bad"];

const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const phrase = (term: string) => term.split(" ").map(escape).join("\\s+");
const PATTERNS = [
	...BANNED_STEMS.map((term) => ({ term, pattern: new RegExp(`\\b${phrase(term)}`, "i") })),
	...BANNED_WORDS.map((term) => ({ term, pattern: new RegExp(`\\b${phrase(term)}\\b`, "i") })),
];
const BANNED_TERMS = PATTERNS.map(({ term }) => term);

const JSX_SPACE = /\{\s*(["'`])\s+\1\s*\}/g;

const findBannedTerms = (text: string) => {
	const prose = text.replace(JSX_SPACE, " ");
	return PATTERNS.filter(({ pattern }) => pattern.test(prose)).map(({ term }) => term);
};

const scanFile = (url: URL) => findBannedTerms(readFileSync(url, "utf8"));

const dir = (path: string) => new URL(`../${path}/`, import.meta.url);
const COPY_FILES = [
	...readdirSync(dir("content")).map((name) => new URL(name, dir("content"))),
	...readdirSync(dir("components")).map((name) => new URL(name, dir("components"))),
	new URL("../game/narrative.ts", import.meta.url),
	new URL("../game/actions.ts", import.meta.url),
];

const plantedFile = (term: string) => {
	const words = term.toUpperCase().split(" ");
	const jsx = `export const Planted = () => (\n\t<p>\n\t\tThis line plants ${words.join('{" "}\n\t\t')} on purpose.\n\t</p>\n);\n`;
	const path = join(mkdtempSync(join(tmpdir(), "copy-test-")), "Planted.tsx");
	writeFileSync(path, jsx);
	return pathToFileURL(path);
};

describe("copy ethics", () => {
	it.each(COPY_FILES.map((url) => [url.pathname.split("/src/")[1], url] as const))(
		"src/%s uses no banned term",
		(_, url) => {
			expect(scanFile(url)).toEqual([]);
		},
	);

	it.each(BANNED_TERMS)("fails the file scan on a planted %s in JSX text", (term) => {
		expect(scanFile(plantedFile(term))).toContain(term);
	});

	it("matches a banned phrase split by any whitespace", () => {
		expect(findBannedTerms("They would buy\n\t\ttheir   trust.")).toContain("buy their trust");
	});

	it("bans 'bad' as a word without flagging words that only start with it", () => {
		expect(findBannedTerms("a bad district")).toContain("bad");
		expect(findBannedTerms("a status badge")).toEqual([]);
	});

	it("describes co-design residents as collaborators with expertise", () => {
		expect(ACTION_EXPLANATIONS.coDesign).toMatch(/collaborators with expertise/);
	});

	it("says rehydration supplies do not reduce new infections and treatment points mean rehydration and referral", () => {
		expect(ACTION_EXPLANATIONS.orsSupplies).toMatch(/do not reduce new infections/);
		expect(ACTION_EXPLANATIONS.treatmentPoint).toMatch(/access to rehydration and referral/);
	});
});
