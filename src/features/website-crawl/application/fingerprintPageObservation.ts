import { createHash } from 'node:crypto';

import type { PageObservation } from '../../../types/public.js';

/*** Fingerprint every material browser fact so canonical capture conflicts are never silently merged. */
export const fingerprintPageObservation = (page: PageObservation): string =>
  createHash('sha256').update(JSON.stringify(page)).digest('hex');
