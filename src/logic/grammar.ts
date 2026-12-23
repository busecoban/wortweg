/** `**bold**` marks the words to highlight in rules. */
export interface GrammarQuestion {
  /** The gap is written as `___`; some questions have two gaps and some none. */
  question: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
  why: string;
  /** The full correct sentence, shown after a wrong answer. */
  sentence: string;
}

export interface GrammarTopic {
  id: string;
  title: string;
  titleTr: string;
  rule: string[];
  table: { head: string[]; rows: string[][] };
  examples: { de: string; tr: string }[];
  questions: GrammarQuestion[];
}

export interface GrammarUnit {
  id: string;
  title: string;
  titleTr: string;
  topics: GrammarTopic[];
}

export interface GrammarLevel {
  id: string;
  units: GrammarUnit[];
}

export interface GrammarData {
  levels: GrammarLevel[];
}
