// Fastest Log Secret Redactor: mask API keys, emails and card numbers.
//
// The three passes run in the brief's exact order, each on the whole text
// left by the previous pass, so what an earlier pass writes takes part in
// the later ones exactly as the brief's three replace calls would.
//
// Encoding: the file is read and written as latin1 instead of UTF-8.
// Every byte maps to the code point of the same value, so non-ASCII UTF-8
// bytes pass through untouched byte-for-byte, the string stays one-byte
// (faster scans, half the memory of a two-byte string holding emoji or
// other scripts), and no UTF-8 decode/encode work is done at all. All
// three patterns name only ASCII characters, and without the u flag \b
// treats every character above U+007F as a non-word character, exactly
// as it treats the individual UTF-8 bytes (all >= 0x80) here, so matches
// are identical to running the same passes on the decoded UTF-8 text.
//
// Keys and cards use the brief's regexes directly. Emails do not: the
// email pattern's local part makes the regex engine try a greedy run at
// nearly every word character in the log, which dominates the CPU time.
// Instead each '@' is found with indexOf, the local part is expanded
// backwards over exactly the pattern's local-part characters, and the
// domain part is matched with the pattern's own domain regex anchored
// right after the '@'. That finds the same leftmost, non-overlapping
// matches: a match is fixed by its '@', its local part is the maximal
// run of local characters before that '@' (never reaching back into a
// previous match), and a shorter local part could never rescue an '@'
// whose domain fails, so failed '@'s are simply skipped.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const LOCAL = new Uint8Array(256);
for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._%+-') {
  LOCAL[c.charCodeAt(0)] = 1;
}
const DOMAIN = /[A-Za-z0-9.-]+\.[A-Za-z]{2,}/y;

function maskEmails(text) {
  let at = text.indexOf('@');
  if (at < 0) return text;
  let out = '';
  let last = 0; // end of the last match; output is built up to here
  while (at >= 0) {
    let start = at;
    while (start > last && LOCAL[text.charCodeAt(start - 1)]) start--;
    let matched = false;
    if (start < at) {
      DOMAIN.lastIndex = at + 1;
      const m = DOMAIN.exec(text);
      if (m) {
        const end = at + 1 + m[0].length;
        out += text.slice(last, start) + '[EMAIL]';
        last = end;
        at = text.indexOf('@', end);
        matched = true;
      }
    }
    if (!matched) at = text.indexOf('@', at + 1);
  }
  return last === 0 ? text : out + text.slice(last);
}

const name = readdirSync('/input')[0];
const text = readFileSync('/input/' + name, 'latin1');
const out = maskEmails(text.replace(/(?:[sp]k|mfk)_[A-Za-z0-9_-]{12,}/g, '[KEY]'))
  .replace(/\b\d{4}(?:[- ]?\d{4}){3}\b/g, '[CARD]');
writeFileSync('/output/' + name.slice(0, -3) + '.out', out, 'latin1');
