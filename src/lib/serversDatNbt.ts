export interface MinecraftServerEntry {
  name: string;
  ip: string;
  acceptTextures?: boolean;
}

const TAG_END = 0x00;
const TAG_BYTE = 0x01;
const TAG_STRING = 0x08;
const TAG_LIST = 0x09;
const TAG_COMPOUND = 0x0a;

const textEncoder = new TextEncoder();

class BigEndianWriter {
  private chunks: Uint8Array[] = [];
  private totalLength = 0;

  writeUint8(value: number) {
    this.chunks.push(new Uint8Array([value & 0xff]));
    this.totalLength += 1;
  }

  writeUint16(value: number) {
    const buf = new Uint8Array(2);
    new DataView(buf.buffer).setUint16(0, value, false);
    this.chunks.push(buf);
    this.totalLength += 2;
  }

  writeInt32(value: number) {
    const buf = new Uint8Array(4);
    new DataView(buf.buffer).setInt32(0, value, false);
    this.chunks.push(buf);
    this.totalLength += 4;
  }

  writeNbtString(value: string) {
    const bytes = textEncoder.encode(value);
    if (bytes.length > 0xffff) {
      throw new Error(`NBT string exceeds 65535 UTF-8 bytes: "${value.slice(0, 32)}..."`);
    }
    this.writeUint16(bytes.length);
    if (bytes.length > 0) {
      this.chunks.push(bytes);
      this.totalLength += bytes.length;
    }
  }

  toUint8Array(): Uint8Array {
    const result = new Uint8Array(this.totalLength);
    let offset = 0;
    for (const chunk of this.chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }
    return result;
  }
}

/**
 * Encodes an uncompressed Big-Endian Minecraft Java Edition `servers.dat` NBT binary.
 */
export function encodeServersDatNbt(entries: readonly MinecraftServerEntry[]): Uint8Array {
  const writer = new BigEndianWriter();

  // Root TAG_Compound with empty name ""
  writer.writeUint8(TAG_COMPOUND);
  writer.writeNbtString('');

  // TAG_List "servers" containing TAG_Compound entries
  writer.writeUint8(TAG_LIST);
  writer.writeNbtString('servers');
  writer.writeUint8(TAG_COMPOUND);
  writer.writeInt32(entries.length);

  for (const entry of entries) {
    writer.writeUint8(TAG_STRING);
    writer.writeNbtString('name');
    writer.writeNbtString(entry.name);

    writer.writeUint8(TAG_STRING);
    writer.writeNbtString('ip');
    writer.writeNbtString(entry.ip);

    writer.writeUint8(TAG_BYTE);
    writer.writeNbtString('acceptTextures');
    writer.writeUint8(entry.acceptTextures === false ? 0 : 1);

    writer.writeUint8(TAG_END);
  }

  // Terminate root TAG_Compound
  writer.writeUint8(TAG_END);
  return writer.toUint8Array();
}
