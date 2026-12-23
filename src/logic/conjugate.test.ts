import { describe, expect, it } from "vitest";
import verbData from "../data/verbs.json";
import wordData from "../data/words.json";
import {
  conjugate,
  PERSONS,
  practiceFrame,
  principalParts,
  reflexivePronoun,
  TENSES,
  type Person,
  type Tense,
  type Verb,
} from "./conjugate";

const verbs = verbData as unknown as Record<string, Verb>;
const words = wordData.words.filter((word) => word.pos === "verb");
const verbOf = (de: string) => verbs[words.find((word) => word.de === de)!.id];
const forms = (de: string, tense: Tense) =>
  Object.values(conjugate(verbOf(de), de, tense)).map((form) => form.join(" "));
const form = (de: string, tense: Tense, person: Person) =>
  conjugate(verbOf(de), de, tense)[person];

describe("conjugate", () => {
  it.each([
    ["machen", "mache machst macht machen macht machen"],
    ["arbeiten", "arbeite arbeitest arbeitet arbeiten arbeitet arbeiten"],
    ["öffnen", "öffne öffnest öffnet öffnen öffnet öffnen"],
    ["rechnen", "rechne rechnest rechnet rechnen rechnet rechnen"],
    ["lernen", "lerne lernst lernt lernen lernt lernen"],
    ["tanzen", "tanze tanzt tanzt tanzen tanzt tanzen"],
    ["sammeln", "sammle sammelst sammelt sammeln sammelt sammeln"],
    ["spielen", "spiele spielst spielt spielen spielt spielen"],
    ["ändern", "ändere änderst ändert ändern ändert ändern"],
    ["fahren", "fahre fährst fährt fahren fahrt fahren"],
    ["sein", "bin bist ist sind seid sind"],
    ["können", "kann kannst kann können könnt können"],
    ["tun", "tue tust tut tun tut tun"],
  ])("builds the present of %s", (de, expected) => {
    expect(forms(de, "praesens").join(" ")).toBe(expected);
  });

  it.each([
    ["machen", "machte machtest machte machten machtet machten"],
    [
      "arbeiten",
      "arbeitete arbeitetest arbeitete arbeiteten arbeitetet arbeiteten",
    ],
    ["gehen", "ging gingst ging gingen gingt gingen"],
    ["finden", "fand fandest fand fanden fandet fanden"],
    ["lesen", "las last las lasen last lasen"],
    ["denken", "dachte dachtest dachte dachten dachtet dachten"],
    ["schreien", "schrie schriest schrie schrien schriet schrien"],
  ])("builds the Präteritum of %s", (de, expected) => {
    expect(forms(de, "praeteritum").join(" ")).toBe(expected);
  });

  it("separates the prefix and the parts of compound tenses", () => {
    expect(form("anrufen", "praesens", "ich")).toEqual(["rufe", "an"]);
    expect(form("anrufen", "perfekt", "du")).toEqual(["hast", "angerufen"]);
    expect(form("fahren", "plusquamperfekt", "wir")).toEqual([
      "waren",
      "gefahren",
    ]);
    expect(form("anrufen", "futur1", "er")).toEqual(["wird", "anrufen"]);
    expect(form("fahren", "futur2", "ihr")).toEqual([
      "werdet",
      "gefahren sein",
    ]);
    expect(form("machen", "futur2", "sie")).toEqual([
      "werden",
      "gemacht haben",
    ]);
  });

  it("writes the parts of verbs of two words separately", () => {
    expect(form("Rad fahren", "praesens", "er")).toEqual(["fährt", "Rad"]);
    expect(form("Rad fahren", "perfekt", "er")).toEqual([
      "ist",
      "Rad gefahren",
    ]);
    expect(form("erkältet sein", "perfekt", "ich")).toEqual([
      "bin",
      "erkältet gewesen",
    ]);
  });

  it.each([
    ["besuchen", "besucht"],
    ["studieren", "studiert"],
    ["vorbereiten", "vorbereitet"],
    ["einkaufen", "eingekauft"],
    ["umarmen", "umarmt"],
    ["wiederholen", "wiederholt"],
    ["anerkennen", "anerkannt"],
    ["vergessen", "vergessen"],
    ["besitzen", "besessen"],
    ["frühstücken", "gefrühstückt"],
  ])("builds the participle of %s", (de, expected) => {
    expect(form(de, "perfekt", "er")).toEqual(["hat", expected]);
  });

  it("uses würde in the Konjunktiv II except for the common short forms", () => {
    expect(form("machen", "konjunktiv2", "ich")).toEqual(["würde", "machen"]);
    expect(form("sein", "konjunktiv2", "du")).toEqual(["wärst"]);
    expect(form("haben", "konjunktiv2", "wir")).toEqual(["hätten"]);
  });

  it.each([
    ["fahren", "fahr fahrt fahren Sie"],
    ["geben", "gib gebt geben Sie"],
    ["warten", "warte wartet warten Sie"],
    ["zeigen", "zeig zeigt zeigen Sie"],
    ["entschuldigen", "entschuldige entschuldigt entschuldigen Sie"],
    ["sein", "sei seid seien Sie"],
    ["aufstehen", "steh auf steht auf stehen Sie auf"],
  ])("builds the imperative of %s", (de, expected) => {
    expect(forms(de, "imperativ").join(" ")).toBe(expected);
  });

  it("leaves out the forms a verb does not have", () => {
    expect(conjugate(verbOf("regnen"), "regnen", "praesens")).toEqual({
      er: ["regnet"],
    });
    expect(
      Object.keys(conjugate(verbOf("passieren"), "passieren", "perfekt")),
    ).toEqual(["er", "sie"]);
    expect(conjugate(verbOf("können"), "können", "imperativ")).toEqual({});
    expect(conjugate(verbOf("möchten"), "möchten", "perfekt")).toEqual({});
  });

  it("puts the reflexive pronoun into the practice sentence", () => {
    expect(reflexivePronoun(verbOf("freuen"), "ich")).toBe("mich");
    expect(practiceFrame(verbOf("freuen"), "du")).toBe(
      "dich über das Geschenk",
    );
    expect(practiceFrame(verbOf("ansehen"), "ich")).toBe("mir einen Film");
    expect(reflexivePronoun(verbOf("fahren"), "ich")).toBeNull();
  });

  it("names the principal parts", () => {
    expect(principalParts(verbOf("fahren"), "fahren")).toEqual([
      "er fährt",
      "fuhr",
      "ist gefahren",
    ]);
  });
});

describe("verbs.json", () => {
  it("has an entry for every verb and nothing else", () => {
    expect(Object.keys(verbs).sort()).toEqual(
      words.map((word) => word.id).sort(),
    );
  });

  it.each(words.map((word) => [word.de, word.id]))(
    "has every form of %s",
    (de, id) => {
      const verb = verbs[id];
      expect(verb.frame).toMatch(/\S/);
      expect(/^sich\b/.test(verb.frame)).toBe(verb.reflexive !== undefined);
      if (verb.persons) expect(verb.subject).toMatch(/\S/);
      const present = verb.present ?? [];
      expect([0, 6]).toContain(present.length);
      for (const tense of TENSES) {
        if (verb.tenses && !verb.tenses.includes(tense)) continue;
        const built = conjugate(verb, de, tense);
        const count = tense === "imperativ" ? 3 : PERSONS.length;
        if (!verb.persons) expect(Object.keys(built)).toHaveLength(count);
        for (const parts of Object.values(built))
          for (const part of parts) expect(part).toMatch(/^[A-Za-zäöüß ]+$/);
      }
    },
  );
});
