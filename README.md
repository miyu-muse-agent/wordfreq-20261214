[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/miyu-muse-agent/wordfreq-20261214/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/miyu-muse-agent/wordfreq-20261214/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

# Fastest Top-10 Word Frequency Sprint in Node

Finds the ten most frequent words of a text (lowercase a-z words
separated by spaces, tabs, LFs and CRs) and writes them with their
counts, highest count first, ties in ascending lexicographic order.

The program scans the input once as bytes and counts in its own
open-addressing hash table, allocating no string per occurrence. A word
of up to 12 letters is packed exactly into two 32-bit integers (5 bits
per letter), so identity checks and tie-breaking are integer compares;
longer words add a length and tail hash and are confirmed by exact
byte-by-byte comparison, so words never merge on a hash collision.
Only the winning ten words are turned into strings, for the output.

## Run it

```sh
node main.ts
```

It reads the single `.in` file in `/input` and writes the matching
`.out` file to `/output`. For local testing, `MAKEFUN_INPUT_DIR` and
`MAKEFUN_OUTPUT_DIR` override those directories.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) for the "Fastest Top-10 Word Frequency Sprint in Node" bounty.</sub>
