/** Turns a path in /public into something the browser can load. Point this at a CDN if the files move. */
export const assetUrl = (path: string) => path;

/** Reads a binary file. Anything stored gzipped is unpacked here, whether or not the server already did it. */
export async function assetBytes(path: string): Promise<ArrayBuffer> {
  const res = await fetch(assetUrl(path));
  if (!res.ok) throw new Error(`Could not load ${path}`);
  return unpack(await res.arrayBuffer());
}

export function unpack(data: ArrayBuffer): Promise<ArrayBuffer> | ArrayBuffer {
  const [a, b] = new Uint8Array(data, 0, 2);
  return a === 0x1f && b === 0x8b ? new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : data;
}
