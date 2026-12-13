import { assertPublicUrlAsync as assertPublicNetworkUrlAsync } from '../network/assertPublicUrlAsync.js';

/*** Validate a browser URL unless an explicit deterministic local fixture bypass is active. */
export const assertPuppeteerPublicUrlAsync = async (
  url: string,
  options: { readonly allowPrivateHostsForTests?: boolean },
): Promise<void> => {
  if (options.allowPrivateHostsForTests) return;
  await assertPublicNetworkUrlAsync(url);
};
