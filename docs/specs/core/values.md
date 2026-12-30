# core.values
does: the data operators hand on: shape, emptiness, sameness, text and numbers, random numbers
work: M standard
fn:
str(x) | text | R11
sampletext(x) | text | R17
num(s) | number, null when refused | R12
on(s) | 0 or 1 | R13
unique(names) | names | R3 applied to the list from the left
fraction(x) | [num,den] | R16
hash(seed,stream,i) | 16 lower-case hexadecimal digits | R14
channelname(s) | name | R2
rand(seed,stream,i) | number | R15
randn(seed,stream,i) | number | R15
rule:
R1 ! CHOP data = channels in order, each {name, samples}. All channels of one CHOP share: length n >= 0, sample rate r > 0 (R16), start (index of sample 0, may be negative), time slice yes or no. Samples are 64-bit floats, start is a whole number, rate a fraction. Sample i stands for the time (start+i)/r seconds; end = start+n-1. Type: `Block` of crate `base`
R2 ! channel name: one or more of a-z A-Z 0-9 `_` `-` `:` `/`, any length, digits alone allowed; unique in its CHOP, upper and lower case differ. channelname(s) for places that take any text: every other character becomes `_` (`a.b` -> `a_b`); white space separates two names and never gets here; empty text = no channel
R3 ! an operator that would put out a channel name twice gives the later one a new number, going through the channels from the left: base = name without the digits at its end (more than 15: only the last 15 count); new name = base + (largest number at the end of a name with that base among the channels before it, a name without number counts 0, + 1): `a a a` -> `a a1 a2`, `a2 a2 a2` -> `a2 a3 a4`, `a a1 a2 a10 a1` -> last one `a11`, `a1 a a` -> `a1 a a2`
R4 ! TOP data = {width >= 1, height >= 1, slices >= 1, layout, format, pixels on the graphics card}; layout, the 22 formats and how each is read as r g b a: `TOP._family`. Row 0 at the bottom; colours already multiplied by alpha. The numbers are stored and handed on as they are, no curve is applied on the way; what they mean says the operator that makes or shows them, `TOP._color`
R5 ! DAT data = text (Unicode) or table (rows x columns, every cell a text, all rows equally long, 0 rows allowed); a table of one cell is not a text
R6 ! SOP, POP, MAT data: `SOP._family`, `POP._family`, `MAT._family`. A COMP has no data of its own: its outputs are those of the Out operators inside, of whatever family, `core.network#R10`
R7 ! data never changes after it was put out; whoever alters it makes new data; readers share one copy, no copy is made per reader
R8 ! empty data: CHOP without channels (rate 60, start 0; asked for its length it says 1), DAT text of length 0 (0 rows, 0 columns), SOP and POP without points, MAT none, TOP 128x128 `rgba8fixed` all 0. A connector without a wire has no data at all, which differs from empty data
R9 ! same data: CHOP: names, order, rate, start, slice and every sample agree, nan equals nan, 0 equals -0; DAT: kind and every character agree; TOP, SOP, POP, MAT: only the same copy
R10 ! widths: 64-bit float in the network and in parameters; 32-bit at the edges only: sound and other devices, files that store 32-bit, graphics card, numbers shown as text by R17; rounded to nearest, ties to even; beyond the 32-bit range -> infinity
R11 ! float of an expression or a script -> text (into a text parameter, a cell, a text): shortest decimal digits that read back as the same 64-bit float (of those the closest); absolute value from 1e-4 (included) to below 1e16 written plainly and always with a point: `1.0` `0.5` `1000000000000000.0`; outside with exponent of at least two digits and sign: `1e-05` `1e+16` `2.5e+17`; `0.0` `-0.0` `nan` `inf` `-inf`. A whole number of the script language: its digits only, `lang` says more
R12 ! text -> number: white space at both ends ignored (white space = space, tab, line feed, vertical tab, form feed, carriage return; so in all specs); optional sign, digits with optional point (`5` `.5` `5.`), optional exponent; `nan`, `inf`, `infinity` with optional sign, any case; rounded to the nearest 64-bit float, too large: infinity; everything else is refused: empty, `1_000`, `1,5`, `0x10`. Refused = no number, the reader says what follows
R13 ! text -> toggle: white space at both ends ignored; empty text and `0 false off no`, any case: 0; else a number by R12: > 0; every other text 1. Number -> toggle: > 0, nan is 0
R14 ! hash of (seed, stream, i), whole numbers of 64 bits that wrap: G = 0x9E3779B97F4A7C15; f(z): z ^= z>>30; z *= 0xBF58476D1CE4E5B9; z ^= z>>27; z *= 0x94D049BB133111EB; z ^= z>>31. h = f(f(f(B+G) ^ ((stream+1)*G)) ^ ((i+1)*G)); B = bits of seed as 64-bit float, -0 as 0, every nan as 0x7FF8000000000000; negative stream or i in two's complement. stream = channel number and i = sample index `start+i` unless an operator says otherwise
R15 ! rand(i) = (h>>11) * 2^-53, in 0..1 without 1; randn(i) = sqrt(-2*ln(1-rand(2i))) * cos(2*pi*rand(2i+1)), mean 0, deviation 1
R16 ! every rate, of samples and of frames, is a fraction num/den of whole numbers, 0 < num, den < 2^32, without common divisor (`Rate` of crate `base`). A rate given as number x: nan -> 60/1; clamped to 0.001 .. 10000000, so 0, negative and -inf -> 1/1000, inf -> 10000000/1; then the fraction with the smallest den, of those the closest num, with |num/den - x| <= x*10^-12, tested exactly: x = m*2^-e with whole m < 2^53, 0 <= e <= 62, |num*2^e - m*den| * 10^12 <= m*den, all below 2^128. No such fraction with num, den < 2^32: the closest one with den below 2^32/x, of equal ones the smaller den. 60 -> 60/1, 59.94 -> 2997/50, 30000/1001 as a float -> 30000/1001, 44100/1024 -> 11025/256. Read as a number it is num/den
R17 ! sample of a channel -> text (DAT made from a CHOP, values shown): x as 32-bit float; shortest decimal digits that read back as the same 32-bit float; written plainly, whole numbers without point, or as `1e15`: exponent without `+` and without leading zeros; `0` for -0 too; `nan` `inf` `-inf`. Plainly from 1e-5 (included) to below 1e10, limits compared with the digits found, not with the 32-bit number: `0.33333334` `0.00001` `123456.79` `16777216`; else with exponent: `1e15` `1e17`
edge:
E1 ! channels of different length offered as one CHOP: the operator says how it evens them out; without a word on it: error `channel lengths differ`
E2 ! table rows of different length: short ones filled with empty cells to the longest
E3 + sizes above 65536 channels, 2^28 samples in one CHOP, 2^28 cells, or an image larger than the graphics card allows: error `too large`, the program keeps running
E4 ! nan and infinity pass through like other numbers unless an operator says otherwise
open:
O1 where plain digits end and the exponent begins in R17: known plain 0.00001 and 16777216, known with exponent 1e15; meanwhile R17
O2 text to toggle for `0` `off` `false` and for blanks; meanwhile R13
O3 characters of a channel name other than those tried (point, star, letters outside a-z become `_`); meanwhile R2
