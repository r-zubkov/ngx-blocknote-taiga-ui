import {DEFAULT_LINK_PROTOCOL, VALID_LINK_PROTOCOLS} from '@blocknote/core/extensions';

export function normalizeLinkUrl(value: string): string | undefined {
  const address = value.trim();
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(address);
  const hasBarePort = /^(?:localhost|[\w.-]+\.[\w-]+):\d+(?:[/?#]|$)/i.test(address);
  return resolveLinkUrl(hasScheme && !hasBarePort ? address : `${DEFAULT_LINK_PROTOCOL}://${address}`);
}

export function resolveLinkUrl(address: string, base?: string): string | undefined {
  if (!address.trim()) {
    return undefined;
  }

  try {
    const url = new URL(address, base);
    return VALID_LINK_PROTOCOLS.some((protocol) => url.protocol === `${protocol}:`) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
