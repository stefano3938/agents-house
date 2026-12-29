import ipaddr from "ipaddr.js";
import { Agent } from "undici";
import { lookup } from "node:dns";

export function isPublicAddress(address: string) {
  return ipaddr.isValid(address) && ipaddr.process(address).range() === "unicast";
}

export function isPublicHttpsUrl(raw: string) {
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase().replace(/\.$/, "").replace(/^\[|\]$/g, "");
    if (url.protocol !== "https:" || url.username || url.password || url.port) return false;
    if (ipaddr.isValid(host)) return isPublicAddress(host);
    return host.includes(".") && !/\.(?:localhost|local|internal|lan|home|test|invalid)$/.test(host);
  } catch {
    return false;
  }
}

// Validate the addresses used by the socket, without a second DNS resolution.
const publicAgent = new Agent({
  connect: {
    lookup(host, options, callback) {
      lookup(host, { ...options, all: true }, (error, addresses) => {
        if (error || !addresses.length || addresses.some((entry) => !isPublicAddress(entry.address))) {
          callback(error ?? new Error("Endereço privado ou indisponível."), "", 0);
          return;
        }
        if (options.all) callback(null, addresses);
        else callback(null, addresses[0].address, addresses[0].family);
      });
    },
  },
});

export const publicFetch: typeof fetch = (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (!isPublicHttpsUrl(url)) throw new Error("Endereço HTTPS inválido.");
  const options = { ...init, redirect: "error" as const, dispatcher: publicAgent };
  return fetch(input, options);
};
