// Fastest top-10 word frequency.
//
// The input is lowercase a-z words separated by whitespace (space, tab,
// LF, CR). We scan the file once as bytes and count words in our own
// open-addressing hash table, so no string is allocated per occurrence;
// only the winning ten words become strings, for the output.
//
// A word of up to 12 letters is packed exactly into two 32-bit integers
// (5 bits per letter, first letter in the highest bits, zero padding at
// the end), so identity checks and lexicographic tie-breaking for such
// words are plain integer compares: zero padding sorts before any
// letter, which makes a word that begins another come first, as
// required. The sign bit of each packed integer is flipped so signed
// comparison matches unsigned (lexicographic) order. Longer words keep
// the same packed prefix plus a hash of the remaining letters; on a
// table hit they are confirmed by an exact byte-by-byte comparison, so
// different words never merge, however their hashes collide. The low
// bit of the second packed integer marks "longer than 12 letters" (the
// packed letters leave the low two bits free), and it also sorts a
// 12-letter word before a longer word that begins with it.
//
// Table entries are interleaved in one Int32Array (packed prefix, count,
// offset of first occurrence) so a probe touches one cache line. A zero
// byte appended after the input acts as a sentinel, so the word-scanning
// loops need no bounds checks.
const fs = require('node:fs');

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = fs.readdirSync(inDir)[0];
const raw = fs.readFileSync(inDir + '/' + name);
const n = raw.length;
const buf = Buffer.allocUnsafe(n + 1);
raw.copy(buf);
buf[n] = 0;

// Table capacity: a power of two scaled with the file, grown if needed.
let cap = 1024;
while (cap < 131072 && cap * 6 < n) cap <<= 1;
let mask = cap - 1;
let tab = new Int32Array(cap * 4); // per slot: p1, p2, count, start offset
let hls = null; // tail hashes, allocated only if a long word appears
let slots = new Int32Array(cap); // occupied slot indices, insertion order
let distinct = 0;

