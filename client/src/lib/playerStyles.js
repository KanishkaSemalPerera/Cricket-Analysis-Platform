export const BATTING_STYLES = [
  { value: 'right-hand', label: 'Right-hand Bat', abbr: 'RHB' },
  { value: 'left-hand', label: 'Left-hand Bat', abbr: 'LHB' },
];

export const BOWLING_STYLES = [
  { value: '', label: 'Does not bowl', abbr: '' },
  { value: 'right-arm-fast', label: 'Right-arm Fast', abbr: 'RF' },
  { value: 'right-arm-medium', label: 'Right-arm Medium', abbr: 'RM' },
  { value: 'right-arm-offbreak', label: 'Right-arm Off Spin', abbr: 'OB' },
  { value: 'right-arm-legbreak', label: 'Right-arm Leg Spin', abbr: 'LB' },
  { value: 'left-arm-fast', label: 'Left-arm Fast', abbr: 'LF' },
  { value: 'left-arm-medium', label: 'Left-arm Medium', abbr: 'LM' },
  { value: 'left-arm-orthodox', label: 'Left-arm Orthodox Spin', abbr: 'SLA' },
  { value: 'left-arm-chinaman', label: 'Left-arm Chinaman', abbr: 'SLC' },
];

const BATTING_ABBR = Object.fromEntries(BATTING_STYLES.map((s) => [s.value, s.abbr]));
const BOWLING_ABBR = Object.fromEntries(BOWLING_STYLES.filter((s) => s.value).map((s) => [s.value, s.abbr]));

export function battingStyleAbbr(value) {
  return BATTING_ABBR[value] || '';
}

export function bowlingStyleAbbr(value) {
  return BOWLING_ABBR[value] || '';
}
