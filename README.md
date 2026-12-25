# Attendance Register
HTML, CSS and vanilla JavaScript (ES modules). No libraries.

## Run
Open the folder in VS Code and start Live Server (modules do not work from file://).

## Formulas
P = attended, H = held, r = required %.
- Can miss: P/(H+m) >= r/100, so m = floor(100P/r - H)
- Must attend: (P+n)/(H+n) >= r/100, so n = ceil((rH - 100P)/(100 - r))

Checks at r = 75: (24/30) can miss 2. (18/30) must attend 18, since 36/48 = 75%.

## Choices
- Unmarked classes show on the calendar but are not counted as held.
- "Count cancelled" treats a cancelled class as attended.