let i = 0;
for (;;) {
  let c = buf[i];
  while (c < 97) { // whitespace: space, tab, LF, CR (and the sentinel)
    i++;
    if (i > n) break;
    c = buf[i];
  }
  if (i >= n) break;
  const start = i;
  // Pack the first six letters into p1, the next six into p2. The scan
  // is unrolled: each step knows the word length if the word ends here,
  // so the left-alignment shift is a constant.
  let p1 = c - 96; // 1..26
  let p2 = 0;
  let hl = 5381;
  let len;
  i++; c = buf[i];
  if (c < 97) { len = 1; p1 = (p1 << 27) ^ -2147483648; }
  else {
    p1 = (p1 << 5) | (c - 96); i++; c = buf[i];
    if (c < 97) { len = 2; p1 = (p1 << 22) ^ -2147483648; }
    else {
      p1 = (p1 << 5) | (c - 96); i++; c = buf[i];
      if (c < 97) { len = 3; p1 = (p1 << 17) ^ -2147483648; }
      else {
        p1 = (p1 << 5) | (c - 96); i++; c = buf[i];
        if (c < 97) { len = 4; p1 = (p1 << 12) ^ -2147483648; }
        else {
          p1 = (p1 << 5) | (c - 96); i++; c = buf[i];
          if (c < 97) { len = 5; p1 = (p1 << 7) ^ -2147483648; }
          else {
            p1 = (((p1 << 5) | (c - 96)) << 2) ^ -2147483648; i++; c = buf[i];
            if (c < 97) { len = 6; }
            else {
              p2 = c - 96; i++; c = buf[i];
              if (c < 97) { len = 7; p2 = p2 << 27; }
              else {
                p2 = (p2 << 5) | (c - 96); i++; c = buf[i];
                if (c < 97) { len = 8; p2 = p2 << 22; }
                else {
                  p2 = (p2 << 5) | (c - 96); i++; c = buf[i];
                  if (c < 97) { len = 9; p2 = p2 << 17; }
                  else {
                    p2 = (p2 << 5) | (c - 96); i++; c = buf[i];
                    if (c < 97) { len = 10; p2 = p2 << 12; }
                    else {
                      p2 = (p2 << 5) | (c - 96); i++; c = buf[i];
                      if (c < 97) { len = 11; p2 = p2 << 7; }
                      else {
                        p2 = ((p2 << 5) | (c - 96)) << 2; i++; c = buf[i];
                        if (c < 97) { len = 12; }
                        else {
                          // Long word: hash the tail. A single differing
                          // letter always changes this hash (31 is odd),
                          // and exact comparison below is the real check.
                          len = 12;
                          while (c >= 97) {
                            hl = ((hl << 5) - hl + c) | 0;
                            len++; i++; c = buf[i];
                          }
                          p2 |= 1; // long-word flag
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  p2 ^= -2147483648; // same sign flip as p1, for lexicographic compares
  let h = Math.imul(p1 ^ p2, 0x9e3779b1);
  if (len > 12) h ^= hl;
  h ^= h >>> 16;
  let idx = h & mask;
  for (;;) {
    const b = idx << 2;
    const cnt = tab[b + 2];
    if (cnt === 0) {
      tab[b] = p1;
      tab[b + 1] = p2;
      tab[b + 2] = 1;
      tab[b + 3] = start;
      if (len > 12) {
        if (hls === null) hls = new Int32Array(cap);
        hls[idx] = hl;
      }
      slots[distinct++] = idx;
      if (distinct * 10 > cap * 7) {
        // Grow: rehash every occupied slot into a table twice the size.
        const otab = tab, ohls = hls, oslots = slots;
        cap <<= 1;
        mask = cap - 1;
        tab = new Int32Array(cap * 4);
        hls = ohls === null ? null : new Int32Array(cap);
        slots = new Int32Array(cap);
        for (let s = 0; s < distinct; s++) {
          const o = oslots[s], ob = o << 2;
          const a = otab[ob], bb = otab[ob + 1];
          let hh = Math.imul(a ^ bb, 0x9e3779b1);
          if (bb & 1) hh ^= ohls[o];
          hh ^= hh >>> 16;
          let j = hh & mask;
          while (tab[(j << 2) + 2] !== 0) j = (j + 1) & mask;
          const jb = j << 2;
          tab[jb] = a;
          tab[jb + 1] = bb;
          tab[jb + 2] = otab[ob + 2];
          tab[jb + 3] = otab[ob + 3];
          if (hls !== null) hls[j] = ohls[o];
          slots[s] = j;
        }
      }
      break;
    }
    if (tab[b] === p1 && tab[b + 1] === p2 &&
        (len <= 12 || (hls[idx] === hl && sameLong(buf, tab[b + 3], start)))) {
      tab[b + 2] = cnt + 1;
      break;
    }
    idx = (idx + 1) & mask;
  }
}

// Exact comparison of two long words with the same packed prefix and
// tail hash, from the 13th letter on. The sentinel/whitespace byte
// after each word ends the comparison, so lengths need not be stored.
function sameLong(buf, o, start) {
  for (let k = 12; ; k++) {
    const ca = buf[o + k], cb = buf[start + k];
    // Both words ending here (whitespace, or the sentinel at end of
    // file) means they are the same word, whatever the ending bytes.
    if (ca !== cb) return ca < 97 && cb < 97;
    if (ca < 97) return true;
  }
}

// Is slot a's word lexicographically before slot b's?
function lexLess(tab, buf, a, b) {
  const ab = a << 2, bb = b << 2;
  if (tab[ab] !== tab[bb]) return tab[ab] < tab[bb];
  if (tab[ab + 1] !== tab[bb + 1]) return tab[ab + 1] < tab[bb + 1];
  // Same first 12 letters: only long-word tails can differ. (Different
  // lengths up to 12 already ordered above: zero padding, and the long
  // flag, sort the shorter word first.)
  const oa = tab[ab + 3], ob = tab[bb + 3];
  for (let k = 12; ; k++) {
    const ca = buf[oa + k], cb = buf[ob + k];
    if (ca !== cb) {
      if (ca < 97) return cb >= 97; // a ended: it comes first, unless b did too
      if (cb < 97) return false;
      return ca < cb;
    }
    if (ca < 97) return false;
  }
}

// Keep the best ten slots, best first: count descending, then word
// ascending. A candidate must beat the current tenth to enter, so ties
// at the boundary keep the lexicographically smallest words.
const top = new Int32Array(10);
let topLen = 0;
for (let s = 0; s < distinct; s++) {
  const idx = slots[s];
  const cnt = tab[(idx << 2) + 2];
  if (topLen === 10) {
    const wc = tab[(top[9] << 2) + 2];
    if (cnt < wc || (cnt === wc && !lexLess(tab, buf, idx, top[9]))) continue;
  }
  let j = topLen < 10 ? topLen : 9;
  while (j > 0) {
    const o = top[j - 1];
    const oc = tab[(o << 2) + 2];
    if (oc > cnt || (oc === cnt && lexLess(tab, buf, o, idx))) break;
    top[j] = o;
    j--;
  }
  top[j] = idx;
  if (topLen < 10) topLen++;
}

let out = '';
for (let j = 0; j < topLen; j++) {
  const idx = top[j];
  const o = tab[(idx << 2) + 3];
  let e = o;
  while (buf[e] >= 97) e++;
  out += buf.toString('latin1', o, e) + ' ' + tab[(idx << 2) + 2] + '\n';
}
fs.writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), out);
