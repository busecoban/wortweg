export const PERSONS = ["ich", "du", "er", "wir", "ihr", "sie"] as const;
/** `er` also stands for sie (singular) and es, `sie` also for the polite Sie. */
export type Person = (typeof PERSONS)[number];

export const TENSES = [
  "praesens",
  "praeteritum",
  "perfekt",
  "plusquamperfekt",
  "futur1",
  "futur2",
  "konjunktiv2",
  "imperativ",
] as const;
export type Tense = (typeof TENSES)[number];

/**
 * What the rules cannot derive from the infinitive of a verb. The forms are those of the verb without its prefix:
 * `ruft` for `anrufen`.
 */
export interface Verb {
  /** Separable prefix; ends with a space if it is written as a word of its own (`Rad `). */
  prefix?: string;
  /** Case of the reflexive pronoun. */
  reflexive?: "acc" | "dat";
  /** Auxiliary of the compound tenses; `haben` if missing. */
  aux?: "sein";
  irregular?: true;
  /** All six present forms, in the order of `PERSONS`. */
  present?: string[];
  /** Second and third person singular of the present, if their vowel changes. */
  du?: string;
  er?: string;
  /** First person singular of the Präteritum. */
  past?: string;
  participle?: string;
  /** First person singular of the Konjunktiv II, if it is used instead of `würde` and the infinitive. */
  subjunctive?: string;
  /** Imperative for du, if the rules give a wrong one. */
  imperative?: string;
  /** The verb is only used in the third person. */
  persons?: "es";
  /** Subject of the practice sentence of a verb with `persons`. */
  subject?: string;
  /** The tenses that exist; all of them if missing. */
  tenses?: Tense[];
  /** Rest of a practice sentence that fits every subject and tense, such as `mit dem Bus zur Arbeit`. */
  frame: string;
}

/** Finite verb, and what stands at the end of the clause: `['rufe', 'an']`, `['bin', 'gefahren']`. */
export type VerbForm = [finite: string] | [finite: string, rest: string];
export type VerbForms = Partial<Record<Person, VerbForm>>;

const HABEN = ["habe", "hast", "hat", "haben", "habt", "haben"];
const SEIN = ["bin", "bist", "ist", "sind", "seid", "sind"];
const WERDEN = ["werde", "wirst", "wird", "werden", "werdet", "werden"];

const REFLEXIVE: Record<"acc" | "dat", Record<Person, string>> = {
  acc: {
    ich: "mich",
    du: "dich",
    er: "sich",
    wir: "uns",
    ihr: "euch",
    sie: "sich",
  },
  dat: {
    ich: "mir",
    du: "dir",
    er: "sich",
    wir: "uns",
    ihr: "euch",
    sie: "sich",
  },
};

/** Stems that need an `e` before `t` and `st`: `arbeit-`, `öffn-`, `rechn-`, but not `lern-` or `wohn-`. */
const needsE = (stem: string) => /([td]|([^aeiouäöülrhmn]|ch)[mn])$/.test(stem);
const endsInS = (stem: string) => /[sßzx]$/.test(stem);
const stemOf = (base: string) => base.replace(/(?<=e[lr])n$|en$|n$/, "");
/** Stem before the ending `e`: `sammle`, but `ändere`. */
const stemBeforeE = (base: string) => stemOf(base.replace(/eln$/, "len"));

/** The infinitive without `sich` and without the separable prefix. */
function baseOf(verb: Verb, infinitive: string): string {
  return infinitive.replace(/^sich /, "").slice(verb.prefix?.length ?? 0);
}

function presentForms(verb: Verb, base: string): string[] {
  if (verb.present) return verb.present;
  const stem = stemOf(base);
  const e = needsE(stem) ? "e" : "";
  const er = verb.er ?? `${stem}${e}t`;
  return [
    `${stemBeforeE(base)}e`,
    verb.du ?? `${stem}${e}${endsInS(stem) ? "" : "s"}t`,
    er,
    base,
    `${stem}${e}t`,
    base,
  ];
}

/** Endings of the Präteritum and the Konjunktiv II, added to the first person singular. */
function pastForms(first: string): string[] {
  if (first === "wäre")
    return ["wäre", "wärst", "wäre", "wären", "wärt", "wären"];
  if (first.endsWith("e"))
    return [first, `${first}st`, first, `${first}n`, `${first}t`, `${first}n`];
  const e = /[td]$/.test(first) ? "e" : "";
  const du = endsInS(first) ? `${first}t` : `${first}${e}st`;
  return [first, du, first, `${first}en`, `${first}${e}t`, `${first}en`];
}

