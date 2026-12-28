// The inline runs of an answer as elements: bold, italic, code and links, shared by the blocks that hold text
// (paragraphs, lists, table cells), with the caret that follows the last run while the answer streams. A link
// labelled with its address carries dir="ltr", which also isolates it, so an address reads host first in a Hebrew
// answer and a U+202E that the answer writes before it leaves the address in its written order. Its segments in
// another script are drawn in a <bdi>, which isolates them with no invisible character in the text a visitor copies.
// So are the phone numbers and the amounts written with spaces that numberOrder.ts finds in the runs.
// A price stays on one line with its currency sign, by a style too, so the space a visitor copies is the one written.
// Emphasised words that hold Arabic letters are marked, so the styles draw them upright and heavier.

import type { ReactNode } from 'react';
import { onSite } from './answerInline.ts';
import type { InlineRun } from './answerInline.ts';
import { hasArabicLetters } from './arabicLetters.ts';
import { numbersApart } from './numberOrder.ts';
import { runsText } from './textDirection.ts';

// An amount with its groups and decimals, and the currency sign on either side of it. The lengths are bounded, so a run
// of digits longer than any price still breaks inside a narrow module, and a long line is read once. A sign that opens
// a text belongs to the amount before it, in bold or set apart by numberOrder.ts, as in a cell that holds `1 249 €`,
// unless an amount follows it, as in `**Price:** € 79`. The sign of `iPhone 15 $799` belongs to the 799 too.
const AMOUNT = String.raw`\d{1,9}(?:[.,]\d{1,3}){0,3}(?:[ \u00a0\u202f]\d{3}){0,3}(?:[.,]\d{1,2})?`;
const PRICE = new RegExp(
  String.raw`(^ \p{Sc}(?! ?\d)|\p{Sc} ?${AMOUNT}(?!\d)|(?<![\d.,])${AMOUNT} ?\p{Sc}(?!\d))`,
  'u',
);
const SIGN_FIRST = /^ ?\p{Sc}(?! ?\d)/u;

function PlainText({ text }: { text: string }) {
  // The pattern is one group, so `split` leaves the prices at the odd places.
  return text.split(PRICE).map((part, index) => (
    index % 2 ? <span key={index} className="aic-price">{part}</span> : part
  ));
}

function Run({ run, next }: { run: InlineRun; next?: InlineRun }) {
  switch (run.kind) {
    case 'strong':
      return <strong><RunList runs={run.runs} /></strong>;
    case 'em':
      return (
        <em data-arabic={hasArabicLetters(runsText(run.runs)) || undefined}>
          <RunList runs={run.runs} />
        </em>
      );
    case 'code':
      return <code>{run.text}</code>;
    case 'link': {
      const external = !onSite(run.href);
      return (
        <a
          href={run.href}
          dir={run.address ? 'ltr' : undefined}
          target={external ? '_blank' : undefined}
          rel={external ? 'noreferrer' : undefined}
        >
          <RunList runs={run.runs} />
        </a>
      );
    }
    default:
      if (run.isolated) {
        const priced = next?.kind === 'text' && SIGN_FIRST.test(next.text);
        return <bdi className={priced ? 'aic-price' : undefined}>{run.text}</bdi>;
      }
      return <PlainText text={run.text} />;
  }
}

function RunList({ runs }: { runs: InlineRun[] }) {
  return <>{runs.map((run, index) => <Run key={index} run={run} next={runs[index + 1]} />)}</>;
}

export function Runs({ runs, caret }: { runs: InlineRun[]; caret: ReactNode }) {
  return <><RunList runs={numbersApart(runs)} />{caret}</>;
}
