# Fastest Log Secret Redactor: Mask PII & Keys

[![make.fun · u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/Liamabukcubung22/log-redactor-20261217/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/Liamabukcubung22/log-redactor-20261217/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

Entry for the make.fun bounty
[u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f):
scrub API keys, email addresses and 16-digit card numbers from a log file,
leaving every other byte exactly as it was. Lowest total CPU time wins.

## How it works

`main.ts` (Node.js 22, standard library only) reads the single file in
`/input/<id>.in` and writes the sanitized text to `/output/<id>.out`,
applying the brief's three regular expressions to the whole text in the
brief's exact order:

1. `/(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g` becomes `[KEY]`
2. `/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g` becomes `[EMAIL]`
3. `/\b(?:\d{4}[- ]?){3}\d{4}\b/g` becomes `[CARD]`

The order matters: what an earlier pass writes takes part in the later
passes (a key inside an email is masked first and breaks the email; a card
glued to the end of an email becomes a card once the email is `[EMAIL]`).

Keys and cards use the brief's regexes directly. Emails do not: that
pattern's local part makes the regex engine try a greedy run at nearly
every word character in the log, which dominates the CPU time. Instead
each `@` is found with `indexOf`, the local part is expanded backwards
over exactly the pattern's local-part characters, and the domain part is
matched with the pattern's own domain regex anchored right after the
`@`. A match is fixed by its `@` and its local part is the maximal run
of local characters before it (never reaching back into a previous
match), and a shorter local part could never rescue an `@` whose domain
fails, so this finds exactly the same leftmost, non-overlapping matches
as the brief's email replace, at a fraction of the cost.

## Why latin1

The input is UTF-8 text and the output must match byte for byte. Instead
of decoding UTF-8 and re-encoding it, the program reads and writes the
file as latin1, where each byte is the code point of the same value.
Non-ASCII UTF-8 bytes therefore pass through untouched, the string stays
one-byte so the regex engine scans it faster and uses half the memory of
a two-byte string, and no UTF-8 decode/encode work happens at all. All
three patterns name only ASCII characters, and without the `u` flag `\b`
treats every character above U+007F as a non-word character, exactly as
it treats the individual UTF-8 bytes (all >= 0x80), so the matches are
identical to running the same three passes on the decoded UTF-8 text.

## Example

Input:

```text
user=alice@example.com token=sk_live_0123456789abcdef card=4532-1111-2222-3333 ok=200
```

Output:

```text
user=[EMAIL] token=[KEY] card=[CARD] ok=200
```

## Run

```sh
node main.ts   # reads /input/<id>.in, writes /output/<id>.out
```

## License

MIT, see [LICENSE](LICENSE).