function pastOf(verb: Verb, base: string): string {
  const stem = stemOf(base);
  return verb.past ?? `${stem}${needsE(stem) ? "e" : ""}te`;
}

/** Past participle with the prefix: `angerufen`, `Rad gefahren`, `besucht`. */
export function participle(verb: Verb, infinitive: string): string {
  const base = baseOf(verb, infinitive);
  const stem = stemOf(base);
  const withoutGe =
    /ieren$/.test(base) ||
    /^(be|emp|ent|er|ge|ver|zer|hinter|umarm|unter|über|wider|wieder)/.test(
      base,
    );
  const regular = `${withoutGe ? "" : "ge"}${stem}${needsE(stem) ? "e" : ""}t`;
  return `${verb.prefix ?? ""}${verb.participle ?? regular}`;
}

function imperativeForms(verb: Verb, base: string): VerbForm[] {
  const stem = stemOf(base);
  const du =
    verb.imperative ??
    (/(eln|ern|ieren|[^e]igen)$/.test(base) || needsE(stem)
      ? `${stemBeforeE(base)}e`
      : stem);
  const plural = base === "sein" ? "seien" : base;
  return [[du], [presentForms(verb, base)[4]], [`${plural} Sie`]];
}

/**
 * The forms of a tense. The imperative has the persons `du`, `ihr` and `sie` (`fahren Sie`). Persons and tenses that the
 * verb does not have are missing. Reflexive pronouns are not part of the forms: see `reflexivePronoun`.
 */
export function conjugate(
  verb: Verb,
  infinitive: string,
  tense: Tense,
): VerbForms {
  if (verb.tenses && !verb.tenses.includes(tense)) return {};
  const plain = infinitive.replace(/^sich /, "");
  const base = baseOf(verb, infinitive);
  const prefix = verb.prefix?.trim();

  if (tense === "imperativ") {
    if (verb.persons) return {};
    const [du, ihr, sie] = imperativeForms(verb, base).map(
      ([form]): VerbForm => (prefix ? [form, prefix] : [form]),
    );
    return { du, ihr, sie };
  }

  const done = participle(verb, infinitive);
  const forms: { finite: string[]; rest?: string } = {
    praesens: () => ({ finite: presentForms(verb, base), rest: prefix }),
    praeteritum: () => ({
      finite: pastForms(pastOf(verb, base)),
      rest: prefix,
    }),
    perfekt: () => ({ finite: verb.aux ? SEIN : HABEN, rest: done }),
    plusquamperfekt: () => ({
      finite: pastForms(verb.aux ? "war" : "hatte"),
      rest: done,
    }),
    futur1: () => ({ finite: WERDEN, rest: plain }),
    futur2: () => ({ finite: WERDEN, rest: `${done} ${verb.aux ?? "haben"}` }),
    konjunktiv2: () =>
      verb.subjunctive
        ? { finite: pastForms(verb.subjunctive), rest: prefix }
        : { finite: pastForms("würde"), rest: plain },
  }[tense]();

  const persons = verb.persons
    ? verb.subject === "Es"
      ? (["er"] as const)
      : (["er", "sie"] as const)
    : PERSONS;
  return Object.fromEntries(
    persons.map((person) => {
      const finite = forms.finite[PERSONS.indexOf(person)];
      return [person, forms.rest ? [finite, forms.rest] : [finite]];
    }),
  );
}

/** `mich` in "ich freue mich"; `null` if the verb is not reflexive. */
export function reflexivePronoun(verb: Verb, person: Person): string | null {
  return verb.reflexive ? REFLEXIVE[verb.reflexive][person] : null;
}

/** The frame of the practice sentence with the reflexive pronoun of the person. */
export function practiceFrame(verb: Verb, person: Person): string {
  return verb.reflexive
    ? verb.frame.replace(/^sich\b/, REFLEXIVE[verb.reflexive][person])
    : verb.frame;
}

/** The short line of a card, such as `['er fährt', 'fuhr', 'ist gefahren']`. */
export function principalParts(verb: Verb, infinitive: string): string[] {
  const part = (tense: Tense) =>
    conjugate(verb, infinitive, tense).er?.join(" ");
  const present = part("praesens");
  const subject = verb.subject === "Es" ? "es" : "er";
  return [
    present && `${subject} ${present}`,
    part("praeteritum"),
    part("perfekt"),
  ].filter((form) => form !== undefined);
}
