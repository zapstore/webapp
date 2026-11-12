// The zsp binaries the site offers. When a release is cut, change the values here and nothing else:
// the developers page and the publishing guide both read this file.
//
// Where the numbers come from:
//   version   the release tag, without the leading v
//   sha256    `shasum -a 256 <file>`
//   size      bytes, `stat -f %z <file>`
// The file is the asset on https://github.com/zapstore/zsp/releases

export interface ZspBinary {
  /** What a person picks, such as "macOS, Apple silicon". */
  label: string;
  /** The same on a download button, where a row of three has little room. */
  short: string;
  /** Release asset name. */
  file: string;
  sha256: string;
  /** Bytes. */
  size: number;
}

export const ZSP_VERSION = '2.0.1';

export const ZSP_BINARIES: ZspBinary[] = [
  {
    label: 'macOS, Apple silicon',
    short: 'macOS arm64',
    file: 'zsp-2.0.1-darwin-arm64',
    sha256: '99018fb9744e5ace2b44557550dc333496239912c0e9b1137266d4922c803346',
    size: 18_642_578,
  },
  {
    label: 'Linux, x86-64',
    short: 'Linux x86-64',
    file: 'zsp-2.0.1-linux-amd64',
    sha256: '1ef5373f8ecd9ba63d2c3fab98abb0d31b2244a2aac31b3749fb205c7d5f5b38',
    size: 23_752_768,
  },
  {
    label: 'Linux, arm64',
    short: 'Linux arm64',
    file: 'zsp-2.0.1-linux-arm64',
    sha256: 'e421005ee47cba58293dce4277bb784e4cfe706dbbcb8617d671629d0238be18',
    size: 22_089_368,
  },
];

/** The release asset on GitHub. */
export function zspUrl(bin: ZspBinary): string {
  return `https://github.com/zapstore/zsp/releases/download/v${ZSP_VERSION}/${bin.file}`;
}

/** "18.6 MB". */
export function zspSize(bin: ZspBinary): string {
  return `${(bin.size / 1_000_000).toFixed(1)} MB`;
}
