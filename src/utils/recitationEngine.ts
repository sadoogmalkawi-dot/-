export interface RecitationTokenParts {
  leading: string;
  core: string;
  trailing: string;
}

export interface RecitationBlankGrade {
  index: number;
  expected: string;
  typed: string;
  isBlank: boolean;
  isCorrect: boolean;
}

export interface RecitationGradeSummary {
  grades: Record<number, RecitationBlankGrade>;
  totalBlanks: number;
  answeredCount: number;
  correctCount: number;
  pct: number;
  passed: boolean;
}

const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const ARABIC_PUNCT_REGEX = /[﴿﴾«».,،؛:؟?!()[\]{}\-_"'`]/g;

/**
 * Splits a whitespace token into leading/trailing punctuation and its core Arabic word,
 * so punctuation remains visible outside typing blanks.
 */
export function splitRecitationToken(token: string): RecitationTokenParts {
  const match = token.match(/^([﴿﴾«».,،؛:؟?!()[\]{}"'`]*)(.*?)([﴿﴾«».,،؛:؟?!()[\]{}"'`]*)$/);
  if (!match) {
    return { leading: '', core: token, trailing: '' };
  }
  return {
    leading: match[1] ?? '',
    core: match[2] ?? token,
    trailing: match[3] ?? '',
  };
}

/**
 * Normalizes an Arabic Quran/Hadith token for keyboard typing verification:
 * removes harakat, dagger alef, tatweel, and punctuation; normalizes alef variants (أ/إ/آ/ٱ -> ا).
 */
export function normalizeArabicForRecitation(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(ARABIC_DIACRITICS_REGEX, '')
    .replace(ARABIC_PUNCT_REGEX, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isRecitationWordMatch(expectedWord: string, typedWord: string): boolean {
  const normExpected = normalizeArabicForRecitation(expectedWord);
  const normTyped = normalizeArabicForRecitation(typedWord);
  if (!normExpected || !normTyped) return false;
  return normExpected === normTyped;
}

export function gradeRecitationBlanks(
  words: string[],
  hiddenIndices: Set<number>,
  typedInputs: Record<number, string>
): RecitationGradeSummary {
  const grades: Record<number, RecitationBlankGrade> = {};
  let totalBlanks = 0;
  let answeredCount = 0;
  let correctCount = 0;

  const sortedIndices = Array.from(hiddenIndices).sort((a, b) => a - b);
  for (const idx of sortedIndices) {
    const rawWord = words[idx];
    if (!rawWord) continue;
    const { core } = splitRecitationToken(rawWord);
    const expected = core || rawWord;
    const typed = (typedInputs[idx] ?? '').trim();
    const isBlank = typed.length === 0;
    const isCorrect = !isBlank && isRecitationWordMatch(expected, typed);

    totalBlanks++;
    if (!isBlank) answeredCount++;
    if (isCorrect) correctCount++;

    grades[idx] = {
      index: idx,
      expected,
      typed,
      isBlank,
      isCorrect,
    };
  }

  const pct = totalBlanks > 0 ? Math.round((correctCount / totalBlanks) * 100) : 0;
  return {
    grades,
    totalBlanks,
    answeredCount,
    correctCount,
    pct,
    passed: totalBlanks > 0 && pct >= 85,
  };
}
