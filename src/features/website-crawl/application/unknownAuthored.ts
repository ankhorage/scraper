import type { WebsiteAuthoredStyle } from '@ankhorage/contracts/website';

/** Authored evidence with every fact unknown, for fixtures whose browser capture is not under test. */
export const unknownAuthored: WebsiteAuthoredStyle = {
  background: { kind: 'unknown' },
  colorScheme: { declared: { status: 'unknown' }, emulated: 'unknown', variants: null },
  divider: {
    color: { status: 'unknown' },
    style: { status: 'unknown' },
    width: { status: 'unknown' },
  },
  foreground: { kind: 'unknown' },
  layout: {
    alignItems: { status: 'unknown' },
    aspectRatio: { status: 'unknown' },
    flexBasis: { status: 'unknown' },
    flexDirection: { status: 'unknown' },
    flexGrow: { status: 'unknown' },
    flexShrink: { status: 'unknown' },
    flexWrap: { status: 'unknown' },
    gap: { status: 'unknown' },
    gridTemplateColumns: { status: 'unknown' },
    height: { status: 'unknown' },
    justifyContent: { status: 'unknown' },
    maxWidth: { status: 'unknown' },
    minWidth: { status: 'unknown' },
    objectFit: { status: 'unknown' },
    objectPosition: { status: 'unknown' },
    width: { status: 'unknown' },
  },
};
