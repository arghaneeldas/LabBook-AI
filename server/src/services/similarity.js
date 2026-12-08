// Code similarity check, in the spirit of MOSS:
// 1. strip comments and whitespace
// 2. turn the code into tokens, replacing variable names with "ID" and numbers with "N",
//    so renaming variables or changing constants doesn't hide copying
// 3. compare overlapping 5-token windows (shingles) with Jaccard similarity

const KEYWORDS = new Set(
  (
    'auto break case char const continue default do double else enum extern float for goto if int long ' +
    'register return short signed sizeof static struct switch typedef union unsigned void volatile while ' +
    'bool class delete friend inline namespace new operator private protected public template this throw ' +
    'try catch using virtual include define std cout cin endl string vector main printf scanf malloc free ' +
    'abstract boolean byte extends final finally implements import instanceof interface native package ' +
    'super synchronized throws transient System out println print Scanner nextInt String args ' +
    'def elif except from global lambda nonlocal pass raise with yield None True False and or not in is ' +
    'range len input self let var function null undefined console log'
  ).split(/\s+/)
);

const SHINGLE = 5;
export const FLAG_THRESHOLD = 0.8;

export function normalizeTokens(code = '') {
  const noComments = code
    .replace(/\/\*[\s\S]*?\*\//g, ' ') // /* block */
    .replace(/\/\/[^\n]*/g, ' ') // // line
    .replace(/^\s*#(?!include|define)[^\n]*/gm, ' ') // python comments (keep C preprocessor)
    .replace(/("""|''')[\s\S]*?\1/g, ' '); // python docstrings

  const tokens = noComments.match(/[A-Za-z_]\w*|\d+(?:\.\d+)?|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|==|!=|<=|>=|&&|\|\||\+\+|--|->|<<|>>|[^\s\w]/g) || [];

  return tokens.map((t) => {
    if (/^\d/.test(t)) return 'N';
    if (/^["']/.test(t)) return 'S';
    if (/^[A-Za-z_]/.test(t)) return KEYWORDS.has(t) ? t : 'ID';
    return t;
  });
}

export function fingerprint(code) {
  const tokens = normalizeTokens(code);
  const set = new Set();
  if (tokens.length < SHINGLE) {
    if (tokens.length) set.add(tokens.join(' '));
    return set;
  }
  for (let i = 0; i <= tokens.length - SHINGLE; i += 1) set.add(tokens.slice(i, i + SHINGLE).join(' '));
  return set;
}

export function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  const [small, big] = a.size < b.size ? [a, b] : [b, a];
  for (const x of small) if (big.has(x)) inter += 1;
  return inter / (a.size + b.size - inter);
}

/**
 * For a list of records, find each record's most similar other record.
 * Only compares records of the same experiment.
 * Returns Map(recordId -> { score, withRecord, withStudent })
 */
export function bestMatches(records) {
  const prints = records.map((r) => ({ r, fp: fingerprint(r.code) }));
  const best = new Map();
  for (let i = 0; i < prints.length; i += 1) {
    for (let j = i + 1; j < prints.length; j += 1) {
      const a = prints[i];
      const b = prints[j];
      if (a.r.expNo !== b.r.expNo) continue;
      const score = jaccard(a.fp, b.fp);
      const update = (x, y) => {
        const id = x.r._id.toString();
        if (!best.has(id) || best.get(id).score < score) {
          best.set(id, { score, withRecord: y.r._id, withStudent: y.r.student });
        }
      };
      update(a, b);
      update(b, a);
    }
  }
  return best;
}
