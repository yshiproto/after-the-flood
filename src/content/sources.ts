export type Reference = Readonly<{
	id: "farmer-2004" | "nations-monte-1996" | "who-2026a" | "who-2026b";
	before: string;
	italic: string;
	after: string;
	url: string;
}>;

export const REFERENCES: readonly Reference[] = [
	{
		id: "farmer-2004",
		before: "Farmer, Paul. 2004. “An Anthropology of Structural Violence.” ",
		italic: "Current Anthropology",
		after: " 45 (3): 305–25. ",
		url: "https://doi.org/10.1086/382250",
	},
	{
		id: "nations-monte-1996",
		before:
			"Nations, Marilyn K., and Cristina M. G. Monte. 1996. “‘I’m Not Dog, No!’: Cries of Resistance against Cholera Control Campaigns.” ",
		italic: "Social Science & Medicine",
		after: " 43 (6): 1007–24. ",
		url: "https://doi.org/10.1016/0277-9536(96)00083-4",
	},
	{
		id: "who-2026a",
		before: "World Health Organization. 2026a. “Cholera.” September 29, 2026. ",
		italic: "",
		after: "",
		url: "https://www.who.int/news-room/fact-sheets/detail/cholera",
	},
	{
		id: "who-2026b",
		before: "World Health Organization. 2026b. ",
		italic: "Risk Communication and Community Engagement Readiness and Response Toolkit: Cholera",
		after: ". Geneva: World Health Organization. ",
		url: "https://www.who.int/publications/i/item/9789240122062",
	},
];

export const DISCLAIMER =
	"This fictional game simplifies cholera prevention and care for educational purposes. Its numbers and rules are not real-world predictions, medical advice, or a representation of any specific community.";

export const ACKNOWLEDGMENTS: readonly string[] = [
	"Made for ANTH265 as an educational strategy game.",
	"Farmer (2004) shapes the unequal starting water and services and the equity-based ending. Nations and Monte (1996) shape co-design and respectful local participation. WHO (2026a) separates prevention through water and sanitation from care through rehydration. WHO (2026b) shapes how community participation guides where interventions go.",
	"The town, its districts, and its map are fictional and drawn in code for this game. It uses no third-party images, fonts, or audio.",
	"Built with React, TypeScript, and Vite.",
];
