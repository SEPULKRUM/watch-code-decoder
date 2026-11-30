# watch-code-decoder
Sepulkrum Watch Code Decoder

Six-character legacy month update (26 November 2026): numeric-year inputs may
use the community-reported O/N/D month convention (October/November/December).
`6N033C` is accepted as a conditional November reading; the year ends in 6 but
the decade is unresolved. Its trailing `033C` remains undecoded. The O/N/D
aliases are not applied to the modern alphabetic-year format. Collector
references are linked in the page's research notes; this is not an official
universal Casio decoding key. Run `node tests/legacy-six.test.cjs` before
publishing changes to this parser.

Date-validation correction (30 November 2026): impossible day-of-year inputs
now display an invalid-date result instead of a confirmed or recognized status.
The eleven-character decoder checks the indicated year, including leap years.
The eight-character decoder rejects a day only when it is invalid for every
mapped candidate year; valid leap-year candidates remain visible. The numeric
six-character O/N/D convention and its unresolved decade are unchanged.
Regression checks: `node tests/legacy-six.test.cjs`.
