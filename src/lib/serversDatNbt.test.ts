import { encodeServersDatNbt } from './serversDatNbt';

interface DecodedServerEntry {
  name?: string;
  ip?: string;
  acceptTextures?: number;
}

/**
 * Minimal uncompressed Big-Endian NBT decoder for test verification of `servers.dat`.
 */
function decodeServersDatNbt(bytes: Uint8Array): {
  rootName: string;
  servers: DecodedServerEntry[];
} {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  let offset = 0;

  function readUint8() {
    const v = view.getUint8(offset);
    offset += 1;
    return v;
  }
  function readUint16() {
    const v = view.getUint16(offset, false);
    offset += 2;
    return v;
  }
  function readInt32() {
    const v = view.getInt32(offset, false);
    offset += 4;
    return v;
  }
  function readString() {
    const len = readUint16();
    const slice = bytes.subarray(offset, offset + len);
    offset += len;
    return decoder.decode(slice);
  }

  expect(readUint8()).toBe(0x0a); // Root TAG_Compound
  const rootName = readString();

  const servers: DecodedServerEntry[] = [];
  while (offset < bytes.length) {
    const tagType = readUint8();
    if (tagType === 0x00) break;

    const tagName = readString();
    expect(tagType).toBe(0x09); // TAG_List
    expect(tagName).toBe('servers');
    expect(readUint8()).toBe(0x0a); // Element type TAG_Compound
    const count = readInt32();

    for (let i = 0; i < count; i += 1) {
      const entry: DecodedServerEntry = {};
      while (true) {
        const fieldType = readUint8();
        if (fieldType === 0x00) break;
        const fieldName = readString();
        if (fieldType === 0x08) {
          const val = readString();
          if (fieldName === 'name') entry.name = val;
          if (fieldName === 'ip') entry.ip = val;
        } else if (fieldType === 0x01) {
          const val = readUint8();
          if (fieldName === 'acceptTextures') entry.acceptTextures = val;
        } else {
          throw new Error(`Unexpected tag type ${fieldType}`);
        }
      }
      servers.push(entry);
    }
  }

  expect(offset).toBe(bytes.length);
  return { rootName, servers };
}

describe('encodeServersDatNbt', () => {
  it('encodes a valid uncompressed Minecraft Java servers.dat binary NBT with Gaia server metadata', () => {
    const bytes = encodeServersDatNbt([{ name: 'MauCraft Gaia', ip: 'gaia.itsmau.fyi' }]);

    expect(bytes[0]).toBe(0x0a);
    expect(bytes[bytes.length - 1]).toBe(0x00);

    const decoded = decodeServersDatNbt(bytes);
    expect(decoded.rootName).toBe('');
    expect(decoded.servers).toEqual([
      { name: 'MauCraft Gaia', ip: 'gaia.itsmau.fyi', acceptTextures: 1 },
    ]);
  });

  it('supports multiple entries, UTF-8 names, and explicit acceptTextures=false', () => {
    const bytes = encodeServersDatNbt([
      { name: 'MauCraft — Helios ★', ip: 'helios.itsmau.fyi', acceptTextures: false },
      { name: 'MauCraft Proxy', ip: 'itsmau.fyi', acceptTextures: true },
    ]);

    const decoded = decodeServersDatNbt(bytes);
    expect(decoded.servers).toEqual([
      { name: 'MauCraft — Helios ★', ip: 'helios.itsmau.fyi', acceptTextures: 0 },
      { name: 'MauCraft Proxy', ip: 'itsmau.fyi', acceptTextures: 1 },
    ]);
  });
});
