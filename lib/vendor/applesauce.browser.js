var __create = Object.create;
var __getProtoOf = Object.getPrototypeOf;
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
function __accessProp(key) {
  return this[key];
}
var __toESMCache_node;
var __toESMCache_esm;
var __toESM = (mod, isNodeMode, target) => {
  var canCache = mod != null && typeof mod === "object";
  if (canCache) {
    var cache = isNodeMode ? __toESMCache_node ??= new WeakMap : __toESMCache_esm ??= new WeakMap;
    var cached = cache.get(mod);
    if (cached)
      return cached;
  }
  target = mod != null ? __create(__getProtoOf(mod)) : {};
  const to = isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", { value: mod, enumerable: true }) : target;
  if (mod && typeof mod === "object" || typeof mod === "function") {
    for (let key of __getOwnPropNames(mod))
      if (!__hasOwnProp.call(to, key))
        __defProp(to, key, {
          get: __accessProp.bind(mod, key),
          enumerable: true
        });
  }
  if (canCache)
    cache.set(mod, to);
  return to;
};
var __commonJS = (cb, mod) => () => (mod || cb((mod = { exports: {} }).exports, mod), mod.exports);
var __esm = (fn, res, err) => () => {
  if (fn)
    try {
      res = fn(fn = 0);
    } catch (e) {
      err = [e];
    }
  if (err)
    throw err[0];
  return res;
};

// node_modules/fast-deep-equal/index.js
var require_fast_deep_equal = __commonJS(function(exports, module) {
  module.exports = function equal(a, b) {
    if (a === b)
      return true;
    if (a && b && typeof a == "object" && typeof b == "object") {
      if (a.constructor !== b.constructor)
        return false;
      var length, i, keys;
      if (Array.isArray(a)) {
        length = a.length;
        if (length != b.length)
          return false;
        for (i = length;i-- !== 0; )
          if (!equal(a[i], b[i]))
            return false;
        return true;
      }
      if (a.constructor === RegExp)
        return a.source === b.source && a.flags === b.flags;
      if (a.valueOf !== Object.prototype.valueOf)
        return a.valueOf() === b.valueOf();
      if (a.toString !== Object.prototype.toString)
        return a.toString() === b.toString();
      keys = Object.keys(a);
      length = keys.length;
      if (length !== Object.keys(b).length)
        return false;
      for (i = length;i-- !== 0; )
        if (!Object.prototype.hasOwnProperty.call(b, keys[i]))
          return false;
      for (i = length;i-- !== 0; ) {
        var key = keys[i];
        if (!equal(a[key], b[key]))
          return false;
      }
      return true;
    }
    return a !== a && b !== b;
  };
});

// node_modules/hash-sum/hash-sum.js
var require_hash_sum = __commonJS(function(exports, module) {
  function pad(hash, len) {
    while (hash.length < len) {
      hash = "0" + hash;
    }
    return hash;
  }
  function fold(hash, text) {
    var i;
    var chr;
    var len;
    if (text.length === 0) {
      return hash;
    }
    for (i = 0, len = text.length;i < len; i++) {
      chr = text.charCodeAt(i);
      hash = (hash << 5) - hash + chr;
      hash |= 0;
    }
    return hash < 0 ? hash * -2 : hash;
  }
  function foldObject(hash, o, seen) {
    return Object.keys(o).sort().reduce(foldKey, hash);
    function foldKey(hash, key) {
      return foldValue(hash, o[key], key, seen);
    }
  }
  function foldValue(input, value, key, seen) {
    var hash = fold(fold(fold(input, key), toString(value)), typeof value);
    if (value === null) {
      return fold(hash, "null");
    }
    if (value === undefined) {
      return fold(hash, "undefined");
    }
    if (typeof value === "object" || typeof value === "function") {
      if (seen.indexOf(value) !== -1) {
        return fold(hash, "[Circular]" + key);
      }
      seen.push(value);
      var objHash = foldObject(hash, value, seen);
      if (!("valueOf" in value) || typeof value.valueOf !== "function") {
        return objHash;
      }
      try {
        return fold(objHash, String(value.valueOf()));
      } catch (err) {
        return fold(objHash, "[valueOf exception]" + (err.stack || err.message));
      }
    }
    return fold(hash, value.toString());
  }
  function toString(o) {
    return Object.prototype.toString.call(o);
  }
  function sum(o) {
    return pad(foldValue(0, o, "", []).toString(16), 8);
  }
  module.exports = sum;
});

// node_modules/light-bolt11-decoder/node_modules/@scure/base/lib/index.js
var require_lib = __commonJS(function(exports) {
  /*! scure-base - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.bytes = exports.stringToBytes = exports.str = exports.bytesToString = exports.hex = exports.utf8 = exports.bech32m = exports.bech32 = exports.base58check = exports.base58xmr = exports.base58xrp = exports.base58flickr = exports.base58 = exports.base64url = exports.base64 = exports.base32crockford = exports.base32hex = exports.base32 = exports.base16 = exports.utils = exports.assertNumber = undefined;
  function assertNumber(n) {
    if (!Number.isSafeInteger(n))
      throw new Error(`Wrong integer: ${n}`);
  }
  exports.assertNumber = assertNumber;
  function chain(...args) {
    const wrap = (a, b) => (c) => a(b(c));
    const encode = Array.from(args).reverse().reduce((acc, i) => acc ? wrap(acc, i.encode) : i.encode, undefined);
    const decode = args.reduce((acc, i) => acc ? wrap(acc, i.decode) : i.decode, undefined);
    return { encode, decode };
  }
  function alphabet(alphabet) {
    return {
      encode: (digits) => {
        if (!Array.isArray(digits) || digits.length && typeof digits[0] !== "number")
          throw new Error("alphabet.encode input should be an array of numbers");
        return digits.map((i) => {
          assertNumber(i);
          if (i < 0 || i >= alphabet.length)
            throw new Error(`Digit index outside alphabet: ${i} (alphabet: ${alphabet.length})`);
          return alphabet[i];
        });
      },
      decode: (input) => {
        if (!Array.isArray(input) || input.length && typeof input[0] !== "string")
          throw new Error("alphabet.decode input should be array of strings");
        return input.map((letter) => {
          if (typeof letter !== "string")
            throw new Error(`alphabet.decode: not string element=${letter}`);
          const index = alphabet.indexOf(letter);
          if (index === -1)
            throw new Error(`Unknown letter: "${letter}". Allowed: ${alphabet}`);
          return index;
        });
      }
    };
  }
  function join(separator = "") {
    if (typeof separator !== "string")
      throw new Error("join separator should be string");
    return {
      encode: (from) => {
        if (!Array.isArray(from) || from.length && typeof from[0] !== "string")
          throw new Error("join.encode input should be array of strings");
        for (let i of from)
          if (typeof i !== "string")
            throw new Error(`join.encode: non-string input=${i}`);
        return from.join(separator);
      },
      decode: (to) => {
        if (typeof to !== "string")
          throw new Error("join.decode input should be string");
        return to.split(separator);
      }
    };
  }
  function padding(bits, chr = "=") {
    assertNumber(bits);
    if (typeof chr !== "string")
      throw new Error("padding chr should be string");
    return {
      encode(data) {
        if (!Array.isArray(data) || data.length && typeof data[0] !== "string")
          throw new Error("padding.encode input should be array of strings");
        for (let i of data)
          if (typeof i !== "string")
            throw new Error(`padding.encode: non-string input=${i}`);
        while (data.length * bits % 8)
          data.push(chr);
        return data;
      },
      decode(input) {
        if (!Array.isArray(input) || input.length && typeof input[0] !== "string")
          throw new Error("padding.encode input should be array of strings");
        for (let i of input)
          if (typeof i !== "string")
            throw new Error(`padding.decode: non-string input=${i}`);
        let end = input.length;
        if (end * bits % 8)
          throw new Error("Invalid padding: string should have whole number of bytes");
        for (;end > 0 && input[end - 1] === chr; end--) {
          if (!((end - 1) * bits % 8))
            throw new Error("Invalid padding: string has too much padding");
        }
        return input.slice(0, end);
      }
    };
  }
  function normalize(fn) {
    if (typeof fn !== "function")
      throw new Error("normalize fn should be function");
    return { encode: (from) => from, decode: (to) => fn(to) };
  }
  function convertRadix(data, from, to) {
    if (from < 2)
      throw new Error(`convertRadix: wrong from=${from}, base cannot be less than 2`);
    if (to < 2)
      throw new Error(`convertRadix: wrong to=${to}, base cannot be less than 2`);
    if (!Array.isArray(data))
      throw new Error("convertRadix: data should be array");
    if (!data.length)
      return [];
    let pos = 0;
    const res = [];
    const digits = Array.from(data);
    digits.forEach((d) => {
      assertNumber(d);
      if (d < 0 || d >= from)
        throw new Error(`Wrong integer: ${d}`);
    });
    while (true) {
      let carry = 0;
      let done = true;
      for (let i = pos;i < digits.length; i++) {
        const digit = digits[i];
        const digitBase = from * carry + digit;
        if (!Number.isSafeInteger(digitBase) || from * carry / from !== carry || digitBase - digit !== from * carry) {
          throw new Error("convertRadix: carry overflow");
        }
        carry = digitBase % to;
        digits[i] = Math.floor(digitBase / to);
        if (!Number.isSafeInteger(digits[i]) || digits[i] * to + carry !== digitBase)
          throw new Error("convertRadix: carry overflow");
        if (!done)
          continue;
        else if (!digits[i])
          pos = i;
        else
          done = false;
      }
      res.push(carry);
      if (done)
        break;
    }
    for (let i = 0;i < data.length - 1 && data[i] === 0; i++)
      res.push(0);
    return res.reverse();
  }
  var gcd = (a, b) => !b ? a : gcd(b, a % b);
  var radix2carry = (from, to) => from + (to - gcd(from, to));
  function convertRadix2(data, from, to, padding) {
    if (!Array.isArray(data))
      throw new Error("convertRadix2: data should be array");
    if (from <= 0 || from > 32)
      throw new Error(`convertRadix2: wrong from=${from}`);
    if (to <= 0 || to > 32)
      throw new Error(`convertRadix2: wrong to=${to}`);
    if (radix2carry(from, to) > 32) {
      throw new Error(`convertRadix2: carry overflow from=${from} to=${to} carryBits=${radix2carry(from, to)}`);
    }
    let carry = 0;
    let pos = 0;
    const mask = 2 ** to - 1;
    const res = [];
    for (const n of data) {
      assertNumber(n);
      if (n >= 2 ** from)
        throw new Error(`convertRadix2: invalid data word=${n} from=${from}`);
      carry = carry << from | n;
      if (pos + from > 32)
        throw new Error(`convertRadix2: carry overflow pos=${pos} from=${from}`);
      pos += from;
      for (;pos >= to; pos -= to)
        res.push((carry >> pos - to & mask) >>> 0);
      carry &= 2 ** pos - 1;
    }
    carry = carry << to - pos & mask;
    if (!padding && pos >= from)
      throw new Error("Excess padding");
    if (!padding && carry)
      throw new Error(`Non-zero padding: ${carry}`);
    if (padding && pos > 0)
      res.push(carry >>> 0);
    return res;
  }
  function radix(num) {
    assertNumber(num);
    return {
      encode: (bytes) => {
        if (!(bytes instanceof Uint8Array))
          throw new Error("radix.encode input should be Uint8Array");
        return convertRadix(Array.from(bytes), 2 ** 8, num);
      },
      decode: (digits) => {
        if (!Array.isArray(digits) || digits.length && typeof digits[0] !== "number")
          throw new Error("radix.decode input should be array of strings");
        return Uint8Array.from(convertRadix(digits, num, 2 ** 8));
      }
    };
  }
  function radix2(bits, revPadding = false) {
    assertNumber(bits);
    if (bits <= 0 || bits > 32)
      throw new Error("radix2: bits should be in (0..32]");
    if (radix2carry(8, bits) > 32 || radix2carry(bits, 8) > 32)
      throw new Error("radix2: carry overflow");
    return {
      encode: (bytes) => {
        if (!(bytes instanceof Uint8Array))
          throw new Error("radix2.encode input should be Uint8Array");
        return convertRadix2(Array.from(bytes), 8, bits, !revPadding);
      },
      decode: (digits) => {
        if (!Array.isArray(digits) || digits.length && typeof digits[0] !== "number")
          throw new Error("radix2.decode input should be array of strings");
        return Uint8Array.from(convertRadix2(digits, bits, 8, revPadding));
      }
    };
  }
  function unsafeWrapper(fn) {
    if (typeof fn !== "function")
      throw new Error("unsafeWrapper fn should be function");
    return function(...args) {
      try {
        return fn.apply(null, args);
      } catch (e) {}
    };
  }
  function checksum(len, fn) {
    assertNumber(len);
    if (typeof fn !== "function")
      throw new Error("checksum fn should be function");
    return {
      encode(data) {
        if (!(data instanceof Uint8Array))
          throw new Error("checksum.encode: input should be Uint8Array");
        const checksum = fn(data).slice(0, len);
        const res = new Uint8Array(data.length + len);
        res.set(data);
        res.set(checksum, data.length);
        return res;
      },
      decode(data) {
        if (!(data instanceof Uint8Array))
          throw new Error("checksum.decode: input should be Uint8Array");
        const payload = data.slice(0, -len);
        const newChecksum = fn(payload).slice(0, len);
        const oldChecksum = data.slice(-len);
        for (let i = 0;i < len; i++)
          if (newChecksum[i] !== oldChecksum[i])
            throw new Error("Invalid checksum");
        return payload;
      }
    };
  }
  exports.utils = { alphabet, chain, checksum, radix, radix2, join, padding };
  exports.base16 = chain(radix2(4), alphabet("0123456789ABCDEF"), join(""));
  exports.base32 = chain(radix2(5), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"), padding(5), join(""));
  exports.base32hex = chain(radix2(5), alphabet("0123456789ABCDEFGHIJKLMNOPQRSTUV"), padding(5), join(""));
  exports.base32crockford = chain(radix2(5), alphabet("0123456789ABCDEFGHJKMNPQRSTVWXYZ"), join(""), normalize((s) => s.toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1")));
  exports.base64 = chain(radix2(6), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"), padding(6), join(""));
  exports.base64url = chain(radix2(6), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"), padding(6), join(""));
  var genBase58 = (abc) => chain(radix(58), alphabet(abc), join(""));
  exports.base58 = genBase58("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz");
  exports.base58flickr = genBase58("123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ");
  exports.base58xrp = genBase58("rpshnaf39wBUDNEGHJKLM4PQRST7VWXYZ2bcdeCg65jkm8oFqi1tuvAxyz");
  var XMR_BLOCK_LEN = [0, 2, 3, 5, 6, 7, 9, 10, 11];
  exports.base58xmr = {
    encode(data) {
      let res = "";
      for (let i = 0;i < data.length; i += 8) {
        const block = data.subarray(i, i + 8);
        res += exports.base58.encode(block).padStart(XMR_BLOCK_LEN[block.length], "1");
      }
      return res;
    },
    decode(str) {
      let res = [];
      for (let i = 0;i < str.length; i += 11) {
        const slice = str.slice(i, i + 11);
        const blockLen = XMR_BLOCK_LEN.indexOf(slice.length);
        const block = exports.base58.decode(slice);
        for (let j = 0;j < block.length - blockLen; j++) {
          if (block[j] !== 0)
            throw new Error("base58xmr: wrong padding");
        }
        res = res.concat(Array.from(block.slice(block.length - blockLen)));
      }
      return Uint8Array.from(res);
    }
  };
  var base58check = (sha256) => chain(checksum(4, (data) => sha256(sha256(data))), exports.base58);
  exports.base58check = base58check;
  var BECH_ALPHABET = chain(alphabet("qpzry9x8gf2tvdw0s3jn54khce6mua7l"), join(""));
  var POLYMOD_GENERATORS = [996825010, 642813549, 513874426, 1027748829, 705979059];
  function bech32Polymod(pre) {
    const b = pre >> 25;
    let chk = (pre & 33554431) << 5;
    for (let i = 0;i < POLYMOD_GENERATORS.length; i++) {
      if ((b >> i & 1) === 1)
        chk ^= POLYMOD_GENERATORS[i];
    }
    return chk;
  }
  function bechChecksum(prefix, words, encodingConst = 1) {
    const len = prefix.length;
    let chk = 1;
    for (let i = 0;i < len; i++) {
      const c = prefix.charCodeAt(i);
      if (c < 33 || c > 126)
        throw new Error(`Invalid prefix (${prefix})`);
      chk = bech32Polymod(chk) ^ c >> 5;
    }
    chk = bech32Polymod(chk);
    for (let i = 0;i < len; i++)
      chk = bech32Polymod(chk) ^ prefix.charCodeAt(i) & 31;
    for (let v of words)
      chk = bech32Polymod(chk) ^ v;
    for (let i = 0;i < 6; i++)
      chk = bech32Polymod(chk);
    chk ^= encodingConst;
    return BECH_ALPHABET.encode(convertRadix2([chk % 2 ** 30], 30, 5, false));
  }
  function genBech32(encoding) {
    const ENCODING_CONST = encoding === "bech32" ? 1 : 734539939;
    const _words = radix2(5);
    const fromWords = _words.decode;
    const toWords = _words.encode;
    const fromWordsUnsafe = unsafeWrapper(fromWords);
    function encode(prefix, words, limit = 90) {
      if (typeof prefix !== "string")
        throw new Error(`bech32.encode prefix should be string, not ${typeof prefix}`);
      if (!Array.isArray(words) || words.length && typeof words[0] !== "number")
        throw new Error(`bech32.encode words should be array of numbers, not ${typeof words}`);
      const actualLength = prefix.length + 7 + words.length;
      if (limit !== false && actualLength > limit)
        throw new TypeError(`Length ${actualLength} exceeds limit ${limit}`);
      prefix = prefix.toLowerCase();
      return `${prefix}1${BECH_ALPHABET.encode(words)}${bechChecksum(prefix, words, ENCODING_CONST)}`;
    }
    function decode(str, limit = 90) {
      if (typeof str !== "string")
        throw new Error(`bech32.decode input should be string, not ${typeof str}`);
      if (str.length < 8 || limit !== false && str.length > limit)
        throw new TypeError(`Wrong string length: ${str.length} (${str}). Expected (8..${limit})`);
      const lowered = str.toLowerCase();
      if (str !== lowered && str !== str.toUpperCase())
        throw new Error(`String must be lowercase or uppercase`);
      str = lowered;
      const sepIndex = str.lastIndexOf("1");
      if (sepIndex === 0 || sepIndex === -1)
        throw new Error(`Letter "1" must be present between prefix and data only`);
      const prefix = str.slice(0, sepIndex);
      const _words = str.slice(sepIndex + 1);
      if (_words.length < 6)
        throw new Error("Data must be at least 6 characters long");
      const words = BECH_ALPHABET.decode(_words).slice(0, -6);
      const sum = bechChecksum(prefix, words, ENCODING_CONST);
      if (!_words.endsWith(sum))
        throw new Error(`Invalid checksum in ${str}: expected "${sum}"`);
      return { prefix, words };
    }
    const decodeUnsafe = unsafeWrapper(decode);
    function decodeToBytes(str) {
      const { prefix, words } = decode(str, false);
      return { prefix, words, bytes: fromWords(words) };
    }
    return { encode, decode, decodeToBytes, decodeUnsafe, fromWords, fromWordsUnsafe, toWords };
  }
  exports.bech32 = genBech32("bech32");
  exports.bech32m = genBech32("bech32m");
  exports.utf8 = {
    encode: (data) => new TextDecoder().decode(data),
    decode: (str) => new TextEncoder().encode(str)
  };
  exports.hex = chain(radix2(4), alphabet("0123456789abcdef"), join(""), normalize((s) => {
    if (typeof s !== "string" || s.length % 2)
      throw new TypeError(`hex.decode: expected string, got ${typeof s} with length ${s.length}`);
    return s.toLowerCase();
  }));
  var CODERS = {
    utf8: exports.utf8,
    hex: exports.hex,
    base16: exports.base16,
    base32: exports.base32,
    base64: exports.base64,
    base64url: exports.base64url,
    base58: exports.base58,
    base58xmr: exports.base58xmr
  };
  var coderTypeError = `Invalid encoding type. Available types: ${Object.keys(CODERS).join(", ")}`;
  var bytesToString = (type, bytes) => {
    if (typeof type !== "string" || !CODERS.hasOwnProperty(type))
      throw new TypeError(coderTypeError);
    if (!(bytes instanceof Uint8Array))
      throw new TypeError("bytesToString() expects Uint8Array");
    return CODERS[type].encode(bytes);
  };
  exports.bytesToString = bytesToString;
  exports.str = exports.bytesToString;
  var stringToBytes = (type, str) => {
    if (!CODERS.hasOwnProperty(type))
      throw new TypeError(coderTypeError);
    if (typeof str !== "string")
      throw new TypeError("stringToBytes() expects string");
    return CODERS[type].decode(str);
  };
  exports.stringToBytes = stringToBytes;
  exports.bytes = exports.stringToBytes;
});

// node_modules/light-bolt11-decoder/bolt11.js
var require_bolt11 = __commonJS(function(exports, module) {
  var { bech32, hex, utf8 } = require_lib();
  var DEFAULTNETWORK = {
    bech32: "bc",
    pubKeyHash: 0,
    scriptHash: 5,
    validWitnessVersions: [0]
  };
  var TESTNETWORK = {
    bech32: "tb",
    pubKeyHash: 111,
    scriptHash: 196,
    validWitnessVersions: [0]
  };
  var SIGNETNETWORK = {
    bech32: "tbs",
    pubKeyHash: 111,
    scriptHash: 196,
    validWitnessVersions: [0]
  };
  var REGTESTNETWORK = {
    bech32: "bcrt",
    pubKeyHash: 111,
    scriptHash: 196,
    validWitnessVersions: [0]
  };
  var SIMNETWORK = {
    bech32: "sb",
    pubKeyHash: 63,
    scriptHash: 123,
    validWitnessVersions: [0]
  };
  var FEATUREBIT_ORDER = [
    "option_data_loss_protect",
    "initial_routing_sync",
    "option_upfront_shutdown_script",
    "gossip_queries",
    "var_onion_optin",
    "gossip_queries_ex",
    "option_static_remotekey",
    "payment_secret",
    "basic_mpp",
    "option_support_large_channel"
  ];
  var DIVISORS = {
    m: BigInt(1000),
    u: BigInt(1e6),
    n: BigInt(1e9),
    p: BigInt(1000000000000)
  };
  var MAX_MILLISATS = BigInt("2100000000000000000");
  var MILLISATS_PER_BTC = BigInt(100000000000);
  var TAGCODES = {
    payment_hash: 1,
    payment_secret: 16,
    description: 13,
    payee: 19,
    description_hash: 23,
    expiry: 6,
    min_final_cltv_expiry: 24,
    fallback_address: 9,
    route_hint: 3,
    feature_bits: 5,
    metadata: 27
  };
  var TAGNAMES = {};
  for (let i = 0, keys = Object.keys(TAGCODES);i < keys.length; i++) {
    const currentName = keys[i];
    const currentCode = TAGCODES[keys[i]].toString();
    TAGNAMES[currentCode] = currentName;
  }
  var TAGPARSERS = {
    1: (words) => hex.encode(bech32.fromWordsUnsafe(words)),
    16: (words) => hex.encode(bech32.fromWordsUnsafe(words)),
    13: (words) => utf8.encode(bech32.fromWordsUnsafe(words)),
    19: (words) => hex.encode(bech32.fromWordsUnsafe(words)),
    23: (words) => hex.encode(bech32.fromWordsUnsafe(words)),
    27: (words) => hex.encode(bech32.fromWordsUnsafe(words)),
    6: wordsToIntBE,
    24: wordsToIntBE,
    3: routingInfoParser,
    5: featureBitsParser
  };
  function getUnknownParser(tagCode) {
    return (words) => ({
      tagCode: parseInt(tagCode),
      words: bech32.encode("unknown", words, Number.MAX_SAFE_INTEGER)
    });
  }
  function wordsToIntBE(words) {
    return words.reverse().reduce((total, item, index) => {
      return total + item * Math.pow(32, index);
    }, 0);
  }
  function routingInfoParser(words) {
    const routes = [];
    let pubkey, shortChannelId, feeBaseMSats, feeProportionalMillionths, cltvExpiryDelta;
    let routesBuffer = bech32.fromWordsUnsafe(words);
    while (routesBuffer.length > 0) {
      pubkey = hex.encode(routesBuffer.slice(0, 33));
      shortChannelId = hex.encode(routesBuffer.slice(33, 41));
      feeBaseMSats = parseInt(hex.encode(routesBuffer.slice(41, 45)), 16);
      feeProportionalMillionths = parseInt(hex.encode(routesBuffer.slice(45, 49)), 16);
      cltvExpiryDelta = parseInt(hex.encode(routesBuffer.slice(49, 51)), 16);
      routesBuffer = routesBuffer.slice(51);
      routes.push({
        pubkey,
        short_channel_id: shortChannelId,
        fee_base_msat: feeBaseMSats,
        fee_proportional_millionths: feeProportionalMillionths,
        cltv_expiry_delta: cltvExpiryDelta
      });
    }
    return routes;
  }
  function featureBitsParser(words) {
    const bools = words.slice().reverse().map((word) => [
      !!(word & 1),
      !!(word & 2),
      !!(word & 4),
      !!(word & 8),
      !!(word & 16)
    ]).reduce((finalArr, itemArr) => finalArr.concat(itemArr), []);
    while (bools.length < FEATUREBIT_ORDER.length * 2) {
      bools.push(false);
    }
    const featureBits = {};
    FEATUREBIT_ORDER.forEach((featureName, index) => {
      let status;
      if (bools[index * 2]) {
        status = "required";
      } else if (bools[index * 2 + 1]) {
        status = "supported";
      } else {
        status = "unsupported";
      }
      featureBits[featureName] = status;
    });
    const extraBits = bools.slice(FEATUREBIT_ORDER.length * 2);
    featureBits.extra_bits = {
      start_bit: FEATUREBIT_ORDER.length * 2,
      bits: extraBits,
      has_required: extraBits.reduce((result, bit, index) => index % 2 !== 0 ? result || false : result || bit, false)
    };
    return featureBits;
  }
  function hrpToMillisat(hrpString, outputString) {
    let divisor, value;
    if (hrpString.slice(-1).match(/^[munp]$/)) {
      divisor = hrpString.slice(-1);
      value = hrpString.slice(0, -1);
    } else if (hrpString.slice(-1).match(/^[^munp0-9]$/)) {
      throw new Error("Not a valid multiplier for the amount");
    } else {
      value = hrpString;
    }
    if (!value.match(/^\d+$/))
      throw new Error("Not a valid human readable amount");
    const valueBN = BigInt(value);
    const millisatoshisBN = divisor ? valueBN * MILLISATS_PER_BTC / DIVISORS[divisor] : valueBN * MILLISATS_PER_BTC;
    if (divisor === "p" && !(valueBN % BigInt(10) === BigInt(0)) || millisatoshisBN > MAX_MILLISATS) {
      throw new Error("Amount is outside of valid range");
    }
    return outputString ? millisatoshisBN.toString() : millisatoshisBN;
  }
  function decode(paymentRequest, network) {
    if (typeof paymentRequest !== "string")
      throw new Error("Lightning Payment Request must be string");
    if (paymentRequest.slice(0, 2).toLowerCase() !== "ln")
      throw new Error("Not a proper lightning payment request");
    const sections = [];
    const decoded = bech32.decode(paymentRequest, Number.MAX_SAFE_INTEGER);
    paymentRequest = paymentRequest.toLowerCase();
    const prefix = decoded.prefix;
    let words = decoded.words;
    let letters = paymentRequest.slice(prefix.length + 1);
    let sigWords = words.slice(-104);
    words = words.slice(0, -104);
    let prefixMatches = prefix.match(/^ln(\S+?)(\d*)([a-zA-Z]?)$/);
    if (prefixMatches && !prefixMatches[2])
      prefixMatches = prefix.match(/^ln(\S+)$/);
    if (!prefixMatches) {
      throw new Error("Not a proper lightning payment request");
    }
    sections.push({
      name: "lightning_network",
      letters: "ln"
    });
    const bech32Prefix = prefixMatches[1];
    let coinNetwork;
    if (!network) {
      switch (bech32Prefix) {
        case DEFAULTNETWORK.bech32:
          coinNetwork = DEFAULTNETWORK;
          break;
        case TESTNETWORK.bech32:
          coinNetwork = TESTNETWORK;
          break;
        case SIGNETNETWORK.bech32:
          coinNetwork = SIGNETNETWORK;
          break;
        case REGTESTNETWORK.bech32:
          coinNetwork = REGTESTNETWORK;
          break;
        case SIMNETWORK.bech32:
          coinNetwork = SIMNETWORK;
          break;
      }
    } else {
      if (network.bech32 === undefined || network.pubKeyHash === undefined || network.scriptHash === undefined || !Array.isArray(network.validWitnessVersions))
        throw new Error("Invalid network");
      coinNetwork = network;
    }
    if (!coinNetwork || coinNetwork.bech32 !== bech32Prefix) {
      throw new Error("Unknown coin bech32 prefix");
    }
    sections.push({
      name: "coin_network",
      letters: bech32Prefix,
      value: coinNetwork
    });
    const value = prefixMatches[2];
    let millisatoshis;
    if (value) {
      const divisor = prefixMatches[3];
      millisatoshis = hrpToMillisat(value + divisor, true);
      sections.push({
        name: "amount",
        letters: prefixMatches[2] + prefixMatches[3],
        value: millisatoshis
      });
    } else {
      millisatoshis = null;
    }
    sections.push({
      name: "separator",
      letters: "1"
    });
    const timestamp = wordsToIntBE(words.slice(0, 7));
    words = words.slice(7);
    sections.push({
      name: "timestamp",
      letters: letters.slice(0, 7),
      value: timestamp
    });
    letters = letters.slice(7);
    let tagName, parser, tagLength, tagWords;
    while (words.length > 0) {
      const tagCode = words[0].toString();
      tagName = TAGNAMES[tagCode] || "unknown_tag";
      parser = TAGPARSERS[tagCode] || getUnknownParser(tagCode);
      words = words.slice(1);
      tagLength = wordsToIntBE(words.slice(0, 2));
      words = words.slice(2);
      tagWords = words.slice(0, tagLength);
      words = words.slice(tagLength);
      sections.push({
        name: tagName,
        tag: letters[0],
        letters: letters.slice(0, 1 + 2 + tagLength),
        value: parser(tagWords)
      });
      letters = letters.slice(1 + 2 + tagLength);
    }
    sections.push({
      name: "signature",
      letters: letters.slice(0, 104),
      value: hex.encode(bech32.fromWordsUnsafe(sigWords))
    });
    letters = letters.slice(104);
    sections.push({
      name: "checksum",
      letters
    });
    let result = {
      paymentRequest,
      sections,
      get expiry() {
        let exp = sections.find((s) => s.name === "expiry");
        if (exp)
          return getValue("timestamp") + exp.value;
      },
      get route_hints() {
        return sections.filter((s) => s.name === "route_hint").map((s) => s.value);
      }
    };
    for (let name in TAGCODES) {
      if (name === "route_hint") {
        continue;
      }
      Object.defineProperty(result, name, {
        get() {
          return getValue(name);
        }
      });
    }
    return result;
    function getValue(name) {
      let section = sections.find((s) => s.name === name);
      return section ? section.value : undefined;
    }
  }
  module.exports = {
    decode,
    hrpToMillisat
  };
});

// node_modules/nostr-idb/dist/lib/nostr.js
function validateEvent2(event) {
  if (typeof event !== "object" || event === null)
    return false;
  if (typeof event.kind !== "number")
    return false;
  if (typeof event.content !== "string")
    return false;
  if (typeof event.created_at !== "number")
    return false;
  if (typeof event.id !== "string")
    return false;
  if (!/^[a-f0-9]{64}$/.test(event.id))
    return false;
  if (typeof event.pubkey !== "string")
    return false;
  if (!/^[a-f0-9]{64}$/.test(event.pubkey))
    return false;
  if (!Array.isArray(event.tags))
    return false;
  for (const tag of event.tags) {
    if (!Array.isArray(tag))
      return false;
    for (const item of tag) {
      if (typeof item !== "string")
        return false;
    }
  }
  return true;
}
function isReplaceableKind2(kind) {
  return kind === 0 || kind === 3 || kind >= 1e4 && kind < 20000;
}
function isAddressableKind2(kind) {
  return kind >= 30000 && kind < 40000;
}
function isEphemeralKind2(kind) {
  return kind >= 20000 && kind < 30000;
}
function getIndexableTags2(event) {
  let cached = Reflect.get(event, IndexableTagsSymbol);
  if (!cached) {
    cached = new Set;
    for (const tag of event.tags) {
      if (tag.length >= 2 && tag[0].length === 1) {
        cached.add(tag[0] + ":" + tag[1]);
      }
    }
    Reflect.set(event, IndexableTagsSymbol, cached);
  }
  return cached;
}
function matchFilter(filter, event) {
  if (filter.ids && filter.ids.indexOf(event.id) === -1)
    return false;
  if (filter.kinds && filter.kinds.indexOf(event.kind) === -1)
    return false;
  if (filter.authors && filter.authors.indexOf(event.pubkey) === -1)
    return false;
  if (filter.since !== undefined && event.created_at < filter.since)
    return false;
  if (filter.until !== undefined && event.created_at > filter.until)
    return false;
  const tags = getIndexableTags2(event);
  for (const f in filter) {
    if (f[0] === "&") {
      const tagName = f.slice(1);
      const values = filter[f];
      if (values && values.length > 0) {
        for (const value of values) {
          if (!tags.has(tagName + ":" + value))
            return false;
        }
      }
    }
  }
  for (const f in filter) {
    if (f[0] === "#") {
      const tagName = f.slice(1);
      const values = filter[f];
      if (values) {
        const andValues = filter[`&${tagName}`];
        const filtered = andValues ? values.filter((v) => !andValues.includes(v)) : values;
        if (filtered.length === 0)
          continue;
        if (!filtered.some((v) => tags.has(tagName + ":" + v)))
          return false;
      }
    }
  }
  return true;
}
function matchFilters(filters, event) {
  for (let i = 0;i < filters.length; i++) {
    if (matchFilter(filters[i], event))
      return true;
  }
  return false;
}
var IndexableTagsSymbol;
var init_nostr = __esm(() => {
  IndexableTagsSymbol = Symbol.for("indexable-tags");
});

// node_modules/nostr-idb/dist/database/common.js
function getEventTags(event) {
  return event.tags.filter((t) => t.length >= 2 && t[0].length === 1 && INDEXABLE_TAGS2.includes(t[0])).map((t) => t[0] + t[1]);
}
function getEventUID2(event) {
  if (Reflect.has(event, EventUIDSymbol2))
    return Reflect.get(event, EventUIDSymbol2);
  let uid;
  if (isReplaceableKind2(event.kind) || isAddressableKind2(event.kind)) {
    const d = event.tags.find((t) => t[0] === "d")?.[1];
    uid = "" + event.kind + ":" + event.pubkey + ":" + (d ?? "");
  } else {
    uid = event.id;
  }
  Reflect.set(event, EventUIDSymbol2, uid);
  return uid;
}
var LETTERS2 = "abcdefghijklmnopqrstuvwxyz", INDEXABLE_TAGS2, EventUIDSymbol2;
var init_common = __esm(() => {
  init_nostr();
  INDEXABLE_TAGS2 = (LETTERS2 + LETTERS2.toUpperCase()).split("");
  EventUIDSymbol2 = Symbol.for("event-uid");
});

// node_modules/nostr-idb/dist/utils.js
function sortByDate(a, b) {
  return b.created_at - a.created_at;
}
function selectEventsForFilters(events, filters) {
  const sorted = [...events].sort(sortByDate);
  const selected = new Map;
  for (const filter of filters) {
    if (filter.search)
      continue;
    let count = 0;
    for (const event of sorted) {
      if (filter.limit !== undefined && count >= filter.limit)
        break;
      if (!matchFilter(filter, event))
        continue;
      selected.set(event.id, event);
      count++;
    }
  }
  return [...selected.values()].sort(sortByDate);
}
var init_utils = __esm(() => {
  init_nostr();
});

// node_modules/nostr-idb/dist/database/query-filter.js
function queryForPubkeys(db, authors = [], indexCache) {
  const loaded = [];
  const ids = new Set;
  if (indexCache) {
    for (const pubkey of authors) {
      const cached = indexCache.getPubkeyIndex(pubkey);
      if (cached) {
        for (const id of cached)
          ids.add(id);
        loaded.push(pubkey);
      }
    }
  }
  if (loaded.length === authors.length)
    return Promise.resolve(ids);
  const trans = db.transaction("events", "readonly");
  const objectStore = trans.objectStore("events");
  const index = objectStore.index("pubkey");
  const handleResults = (pubkey, result) => {
    for (const id of result)
      ids.add(id);
    if (indexCache)
      indexCache.setPubkeyIndex(pubkey, new Set(result));
  };
  const promises = authors.filter((p) => !loaded.includes(p)).map((pubkey) => index.getAllKeys(pubkey).then((r) => handleResults(pubkey, r)));
  trans.commit();
  return Promise.all(promises).then(() => ids);
}
function queryForTag(db, tag, values, indexCache) {
  const loaded = [];
  const ids = new Set;
  if (indexCache) {
    for (const value of values) {
      const cached = indexCache.getTagIndex(tag + value);
      if (cached) {
        for (const id of cached)
          ids.add(id);
        loaded.push(value);
      }
    }
  }
  if (loaded.length === values.length)
    return Promise.resolve(ids);
  const trans = db.transaction("events", "readonly");
  const objectStore = trans.objectStore("events");
  const index = objectStore.index("tags");
  const handleResults = (value, result) => {
    for (const id of result)
      ids.add(id);
    if (indexCache)
      indexCache.setTagIndex(tag + value, new Set(result));
  };
  const promises = values.map((v) => index.getAllKeys(tag + v).then((r) => handleResults(v, r)));
  trans.commit();
  return Promise.all(promises).then(() => ids);
}
function queryForTagAnd(db, tag, values, indexCache) {
  if (values.length === 0)
    return Promise.resolve(new Set);
  if (values.length === 1) {
    return queryForTag(db, tag, values, indexCache);
  }
  const loaded = [];
  const valueSets = [];
  if (indexCache) {
    for (const value of values) {
      const cached = indexCache.getTagIndex(tag + value);
      if (cached) {
        valueSets.push(cached);
        loaded.push(value);
      }
    }
  }
  if (loaded.length === values.length) {
    return Promise.resolve(intersectSets(valueSets));
  }
  const trans = db.transaction("events", "readonly");
  const objectStore = trans.objectStore("events");
  const index = objectStore.index("tags");
  const handleResults = (value, result) => {
    const s = new Set(result);
    valueSets.push(s);
    if (indexCache)
      indexCache.setTagIndex(tag + value, s);
  };
  const promises = values.filter((v) => !loaded.includes(v)).map((v) => index.getAllKeys(tag + v).then((r) => handleResults(v, r)));
  trans.commit();
  return Promise.all(promises).then(() => intersectSets(valueSets));
}
function intersectSets(sets) {
  if (sets.length === 0)
    return new Set;
  const sorted = sets.slice().sort((a, b) => a.size - b.size);
  let intersection = sorted[0];
  for (let i = 1;i < sorted.length; i++) {
    const next = sorted[i];
    const newIntersection = new Set;
    for (const id of intersection) {
      if (next.has(id))
        newIntersection.add(id);
    }
    intersection = newIntersection;
    if (intersection.size === 0)
      return intersection;
  }
  return intersection;
}
function queryForKinds(db, kinds = [], indexCache) {
  const loaded = [];
  const ids = new Set;
  if (indexCache) {
    for (const kind of kinds) {
      const cached = indexCache.getKindIndex(kind);
      if (cached) {
        for (const id of cached)
          ids.add(id);
        loaded.push(kind);
      }
    }
  }
  if (loaded.length === kinds.length)
    return Promise.resolve(ids);
  const trans = db.transaction("events", "readonly");
  const index = trans.objectStore("events").index("kind");
  const handleResults = (kind, result) => {
    for (const id of result)
      ids.add(id);
    if (indexCache)
      indexCache.setKindIndex(kind, new Set(result));
  };
  const promises = kinds.filter((k) => !loaded.includes(k)).map((kind) => index.getAllKeys(kind).then((r) => handleResults(kind, r)));
  trans.commit();
  return Promise.all(promises).then(() => ids);
}
async function queryForTime(db, since, until) {
  let range;
  if (since !== undefined && until !== undefined)
    range = IDBKeyRange.bound(since, until);
  else if (since !== undefined)
    range = IDBKeyRange.lowerBound(since);
  else if (until !== undefined)
    range = IDBKeyRange.upperBound(until);
  else
    throw new Error("Missing since or until");
  const ids = (await db.getAllKeysFromIndex("events", "created_at", range)).reverse();
  return ids;
}
async function getIdsForFilter(db, filter, indexCache) {
  if (filter.search)
    return new Set;
  if (filter.ids) {
    const rows = await Promise.all(filter.ids.map((id) => db.getFromIndex("events", "id", id)));
    return new Set(rows.flatMap((row) => row && matchFilter(filter, row.event) ? [getEventUID2(row.event)] : []));
  }
  let ids = null;
  const and = (iterable) => {
    const set = iterable instanceof Set ? iterable : new Set(iterable);
    if (!ids)
      ids = set;
    else
      for (const id of ids)
        if (!set.has(id))
          ids.delete(id);
    return ids;
  };
  let timeFilterIds = null;
  if (filter.since !== undefined) {
    timeFilterIds = await queryForTime(db, filter.since, filter.until);
    and(timeFilterIds);
  }
  for (const t of INDEXABLE_TAGS2) {
    const andKey = `&${t}`;
    const andValues = filter[andKey];
    const orKey = `#${t}`;
    const orValues = filter[orKey];
    if (andValues?.length) {
      and(await queryForTagAnd(db, t, andValues, indexCache));
    }
    if (orValues?.length) {
      const filteredOrValues = andValues?.length ? orValues.filter((v) => !andValues.includes(v)) : orValues;
      if (filteredOrValues.length > 0) {
        and(await queryForTag(db, t, filteredOrValues, indexCache));
      }
    }
  }
  if (filter.authors)
    and(await queryForPubkeys(db, filter.authors, indexCache));
  if (filter.kinds)
    and(await queryForKinds(db, filter.kinds, indexCache));
  if (filter.since === undefined && filter.until !== undefined) {
    timeFilterIds = await queryForTime(db, filter.since, filter.until);
    and(timeFilterIds);
  }
  if (filter.limit && timeFilterIds) {
    const limitIds = new Set;
    for (const id of timeFilterIds) {
      if (limitIds.size >= filter.limit)
        break;
      if (ids.has(id))
        limitIds.add(id);
    }
    return limitIds;
  }
  if (ids === null)
    throw new Error("Empty filter");
  return ids;
}
async function getIdsForFilters(db, filters, indexCache) {
  if (filters.length === 0)
    throw new Error("No Filters");
  let ids = new Set;
  for (const filter of filters) {
    const filterIds = await getIdsForFilter(db, filter, indexCache);
    for (const id of filterIds)
      ids.add(id);
  }
  return ids;
}
async function loadEventsByUID(db, uids, filters, eventMap) {
  const eventBuffer = [];
  let remainingIds = [];
  if (eventMap) {
    for (const uid of uids) {
      const event = eventMap.get(uid);
      if (event)
        eventBuffer.push(event);
      else
        remainingIds.push(uid);
    }
  } else
    remainingIds = uids;
  const trans = db.transaction("events", "readonly");
  const objectStore = trans.objectStore("events");
  const handleEntry = (e) => e && eventBuffer.push(e.event);
  const promises = Array.from(remainingIds).map((uid) => objectStore.get(uid).then(handleEntry));
  trans.commit();
  await Promise.all(promises);
  return selectEventsForFilters(eventBuffer, filters);
}
async function getEventsForFilters(db, filters, indexCache, eventMap) {
  const ids = await getIdsForFilters(db, filters, indexCache);
  return await loadEventsByUID(db, Array.from(ids), filters, eventMap);
}
async function countEventsForFilters(db, filters, indexCache) {
  const ids = await getIdsForFilters(db, filters, indexCache);
  return ids.size;
}
var init_query_filter = __esm(() => {
  init_utils();
  init_nostr();
  init_common();
});

// node_modules/ms/index.js
var require_ms = __commonJS(function(exports, module) {
  var s = 1000;
  var m = s * 60;
  var h = m * 60;
  var d = h * 24;
  var w = d * 7;
  var y = d * 365.25;
  module.exports = function(val, options) {
    options = options || {};
    var type = typeof val;
    if (type === "string" && val.length > 0) {
      return parse(val);
    } else if (type === "number" && isFinite(val)) {
      return options.long ? fmtLong(val) : fmtShort(val);
    }
    throw new Error("val is not a non-empty string or a valid number. val=" + JSON.stringify(val));
  };
  function parse(str) {
    str = String(str);
    if (str.length > 100) {
      return;
    }
    var match = /^(-?(?:\d+)?\.?\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i.exec(str);
    if (!match) {
      return;
    }
    var n = parseFloat(match[1]);
    var type = (match[2] || "ms").toLowerCase();
    switch (type) {
      case "years":
      case "year":
      case "yrs":
      case "yr":
      case "y":
        return n * y;
      case "weeks":
      case "week":
      case "w":
        return n * w;
      case "days":
      case "day":
      case "d":
        return n * d;
      case "hours":
      case "hour":
      case "hrs":
      case "hr":
      case "h":
        return n * h;
      case "minutes":
      case "minute":
      case "mins":
      case "min":
      case "m":
        return n * m;
      case "seconds":
      case "second":
      case "secs":
      case "sec":
      case "s":
        return n * s;
      case "milliseconds":
      case "millisecond":
      case "msecs":
      case "msec":
      case "ms":
        return n;
      default:
        return;
    }
  }
  function fmtShort(ms) {
    var msAbs = Math.abs(ms);
    if (msAbs >= d) {
      return Math.round(ms / d) + "d";
    }
    if (msAbs >= h) {
      return Math.round(ms / h) + "h";
    }
    if (msAbs >= m) {
      return Math.round(ms / m) + "m";
    }
    if (msAbs >= s) {
      return Math.round(ms / s) + "s";
    }
    return ms + "ms";
  }
  function fmtLong(ms) {
    var msAbs = Math.abs(ms);
    if (msAbs >= d) {
      return plural(ms, msAbs, d, "day");
    }
    if (msAbs >= h) {
      return plural(ms, msAbs, h, "hour");
    }
    if (msAbs >= m) {
      return plural(ms, msAbs, m, "minute");
    }
    if (msAbs >= s) {
      return plural(ms, msAbs, s, "second");
    }
    return ms + " ms";
  }
  function plural(ms, msAbs, n, name) {
    var isPlural = msAbs >= n * 1.5;
    return Math.round(ms / n) + " " + name + (isPlural ? "s" : "");
  }
});

// node_modules/debug/src/common.js
var require_common = __commonJS(function(exports, module) {
  function setup(env) {
    createDebug.debug = createDebug;
    createDebug.default = createDebug;
    createDebug.coerce = coerce;
    createDebug.disable = disable;
    createDebug.enable = enable;
    createDebug.enabled = enabled;
    createDebug.humanize = require_ms();
    createDebug.destroy = destroy;
    Object.keys(env).forEach((key) => {
      createDebug[key] = env[key];
    });
    createDebug.names = [];
    createDebug.skips = [];
    createDebug.formatters = {};
    function selectColor(namespace) {
      let hash = 0;
      for (let i = 0;i < namespace.length; i++) {
        hash = (hash << 5) - hash + namespace.charCodeAt(i);
        hash |= 0;
      }
      return createDebug.colors[Math.abs(hash) % createDebug.colors.length];
    }
    createDebug.selectColor = selectColor;
    function createDebug(namespace) {
      let prevTime;
      let enableOverride = null;
      let namespacesCache;
      let enabledCache;
      function debug(...args) {
        if (!debug.enabled) {
          return;
        }
        const self = debug;
        const curr = Number(new Date);
        const ms = curr - (prevTime || curr);
        self.diff = ms;
        self.prev = prevTime;
        self.curr = curr;
        prevTime = curr;
        args[0] = createDebug.coerce(args[0]);
        if (typeof args[0] !== "string") {
          args.unshift("%O");
        }
        let index = 0;
        args[0] = args[0].replace(/%([a-zA-Z%])/g, (match, format) => {
          if (match === "%%") {
            return "%";
          }
          index++;
          const formatter = createDebug.formatters[format];
          if (typeof formatter === "function") {
            const val = args[index];
            match = formatter.call(self, val);
            args.splice(index, 1);
            index--;
          }
          return match;
        });
        createDebug.formatArgs.call(self, args);
        const logFn = self.log || createDebug.log;
        logFn.apply(self, args);
      }
      debug.namespace = namespace;
      debug.useColors = createDebug.useColors();
      debug.color = createDebug.selectColor(namespace);
      debug.extend = extend;
      debug.destroy = createDebug.destroy;
      Object.defineProperty(debug, "enabled", {
        enumerable: true,
        configurable: false,
        get: () => {
          if (enableOverride !== null) {
            return enableOverride;
          }
          if (namespacesCache !== createDebug.namespaces) {
            namespacesCache = createDebug.namespaces;
            enabledCache = createDebug.enabled(namespace);
          }
          return enabledCache;
        },
        set: (v) => {
          enableOverride = v;
        }
      });
      if (typeof createDebug.init === "function") {
        createDebug.init(debug);
      }
      return debug;
    }
    function extend(namespace, delimiter) {
      const newDebug = createDebug(this.namespace + (typeof delimiter === "undefined" ? ":" : delimiter) + namespace);
      newDebug.log = this.log;
      return newDebug;
    }
    function enable(namespaces) {
      createDebug.save(namespaces);
      createDebug.namespaces = namespaces;
      createDebug.names = [];
      createDebug.skips = [];
      const split = (typeof namespaces === "string" ? namespaces : "").trim().replace(/\s+/g, ",").split(",").filter(Boolean);
      for (const ns of split) {
        if (ns[0] === "-") {
          createDebug.skips.push(ns.slice(1));
        } else {
          createDebug.names.push(ns);
        }
      }
    }
    function matchesTemplate(search, template) {
      let searchIndex = 0;
      let templateIndex = 0;
      let starIndex = -1;
      let matchIndex = 0;
      while (searchIndex < search.length) {
        if (templateIndex < template.length && (template[templateIndex] === search[searchIndex] || template[templateIndex] === "*")) {
          if (template[templateIndex] === "*") {
            starIndex = templateIndex;
            matchIndex = searchIndex;
            templateIndex++;
          } else {
            searchIndex++;
            templateIndex++;
          }
        } else if (starIndex !== -1) {
          templateIndex = starIndex + 1;
          matchIndex++;
          searchIndex = matchIndex;
        } else {
          return false;
        }
      }
      while (templateIndex < template.length && template[templateIndex] === "*") {
        templateIndex++;
      }
      return templateIndex === template.length;
    }
    function disable() {
      const namespaces = [
        ...createDebug.names,
        ...createDebug.skips.map((namespace) => "-" + namespace)
      ].join(",");
      createDebug.enable("");
      return namespaces;
    }
    function enabled(name) {
      for (const skip of createDebug.skips) {
        if (matchesTemplate(name, skip)) {
          return false;
        }
      }
      for (const ns of createDebug.names) {
        if (matchesTemplate(name, ns)) {
          return true;
        }
      }
      return false;
    }
    function coerce(val) {
      if (val instanceof Error) {
        return val.stack || val.message;
      }
      return val;
    }
    function destroy() {
      console.warn("Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.");
    }
    createDebug.enable(createDebug.load());
    return createDebug;
  }
  module.exports = setup;
});

// node_modules/debug/src/browser.js
var require_browser = __commonJS(function(exports, module) {
  exports.formatArgs = formatArgs;
  exports.save = save;
  exports.load = load;
  exports.useColors = useColors;
  exports.storage = localstorage();
  exports.destroy = (() => {
    let warned = false;
    return () => {
      if (!warned) {
        warned = true;
        console.warn("Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.");
      }
    };
  })();
  exports.colors = [
    "#0000CC",
    "#0000FF",
    "#0033CC",
    "#0033FF",
    "#0066CC",
    "#0066FF",
    "#0099CC",
    "#0099FF",
    "#00CC00",
    "#00CC33",
    "#00CC66",
    "#00CC99",
    "#00CCCC",
    "#00CCFF",
    "#3300CC",
    "#3300FF",
    "#3333CC",
    "#3333FF",
    "#3366CC",
    "#3366FF",
    "#3399CC",
    "#3399FF",
    "#33CC00",
    "#33CC33",
    "#33CC66",
    "#33CC99",
    "#33CCCC",
    "#33CCFF",
    "#6600CC",
    "#6600FF",
    "#6633CC",
    "#6633FF",
    "#66CC00",
    "#66CC33",
    "#9900CC",
    "#9900FF",
    "#9933CC",
    "#9933FF",
    "#99CC00",
    "#99CC33",
    "#CC0000",
    "#CC0033",
    "#CC0066",
    "#CC0099",
    "#CC00CC",
    "#CC00FF",
    "#CC3300",
    "#CC3333",
    "#CC3366",
    "#CC3399",
    "#CC33CC",
    "#CC33FF",
    "#CC6600",
    "#CC6633",
    "#CC9900",
    "#CC9933",
    "#CCCC00",
    "#CCCC33",
    "#FF0000",
    "#FF0033",
    "#FF0066",
    "#FF0099",
    "#FF00CC",
    "#FF00FF",
    "#FF3300",
    "#FF3333",
    "#FF3366",
    "#FF3399",
    "#FF33CC",
    "#FF33FF",
    "#FF6600",
    "#FF6633",
    "#FF9900",
    "#FF9933",
    "#FFCC00",
    "#FFCC33"
  ];
  function useColors() {
    if (typeof window !== "undefined" && window.process && (window.process.type === "renderer" || window.process.__nwjs)) {
      return true;
    }
    if (typeof navigator !== "undefined" && navigator.userAgent && navigator.userAgent.toLowerCase().match(/(edge|trident)\/(\d+)/)) {
      return false;
    }
    let m;
    return typeof document !== "undefined" && document.documentElement && document.documentElement.style && document.documentElement.style.WebkitAppearance || typeof window !== "undefined" && window.console && (window.console.firebug || window.console.exception && window.console.table) || typeof navigator !== "undefined" && navigator.userAgent && (m = navigator.userAgent.toLowerCase().match(/firefox\/(\d+)/)) && parseInt(m[1], 10) >= 31 || typeof navigator !== "undefined" && navigator.userAgent && navigator.userAgent.toLowerCase().match(/applewebkit\/(\d+)/);
  }
  function formatArgs(args) {
    args[0] = (this.useColors ? "%c" : "") + this.namespace + (this.useColors ? " %c" : " ") + args[0] + (this.useColors ? "%c " : " ") + "+" + module.exports.humanize(this.diff);
    if (!this.useColors) {
      return;
    }
    const c = "color: " + this.color;
    args.splice(1, 0, c, "color: inherit");
    let index = 0;
    let lastC = 0;
    args[0].replace(/%[a-zA-Z%]/g, (match) => {
      if (match === "%%") {
        return;
      }
      index++;
      if (match === "%c") {
        lastC = index;
      }
    });
    args.splice(lastC, 0, c);
  }
  exports.log = console.debug || console.log || (() => {});
  function save(namespaces) {
    try {
      if (namespaces) {
        exports.storage.setItem("debug", namespaces);
      } else {
        exports.storage.removeItem("debug");
      }
    } catch (error) {}
  }
  function load() {
    let r;
    try {
      r = exports.storage.getItem("debug") || exports.storage.getItem("DEBUG");
    } catch (error) {}
    if (!r && typeof process !== "undefined" && "env" in process) {
      r = process.env.DEBUG;
    }
    return r;
  }
  function localstorage() {
    try {
      return localStorage;
    } catch (error) {}
  }
  module.exports = require_common()(exports);
  var { formatters } = module.exports;
  formatters.j = function(v) {
    try {
      return JSON.stringify(v);
    } catch (error) {
      return "[UnexpectedJSONParseError]: " + error.message;
    }
  };
});
// node_modules/nostr-tools/node_modules/@noble/hashes/utils.js
/*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) */
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
}
function anumber(n, title = "") {
  if (!Number.isSafeInteger(n) || n < 0) {
    const prefix = title && `"${title}" `;
    throw new Error(`${prefix}expected integer >= 0, got ${n}`);
  }
}
function abytes(value, length, title = "") {
  const bytes = isBytes(value);
  const len = value?.length;
  const needsLen = length !== undefined;
  if (!bytes || needsLen && len !== length) {
    const prefix = title && `"${title}" `;
    const ofLen = needsLen ? ` of length ${length}` : "";
    const got = bytes ? `length=${len}` : `type=${typeof value}`;
    throw new Error(prefix + "expected Uint8Array" + ofLen + ", got " + got);
  }
  return value;
}
function aexists(instance, checkFinished = true) {
  if (instance.destroyed)
    throw new Error("Hash instance has been destroyed");
  if (checkFinished && instance.finished)
    throw new Error("Hash#digest() has already been called");
}
function aoutput(out, instance) {
  abytes(out, undefined, "digestInto() output");
  const min = instance.outputLen;
  if (out.length < min) {
    throw new Error('"digestInto() output" expected to be of length >=' + min);
  }
}
function clean(...arrays) {
  for (let i = 0;i < arrays.length; i++) {
    arrays[i].fill(0);
  }
}
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
function rotr(word, shift) {
  return word << 32 - shift | word >>> shift;
}
var hasHexBuiltin = /* @__PURE__ */ (() => typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function")();
var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
function bytesToHex(bytes) {
  abytes(bytes);
  if (hasHexBuiltin)
    return bytes.toHex();
  let hex = "";
  for (let i = 0;i < bytes.length; i++) {
    hex += hexes[bytes[i]];
  }
  return hex;
}
var asciis = { _0: 48, _9: 57, A: 65, F: 70, a: 97, f: 102 };
function asciiToBase16(ch) {
  if (ch >= asciis._0 && ch <= asciis._9)
    return ch - asciis._0;
  if (ch >= asciis.A && ch <= asciis.F)
    return ch - (asciis.A - 10);
  if (ch >= asciis.a && ch <= asciis.f)
    return ch - (asciis.a - 10);
  return;
}
function hexToBytes(hex) {
  if (typeof hex !== "string")
    throw new Error("hex string expected, got " + typeof hex);
  if (hasHexBuiltin)
    return Uint8Array.fromHex(hex);
  const hl = hex.length;
  const al = hl / 2;
  if (hl % 2)
    throw new Error("hex string expected, got unpadded hex of length " + hl);
  const array = new Uint8Array(al);
  for (let ai = 0, hi = 0;ai < al; ai++, hi += 2) {
    const n1 = asciiToBase16(hex.charCodeAt(hi));
    const n2 = asciiToBase16(hex.charCodeAt(hi + 1));
    if (n1 === undefined || n2 === undefined) {
      const char = hex[hi] + hex[hi + 1];
      throw new Error('hex string expected, got non-hex character "' + char + '" at index ' + hi);
    }
    array[ai] = n1 * 16 + n2;
  }
  return array;
}
function concatBytes(...arrays) {
  let sum = 0;
  for (let i = 0;i < arrays.length; i++) {
    const a = arrays[i];
    abytes(a);
    sum += a.length;
  }
  const res = new Uint8Array(sum);
  for (let i = 0, pad = 0;i < arrays.length; i++) {
    const a = arrays[i];
    res.set(a, pad);
    pad += a.length;
  }
  return res;
}
function createHasher(hashCons, info = {}) {
  const hashC = (msg, opts) => hashCons(opts).update(msg).digest();
  const tmp = hashCons(undefined);
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.create = (opts) => hashCons(opts);
  Object.assign(hashC, info);
  return Object.freeze(hashC);
}
function randomBytes(bytesLength = 32) {
  const cr = typeof globalThis === "object" ? globalThis.crypto : null;
  if (typeof cr?.getRandomValues !== "function")
    throw new Error("crypto.getRandomValues must be defined");
  return cr.getRandomValues(new Uint8Array(bytesLength));
}
var oidNist = (suffix) => ({
  oid: Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2, suffix])
});

// node_modules/nostr-tools/lib/esm/kinds.js
var utf8Decoder = new TextDecoder("utf-8");
var utf8Encoder = new TextEncoder;
var verifiedSymbol = Symbol("verified");
function isRegularKind(kind) {
  return kind < 1e4 && kind !== 0 && kind !== 3;
}
function isReplaceableKind(kind) {
  return kind === 0 || kind === 3 || 1e4 <= kind && kind < 20000;
}
function isAddressableKind(kind) {
  return 30000 <= kind && kind < 40000;
}
var Metadata = 0;
var Contacts = 3;
var EncryptedDirectMessage = 4;
var EventDeletion = 5;
var Seal = 13;
var PrivateDirectMessage = 14;
var GiftWrap = 1059;
var ZapRequest = 9734;
var Zap = 9735;
var Mutelist = 1e4;
var RelayList = 10002;
var BookmarkList = 10003;
var CommunitiesList = 10004;
var PublicChatsList = 10005;
var SearchRelaysList = 10007;
var InterestsList = 10015;
var Followsets = 30000;
var Relaysets = 30002;
var Bookmarksets = 30003;
var Curationsets = 30004;
var Interestsets = 30015;
var DraftLong = 30024;
var Handlerinformation = 31990;

// node_modules/applesauce-core/dist/helpers/cache.js
function setCachedValue(event, symbol, value) {
  Object.defineProperty(event, symbol, { value, enumerable: false, writable: true, configurable: true });
}
function getOrComputeCachedValue(event, symbol, compute) {
  if (Reflect.has(event, symbol)) {
    return Reflect.get(event, symbol);
  } else {
    const value = compute();
    Object.defineProperty(event, symbol, { value, enumerable: false, writable: true, configurable: true });
    return value;
  }
}

// node_modules/nostr-tools/node_modules/@noble/hashes/_md.js
function Chi(a, b, c) {
  return a & b ^ ~a & c;
}
function Maj(a, b, c) {
  return a & b ^ a & c ^ b & c;
}

class HashMD {
  blockLen;
  outputLen;
  padOffset;
  isLE;
  buffer;
  view;
  finished = false;
  length = 0;
  pos = 0;
  destroyed = false;
  constructor(blockLen, outputLen, padOffset, isLE) {
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView(this.buffer);
  }
  update(data) {
    aexists(this);
    abytes(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    for (let pos = 0;pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        const dataView = createView(data);
        for (;blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        continue;
      }
      buffer.set(data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
      }
    }
    this.length += data.length;
    this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    clean(this.buffer.subarray(pos));
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      pos = 0;
    }
    for (let i = pos;i < blockLen; i++)
      buffer[i] = 0;
    view.setBigUint64(blockLen - 8, BigInt(this.length * 8), isLE);
    this.process(view, 0);
    const oview = createView(out);
    const len = this.outputLen;
    if (len % 4)
      throw new Error("_sha2: outputLen must be aligned to 32bit");
    const outLen = len / 4;
    const state = this.get();
    if (outLen > state.length)
      throw new Error("_sha2: outputLen bigger than state");
    for (let i = 0;i < outLen; i++)
      oview.setUint32(4 * i, state[i], isLE);
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneInto(to) {
    to ||= new this.constructor;
    to.set(...this.get());
    const { blockLen, buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (length % blockLen)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
}
var SHA256_IV = /* @__PURE__ */ Uint32Array.from([
  1779033703,
  3144134277,
  1013904242,
  2773480762,
  1359893119,
  2600822924,
  528734635,
  1541459225
]);

// node_modules/nostr-tools/node_modules/@noble/hashes/sha2.js
var SHA256_K = /* @__PURE__ */ Uint32Array.from([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var SHA256_W = /* @__PURE__ */ new Uint32Array(64);

class SHA2_32B extends HashMD {
  constructor(outputLen) {
    super(64, outputLen, 8, false);
  }
  get() {
    const { A, B, C, D, E, F, G, H } = this;
    return [A, B, C, D, E, F, G, H];
  }
  set(A, B, C, D, E, F, G, H) {
    this.A = A | 0;
    this.B = B | 0;
    this.C = C | 0;
    this.D = D | 0;
    this.E = E | 0;
    this.F = F | 0;
    this.G = G | 0;
    this.H = H | 0;
  }
  process(view, offset) {
    for (let i = 0;i < 16; i++, offset += 4)
      SHA256_W[i] = view.getUint32(offset, false);
    for (let i = 16;i < 64; i++) {
      const W15 = SHA256_W[i - 15];
      const W2 = SHA256_W[i - 2];
      const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
      const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
      SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
    }
    let { A, B, C, D, E, F, G, H } = this;
    for (let i = 0;i < 64; i++) {
      const sigma1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
      const T1 = H + sigma1 + Chi(E, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
      const sigma0 = rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22);
      const T2 = sigma0 + Maj(A, B, C) | 0;
      H = G;
      G = F;
      F = E;
      E = D + T1 | 0;
      D = C;
      C = B;
      B = A;
      A = T1 + T2 | 0;
    }
    A = A + this.A | 0;
    B = B + this.B | 0;
    C = C + this.C | 0;
    D = D + this.D | 0;
    E = E + this.E | 0;
    F = F + this.F | 0;
    G = G + this.G | 0;
    H = H + this.H | 0;
    this.set(A, B, C, D, E, F, G, H);
  }
  roundClean() {
    clean(SHA256_W);
  }
  destroy() {
    this.set(0, 0, 0, 0, 0, 0, 0, 0);
    clean(this.buffer);
  }
}

class _SHA256 extends SHA2_32B {
  A = SHA256_IV[0] | 0;
  B = SHA256_IV[1] | 0;
  C = SHA256_IV[2] | 0;
  D = SHA256_IV[3] | 0;
  E = SHA256_IV[4] | 0;
  F = SHA256_IV[5] | 0;
  G = SHA256_IV[6] | 0;
  H = SHA256_IV[7] | 0;
  constructor() {
    super(32);
  }
}
var sha256 = /* @__PURE__ */ createHasher(() => new _SHA256, /* @__PURE__ */ oidNist(1));

// node_modules/nostr-tools/node_modules/@noble/curves/utils.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var _0n = /* @__PURE__ */ BigInt(0);
var _1n = /* @__PURE__ */ BigInt(1);
function abool(value, title = "") {
  if (typeof value !== "boolean") {
    const prefix = title && `"${title}" `;
    throw new Error(prefix + "expected boolean, got type=" + typeof value);
  }
  return value;
}
function abignumber(n) {
  if (typeof n === "bigint") {
    if (!isPosBig(n))
      throw new Error("positive bigint expected, got " + n);
  } else
    anumber(n);
  return n;
}
function hexToNumber(hex) {
  if (typeof hex !== "string")
    throw new Error("hex string expected, got " + typeof hex);
  return hex === "" ? _0n : BigInt("0x" + hex);
}
function bytesToNumberBE(bytes) {
  return hexToNumber(bytesToHex(bytes));
}
function bytesToNumberLE(bytes) {
  return hexToNumber(bytesToHex(copyBytes(abytes(bytes)).reverse()));
}
function numberToBytesBE(n, len) {
  anumber(len);
  n = abignumber(n);
  const res = hexToBytes(n.toString(16).padStart(len * 2, "0"));
  if (res.length !== len)
    throw new Error("number too large");
  return res;
}
function numberToBytesLE(n, len) {
  return numberToBytesBE(n, len).reverse();
}
function copyBytes(bytes) {
  return Uint8Array.from(bytes);
}
function asciiToBytes(ascii) {
  return Uint8Array.from(ascii, (c, i) => {
    const charCode = c.charCodeAt(0);
    if (c.length !== 1 || charCode > 127) {
      throw new Error(`string contains non-ASCII character "${ascii[i]}" with code ${charCode} at position ${i}`);
    }
    return charCode;
  });
}
var isPosBig = (n) => typeof n === "bigint" && _0n <= n;
function bitLen(n) {
  let len;
  for (len = 0;n > _0n; n >>= _1n, len += 1)
    ;
  return len;
}
var bitMask = (n) => (_1n << BigInt(n)) - _1n;
function validateObject(object, fields = {}, optFields = {}) {
  if (!object || typeof object !== "object")
    throw new Error("expected valid options object");
  function checkField(fieldName, expectedType, isOpt) {
    const val = object[fieldName];
    if (isOpt && val === undefined)
      return;
    const current = typeof val;
    if (current !== expectedType || val === null)
      throw new Error(`param "${fieldName}" is invalid: expected ${expectedType}, got ${current}`);
  }
  const iter = (f, isOpt) => Object.entries(f).forEach(([k, v]) => checkField(k, v, isOpt));
  iter(fields, false);
  iter(optFields, true);
}
function memoized(fn) {
  const map = new WeakMap;
  return (arg, ...args) => {
    const val = map.get(arg);
    if (val !== undefined)
      return val;
    const computed = fn(arg, ...args);
    map.set(arg, computed);
    return computed;
  };
}

// node_modules/nostr-tools/node_modules/@noble/curves/abstract/modular.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var _0n2 = /* @__PURE__ */ BigInt(0);
var _1n2 = /* @__PURE__ */ BigInt(1);
var _2n = /* @__PURE__ */ BigInt(2);
var _3n = /* @__PURE__ */ BigInt(3);
var _4n = /* @__PURE__ */ BigInt(4);
var _5n = /* @__PURE__ */ BigInt(5);
var _7n = /* @__PURE__ */ BigInt(7);
var _8n = /* @__PURE__ */ BigInt(8);
var _9n = /* @__PURE__ */ BigInt(9);
var _16n = /* @__PURE__ */ BigInt(16);
function mod(a, b) {
  const result = a % b;
  return result >= _0n2 ? result : b + result;
}
function pow2(x, power, modulo) {
  let res = x;
  while (power-- > _0n2) {
    res *= res;
    res %= modulo;
  }
  return res;
}
function invert(number, modulo) {
  if (number === _0n2)
    throw new Error("invert: expected non-zero number");
  if (modulo <= _0n2)
    throw new Error("invert: expected positive modulus, got " + modulo);
  let a = mod(number, modulo);
  let b = modulo;
  let x = _0n2, y = _1n2, u = _1n2, v = _0n2;
  while (a !== _0n2) {
    const q = b / a;
    const r = b % a;
    const m = x - u * q;
    const n = y - v * q;
    b = a, a = r, x = u, y = v, u = m, v = n;
  }
  const gcd = b;
  if (gcd !== _1n2)
    throw new Error("invert: does not exist");
  return mod(x, modulo);
}
function assertIsSquare(Fp, root, n) {
  if (!Fp.eql(Fp.sqr(root), n))
    throw new Error("Cannot find square root");
}
function sqrt3mod4(Fp, n) {
  const p1div4 = (Fp.ORDER + _1n2) / _4n;
  const root = Fp.pow(n, p1div4);
  assertIsSquare(Fp, root, n);
  return root;
}
function sqrt5mod8(Fp, n) {
  const p5div8 = (Fp.ORDER - _5n) / _8n;
  const n2 = Fp.mul(n, _2n);
  const v = Fp.pow(n2, p5div8);
  const nv = Fp.mul(n, v);
  const i = Fp.mul(Fp.mul(nv, _2n), v);
  const root = Fp.mul(nv, Fp.sub(i, Fp.ONE));
  assertIsSquare(Fp, root, n);
  return root;
}
function sqrt9mod16(P) {
  const Fp_ = Field(P);
  const tn = tonelliShanks(P);
  const c1 = tn(Fp_, Fp_.neg(Fp_.ONE));
  const c2 = tn(Fp_, c1);
  const c3 = tn(Fp_, Fp_.neg(c1));
  const c4 = (P + _7n) / _16n;
  return (Fp, n) => {
    let tv1 = Fp.pow(n, c4);
    let tv2 = Fp.mul(tv1, c1);
    const tv3 = Fp.mul(tv1, c2);
    const tv4 = Fp.mul(tv1, c3);
    const e1 = Fp.eql(Fp.sqr(tv2), n);
    const e2 = Fp.eql(Fp.sqr(tv3), n);
    tv1 = Fp.cmov(tv1, tv2, e1);
    tv2 = Fp.cmov(tv4, tv3, e2);
    const e3 = Fp.eql(Fp.sqr(tv2), n);
    const root = Fp.cmov(tv1, tv2, e3);
    assertIsSquare(Fp, root, n);
    return root;
  };
}
function tonelliShanks(P) {
  if (P < _3n)
    throw new Error("sqrt is not defined for small field");
  let Q = P - _1n2;
  let S = 0;
  while (Q % _2n === _0n2) {
    Q /= _2n;
    S++;
  }
  let Z = _2n;
  const _Fp = Field(P);
  while (FpLegendre(_Fp, Z) === 1) {
    if (Z++ > 1000)
      throw new Error("Cannot find square root: probably non-prime P");
  }
  if (S === 1)
    return sqrt3mod4;
  let cc = _Fp.pow(Z, Q);
  const Q1div2 = (Q + _1n2) / _2n;
  return function tonelliSlow(Fp, n) {
    if (Fp.is0(n))
      return n;
    if (FpLegendre(Fp, n) !== 1)
      throw new Error("Cannot find square root");
    let M = S;
    let c = Fp.mul(Fp.ONE, cc);
    let t = Fp.pow(n, Q);
    let R = Fp.pow(n, Q1div2);
    while (!Fp.eql(t, Fp.ONE)) {
      if (Fp.is0(t))
        return Fp.ZERO;
      let i = 1;
      let t_tmp = Fp.sqr(t);
      while (!Fp.eql(t_tmp, Fp.ONE)) {
        i++;
        t_tmp = Fp.sqr(t_tmp);
        if (i === M)
          throw new Error("Cannot find square root");
      }
      const exponent = _1n2 << BigInt(M - i - 1);
      const b = Fp.pow(c, exponent);
      M = i;
      c = Fp.sqr(b);
      t = Fp.mul(t, c);
      R = Fp.mul(R, b);
    }
    return R;
  };
}
function FpSqrt(P) {
  if (P % _4n === _3n)
    return sqrt3mod4;
  if (P % _8n === _5n)
    return sqrt5mod8;
  if (P % _16n === _9n)
    return sqrt9mod16(P);
  return tonelliShanks(P);
}
var FIELD_FIELDS = [
  "create",
  "isValid",
  "is0",
  "neg",
  "inv",
  "sqrt",
  "sqr",
  "eql",
  "add",
  "sub",
  "mul",
  "pow",
  "div",
  "addN",
  "subN",
  "mulN",
  "sqrN"
];
function validateField(field) {
  const initial = {
    ORDER: "bigint",
    BYTES: "number",
    BITS: "number"
  };
  const opts = FIELD_FIELDS.reduce((map, val) => {
    map[val] = "function";
    return map;
  }, initial);
  validateObject(field, opts);
  return field;
}
function FpPow(Fp, num, power) {
  if (power < _0n2)
    throw new Error("invalid exponent, negatives unsupported");
  if (power === _0n2)
    return Fp.ONE;
  if (power === _1n2)
    return num;
  let p = Fp.ONE;
  let d = num;
  while (power > _0n2) {
    if (power & _1n2)
      p = Fp.mul(p, d);
    d = Fp.sqr(d);
    power >>= _1n2;
  }
  return p;
}
function FpInvertBatch(Fp, nums, passZero = false) {
  const inverted = new Array(nums.length).fill(passZero ? Fp.ZERO : undefined);
  const multipliedAcc = nums.reduce((acc, num, i) => {
    if (Fp.is0(num))
      return acc;
    inverted[i] = acc;
    return Fp.mul(acc, num);
  }, Fp.ONE);
  const invertedAcc = Fp.inv(multipliedAcc);
  nums.reduceRight((acc, num, i) => {
    if (Fp.is0(num))
      return acc;
    inverted[i] = Fp.mul(acc, inverted[i]);
    return Fp.mul(acc, num);
  }, invertedAcc);
  return inverted;
}
function FpLegendre(Fp, n) {
  const p1mod2 = (Fp.ORDER - _1n2) / _2n;
  const powered = Fp.pow(n, p1mod2);
  const yes = Fp.eql(powered, Fp.ONE);
  const zero = Fp.eql(powered, Fp.ZERO);
  const no = Fp.eql(powered, Fp.neg(Fp.ONE));
  if (!yes && !zero && !no)
    throw new Error("invalid Legendre symbol result");
  return yes ? 1 : zero ? 0 : -1;
}
function nLength(n, nBitLength) {
  if (nBitLength !== undefined)
    anumber(nBitLength);
  const _nBitLength = nBitLength !== undefined ? nBitLength : n.toString(2).length;
  const nByteLength = Math.ceil(_nBitLength / 8);
  return { nBitLength: _nBitLength, nByteLength };
}

class _Field {
  ORDER;
  BITS;
  BYTES;
  isLE;
  ZERO = _0n2;
  ONE = _1n2;
  _lengths;
  _sqrt;
  _mod;
  constructor(ORDER, opts = {}) {
    if (ORDER <= _0n2)
      throw new Error("invalid field: expected ORDER > 0, got " + ORDER);
    let _nbitLength = undefined;
    this.isLE = false;
    if (opts != null && typeof opts === "object") {
      if (typeof opts.BITS === "number")
        _nbitLength = opts.BITS;
      if (typeof opts.sqrt === "function")
        this.sqrt = opts.sqrt;
      if (typeof opts.isLE === "boolean")
        this.isLE = opts.isLE;
      if (opts.allowedLengths)
        this._lengths = opts.allowedLengths?.slice();
      if (typeof opts.modFromBytes === "boolean")
        this._mod = opts.modFromBytes;
    }
    const { nBitLength, nByteLength } = nLength(ORDER, _nbitLength);
    if (nByteLength > 2048)
      throw new Error("invalid field: expected ORDER of <= 2048 bytes");
    this.ORDER = ORDER;
    this.BITS = nBitLength;
    this.BYTES = nByteLength;
    this._sqrt = undefined;
    Object.preventExtensions(this);
  }
  create(num) {
    return mod(num, this.ORDER);
  }
  isValid(num) {
    if (typeof num !== "bigint")
      throw new Error("invalid field element: expected bigint, got " + typeof num);
    return _0n2 <= num && num < this.ORDER;
  }
  is0(num) {
    return num === _0n2;
  }
  isValidNot0(num) {
    return !this.is0(num) && this.isValid(num);
  }
  isOdd(num) {
    return (num & _1n2) === _1n2;
  }
  neg(num) {
    return mod(-num, this.ORDER);
  }
  eql(lhs, rhs) {
    return lhs === rhs;
  }
  sqr(num) {
    return mod(num * num, this.ORDER);
  }
  add(lhs, rhs) {
    return mod(lhs + rhs, this.ORDER);
  }
  sub(lhs, rhs) {
    return mod(lhs - rhs, this.ORDER);
  }
  mul(lhs, rhs) {
    return mod(lhs * rhs, this.ORDER);
  }
  pow(num, power) {
    return FpPow(this, num, power);
  }
  div(lhs, rhs) {
    return mod(lhs * invert(rhs, this.ORDER), this.ORDER);
  }
  sqrN(num) {
    return num * num;
  }
  addN(lhs, rhs) {
    return lhs + rhs;
  }
  subN(lhs, rhs) {
    return lhs - rhs;
  }
  mulN(lhs, rhs) {
    return lhs * rhs;
  }
  inv(num) {
    return invert(num, this.ORDER);
  }
  sqrt(num) {
    if (!this._sqrt)
      this._sqrt = FpSqrt(this.ORDER);
    return this._sqrt(this, num);
  }
  toBytes(num) {
    return this.isLE ? numberToBytesLE(num, this.BYTES) : numberToBytesBE(num, this.BYTES);
  }
  fromBytes(bytes, skipValidation = false) {
    abytes(bytes);
    const { _lengths: allowedLengths, BYTES, isLE, ORDER, _mod: modFromBytes } = this;
    if (allowedLengths) {
      if (!allowedLengths.includes(bytes.length) || bytes.length > BYTES) {
        throw new Error("Field.fromBytes: expected " + allowedLengths + " bytes, got " + bytes.length);
      }
      const padded = new Uint8Array(BYTES);
      padded.set(bytes, isLE ? 0 : padded.length - bytes.length);
      bytes = padded;
    }
    if (bytes.length !== BYTES)
      throw new Error("Field.fromBytes: expected " + BYTES + " bytes, got " + bytes.length);
    let scalar = isLE ? bytesToNumberLE(bytes) : bytesToNumberBE(bytes);
    if (modFromBytes)
      scalar = mod(scalar, ORDER);
    if (!skipValidation) {
      if (!this.isValid(scalar))
        throw new Error("invalid field element: outside of range 0..ORDER");
    }
    return scalar;
  }
  invertBatch(lst) {
    return FpInvertBatch(this, lst);
  }
  cmov(a, b, condition) {
    return condition ? b : a;
  }
}
function Field(ORDER, opts = {}) {
  return new _Field(ORDER, opts);
}
function getFieldBytesLength(fieldOrder) {
  if (typeof fieldOrder !== "bigint")
    throw new Error("field order must be bigint");
  const bitLength = fieldOrder.toString(2).length;
  return Math.ceil(bitLength / 8);
}
function getMinHashLength(fieldOrder) {
  const length = getFieldBytesLength(fieldOrder);
  return length + Math.ceil(length / 2);
}
function mapHashToField(key, fieldOrder, isLE = false) {
  abytes(key);
  const len = key.length;
  const fieldLen = getFieldBytesLength(fieldOrder);
  const minLen = getMinHashLength(fieldOrder);
  if (len < 16 || len < minLen || len > 1024)
    throw new Error("expected " + minLen + "-1024 bytes of input, got " + len);
  const num = isLE ? bytesToNumberLE(key) : bytesToNumberBE(key);
  const reduced = mod(num, fieldOrder - _1n2) + _1n2;
  return isLE ? numberToBytesLE(reduced, fieldLen) : numberToBytesBE(reduced, fieldLen);
}

// node_modules/nostr-tools/node_modules/@noble/curves/abstract/curve.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var _0n3 = /* @__PURE__ */ BigInt(0);
var _1n3 = /* @__PURE__ */ BigInt(1);
function negateCt(condition, item) {
  const neg = item.negate();
  return condition ? neg : item;
}
function normalizeZ(c, points) {
  const invertedZs = FpInvertBatch(c.Fp, points.map((p) => p.Z));
  return points.map((p, i) => c.fromAffine(p.toAffine(invertedZs[i])));
}
function validateW(W, bits) {
  if (!Number.isSafeInteger(W) || W <= 0 || W > bits)
    throw new Error("invalid window size, expected [1.." + bits + "], got W=" + W);
}
function calcWOpts(W, scalarBits) {
  validateW(W, scalarBits);
  const windows = Math.ceil(scalarBits / W) + 1;
  const windowSize = 2 ** (W - 1);
  const maxNumber = 2 ** W;
  const mask = bitMask(W);
  const shiftBy = BigInt(W);
  return { windows, windowSize, mask, maxNumber, shiftBy };
}
function calcOffsets(n, window2, wOpts) {
  const { windowSize, mask, maxNumber, shiftBy } = wOpts;
  let wbits = Number(n & mask);
  let nextN = n >> shiftBy;
  if (wbits > windowSize) {
    wbits -= maxNumber;
    nextN += _1n3;
  }
  const offsetStart = window2 * windowSize;
  const offset = offsetStart + Math.abs(wbits) - 1;
  const isZero = wbits === 0;
  const isNeg = wbits < 0;
  const isNegF = window2 % 2 !== 0;
  const offsetF = offsetStart;
  return { nextN, offset, isZero, isNeg, isNegF, offsetF };
}
var pointPrecomputes = new WeakMap;
var pointWindowSizes = new WeakMap;
function getW(P) {
  return pointWindowSizes.get(P) || 1;
}
function assert0(n) {
  if (n !== _0n3)
    throw new Error("invalid wNAF");
}

class wNAF {
  BASE;
  ZERO;
  Fn;
  bits;
  constructor(Point, bits) {
    this.BASE = Point.BASE;
    this.ZERO = Point.ZERO;
    this.Fn = Point.Fn;
    this.bits = bits;
  }
  _unsafeLadder(elm, n, p = this.ZERO) {
    let d = elm;
    while (n > _0n3) {
      if (n & _1n3)
        p = p.add(d);
      d = d.double();
      n >>= _1n3;
    }
    return p;
  }
  precomputeWindow(point, W) {
    const { windows, windowSize } = calcWOpts(W, this.bits);
    const points = [];
    let p = point;
    let base = p;
    for (let window2 = 0;window2 < windows; window2++) {
      base = p;
      points.push(base);
      for (let i = 1;i < windowSize; i++) {
        base = base.add(p);
        points.push(base);
      }
      p = base.double();
    }
    return points;
  }
  wNAF(W, precomputes, n) {
    if (!this.Fn.isValid(n))
      throw new Error("invalid scalar");
    let p = this.ZERO;
    let f = this.BASE;
    const wo = calcWOpts(W, this.bits);
    for (let window2 = 0;window2 < wo.windows; window2++) {
      const { nextN, offset, isZero, isNeg, isNegF, offsetF } = calcOffsets(n, window2, wo);
      n = nextN;
      if (isZero) {
        f = f.add(negateCt(isNegF, precomputes[offsetF]));
      } else {
        p = p.add(negateCt(isNeg, precomputes[offset]));
      }
    }
    assert0(n);
    return { p, f };
  }
  wNAFUnsafe(W, precomputes, n, acc = this.ZERO) {
    const wo = calcWOpts(W, this.bits);
    for (let window2 = 0;window2 < wo.windows; window2++) {
      if (n === _0n3)
        break;
      const { nextN, offset, isZero, isNeg } = calcOffsets(n, window2, wo);
      n = nextN;
      if (isZero) {
        continue;
      } else {
        const item = precomputes[offset];
        acc = acc.add(isNeg ? item.negate() : item);
      }
    }
    assert0(n);
    return acc;
  }
  getPrecomputes(W, point, transform) {
    let comp = pointPrecomputes.get(point);
    if (!comp) {
      comp = this.precomputeWindow(point, W);
      if (W !== 1) {
        if (typeof transform === "function")
          comp = transform(comp);
        pointPrecomputes.set(point, comp);
      }
    }
    return comp;
  }
  cached(point, scalar, transform) {
    const W = getW(point);
    return this.wNAF(W, this.getPrecomputes(W, point, transform), scalar);
  }
  unsafe(point, scalar, transform, prev) {
    const W = getW(point);
    if (W === 1)
      return this._unsafeLadder(point, scalar, prev);
    return this.wNAFUnsafe(W, this.getPrecomputes(W, point, transform), scalar, prev);
  }
  createCache(P, W) {
    validateW(W, this.bits);
    pointWindowSizes.set(P, W);
    pointPrecomputes.delete(P);
  }
  hasCache(elm) {
    return getW(elm) !== 1;
  }
}
function mulEndoUnsafe(Point, point, k1, k2) {
  let acc = point;
  let p1 = Point.ZERO;
  let p2 = Point.ZERO;
  while (k1 > _0n3 || k2 > _0n3) {
    if (k1 & _1n3)
      p1 = p1.add(acc);
    if (k2 & _1n3)
      p2 = p2.add(acc);
    acc = acc.double();
    k1 >>= _1n3;
    k2 >>= _1n3;
  }
  return { p1, p2 };
}
function createField(order, field, isLE) {
  if (field) {
    if (field.ORDER !== order)
      throw new Error("Field.ORDER must match order: Fp == p, Fn == n");
    validateField(field);
    return field;
  } else {
    return Field(order, { isLE });
  }
}
function createCurveFields(type, CURVE, curveOpts = {}, FpFnLE) {
  if (FpFnLE === undefined)
    FpFnLE = type === "edwards";
  if (!CURVE || typeof CURVE !== "object")
    throw new Error(`expected valid ${type} CURVE object`);
  for (const p of ["p", "n", "h"]) {
    const val = CURVE[p];
    if (!(typeof val === "bigint" && val > _0n3))
      throw new Error(`CURVE.${p} must be positive bigint`);
  }
  const Fp = createField(CURVE.p, curveOpts.Fp, FpFnLE);
  const Fn = createField(CURVE.n, curveOpts.Fn, FpFnLE);
  const _b = type === "weierstrass" ? "b" : "d";
  const params = ["Gx", "Gy", "a", _b];
  for (const p of params) {
    if (!Fp.isValid(CURVE[p]))
      throw new Error(`CURVE.${p} must be valid field element of CURVE.Fp`);
  }
  CURVE = Object.freeze(Object.assign({}, CURVE));
  return { CURVE, Fp, Fn };
}
function createKeygen(randomSecretKey, getPublicKey) {
  return function keygen(seed) {
    const secretKey = randomSecretKey(seed);
    return { secretKey, publicKey: getPublicKey(secretKey) };
  };
}

// node_modules/nostr-tools/node_modules/@noble/curves/abstract/weierstrass.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var divNearest = (num, den) => (num + (num >= 0 ? den : -den) / _2n2) / den;
function _splitEndoScalar(k, basis, n) {
  const [[a1, b1], [a2, b2]] = basis;
  const c1 = divNearest(b2 * k, n);
  const c2 = divNearest(-b1 * k, n);
  let k1 = k - c1 * a1 - c2 * a2;
  let k2 = -c1 * b1 - c2 * b2;
  const k1neg = k1 < _0n4;
  const k2neg = k2 < _0n4;
  if (k1neg)
    k1 = -k1;
  if (k2neg)
    k2 = -k2;
  const MAX_NUM = bitMask(Math.ceil(bitLen(n) / 2)) + _1n4;
  if (k1 < _0n4 || k1 >= MAX_NUM || k2 < _0n4 || k2 >= MAX_NUM) {
    throw new Error("splitScalar (endomorphism): failed, k=" + k);
  }
  return { k1neg, k1, k2neg, k2 };
}
var _0n4 = BigInt(0);
var _1n4 = BigInt(1);
var _2n2 = BigInt(2);
var _3n2 = BigInt(3);
var _4n2 = BigInt(4);
function weierstrass(params, extraOpts = {}) {
  const validated = createCurveFields("weierstrass", params, extraOpts);
  const { Fp, Fn } = validated;
  let CURVE = validated.CURVE;
  const { h: cofactor, n: CURVE_ORDER } = CURVE;
  validateObject(extraOpts, {}, {
    allowInfinityPoint: "boolean",
    clearCofactor: "function",
    isTorsionFree: "function",
    fromBytes: "function",
    toBytes: "function",
    endo: "object"
  });
  const { endo } = extraOpts;
  if (endo) {
    if (!Fp.is0(CURVE.a) || typeof endo.beta !== "bigint" || !Array.isArray(endo.basises)) {
      throw new Error('invalid endo: expected "beta": bigint and "basises": array');
    }
  }
  const lengths = getWLengths(Fp, Fn);
  function assertCompressionIsSupported() {
    if (!Fp.isOdd)
      throw new Error("compression is not supported: Field does not have .isOdd()");
  }
  function pointToBytes(_c, point, isCompressed) {
    const { x, y } = point.toAffine();
    const bx = Fp.toBytes(x);
    abool(isCompressed, "isCompressed");
    if (isCompressed) {
      assertCompressionIsSupported();
      const hasEvenY = !Fp.isOdd(y);
      return concatBytes(pprefix(hasEvenY), bx);
    } else {
      return concatBytes(Uint8Array.of(4), bx, Fp.toBytes(y));
    }
  }
  function pointFromBytes(bytes) {
    abytes(bytes, undefined, "Point");
    const { publicKey: comp, publicKeyUncompressed: uncomp } = lengths;
    const length = bytes.length;
    const head = bytes[0];
    const tail = bytes.subarray(1);
    if (length === comp && (head === 2 || head === 3)) {
      const x = Fp.fromBytes(tail);
      if (!Fp.isValid(x))
        throw new Error("bad point: is not on curve, wrong x");
      const y2 = weierstrassEquation(x);
      let y;
      try {
        y = Fp.sqrt(y2);
      } catch (sqrtError) {
        const err = sqrtError instanceof Error ? ": " + sqrtError.message : "";
        throw new Error("bad point: is not on curve, sqrt error" + err);
      }
      assertCompressionIsSupported();
      const evenY = Fp.isOdd(y);
      const evenH = (head & 1) === 1;
      if (evenH !== evenY)
        y = Fp.neg(y);
      return { x, y };
    } else if (length === uncomp && head === 4) {
      const L = Fp.BYTES;
      const x = Fp.fromBytes(tail.subarray(0, L));
      const y = Fp.fromBytes(tail.subarray(L, L * 2));
      if (!isValidXY(x, y))
        throw new Error("bad point: is not on curve");
      return { x, y };
    } else {
      throw new Error(`bad point: got length ${length}, expected compressed=${comp} or uncompressed=${uncomp}`);
    }
  }
  const encodePoint = extraOpts.toBytes || pointToBytes;
  const decodePoint = extraOpts.fromBytes || pointFromBytes;
  function weierstrassEquation(x) {
    const x2 = Fp.sqr(x);
    const x3 = Fp.mul(x2, x);
    return Fp.add(Fp.add(x3, Fp.mul(x, CURVE.a)), CURVE.b);
  }
  function isValidXY(x, y) {
    const left = Fp.sqr(y);
    const right = weierstrassEquation(x);
    return Fp.eql(left, right);
  }
  if (!isValidXY(CURVE.Gx, CURVE.Gy))
    throw new Error("bad curve params: generator point");
  const _4a3 = Fp.mul(Fp.pow(CURVE.a, _3n2), _4n2);
  const _27b2 = Fp.mul(Fp.sqr(CURVE.b), BigInt(27));
  if (Fp.is0(Fp.add(_4a3, _27b2)))
    throw new Error("bad curve params: a or b");
  function acoord(title, n, banZero = false) {
    if (!Fp.isValid(n) || banZero && Fp.is0(n))
      throw new Error(`bad point coordinate ${title}`);
    return n;
  }
  function aprjpoint(other) {
    if (!(other instanceof Point))
      throw new Error("Weierstrass Point expected");
  }
  function splitEndoScalarN(k) {
    if (!endo || !endo.basises)
      throw new Error("no endo");
    return _splitEndoScalar(k, endo.basises, Fn.ORDER);
  }
  const toAffineMemo = memoized((p, iz) => {
    const { X, Y, Z } = p;
    if (Fp.eql(Z, Fp.ONE))
      return { x: X, y: Y };
    const is0 = p.is0();
    if (iz == null)
      iz = is0 ? Fp.ONE : Fp.inv(Z);
    const x = Fp.mul(X, iz);
    const y = Fp.mul(Y, iz);
    const zz = Fp.mul(Z, iz);
    if (is0)
      return { x: Fp.ZERO, y: Fp.ZERO };
    if (!Fp.eql(zz, Fp.ONE))
      throw new Error("invZ was invalid");
    return { x, y };
  });
  const assertValidMemo = memoized((p) => {
    if (p.is0()) {
      if (extraOpts.allowInfinityPoint && !Fp.is0(p.Y))
        return;
      throw new Error("bad point: ZERO");
    }
    const { x, y } = p.toAffine();
    if (!Fp.isValid(x) || !Fp.isValid(y))
      throw new Error("bad point: x or y not field elements");
    if (!isValidXY(x, y))
      throw new Error("bad point: equation left != right");
    if (!p.isTorsionFree())
      throw new Error("bad point: not in prime-order subgroup");
    return true;
  });
  function finishEndo(endoBeta, k1p, k2p, k1neg, k2neg) {
    k2p = new Point(Fp.mul(k2p.X, endoBeta), k2p.Y, k2p.Z);
    k1p = negateCt(k1neg, k1p);
    k2p = negateCt(k2neg, k2p);
    return k1p.add(k2p);
  }

  class Point {
    static BASE = new Point(CURVE.Gx, CURVE.Gy, Fp.ONE);
    static ZERO = new Point(Fp.ZERO, Fp.ONE, Fp.ZERO);
    static Fp = Fp;
    static Fn = Fn;
    X;
    Y;
    Z;
    constructor(X, Y, Z) {
      this.X = acoord("x", X);
      this.Y = acoord("y", Y, true);
      this.Z = acoord("z", Z);
      Object.freeze(this);
    }
    static CURVE() {
      return CURVE;
    }
    static fromAffine(p) {
      const { x, y } = p || {};
      if (!p || !Fp.isValid(x) || !Fp.isValid(y))
        throw new Error("invalid affine point");
      if (p instanceof Point)
        throw new Error("projective point not allowed");
      if (Fp.is0(x) && Fp.is0(y))
        return Point.ZERO;
      return new Point(x, y, Fp.ONE);
    }
    static fromBytes(bytes) {
      const P = Point.fromAffine(decodePoint(abytes(bytes, undefined, "point")));
      P.assertValidity();
      return P;
    }
    static fromHex(hex) {
      return Point.fromBytes(hexToBytes(hex));
    }
    get x() {
      return this.toAffine().x;
    }
    get y() {
      return this.toAffine().y;
    }
    precompute(windowSize = 8, isLazy = true) {
      wnaf.createCache(this, windowSize);
      if (!isLazy)
        this.multiply(_3n2);
      return this;
    }
    assertValidity() {
      assertValidMemo(this);
    }
    hasEvenY() {
      const { y } = this.toAffine();
      if (!Fp.isOdd)
        throw new Error("Field doesn't support isOdd");
      return !Fp.isOdd(y);
    }
    equals(other) {
      aprjpoint(other);
      const { X: X1, Y: Y1, Z: Z1 } = this;
      const { X: X2, Y: Y2, Z: Z2 } = other;
      const U1 = Fp.eql(Fp.mul(X1, Z2), Fp.mul(X2, Z1));
      const U2 = Fp.eql(Fp.mul(Y1, Z2), Fp.mul(Y2, Z1));
      return U1 && U2;
    }
    negate() {
      return new Point(this.X, Fp.neg(this.Y), this.Z);
    }
    double() {
      const { a, b } = CURVE;
      const b3 = Fp.mul(b, _3n2);
      const { X: X1, Y: Y1, Z: Z1 } = this;
      let { ZERO: X3, ZERO: Y3, ZERO: Z3 } = Fp;
      let t0 = Fp.mul(X1, X1);
      let t1 = Fp.mul(Y1, Y1);
      let t2 = Fp.mul(Z1, Z1);
      let t3 = Fp.mul(X1, Y1);
      t3 = Fp.add(t3, t3);
      Z3 = Fp.mul(X1, Z1);
      Z3 = Fp.add(Z3, Z3);
      X3 = Fp.mul(a, Z3);
      Y3 = Fp.mul(b3, t2);
      Y3 = Fp.add(X3, Y3);
      X3 = Fp.sub(t1, Y3);
      Y3 = Fp.add(t1, Y3);
      Y3 = Fp.mul(X3, Y3);
      X3 = Fp.mul(t3, X3);
      Z3 = Fp.mul(b3, Z3);
      t2 = Fp.mul(a, t2);
      t3 = Fp.sub(t0, t2);
      t3 = Fp.mul(a, t3);
      t3 = Fp.add(t3, Z3);
      Z3 = Fp.add(t0, t0);
      t0 = Fp.add(Z3, t0);
      t0 = Fp.add(t0, t2);
      t0 = Fp.mul(t0, t3);
      Y3 = Fp.add(Y3, t0);
      t2 = Fp.mul(Y1, Z1);
      t2 = Fp.add(t2, t2);
      t0 = Fp.mul(t2, t3);
      X3 = Fp.sub(X3, t0);
      Z3 = Fp.mul(t2, t1);
      Z3 = Fp.add(Z3, Z3);
      Z3 = Fp.add(Z3, Z3);
      return new Point(X3, Y3, Z3);
    }
    add(other) {
      aprjpoint(other);
      const { X: X1, Y: Y1, Z: Z1 } = this;
      const { X: X2, Y: Y2, Z: Z2 } = other;
      let { ZERO: X3, ZERO: Y3, ZERO: Z3 } = Fp;
      const a = CURVE.a;
      const b3 = Fp.mul(CURVE.b, _3n2);
      let t0 = Fp.mul(X1, X2);
      let t1 = Fp.mul(Y1, Y2);
      let t2 = Fp.mul(Z1, Z2);
      let t3 = Fp.add(X1, Y1);
      let t4 = Fp.add(X2, Y2);
      t3 = Fp.mul(t3, t4);
      t4 = Fp.add(t0, t1);
      t3 = Fp.sub(t3, t4);
      t4 = Fp.add(X1, Z1);
      let t5 = Fp.add(X2, Z2);
      t4 = Fp.mul(t4, t5);
      t5 = Fp.add(t0, t2);
      t4 = Fp.sub(t4, t5);
      t5 = Fp.add(Y1, Z1);
      X3 = Fp.add(Y2, Z2);
      t5 = Fp.mul(t5, X3);
      X3 = Fp.add(t1, t2);
      t5 = Fp.sub(t5, X3);
      Z3 = Fp.mul(a, t4);
      X3 = Fp.mul(b3, t2);
      Z3 = Fp.add(X3, Z3);
      X3 = Fp.sub(t1, Z3);
      Z3 = Fp.add(t1, Z3);
      Y3 = Fp.mul(X3, Z3);
      t1 = Fp.add(t0, t0);
      t1 = Fp.add(t1, t0);
      t2 = Fp.mul(a, t2);
      t4 = Fp.mul(b3, t4);
      t1 = Fp.add(t1, t2);
      t2 = Fp.sub(t0, t2);
      t2 = Fp.mul(a, t2);
      t4 = Fp.add(t4, t2);
      t0 = Fp.mul(t1, t4);
      Y3 = Fp.add(Y3, t0);
      t0 = Fp.mul(t5, t4);
      X3 = Fp.mul(t3, X3);
      X3 = Fp.sub(X3, t0);
      t0 = Fp.mul(t3, t1);
      Z3 = Fp.mul(t5, Z3);
      Z3 = Fp.add(Z3, t0);
      return new Point(X3, Y3, Z3);
    }
    subtract(other) {
      return this.add(other.negate());
    }
    is0() {
      return this.equals(Point.ZERO);
    }
    multiply(scalar) {
      const { endo } = extraOpts;
      if (!Fn.isValidNot0(scalar))
        throw new Error("invalid scalar: out of range");
      let point, fake;
      const mul = (n) => wnaf.cached(this, n, (p) => normalizeZ(Point, p));
      if (endo) {
        const { k1neg, k1, k2neg, k2 } = splitEndoScalarN(scalar);
        const { p: k1p, f: k1f } = mul(k1);
        const { p: k2p, f: k2f } = mul(k2);
        fake = k1f.add(k2f);
        point = finishEndo(endo.beta, k1p, k2p, k1neg, k2neg);
      } else {
        const { p, f } = mul(scalar);
        point = p;
        fake = f;
      }
      return normalizeZ(Point, [point, fake])[0];
    }
    multiplyUnsafe(sc) {
      const { endo } = extraOpts;
      const p = this;
      if (!Fn.isValid(sc))
        throw new Error("invalid scalar: out of range");
      if (sc === _0n4 || p.is0())
        return Point.ZERO;
      if (sc === _1n4)
        return p;
      if (wnaf.hasCache(this))
        return this.multiply(sc);
      if (endo) {
        const { k1neg, k1, k2neg, k2 } = splitEndoScalarN(sc);
        const { p1, p2 } = mulEndoUnsafe(Point, p, k1, k2);
        return finishEndo(endo.beta, p1, p2, k1neg, k2neg);
      } else {
        return wnaf.unsafe(p, sc);
      }
    }
    toAffine(invertedZ) {
      return toAffineMemo(this, invertedZ);
    }
    isTorsionFree() {
      const { isTorsionFree } = extraOpts;
      if (cofactor === _1n4)
        return true;
      if (isTorsionFree)
        return isTorsionFree(Point, this);
      return wnaf.unsafe(this, CURVE_ORDER).is0();
    }
    clearCofactor() {
      const { clearCofactor } = extraOpts;
      if (cofactor === _1n4)
        return this;
      if (clearCofactor)
        return clearCofactor(Point, this);
      return this.multiplyUnsafe(cofactor);
    }
    isSmallOrder() {
      return this.multiplyUnsafe(cofactor).is0();
    }
    toBytes(isCompressed = true) {
      abool(isCompressed, "isCompressed");
      this.assertValidity();
      return encodePoint(Point, this, isCompressed);
    }
    toHex(isCompressed = true) {
      return bytesToHex(this.toBytes(isCompressed));
    }
    toString() {
      return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
    }
  }
  const bits = Fn.BITS;
  const wnaf = new wNAF(Point, extraOpts.endo ? Math.ceil(bits / 2) : bits);
  Point.BASE.precompute(8);
  return Point;
}
function pprefix(hasEvenY) {
  return Uint8Array.of(hasEvenY ? 2 : 3);
}
function getWLengths(Fp, Fn) {
  return {
    secretKey: Fn.BYTES,
    publicKey: 1 + Fp.BYTES,
    publicKeyUncompressed: 1 + 2 * Fp.BYTES,
    publicKeyHasPrefix: true,
    signature: 2 * Fn.BYTES
  };
}

// node_modules/nostr-tools/node_modules/@noble/curves/secp256k1.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
var secp256k1_CURVE = {
  p: BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f"),
  n: BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141"),
  h: BigInt(1),
  a: BigInt(0),
  b: BigInt(7),
  Gx: BigInt("0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798"),
  Gy: BigInt("0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8")
};
var secp256k1_ENDO = {
  beta: BigInt("0x7ae96a2b657c07106e64479eac3434e99cf0497512f58995c1396c28719501ee"),
  basises: [
    [BigInt("0x3086d221a7d46bcde86c90e49284eb15"), -BigInt("0xe4437ed6010e88286f547fa90abfe4c3")],
    [BigInt("0x114ca50f7a8e2f3f657c1108d9d44cfd8"), BigInt("0x3086d221a7d46bcde86c90e49284eb15")]
  ]
};
var _0n5 = /* @__PURE__ */ BigInt(0);
var _2n3 = /* @__PURE__ */ BigInt(2);
function sqrtMod(y) {
  const P = secp256k1_CURVE.p;
  const _3n = BigInt(3), _6n = BigInt(6), _11n = BigInt(11), _22n = BigInt(22);
  const _23n = BigInt(23), _44n = BigInt(44), _88n = BigInt(88);
  const b2 = y * y * y % P;
  const b3 = b2 * b2 * y % P;
  const b6 = pow2(b3, _3n, P) * b3 % P;
  const b9 = pow2(b6, _3n, P) * b3 % P;
  const b11 = pow2(b9, _2n3, P) * b2 % P;
  const b22 = pow2(b11, _11n, P) * b11 % P;
  const b44 = pow2(b22, _22n, P) * b22 % P;
  const b88 = pow2(b44, _44n, P) * b44 % P;
  const b176 = pow2(b88, _88n, P) * b88 % P;
  const b220 = pow2(b176, _44n, P) * b44 % P;
  const b223 = pow2(b220, _3n, P) * b3 % P;
  const t1 = pow2(b223, _23n, P) * b22 % P;
  const t2 = pow2(t1, _6n, P) * b2 % P;
  const root = pow2(t2, _2n3, P);
  if (!Fpk1.eql(Fpk1.sqr(root), y))
    throw new Error("Cannot find square root");
  return root;
}
var Fpk1 = Field(secp256k1_CURVE.p, { sqrt: sqrtMod });
var Pointk1 = /* @__PURE__ */ weierstrass(secp256k1_CURVE, {
  Fp: Fpk1,
  endo: secp256k1_ENDO
});
var TAGGED_HASH_PREFIXES = {};
function taggedHash(tag, ...messages) {
  let tagP = TAGGED_HASH_PREFIXES[tag];
  if (tagP === undefined) {
    const tagH = sha256(asciiToBytes(tag));
    tagP = concatBytes(tagH, tagH);
    TAGGED_HASH_PREFIXES[tag] = tagP;
  }
  return sha256(concatBytes(tagP, ...messages));
}
var pointToBytes = (point) => point.toBytes(true).slice(1);
var hasEven = (y) => y % _2n3 === _0n5;
function schnorrGetExtPubKey(priv) {
  const { Fn, BASE } = Pointk1;
  const d_ = Fn.fromBytes(priv);
  const p = BASE.multiply(d_);
  const scalar = hasEven(p.y) ? d_ : Fn.neg(d_);
  return { scalar, bytes: pointToBytes(p) };
}
function lift_x(x) {
  const Fp = Fpk1;
  if (!Fp.isValidNot0(x))
    throw new Error("invalid x: Fail if x ≥ p");
  const xx = Fp.create(x * x);
  const c = Fp.create(xx * x + BigInt(7));
  let y = Fp.sqrt(c);
  if (!hasEven(y))
    y = Fp.neg(y);
  const p = Pointk1.fromAffine({ x, y });
  p.assertValidity();
  return p;
}
var num = bytesToNumberBE;
function challenge(...args) {
  return Pointk1.Fn.create(num(taggedHash("BIP0340/challenge", ...args)));
}
function schnorrGetPublicKey(secretKey) {
  return schnorrGetExtPubKey(secretKey).bytes;
}
function schnorrSign(message, secretKey, auxRand = randomBytes(32)) {
  const { Fn } = Pointk1;
  const m = abytes(message, undefined, "message");
  const { bytes: px, scalar: d } = schnorrGetExtPubKey(secretKey);
  const a = abytes(auxRand, 32, "auxRand");
  const t = Fn.toBytes(d ^ num(taggedHash("BIP0340/aux", a)));
  const rand = taggedHash("BIP0340/nonce", t, px, m);
  const { bytes: rx, scalar: k } = schnorrGetExtPubKey(rand);
  const e = challenge(rx, px, m);
  const sig = new Uint8Array(64);
  sig.set(rx, 0);
  sig.set(Fn.toBytes(Fn.create(k + e * d)), 32);
  if (!schnorrVerify(sig, m, px))
    throw new Error("sign: Invalid signature produced");
  return sig;
}
function schnorrVerify(signature, message, publicKey) {
  const { Fp, Fn, BASE } = Pointk1;
  const sig = abytes(signature, 64, "signature");
  const m = abytes(message, undefined, "message");
  const pub = abytes(publicKey, 32, "publicKey");
  try {
    const P = lift_x(num(pub));
    const r = num(sig.subarray(0, 32));
    if (!Fp.isValidNot0(r))
      return false;
    const s = num(sig.subarray(32, 64));
    if (!Fn.isValidNot0(s))
      return false;
    const e = challenge(Fn.toBytes(r), pointToBytes(P), m);
    const R = BASE.multiplyUnsafe(s).add(P.multiplyUnsafe(Fn.neg(e)));
    const { x, y } = R.toAffine();
    if (R.is0() || !hasEven(y) || x !== r)
      return false;
    return true;
  } catch (error) {
    return false;
  }
}
var schnorr = /* @__PURE__ */ (() => {
  const size = 32;
  const seedLength = 48;
  const randomSecretKey = (seed = randomBytes(seedLength)) => {
    return mapHashToField(seed, secp256k1_CURVE.n);
  };
  return {
    keygen: createKeygen(randomSecretKey, schnorrGetPublicKey),
    getPublicKey: schnorrGetPublicKey,
    sign: schnorrSign,
    verify: schnorrVerify,
    Point: Pointk1,
    utils: {
      randomSecretKey,
      taggedHash,
      lift_x,
      pointToBytes
    },
    lengths: {
      secretKey: size,
      publicKey: size,
      publicKeyHasPrefix: false,
      signature: size * 2,
      seed: seedLength
    }
  };
})();

// node_modules/nostr-tools/lib/esm/pure.js
var utf8Decoder2 = new TextDecoder("utf-8");
var utf8Encoder2 = new TextEncoder;
function isHex32(input) {
  if (input.length !== 64)
    return false;
  for (let i2 = 0;i2 < 64; i2++) {
    let cc = input.charCodeAt(i2);
    if (isNaN(cc) || cc < 48 || cc > 102 || cc > 57 && cc < 97) {
      return false;
    }
  }
  return true;
}
var verifiedSymbol2 = Symbol("verified");
var isRecord = (obj) => obj instanceof Object;
function validateEvent(event) {
  if (!isRecord(event))
    return false;
  if (typeof event.kind !== "number")
    return false;
  if (typeof event.content !== "string")
    return false;
  if (typeof event.created_at !== "number")
    return false;
  if (typeof event.pubkey !== "string")
    return false;
  if (!isHex32(event.pubkey))
    return false;
  if (!Array.isArray(event.tags))
    return false;
  for (let i2 = 0;i2 < event.tags.length; i2++) {
    let tag = event.tags[i2];
    if (!Array.isArray(tag))
      return false;
    for (let j = 0;j < tag.length; j++) {
      if (typeof tag[j] !== "string")
        return false;
    }
  }
  return true;
}
var JS = class {
  generateSecretKey() {
    return schnorr.utils.randomSecretKey();
  }
  getPublicKey(secretKey) {
    return bytesToHex(schnorr.getPublicKey(secretKey));
  }
  finalizeEvent(t, secretKey) {
    const event = t;
    event.pubkey = bytesToHex(schnorr.getPublicKey(secretKey));
    event.id = getEventHash(event);
    event.sig = bytesToHex(schnorr.sign(hexToBytes(getEventHash(event)), secretKey));
    event[verifiedSymbol2] = true;
    return event;
  }
  verifyEvent(event) {
    if (typeof event[verifiedSymbol2] === "boolean")
      return event[verifiedSymbol2];
    try {
      const hash = getEventHash(event);
      if (hash !== event.id) {
        event[verifiedSymbol2] = false;
        return false;
      }
      const valid = schnorr.verify(hexToBytes(event.sig), hexToBytes(hash), hexToBytes(event.pubkey));
      event[verifiedSymbol2] = valid;
      return valid;
    } catch (err) {
      event[verifiedSymbol2] = false;
      return false;
    }
  }
};
function serializeEvent(evt) {
  if (!validateEvent(evt))
    throw new Error("can't serialize event with wrong or missing properties");
  return JSON.stringify([0, evt.pubkey, evt.created_at, evt.kind, evt.tags, evt.content]);
}
function getEventHash(event) {
  let eventHash = sha256(utf8Encoder2.encode(serializeEvent(event)));
  return bytesToHex(eventHash);
}
var i = new JS;
var generateSecretKey = i.generateSecretKey;
var getPublicKey = i.getPublicKey;
var finalizeEvent = i.finalizeEvent;
var verifyEvent = i.verifyEvent;
// node_modules/nostr-tools/lib/esm/utils.js
var utf8Decoder3 = new TextDecoder("utf-8");
var utf8Encoder3 = new TextEncoder;
function insertEventIntoDescendingList(sortedArray, event) {
  const [idx, found] = binarySearch(sortedArray, (b) => {
    if (event.id === b.id)
      return 0;
    if (event.created_at === b.created_at)
      return -1;
    return b.created_at - event.created_at;
  });
  if (!found) {
    sortedArray.splice(idx, 0, event);
  }
  return sortedArray;
}
function binarySearch(arr, compare) {
  let start = 0;
  let end = arr.length - 1;
  while (start <= end) {
    const mid = Math.floor((start + end) / 2);
    const cmp = compare(arr[mid]);
    if (cmp === 0) {
      return [mid, true];
    }
    if (cmp < 0) {
      end = mid - 1;
    } else {
      start = mid + 1;
    }
  }
  return [start, false];
}
// node_modules/applesauce-core/dist/helpers/event.js
var EventStoreSymbol = Symbol.for("event-store");
var EventUIDSymbol = Symbol.for("event-uid");
var ReplaceableAddressSymbol = Symbol.for("replaceable-address");
var FromCacheSymbol = Symbol.for("from-cache");
var ReplaceableIdentifierSymbol = Symbol.for("replaceable-identifier");
var EVENT_HEX = /^[0-9a-f]{64}$/;
var SIGNATURE_HEX = /^[0-9a-f]{128}$/;
function hasEventFields(event) {
  return event !== null && typeof event === "object" && typeof event.id === "string" && EVENT_HEX.test(event.id) && typeof event.pubkey === "string" && EVENT_HEX.test(event.pubkey) && typeof event.content === "string" && Array.isArray(event.tags) && event.tags.every((tag) => Array.isArray(tag) && tag.every((value) => typeof value === "string")) && Number.isSafeInteger(event.created_at) && event.created_at > 0 && Number.isInteger(event.kind) && event.kind >= 0 && event.kind <= 65535;
}
function isEvent(event) {
  return hasEventFields(event) && typeof event.sig === "string" && SIGNATURE_HEX.test(event.sig);
}
function isReplaceable(kind) {
  return isReplaceableKind(kind) || isAddressableKind(kind);
}
function getEventUID(event) {
  let uid = Reflect.get(event, EventUIDSymbol);
  if (!uid) {
    if (isReplaceable(event.kind))
      uid = getReplaceableAddress(event) ?? event.id;
    else
      uid = event.id;
    setCachedValue(event, EventUIDSymbol, uid);
  }
  return uid;
}
function getReplaceableAddress(event) {
  if (!isReplaceable(event.kind))
    return null;
  return getOrComputeCachedValue(event, ReplaceableAddressSymbol, () => {
    return createReplaceableAddress(event.kind, event.pubkey, getReplaceableIdentifier(event));
  });
}
function createReplaceableAddress(kind, pubkey, identifier) {
  return kind + ":" + pubkey + ":" + (identifier ?? "");
}
var verifyWrappedEventMethod = verifyEvent;
function verifyWrappedEvent(event) {
  return verifyWrappedEventMethod(event);
}
function markFromCache(event) {
  setCachedValue(event, FromCacheSymbol, true);
}
function isFromCache(event) {
  return Reflect.get(event, FromCacheSymbol) === true;
}
function getParentEventStore(event) {
  return Reflect.get(event, EventStoreSymbol);
}
function getReplaceableIdentifier(event) {
  return getOrComputeCachedValue(event, ReplaceableIdentifierSymbol, () => {
    return event.tags.find((t) => t[0] === "d")?.[1] ?? "";
  });
}
function getTagValue(event, name) {
  return event.tags.find((t) => t[0] === name)?.[1];
}

// node_modules/applesauce-core/dist/helpers/encrypted-content.js
var EncryptedContentSymbol = Symbol.for("encrypted-content");
var EventContentEncryptionMethod = {
  [EncryptedDirectMessage]: "nip04",
  [Seal]: "nip44",
  [GiftWrap]: "nip44"
};
function setEncryptedContentEncryptionMethod(kind, method) {
  EventContentEncryptionMethod[kind] = method;
  return kind;
}
function canHaveEncryptedContent(kind) {
  return EventContentEncryptionMethod[kind] !== undefined;
}
function getEncryptedContent(event) {
  return Reflect.get(event, EncryptedContentSymbol);
}

// node_modules/applesauce-core/dist/helpers/gift-wrap.js
var SealSymbol = Symbol.for("seal");
var RumorSymbol = Symbol.for("rumor");
var GiftWrapSymbol = Symbol.for("gift-wrap");

// node_modules/applesauce-core/dist/helpers/pipeline.js
var PRESERVE_EVENT_SYMBOLS = new Set([EncryptedContentSymbol, GiftWrapSymbol, SealSymbol, RumorSymbol]);

// node_modules/applesauce-core/dist/helpers/time.js
function unixNow() {
  return Math.round(Date.now() / 1000);
}

// node_modules/nanoid/url-alphabet/index.js
var urlAlphabet = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";

// node_modules/nanoid/index.browser.js
var nanoid = (size = 21) => {
  let id = "";
  let bytes = crypto.getRandomValues(new Uint8Array(size |= 0));
  while (size--) {
    id += urlAlphabet[bytes[size] & 63];
  }
  return id;
};

// node_modules/applesauce-core/dist/helpers/tags.js
function isNameValueTag(tag, name) {
  return tag[0] !== undefined && tag[1] !== undefined && (name ? tag[0] === name : true);
}
function isETag(tag) {
  return isNameValueTag(tag, "e");
}
function isPTag(tag) {
  return isNameValueTag(tag, "p");
}
function isRTag(tag) {
  return isNameValueTag(tag, "r");
}
function isATag(tag) {
  return isNameValueTag(tag, "a");
}
var processTags = (tags, ...fns) => {
  return fns.reduce((step, fn) => {
    const next = [];
    for (const value of step) {
      try {
        const result = fn(value);
        if (result === undefined)
          continue;
        next.push(result);
      } catch (error) {}
    }
    return next;
  }, tags);
};

// node_modules/nostr-tools/node_modules/@scure/base/index.js
/*! scure-base - MIT License (c) 2022 Paul Miller (paulmillr.com) */
function isBytes2(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
}
function abytes2(b) {
  if (!isBytes2(b))
    throw new Error("Uint8Array expected");
}
function isArrayOf(isString, arr) {
  if (!Array.isArray(arr))
    return false;
  if (arr.length === 0)
    return true;
  if (isString) {
    return arr.every((item) => typeof item === "string");
  } else {
    return arr.every((item) => Number.isSafeInteger(item));
  }
}
function afn(input) {
  if (typeof input !== "function")
    throw new Error("function expected");
  return true;
}
function astr(label, input) {
  if (typeof input !== "string")
    throw new Error(`${label}: string expected`);
  return true;
}
function anumber2(n) {
  if (!Number.isSafeInteger(n))
    throw new Error(`invalid integer: ${n}`);
}
function aArr(input) {
  if (!Array.isArray(input))
    throw new Error("array expected");
}
function astrArr(label, input) {
  if (!isArrayOf(true, input))
    throw new Error(`${label}: array of strings expected`);
}
function anumArr(label, input) {
  if (!isArrayOf(false, input))
    throw new Error(`${label}: array of numbers expected`);
}
function chain(...args) {
  const id = (a) => a;
  const wrap = (a, b) => (c) => a(b(c));
  const encode = args.map((x) => x.encode).reduceRight(wrap, id);
  const decode = args.map((x) => x.decode).reduce(wrap, id);
  return { encode, decode };
}
function alphabet(letters) {
  const lettersA = typeof letters === "string" ? letters.split("") : letters;
  const len = lettersA.length;
  astrArr("alphabet", lettersA);
  const indexes = new Map(lettersA.map((l, i) => [l, i]));
  return {
    encode: (digits) => {
      aArr(digits);
      return digits.map((i) => {
        if (!Number.isSafeInteger(i) || i < 0 || i >= len)
          throw new Error(`alphabet.encode: digit index outside alphabet "${i}". Allowed: ${letters}`);
        return lettersA[i];
      });
    },
    decode: (input) => {
      aArr(input);
      return input.map((letter) => {
        astr("alphabet.decode", letter);
        const i = indexes.get(letter);
        if (i === undefined)
          throw new Error(`Unknown letter: "${letter}". Allowed: ${letters}`);
        return i;
      });
    }
  };
}
function join(separator = "") {
  astr("join", separator);
  return {
    encode: (from) => {
      astrArr("join.decode", from);
      return from.join(separator);
    },
    decode: (to) => {
      astr("join.decode", to);
      return to.split(separator);
    }
  };
}
function padding(bits, chr = "=") {
  anumber2(bits);
  astr("padding", chr);
  return {
    encode(data) {
      astrArr("padding.encode", data);
      while (data.length * bits % 8)
        data.push(chr);
      return data;
    },
    decode(input) {
      astrArr("padding.decode", input);
      let end = input.length;
      if (end * bits % 8)
        throw new Error("padding: invalid, string should have whole number of bytes");
      for (;end > 0 && input[end - 1] === chr; end--) {
        const last = end - 1;
        const byte = last * bits;
        if (byte % 8 === 0)
          throw new Error("padding: invalid, string has too much padding");
      }
      return input.slice(0, end);
    }
  };
}
function normalize(fn) {
  afn(fn);
  return { encode: (from) => from, decode: (to) => fn(to) };
}
function convertRadix(data, from, to) {
  if (from < 2)
    throw new Error(`convertRadix: invalid from=${from}, base cannot be less than 2`);
  if (to < 2)
    throw new Error(`convertRadix: invalid to=${to}, base cannot be less than 2`);
  aArr(data);
  if (!data.length)
    return [];
  let pos = 0;
  const res = [];
  const digits = Array.from(data, (d) => {
    anumber2(d);
    if (d < 0 || d >= from)
      throw new Error(`invalid integer: ${d}`);
    return d;
  });
  const dlen = digits.length;
  while (true) {
    let carry = 0;
    let done = true;
    for (let i = pos;i < dlen; i++) {
      const digit = digits[i];
      const fromCarry = from * carry;
      const digitBase = fromCarry + digit;
      if (!Number.isSafeInteger(digitBase) || fromCarry / from !== carry || digitBase - digit !== fromCarry) {
        throw new Error("convertRadix: carry overflow");
      }
      const div = digitBase / to;
      carry = digitBase % to;
      const rounded = Math.floor(div);
      digits[i] = rounded;
      if (!Number.isSafeInteger(rounded) || rounded * to + carry !== digitBase)
        throw new Error("convertRadix: carry overflow");
      if (!done)
        continue;
      else if (!rounded)
        pos = i;
      else
        done = false;
    }
    res.push(carry);
    if (done)
      break;
  }
  for (let i = 0;i < data.length - 1 && data[i] === 0; i++)
    res.push(0);
  return res.reverse();
}
var gcd = (a, b) => b === 0 ? a : gcd(b, a % b);
var radix2carry = (from, to) => from + (to - gcd(from, to));
var powers = /* @__PURE__ */ (() => {
  let res = [];
  for (let i = 0;i < 40; i++)
    res.push(2 ** i);
  return res;
})();
function convertRadix2(data, from, to, padding) {
  aArr(data);
  if (from <= 0 || from > 32)
    throw new Error(`convertRadix2: wrong from=${from}`);
  if (to <= 0 || to > 32)
    throw new Error(`convertRadix2: wrong to=${to}`);
  if (radix2carry(from, to) > 32) {
    throw new Error(`convertRadix2: carry overflow from=${from} to=${to} carryBits=${radix2carry(from, to)}`);
  }
  let carry = 0;
  let pos = 0;
  const max = powers[from];
  const mask = powers[to] - 1;
  const res = [];
  for (const n of data) {
    anumber2(n);
    if (n >= max)
      throw new Error(`convertRadix2: invalid data word=${n} from=${from}`);
    carry = carry << from | n;
    if (pos + from > 32)
      throw new Error(`convertRadix2: carry overflow pos=${pos} from=${from}`);
    pos += from;
    for (;pos >= to; pos -= to)
      res.push((carry >> pos - to & mask) >>> 0);
    const pow = powers[pos];
    if (pow === undefined)
      throw new Error("invalid carry");
    carry &= pow - 1;
  }
  carry = carry << to - pos & mask;
  if (!padding && pos >= from)
    throw new Error("Excess padding");
  if (!padding && carry > 0)
    throw new Error(`Non-zero padding: ${carry}`);
  if (padding && pos > 0)
    res.push(carry >>> 0);
  return res;
}
function radix(num) {
  anumber2(num);
  const _256 = 2 ** 8;
  return {
    encode: (bytes) => {
      if (!isBytes2(bytes))
        throw new Error("radix.encode input should be Uint8Array");
      return convertRadix(Array.from(bytes), _256, num);
    },
    decode: (digits) => {
      anumArr("radix.decode", digits);
      return Uint8Array.from(convertRadix(digits, num, _256));
    }
  };
}
function radix2(bits, revPadding = false) {
  anumber2(bits);
  if (bits <= 0 || bits > 32)
    throw new Error("radix2: bits should be in (0..32]");
  if (radix2carry(8, bits) > 32 || radix2carry(bits, 8) > 32)
    throw new Error("radix2: carry overflow");
  return {
    encode: (bytes) => {
      if (!isBytes2(bytes))
        throw new Error("radix2.encode input should be Uint8Array");
      return convertRadix2(Array.from(bytes), 8, bits, !revPadding);
    },
    decode: (digits) => {
      anumArr("radix2.decode", digits);
      return Uint8Array.from(convertRadix2(digits, bits, 8, revPadding));
    }
  };
}
function unsafeWrapper(fn) {
  afn(fn);
  return function(...args) {
    try {
      return fn.apply(null, args);
    } catch (e) {}
  };
}
var base16 = chain(radix2(4), alphabet("0123456789ABCDEF"), join(""));
var base32 = chain(radix2(5), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"), padding(5), join(""));
var base32nopad = chain(radix2(5), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"), join(""));
var base32hex = chain(radix2(5), alphabet("0123456789ABCDEFGHIJKLMNOPQRSTUV"), padding(5), join(""));
var base32hexnopad = chain(radix2(5), alphabet("0123456789ABCDEFGHIJKLMNOPQRSTUV"), join(""));
var base32crockford = chain(radix2(5), alphabet("0123456789ABCDEFGHJKMNPQRSTVWXYZ"), join(""), normalize((s) => s.toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1")));
var hasBase64Builtin = /* @__PURE__ */ (() => typeof Uint8Array.from([]).toBase64 === "function" && typeof Uint8Array.fromBase64 === "function")();
var decodeBase64Builtin = (s, isUrl) => {
  astr("base64", s);
  const re = isUrl ? /^[A-Za-z0-9=_-]+$/ : /^[A-Za-z0-9=+/]+$/;
  const alphabet = isUrl ? "base64url" : "base64";
  if (s.length > 0 && !re.test(s))
    throw new Error("invalid base64");
  return Uint8Array.fromBase64(s, { alphabet, lastChunkHandling: "strict" });
};
var base64 = hasBase64Builtin ? {
  encode(b) {
    abytes2(b);
    return b.toBase64();
  },
  decode(s) {
    return decodeBase64Builtin(s, false);
  }
} : chain(radix2(6), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"), padding(6), join(""));
var base64nopad = chain(radix2(6), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"), join(""));
var base64url = hasBase64Builtin ? {
  encode(b) {
    abytes2(b);
    return b.toBase64({ alphabet: "base64url" });
  },
  decode(s) {
    return decodeBase64Builtin(s, true);
  }
} : chain(radix2(6), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"), padding(6), join(""));
var base64urlnopad = chain(radix2(6), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"), join(""));
var genBase58 = (abc) => chain(radix(58), alphabet(abc), join(""));
var base58 = genBase58("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz");
var base58flickr = genBase58("123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ");
var base58xrp = genBase58("rpshnaf39wBUDNEGHJKLM4PQRST7VWXYZ2bcdeCg65jkm8oFqi1tuvAxyz");
var BECH_ALPHABET = chain(alphabet("qpzry9x8gf2tvdw0s3jn54khce6mua7l"), join(""));
var POLYMOD_GENERATORS = [996825010, 642813549, 513874426, 1027748829, 705979059];
function bech32Polymod(pre) {
  const b = pre >> 25;
  let chk = (pre & 33554431) << 5;
  for (let i = 0;i < POLYMOD_GENERATORS.length; i++) {
    if ((b >> i & 1) === 1)
      chk ^= POLYMOD_GENERATORS[i];
  }
  return chk;
}
function bechChecksum(prefix, words, encodingConst = 1) {
  const len = prefix.length;
  let chk = 1;
  for (let i = 0;i < len; i++) {
    const c = prefix.charCodeAt(i);
    if (c < 33 || c > 126)
      throw new Error(`Invalid prefix (${prefix})`);
    chk = bech32Polymod(chk) ^ c >> 5;
  }
  chk = bech32Polymod(chk);
  for (let i = 0;i < len; i++)
    chk = bech32Polymod(chk) ^ prefix.charCodeAt(i) & 31;
  for (let v of words)
    chk = bech32Polymod(chk) ^ v;
  for (let i = 0;i < 6; i++)
    chk = bech32Polymod(chk);
  chk ^= encodingConst;
  return BECH_ALPHABET.encode(convertRadix2([chk % powers[30]], 30, 5, false));
}
function genBech32(encoding) {
  const ENCODING_CONST = encoding === "bech32" ? 1 : 734539939;
  const _words = radix2(5);
  const fromWords = _words.decode;
  const toWords = _words.encode;
  const fromWordsUnsafe = unsafeWrapper(fromWords);
  function encode(prefix, words, limit = 90) {
    astr("bech32.encode prefix", prefix);
    if (isBytes2(words))
      words = Array.from(words);
    anumArr("bech32.encode", words);
    const plen = prefix.length;
    if (plen === 0)
      throw new TypeError(`Invalid prefix length ${plen}`);
    const actualLength = plen + 7 + words.length;
    if (limit !== false && actualLength > limit)
      throw new TypeError(`Length ${actualLength} exceeds limit ${limit}`);
    const lowered = prefix.toLowerCase();
    const sum = bechChecksum(lowered, words, ENCODING_CONST);
    return `${lowered}1${BECH_ALPHABET.encode(words)}${sum}`;
  }
  function decode(str, limit = 90) {
    astr("bech32.decode input", str);
    const slen = str.length;
    if (slen < 8 || limit !== false && slen > limit)
      throw new TypeError(`invalid string length: ${slen} (${str}). Expected (8..${limit})`);
    const lowered = str.toLowerCase();
    if (str !== lowered && str !== str.toUpperCase())
      throw new Error(`String must be lowercase or uppercase`);
    const sepIndex = lowered.lastIndexOf("1");
    if (sepIndex === 0 || sepIndex === -1)
      throw new Error(`Letter "1" must be present between prefix and data only`);
    const prefix = lowered.slice(0, sepIndex);
    const data = lowered.slice(sepIndex + 1);
    if (data.length < 6)
      throw new Error("Data must be at least 6 characters long");
    const words = BECH_ALPHABET.decode(data).slice(0, -6);
    const sum = bechChecksum(prefix, words, ENCODING_CONST);
    if (!data.endsWith(sum))
      throw new Error(`Invalid checksum in ${str}: expected "${sum}"`);
    return { prefix, words };
  }
  const decodeUnsafe = unsafeWrapper(decode);
  function decodeToBytes(str) {
    const { prefix, words } = decode(str, false);
    return { prefix, words, bytes: fromWords(words) };
  }
  function encodeFromBytes(prefix, bytes) {
    return encode(prefix, toWords(bytes));
  }
  return {
    encode,
    decode,
    encodeFromBytes,
    decodeToBytes,
    decodeUnsafe,
    fromWords,
    fromWordsUnsafe,
    toWords
  };
}
var bech32 = genBech32("bech32");
var bech32m = genBech32("bech32m");
var hasHexBuiltin2 = /* @__PURE__ */ (() => typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function")();
var hexBuiltin = {
  encode(data) {
    abytes2(data);
    return data.toHex();
  },
  decode(s) {
    astr("hex", s);
    return Uint8Array.fromHex(s);
  }
};
var hex = hasHexBuiltin2 ? hexBuiltin : chain(radix2(4), alphabet("0123456789abcdef"), join(""), normalize((s) => {
  if (typeof s !== "string" || s.length % 2 !== 0)
    throw new TypeError(`hex.decode: expected string, got ${typeof s} with length ${s.length}`);
  return s.toLowerCase();
}));

// node_modules/nostr-tools/lib/esm/nip19.js
var utf8Decoder4 = new TextDecoder("utf-8");
var utf8Encoder4 = new TextEncoder;
var Bech32MaxSize = 5000;
function decode(code) {
  let { prefix, words } = bech32.decode(code, Bech32MaxSize);
  let data = new Uint8Array(bech32.fromWords(words));
  switch (prefix) {
    case "nprofile": {
      let tlv = parseTLV(data);
      if (!tlv[0]?.[0])
        throw new Error("missing TLV 0 for nprofile");
      if (tlv[0][0].length !== 32)
        throw new Error("TLV 0 should be 32 bytes");
      return {
        type: "nprofile",
        data: {
          pubkey: bytesToHex(tlv[0][0]),
          relays: tlv[1] ? tlv[1].map((d) => utf8Decoder4.decode(d)) : []
        }
      };
    }
    case "nevent": {
      let tlv = parseTLV(data);
      if (!tlv[0]?.[0])
        throw new Error("missing TLV 0 for nevent");
      if (tlv[0][0].length !== 32)
        throw new Error("TLV 0 should be 32 bytes");
      if (tlv[2] && tlv[2][0].length !== 32)
        throw new Error("TLV 2 should be 32 bytes");
      if (tlv[3] && tlv[3][0].length !== 4)
        throw new Error("TLV 3 should be 4 bytes");
      return {
        type: "nevent",
        data: {
          id: bytesToHex(tlv[0][0]),
          relays: tlv[1] ? tlv[1].map((d) => utf8Decoder4.decode(d)) : [],
          author: tlv[2]?.[0] ? bytesToHex(tlv[2][0]) : undefined,
          kind: tlv[3]?.[0] ? parseInt(bytesToHex(tlv[3][0]), 16) : undefined
        }
      };
    }
    case "naddr": {
      let tlv = parseTLV(data);
      if (!tlv[0]?.[0])
        throw new Error("missing TLV 0 for naddr");
      if (!tlv[2]?.[0])
        throw new Error("missing TLV 2 for naddr");
      if (tlv[2][0].length !== 32)
        throw new Error("TLV 2 should be 32 bytes");
      if (!tlv[3]?.[0])
        throw new Error("missing TLV 3 for naddr");
      if (tlv[3][0].length !== 4)
        throw new Error("TLV 3 should be 4 bytes");
      return {
        type: "naddr",
        data: {
          identifier: utf8Decoder4.decode(tlv[0][0]),
          pubkey: bytesToHex(tlv[2][0]),
          kind: parseInt(bytesToHex(tlv[3][0]), 16),
          relays: tlv[1] ? tlv[1].map((d) => utf8Decoder4.decode(d)) : []
        }
      };
    }
    case "nsec":
      return { type: prefix, data };
    case "npub":
    case "note":
      return { type: prefix, data: bytesToHex(data) };
    default:
      throw new Error(`unknown prefix ${prefix}`);
  }
}
function parseTLV(data) {
  let result = {};
  let rest = data;
  while (rest.length > 0) {
    if (rest.length < 2)
      throw new Error("not enough data to read TLV");
    let t = rest[0];
    let l = rest[1];
    let v = rest.slice(2, 2 + l);
    rest = rest.slice(2 + l);
    if (v.length < l)
      throw new Error(`not enough data to read on TLV ${t}`);
    result[t] = result[t] || [];
    result[t].push(v);
  }
  return result;
}
function npubEncode(hex) {
  return encodeBytes("npub", hexToBytes(hex));
}
function encodeBech32(prefix, data) {
  let words = bech32.toWords(data);
  return bech32.encode(prefix, words, Bech32MaxSize);
}
function encodeBytes(prefix, bytes) {
  return encodeBech32(prefix, bytes);
}
function nprofileEncode(profile) {
  let data = encodeTLV({
    0: [hexToBytes(profile.pubkey)],
    1: (profile.relays || []).map((url) => utf8Encoder4.encode(url))
  });
  return encodeBech32("nprofile", data);
}
function encodeTLV(tlv) {
  let entries = [];
  Object.entries(tlv).reverse().forEach(([t, vs]) => {
    vs.forEach((v) => {
      let entry = new Uint8Array(v.length + 2);
      entry.set([parseInt(t)], 0);
      entry.set([v.length], 1);
      entry.set(v, 2);
      entries.push(entry);
    });
  });
  return concatBytes(...entries);
}
// node_modules/applesauce-core/dist/helpers/lru.js
class LRU {
  first = null;
  items = new Map;
  last = null;
  max;
  resetTtl;
  size;
  ttl;
  constructor(max = 0, ttl = 0, resetTtl = false) {
    this.first = null;
    this.last = null;
    this.max = max;
    this.resetTtl = resetTtl;
    this.size = 0;
    this.ttl = ttl;
  }
  clear() {
    this.first = null;
    this.items.clear();
    this.last = null;
    this.size = 0;
    return this;
  }
  delete(key) {
    const item = this.items.get(key);
    if (item) {
      this.items.delete(key);
      this.size--;
      if (item.prev !== null) {
        item.prev.next = item.next;
      }
      if (item.next !== null) {
        item.next.prev = item.prev;
      }
      if (this.first === item) {
        this.first = item.next;
      }
      if (this.last === item) {
        this.last = item.prev;
      }
    }
    return this;
  }
  entries(keys = this.keys()) {
    return keys.map((key) => [key, this.get(key)]);
  }
  evict(bypass = false) {
    if (bypass || this.size > 0) {
      const item = this.first;
      this.items.delete(item.key);
      if (--this.size === 0) {
        this.first = null;
        this.last = null;
      } else {
        this.first = item.next;
        this.first.prev = null;
      }
    }
    return this;
  }
  expiresAt(key) {
    return this.items.get(key)?.expiry;
  }
  get(key) {
    let result;
    const item = this.items.get(key);
    if (item) {
      if (this.ttl > 0 && item.expiry <= Date.now()) {
        this.delete(key);
      } else {
        result = item.value;
        this.set(key, result, true);
      }
    }
    return result;
  }
  has(key) {
    return this.items.has(key);
  }
  keys() {
    const result = [];
    let x = this.first;
    while (x !== null) {
      result.push(x.key);
      x = x.next;
    }
    return result;
  }
  set(key, value, bypass = false, resetTtl = this.resetTtl) {
    let item;
    item = this.items.get(key);
    if (item) {
      item.value = value;
      if (bypass === false && resetTtl) {
        item.expiry = this.ttl > 0 ? Date.now() + this.ttl : this.ttl;
      }
      if (this.last !== item) {
        const last = this.last, next = item.next, prev = item.prev;
        if (this.first === item) {
          this.first = item.next;
        }
        item.next = null;
        item.prev = this.last;
        last.next = item;
        if (prev !== null) {
          prev.next = next;
        }
        if (next !== null) {
          next.prev = prev;
        }
      }
    } else {
      if (this.max > 0 && this.size === this.max) {
        this.evict(true);
      }
      item = {
        expiry: this.ttl > 0 ? Date.now() + this.ttl : this.ttl,
        key,
        prev: this.last,
        next: null,
        value
      };
      this.items.set(key, item);
      if (++this.size === 1) {
        this.first = item;
      } else {
        this.last.next = item;
      }
    }
    this.last = item;
    return this;
  }
  values(keys = this.keys()) {
    return keys.map((key) => this.get(key));
  }
}

// node_modules/applesauce-core/dist/helpers/url.js
function ensureProtocol(url, protocol = "https:") {
  if (/^[a-zA-Z][a-zA-Z0-9+.-]+:/.test(url))
    return url;
  return protocol + "//" + url;
}
function ensureWebSocketURL(url) {
  if (typeof url === "string") {
    const cached = getURLCache(url);
    if (cached.websocket !== undefined)
      return cached.websocket;
    const simple = getSimpleURL(ensureProtocol(url, "wss:"));
    if (simple) {
      const protocol = simple.protocol === "http:" || simple.protocol === "ws:" ? "ws:" : "wss:";
      cached.websocket = protocol === simple.protocol ? simple.href : protocol + simple.href.slice(simple.protocol.length);
      return cached.websocket;
    }
  }
  const p = typeof url === "string" ? new URL(ensureProtocol(url, "wss:")) : new URL(url);
  if (p.protocol === "http:")
    p.protocol = "ws:";
  else if (p.protocol === "https:")
    p.protocol = "wss:";
  else if (p.protocol !== "ws:")
    p.protocol = "wss:";
  if (typeof url === "string") {
    const result = p.toString();
    getURLCache(url).websocket = result;
    return result;
  }
  return p;
}
function ensureHttpURL(url) {
  if (typeof url === "string") {
    const cached = getURLCache(url);
    if (cached.http !== undefined)
      return cached.http;
    const simple = getSimpleURL(ensureProtocol(url, "http:"));
    if (simple) {
      const protocol = simple.protocol === "http:" || simple.protocol === "ws:" ? "http:" : "https:";
      cached.http = protocol === simple.protocol ? simple.href : protocol + simple.href.slice(simple.protocol.length);
      return cached.http;
    }
  }
  const p = typeof url === "string" ? new URL(ensureProtocol(url, "http:")) : new URL(url);
  if (p.protocol === "ws:")
    p.protocol = "http:";
  else if (p.protocol === "wss:")
    p.protocol = "https:";
  else if (p.protocol !== "http:")
    p.protocol = "https:";
  if (typeof url === "string") {
    const result = p.toString();
    getURLCache(url).http = result;
    return result;
  }
  return p;
}
var SIMPLE_URL = /^(wss?|https?):\/\/([a-z0-9_-]+(?:\.[a-z0-9_-]+)*\.?)(?::([0-9]{1,5}))?(\/[a-z0-9_~.!$&()*+,;=:@%\/-]*)?(\?[a-z0-9_~.!$&()*+,;=:@%/?-]*)?(#[a-z0-9_~.!$&()*+,;=:@%/?#-]*)?$/i;
var COMPLEX_HOST = /(?:^|\.)xn--|(?:^|\.)(?:[0-9]+|0x[0-9a-f]*)\.?$/i;
var DOT_SEGMENT = /(?:^|\/)(?:\.|%2e){1,2}(?:\/|$)/i;
var urlCache = new LRU(1024);
function getURLCache(input) {
  const cached = urlCache.get(input);
  if (cached)
    return cached;
  const result = {};
  if (input.length <= 4096)
    urlCache.set(input, result);
  return result;
}
function getSimpleURL(input, cached = getURLCache(input)) {
  if (cached.simple !== undefined)
    return cached.simple ?? undefined;
  cached.simple = null;
  const match = SIMPLE_URL.exec(input);
  if (!match || match[0].length !== input.length)
    return;
  let [, protocol, hostname, port, pathname = "/", search = "", hash = ""] = match;
  if (COMPLEX_HOST.test(hostname) || DOT_SEGMENT.test(pathname) || port && +port > 65535)
    return;
  protocol = protocol.toLowerCase() + ":";
  hostname = hostname.toLowerCase();
  port = port ? String(+port) : "";
  if (port === (protocol === "ws:" || protocol === "http:" ? "80" : "443"))
    port = "";
  const href = `${protocol}//${hostname}${port ? ":" + port : ""}${pathname}${search}${hash}`;
  const result = { href, protocol, hostname, pathname };
  cached.simple = result;
  cached.serialized = href;
  return result;
}
function serializeURL(url) {
  if (typeof url !== "string")
    return url.href;
  const cached = getURLCache(url);
  return cached.serialized ??= getSimpleURL(url, cached)?.href ?? new URL(url).href;
}
function normalizeURL(url) {
  if (typeof url === "string") {
    const cached = getURLCache(url);
    if (cached.normalized !== undefined)
      return cached.normalized;
    const simple = getSimpleURL(url, cached);
    if (simple) {
      if (!simple.pathname.includes("//"))
        cached.normalized = simple.href;
      else {
        const start = simple.href.indexOf("/", simple.protocol.length + 2);
        cached.normalized = simple.href.slice(0, start) + simple.pathname.replace(/\/{2,}/g, "/") + simple.href.slice(start + simple.pathname.length);
      }
      return cached.normalized;
    }
  }
  const p = new URL(url);
  const pathname = p.pathname;
  if (pathname === "" || pathname.includes("//"))
    p.pathname = pathname.replace(/\/{2,}/g, "/");
  if (typeof url === "string") {
    const result = p.toString();
    getURLCache(url).normalized = result;
    return result;
  }
  return p;
}

// node_modules/applesauce-core/dist/helpers/relays.js
var SeenRelaysSymbol = Symbol.for("seen-relays");
var relayURLs = new LRU(1024);
function normalizeRelayUrl(input) {
  const cached = relayURLs.get(input);
  if (cached !== undefined)
    return cached;
  const trimmed = input.trim();
  if (/[\s\x00-\x1f\x7f]/.test(trimmed))
    throw new Error("Relay URL contains whitespace");
  const url = normalizeURL(ensureWebSocketURL(trimmed));
  if (!url.startsWith("ws://") && !url.startsWith("wss://"))
    throw new Error("Not a WebSocket URL");
  if (input.length <= 4096)
    relayURLs.set(input, url);
  return url;
}
function addSeenRelay(event, relay) {
  let seen = Reflect.get(event, SeenRelaysSymbol);
  if (!seen) {
    seen = new Set([relay]);
    setCachedValue(event, SeenRelaysSymbol, seen);
    return seen;
  } else {
    seen.add(relay);
    return seen;
  }
}
function getSeenRelays(event) {
  return Reflect.get(event, SeenRelaysSymbol);
}
var WEBSOCKET_URL_CHECK = /^wss?:\/\/([-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}|localhost)\b([-a-zA-Z0-9()@:%_\+.~#?&\/\/=]*)$/;
function isSafeRelayURL(relay) {
  return relay.length >= 8 && WEBSOCKET_URL_CHECK.test(relay);
}
function mergeRelaySets(...sources) {
  const set = new Set;
  const attempted = new Set;
  const add = (url) => {
    if (set.has(url) || attempted.has(url))
      return;
    attempted.add(url);
    try {
      set.add(normalizeRelayUrl(url));
    } catch {}
  };
  for (const src of sources) {
    if (!src)
      continue;
    if (typeof src === "string")
      add(src);
    else if (Reflect.has(src, Symbol.iterator))
      for (const url of src)
        add(url);
  }
  return Array.from(set);
}
var relaySet = mergeRelaySets;

// node_modules/applesauce-core/dist/helpers/string.js
function isHexKey(key) {
  if (!key)
    return false;
  if (key.length !== 64)
    return false;
  if (key.toLowerCase().match(/^[0-9a-f]{64}$/))
    return true;
  return false;
}

// node_modules/applesauce-core/dist/helpers/pointers.js
function parseReplaceableAddress(address, requireIdentifier = false) {
  const parts = address.split(":");
  const kind = parts[0] ? parseInt(parts[0]) : undefined;
  const pubkey = parts[1];
  if (kind === undefined)
    return null;
  if (pubkey === undefined || pubkey === "" || !isHexKey(pubkey))
    return null;
  const identifier = parts.slice(2).join(":");
  if (requireIdentifier && identifier === "")
    return null;
  return {
    kind,
    pubkey,
    identifier
  };
}
function getEventPointerFromETag(tag) {
  const id = tag[1];
  if (!id || !isHexKey(id))
    return null;
  const pointer = { id };
  if (tag[2] && isSafeRelayURL(tag[2]))
    pointer.relays = [normalizeURL(tag[2])];
  return pointer;
}
function getAddressPointerFromATag(tag) {
  if (!tag[1])
    return null;
  const pointer = parseReplaceableAddress(tag[1]);
  if (!pointer)
    return null;
  if (tag[2] && isSafeRelayURL(tag[2]))
    pointer.relays = [normalizeURL(tag[2])];
  return pointer;
}
function getProfilePointerFromPTag(tag) {
  const pubkey = tag[1];
  if (!pubkey || !isHexKey(pubkey))
    return null;
  const pointer = { pubkey };
  if (tag[2] && isSafeRelayURL(tag[2]))
    pointer.relays = [normalizeURL(tag[2])];
  return pointer;
}
function isAddressPointer(pointer) {
  return typeof pointer === "object" && pointer !== null && "identifier" in pointer && "pubkey" in pointer && "kind" in pointer && typeof pointer.identifier === "string" && typeof pointer.pubkey === "string" && typeof pointer.kind === "number";
}
function isEventPointer(pointer) {
  return typeof pointer === "object" && pointer !== null && "id" in pointer && typeof pointer.id === "string";
}
function addRelayHintsToPointer(pointer, relays) {
  if (!relays)
    return pointer;
  const result = { ...pointer, relays: relaySet(relays, pointer.relays) };
  for (const field of ["pubkey", "id", "kind", "author", "identifier"]) {
    if (field in pointer)
      Object.assign(result, { [field]: Reflect.get(pointer, field) });
  }
  return result;
}
function eventMatchesPointer(event, pointer) {
  if (isEventPointer(pointer)) {
    return event.id === pointer.id && (pointer.author ? event.pubkey === pointer.author : true);
  } else {
    return event.kind === pointer.kind && event.pubkey === pointer.pubkey && getReplaceableIdentifier(event) === (pointer.identifier ?? "");
  }
}
// node_modules/applesauce-core/dist/helpers/json.js
function safeParse(str) {
  try {
    return JSON.parse(str);
  } catch (error) {
    return;
  }
}

// node_modules/applesauce-core/dist/helpers/hidden-content.js
var HiddenContentSymbol = EncryptedContentSymbol;
var HiddenContentKinds = new Set([setEncryptedContentEncryptionMethod(DraftLong, "nip04")]);
function setHiddenContentEncryptionMethod(kind, method) {
  HiddenContentKinds.add(setEncryptedContentEncryptionMethod(kind, method));
  return kind;
}
function canHaveHiddenContent(kind) {
  return canHaveEncryptedContent(kind) && HiddenContentKinds.has(kind);
}
function getHiddenContent(event) {
  if (!canHaveHiddenContent(event.kind))
    return;
  if (HiddenContentSymbol in event)
    return Reflect.get(event, HiddenContentSymbol);
  return getEncryptedContent(event);
}

// node_modules/applesauce-core/dist/helpers/hidden-tags.js
var GROUPS_LIST_KIND = 10009;
var HiddenTagsSymbol = Symbol.for("hidden-tags");
var HiddenTagsKinds = new Set([
  setHiddenContentEncryptionMethod(BookmarkList, "nip04"),
  setHiddenContentEncryptionMethod(InterestsList, "nip04"),
  setHiddenContentEncryptionMethod(Mutelist, "nip04"),
  setHiddenContentEncryptionMethod(CommunitiesList, "nip04"),
  setHiddenContentEncryptionMethod(PublicChatsList, "nip04"),
  setHiddenContentEncryptionMethod(SearchRelaysList, "nip04"),
  setHiddenContentEncryptionMethod(GROUPS_LIST_KIND, "nip04"),
  setHiddenContentEncryptionMethod(Bookmarksets, "nip04"),
  setHiddenContentEncryptionMethod(Relaysets, "nip04"),
  setHiddenContentEncryptionMethod(Followsets, "nip04"),
  setHiddenContentEncryptionMethod(Curationsets, "nip04"),
  setHiddenContentEncryptionMethod(Interestsets, "nip04")
]);
function canHaveHiddenTags(kind) {
  return canHaveHiddenContent(kind) && HiddenTagsKinds.has(kind);
}
function getHiddenTags(event) {
  if (!canHaveHiddenTags(event.kind))
    return;
  if (HiddenTagsSymbol in event)
    return event[HiddenTagsSymbol];
  const content = getHiddenContent(event);
  if (content === undefined)
    return;
  const parsed = safeParse(content);
  if (!parsed || !Array.isArray(parsed))
    return;
  const tags = parsed.filter((t) => Array.isArray(t)).map((t) => t.map((v) => String(v)));
  setCachedValue(event, HiddenTagsSymbol, tags);
  return tags;
}

// node_modules/applesauce-core/dist/helpers/contacts.js
var ContactsRelaysSymbol = Symbol.for("contacts-relays");
var PublicContactsSymbol = Symbol.for("public-contacts");
var HiddenContactsSymbol = Symbol.for("hidden-contacts");
function mergeContacts(...pointers) {
  const merged = new Map;
  for (const arr of pointers) {
    if (Array.isArray(arr)) {
      for (const pointer of arr)
        if (pointer)
          merged.set(pointer.pubkey, pointer);
    } else if (arr) {
      merged.set(arr.pubkey, arr);
    }
  }
  return Array.from(merged.values());
}
function getContacts(event) {
  return mergeContacts(getPublicContacts(event), getHiddenContacts(event));
}
function getPublicContacts(event) {
  return getOrComputeCachedValue(event, PublicContactsSymbol, () => processTags(event.tags, (t) => isPTag(t) ? t : undefined, (t) => getProfilePointerFromPTag(t) ?? undefined));
}
function getHiddenContacts(event) {
  if (HiddenContactsSymbol in event)
    return event[HiddenContactsSymbol];
  const tags = getHiddenTags(event);
  if (!tags)
    return;
  const contacts = processTags(tags, (t) => isPTag(t) ? t : undefined, (t) => getProfilePointerFromPTag(t) ?? undefined);
  setCachedValue(event, HiddenContactsSymbol, contacts);
  return contacts;
}
// node_modules/applesauce-core/dist/helpers/delete.js
function getDeleteEventPointers(deleteEvent) {
  return deleteEvent.tags.filter(isETag).map(getEventPointerFromETag).filter((p) => p !== null).map((pointer) => {
    pointer.author = deleteEvent.pubkey;
    return pointer;
  });
}
function getDeleteAddressPointers(deleteEvent) {
  return deleteEvent.tags.filter(isATag).map(getAddressPointerFromATag).filter((p) => p !== null).filter((p) => p.pubkey === deleteEvent.pubkey);
}
// node_modules/tslib/tslib.es6.mjs
var extendStatics = function(d, b) {
  extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d, b) {
    d.__proto__ = b;
  } || function(d, b) {
    for (var p in b)
      if (Object.prototype.hasOwnProperty.call(b, p))
        d[p] = b[p];
  };
  return extendStatics(d, b);
};
function __extends(d, b) {
  if (typeof b !== "function" && b !== null)
    throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
  extendStatics(d, b);
  function __() {
    this.constructor = d;
  }
  d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __);
}
var __assign = function() {
  __assign = Object.assign || function __assign(t) {
    for (var s, i = 1, n = arguments.length;i < n; i++) {
      s = arguments[i];
      for (var p in s)
        if (Object.prototype.hasOwnProperty.call(s, p))
          t[p] = s[p];
    }
    return t;
  };
  return __assign.apply(this, arguments);
};
function __awaiter(thisArg, _arguments, P, generator) {
  function adopt(value) {
    return value instanceof P ? value : new P(function(resolve) {
      resolve(value);
    });
  }
  return new (P || (P = Promise))(function(resolve, reject) {
    function fulfilled(value) {
      try {
        step(generator.next(value));
      } catch (e) {
        reject(e);
      }
    }
    function rejected(value) {
      try {
        step(generator["throw"](value));
      } catch (e) {
        reject(e);
      }
    }
    function step(result) {
      result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
    }
    step((generator = generator.apply(thisArg, _arguments || [])).next());
  });
}
function __generator(thisArg, body) {
  var _ = { label: 0, sent: function() {
    if (t[0] & 1)
      throw t[1];
    return t[1];
  }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
  return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() {
    return this;
  }), g;
  function verb(n) {
    return function(v) {
      return step([n, v]);
    };
  }
  function step(op) {
    if (f)
      throw new TypeError("Generator is already executing.");
    while (g && (g = 0, op[0] && (_ = 0)), _)
      try {
        if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done)
          return t;
        if (y = 0, t)
          op = [op[0] & 2, t.value];
        switch (op[0]) {
          case 0:
          case 1:
            t = op;
            break;
          case 4:
            _.label++;
            return { value: op[1], done: false };
          case 5:
            _.label++;
            y = op[1];
            op = [0];
            continue;
          case 7:
            op = _.ops.pop();
            _.trys.pop();
            continue;
          default:
            if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
              _ = 0;
              continue;
            }
            if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
              _.label = op[1];
              break;
            }
            if (op[0] === 6 && _.label < t[1]) {
              _.label = t[1];
              t = op;
              break;
            }
            if (t && _.label < t[2]) {
              _.label = t[2];
              _.ops.push(op);
              break;
            }
            if (t[2])
              _.ops.pop();
            _.trys.pop();
            continue;
        }
        op = body.call(thisArg, _);
      } catch (e) {
        op = [6, e];
        y = 0;
      } finally {
        f = t = 0;
      }
    if (op[0] & 5)
      throw op[1];
    return { value: op[0] ? op[1] : undefined, done: true };
  }
}
function __values(o) {
  var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
  if (m)
    return m.call(o);
  if (o && typeof o.length === "number")
    return {
      next: function() {
        if (o && i >= o.length)
          o = undefined;
        return { value: o && o[i++], done: !o };
      }
    };
  throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
}
function __read(o, n) {
  var m = typeof Symbol === "function" && o[Symbol.iterator];
  if (!m)
    return o;
  var i = m.call(o), r, ar = [], e;
  try {
    while ((n === undefined || n-- > 0) && !(r = i.next()).done)
      ar.push(r.value);
  } catch (error) {
    e = { error };
  } finally {
    try {
      if (r && !r.done && (m = i["return"]))
        m.call(i);
    } finally {
      if (e)
        throw e.error;
    }
  }
  return ar;
}
function __spreadArray(to, from, pack) {
  if (pack || arguments.length === 2)
    for (var i = 0, l = from.length, ar;i < l; i++) {
      if (ar || !(i in from)) {
        if (!ar)
          ar = Array.prototype.slice.call(from, 0, i);
        ar[i] = from[i];
      }
    }
  return to.concat(ar || Array.prototype.slice.call(from));
}
function __await(v) {
  return this instanceof __await ? (this.v = v, this) : new __await(v);
}
function __asyncGenerator(thisArg, _arguments, generator) {
  if (!Symbol.asyncIterator)
    throw new TypeError("Symbol.asyncIterator is not defined.");
  var g = generator.apply(thisArg, _arguments || []), i, q = [];
  return i = Object.create((typeof AsyncIterator === "function" ? AsyncIterator : Object).prototype), verb("next"), verb("throw"), verb("return", awaitReturn), i[Symbol.asyncIterator] = function() {
    return this;
  }, i;
  function awaitReturn(f) {
    return function(v) {
      return Promise.resolve(v).then(f, reject);
    };
  }
  function verb(n, f) {
    if (g[n]) {
      i[n] = function(v) {
        return new Promise(function(a, b) {
          q.push([n, v, a, b]) > 1 || resume(n, v);
        });
      };
      if (f)
        i[n] = f(i[n]);
    }
  }
  function resume(n, v) {
    try {
      step(g[n](v));
    } catch (e) {
      settle(q[0][3], e);
    }
  }
  function step(r) {
    r.value instanceof __await ? Promise.resolve(r.value.v).then(fulfill, reject) : settle(q[0][2], r);
  }
  function fulfill(value) {
    resume("next", value);
  }
  function reject(value) {
    resume("throw", value);
  }
  function settle(f, v) {
    if (f(v), q.shift(), q.length)
      resume(q[0][0], q[0][1]);
  }
}
function __asyncValues(o) {
  if (!Symbol.asyncIterator)
    throw new TypeError("Symbol.asyncIterator is not defined.");
  var m = o[Symbol.asyncIterator], i;
  return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function() {
    return this;
  }, i);
  function verb(n) {
    i[n] = o[n] && function(v) {
      return new Promise(function(resolve, reject) {
        v = o[n](v), settle(resolve, reject, v.done, v.value);
      });
    };
  }
  function settle(resolve, reject, d, v) {
    Promise.resolve(v).then(function(v) {
      resolve({ value: v, done: d });
    }, reject);
  }
}

// node_modules/rxjs/dist/esm5/internal/util/isFunction.js
function isFunction(value) {
  return typeof value === "function";
}

// node_modules/rxjs/dist/esm5/internal/util/createErrorClass.js
function createErrorClass(createImpl) {
  var _super = function(instance) {
    Error.call(instance);
    instance.stack = new Error().stack;
  };
  var ctorFunc = createImpl(_super);
  ctorFunc.prototype = Object.create(Error.prototype);
  ctorFunc.prototype.constructor = ctorFunc;
  return ctorFunc;
}

// node_modules/rxjs/dist/esm5/internal/util/UnsubscriptionError.js
var UnsubscriptionError = createErrorClass(function(_super) {
  return function UnsubscriptionErrorImpl(errors) {
    _super(this);
    this.message = errors ? errors.length + ` errors occurred during unsubscription:
` + errors.map(function(err, i) {
      return i + 1 + ") " + err.toString();
    }).join(`
  `) : "";
    this.name = "UnsubscriptionError";
    this.errors = errors;
  };
});

// node_modules/rxjs/dist/esm5/internal/util/arrRemove.js
function arrRemove(arr, item) {
  if (arr) {
    var index = arr.indexOf(item);
    0 <= index && arr.splice(index, 1);
  }
}

// node_modules/rxjs/dist/esm5/internal/Subscription.js
var Subscription = function() {
  function Subscription(initialTeardown) {
    this.initialTeardown = initialTeardown;
    this.closed = false;
    this._parentage = null;
    this._finalizers = null;
  }
  Subscription.prototype.unsubscribe = function() {
    var e_1, _a, e_2, _b;
    var errors;
    if (!this.closed) {
      this.closed = true;
      var _parentage = this._parentage;
      if (_parentage) {
        this._parentage = null;
        if (Array.isArray(_parentage)) {
          try {
            for (var _parentage_1 = __values(_parentage), _parentage_1_1 = _parentage_1.next();!_parentage_1_1.done; _parentage_1_1 = _parentage_1.next()) {
              var parent_1 = _parentage_1_1.value;
              parent_1.remove(this);
            }
          } catch (e_1_1) {
            e_1 = { error: e_1_1 };
          } finally {
            try {
              if (_parentage_1_1 && !_parentage_1_1.done && (_a = _parentage_1.return))
                _a.call(_parentage_1);
            } finally {
              if (e_1)
                throw e_1.error;
            }
          }
        } else {
          _parentage.remove(this);
        }
      }
      var initialFinalizer = this.initialTeardown;
      if (isFunction(initialFinalizer)) {
        try {
          initialFinalizer();
        } catch (e) {
          errors = e instanceof UnsubscriptionError ? e.errors : [e];
        }
      }
      var _finalizers = this._finalizers;
      if (_finalizers) {
        this._finalizers = null;
        try {
          for (var _finalizers_1 = __values(_finalizers), _finalizers_1_1 = _finalizers_1.next();!_finalizers_1_1.done; _finalizers_1_1 = _finalizers_1.next()) {
            var finalizer = _finalizers_1_1.value;
            try {
              execFinalizer(finalizer);
            } catch (err) {
              errors = errors !== null && errors !== undefined ? errors : [];
              if (err instanceof UnsubscriptionError) {
                errors = __spreadArray(__spreadArray([], __read(errors)), __read(err.errors));
              } else {
                errors.push(err);
              }
            }
          }
        } catch (e_2_1) {
          e_2 = { error: e_2_1 };
        } finally {
          try {
            if (_finalizers_1_1 && !_finalizers_1_1.done && (_b = _finalizers_1.return))
              _b.call(_finalizers_1);
          } finally {
            if (e_2)
              throw e_2.error;
          }
        }
      }
      if (errors) {
        throw new UnsubscriptionError(errors);
      }
    }
  };
  Subscription.prototype.add = function(teardown) {
    var _a;
    if (teardown && teardown !== this) {
      if (this.closed) {
        execFinalizer(teardown);
      } else {
        if (teardown instanceof Subscription) {
          if (teardown.closed || teardown._hasParent(this)) {
            return;
          }
          teardown._addParent(this);
        }
        (this._finalizers = (_a = this._finalizers) !== null && _a !== undefined ? _a : []).push(teardown);
      }
    }
  };
  Subscription.prototype._hasParent = function(parent) {
    var _parentage = this._parentage;
    return _parentage === parent || Array.isArray(_parentage) && _parentage.includes(parent);
  };
  Subscription.prototype._addParent = function(parent) {
    var _parentage = this._parentage;
    this._parentage = Array.isArray(_parentage) ? (_parentage.push(parent), _parentage) : _parentage ? [_parentage, parent] : parent;
  };
  Subscription.prototype._removeParent = function(parent) {
    var _parentage = this._parentage;
    if (_parentage === parent) {
      this._parentage = null;
    } else if (Array.isArray(_parentage)) {
      arrRemove(_parentage, parent);
    }
  };
  Subscription.prototype.remove = function(teardown) {
    var _finalizers = this._finalizers;
    _finalizers && arrRemove(_finalizers, teardown);
    if (teardown instanceof Subscription) {
      teardown._removeParent(this);
    }
  };
  Subscription.EMPTY = function() {
    var empty = new Subscription;
    empty.closed = true;
    return empty;
  }();
  return Subscription;
}();
var EMPTY_SUBSCRIPTION = Subscription.EMPTY;
function isSubscription(value) {
  return value instanceof Subscription || value && "closed" in value && isFunction(value.remove) && isFunction(value.add) && isFunction(value.unsubscribe);
}
function execFinalizer(finalizer) {
  if (isFunction(finalizer)) {
    finalizer();
  } else {
    finalizer.unsubscribe();
  }
}

// node_modules/rxjs/dist/esm5/internal/config.js
var config = {
  onUnhandledError: null,
  onStoppedNotification: null,
  Promise: undefined,
  useDeprecatedSynchronousErrorHandling: false,
  useDeprecatedNextContext: false
};

// node_modules/rxjs/dist/esm5/internal/scheduler/timeoutProvider.js
var timeoutProvider = {
  setTimeout: function(handler, timeout) {
    var args = [];
    for (var _i = 2;_i < arguments.length; _i++) {
      args[_i - 2] = arguments[_i];
    }
    var delegate = timeoutProvider.delegate;
    if (delegate === null || delegate === undefined ? undefined : delegate.setTimeout) {
      return delegate.setTimeout.apply(delegate, __spreadArray([handler, timeout], __read(args)));
    }
    return setTimeout.apply(undefined, __spreadArray([handler, timeout], __read(args)));
  },
  clearTimeout: function(handle) {
    var delegate = timeoutProvider.delegate;
    return ((delegate === null || delegate === undefined ? undefined : delegate.clearTimeout) || clearTimeout)(handle);
  },
  delegate: undefined
};

// node_modules/rxjs/dist/esm5/internal/util/reportUnhandledError.js
function reportUnhandledError(err) {
  timeoutProvider.setTimeout(function() {
    var onUnhandledError = config.onUnhandledError;
    if (onUnhandledError) {
      onUnhandledError(err);
    } else {
      throw err;
    }
  });
}

// node_modules/rxjs/dist/esm5/internal/util/noop.js
function noop() {}

// node_modules/rxjs/dist/esm5/internal/NotificationFactories.js
var COMPLETE_NOTIFICATION = function() {
  return createNotification("C", undefined, undefined);
}();
function errorNotification(error) {
  return createNotification("E", undefined, error);
}
function nextNotification(value) {
  return createNotification("N", value, undefined);
}
function createNotification(kind, value, error) {
  return {
    kind,
    value,
    error
  };
}

// node_modules/rxjs/dist/esm5/internal/util/errorContext.js
var context = null;
function errorContext(cb) {
  if (config.useDeprecatedSynchronousErrorHandling) {
    var isRoot = !context;
    if (isRoot) {
      context = { errorThrown: false, error: null };
    }
    cb();
    if (isRoot) {
      var _a = context, { errorThrown, error } = _a;
      context = null;
      if (errorThrown) {
        throw error;
      }
    }
  } else {
    cb();
  }
}
function captureError(err) {
  if (config.useDeprecatedSynchronousErrorHandling && context) {
    context.errorThrown = true;
    context.error = err;
  }
}

// node_modules/rxjs/dist/esm5/internal/Subscriber.js
var Subscriber = function(_super) {
  __extends(Subscriber, _super);
  function Subscriber(destination) {
    var _this = _super.call(this) || this;
    _this.isStopped = false;
    if (destination) {
      _this.destination = destination;
      if (isSubscription(destination)) {
        destination.add(_this);
      }
    } else {
      _this.destination = EMPTY_OBSERVER;
    }
    return _this;
  }
  Subscriber.create = function(next, error, complete) {
    return new SafeSubscriber(next, error, complete);
  };
  Subscriber.prototype.next = function(value) {
    if (this.isStopped) {
      handleStoppedNotification(nextNotification(value), this);
    } else {
      this._next(value);
    }
  };
  Subscriber.prototype.error = function(err) {
    if (this.isStopped) {
      handleStoppedNotification(errorNotification(err), this);
    } else {
      this.isStopped = true;
      this._error(err);
    }
  };
  Subscriber.prototype.complete = function() {
    if (this.isStopped) {
      handleStoppedNotification(COMPLETE_NOTIFICATION, this);
    } else {
      this.isStopped = true;
      this._complete();
    }
  };
  Subscriber.prototype.unsubscribe = function() {
    if (!this.closed) {
      this.isStopped = true;
      _super.prototype.unsubscribe.call(this);
      this.destination = null;
    }
  };
  Subscriber.prototype._next = function(value) {
    this.destination.next(value);
  };
  Subscriber.prototype._error = function(err) {
    try {
      this.destination.error(err);
    } finally {
      this.unsubscribe();
    }
  };
  Subscriber.prototype._complete = function() {
    try {
      this.destination.complete();
    } finally {
      this.unsubscribe();
    }
  };
  return Subscriber;
}(Subscription);
var _bind = Function.prototype.bind;
function bind(fn, thisArg) {
  return _bind.call(fn, thisArg);
}
var ConsumerObserver = function() {
  function ConsumerObserver(partialObserver) {
    this.partialObserver = partialObserver;
  }
  ConsumerObserver.prototype.next = function(value) {
    var partialObserver = this.partialObserver;
    if (partialObserver.next) {
      try {
        partialObserver.next(value);
      } catch (error) {
        handleUnhandledError(error);
      }
    }
  };
  ConsumerObserver.prototype.error = function(err) {
    var partialObserver = this.partialObserver;
    if (partialObserver.error) {
      try {
        partialObserver.error(err);
      } catch (error) {
        handleUnhandledError(error);
      }
    } else {
      handleUnhandledError(err);
    }
  };
  ConsumerObserver.prototype.complete = function() {
    var partialObserver = this.partialObserver;
    if (partialObserver.complete) {
      try {
        partialObserver.complete();
      } catch (error) {
        handleUnhandledError(error);
      }
    }
  };
  return ConsumerObserver;
}();
var SafeSubscriber = function(_super) {
  __extends(SafeSubscriber, _super);
  function SafeSubscriber(observerOrNext, error, complete) {
    var _this = _super.call(this) || this;
    var partialObserver;
    if (isFunction(observerOrNext) || !observerOrNext) {
      partialObserver = {
        next: observerOrNext !== null && observerOrNext !== undefined ? observerOrNext : undefined,
        error: error !== null && error !== undefined ? error : undefined,
        complete: complete !== null && complete !== undefined ? complete : undefined
      };
    } else {
      var context_1;
      if (_this && config.useDeprecatedNextContext) {
        context_1 = Object.create(observerOrNext);
        context_1.unsubscribe = function() {
          return _this.unsubscribe();
        };
        partialObserver = {
          next: observerOrNext.next && bind(observerOrNext.next, context_1),
          error: observerOrNext.error && bind(observerOrNext.error, context_1),
          complete: observerOrNext.complete && bind(observerOrNext.complete, context_1)
        };
      } else {
        partialObserver = observerOrNext;
      }
    }
    _this.destination = new ConsumerObserver(partialObserver);
    return _this;
  }
  return SafeSubscriber;
}(Subscriber);
function handleUnhandledError(error) {
  if (config.useDeprecatedSynchronousErrorHandling) {
    captureError(error);
  } else {
    reportUnhandledError(error);
  }
}
function defaultErrorHandler(err) {
  throw err;
}
function handleStoppedNotification(notification, subscriber) {
  var onStoppedNotification = config.onStoppedNotification;
  onStoppedNotification && timeoutProvider.setTimeout(function() {
    return onStoppedNotification(notification, subscriber);
  });
}
var EMPTY_OBSERVER = {
  closed: true,
  next: noop,
  error: defaultErrorHandler,
  complete: noop
};

// node_modules/rxjs/dist/esm5/internal/symbol/observable.js
var observable = function() {
  return typeof Symbol === "function" && Symbol.observable || "@@observable";
}();

// node_modules/rxjs/dist/esm5/internal/util/identity.js
function identity(x) {
  return x;
}

// node_modules/rxjs/dist/esm5/internal/util/pipe.js
function pipe() {
  var fns = [];
  for (var _i = 0;_i < arguments.length; _i++) {
    fns[_i] = arguments[_i];
  }
  return pipeFromArray(fns);
}
function pipeFromArray(fns) {
  if (fns.length === 0) {
    return identity;
  }
  if (fns.length === 1) {
    return fns[0];
  }
  return function piped(input) {
    return fns.reduce(function(prev, fn) {
      return fn(prev);
    }, input);
  };
}

// node_modules/rxjs/dist/esm5/internal/Observable.js
var Observable = function() {
  function Observable(subscribe) {
    if (subscribe) {
      this._subscribe = subscribe;
    }
  }
  Observable.prototype.lift = function(operator) {
    var observable = new Observable;
    observable.source = this;
    observable.operator = operator;
    return observable;
  };
  Observable.prototype.subscribe = function(observerOrNext, error, complete) {
    var _this = this;
    var subscriber = isSubscriber(observerOrNext) ? observerOrNext : new SafeSubscriber(observerOrNext, error, complete);
    errorContext(function() {
      var _a = _this, { operator, source } = _a;
      subscriber.add(operator ? operator.call(subscriber, source) : source ? _this._subscribe(subscriber) : _this._trySubscribe(subscriber));
    });
    return subscriber;
  };
  Observable.prototype._trySubscribe = function(sink) {
    try {
      return this._subscribe(sink);
    } catch (err) {
      sink.error(err);
    }
  };
  Observable.prototype.forEach = function(next, promiseCtor) {
    var _this = this;
    promiseCtor = getPromiseCtor(promiseCtor);
    return new promiseCtor(function(resolve, reject) {
      var subscriber = new SafeSubscriber({
        next: function(value) {
          try {
            next(value);
          } catch (err) {
            reject(err);
            subscriber.unsubscribe();
          }
        },
        error: reject,
        complete: resolve
      });
      _this.subscribe(subscriber);
    });
  };
  Observable.prototype._subscribe = function(subscriber) {
    var _a;
    return (_a = this.source) === null || _a === undefined ? undefined : _a.subscribe(subscriber);
  };
  Observable.prototype[observable] = function() {
    return this;
  };
  Observable.prototype.pipe = function() {
    var operations = [];
    for (var _i = 0;_i < arguments.length; _i++) {
      operations[_i] = arguments[_i];
    }
    return pipeFromArray(operations)(this);
  };
  Observable.prototype.toPromise = function(promiseCtor) {
    var _this = this;
    promiseCtor = getPromiseCtor(promiseCtor);
    return new promiseCtor(function(resolve, reject) {
      var value;
      _this.subscribe(function(x) {
        return value = x;
      }, function(err) {
        return reject(err);
      }, function() {
        return resolve(value);
      });
    });
  };
  Observable.create = function(subscribe) {
    return new Observable(subscribe);
  };
  return Observable;
}();
function getPromiseCtor(promiseCtor) {
  var _a;
  return (_a = promiseCtor !== null && promiseCtor !== undefined ? promiseCtor : config.Promise) !== null && _a !== undefined ? _a : Promise;
}
function isObserver(value) {
  return value && isFunction(value.next) && isFunction(value.error) && isFunction(value.complete);
}
function isSubscriber(value) {
  return value && value instanceof Subscriber || isObserver(value) && isSubscription(value);
}
// node_modules/rxjs/dist/esm5/internal/util/ObjectUnsubscribedError.js
var ObjectUnsubscribedError = createErrorClass(function(_super) {
  return function ObjectUnsubscribedErrorImpl() {
    _super(this);
    this.name = "ObjectUnsubscribedError";
    this.message = "object unsubscribed";
  };
});

// node_modules/rxjs/dist/esm5/internal/Subject.js
var Subject = function(_super) {
  __extends(Subject, _super);
  function Subject() {
    var _this = _super.call(this) || this;
    _this.closed = false;
    _this.currentObservers = null;
    _this.observers = [];
    _this.isStopped = false;
    _this.hasError = false;
    _this.thrownError = null;
    return _this;
  }
  Subject.prototype.lift = function(operator) {
    var subject = new AnonymousSubject(this, this);
    subject.operator = operator;
    return subject;
  };
  Subject.prototype._throwIfClosed = function() {
    if (this.closed) {
      throw new ObjectUnsubscribedError;
    }
  };
  Subject.prototype.next = function(value) {
    var _this = this;
    errorContext(function() {
      var e_1, _a;
      _this._throwIfClosed();
      if (!_this.isStopped) {
        if (!_this.currentObservers) {
          _this.currentObservers = Array.from(_this.observers);
        }
        try {
          for (var _b = __values(_this.currentObservers), _c = _b.next();!_c.done; _c = _b.next()) {
            var observer = _c.value;
            observer.next(value);
          }
        } catch (e_1_1) {
          e_1 = { error: e_1_1 };
        } finally {
          try {
            if (_c && !_c.done && (_a = _b.return))
              _a.call(_b);
          } finally {
            if (e_1)
              throw e_1.error;
          }
        }
      }
    });
  };
  Subject.prototype.error = function(err) {
    var _this = this;
    errorContext(function() {
      _this._throwIfClosed();
      if (!_this.isStopped) {
        _this.hasError = _this.isStopped = true;
        _this.thrownError = err;
        var observers = _this.observers;
        while (observers.length) {
          observers.shift().error(err);
        }
      }
    });
  };
  Subject.prototype.complete = function() {
    var _this = this;
    errorContext(function() {
      _this._throwIfClosed();
      if (!_this.isStopped) {
        _this.isStopped = true;
        var observers = _this.observers;
        while (observers.length) {
          observers.shift().complete();
        }
      }
    });
  };
  Subject.prototype.unsubscribe = function() {
    this.isStopped = this.closed = true;
    this.observers = this.currentObservers = null;
  };
  Object.defineProperty(Subject.prototype, "observed", {
    get: function() {
      var _a;
      return ((_a = this.observers) === null || _a === undefined ? undefined : _a.length) > 0;
    },
    enumerable: false,
    configurable: true
  });
  Subject.prototype._trySubscribe = function(subscriber) {
    this._throwIfClosed();
    return _super.prototype._trySubscribe.call(this, subscriber);
  };
  Subject.prototype._subscribe = function(subscriber) {
    this._throwIfClosed();
    this._checkFinalizedStatuses(subscriber);
    return this._innerSubscribe(subscriber);
  };
  Subject.prototype._innerSubscribe = function(subscriber) {
    var _this = this;
    var _a = this, { hasError, isStopped, observers } = _a;
    if (hasError || isStopped) {
      return EMPTY_SUBSCRIPTION;
    }
    this.currentObservers = null;
    observers.push(subscriber);
    return new Subscription(function() {
      _this.currentObservers = null;
      arrRemove(observers, subscriber);
    });
  };
  Subject.prototype._checkFinalizedStatuses = function(subscriber) {
    var _a = this, { hasError, thrownError, isStopped } = _a;
    if (hasError) {
      subscriber.error(thrownError);
    } else if (isStopped) {
      subscriber.complete();
    }
  };
  Subject.prototype.asObservable = function() {
    var observable = new Observable;
    observable.source = this;
    return observable;
  };
  Subject.create = function(destination, source) {
    return new AnonymousSubject(destination, source);
  };
  return Subject;
}(Observable);
var AnonymousSubject = function(_super) {
  __extends(AnonymousSubject, _super);
  function AnonymousSubject(destination, source) {
    var _this = _super.call(this) || this;
    _this.destination = destination;
    _this.source = source;
    return _this;
  }
  AnonymousSubject.prototype.next = function(value) {
    var _a, _b;
    (_b = (_a = this.destination) === null || _a === undefined ? undefined : _a.next) === null || _b === undefined || _b.call(_a, value);
  };
  AnonymousSubject.prototype.error = function(err) {
    var _a, _b;
    (_b = (_a = this.destination) === null || _a === undefined ? undefined : _a.error) === null || _b === undefined || _b.call(_a, err);
  };
  AnonymousSubject.prototype.complete = function() {
    var _a, _b;
    (_b = (_a = this.destination) === null || _a === undefined ? undefined : _a.complete) === null || _b === undefined || _b.call(_a);
  };
  AnonymousSubject.prototype._subscribe = function(subscriber) {
    var _a, _b;
    return (_b = (_a = this.source) === null || _a === undefined ? undefined : _a.subscribe(subscriber)) !== null && _b !== undefined ? _b : EMPTY_SUBSCRIPTION;
  };
  return AnonymousSubject;
}(Subject);
// node_modules/rxjs/dist/esm5/internal/BehaviorSubject.js
var BehaviorSubject = function(_super) {
  __extends(BehaviorSubject, _super);
  function BehaviorSubject(_value) {
    var _this = _super.call(this) || this;
    _this._value = _value;
    return _this;
  }
  Object.defineProperty(BehaviorSubject.prototype, "value", {
    get: function() {
      return this.getValue();
    },
    enumerable: false,
    configurable: true
  });
  BehaviorSubject.prototype._subscribe = function(subscriber) {
    var subscription = _super.prototype._subscribe.call(this, subscriber);
    !subscription.closed && subscriber.next(this._value);
    return subscription;
  };
  BehaviorSubject.prototype.getValue = function() {
    var _a = this, { hasError, thrownError, _value } = _a;
    if (hasError) {
      throw thrownError;
    }
    this._throwIfClosed();
    return _value;
  };
  BehaviorSubject.prototype.next = function(value) {
    _super.prototype.next.call(this, this._value = value);
  };
  return BehaviorSubject;
}(Subject);
// node_modules/rxjs/dist/esm5/internal/scheduler/dateTimestampProvider.js
var dateTimestampProvider = {
  now: function() {
    return (dateTimestampProvider.delegate || Date).now();
  },
  delegate: undefined
};

// node_modules/rxjs/dist/esm5/internal/ReplaySubject.js
var ReplaySubject = function(_super) {
  __extends(ReplaySubject, _super);
  function ReplaySubject(_bufferSize, _windowTime, _timestampProvider) {
    if (_bufferSize === undefined) {
      _bufferSize = Infinity;
    }
    if (_windowTime === undefined) {
      _windowTime = Infinity;
    }
    if (_timestampProvider === undefined) {
      _timestampProvider = dateTimestampProvider;
    }
    var _this = _super.call(this) || this;
    _this._bufferSize = _bufferSize;
    _this._windowTime = _windowTime;
    _this._timestampProvider = _timestampProvider;
    _this._buffer = [];
    _this._infiniteTimeWindow = true;
    _this._infiniteTimeWindow = _windowTime === Infinity;
    _this._bufferSize = Math.max(1, _bufferSize);
    _this._windowTime = Math.max(1, _windowTime);
    return _this;
  }
  ReplaySubject.prototype.next = function(value) {
    var _a = this, { isStopped, _buffer, _infiniteTimeWindow, _timestampProvider, _windowTime } = _a;
    if (!isStopped) {
      _buffer.push(value);
      !_infiniteTimeWindow && _buffer.push(_timestampProvider.now() + _windowTime);
    }
    this._trimBuffer();
    _super.prototype.next.call(this, value);
  };
  ReplaySubject.prototype._subscribe = function(subscriber) {
    this._throwIfClosed();
    this._trimBuffer();
    var subscription = this._innerSubscribe(subscriber);
    var _a = this, { _infiniteTimeWindow, _buffer } = _a;
    var copy = _buffer.slice();
    for (var i = 0;i < copy.length && !subscriber.closed; i += _infiniteTimeWindow ? 1 : 2) {
      subscriber.next(copy[i]);
    }
    this._checkFinalizedStatuses(subscriber);
    return subscription;
  };
  ReplaySubject.prototype._trimBuffer = function() {
    var _a = this, { _bufferSize, _timestampProvider, _buffer, _infiniteTimeWindow } = _a;
    var adjustedBufferSize = (_infiniteTimeWindow ? 1 : 2) * _bufferSize;
    _bufferSize < Infinity && adjustedBufferSize < _buffer.length && _buffer.splice(0, _buffer.length - adjustedBufferSize);
    if (!_infiniteTimeWindow) {
      var now = _timestampProvider.now();
      var last = 0;
      for (var i = 1;i < _buffer.length && _buffer[i] <= now; i += 2) {
        last = i;
      }
      last && _buffer.splice(0, last + 1);
    }
  };
  return ReplaySubject;
}(Subject);
// node_modules/rxjs/dist/esm5/internal/util/isObservable.js
function isObservable(obj) {
  return !!obj && (obj instanceof Observable || isFunction(obj.lift) && isFunction(obj.subscribe));
}
// node_modules/rxjs/dist/esm5/internal/util/EmptyError.js
var EmptyError = createErrorClass(function(_super) {
  return function EmptyErrorImpl() {
    _super(this);
    this.name = "EmptyError";
    this.message = "no elements in sequence";
  };
});

// node_modules/rxjs/dist/esm5/internal/lastValueFrom.js
function lastValueFrom(source, config) {
  var hasConfig = typeof config === "object";
  return new Promise(function(resolve, reject) {
    var _hasValue = false;
    var _value;
    source.subscribe({
      next: function(value) {
        _value = value;
        _hasValue = true;
      },
      error: reject,
      complete: function() {
        if (_hasValue) {
          resolve(_value);
        } else if (hasConfig) {
          resolve(config.defaultValue);
        } else {
          reject(new EmptyError);
        }
      }
    });
  });
}
// node_modules/rxjs/dist/esm5/internal/firstValueFrom.js
function firstValueFrom(source, config) {
  var hasConfig = typeof config === "object";
  return new Promise(function(resolve, reject) {
    var subscriber = new SafeSubscriber({
      next: function(value) {
        resolve(value);
        subscriber.unsubscribe();
      },
      error: reject,
      complete: function() {
        if (hasConfig) {
          resolve(config.defaultValue);
        } else {
          reject(new EmptyError);
        }
      }
    });
    source.subscribe(subscriber);
  });
}
// node_modules/rxjs/dist/esm5/internal/scheduler/Action.js
var Action = function(_super) {
  __extends(Action, _super);
  function Action(scheduler, work) {
    return _super.call(this) || this;
  }
  Action.prototype.schedule = function(state, delay) {
    if (delay === undefined) {
      delay = 0;
    }
    return this;
  };
  return Action;
}(Subscription);

// node_modules/rxjs/dist/esm5/internal/scheduler/intervalProvider.js
var intervalProvider = {
  setInterval: function(handler, timeout) {
    var args = [];
    for (var _i = 2;_i < arguments.length; _i++) {
      args[_i - 2] = arguments[_i];
    }
    var delegate = intervalProvider.delegate;
    if (delegate === null || delegate === undefined ? undefined : delegate.setInterval) {
      return delegate.setInterval.apply(delegate, __spreadArray([handler, timeout], __read(args)));
    }
    return setInterval.apply(undefined, __spreadArray([handler, timeout], __read(args)));
  },
  clearInterval: function(handle) {
    var delegate = intervalProvider.delegate;
    return ((delegate === null || delegate === undefined ? undefined : delegate.clearInterval) || clearInterval)(handle);
  },
  delegate: undefined
};

// node_modules/rxjs/dist/esm5/internal/scheduler/AsyncAction.js
var AsyncAction = function(_super) {
  __extends(AsyncAction, _super);
  function AsyncAction(scheduler, work) {
    var _this = _super.call(this, scheduler, work) || this;
    _this.scheduler = scheduler;
    _this.work = work;
    _this.pending = false;
    return _this;
  }
  AsyncAction.prototype.schedule = function(state, delay) {
    var _a;
    if (delay === undefined) {
      delay = 0;
    }
    if (this.closed) {
      return this;
    }
    this.state = state;
    var id = this.id;
    var scheduler = this.scheduler;
    if (id != null) {
      this.id = this.recycleAsyncId(scheduler, id, delay);
    }
    this.pending = true;
    this.delay = delay;
    this.id = (_a = this.id) !== null && _a !== undefined ? _a : this.requestAsyncId(scheduler, this.id, delay);
    return this;
  };
  AsyncAction.prototype.requestAsyncId = function(scheduler, _id, delay) {
    if (delay === undefined) {
      delay = 0;
    }
    return intervalProvider.setInterval(scheduler.flush.bind(scheduler, this), delay);
  };
  AsyncAction.prototype.recycleAsyncId = function(_scheduler, id, delay) {
    if (delay === undefined) {
      delay = 0;
    }
    if (delay != null && this.delay === delay && this.pending === false) {
      return id;
    }
    if (id != null) {
      intervalProvider.clearInterval(id);
    }
    return;
  };
  AsyncAction.prototype.execute = function(state, delay) {
    if (this.closed) {
      return new Error("executing a cancelled action");
    }
    this.pending = false;
    var error = this._execute(state, delay);
    if (error) {
      return error;
    } else if (this.pending === false && this.id != null) {
      this.id = this.recycleAsyncId(this.scheduler, this.id, null);
    }
  };
  AsyncAction.prototype._execute = function(state, _delay) {
    var errored = false;
    var errorValue;
    try {
      this.work(state);
    } catch (e) {
      errored = true;
      errorValue = e ? e : new Error("Scheduled action threw falsy error");
    }
    if (errored) {
      this.unsubscribe();
      return errorValue;
    }
  };
  AsyncAction.prototype.unsubscribe = function() {
    if (!this.closed) {
      var _a = this, { id, scheduler } = _a;
      var actions = scheduler.actions;
      this.work = this.state = this.scheduler = null;
      this.pending = false;
      arrRemove(actions, this);
      if (id != null) {
        this.id = this.recycleAsyncId(scheduler, id, null);
      }
      this.delay = null;
      _super.prototype.unsubscribe.call(this);
    }
  };
  return AsyncAction;
}(Action);

// node_modules/rxjs/dist/esm5/internal/Scheduler.js
var Scheduler = function() {
  function Scheduler(schedulerActionCtor, now) {
    if (now === undefined) {
      now = Scheduler.now;
    }
    this.schedulerActionCtor = schedulerActionCtor;
    this.now = now;
  }
  Scheduler.prototype.schedule = function(work, delay, state) {
    if (delay === undefined) {
      delay = 0;
    }
    return new this.schedulerActionCtor(this, work).schedule(state, delay);
  };
  Scheduler.now = dateTimestampProvider.now;
  return Scheduler;
}();

// node_modules/rxjs/dist/esm5/internal/scheduler/AsyncScheduler.js
var AsyncScheduler = function(_super) {
  __extends(AsyncScheduler, _super);
  function AsyncScheduler(SchedulerAction, now) {
    if (now === undefined) {
      now = Scheduler.now;
    }
    var _this = _super.call(this, SchedulerAction, now) || this;
    _this.actions = [];
    _this._active = false;
    return _this;
  }
  AsyncScheduler.prototype.flush = function(action) {
    var actions = this.actions;
    if (this._active) {
      actions.push(action);
      return;
    }
    var error;
    this._active = true;
    do {
      if (error = action.execute(action.state, action.delay)) {
        break;
      }
    } while (action = actions.shift());
    this._active = false;
    if (error) {
      while (action = actions.shift()) {
        action.unsubscribe();
      }
      throw error;
    }
  };
  return AsyncScheduler;
}(Scheduler);

// node_modules/rxjs/dist/esm5/internal/scheduler/async.js
var asyncScheduler = new AsyncScheduler(AsyncAction);
var async = asyncScheduler;

// node_modules/rxjs/dist/esm5/internal/util/isDate.js
function isValidDate(value) {
  return value instanceof Date && !isNaN(value);
}

// node_modules/rxjs/dist/esm5/internal/util/lift.js
function hasLift(source) {
  return isFunction(source === null || source === undefined ? undefined : source.lift);
}
function operate(init) {
  return function(source) {
    if (hasLift(source)) {
      return source.lift(function(liftedSource) {
        try {
          return init(liftedSource, this);
        } catch (err) {
          this.error(err);
        }
      });
    }
    throw new TypeError("Unable to lift unknown Observable type");
  };
}

// node_modules/rxjs/dist/esm5/internal/util/isArrayLike.js
var isArrayLike = function(x) {
  return x && typeof x.length === "number" && typeof x !== "function";
};

// node_modules/rxjs/dist/esm5/internal/util/isPromise.js
function isPromise(value) {
  return isFunction(value === null || value === undefined ? undefined : value.then);
}

// node_modules/rxjs/dist/esm5/internal/util/isInteropObservable.js
function isInteropObservable(input) {
  return isFunction(input[observable]);
}

// node_modules/rxjs/dist/esm5/internal/util/isAsyncIterable.js
function isAsyncIterable(obj) {
  return Symbol.asyncIterator && isFunction(obj === null || obj === undefined ? undefined : obj[Symbol.asyncIterator]);
}

// node_modules/rxjs/dist/esm5/internal/util/throwUnobservableError.js
function createInvalidObservableTypeError(input) {
  return new TypeError("You provided " + (input !== null && typeof input === "object" ? "an invalid object" : "'" + input + "'") + " where a stream was expected. You can provide an Observable, Promise, ReadableStream, Array, AsyncIterable, or Iterable.");
}

// node_modules/rxjs/dist/esm5/internal/symbol/iterator.js
function getSymbolIterator() {
  if (typeof Symbol !== "function" || !Symbol.iterator) {
    return "@@iterator";
  }
  return Symbol.iterator;
}
var iterator = getSymbolIterator();

// node_modules/rxjs/dist/esm5/internal/util/isIterable.js
function isIterable(input) {
  return isFunction(input === null || input === undefined ? undefined : input[iterator]);
}

// node_modules/rxjs/dist/esm5/internal/util/isReadableStreamLike.js
function readableStreamLikeToAsyncGenerator(readableStream) {
  return __asyncGenerator(this, arguments, function readableStreamLikeToAsyncGenerator_1() {
    var reader, _a, value, done;
    return __generator(this, function(_b) {
      switch (_b.label) {
        case 0:
          reader = readableStream.getReader();
          _b.label = 1;
        case 1:
          _b.trys.push([1, , 9, 10]);
          _b.label = 2;
        case 2:
          if (false)
            ;
          return [4, __await(reader.read())];
        case 3:
          _a = _b.sent(), value = _a.value, done = _a.done;
          if (!done)
            return [3, 5];
          return [4, __await(undefined)];
        case 4:
          return [2, _b.sent()];
        case 5:
          return [4, __await(value)];
        case 6:
          return [4, _b.sent()];
        case 7:
          _b.sent();
          return [3, 2];
        case 8:
          return [3, 10];
        case 9:
          reader.releaseLock();
          return [7];
        case 10:
          return [2];
      }
    });
  });
}
function isReadableStreamLike(obj) {
  return isFunction(obj === null || obj === undefined ? undefined : obj.getReader);
}

// node_modules/rxjs/dist/esm5/internal/observable/innerFrom.js
function innerFrom(input) {
  if (input instanceof Observable) {
    return input;
  }
  if (input != null) {
    if (isInteropObservable(input)) {
      return fromInteropObservable(input);
    }
    if (isArrayLike(input)) {
      return fromArrayLike(input);
    }
    if (isPromise(input)) {
      return fromPromise(input);
    }
    if (isAsyncIterable(input)) {
      return fromAsyncIterable(input);
    }
    if (isIterable(input)) {
      return fromIterable(input);
    }
    if (isReadableStreamLike(input)) {
      return fromReadableStreamLike(input);
    }
  }
  throw createInvalidObservableTypeError(input);
}
function fromInteropObservable(obj) {
  return new Observable(function(subscriber) {
    var obs = obj[observable]();
    if (isFunction(obs.subscribe)) {
      return obs.subscribe(subscriber);
    }
    throw new TypeError("Provided object does not correctly implement Symbol.observable");
  });
}
function fromArrayLike(array) {
  return new Observable(function(subscriber) {
    for (var i = 0;i < array.length && !subscriber.closed; i++) {
      subscriber.next(array[i]);
    }
    subscriber.complete();
  });
}
function fromPromise(promise) {
  return new Observable(function(subscriber) {
    promise.then(function(value) {
      if (!subscriber.closed) {
        subscriber.next(value);
        subscriber.complete();
      }
    }, function(err) {
      return subscriber.error(err);
    }).then(null, reportUnhandledError);
  });
}
function fromIterable(iterable) {
  return new Observable(function(subscriber) {
    var e_1, _a;
    try {
      for (var iterable_1 = __values(iterable), iterable_1_1 = iterable_1.next();!iterable_1_1.done; iterable_1_1 = iterable_1.next()) {
        var value = iterable_1_1.value;
        subscriber.next(value);
        if (subscriber.closed) {
          return;
        }
      }
    } catch (e_1_1) {
      e_1 = { error: e_1_1 };
    } finally {
      try {
        if (iterable_1_1 && !iterable_1_1.done && (_a = iterable_1.return))
          _a.call(iterable_1);
      } finally {
        if (e_1)
          throw e_1.error;
      }
    }
    subscriber.complete();
  });
}
function fromAsyncIterable(asyncIterable) {
  return new Observable(function(subscriber) {
    process2(asyncIterable, subscriber).catch(function(err) {
      return subscriber.error(err);
    });
  });
}
function fromReadableStreamLike(readableStream) {
  return fromAsyncIterable(readableStreamLikeToAsyncGenerator(readableStream));
}
function process2(asyncIterable, subscriber) {
  var asyncIterable_1, asyncIterable_1_1;
  var e_2, _a;
  return __awaiter(this, undefined, undefined, function() {
    var value, e_2_1;
    return __generator(this, function(_b) {
      switch (_b.label) {
        case 0:
          _b.trys.push([0, 5, 6, 11]);
          asyncIterable_1 = __asyncValues(asyncIterable);
          _b.label = 1;
        case 1:
          return [4, asyncIterable_1.next()];
        case 2:
          if (!(asyncIterable_1_1 = _b.sent(), !asyncIterable_1_1.done))
            return [3, 4];
          value = asyncIterable_1_1.value;
          subscriber.next(value);
          if (subscriber.closed) {
            return [2];
          }
          _b.label = 3;
        case 3:
          return [3, 1];
        case 4:
          return [3, 11];
        case 5:
          e_2_1 = _b.sent();
          e_2 = { error: e_2_1 };
          return [3, 11];
        case 6:
          _b.trys.push([6, , 9, 10]);
          if (!(asyncIterable_1_1 && !asyncIterable_1_1.done && (_a = asyncIterable_1.return)))
            return [3, 8];
          return [4, _a.call(asyncIterable_1)];
        case 7:
          _b.sent();
          _b.label = 8;
        case 8:
          return [3, 10];
        case 9:
          if (e_2)
            throw e_2.error;
          return [7];
        case 10:
          return [7];
        case 11:
          subscriber.complete();
          return [2];
      }
    });
  });
}

// node_modules/rxjs/dist/esm5/internal/operators/OperatorSubscriber.js
function createOperatorSubscriber(destination, onNext, onComplete, onError, onFinalize) {
  return new OperatorSubscriber(destination, onNext, onComplete, onError, onFinalize);
}
var OperatorSubscriber = function(_super) {
  __extends(OperatorSubscriber, _super);
  function OperatorSubscriber(destination, onNext, onComplete, onError, onFinalize, shouldUnsubscribe) {
    var _this = _super.call(this, destination) || this;
    _this.onFinalize = onFinalize;
    _this.shouldUnsubscribe = shouldUnsubscribe;
    _this._next = onNext ? function(value) {
      try {
        onNext(value);
      } catch (err) {
        destination.error(err);
      }
    } : _super.prototype._next;
    _this._error = onError ? function(err) {
      try {
        onError(err);
      } catch (err) {
        destination.error(err);
      } finally {
        this.unsubscribe();
      }
    } : _super.prototype._error;
    _this._complete = onComplete ? function() {
      try {
        onComplete();
      } catch (err) {
        destination.error(err);
      } finally {
        this.unsubscribe();
      }
    } : _super.prototype._complete;
    return _this;
  }
  OperatorSubscriber.prototype.unsubscribe = function() {
    var _a;
    if (!this.shouldUnsubscribe || this.shouldUnsubscribe()) {
      var closed_1 = this.closed;
      _super.prototype.unsubscribe.call(this);
      !closed_1 && ((_a = this.onFinalize) === null || _a === undefined || _a.call(this));
    }
  };
  return OperatorSubscriber;
}(Subscriber);

// node_modules/rxjs/dist/esm5/internal/util/executeSchedule.js
function executeSchedule(parentSubscription, scheduler, work, delay, repeat) {
  if (delay === undefined) {
    delay = 0;
  }
  if (repeat === undefined) {
    repeat = false;
  }
  var scheduleSubscription = scheduler.schedule(function() {
    work();
    if (repeat) {
      parentSubscription.add(this.schedule(null, delay));
    } else {
      this.unsubscribe();
    }
  }, delay);
  parentSubscription.add(scheduleSubscription);
  if (!repeat) {
    return scheduleSubscription;
  }
}

// node_modules/rxjs/dist/esm5/internal/operators/timeout.js
var TimeoutError = createErrorClass(function(_super) {
  return function TimeoutErrorImpl(info) {
    if (info === undefined) {
      info = null;
    }
    _super(this);
    this.message = "Timeout has occurred";
    this.name = "TimeoutError";
    this.info = info;
  };
});
function timeout(config, schedulerArg) {
  var _a = isValidDate(config) ? { first: config } : typeof config === "number" ? { each: config } : config, { first, each, with: _b } = _a, _with = _b === undefined ? timeoutErrorFactory : _b, _c = _a.scheduler, scheduler = _c === undefined ? schedulerArg !== null && schedulerArg !== undefined ? schedulerArg : asyncScheduler : _c, _d = _a.meta, meta = _d === undefined ? null : _d;
  if (first == null && each == null) {
    throw new TypeError("No timeout provided.");
  }
  return operate(function(source, subscriber) {
    var originalSourceSubscription;
    var timerSubscription;
    var lastValue = null;
    var seen = 0;
    var startTimer = function(delay) {
      timerSubscription = executeSchedule(subscriber, scheduler, function() {
        try {
          originalSourceSubscription.unsubscribe();
          innerFrom(_with({
            meta,
            lastValue,
            seen
          })).subscribe(subscriber);
        } catch (err) {
          subscriber.error(err);
        }
      }, delay);
    };
    originalSourceSubscription = source.subscribe(createOperatorSubscriber(subscriber, function(value) {
      timerSubscription === null || timerSubscription === undefined || timerSubscription.unsubscribe();
      seen++;
      subscriber.next(lastValue = value);
      each > 0 && startTimer(each);
    }, undefined, undefined, function() {
      if (!(timerSubscription === null || timerSubscription === undefined ? undefined : timerSubscription.closed)) {
        timerSubscription === null || timerSubscription === undefined || timerSubscription.unsubscribe();
      }
      lastValue = null;
    }));
    !seen && startTimer(first != null ? typeof first === "number" ? first : +first - scheduler.now() : each);
  });
}
function timeoutErrorFactory(info) {
  throw new TimeoutError(info);
}
// node_modules/rxjs/dist/esm5/internal/util/argsArgArrayOrObject.js
var isArray = Array.isArray;
var getPrototypeOf = Object.getPrototypeOf;
var objectProto = Object.prototype;
var getKeys = Object.keys;
function argsArgArrayOrObject(args) {
  if (args.length === 1) {
    var first_1 = args[0];
    if (isArray(first_1)) {
      return { args: first_1, keys: null };
    }
    if (isPOJO(first_1)) {
      var keys = getKeys(first_1);
      return {
        args: keys.map(function(key) {
          return first_1[key];
        }),
        keys
      };
    }
  }
  return { args, keys: null };
}
function isPOJO(obj) {
  return obj && typeof obj === "object" && getPrototypeOf(obj) === objectProto;
}

// node_modules/rxjs/dist/esm5/internal/operators/observeOn.js
function observeOn(scheduler, delay) {
  if (delay === undefined) {
    delay = 0;
  }
  return operate(function(source, subscriber) {
    source.subscribe(createOperatorSubscriber(subscriber, function(value) {
      return executeSchedule(subscriber, scheduler, function() {
        return subscriber.next(value);
      }, delay);
    }, function() {
      return executeSchedule(subscriber, scheduler, function() {
        return subscriber.complete();
      }, delay);
    }, function(err) {
      return executeSchedule(subscriber, scheduler, function() {
        return subscriber.error(err);
      }, delay);
    }));
  });
}

// node_modules/rxjs/dist/esm5/internal/operators/subscribeOn.js
function subscribeOn(scheduler, delay) {
  if (delay === undefined) {
    delay = 0;
  }
  return operate(function(source, subscriber) {
    subscriber.add(scheduler.schedule(function() {
      return source.subscribe(subscriber);
    }, delay));
  });
}

// node_modules/rxjs/dist/esm5/internal/scheduled/scheduleObservable.js
function scheduleObservable(input, scheduler) {
  return innerFrom(input).pipe(subscribeOn(scheduler), observeOn(scheduler));
}

// node_modules/rxjs/dist/esm5/internal/scheduled/schedulePromise.js
function schedulePromise(input, scheduler) {
  return innerFrom(input).pipe(subscribeOn(scheduler), observeOn(scheduler));
}

// node_modules/rxjs/dist/esm5/internal/scheduled/scheduleArray.js
function scheduleArray(input, scheduler) {
  return new Observable(function(subscriber) {
    var i = 0;
    return scheduler.schedule(function() {
      if (i === input.length) {
        subscriber.complete();
      } else {
        subscriber.next(input[i++]);
        if (!subscriber.closed) {
          this.schedule();
        }
      }
    });
  });
}

// node_modules/rxjs/dist/esm5/internal/scheduled/scheduleIterable.js
function scheduleIterable(input, scheduler) {
  return new Observable(function(subscriber) {
    var iterator2;
    executeSchedule(subscriber, scheduler, function() {
      iterator2 = input[iterator]();
      executeSchedule(subscriber, scheduler, function() {
        var _a;
        var value;
        var done;
        try {
          _a = iterator2.next(), value = _a.value, done = _a.done;
        } catch (err) {
          subscriber.error(err);
          return;
        }
        if (done) {
          subscriber.complete();
        } else {
          subscriber.next(value);
        }
      }, 0, true);
    });
    return function() {
      return isFunction(iterator2 === null || iterator2 === undefined ? undefined : iterator2.return) && iterator2.return();
    };
  });
}

// node_modules/rxjs/dist/esm5/internal/scheduled/scheduleAsyncIterable.js
function scheduleAsyncIterable(input, scheduler) {
  if (!input) {
    throw new Error("Iterable cannot be null");
  }
  return new Observable(function(subscriber) {
    executeSchedule(subscriber, scheduler, function() {
      var iterator = input[Symbol.asyncIterator]();
      executeSchedule(subscriber, scheduler, function() {
        iterator.next().then(function(result) {
          if (result.done) {
            subscriber.complete();
          } else {
            subscriber.next(result.value);
          }
        });
      }, 0, true);
    });
  });
}

// node_modules/rxjs/dist/esm5/internal/scheduled/scheduleReadableStreamLike.js
function scheduleReadableStreamLike(input, scheduler) {
  return scheduleAsyncIterable(readableStreamLikeToAsyncGenerator(input), scheduler);
}

// node_modules/rxjs/dist/esm5/internal/scheduled/scheduled.js
function scheduled(input, scheduler) {
  if (input != null) {
    if (isInteropObservable(input)) {
      return scheduleObservable(input, scheduler);
    }
    if (isArrayLike(input)) {
      return scheduleArray(input, scheduler);
    }
    if (isPromise(input)) {
      return schedulePromise(input, scheduler);
    }
    if (isAsyncIterable(input)) {
      return scheduleAsyncIterable(input, scheduler);
    }
    if (isIterable(input)) {
      return scheduleIterable(input, scheduler);
    }
    if (isReadableStreamLike(input)) {
      return scheduleReadableStreamLike(input, scheduler);
    }
  }
  throw createInvalidObservableTypeError(input);
}

// node_modules/rxjs/dist/esm5/internal/observable/from.js
function from(input, scheduler) {
  return scheduler ? scheduled(input, scheduler) : innerFrom(input);
}

// node_modules/rxjs/dist/esm5/internal/operators/map.js
function map(project, thisArg) {
  return operate(function(source, subscriber) {
    var index = 0;
    source.subscribe(createOperatorSubscriber(subscriber, function(value) {
      subscriber.next(project.call(thisArg, value, index++));
    }));
  });
}

// node_modules/rxjs/dist/esm5/internal/util/mapOneOrManyArgs.js
var isArray2 = Array.isArray;
function callOrApply(fn, args) {
  return isArray2(args) ? fn.apply(undefined, __spreadArray([], __read(args))) : fn(args);
}
function mapOneOrManyArgs(fn) {
  return map(function(args) {
    return callOrApply(fn, args);
  });
}

// node_modules/rxjs/dist/esm5/internal/util/isScheduler.js
function isScheduler(value) {
  return value && isFunction(value.schedule);
}

// node_modules/rxjs/dist/esm5/internal/util/args.js
function last(arr) {
  return arr[arr.length - 1];
}
function popResultSelector(args) {
  return isFunction(last(args)) ? args.pop() : undefined;
}
function popScheduler(args) {
  return isScheduler(last(args)) ? args.pop() : undefined;
}
function popNumber(args, defaultValue) {
  return typeof last(args) === "number" ? args.pop() : defaultValue;
}

// node_modules/rxjs/dist/esm5/internal/util/createObject.js
function createObject(keys, values) {
  return keys.reduce(function(result, key, i) {
    return result[key] = values[i], result;
  }, {});
}

// node_modules/rxjs/dist/esm5/internal/observable/combineLatest.js
function combineLatest() {
  var args = [];
  for (var _i = 0;_i < arguments.length; _i++) {
    args[_i] = arguments[_i];
  }
  var scheduler = popScheduler(args);
  var resultSelector = popResultSelector(args);
  var _a = argsArgArrayOrObject(args), { args: observables, keys } = _a;
  if (observables.length === 0) {
    return from([], scheduler);
  }
  var result = new Observable(combineLatestInit(observables, scheduler, keys ? function(values) {
    return createObject(keys, values);
  } : identity));
  return resultSelector ? result.pipe(mapOneOrManyArgs(resultSelector)) : result;
}
function combineLatestInit(observables, scheduler, valueTransform) {
  if (valueTransform === undefined) {
    valueTransform = identity;
  }
  return function(subscriber) {
    maybeSchedule(scheduler, function() {
      var length = observables.length;
      var values = new Array(length);
      var active = length;
      var remainingFirstValues = length;
      var _loop_1 = function(i) {
        maybeSchedule(scheduler, function() {
          var source = from(observables[i], scheduler);
          var hasFirstValue = false;
          source.subscribe(createOperatorSubscriber(subscriber, function(value) {
            values[i] = value;
            if (!hasFirstValue) {
              hasFirstValue = true;
              remainingFirstValues--;
            }
            if (!remainingFirstValues) {
              subscriber.next(valueTransform(values.slice()));
            }
          }, function() {
            if (!--active) {
              subscriber.complete();
            }
          }));
        }, subscriber);
      };
      for (var i = 0;i < length; i++) {
        _loop_1(i);
      }
    }, subscriber);
  };
}
function maybeSchedule(scheduler, execute, subscription) {
  if (scheduler) {
    executeSchedule(subscription, scheduler, execute);
  } else {
    execute();
  }
}
// node_modules/rxjs/dist/esm5/internal/operators/mergeInternals.js
function mergeInternals(source, subscriber, project, concurrent, onBeforeNext, expand, innerSubScheduler, additionalFinalizer) {
  var buffer = [];
  var active = 0;
  var index = 0;
  var isComplete = false;
  var checkComplete = function() {
    if (isComplete && !buffer.length && !active) {
      subscriber.complete();
    }
  };
  var outerNext = function(value) {
    return active < concurrent ? doInnerSub(value) : buffer.push(value);
  };
  var doInnerSub = function(value) {
    expand && subscriber.next(value);
    active++;
    var innerComplete = false;
    innerFrom(project(value, index++)).subscribe(createOperatorSubscriber(subscriber, function(innerValue) {
      onBeforeNext === null || onBeforeNext === undefined || onBeforeNext(innerValue);
      if (expand) {
        outerNext(innerValue);
      } else {
        subscriber.next(innerValue);
      }
    }, function() {
      innerComplete = true;
    }, undefined, function() {
      if (innerComplete) {
        try {
          active--;
          var _loop_1 = function() {
            var bufferedValue = buffer.shift();
            if (innerSubScheduler) {
              executeSchedule(subscriber, innerSubScheduler, function() {
                return doInnerSub(bufferedValue);
              });
            } else {
              doInnerSub(bufferedValue);
            }
          };
          while (buffer.length && active < concurrent) {
            _loop_1();
          }
          checkComplete();
        } catch (err) {
          subscriber.error(err);
        }
      }
    }));
  };
  source.subscribe(createOperatorSubscriber(subscriber, outerNext, function() {
    isComplete = true;
    checkComplete();
  }));
  return function() {
    additionalFinalizer === null || additionalFinalizer === undefined || additionalFinalizer();
  };
}

// node_modules/rxjs/dist/esm5/internal/operators/mergeMap.js
function mergeMap(project, resultSelector, concurrent) {
  if (concurrent === undefined) {
    concurrent = Infinity;
  }
  if (isFunction(resultSelector)) {
    return mergeMap(function(a, i) {
      return map(function(b, ii) {
        return resultSelector(a, b, i, ii);
      })(innerFrom(project(a, i)));
    }, concurrent);
  } else if (typeof resultSelector === "number") {
    concurrent = resultSelector;
  }
  return operate(function(source, subscriber) {
    return mergeInternals(source, subscriber, project, concurrent);
  });
}

// node_modules/rxjs/dist/esm5/internal/operators/mergeAll.js
function mergeAll(concurrent) {
  if (concurrent === undefined) {
    concurrent = Infinity;
  }
  return mergeMap(identity, concurrent);
}

// node_modules/rxjs/dist/esm5/internal/operators/concatAll.js
function concatAll() {
  return mergeAll(1);
}

// node_modules/rxjs/dist/esm5/internal/observable/concat.js
function concat() {
  var args = [];
  for (var _i = 0;_i < arguments.length; _i++) {
    args[_i] = arguments[_i];
  }
  return concatAll()(from(args, popScheduler(args)));
}
// node_modules/rxjs/dist/esm5/internal/observable/defer.js
function defer(observableFactory) {
  return new Observable(function(subscriber) {
    innerFrom(observableFactory()).subscribe(subscriber);
  });
}
// node_modules/rxjs/dist/esm5/internal/observable/empty.js
var EMPTY = new Observable(function(subscriber) {
  return subscriber.complete();
});

// node_modules/rxjs/dist/esm5/internal/observable/merge.js
function merge() {
  var args = [];
  for (var _i = 0;_i < arguments.length; _i++) {
    args[_i] = arguments[_i];
  }
  var scheduler = popScheduler(args);
  var concurrent = popNumber(args, Infinity);
  var sources = args;
  return !sources.length ? EMPTY : sources.length === 1 ? innerFrom(sources[0]) : mergeAll(concurrent)(from(sources, scheduler));
}
// node_modules/rxjs/dist/esm5/internal/observable/of.js
function of() {
  var args = [];
  for (var _i = 0;_i < arguments.length; _i++) {
    args[_i] = arguments[_i];
  }
  var scheduler = popScheduler(args);
  return from(args, scheduler);
}
// node_modules/rxjs/dist/esm5/internal/observable/throwError.js
function throwError(errorOrErrorFactory, scheduler) {
  var errorFactory = isFunction(errorOrErrorFactory) ? errorOrErrorFactory : function() {
    return errorOrErrorFactory;
  };
  var init = function(subscriber) {
    return subscriber.error(errorFactory());
  };
  return new Observable(scheduler ? function(subscriber) {
    return scheduler.schedule(init, 0, subscriber);
  } : init);
}
// node_modules/rxjs/dist/esm5/internal/observable/timer.js
function timer(dueTime, intervalOrScheduler, scheduler) {
  if (dueTime === undefined) {
    dueTime = 0;
  }
  if (scheduler === undefined) {
    scheduler = async;
  }
  var intervalDuration = -1;
  if (intervalOrScheduler != null) {
    if (isScheduler(intervalOrScheduler)) {
      scheduler = intervalOrScheduler;
    } else {
      intervalDuration = intervalOrScheduler;
    }
  }
  return new Observable(function(subscriber) {
    var due = isValidDate(dueTime) ? +dueTime - scheduler.now() : dueTime;
    if (due < 0) {
      due = 0;
    }
    var n = 0;
    return scheduler.schedule(function() {
      if (!subscriber.closed) {
        subscriber.next(n++);
        if (0 <= intervalDuration) {
          this.schedule(undefined, intervalDuration);
        } else {
          subscriber.complete();
        }
      }
    }, due);
  });
}
// node_modules/rxjs/dist/esm5/internal/observable/never.js
var NEVER = new Observable(noop);
// node_modules/rxjs/dist/esm5/internal/operators/bufferTime.js
function bufferTime(bufferTimeSpan) {
  var _a, _b;
  var otherArgs = [];
  for (var _i = 1;_i < arguments.length; _i++) {
    otherArgs[_i - 1] = arguments[_i];
  }
  var scheduler = (_a = popScheduler(otherArgs)) !== null && _a !== undefined ? _a : asyncScheduler;
  var bufferCreationInterval = (_b = otherArgs[0]) !== null && _b !== undefined ? _b : null;
  var maxBufferSize = otherArgs[1] || Infinity;
  return operate(function(source, subscriber) {
    var bufferRecords = [];
    var restartOnEmit = false;
    var emit = function(record) {
      var { buffer, subs } = record;
      subs.unsubscribe();
      arrRemove(bufferRecords, record);
      subscriber.next(buffer);
      restartOnEmit && startBuffer();
    };
    var startBuffer = function() {
      if (bufferRecords) {
        var subs = new Subscription;
        subscriber.add(subs);
        var buffer = [];
        var record_1 = {
          buffer,
          subs
        };
        bufferRecords.push(record_1);
        executeSchedule(subs, scheduler, function() {
          return emit(record_1);
        }, bufferTimeSpan);
      }
    };
    if (bufferCreationInterval !== null && bufferCreationInterval >= 0) {
      executeSchedule(subscriber, scheduler, startBuffer, bufferCreationInterval, true);
    } else {
      restartOnEmit = true;
    }
    startBuffer();
    var bufferTimeSubscriber = createOperatorSubscriber(subscriber, function(value) {
      var e_1, _a;
      var recordsCopy = bufferRecords.slice();
      try {
        for (var recordsCopy_1 = __values(recordsCopy), recordsCopy_1_1 = recordsCopy_1.next();!recordsCopy_1_1.done; recordsCopy_1_1 = recordsCopy_1.next()) {
          var record = recordsCopy_1_1.value;
          var buffer = record.buffer;
          buffer.push(value);
          maxBufferSize <= buffer.length && emit(record);
        }
      } catch (e_1_1) {
        e_1 = { error: e_1_1 };
      } finally {
        try {
          if (recordsCopy_1_1 && !recordsCopy_1_1.done && (_a = recordsCopy_1.return))
            _a.call(recordsCopy_1);
        } finally {
          if (e_1)
            throw e_1.error;
        }
      }
    }, function() {
      while (bufferRecords === null || bufferRecords === undefined ? undefined : bufferRecords.length) {
        subscriber.next(bufferRecords.shift().buffer);
      }
      bufferTimeSubscriber === null || bufferTimeSubscriber === undefined || bufferTimeSubscriber.unsubscribe();
      subscriber.complete();
      subscriber.unsubscribe();
    }, undefined, function() {
      return bufferRecords = null;
    });
    source.subscribe(bufferTimeSubscriber);
  });
}
// node_modules/rxjs/dist/esm5/internal/operators/catchError.js
function catchError(selector) {
  return operate(function(source, subscriber) {
    var innerSub = null;
    var syncUnsub = false;
    var handledResult;
    innerSub = source.subscribe(createOperatorSubscriber(subscriber, undefined, undefined, function(err) {
      handledResult = innerFrom(selector(err, catchError(selector)(source)));
      if (innerSub) {
        innerSub.unsubscribe();
        innerSub = null;
        handledResult.subscribe(subscriber);
      } else {
        syncUnsub = true;
      }
    }));
    if (syncUnsub) {
      innerSub.unsubscribe();
      innerSub = null;
      handledResult.subscribe(subscriber);
    }
  });
}
// node_modules/rxjs/dist/esm5/internal/util/argsOrArgArray.js
var isArray3 = Array.isArray;
function argsOrArgArray(args) {
  return args.length === 1 && isArray3(args[0]) ? args[0] : args;
}

// node_modules/rxjs/dist/esm5/internal/operators/combineLatest.js
function combineLatest2() {
  var args = [];
  for (var _i = 0;_i < arguments.length; _i++) {
    args[_i] = arguments[_i];
  }
  var resultSelector = popResultSelector(args);
  return resultSelector ? pipe(combineLatest2.apply(undefined, __spreadArray([], __read(args))), mapOneOrManyArgs(resultSelector)) : operate(function(source, subscriber) {
    combineLatestInit(__spreadArray([source], __read(argsOrArgArray(args))))(subscriber);
  });
}

// node_modules/rxjs/dist/esm5/internal/operators/combineLatestWith.js
function combineLatestWith() {
  var otherSources = [];
  for (var _i = 0;_i < arguments.length; _i++) {
    otherSources[_i] = arguments[_i];
  }
  return combineLatest2.apply(undefined, __spreadArray([], __read(otherSources)));
}
// node_modules/rxjs/dist/esm5/internal/operators/concatMap.js
function concatMap(project, resultSelector) {
  return isFunction(resultSelector) ? mergeMap(project, resultSelector, 1) : mergeMap(project, 1);
}
// node_modules/rxjs/dist/esm5/internal/operators/concat.js
function concat2() {
  var args = [];
  for (var _i = 0;_i < arguments.length; _i++) {
    args[_i] = arguments[_i];
  }
  var scheduler = popScheduler(args);
  return operate(function(source, subscriber) {
    concatAll()(from(__spreadArray([source], __read(args)), scheduler)).subscribe(subscriber);
  });
}

// node_modules/rxjs/dist/esm5/internal/operators/concatWith.js
function concatWith() {
  var otherSources = [];
  for (var _i = 0;_i < arguments.length; _i++) {
    otherSources[_i] = arguments[_i];
  }
  return concat2.apply(undefined, __spreadArray([], __read(otherSources)));
}
// node_modules/rxjs/dist/esm5/internal/observable/fromSubscribable.js
function fromSubscribable(subscribable) {
  return new Observable(function(subscriber) {
    return subscribable.subscribe(subscriber);
  });
}

// node_modules/rxjs/dist/esm5/internal/operators/connect.js
var DEFAULT_CONFIG = {
  connector: function() {
    return new Subject;
  }
};
function connect(selector, config) {
  if (config === undefined) {
    config = DEFAULT_CONFIG;
  }
  var connector = config.connector;
  return operate(function(source, subscriber) {
    var subject = connector();
    innerFrom(selector(fromSubscribable(subject))).subscribe(subscriber);
    subscriber.add(source.subscribe(subject));
  });
}
// node_modules/rxjs/dist/esm5/internal/operators/defaultIfEmpty.js
function defaultIfEmpty(defaultValue) {
  return operate(function(source, subscriber) {
    var hasValue = false;
    source.subscribe(createOperatorSubscriber(subscriber, function(value) {
      hasValue = true;
      subscriber.next(value);
    }, function() {
      if (!hasValue) {
        subscriber.next(defaultValue);
      }
      subscriber.complete();
    }));
  });
}
// node_modules/rxjs/dist/esm5/internal/operators/distinctUntilChanged.js
function distinctUntilChanged(comparator, keySelector) {
  if (keySelector === undefined) {
    keySelector = identity;
  }
  comparator = comparator !== null && comparator !== undefined ? comparator : defaultCompare;
  return operate(function(source, subscriber) {
    var previousKey;
    var first = true;
    source.subscribe(createOperatorSubscriber(subscriber, function(value) {
      var currentKey = keySelector(value);
      if (first || !comparator(previousKey, currentKey)) {
        first = false;
        previousKey = currentKey;
        subscriber.next(value);
      }
    }));
  });
}
function defaultCompare(a, b) {
  return a === b;
}
// node_modules/rxjs/dist/esm5/internal/operators/endWith.js
function endWith() {
  var values = [];
  for (var _i = 0;_i < arguments.length; _i++) {
    values[_i] = arguments[_i];
  }
  return function(source) {
    return concat(source, of.apply(undefined, __spreadArray([], __read(values))));
  };
}
// node_modules/rxjs/dist/esm5/internal/operators/filter.js
function filter(predicate, thisArg) {
  return operate(function(source, subscriber) {
    var index = 0;
    source.subscribe(createOperatorSubscriber(subscriber, function(value) {
      return predicate.call(thisArg, value, index++) && subscriber.next(value);
    }));
  });
}
// node_modules/rxjs/dist/esm5/internal/operators/finalize.js
function finalize(callback) {
  return operate(function(source, subscriber) {
    try {
      source.subscribe(subscriber);
    } finally {
      subscriber.add(callback);
    }
  });
}
// node_modules/rxjs/dist/esm5/internal/operators/ignoreElements.js
function ignoreElements() {
  return operate(function(source, subscriber) {
    source.subscribe(createOperatorSubscriber(subscriber, noop));
  });
}
// node_modules/rxjs/dist/esm5/internal/operators/takeLast.js
function takeLast(count) {
  return count <= 0 ? function() {
    return EMPTY;
  } : operate(function(source, subscriber) {
    var buffer = [];
    source.subscribe(createOperatorSubscriber(subscriber, function(value) {
      buffer.push(value);
      count < buffer.length && buffer.shift();
    }, function() {
      var e_1, _a;
      try {
        for (var buffer_1 = __values(buffer), buffer_1_1 = buffer_1.next();!buffer_1_1.done; buffer_1_1 = buffer_1.next()) {
          var value = buffer_1_1.value;
          subscriber.next(value);
        }
      } catch (e_1_1) {
        e_1 = { error: e_1_1 };
      } finally {
        try {
          if (buffer_1_1 && !buffer_1_1.done && (_a = buffer_1.return))
            _a.call(buffer_1);
        } finally {
          if (e_1)
            throw e_1.error;
        }
      }
      subscriber.complete();
    }, undefined, function() {
      buffer = null;
    }));
  });
}

// node_modules/rxjs/dist/esm5/internal/operators/throwIfEmpty.js
function throwIfEmpty(errorFactory) {
  if (errorFactory === undefined) {
    errorFactory = defaultErrorFactory;
  }
  return operate(function(source, subscriber) {
    var hasValue = false;
    source.subscribe(createOperatorSubscriber(subscriber, function(value) {
      hasValue = true;
      subscriber.next(value);
    }, function() {
      return hasValue ? subscriber.complete() : subscriber.error(errorFactory());
    }));
  });
}
function defaultErrorFactory() {
  return new EmptyError;
}

// node_modules/rxjs/dist/esm5/internal/operators/last.js
function last2(predicate, defaultValue) {
  var hasDefaultValue = arguments.length >= 2;
  return function(source) {
    return source.pipe(predicate ? filter(function(v, i) {
      return predicate(v, i, source);
    }) : identity, takeLast(1), hasDefaultValue ? defaultIfEmpty(defaultValue) : throwIfEmpty(function() {
      return new EmptyError;
    }));
  };
}
// node_modules/rxjs/dist/esm5/internal/operators/merge.js
function merge2() {
  var args = [];
  for (var _i = 0;_i < arguments.length; _i++) {
    args[_i] = arguments[_i];
  }
  var scheduler = popScheduler(args);
  var concurrent = popNumber(args, Infinity);
  return operate(function(source, subscriber) {
    mergeAll(concurrent)(from(__spreadArray([source], __read(args)), scheduler)).subscribe(subscriber);
  });
}

// node_modules/rxjs/dist/esm5/internal/operators/mergeWith.js
function mergeWith() {
  var otherSources = [];
  for (var _i = 0;_i < arguments.length; _i++) {
    otherSources[_i] = arguments[_i];
  }
  return merge2.apply(undefined, __spreadArray([], __read(otherSources)));
}
// node_modules/rxjs/dist/esm5/internal/operators/repeat.js
function repeat(countOrConfig) {
  var _a;
  var count = Infinity;
  var delay;
  if (countOrConfig != null) {
    if (typeof countOrConfig === "object") {
      _a = countOrConfig.count, count = _a === undefined ? Infinity : _a, delay = countOrConfig.delay;
    } else {
      count = countOrConfig;
    }
  }
  return count <= 0 ? function() {
    return EMPTY;
  } : operate(function(source, subscriber) {
    var soFar = 0;
    var sourceSub;
    var resubscribe = function() {
      sourceSub === null || sourceSub === undefined || sourceSub.unsubscribe();
      sourceSub = null;
      if (delay != null) {
        var notifier = typeof delay === "number" ? timer(delay) : innerFrom(delay(soFar));
        var notifierSubscriber_1 = createOperatorSubscriber(subscriber, function() {
          notifierSubscriber_1.unsubscribe();
          subscribeToSource();
        });
        notifier.subscribe(notifierSubscriber_1);
      } else {
        subscribeToSource();
      }
    };
    var subscribeToSource = function() {
      var syncUnsub = false;
      sourceSub = source.subscribe(createOperatorSubscriber(subscriber, undefined, function() {
        if (++soFar < count) {
          if (sourceSub) {
            resubscribe();
          } else {
            syncUnsub = true;
          }
        } else {
          subscriber.complete();
        }
      }));
      if (syncUnsub) {
        resubscribe();
      }
    };
    subscribeToSource();
  });
}
// node_modules/rxjs/dist/esm5/internal/operators/retry.js
function retry(configOrCount) {
  if (configOrCount === undefined) {
    configOrCount = Infinity;
  }
  var config;
  if (configOrCount && typeof configOrCount === "object") {
    config = configOrCount;
  } else {
    config = {
      count: configOrCount
    };
  }
  var _a = config.count, count = _a === undefined ? Infinity : _a, delay = config.delay, _b = config.resetOnSuccess, resetOnSuccess = _b === undefined ? false : _b;
  return count <= 0 ? identity : operate(function(source, subscriber) {
    var soFar = 0;
    var innerSub;
    var subscribeForRetry = function() {
      var syncUnsub = false;
      innerSub = source.subscribe(createOperatorSubscriber(subscriber, function(value) {
        if (resetOnSuccess) {
          soFar = 0;
        }
        subscriber.next(value);
      }, undefined, function(err) {
        if (soFar++ < count) {
          var resub_1 = function() {
            if (innerSub) {
              innerSub.unsubscribe();
              innerSub = null;
              subscribeForRetry();
            } else {
              syncUnsub = true;
            }
          };
          if (delay != null) {
            var notifier = typeof delay === "number" ? timer(delay) : innerFrom(delay(err, soFar));
            var notifierSubscriber_1 = createOperatorSubscriber(subscriber, function() {
              notifierSubscriber_1.unsubscribe();
              resub_1();
            }, function() {
              subscriber.complete();
            });
            notifier.subscribe(notifierSubscriber_1);
          } else {
            resub_1();
          }
        } else {
          subscriber.error(err);
        }
      }));
      if (syncUnsub) {
        innerSub.unsubscribe();
        innerSub = null;
        subscribeForRetry();
      }
    };
    subscribeForRetry();
  });
}
// node_modules/rxjs/dist/esm5/internal/operators/scanInternals.js
function scanInternals(accumulator, seed, hasSeed, emitOnNext, emitBeforeComplete) {
  return function(source, subscriber) {
    var hasState = hasSeed;
    var state = seed;
    var index = 0;
    source.subscribe(createOperatorSubscriber(subscriber, function(value) {
      var i = index++;
      state = hasState ? accumulator(state, value, i) : (hasState = true, value);
      emitOnNext && subscriber.next(state);
    }, emitBeforeComplete && function() {
      hasState && subscriber.next(state);
      subscriber.complete();
    }));
  };
}

// node_modules/rxjs/dist/esm5/internal/operators/scan.js
function scan(accumulator, seed) {
  return operate(scanInternals(accumulator, seed, arguments.length >= 2, true));
}
// node_modules/rxjs/dist/esm5/internal/operators/share.js
function share(options) {
  if (options === undefined) {
    options = {};
  }
  var _a = options.connector, connector = _a === undefined ? function() {
    return new Subject;
  } : _a, _b = options.resetOnError, resetOnError = _b === undefined ? true : _b, _c = options.resetOnComplete, resetOnComplete = _c === undefined ? true : _c, _d = options.resetOnRefCountZero, resetOnRefCountZero = _d === undefined ? true : _d;
  return function(wrapperSource) {
    var connection;
    var resetConnection;
    var subject;
    var refCount = 0;
    var hasCompleted = false;
    var hasErrored = false;
    var cancelReset = function() {
      resetConnection === null || resetConnection === undefined || resetConnection.unsubscribe();
      resetConnection = undefined;
    };
    var reset = function() {
      cancelReset();
      connection = subject = undefined;
      hasCompleted = hasErrored = false;
    };
    var resetAndUnsubscribe = function() {
      var conn = connection;
      reset();
      conn === null || conn === undefined || conn.unsubscribe();
    };
    return operate(function(source, subscriber) {
      refCount++;
      if (!hasErrored && !hasCompleted) {
        cancelReset();
      }
      var dest = subject = subject !== null && subject !== undefined ? subject : connector();
      subscriber.add(function() {
        refCount--;
        if (refCount === 0 && !hasErrored && !hasCompleted) {
          resetConnection = handleReset(resetAndUnsubscribe, resetOnRefCountZero);
        }
      });
      dest.subscribe(subscriber);
      if (!connection && refCount > 0) {
        connection = new SafeSubscriber({
          next: function(value) {
            return dest.next(value);
          },
          error: function(err) {
            hasErrored = true;
            cancelReset();
            resetConnection = handleReset(reset, resetOnError, err);
            dest.error(err);
          },
          complete: function() {
            hasCompleted = true;
            cancelReset();
            resetConnection = handleReset(reset, resetOnComplete);
            dest.complete();
          }
        });
        innerFrom(source).subscribe(connection);
      }
    })(wrapperSource);
  };
}
function handleReset(reset, on) {
  var args = [];
  for (var _i = 2;_i < arguments.length; _i++) {
    args[_i - 2] = arguments[_i];
  }
  if (on === true) {
    reset();
    return;
  }
  if (on === false) {
    return;
  }
  var onSubscriber = new SafeSubscriber({
    next: function() {
      onSubscriber.unsubscribe();
      reset();
    }
  });
  return innerFrom(on.apply(undefined, __spreadArray([], __read(args)))).subscribe(onSubscriber);
}
// node_modules/rxjs/dist/esm5/internal/operators/shareReplay.js
function shareReplay(configOrBufferSize, windowTime, scheduler) {
  var _a, _b, _c;
  var bufferSize;
  var refCount = false;
  if (configOrBufferSize && typeof configOrBufferSize === "object") {
    _a = configOrBufferSize.bufferSize, bufferSize = _a === undefined ? Infinity : _a, _b = configOrBufferSize.windowTime, windowTime = _b === undefined ? Infinity : _b, _c = configOrBufferSize.refCount, refCount = _c === undefined ? false : _c, scheduler = configOrBufferSize.scheduler;
  } else {
    bufferSize = configOrBufferSize !== null && configOrBufferSize !== undefined ? configOrBufferSize : Infinity;
  }
  return share({
    connector: function() {
      return new ReplaySubject(bufferSize, windowTime, scheduler);
    },
    resetOnError: true,
    resetOnComplete: false,
    resetOnRefCountZero: refCount
  });
}
// node_modules/rxjs/dist/esm5/internal/operators/startWith.js
function startWith() {
  var values = [];
  for (var _i = 0;_i < arguments.length; _i++) {
    values[_i] = arguments[_i];
  }
  var scheduler = popScheduler(values);
  return operate(function(source, subscriber) {
    (scheduler ? concat(values, source, scheduler) : concat(values, source)).subscribe(subscriber);
  });
}
// node_modules/rxjs/dist/esm5/internal/operators/switchMap.js
function switchMap(project, resultSelector) {
  return operate(function(source, subscriber) {
    var innerSubscriber = null;
    var index = 0;
    var isComplete = false;
    var checkComplete = function() {
      return isComplete && !innerSubscriber && subscriber.complete();
    };
    source.subscribe(createOperatorSubscriber(subscriber, function(value) {
      innerSubscriber === null || innerSubscriber === undefined || innerSubscriber.unsubscribe();
      var innerIndex = 0;
      var outerIndex = index++;
      innerFrom(project(value, outerIndex)).subscribe(innerSubscriber = createOperatorSubscriber(subscriber, function(innerValue) {
        return subscriber.next(resultSelector ? resultSelector(value, innerValue, outerIndex, innerIndex++) : innerValue);
      }, function() {
        innerSubscriber = null;
        checkComplete();
      }));
    }, function() {
      isComplete = true;
      checkComplete();
    }));
  });
}
// node_modules/rxjs/dist/esm5/internal/operators/take.js
function take(count) {
  return count <= 0 ? function() {
    return EMPTY;
  } : operate(function(source, subscriber) {
    var seen = 0;
    source.subscribe(createOperatorSubscriber(subscriber, function(value) {
      if (++seen <= count) {
        subscriber.next(value);
        if (count <= seen) {
          subscriber.complete();
        }
      }
    }));
  });
}
// node_modules/rxjs/dist/esm5/internal/operators/takeUntil.js
function takeUntil(notifier) {
  return operate(function(source, subscriber) {
    innerFrom(notifier).subscribe(createOperatorSubscriber(subscriber, function() {
      return subscriber.complete();
    }, noop));
    !subscriber.closed && source.subscribe(subscriber);
  });
}
// node_modules/rxjs/dist/esm5/internal/operators/takeWhile.js
function takeWhile(predicate, inclusive) {
  if (inclusive === undefined) {
    inclusive = false;
  }
  return operate(function(source, subscriber) {
    var index = 0;
    source.subscribe(createOperatorSubscriber(subscriber, function(value) {
      var result = predicate(value, index++);
      (result || inclusive) && subscriber.next(value);
      !result && subscriber.complete();
    }));
  });
}
// node_modules/rxjs/dist/esm5/internal/operators/tap.js
function tap(observerOrNext, error, complete) {
  var tapObserver = isFunction(observerOrNext) || error || complete ? { next: observerOrNext, error, complete } : observerOrNext;
  return tapObserver ? operate(function(source, subscriber) {
    var _a;
    (_a = tapObserver.subscribe) === null || _a === undefined || _a.call(tapObserver);
    var isUnsub = true;
    source.subscribe(createOperatorSubscriber(subscriber, function(value) {
      var _a;
      (_a = tapObserver.next) === null || _a === undefined || _a.call(tapObserver, value);
      subscriber.next(value);
    }, function() {
      var _a;
      isUnsub = false;
      (_a = tapObserver.complete) === null || _a === undefined || _a.call(tapObserver);
      subscriber.complete();
    }, function(err) {
      var _a;
      isUnsub = false;
      (_a = tapObserver.error) === null || _a === undefined || _a.call(tapObserver, err);
      subscriber.error(err);
    }, function() {
      var _a, _b;
      if (isUnsub) {
        (_a = tapObserver.unsubscribe) === null || _a === undefined || _a.call(tapObserver);
      }
      (_b = tapObserver.finalize) === null || _b === undefined || _b.call(tapObserver);
    }));
  }) : identity;
}
// node_modules/rxjs/dist/esm5/internal/operators/reduce.js
function reduce(accumulator, seed) {
  return operate(scanInternals(accumulator, seed, arguments.length >= 2, false, true));
}

// node_modules/rxjs/dist/esm5/internal/operators/toArray.js
var arrReducer = function(arr, value) {
  return arr.push(value), arr;
};
function toArray() {
  return operate(function(source, subscriber) {
    reduce(arrReducer, [])(source).subscribe(subscriber);
  });
}
// node_modules/applesauce-core/dist/logger.js
function initialNamespaces() {
  const process2 = processLike();
  if (process2?.env?.DEBUG)
    return process2.env.DEBUG;
  if (process2?.versions?.node)
    return "";
  try {
    return globalThis.localStorage?.getItem("debug") ?? "";
  } catch {
    return "";
  }
}
var namespaces = initialNamespaces();
var sink = (message, record) => writeColored(message, record);
function patternToRegExp(pattern) {
  const source = pattern.replace(/[|\\{}()[\]^$+?.]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp(`^${source}$`);
}
function namespacePatterns() {
  const include = [];
  const exclude = [];
  for (const pattern of namespaces.split(/[\s,]+/).filter(Boolean)) {
    if (pattern.startsWith("-"))
      exclude.push(patternToRegExp(pattern.slice(1)));
    else
      include.push(patternToRegExp(pattern));
  }
  return { include, exclude };
}
function isLoggerNamespaceEnabled(namespace) {
  const patterns = namespacePatterns();
  return !patterns.exclude.some((pattern) => pattern.test(namespace)) && patterns.include.some((pattern) => pattern.test(namespace));
}
var EXTENDED_COLORS = [
  20,
  21,
  26,
  27,
  32,
  33,
  38,
  39,
  40,
  41,
  42,
  43,
  44,
  45,
  56,
  57,
  62,
  63,
  68,
  69,
  74,
  75,
  76,
  77,
  78,
  79,
  80,
  81,
  92,
  93,
  98,
  99,
  112,
  113,
  128,
  129,
  134,
  135,
  148,
  149,
  160,
  161,
  162,
  163,
  164,
  165,
  166,
  167,
  168,
  169,
  170,
  171,
  172,
  173,
  178,
  179,
  184,
  185,
  196,
  197,
  198,
  199,
  200,
  201,
  202,
  203,
  204,
  205,
  206,
  207,
  208,
  209,
  214,
  215,
  220,
  221
];
var BASIC_COLORS = [6, 2, 3, 4, 5, 1];
var BROWSER_COLORS = [
  "#0000CC",
  "#0000FF",
  "#0033CC",
  "#0033FF",
  "#0066CC",
  "#0066FF",
  "#0099CC",
  "#0099FF",
  "#00CC00",
  "#00CC33",
  "#00CC66",
  "#00CC99",
  "#00CCCC",
  "#00CCFF",
  "#3300CC",
  "#3300FF",
  "#3333CC",
  "#3333FF",
  "#3366CC",
  "#3366FF",
  "#3399CC",
  "#3399FF",
  "#33CC00",
  "#33CC33",
  "#33CC66",
  "#33CC99",
  "#33CCCC",
  "#33CCFF",
  "#6600CC",
  "#6600FF",
  "#6633CC",
  "#6633FF",
  "#66CC00",
  "#66CC33",
  "#9900CC",
  "#9900FF",
  "#9933CC",
  "#9933FF",
  "#99CC00",
  "#99CC33",
  "#CC0000",
  "#CC0033",
  "#CC0066",
  "#CC0099",
  "#CC00CC",
  "#CC00FF",
  "#CC3300",
  "#CC3333",
  "#CC3366",
  "#CC3399",
  "#CC33CC",
  "#CC33FF",
  "#CC6600",
  "#CC6633",
  "#CC9900",
  "#CC9933",
  "#CCCC00",
  "#CCCC33",
  "#FF0000",
  "#FF0033",
  "#FF0066",
  "#FF0099",
  "#FF00CC",
  "#FF00FF",
  "#FF3300",
  "#FF3333",
  "#FF3366",
  "#FF3399",
  "#FF33CC",
  "#FF33FF",
  "#FF6600",
  "#FF6633",
  "#FF9900",
  "#FF9933",
  "#FFCC00",
  "#FFCC33"
];
function processLike() {
  try {
    return globalThis.process;
  } catch {
    return;
  }
}
function isBrowser() {
  try {
    return typeof globalThis.document !== "undefined";
  } catch {
    return false;
  }
}
function detectColors() {
  if (isBrowser())
    return true;
  const env = processLike()?.env;
  if (!env)
    return false;
  if (env.NO_COLOR)
    return false;
  if (env.FORCE_COLOR !== undefined)
    return env.FORCE_COLOR !== "0" && env.FORCE_COLOR !== "false";
  if (env.TERM === "dumb")
    return false;
  return processLike()?.stdout?.isTTY === true;
}
function detectExtendedColors() {
  const env = processLike()?.env;
  if (!env)
    return false;
  return /-256(color)?$/i.test(env.TERM ?? "") || env.COLORTERM !== undefined;
}
var colorsEnabled = detectColors();
function selectColor(namespace, palette) {
  let hash = 0;
  for (let index = 0;index < namespace.length; index++)
    hash = (hash << 5) - hash + namespace.charCodeAt(index) | 0;
  return palette[Math.abs(hash) % palette.length];
}
function humanizeDiff(diff) {
  if (diff >= 86400000)
    return `+${Math.round(diff / 86400000)}d`;
  if (diff >= 3600000)
    return `+${Math.round(diff / 3600000)}h`;
  if (diff >= 60000)
    return `+${Math.round(diff / 60000)}m`;
  if (diff >= 1000)
    return `+${Math.round(diff / 1000)}s`;
  return `+${diff}ms`;
}
function writeColored(message, record) {
  const diff = humanizeDiff(record.diff);
  if (!colorsEnabled) {
    console.debug(`${message} ${diff}`);
    return;
  }
  if (isBrowser()) {
    const css = `color: ${selectColor(record.namespace, BROWSER_COLORS)}`;
    console.debug(`%c${record.namespace}%c ${record.message} %c${diff}`, css, "color: inherit", css);
    return;
  }
  const color = selectColor(record.namespace, detectExtendedColors() ? EXTENDED_COLORS : BASIC_COLORS);
  const code = `\x1B[3${color < 8 ? color : `8;5;${color}`}`;
  console.debug(`  ${code};1m${record.namespace}\x1B[0m ${record.message} ${code}m${diff}\x1B[0m`);
}
function safeString(value, fallback = "[Unformattable]") {
  try {
    return String(value);
  } catch {
    return fallback;
  }
}
var INSPECT_MAX_DEPTH = 5;
var INSPECT_MAX_ENTRIES = 50;
var INSPECT_MAX_LENGTH = 1e4;
var INSPECT_MAX_STRING = 1000;
function emit(context, text) {
  context.remaining -= text.length;
  return text;
}
function inspectPrimitive(value) {
  if (value instanceof Error)
    return safeString(value);
  if (typeof value === "string")
    return value.length > INSPECT_MAX_STRING ? `'${value.slice(0, INSPECT_MAX_STRING)}...'` : `'${value}'`;
  if (typeof value === "bigint")
    return `${value}n`;
  return safeString(value);
}
function isHostObject(value) {
  const EventTarget = globalThis.EventTarget;
  return typeof EventTarget === "function" && value instanceof EventTarget;
}
function hostObjectName(value) {
  const name = value.constructor?.name;
  return typeof name === "string" && name ? name : Object.prototype.toString.call(value).slice(8, -1);
}
function* ownEnumerableKeys(value) {
  if (Array.isArray(value)) {
    for (let index = 0;index < value.length; index++)
      yield String(index);
    return;
  }
  for (const key in value)
    if (Object.prototype.hasOwnProperty.call(value, key))
      yield key;
}
function inspect(value, context = { ancestors: new Set, expanded: new Set, remaining: INSPECT_MAX_LENGTH }, depth = 0) {
  try {
    if (value === null || typeof value !== "object" || value instanceof Error)
      return emit(context, inspectPrimitive(value));
    if (context.ancestors.has(value))
      return emit(context, "[Circular]");
    if (context.expanded.has(value))
      return emit(context, "[Ref]");
    if (isHostObject(value))
      return emit(context, `[${hostObjectName(value)}]`);
    const array = Array.isArray(value);
    if (depth >= INSPECT_MAX_DEPTH)
      return emit(context, array ? "[Array]" : "[Object]");
    context.expanded.add(value);
    context.ancestors.add(value);
    try {
      const entries = [];
      for (const key of ownEnumerableKeys(value)) {
        if (entries.length >= INSPECT_MAX_ENTRIES || context.remaining <= 0) {
          entries.push(array ? `... ${value.length - Number(key)} more` : "...");
          break;
        }
        const descriptor = Object.getOwnPropertyDescriptor(value, key);
        if (!descriptor?.enumerable)
          continue;
        context.remaining -= array ? 2 : key.length + 4;
        const item = "value" in descriptor ? inspect(descriptor.value, context, depth + 1) : emit(context, "[Getter]");
        entries.push(array ? item : `${key}: ${item}`);
      }
      return array ? `[ ${entries.join(", ")} ]` : `{ ${entries.join(", ")} }`;
    } finally {
      context.ancestors.delete(value);
    }
  } catch {
    return "[Uninspectable]";
  }
}
function stringifyJson(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return "[Circular]";
  }
}
function format(args) {
  if (args.length === 0)
    return "";
  const [first, ...rest] = args;
  if (typeof first !== "string")
    return [inspect(first), ...rest.map(formatExtra)].join(" ");
  let argumentIndex = 0;
  const message = first.replace(/%([sdjoO%])/g, (token, formatter) => {
    if (formatter === "%")
      return "%";
    if (argumentIndex >= rest.length)
      return token;
    const value = rest[argumentIndex++];
    if (formatter === "s")
      return safeString(value);
    if (formatter === "d") {
      try {
        return String(Number(value));
      } catch {
        return "NaN";
      }
    }
    if (formatter === "j")
      return stringifyJson(value);
    return inspect(value);
  });
  const extras = rest.slice(argumentIndex).map(formatExtra);
  return extras.length > 0 ? `${message} ${extras.join(" ")}` : message;
}
function formatExtra(value) {
  return typeof value === "string" ? value : inspect(value);
}
function sanitizeRecord(message) {
  return message.replace(/[\r\n\u2028\u2029]/g, (character) => {
    if (character === "\r")
      return "\\r";
    if (character === `
`)
      return "\\n";
    if (character === "\u2028")
      return "\\u2028";
    return "\\u2029";
  });
}
var previousTimestamp;
function createLogger(namespace) {
  const log = (...args) => {
    if (!isLoggerNamespaceEnabled(namespace))
      return;
    const now = Date.now();
    const diff = previousTimestamp === undefined ? 0 : now - previousTimestamp;
    previousTimestamp = now;
    const message = sanitizeRecord(format(args));
    sink(`${namespace} ${message}`, { namespace, message, diff });
  };
  Object.defineProperties(log, {
    namespace: { value: namespace, enumerable: true },
    enabled: { get: () => isLoggerNamespaceEnabled(namespace), enumerable: true }
  });
  log.extend = (segment) => createLogger(`${namespace}:${segment}`);
  return log;
}
var logger = createLogger("applesauce");

// node_modules/applesauce-core/dist/helpers/event-cache.js
var log = logger.extend("event-cache");
function persistEventsToCache(eventStore, write, opts) {
  const time = opts?.batchTime ?? 5000;
  const sub = eventStore.insert$.pipe(filter((e) => !isFromCache(e)), opts?.maxBatchSize ? bufferTime(time, undefined, opts?.maxBatchSize ?? 100) : bufferTime(time), filter((b) => b.length > 0)).subscribe((events) => {
    write(events).then(() => log(`Saved ${events.length} events to cache`)).catch((e) => log(`Failed to save ${events.length} events to cache`, e));
  });
  return () => sub.unsubscribe();
}
// node_modules/applesauce-core/dist/helpers/expiration.js
var ExpirationTimestampSymbol = Symbol("expiration-timestamp");
function getExpirationTimestamp(event) {
  return getOrComputeCachedValue(event, ExpirationTimestampSymbol, () => {
    const expiration = event.tags.find((t) => t[0] === "expiration")?.[1];
    return expiration ? parseInt(expiration) : undefined;
  });
}
// node_modules/applesauce-core/dist/helpers/filter.js
var import_fast_deep_equal = __toESM(require_fast_deep_equal(), 1);
var LETTERS = "abcdefghijklmnopqrstuvwxyz";
var INDEXABLE_TAGS = new Set((LETTERS + LETTERS.toUpperCase()).split(""));
var EventIndexableTagsSymbol = Symbol.for("indexable-tags");
function getIndexableTags(event) {
  let indexable = Reflect.get(event, EventIndexableTagsSymbol);
  if (!indexable) {
    const tags = new Set;
    for (const tag of event.tags) {
      if (tag.length >= 2 && tag[0].length === 1 && INDEXABLE_TAGS.has(tag[0])) {
        tags.add(tag[0] + ":" + tag[1]);
      }
    }
    indexable = tags;
    setCachedValue(event, EventIndexableTagsSymbol, indexable);
  }
  return indexable;
}
var SET_THRESHOLD = 16;
function compileList(values) {
  if (values.length > SET_THRESHOLD) {
    const set = new Set(values);
    return (value) => set.has(value);
  }
  const list = Array.from(values);
  return (value) => list.indexOf(value) !== -1;
}
function compileFilter(filter) {
  const checks = [];
  if (filter.ids) {
    const has = compileList(filter.ids);
    checks.push((event) => has(event.id));
  }
  if (filter.kinds) {
    const has = compileList(filter.kinds);
    checks.push((event) => has(event.kind));
  }
  if (filter.authors) {
    const has = compileList(filter.authors);
    checks.push((event) => has(event.pubkey));
  }
  if (filter.since) {
    const since = filter.since;
    checks.push((event) => event.created_at >= since);
  }
  if (filter.until) {
    const until = filter.until;
    checks.push((event) => event.created_at <= until);
  }
  const all = [];
  for (const key of Object.keys(filter)) {
    if (key[0] !== "&")
      continue;
    const values = filter[key];
    if (values)
      for (const value of values)
        all.push(key.slice(1) + ":" + value);
  }
  if (all.length > 0) {
    checks.push((event) => {
      const tags = getIndexableTags(event);
      for (const tag of all)
        if (!tags.has(tag))
          return false;
      return true;
    });
  }
  for (const key of Object.keys(filter)) {
    if (key[0] !== "#")
      continue;
    const values = filter[key];
    if (!values)
      continue;
    const name = key.slice(1);
    const and = filter[`&${name}`];
    const any = (and ? values.filter((v) => !and.includes(v)) : values).map((value) => name + ":" + value);
    if (any.length === 0)
      continue;
    checks.push((event) => {
      const tags = getIndexableTags(event);
      for (const tag of any)
        if (tags.has(tag))
          return true;
      return false;
    });
  }
  if (checks.length === 0)
    return () => true;
  if (checks.length === 1)
    return checks[0];
  return (event) => {
    for (const check of checks)
      if (!check(event))
        return false;
    return true;
  };
}
function compileFilters(filters) {
  const matchers = filters.map((filter) => compileFilter(filter));
  if (matchers.length === 1)
    return matchers[0];
  return (event) => {
    for (const matcher of matchers)
      if (matcher(event))
        return true;
    return false;
  };
}
function isFilterEqual(a, b) {
  return import_fast_deep_equal.default(a, b);
}
// node_modules/applesauce-core/dist/helpers/mailboxes.js
var MailboxesInboxesSymbol = Symbol.for("mailboxes-inboxes");
var MailboxesOutboxesSymbol = Symbol.for("mailboxes-outboxes");
function getInboxes(event) {
  return getOrComputeCachedValue(event, MailboxesInboxesSymbol, () => {
    const inboxes = [];
    for (const tag of event.tags) {
      if (!isRTag(tag))
        continue;
      try {
        const [, url, mode] = tag;
        if (!url || !isSafeRelayURL(url) || mode !== "read" && mode !== undefined)
          continue;
        const normalized = normalizeURL(url);
        if (!inboxes.includes(normalized))
          inboxes.push(normalized);
      } catch {}
    }
    return inboxes;
  });
}
function getOutboxes(event) {
  return getOrComputeCachedValue(event, MailboxesOutboxesSymbol, () => {
    const outboxes = [];
    for (const tag of event.tags) {
      if (!isRTag(tag))
        continue;
      try {
        const [name, url, mode] = tag;
        if (name !== "r" || !isSafeRelayURL(url) || mode !== "write" && mode !== undefined)
          continue;
        const normalized = normalizeURL(url);
        if (!outboxes.includes(normalized))
          outboxes.push(normalized);
      } catch {}
    }
    return outboxes;
  });
}
// node_modules/applesauce-core/dist/helpers/profile.js
var ProfileContentSymbol = Symbol.for("profile-content");
function getProfileContent(event) {
  return getOrComputeCachedValue(event, ProfileContentSymbol, () => {
    const profile = safeParse(event.content);
    if (!profile)
      return;
    if (profile.nip05 && typeof profile.nip05 !== "string")
      profile.nip05 = String(profile.nip05);
    if (profile.website && profile.website?.length > 0 && profile.website?.startsWith("http") === false) {
      profile.website = "https://" + profile.website;
    }
    return profile;
  });
}
function isValidProfile(profile) {
  if (!profile)
    return false;
  if (profile.kind !== Metadata && profile.kind !== Handlerinformation)
    return false;
  if (!getProfileContent(profile))
    return false;
  return true;
}
// node_modules/applesauce-core/dist/helpers/relay-selection.js
function selectOptimalRelays(users, { maxConnections, maxRelaysPerUser, score }) {
  const usersWithRelays = users.filter((user) => user.relays && user.relays.length > 0);
  const popular = new Map;
  for (const user of usersWithRelays) {
    if (!user.relays)
      continue;
    for (const relay of user.relays)
      popular.set(relay, (popular.get(relay) || 0) + 1);
  }
  const coverage = new Map;
  const relayUsers = new Map;
  const order = new Map;
  let poolSize = usersWithRelays.length;
  const inPool = usersWithRelays.map(() => true);
  const stride = usersWithRelays.reduce((max, user) => Math.max(max, user.relays.length), 0);
  usersWithRelays.forEach((user, index) => {
    user.relays.forEach((relay, position) => {
      coverage.set(relay, (coverage.get(relay) || 0) + 1);
      if (!order.has(relay))
        order.set(relay, index * stride + position);
      const list = relayUsers.get(relay);
      if (!list)
        relayUsers.set(relay, [index]);
      else if (list[list.length - 1] !== index)
        list.push(index);
    });
  });
  const updateOrder = (relay) => {
    for (const index of relayUsers.get(relay)) {
      if (!inPool[index])
        continue;
      order.set(relay, index * stride + usersWithRelays[index].relays.indexOf(relay));
      return;
    }
  };
  const selectionCount = new Map;
  const selection = new Set;
  while (poolSize > 0 && selection.size < maxConnections) {
    if (coverage.size === 0)
      break;
    let relay = "";
    let best = -Infinity;
    for (const [candidate, count] of coverage) {
      const value = score ? score(candidate, count / poolSize, popular.get(candidate) ?? 0) : count / poolSize;
      if (value > best || value === best && order.get(candidate) < order.get(relay)) {
        best = value;
        relay = candidate;
      }
    }
    selection.add(relay);
    coverage.delete(relay);
    if (maxRelaysPerUser) {
      for (const index of relayUsers.get(relay)) {
        if (!inPool[index])
          continue;
        const user = usersWithRelays[index];
        const count = (selectionCount.get(user.pubkey) || 0) + 1;
        selectionCount.set(user.pubkey, count);
        if (count < maxRelaysPerUser)
          continue;
        inPool[index] = false;
        poolSize--;
        for (const other of user.relays) {
          if (selection.has(other))
            continue;
          const left = coverage.get(other) - 1;
          if (left === 0)
            coverage.delete(other);
          else {
            coverage.set(other, left);
            if (Math.floor(order.get(other) / stride) === index)
              updateOrder(other);
          }
        }
      }
    }
  }
  const selected = Array.from(selection);
  return users.map((user) => {
    if (!user.relays)
      return { ...user };
    const relays = selected.filter((relay) => user.relays.includes(relay));
    return { ...user, relays: maxRelaysPerUser ? relays.slice(0, maxRelaysPerUser) : relays };
  });
}
function removeBlacklistedRelays(users, blacklist) {
  return users.map((user) => {
    if (!user.relays || user.relays.length === 0)
      return user;
    else
      return { ...user, relays: user.relays.filter((relay) => !blacklist.includes(relay)) };
  });
}
function createFilterMap(outboxMap, filter) {
  return Object.fromEntries(Array.from(Object.entries(outboxMap)).map(([relay, users]) => [
    relay,
    { authors: users.map((user) => user.pubkey), ...filter }
  ]));
}
// node_modules/applesauce-core/dist/operations/client.js
var NEVER_ATTACH_CLIENT_TAG = [EncryptedDirectMessage, GiftWrap, Seal, PrivateDirectMessage];
// node_modules/applesauce-core/dist/casts/cast.js
var CAST_REF_SYMBOL = Symbol.for("cast-ref");
var CASTS_SYMBOL = Symbol.for("casts");
function performCast(event, cls, store) {
  const casts = Reflect.get(event, CASTS_SYMBOL);
  const existing = casts?.get(cls);
  if (existing)
    return existing;
  if (!store) {
    store = getParentEventStore(event);
    if (!store)
      throw new Error("Event is not attached to an event store, an event store must be provided");
  }
  const cast = new cls(event, store);
  if (!casts)
    setCachedValue(event, CASTS_SYMBOL, new Map([[cls, cast]]));
  else
    casts.set(cls, cast);
  return cast;
}
// node_modules/applesauce-core/dist/observable/chainable.js
var CHAINABLE_CACHE_SYMBOL = Symbol.for("chainable-cache");
function chainable(observable) {
  const proxy = new Proxy(observable, {
    get(target$, prop) {
      const cache = observable[CHAINABLE_CACHE_SYMBOL] || (observable[CHAINABLE_CACHE_SYMBOL] = {});
      if (prop in target$ || typeof prop === "symbol") {
        const value = target$[prop];
        if (typeof value === "function")
          return value.bind(target$);
        return value;
      }
      if (typeof prop === "string") {
        const cached = cache[prop];
        if (cached)
          return cached;
        let prop$;
        if (prop === "$first") {
          return (...args) => firstValueFrom(target$.pipe(filter((v) => v !== undefined && v !== null), args.length === 2 ? timeout({ first: args[0], with: () => of(args[1]) }) : timeout({ first: args[0] ?? 1e4 })));
        } else if (prop === "$last") {
          return (...args) => lastValueFrom(target$.pipe(filter((v) => v !== undefined && v !== null), args.length === 2 ? timeout({ first: args[0], with: () => of(args[1]) }) : timeout({ first: args[0] ?? 1e4 })));
        } else if (prop.endsWith("$")) {
          prop$ = target$.pipe(switchMap((target) => {
            const value = target === undefined || target === null ? target : target[prop];
            if (isObservable(value))
              return value;
            else
              return of(value);
          }));
        } else {
          prop$ = target$.pipe(map((target) => target === undefined || target === null ? target : target[prop]));
        }
        const observable = chainable(prop$);
        cache[prop] = observable;
        return observable;
      }
      throw new Error(`Unable to access property "${prop}" on chainable observable`);
    }
  });
  return proxy;
}

// node_modules/applesauce-core/dist/casts/user.js
var import_hash_sum = __toESM(require_hash_sum(), 1);

// node_modules/applesauce-core/dist/casts/pubkey.js
var storeCacheIds = new WeakMap;
class PubkeyCast {
  pointer;
  store;
  static cache = new Map;
  static cacheRegistry;
  constructor(pointer, store) {
    this.pointer = pointer;
    this.store = store;
  }
  get pubkey() {
    return this.pointer.pubkey;
  }
  #refs = {};
  $$ref(key, builder) {
    if (this.#refs[key])
      return this.#refs[key];
    const observable = chainable(builder(this.store));
    this.#refs[key] = observable;
    return observable;
  }
}

// node_modules/applesauce-core/dist/observable/defined.js
function defined() {
  return (source) => source.pipe(filter((v) => v !== undefined && v !== null));
}

// node_modules/applesauce-core/dist/observable/cast-stream.js
function castTimelineStream(cls, store) {
  return (source) => source.pipe(map((events) => {
    const castedEvents = [];
    for (const event of events) {
      try {
        const casted = performCast(event, cls, store);
        castedEvents.push(casted);
      } catch {}
    }
    return castedEvents;
  }), defined());
}

// node_modules/applesauce-core/dist/casts/user.js
class User extends PubkeyCast {
  static cache = new Map;
  get npub() {
    return npubEncode(this.pubkey);
  }
  get nprofile() {
    return nprofileEncode(this.pointer);
  }
  replaceable(kind, identifier, relays) {
    return chainable(this.store.replaceable({ kind, pubkey: this.pointer.pubkey, identifier, relays }));
  }
  addressable(kind, identifier, relays) {
    return chainable(this.store.addressable({ kind, pubkey: this.pointer.pubkey, identifier, relays }));
  }
  timeline$(input, cast) {
    let filters = [];
    if (typeof input === "number") {
      filters.push({ kinds: [input] });
    } else if (Array.isArray(input)) {
      filters.push(...input.map((f) => typeof f === "number" ? { kinds: [f] } : f));
    } else if (input instanceof Object) {
      filters.push(input);
    }
    const key = "timeline$|" + import_hash_sum.default(filters);
    const base$ = this.$$ref(key, (store) => store.timeline(filters.map((f) => ({ ...f, authors: [this.pubkey] }))));
    if (cast)
      return base$.pipe(castTimelineStream(cast));
    else
      return base$;
  }
}
// node_modules/applesauce-core/dist/event-store/delete-manager.js
class DeleteManager {
  deleted$;
  deletedSubject = new Subject;
  deletedIds = new Map;
  deletedIdentifiers = new Map;
  constructor() {
    this.deleted$ = this.deletedSubject.asObservable();
  }
  add(deleteEvent) {
    if (deleteEvent.kind !== EventDeletion)
      return [];
    const author = deleteEvent.pubkey;
    const notifications = [];
    const eventPointers = getDeleteEventPointers(deleteEvent);
    if (eventPointers.length > 0) {
      let ids = this.deletedIds.get(author);
      if (!ids) {
        ids = new Set;
        this.deletedIds.set(author, ids);
      }
      for (const pointer of eventPointers) {
        ids.add(pointer.id);
        const notification = {
          pointer,
          until: deleteEvent.created_at
        };
        notifications.push(notification);
        this.deletedSubject.next(notification);
      }
    }
    const addressPointers = getDeleteAddressPointers(deleteEvent);
    if (addressPointers.length > 0) {
      let identifiers = this.deletedIdentifiers.get(author);
      if (!identifiers) {
        identifiers = new Map;
        this.deletedIdentifiers.set(author, identifiers);
      }
      for (const pointer of addressPointers) {
        const key = pointer.kind + "|" + pointer.identifier;
        identifiers.set(key, deleteEvent.created_at);
        const notification = {
          pointer,
          until: deleteEvent.created_at
        };
        notifications.push(notification);
        this.deletedSubject.next(notification);
      }
    }
    return notifications;
  }
  check(event) {
    const author = event.pubkey;
    if (this.deletedIds.get(author)?.has(event.id))
      return true;
    if (isReplaceableKind(event.kind) || isAddressableKind(event.kind)) {
      const identifiers = this.deletedIdentifiers.get(author);
      if (!identifiers)
        return false;
      const identifier = getReplaceableIdentifier(event);
      const key = event.kind + "|" + identifier;
      const timestamp = identifiers.get(key);
      if (timestamp === undefined)
        return false;
      return timestamp >= event.created_at;
    }
    return false;
  }
  filter(events) {
    return events.filter((event) => this.check(event) === false);
  }
}

// node_modules/applesauce-core/dist/event-store/time-index.js
var MAX_BUCKET = 1024;

class TimeIndex {
  buckets = [];
  size = 0;
  find(test) {
    let low = 0;
    let high = this.buckets.length;
    while (low < high) {
      const mid = low + high >>> 1;
      const bucket = this.buckets[mid];
      if (test(bucket[bucket.length - 1]))
        high = mid;
      else
        low = mid + 1;
    }
    if (low === this.buckets.length)
      return [low, 0];
    const bucket = this.buckets[low];
    let start = 0;
    let end = bucket.length - 1;
    while (start < end) {
      const mid = start + end >>> 1;
      if (test(bucket[mid]))
        end = mid;
      else
        start = mid + 1;
    }
    return [low, start];
  }
  insert(event) {
    const created_at = event.created_at;
    if (this.buckets.length === 0) {
      this.buckets.push([event]);
      this.size++;
      return;
    }
    let [b, i] = this.find((other) => other.created_at <= created_at);
    if (b === this.buckets.length) {
      b--;
      i = this.buckets[b].length;
    }
    const bucket = this.buckets[b];
    bucket.splice(i, 0, event);
    this.size++;
    if (bucket.length > MAX_BUCKET)
      this.buckets.splice(b + 1, 0, bucket.splice(bucket.length >>> 1));
  }
  remove(event) {
    const created_at = event.created_at;
    let [b, i] = this.find((other) => other.created_at <= created_at);
    for (;b < this.buckets.length; b++, i = 0) {
      const bucket = this.buckets[b];
      for (;i < bucket.length; i++) {
        if (bucket[i].created_at !== created_at)
          return false;
        if (bucket[i] !== event)
          continue;
        bucket.splice(i, 1);
        if (bucket.length === 0)
          this.buckets.splice(b, 1);
        this.size--;
        return true;
      }
    }
    return false;
  }
  bounds(since, until) {
    const start = until === undefined ? [0, 0] : this.find((event) => event.created_at <= until);
    const end = since === undefined ? [this.buckets.length, 0] : this.find((event) => event.created_at < since);
    return [start, end];
  }
  count(since, until) {
    if (since === undefined && until === undefined)
      return this.size;
    const [[sb, si], [eb, ei]] = this.bounds(since, until);
    if (sb > eb || sb === eb && si >= ei)
      return 0;
    if (sb === eb)
      return ei - si;
    let count = this.buckets[sb].length - si + ei;
    for (let b = sb + 1;b < eb; b++)
      count += this.buckets[b].length;
    return count;
  }
  *range(since, until) {
    const [[sb, si], [eb, ei]] = this.bounds(since, until);
    for (let b = sb, i = si;b < this.buckets.length && (b < eb || b === eb && i < ei); b++, i = 0) {
      const bucket = this.buckets[b];
      const last = b === eb ? ei : bucket.length;
      for (;i < last; i++)
        yield bucket[i];
    }
  }
  clear() {
    this.buckets = [];
    this.size = 0;
  }
}

// node_modules/applesauce-core/dist/event-store/event-memory.js
function getSets(index, keys) {
  const sets = [];
  for (const key of keys) {
    const events = index.get(key);
    if (events)
      sets.push(events);
  }
  return sets;
}
function newest(events, limit) {
  return events.sort((a, b) => b.created_at - a.created_at || (a.id < b.id ? -1 : 1)).slice(0, limit);
}

class EventMemory {
  log = logger.extend("EventMemory");
  kinds = new Map;
  authors = new Map;
  tags = new LRU(1e4);
  created_at = new TimeIndex;
  kindAuthor = new Map;
  events = new LRU;
  replaceable = new Map;
  get size() {
    return this.events.size;
  }
  hasEvent(id) {
    return this.events.has(id);
  }
  getEvent(id) {
    return this.events.get(id);
  }
  hasReplaceable(kind, pubkey, identifier) {
    const events = this.replaceable.get(createReplaceableAddress(kind, pubkey, identifier));
    return !!events && events.length > 0;
  }
  getReplaceable(kind, pubkey, identifier) {
    const address = createReplaceableAddress(kind, pubkey, identifier);
    const events = this.replaceable.get(address);
    return events?.[0];
  }
  getReplaceableHistory(kind, pubkey, identifier) {
    const address = createReplaceableAddress(kind, pubkey, identifier);
    return this.replaceable.get(address);
  }
  getByFilters(filters) {
    return Array.from(this.getEventsForFilters(Array.isArray(filters) ? filters : [filters]));
  }
  getSyncPairs(filters) {
    return Array.from(this.getEventsForFilters(Array.isArray(filters) ? filters : [filters]), ({ id, created_at }) => ({
      id,
      created_at
    }));
  }
  getTimeline(filters) {
    const events = this.getByFilters(filters).sort((a, b) => b.created_at - a.created_at);
    for (let i = 0;i < events.length; ) {
      let j = i + 1;
      while (j < events.length && events[j].created_at === events[i].created_at)
        j++;
      if (j - i > 1) {
        const tied = new Set(events.slice(i, j));
        let k = i;
        for (const event of this.created_at.range(events[i].created_at, events[i].created_at))
          if (tied.has(event))
            events[k++] = event;
      }
      i = j;
    }
    return events;
  }
  add(event) {
    const id = event.id;
    const current = this.events.get(id);
    if (current)
      return current;
    this.events.set(id, event);
    this.getKindIndex(event.kind).add(event);
    this.getAuthorsIndex(event.pubkey).add(event);
    this.getKindAuthorIndex(event.kind, event.pubkey).add(event);
    for (const tag of getIndexableTags(event)) {
      if (this.tags.has(tag))
        this.getTagIndex(tag).add(event);
    }
    this.created_at.insert(event);
    if (isReplaceable(event.kind)) {
      const identifier = event.tags.find((t) => t[0] === "d")?.[1];
      const address = createReplaceableAddress(event.kind, event.pubkey, identifier);
      let array = this.replaceable.get(address);
      if (!this.replaceable.has(address)) {
        array = [];
        this.replaceable.set(address, array);
      }
      insertEventIntoDescendingList(array, event);
    }
    return event;
  }
  remove(eventOrId) {
    let event = typeof eventOrId === "string" ? this.events.get(eventOrId) : eventOrId;
    if (!event)
      return false;
    const id = event.id;
    if (!this.events.has(id))
      return false;
    const authorIndex = this.authors.get(event.pubkey);
    if (authorIndex) {
      authorIndex.delete(event);
      if (authorIndex.size === 0)
        this.authors.delete(event.pubkey);
    }
    const kindIndex = this.kinds.get(event.kind);
    if (kindIndex) {
      kindIndex.delete(event);
      if (kindIndex.size === 0)
        this.kinds.delete(event.kind);
    }
    const kindAuthorKey = `${event.kind}:${event.pubkey}`;
    const kindAuthorIndex = this.kindAuthor.get(kindAuthorKey);
    if (kindAuthorIndex) {
      kindAuthorIndex.delete(event);
      if (kindAuthorIndex.size === 0)
        this.kindAuthor.delete(kindAuthorKey);
    }
    for (const tag of getIndexableTags(event)) {
      if (this.tags.has(tag)) {
        const tagIndex = this.getTagIndex(tag);
        tagIndex.delete(event);
        if (tagIndex.size === 0)
          this.tags.delete(tag);
      }
    }
    this.created_at.remove(event);
    this.events.delete(id);
    if (isReplaceable(event.kind)) {
      const identifier = event.tags.find((t) => t[0] === "d")?.[1];
      const address = createReplaceableAddress(event.kind, event.pubkey, identifier);
      const array = this.replaceable.get(address);
      if (array) {
        this.removeFromSortedArray(array, event);
        if (array.length === 0)
          this.replaceable.delete(address);
      }
    }
    this.claims.delete(event);
    return true;
  }
  removeByFilters(filters) {
    const eventsToRemove = this.getByFilters(filters);
    let removedCount = 0;
    for (const event of eventsToRemove) {
      if (this.remove(event)) {
        removedCount++;
      }
    }
    return removedCount;
  }
  update(_event) {}
  claims = new WeakMap;
  touch(event) {
    if (!this.events.has(event.id))
      return;
    this.events.set(event.id, event);
  }
  claim(event) {
    const currentCount = this.claims.get(event) || 0;
    this.claims.set(event, currentCount + 1);
    this.touch(event);
  }
  isClaimed(event) {
    const count = this.claims.get(event);
    return count !== undefined && count > 0;
  }
  removeClaim(event) {
    const currentCount = this.claims.get(event);
    if (currentCount !== undefined && currentCount > 0) {
      const newCount = currentCount - 1;
      if (newCount === 0) {
        this.claims.delete(event);
      } else {
        this.claims.set(event, newCount);
      }
    }
  }
  clearClaim(event) {
    this.claims.delete(event);
  }
  *unclaimed() {
    let removed = 0;
    let cursor = this.events.first;
    while (cursor) {
      const event = cursor.value;
      if (!this.isClaimed(event))
        yield event;
      cursor = cursor.next;
    }
    return removed;
  }
  prune(limit) {
    let removed = 0;
    const unclaimed = this.unclaimed();
    for (const event of unclaimed) {
      this.remove(event);
      removed++;
      if (limit && removed >= limit)
        break;
    }
    return removed;
  }
  getKindIndex(kind) {
    if (!this.kinds.has(kind))
      this.kinds.set(kind, new Set);
    return this.kinds.get(kind);
  }
  getAuthorsIndex(author) {
    if (!this.authors.has(author))
      this.authors.set(author, new Set);
    return this.authors.get(author);
  }
  getKindAuthorIndex(kind, pubkey) {
    const key = `${kind}:${pubkey}`;
    if (!this.kindAuthor.has(key))
      this.kindAuthor.set(key, new Set);
    return this.kindAuthor.get(key);
  }
  getTagIndex(tagAndValue) {
    return this.tags.get(tagAndValue) ?? this.buildTagIndexes([tagAndValue]).get(tagAndValue);
  }
  buildTagIndexes(tagAndValues) {
    const built = new Map;
    for (const key of tagAndValues)
      if (!this.tags.has(key))
        built.set(key, new Set);
    if (built.size === 0)
      return built;
    const ts = Date.now();
    for (let item = this.events.first;item !== null; item = item.next) {
      for (const tag of getIndexableTags(item.value))
        built.get(tag)?.add(item.value);
    }
    const took = Date.now() - ts;
    if (took > 100)
      this.log(`Built ${built.size} tag indexes took ${took}ms`);
    for (const [key, events] of built)
      this.tags.set(key, events);
    return built;
  }
  removeFromSortedArray(array, event) {
    if (array.length === 0)
      return;
    const result = binarySearch(array, (mid) => mid.created_at - event.created_at);
    if (result) {
      let index = result[0];
      let found = false;
      if (array[index] === event) {
        array.splice(index, 1);
        return;
      }
      for (let i = index - 1;i >= 0 && array[i].created_at === event.created_at; i--) {
        if (array[i] === event) {
          array.splice(i, 1);
          found = true;
          break;
        }
      }
      if (found)
        return;
      for (let i = index + 1;i < array.length && array[i].created_at === event.created_at; i++) {
        if (array[i] === event) {
          array.splice(i, 1);
          return;
        }
      }
    }
    const idx = array.indexOf(event);
    if (idx !== -1)
      array.splice(idx, 1);
  }
  *iterateAuthors(authors) {
    for (const author of authors) {
      const events = this.authors.get(author);
      if (events) {
        for (const event of events)
          yield event;
      }
    }
  }
  *iterateTag(tag, values) {
    const keys = Array.from(values, (value) => tag + ":" + value);
    const built = this.buildTagIndexes(keys);
    for (const key of keys) {
      const events = built.get(key) ?? this.tags.get(key);
      if (events) {
        for (const event of events)
          yield event;
      }
    }
  }
  *iterateKinds(kinds) {
    for (const kind of kinds) {
      const events = this.kinds.get(kind);
      if (events) {
        for (const event of events)
          yield event;
      }
    }
  }
  *iterateTime(since, until) {
    yield* this.created_at.range(since, until);
  }
  *iterateIds(ids) {
    for (const id of ids) {
      if (this.events.has(id))
        yield this.events.get(id);
    }
  }
  getEventsForFilter(filter) {
    if (filter.search)
      return new Set;
    const conditions = [];
    if (filter.ids)
      conditions.push([new Set(this.iterateIds(filter.ids))]);
    const tagConditions = [];
    for (const t of INDEXABLE_TAGS) {
      const values = filter[`&${t}`];
      if (values?.length)
        for (const value of values)
          tagConditions.push([t + ":" + value]);
    }
    for (const t of INDEXABLE_TAGS) {
      const values = filter[`#${t}`];
      if (values?.length) {
        const andValues = filter[`&${t}`];
        const filteredValues = andValues ? values.filter((v) => !andValues.includes(v)) : values;
        if (filteredValues.length > 0)
          tagConditions.push(filteredValues.map((value) => t + ":" + value));
      }
    }
    const tagKeys = tagConditions.flat();
    const tagSets = new Map;
    for (const key of tagKeys) {
      const cached = this.tags.get(key);
      if (cached)
        tagSets.set(key, cached);
    }
    for (const [key, events] of this.buildTagIndexes(tagKeys))
      tagSets.set(key, events);
    for (const keys of tagConditions)
      conditions.push(keys.map((key) => tagSets.get(key)));
    if (filter.authors && filter.kinds && filter.authors.length * filter.kinds.length <= 20) {
      const sets = [];
      for (const kind of filter.kinds) {
        for (const author of filter.authors) {
          const events = this.kindAuthor.get(`${kind}:${author}`);
          if (events)
            sets.push(events);
        }
      }
      conditions.push(sets);
    } else {
      if (filter.authors)
        conditions.push(getSets(this.authors, filter.authors));
      if (filter.kinds)
        conditions.push(getSets(this.kinds, filter.kinds));
    }
    if (conditions.some((sets) => sets.length === 0))
      return new Set;
    const { since, until, limit } = filter;
    const timed = since !== undefined || until !== undefined;
    if (conditions.length === 0 && !timed && !limit)
      return new Set(this.events.values());
    const size = (sets) => sets.reduce((total, set) => total + set.size, 0);
    conditions.sort((a, b) => size(a) - size(b));
    const matches = (event) => conditions.every((sets) => sets.some((set) => set.has(event)));
    const base = conditions.length > 0 ? size(conditions[0]) : Infinity;
    const range = this.created_at.count(since, until);
    if (range <= base || limit && 2 * limit * range / base < base * Math.log2(base)) {
      const found = [];
      for (const event of this.created_at.range(since, until)) {
        if (limit && found.length >= limit && event.created_at !== found[found.length - 1].created_at)
          break;
        if (matches(event))
          found.push(event);
      }
      return new Set(limit && found.length > limit ? newest(found, limit) : found);
    }
    if (conditions.length === 1 && conditions[0].length === 1 && !timed && !(limit && base > limit))
      return conditions[0][0];
    const [first, ...rest] = conditions;
    const found = new Set;
    for (const set of first) {
      for (const event of set) {
        if (since !== undefined && event.created_at < since)
          continue;
        if (until !== undefined && event.created_at > until)
          continue;
        if (rest.every((sets) => sets.some((other) => other.has(event))))
          found.add(event);
      }
    }
    return limit && found.size > limit ? new Set(newest(Array.from(found), limit)) : found;
  }
  getTagSets(tag, values) {
    const keys = values.map((value) => tag + ":" + value);
    const built = this.buildTagIndexes(keys);
    const sets = [];
    for (const key of keys) {
      const events = built.get(key) ?? this.tags.get(key);
      if (events)
        sets.push(events);
    }
    return sets;
  }
  getEventsForFilters(filters) {
    if (filters.length === 0)
      return new Set;
    let events = new Set;
    for (const filter of filters) {
      const filtered = this.getEventsForFilter(filter);
      for (const event of filtered)
        events.add(event);
    }
    return events;
  }
  reset() {
    this.events.clear();
    this.kinds.clear();
    this.authors.clear();
    this.kindAuthor.clear();
    this.tags.clear();
    this.created_at.clear();
    this.replaceable.clear();
    this.claims = new WeakMap;
  }
}

// node_modules/applesauce-core/dist/event-store/event-models.js
var import_hash_sum2 = __toESM(require_hash_sum(), 1);

// node_modules/applesauce-core/dist/observable/keyed-router.js
class KeyedRouter {
  source;
  key;
  routes = new Map;
  size = 0;
  subscription = null;
  constructor(source, key) {
    this.source = source;
    this.key = key;
  }
  route(key) {
    return new Observable((subscriber) => {
      let subscribers = this.routes.get(key);
      if (!subscribers)
        this.routes.set(key, subscribers = new Set);
      subscribers.add(subscriber);
      this.size++;
      this.connect();
      return () => {
        if (!subscribers.delete(subscriber))
          return;
        if (subscribers.size === 0 && this.routes.get(key) === subscribers)
          this.routes.delete(key);
        if (--this.size === 0) {
          this.subscription?.unsubscribe();
          this.subscription = null;
        }
      };
    });
  }
  connect() {
    if (this.subscription)
      return;
    const subscription = this.source.subscribe({
      next: (value) => this.dispatch(value),
      error: (error) => this.terminate((subscriber) => subscriber.error(error)),
      complete: () => this.terminate((subscriber) => subscriber.complete())
    });
    this.subscription = subscription.closed ? null : subscription;
  }
  dispatch(value) {
    const subscribers = this.routes.get(this.key(value));
    if (!subscribers)
      return;
    if (subscribers.size === 1)
      subscribers.values().next().value.next(value);
    else
      for (const subscriber of Array.from(subscribers))
        if (subscribers.has(subscriber))
          subscriber.next(value);
  }
  terminate(notify) {
    const subscribers = [];
    for (const set of this.routes.values()) {
      subscribers.push(...set);
      set.clear();
    }
    this.routes = new Map;
    this.size = 0;
    this.subscription = null;
    for (const subscriber of subscribers)
      notify(subscriber);
  }
}
var routers = new WeakMap;
function getKeyedRouter(source, name, key) {
  let named = routers.get(source);
  if (!named)
    routers.set(source, named = new Map);
  let router = named.get(name);
  if (!router)
    named.set(name, router = new KeyedRouter(source, key));
  return router;
}

// node_modules/applesauce-core/dist/observable/claim-events.js
function claimEvents(claims) {
  return (source) => {
    const seen = new Set;
    return source.pipe(tap((message) => {
      if (message === undefined)
        return;
      if (Array.isArray(message)) {
        for (const event of message) {
          if (seen.has(event))
            continue;
          seen.add(event);
          claims.claim(event);
        }
      } else if (!seen.has(message)) {
        seen.add(message);
        claims.claim(message);
      }
    }), finalize(() => {
      for (const e of seen)
        claims.removeClaim(e);
    }));
  };
}

// node_modules/applesauce-core/dist/observable/claim-latest.js
function claimLatest(claims) {
  return (source) => {
    let latest = undefined;
    return source.pipe(tap((event) => {
      if (latest !== event) {
        if (latest)
          claims.removeClaim(latest);
        if (event)
          claims.claim(event);
        latest = event;
      }
    }), finalize(() => {
      if (latest)
        claims.removeClaim(latest);
    }));
  };
}

// node_modules/applesauce-core/dist/models/base.js
function getEventFromStores(store, pointer) {
  const r = store.getEvent(pointer.id);
  if (r instanceof Promise)
    return from(r);
  else
    return of(r);
}
function getReplaceableFromStores(store, pointer) {
  const r = store.getReplaceable(pointer.kind, pointer.pubkey, pointer.identifier);
  if (r instanceof Promise)
    return from(r);
  else
    return of(r);
}
function getByFiltersFromStores(store, filters) {
  const r = store.getByFilters(filters);
  if (r instanceof Promise) {
    return from(r).pipe(mergeMap((events) => from(events)));
  } else {
    return from(r);
  }
}
function loadEventUsingFallback(store, pointer) {
  return switchMap((event) => {
    if (event)
      return of(event);
    if (!store.eventLoader)
      return of(event);
    return from(store.eventLoader(pointer)).pipe(startWith(undefined));
  });
}
var eventId = (event) => event.id;
var kindAuthor = (event) => event.kind + ":" + event.pubkey;
var byId = (source, id) => getKeyedRouter(source, "id", eventId).route(id);
var byKindAuthor = (source, kind, pubkey) => getKeyedRouter(source, "kind:pubkey", kindAuthor).route(kind + ":" + pubkey);
function EventModel(pointer) {
  if (typeof pointer === "string")
    pointer = { id: pointer };
  return (store) => {
    const s = store;
    return merge(defer(() => getEventFromStores(s, pointer)).pipe(s.eventLoader ? loadEventUsingFallback(s, pointer) : identity), byId(s.insert$, pointer.id), byId(s.remove$, pointer.id).pipe(take(1), map(() => {
      return;
    }))).pipe(distinctUntilChanged((a, b) => a?.id === b?.id), claimLatest(s));
  };
}
function ReplaceableModel(pointer) {
  return (store) => {
    const s = store;
    let current = undefined;
    return merge(defer(() => getReplaceableFromStores(s, pointer)).pipe(s.eventLoader ? loadEventUsingFallback(s, pointer) : identity), byKindAuthor(s.insert$, pointer.kind, pointer.pubkey).pipe(filter((e) => pointer.identifier !== undefined ? getReplaceableIdentifier(e) === pointer.identifier : true))).pipe(tap((event) => current = event), mergeWith(byKindAuthor(s.remove$, pointer.kind, pointer.pubkey).pipe(filter((e) => {
      return e.id === current?.id;
    }), map(() => {
      return;
    }))), distinctUntilChanged((prev, event) => {
      if (prev === undefined || event === undefined) {
        return prev === event;
      }
      return event.created_at < prev.created_at;
    }), claimLatest(s));
  };
}
function TimelineModel(filters, includeOldVersion) {
  filters = Array.isArray(filters) ? filters : [filters];
  return (store) => {
    const s = store;
    const seen = new Map;
    const getTimelineUID = (event) => includeOldVersion ? event.id : getEventUID(event);
    const matches = compileFilters(filters);
    return defer(() => {
      const r = s.getTimeline(filters);
      if (r instanceof Promise)
        return from(r);
      else
        return of(r);
    }).pipe(claimEvents(s), mergeWith(s.insert$.pipe(filter(matches), claimEvents(s))), mergeWith(s.remove$.pipe(filter(matches), map((e) => e.id))), scan((timeline, event) => {
      if (typeof event === "string") {
        const index = timeline.findIndex((e) => e.id === event);
        if (index === -1)
          return timeline;
        const uid = getTimelineUID(timeline[index]);
        if (seen.get(uid)?.id === event)
          seen.delete(uid);
        const newTimeline = [...timeline];
        newTimeline.splice(index, 1);
        return newTimeline;
      }
      if (Array.isArray(event)) {
        seen.clear();
        for (const e of event)
          seen.set(getTimelineUID(e), e);
        return [...event];
      }
      const uid = getTimelineUID(event);
      const existing = seen.get(uid);
      if (existing && (!isReplaceable(event.kind) || !includeOldVersion && event.created_at < existing.created_at)) {
        return timeline;
      }
      const newTimeline = [...timeline];
      if (!includeOldVersion && isReplaceable(event.kind)) {
        seen.set(uid, event);
        if (existing) {
          const index = newTimeline.indexOf(existing);
          if (index !== -1)
            newTimeline.splice(index, 1);
        }
      } else {
        seen.set(uid, event);
      }
      insertEventIntoDescendingList(newTimeline, event);
      return newTimeline;
    }, []), distinctUntilChanged(), finalize(() => seen.clear()));
  };
}
function FiltersModel(filters, onlyNew = false) {
  filters = Array.isArray(filters) ? filters : [filters];
  return (store) => {
    const s = store;
    const existingEvents$ = onlyNew ? EMPTY : defer(() => getByFiltersFromStores(s, filters));
    const newEvents$ = s.insert$.pipe(filter(compileFilters(filters)));
    return merge(existingEvents$, newEvents$);
  };
}

// node_modules/applesauce-core/dist/observable/watch-event-updates.js
function watchEventUpdates(eventStore) {
  return (source) => {
    let latest;
    return merge(source.pipe(tap((value) => latest = value)), eventStore.update$.pipe(filter((e) => e.id === latest?.id)));
  };
}
// node_modules/applesauce-core/dist/models/contacts.js
function ContactsModel(user) {
  if (typeof user === "string")
    user = { pubkey: user };
  return (events) => events.replaceable({ kind: Contacts, pubkey: user.pubkey, relays: user.relays }).pipe(watchEventUpdates(events), map((e) => e ? getContacts(e) : []));
}

// node_modules/applesauce-core/dist/models/mailboxes.js
function MailboxesModel(user) {
  if (typeof user === "string")
    user = { pubkey: user };
  return (events) => events.replaceable({ kind: RelayList, pubkey: user.pubkey, relays: user.relays }).pipe(map((event) => event && {
    inboxes: getInboxes(event),
    outboxes: getOutboxes(event)
  }));
}

// node_modules/applesauce-core/dist/models/profile.js
function ProfileModel(user) {
  if (typeof user === "string")
    user = { pubkey: user };
  return (events) => events.replaceable({ kind: Metadata, pubkey: user.pubkey, relays: user.relays }).pipe(filter(isValidProfile), map((event) => event && getProfileContent(event)));
}

// node_modules/applesauce-core/dist/event-store/event-models.js
class EventModels {
  models = new Map;
  modelKeepWarm = 60000;
  destroy$ = new ReplaySubject(1);
  model(constructor, ...args) {
    let models = this.models.get(constructor);
    if (!models) {
      models = new Map;
      this.models.set(constructor, models);
    }
    const key = constructor.getKey ? constructor.getKey(...args) : import_hash_sum2.default(args);
    let model = models.get(key);
    if (!model) {
      const cleanup = () => {
        if (models.get(key) === model)
          models.delete(key);
      };
      model = constructor(...args)(this).pipe(finalize(cleanup), share({
        connector: () => new ReplaySubject(1),
        resetOnComplete: () => merge(timer(this.modelKeepWarm), this.destroy$),
        resetOnRefCountZero: () => merge(timer(this.modelKeepWarm), this.destroy$)
      }), takeUntil(this.destroy$));
      models.set(key, model);
    }
    return model;
  }
  filters(filters, onlyNew = false) {
    if (!Array.isArray(filters))
      filters = [filters];
    return FiltersModel(filters, onlyNew)(this).pipe(takeUntil(this.destroy$));
  }
  event(pointer) {
    if (typeof pointer === "string" || isEventPointer(pointer))
      return this.model(EventModel, pointer);
    else
      return this.replaceable(pointer);
  }
  replaceable(...args) {
    let pointer;
    if (args.length === 1) {
      pointer = args[0];
    } else if (args.length === 3 || args.length === 2) {
      let [kind, pubkey, identifier] = args;
      pointer = { kind, pubkey, identifier };
    }
    if (!pointer)
      throw new Error("Invalid arguments, expected address pointer or kind, pubkey, identifier");
    return this.model(ReplaceableModel, pointer);
  }
  addressable(pointer) {
    return this.replaceable(pointer);
  }
  timeline(filters, includeOldVersion = false) {
    return this.model(TimelineModel, filters, includeOldVersion);
  }
  profile(user) {
    return this.model(ProfileModel, user);
  }
  contacts(user) {
    if (typeof user === "string")
      user = { pubkey: user };
    return this.model(ContactsModel, user);
  }
  mailboxes(user) {
    if (typeof user === "string")
      user = { pubkey: user };
    return this.model(MailboxesModel, user);
  }
  dispose() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}

// node_modules/applesauce-core/dist/event-store/expiration-manager.js
var MAX_TIMER_DELAY = 2147483647;

class ExpirationManager {
  expired$;
  expiredSubject;
  expirations = new Map;
  timer = null;
  nextCheck = null;
  constructor() {
    this.expiredSubject = new Subject;
    this.expired$ = this.expiredSubject.asObservable();
  }
  track(event) {
    const expiration = getExpirationTimestamp(event);
    if (!expiration || !Number.isFinite(expiration))
      return;
    const now = unixNow();
    if (expiration <= now)
      return;
    this.expirations.set(event.id, expiration);
    if (this.timer && this.nextCheck && this.nextCheck <= expiration)
      return;
    this.scheduleNextCheck(expiration, now);
  }
  forget(eventId) {
    this.expirations.delete(eventId);
  }
  check(event) {
    const expiration = getExpirationTimestamp(event);
    if (!expiration)
      return false;
    return expiration <= unixNow();
  }
  dispose() {
    if (this.timer)
      clearTimeout(this.timer);
    this.timer = null;
    this.nextCheck = null;
    this.expirations.clear();
    this.expiredSubject.complete();
  }
  [Symbol.dispose]() {
    this.dispose();
  }
  scheduleNextCheck(expiration, now = unixNow()) {
    if (this.timer)
      clearTimeout(this.timer);
    this.timer = null;
    this.nextCheck = null;
    const timeout = expiration - now;
    if (timeout <= 0)
      return;
    this.timer = setTimeout(this.emitNotifications.bind(this), Math.min(timeout * 1000 + 10, MAX_TIMER_DELAY));
    this.nextCheck = expiration;
  }
  emitNotifications() {
    const now = unixNow();
    let nextExpiration = Infinity;
    for (const [id, expiration] of this.expirations) {
      if (expiration <= now) {
        this.expirations.delete(id);
        this.expiredSubject.next(id);
      } else if (expiration < nextExpiration) {
        nextExpiration = expiration;
      }
    }
    if (nextExpiration !== Infinity) {
      this.scheduleNextCheck(nextExpiration, now);
    } else {
      this.timer = null;
      this.nextCheck = null;
    }
  }
}

// node_modules/applesauce-core/dist/event-store/event-store.js
class EventStore extends EventModels {
  database;
  memory;
  deletes;
  expiration;
  keepOldVersions = false;
  keepExpired = false;
  keepDeleted = false;
  _verifyEventMethod = verifyEvent;
  get verifyEvent() {
    return this._verifyEventMethod;
  }
  set verifyEvent(method) {
    this._verifyEventMethod = method;
    if (method === undefined)
      console.warn("[applesauce-core] EventStore.verifyEvent is undefined; signature checks are disabled.");
  }
  insert$ = new Subject;
  update$ = new Subject;
  remove$ = new Subject;
  eventLoader;
  internalSubscriptions = new Subscription;
  constructor(options) {
    super();
    if (options?.database) {
      this.database = options.database;
      this.memory = new EventMemory;
    } else {
      this.database = this.memory = new EventMemory;
    }
    if (options?.keepDeleted !== undefined)
      this.keepDeleted = options.keepDeleted;
    if (options?.keepExpired !== undefined)
      this.keepExpired = options.keepExpired;
    if (options?.keepOldVersions !== undefined)
      this.keepOldVersions = options.keepOldVersions;
    if (options && "verifyEvent" in options)
      this.verifyEvent = options.verifyEvent;
    this.deletes = options?.deleteManager ?? new DeleteManager;
    this.internalSubscriptions.add(this.deletes.deleted$.subscribe(this.handleDeleteNotification.bind(this)));
    this.expiration = options?.expirationManager ?? new ExpirationManager;
    this.internalSubscriptions.add(this.expiration.expired$.subscribe(this.handleExpiredNotification.bind(this)));
  }
  mapToMemory(event) {
    if (event === undefined)
      return;
    if (!this.memory)
      return event;
    return this.memory.add(event);
  }
  handleDeleteNotification({ pointer, until }) {
    if (this.keepDeleted)
      return;
    if (isEventPointer(pointer)) {
      const event = this.getEvent(pointer.id);
      if (event && until >= event.created_at && eventMatchesPointer(event, pointer)) {
        this.remove(event);
      }
    } else if (isAddressPointer(pointer)) {
      const events = this.getReplaceableHistory(pointer.kind, pointer.pubkey, pointer.identifier);
      if (events) {
        for (const event of events) {
          if (until >= event.created_at && eventMatchesPointer(event, pointer)) {
            this.remove(event);
          }
        }
      }
    }
  }
  handleExpiredNotification(id) {
    if (this.keepExpired)
      return;
    this.remove(id);
  }
  static copySymbolsToDuplicateEvent(source, dest) {
    if (source.kind !== dest.kind)
      throw new Error("Source and destination events must have the same kind");
    if (isRegularKind(source.kind) && source.id !== dest.id)
      throw new Error("Source and destination events must have the same ID");
    if (isReplaceable(source.kind) && (source.pubkey !== dest.pubkey || getReplaceableIdentifier(source) !== getReplaceableIdentifier(dest)))
      throw new Error("Source and destination events must have the same pubkey and replaceable identifier");
    let changed = false;
    const relays = getSeenRelays(source);
    if (relays) {
      for (const relay of relays)
        addSeenRelay(dest, relay);
      changed = true;
    }
    const symbols = [
      [FromCacheSymbol, "any-duplicate"],
      [verifiedSymbol2, "same-id-only"],
      [EncryptedContentSymbol, "same-id-only"]
    ];
    const sameVersion = source.id === dest.id;
    for (const [symbol, disposition] of symbols) {
      if (disposition === "same-id-only" && !sameVersion)
        continue;
      if (symbol in source && !(symbol in dest)) {
        setCachedValue(dest, symbol, Reflect.get(source, symbol));
        changed = true;
      }
    }
    return changed;
  }
  add(event, fromRelay) {
    if (event.kind === EventDeletion) {
      this.deletes.add(event);
      return event;
    }
    if (this.deletes.check(event))
      return event;
    const expiration = getExpirationTimestamp(event);
    if (this.keepExpired === false && expiration && expiration <= unixNow())
      return null;
    if (fromRelay)
      addSeenRelay(event, fromRelay);
    const identifier = isReplaceable(event.kind) ? getReplaceableIdentifier(event) : undefined;
    if (this.keepOldVersions === false && isReplaceable(event.kind)) {
      const existing = this.database.getReplaceableHistory(event.kind, event.pubkey, identifier);
      if (existing && existing.length > 0) {
        let winner = existing[0];
        for (const e of existing) {
          if (e.created_at > winner.created_at || e.created_at === winner.created_at && e.id < winner.id)
            winner = e;
        }
        const incomingBeatsWinner = event.created_at > winner.created_at || event.created_at === winner.created_at && event.id < winner.id;
        if (!incomingBeatsWinner) {
          if (EventStore.copySymbolsToDuplicateEvent(event, winner))
            this.update(winner);
          return winner;
        }
      }
    }
    if (this.verifyEvent && this.verifyEvent(event) === false)
      return null;
    const existing = this.memory.getEvent(event.id);
    if (existing) {
      if (existing !== event && EventStore.copySymbolsToDuplicateEvent(event, existing))
        this.update(existing);
      return existing;
    }
    this.memory.add(event);
    const inserted = this.mapToMemory(this.database.add(event));
    if (inserted === event) {
      setCachedValue(inserted, EventStoreSymbol, this);
      this.insert$.next(inserted);
    } else {
      if (EventStore.copySymbolsToDuplicateEvent(event, inserted))
        this.update(inserted);
    }
    if (this.keepOldVersions === false && isReplaceable(event.kind)) {
      const existing = this.database.getReplaceableHistory(event.kind, event.pubkey, identifier);
      if (existing && existing.length > 0) {
        let winner = existing[0];
        for (const e of existing) {
          if (e.created_at > winner.created_at || e.created_at === winner.created_at && e.id < winner.id)
            winner = e;
        }
        const losers = existing.filter((e) => e !== winner);
        for (const old of losers)
          this.remove(old);
        if (losers.length > 0)
          return winner;
      }
    }
    if (this.keepExpired === false && expiration !== undefined)
      this.expiration.track(inserted);
    return inserted;
  }
  remove(event) {
    const eventId = typeof event === "string" ? event : event.id;
    let instance = this.memory.getEvent(eventId);
    this.expiration.forget(eventId);
    if (instance)
      Reflect.deleteProperty(instance, EventStoreSymbol);
    if (this.memory !== this.database)
      this.memory.remove(event);
    const removed = this.database.remove(event);
    if (removed && instance)
      this.remove$.next(instance);
    return removed;
  }
  removeByFilters(filters) {
    const eventsToRemove = this.getByFilters(filters);
    for (const event of eventsToRemove)
      this.expiration.forget(event.id);
    if (this.memory !== this.database)
      this.memory.removeByFilters(filters);
    const removedCount = this.database.removeByFilters(filters);
    for (const event of eventsToRemove) {
      this.remove$.next(event);
    }
    return removedCount;
  }
  update(event) {
    const e = this.database.add(event);
    if (!e)
      return false;
    this.database.update?.(event);
    this.update$.next(event);
    return true;
  }
  hasEvent(id) {
    if (typeof id === "string")
      return this.memory.hasEvent(id) || this.database.hasEvent(id);
    else if (isEventPointer(id))
      return this.memory.hasEvent(id.id) || this.database.hasEvent(id.id);
    else
      return this.hasReplaceable(id.kind, id.pubkey, id.identifier);
  }
  getEvent(id) {
    if (typeof id === "string")
      return this.memory.getEvent(id) ?? this.mapToMemory(this.database.getEvent(id));
    else if (isEventPointer(id))
      return this.memory.getEvent(id.id) ?? this.mapToMemory(this.database.getEvent(id.id));
    else
      return this.getReplaceable(id.kind, id.pubkey, id.identifier);
  }
  hasReplaceable(kind, pubkey, d) {
    return this.memory.hasReplaceable(kind, pubkey, d) || this.database.hasReplaceable(kind, pubkey, d);
  }
  getReplaceable(kind, pubkey, identifier) {
    return this.memory.getReplaceable(kind, pubkey, identifier) ?? this.mapToMemory(this.database.getReplaceable(kind, pubkey, identifier));
  }
  getReplaceableHistory(kind, pubkey, identifier) {
    return this.memory.getReplaceableHistory(kind, pubkey, identifier) ?? this.database.getReplaceableHistory(kind, pubkey, identifier)?.map((e) => this.mapToMemory(e) ?? e);
  }
  getByFilters(filters) {
    const events = this.database.getByFilters(filters);
    if (this.memory)
      return events.map((e) => this.mapToMemory(e));
    else
      return events;
  }
  getSyncPairs(filters) {
    if (this.database.getSyncPairs)
      return this.database.getSyncPairs(filters);
    const events = this.database.getByFilters(filters);
    return events.map(({ id, created_at }) => ({ id, created_at }));
  }
  getTimeline(filters) {
    const events = this.database.getTimeline(filters);
    if (this.memory)
      return events.map((e) => this.mapToMemory(e));
    else
      return events;
  }
  touch(event) {
    return this.memory.touch(event);
  }
  claim(event) {
    return this.memory.claim(event);
  }
  isClaimed(event) {
    return this.memory.isClaimed(event) ?? false;
  }
  removeClaim(event) {
    return this.memory.removeClaim(event);
  }
  clearClaim(event) {
    return this.memory.clearClaim(event);
  }
  unclaimed() {
    return this.memory.unclaimed() || function* () {}();
  }
  prune(limit) {
    return this.memory.prune(limit) ?? 0;
  }
  dispose() {
    const loader = this.eventLoader;
    if (loader && typeof loader[Symbol.dispose] === "function")
      loader[Symbol.dispose]();
    this.eventLoader = undefined;
    super.dispose();
    this.internalSubscriptions.unsubscribe();
    this.expiration.dispose?.();
    this.insert$.complete();
    this.update$.complete();
    this.remove$.complete();
  }
  [Symbol.dispose]() {
    this.dispose();
  }
}
// node_modules/applesauce-core/dist/event-store/optimistic-verifier.js
var import_fast_deep_equal2 = __toESM(require_fast_deep_equal(), 1);
// node_modules/applesauce-core/dist/observable/combine-latest-by-index.js
var NOT_YET = Symbol("NOT_YET");
// node_modules/applesauce-core/dist/observable/combine-latest-by-key.js
var NOT_YET2 = Symbol("NOT_YET");
// node_modules/applesauce-core/dist/observable/combine-latest-by-value.js
var NOT_YET3 = Symbol("NOT_YET");
function combineLatestByValue(project) {
  return (source$) => new Observable((subscriber) => {
    const slots = new Map;
    let sourceCompleted = false;
    let currentValues = [];
    let batchingSourceNext = false;
    function checkComplete() {
      if (!sourceCompleted)
        return;
      for (const slot of slots.values()) {
        if (!slot.completed)
          return;
      }
      subscriber.complete();
    }
    function tryEmit() {
      for (const value of currentValues) {
        const slot = slots.get(value);
        if (!slot || slot.value === NOT_YET3)
          return;
      }
      const out = new Map;
      for (const value of currentValues) {
        const slot = slots.get(value);
        if (!slot)
          return;
        out.set(value, slot.value);
      }
      subscriber.next(out);
    }
    function createSlot(value) {
      const slot = { value: NOT_YET3, completed: false };
      let child$;
      try {
        child$ = project(value);
      } catch (err) {
        subscriber.error(err);
        return;
      }
      slot.sub = child$.subscribe({
        next(nextValue) {
          slot.value = nextValue;
          if (batchingSourceNext) {
            return;
          }
          tryEmit();
        },
        error(err) {
          subscriber.error(err);
        },
        complete() {
          slot.completed = true;
          checkComplete();
        }
      });
      return slot;
    }
    const sourceSub = source$.subscribe({
      next(input) {
        batchingSourceNext = true;
        const uniqueValues = [];
        const nextValueSet = new Set;
        for (const value of input) {
          if (nextValueSet.has(value))
            continue;
          nextValueSet.add(value);
          uniqueValues.push(value);
        }
        currentValues = uniqueValues;
        for (const [value, slot] of slots) {
          if (!nextValueSet.has(value)) {
            slot.sub?.unsubscribe();
            slots.delete(value);
          }
        }
        for (const value of currentValues) {
          if (!slots.has(value)) {
            const slot = createSlot(value);
            if (!slot) {
              batchingSourceNext = false;
              return;
            }
            slots.set(value, slot);
          }
        }
        batchingSourceNext = false;
        tryEmit();
      },
      error(err) {
        subscriber.error(err);
      },
      complete() {
        sourceCompleted = true;
        checkComplete();
      }
    });
    return () => {
      sourceSub.unsubscribe();
      for (const slot of slots.values()) {
        slot.sub?.unsubscribe();
      }
      slots.clear();
    };
  });
}
// node_modules/applesauce-core/dist/observable/map-events-to-store.js
function mapEventsToStore(store, removeDuplicates = true) {
  return (source) => new Observable((observer) => {
    const seen = removeDuplicates ? new WeakSet : undefined;
    let pending = 0;
    let done = false;
    const emit = (event) => {
      if (event === null || event === undefined)
        return;
      if (seen && typeof event === "object") {
        if (seen.has(event))
          return;
        seen.add(event);
      }
      observer.next(event);
    };
    const sub = source.subscribe({
      next: (event) => {
        if (typeof event === "string")
          return observer.next(event);
        let result;
        try {
          result = store.add(event);
        } catch {
          return;
        }
        if (!(result instanceof Promise))
          return emit(result);
        pending++;
        result.then(emit, () => {}).finally(() => {
          pending--;
          if (done && pending === 0)
            observer.complete();
        });
      },
      error: (err) => observer.error(err),
      complete: () => {
        done = true;
        if (pending === 0)
          observer.complete();
      }
    });
    return () => sub.unsubscribe();
  });
}
function filterDuplicateEvents(store) {
  return mapEventsToStore(store, true);
}
// node_modules/applesauce-core/dist/observable/relay-selection.js
function includeMailboxes(store, type = "outbox") {
  const withRelays = (user, event) => {
    if (!event)
      return user;
    const relays = type === "outbox" ? getOutboxes(event) : getInboxes(event);
    return relays ? addRelayHintsToPointer(user, relays) : user;
  };
  return (source) => new Observable((observer) => {
    const lists = new Map;
    let contacts;
    let updating = false;
    let sourceDone = false;
    const emit = () => {
      if (updating || !contacts)
        return;
      const users = [];
      for (const user of contacts) {
        const list = lists.get(user.pubkey);
        if (!list.ready)
          return;
        if (list.user !== user) {
          list.user = user;
          list.pointer = withRelays(user, list.event);
        }
        users.push(list.pointer);
      }
      observer.next(users);
    };
    const complete = () => {
      if (sourceDone && Array.from(lists.values()).every((list) => list.done))
        observer.complete();
    };
    const sub = source.subscribe({
      next: (next) => {
        contacts = next;
        updating = true;
        const pubkeys = new Set(next.map((user) => user.pubkey));
        for (const [pubkey, list] of lists) {
          if (pubkeys.has(pubkey))
            continue;
          list.sub?.unsubscribe();
          lists.delete(pubkey);
        }
        for (const pubkey of pubkeys) {
          if (lists.has(pubkey))
            continue;
          const list = { ready: false, done: false };
          lists.set(pubkey, list);
          list.sub = store.replaceable({ kind: 10002, pubkey }).subscribe({
            next: (event) => {
              list.event = event;
              list.user = undefined;
              list.ready = true;
              emit();
            },
            error: (err) => observer.error(err),
            complete: () => {
              list.done = true;
              complete();
            }
          });
        }
        updating = false;
        emit();
      },
      error: (err) => observer.error(err),
      complete: () => {
        sourceDone = true;
        complete();
      }
    });
    return () => {
      sub.unsubscribe();
      for (const list of lists.values())
        list.sub?.unsubscribe();
      lists.clear();
    };
  });
}
function ignoreBlacklistedRelays(blacklist) {
  return pipe(combineLatestWith(isObservable(blacklist) ? blacklist : of(blacklist)), map(([users, blacklist]) => removeBlacklistedRelays(users, blacklist)));
}
// node_modules/applesauce-core/dist/models/outbox.js
var import_hash_sum3 = __toESM(require_hash_sum(), 1);
function OutboxModel(user, opts) {
  return (store) => store.contacts(user).pipe(includeMailboxes(store, opts.type), opts?.blacklist ? ignoreBlacklistedRelays(opts.blacklist) : identity, map((users) => selectOptimalRelays(users, opts)));
}
var optionIds = new WeakMap;
var nextOptionId = 0;
function optionKey(value) {
  if (typeof value !== "function" && (typeof value !== "object" || value === null || Array.isArray(value)))
    return value;
  let id = optionIds.get(value);
  if (id === undefined)
    optionIds.set(value, id = nextOptionId++);
  return `ref:${id}`;
}
OutboxModel.getKey = (user, opts) => {
  const p = typeof user === "string" ? user : user.pubkey;
  return import_hash_sum3.default([
    p,
    opts.type,
    opts.maxConnections,
    opts.maxRelaysPerUser,
    optionKey(opts.blacklist),
    optionKey(opts.score)
  ]);
};
// node_modules/applesauce-common/dist/helpers/external-id.js
function parseExternalPointer(identifier) {
  if (identifier.startsWith("#"))
    return { kind: "#", identifier };
  if (identifier.startsWith("geo:"))
    return { kind: "geo", identifier };
  if (identifier.startsWith("iso3166:"))
    return { kind: "iso3166", identifier };
  if (identifier.startsWith("isbn:"))
    return { kind: "isbn", identifier };
  if (identifier.startsWith("podcast:guid:"))
    return { kind: "podcast:guid", identifier };
  if (identifier.startsWith("podcast:item:guid:"))
    return { kind: "podcast:item:guid", identifier };
  if (identifier.startsWith("podcast:publisher:guid:"))
    return { kind: "podcast:publisher:guid", identifier };
  if (identifier.startsWith("isan:"))
    return { kind: "isan", identifier };
  if (identifier.startsWith("doi:"))
    return { kind: "doi", identifier };
  const blockchainMatch = identifier.match(/^([a-z0-9]+):(?:\d+:)?(tx|address):.+$/);
  if (blockchainMatch) {
    const [, blockchain, type] = blockchainMatch;
    return { kind: `${blockchain}:${type}`, identifier };
  }
  try {
    let normalized;
    if (/^(?:https?|wss?):\/\//i.test(identifier)) {
      const serialized = serializeURL(identifier);
      const hash = serialized.indexOf("#");
      normalized = hash === -1 ? serialized : serialized.slice(0, hash);
    } else {
      const url = new URL(identifier);
      url.hash = "";
      normalized = url.href;
    }
    return { kind: "web", identifier: normalized };
  } catch {}
  return null;
}
function getExternalPointerFromTag(tag) {
  if (!tag[1])
    return null;
  return parseExternalPointer(tag[1]);
}

// node_modules/applesauce-common/dist/helpers/comment.js
var COMMENT_KIND = 1111;
var CommentRootPointerSymbol = Symbol.for("comment-root-pointer");
var CommentReplyPointerSymbol = Symbol.for("comment-reply-pointer");
function getCommentEventPointer(tags, root = false) {
  const eTag = tags.find((t) => t[0] === (root ? "E" : "e"));
  const kind = tags.find((t) => t[0] === (root ? "K" : "k"))?.[1];
  if (eTag) {
    if (!kind)
      return null;
    const rootPubkey = root ? tags.find((t) => t[0] === "P")?.[1] : undefined;
    const pointer = {
      type: "event",
      id: eTag[1],
      kind: parseInt(kind),
      pubkey: eTag[3] || rootPubkey || undefined,
      relay: eTag[2] && isSafeRelayURL(eTag[2]) ? eTag[2] : undefined
    };
    return pointer;
  }
  return null;
}
function getCommentAddressPointer(tags, root = false) {
  const aTag = tags.find((t) => t[0] === (root ? "A" : "a"));
  const eTag = tags.find((t) => t[0] === (root ? "E" : "e"));
  const kind = tags.find((t) => t[0] === (root ? "K" : "k"))?.[1];
  if (aTag) {
    if (!kind)
      return null;
    const addressPointer = getAddressPointerFromATag(aTag);
    if (!addressPointer)
      return null;
    const pointer = {
      type: "address",
      id: eTag?.[1],
      pubkey: addressPointer.pubkey,
      identifier: addressPointer.identifier,
      kind: addressPointer.kind || parseInt(kind),
      relay: addressPointer.relays?.[0] || eTag?.[2]
    };
    return pointer;
  }
  return null;
}
function getCommentExternalPointer(tags, root = false) {
  const iTag = tags.find((t) => t[0] === (root ? "I" : "i"));
  if (iTag) {
    const pointer = getExternalPointerFromTag(iTag);
    if (!pointer)
      return null;
    return {
      type: "external",
      ...pointer
    };
  }
  return null;
}
function getCommentRootPointer(comment) {
  if (comment.kind !== COMMENT_KIND)
    return null;
  return getOrComputeCachedValue(comment, CommentRootPointerSymbol, () => {
    const A = getCommentAddressPointer(comment.tags, true);
    if (A)
      return A;
    const E = getCommentEventPointer(comment.tags, true);
    if (E)
      return E;
    const I = getCommentExternalPointer(comment.tags, true);
    if (I)
      return I;
    return null;
  });
}
function getCommentReplyPointer(comment) {
  if (comment.kind !== COMMENT_KIND)
    return null;
  return getOrComputeCachedValue(comment, CommentReplyPointerSymbol, () => {
    const A = getCommentAddressPointer(comment.tags, false);
    if (A)
      return A;
    const E = getCommentEventPointer(comment.tags, false);
    if (E)
      return E;
    const I = getCommentExternalPointer(comment.tags, false);
    if (I)
      return I;
    return null;
  });
}
function isValidComment(comment) {
  return comment.kind === COMMENT_KIND && getCommentRootPointer(comment) !== null && getCommentReplyPointer(comment) !== null;
}
// node_modules/applesauce-common/dist/helpers/bolt11.js
var import_light_bolt11_decoder = __toESM(require_bolt11(), 1);
function parseBolt11(paymentRequest) {
  const decoded = import_light_bolt11_decoder.decode(paymentRequest);
  const timestamp = decoded.sections.find((s) => s.name === "timestamp")?.value ?? 0;
  const description = decoded.sections.find((s) => s.name === "description")?.value ?? "";
  const amount = parseInt(decoded.sections.find((s) => s.name === "amount")?.value ?? "0");
  const paymentHash = decoded.sections.find((s) => s.name === "payment_hash");
  return {
    paymentRequest: decoded.paymentRequest,
    description,
    amount,
    timestamp,
    expiry: timestamp + decoded.expiry,
    paymentHash: paymentHash?.value
  };
}

// node_modules/applesauce-common/dist/helpers/zap.js
var ZapRequestSymbol = Symbol.for("zap-request");
var ZapSenderSymbol = Symbol.for("zap-sender");
var ZapReceiverSymbol = Symbol.for("zap-receiver");
var ZapInvoiceSymbol = Symbol.for("zap-bolt11");
var ZapEventPointerSymbol = Symbol.for("zap-event-pointer");
var ZapAddressPointerSymbol = Symbol.for("zap-address-pointer");
function getZapSender(zap) {
  return getOrComputeCachedValue(zap, ZapSenderSymbol, () => {
    return getTagValue(zap, "P") || getZapRequest(zap)?.pubkey;
  });
}
function getZapRecipient(zap) {
  return getOrComputeCachedValue(zap, ZapReceiverSymbol, () => {
    return getTagValue(zap, "p");
  });
}
function getZapPayment(zap) {
  return getOrComputeCachedValue(zap, ZapInvoiceSymbol, () => {
    const bolt11 = getTagValue(zap, "bolt11");
    try {
      return bolt11 ? parseBolt11(bolt11) : undefined;
    } catch (error) {
      return;
    }
  });
}
function getZapAmount(zap) {
  return getZapPayment(zap)?.amount;
}
function getZapRequest(zap) {
  return getOrComputeCachedValue(zap, ZapRequestSymbol, () => {
    const description = getTagValue(zap, "description");
    if (!description)
      return;
    try {
      const zapRequest = JSON.parse(description);
      if (isValidZapRequest(zapRequest))
        return zapRequest;
      return;
    } catch {
      return;
    }
  });
}
function isValidZapRequest(event) {
  if (!event)
    return false;
  if (event.kind !== ZapRequest)
    return false;
  if (!isEvent(event))
    return false;
  if (!verifyWrappedEvent(event))
    return false;
  const p = event.tags.find(([t, v]) => t === "p" && v);
  if (!p)
    return false;
  if (!p[1].match(/^[a-f0-9]{64}$/))
    return false;
  const e = event.tags.find(([t, v]) => t === "e" && v);
  if (e && !e[1].match(/^[a-f0-9]{64}$/))
    return false;
  const relays = event.tags.find(([t, v]) => t === "relays" && v);
  if (!relays)
    return false;
  return true;
}
function isValidZap(zap) {
  if (!zap)
    return false;
  if (zap.kind !== Zap)
    return false;
  if (getZapPayment(zap) === undefined)
    return false;
  if (getZapRequest(zap) === undefined)
    return false;
  if (getZapRecipient(zap) === undefined)
    return false;
  if (getZapSender(zap) === undefined)
    return false;
  return true;
}
// node_modules/applesauce-relay/dist/internal.js
var RELAY_REQ_LIFECYCLE = Symbol("Relay.reqLifecycle");

// node_modules/applesauce-relay/dist/helpers/auth-log.js
var AUTH_LOG_TEXT_LIMIT = 256;
var AUTH_LOG_ID_LENGTH = 8;
var AUTH_LOG_KINDS_LIMIT = 20;
var EMPTY_FILTER_PLACEHOLDER = "(empty filter)";
var EMPTY_FILTERS_PLACEHOLDER = "(no filters)";
var CONTROL_CHARS_RE = new RegExp("[\\u0000-\\u001f\\u007f]", "g");
function truncateForLog(value, limit = AUTH_LOG_TEXT_LIMIT) {
  let raw;
  try {
    raw = value === null || value === undefined ? "" : String(value);
  } catch {
    raw = "(unstringifiable value)";
  }
  const text = raw.replace(/%/g, "%%").replace(CONTROL_CHARS_RE, (c) => `\\x${c.charCodeAt(0).toString(16).padStart(2, "0")}`);
  if (text.length <= limit)
    return text;
  return `${text.slice(0, limit)}…(+${text.length - limit} more chars)`;
}
function shortId(id, length = AUTH_LOG_ID_LENGTH) {
  return id.length <= length ? id : id.slice(0, length);
}
function formatKinds(kinds) {
  const list = Array.isArray(kinds) ? kinds : [];
  const capped = list.slice(0, AUTH_LOG_KINDS_LIMIT);
  const elided = list.length - capped.length;
  return elided > 0 ? `[${capped.join(",")},+${elided} more]` : `[${capped.join(",")}]`;
}
function summarizeFilter(filter) {
  const keys = Object.keys(filter);
  if (keys.length === 0)
    return EMPTY_FILTER_PLACEHOLDER;
  const record = filter;
  const parts = [];
  if (keys.includes("kinds"))
    parts.push(`kinds=${formatKinds(record.kinds)}`);
  for (const key of keys) {
    if (key === "kinds")
      continue;
    const value = record[key];
    if (key === "limit" || key === "since" || key === "until")
      parts.push(`${key}=${value}`);
    else if (key === "search")
      parts.push(`${key}=${String(value).length}chars`);
    else
      parts.push(`${key}=${Array.isArray(value) ? value.length : 1}`);
  }
  return parts.join(" ");
}
function summarizeFilters(filters) {
  if (filters.length === 0)
    return EMPTY_FILTERS_PLACEHOLDER;
  if (filters.length === 1)
    return summarizeFilter(filters[0]);
  const kinds = [];
  const seen = new Set;
  for (const filter of filters) {
    const filterKinds = filter.kinds;
    if (!Array.isArray(filterKinds))
      continue;
    for (const kind of filterKinds) {
      if (!seen.has(kind)) {
        seen.add(kind);
        kinds.push(kind);
      }
    }
  }
  const countLabel = `${filters.length} filters`;
  return kinds.length > 0 ? `${countLabel} kinds=${formatKinds(kinds)}` : countLabel;
}
function describeAuthRequirement(requirement) {
  if (typeof requirement === "boolean")
    return "any authenticated pubkey";
  if (typeof requirement === "string")
    return requirement;
  return requirement.join(",");
}
function describeWireRequest(request) {
  switch (request.verb) {
    case "REQ":
    case "COUNT":
      return `${request.verb} ${shortId(request.id)} ${summarizeFilters(request.filters)}`;
    case "EVENT":
      return `${request.verb} ${shortId(request.event.id)} kind=${request.event.kind}`;
    case "NEG-OPEN":
      return `${request.verb} ${shortId(request.id)} ${summarizeFilters([request.filter])}`;
    default: {
      const exhaustive = request;
      return `UNKNOWN(${String(exhaustive.verb ?? "unknown")})`;
    }
  }
}

// node_modules/applesauce-relay/dist/operators/auth-retry.js
var terminalErrors = new WeakSet;
function markTerminal(error) {
  if (typeof error === "object" && error !== null)
    terminalErrors.add(error);
  return error;
}
function isTerminal(error) {
  return typeof error === "object" && error !== null && terminalErrors.has(error);
}

class AuthPhaseGate {
  count = new BehaviorSubject(0);
  active$ = this.count.pipe(map((n) => n > 0), distinctUntilChanged());
  begin() {
    this.count.next(this.count.value + 1);
  }
  end() {
    this.count.next(Math.max(0, this.count.value - 1));
  }
}
var AUTH_PHASE_GATE = Symbol("auth-phase-gate");
function suspendableTimeout(budgetMs, gate, opts) {
  if (!Number.isFinite(budgetMs) || budgetMs <= 0)
    return identity;
  return (source) => new Observable((subscriber) => {
    let remaining = budgetMs;
    let timer = null;
    let armedAt = null;
    let firstEmitted = false;
    let settled = false;
    const clearTimer = () => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    };
    const fail = () => {
      if (settled || firstEmitted)
        return;
      settled = true;
      clearTimer();
      gateSub.unsubscribe();
      sourceSub.unsubscribe();
      if (opts.with)
        opts.with().subscribe(subscriber);
      else
        subscriber.error(new Error("Timeout has occurred"));
    };
    const arm = () => {
      if (settled || firstEmitted)
        return;
      armedAt = Date.now();
      timer = setTimeout(fail, remaining);
    };
    const disarm = () => {
      if (armedAt !== null) {
        remaining -= Date.now() - armedAt;
        armedAt = null;
      }
      clearTimer();
    };
    const gateSub = gate.active$.subscribe((active) => {
      if (settled || firstEmitted)
        return;
      if (active)
        disarm();
      else
        arm();
    });
    const sourceSub = source.subscribe({
      next: (value) => {
        if (settled)
          return;
        if (!firstEmitted && opts.firstWhen(value)) {
          firstEmitted = true;
          clearTimer();
        }
        subscriber.next(value);
      },
      error: (err) => {
        if (settled)
          return;
        settled = true;
        clearTimer();
        subscriber.error(err);
      },
      complete: () => {
        if (settled)
          return;
        settled = true;
        clearTimer();
        subscriber.complete();
      }
    });
    return () => {
      settled = true;
      clearTimer();
      gateSub.unsubscribe();
      sourceSub.unsubscribe();
    };
  });
}
function authSuspendableLifetime(budgetMs, gate) {
  if (!Number.isFinite(budgetMs) || budgetMs <= 0)
    return identity;
  return (source) => new Observable((subscriber) => {
    let remaining = budgetMs;
    let timer = null;
    let armedAt = null;
    let settled = false;
    const clearTimer = () => {
      if (timer !== null)
        clearTimeout(timer);
      timer = null;
    };
    const disarm = () => {
      if (armedAt !== null)
        remaining = Math.max(0, remaining - (Date.now() - armedAt));
      armedAt = null;
      clearTimer();
    };
    const fail = () => {
      if (settled)
        return;
      settled = true;
      clearTimer();
      gateSub.unsubscribe();
      sourceSub.unsubscribe();
      subscriber.error(new TimeoutError);
    };
    const arm = () => {
      if (settled || timer !== null)
        return;
      armedAt = Date.now();
      timer = setTimeout(fail, remaining);
    };
    const gateSub = gate.active$.subscribe((active) => active ? disarm() : arm());
    const sourceSub = source.subscribe({
      next: (value) => subscriber.next(value),
      error: (error) => {
        if (settled)
          return;
        settled = true;
        clearTimer();
        subscriber.error(error);
      },
      complete: () => {
        if (settled)
          return;
        settled = true;
        clearTimer();
        subscriber.complete();
      }
    });
    return () => {
      settled = true;
      clearTimer();
      gateSub.unsubscribe();
      sourceSub.unsubscribe();
    };
  });
}
function authRetry(config) {
  const waitForAuth = config.waitForAuth ?? true;
  const authRetries = config.authRetries ?? 1;
  return (source) => defer(() => {
    let consecutive = config.counter?.consecutive ?? 0;
    const setConsecutive = (value) => {
      consecutive = value;
      if (config.counter)
        config.counter.consecutive = value;
    };
    const runPhase = (reason) => {
      const context = config.buildContext(reason);
      const requestLabel = describeWireRequest(context.request);
      function phaseLine(text) {
        config.log?.(`${requestLabel} — ${text}`);
      }
      if (waitForAuth === false) {
        phaseLine("relay requires auth for this request but the operation opted out of waiting — no handler is invoked and the request fails");
        return throwError(() => markTerminal(config.errors.exhausted(reason)));
      }
      if (consecutive >= authRetries) {
        phaseLine(`auth retry budget of ${authRetries} phase(s) is exhausted — giving up`);
        return throwError(() => markTerminal(config.errors.exhausted(reason)));
      }
      setConsecutive(consecutive + 1);
      const phase = `phase ${consecutive}/${authRetries}`;
      const phase$ = defer(() => {
        config.gate.begin();
        phaseLine(`entering ${phase}`);
        if (config.onAuthRequired)
          phaseLine(`invoking the configured onAuthRequired handler (${phase})`);
        else
          phaseLine(`no onAuthRequired handler is configured — waiting on external auth state (${phase})`);
        let result;
        try {
          result = config.onAuthRequired?.(context);
        } catch (cause) {
          phaseLine(`onAuthRequired threw synchronously (${phase}): ${truncateForLog(cause)}`);
          return throwError(() => markTerminal(config.errors.handler(reason, cause)));
        }
        const handled$ = result instanceof Promise ? from(result) : of(undefined);
        return handled$.pipe(catchError((cause) => {
          phaseLine(`onAuthRequired's returned promise rejected (${phase}): ${truncateForLog(cause)}`);
          return throwError(() => markTerminal(config.errors.handler(reason, cause)));
        }), tap(() => phaseLine(`handler completed (${phase}) — now waiting for ${describeAuthRequirement(waitForAuth)}`)), switchMap(() => config.authSatisfied$(waitForAuth).pipe(filter((satisfied) => satisfied), take(1), tap(() => {
          const pubkeys = config.satisfiedPubkeys();
          phaseLine(pubkeys.length > 0 ? `wait satisfied (${phase}) — satisfied by ${pubkeys.join(",")}` : `wait satisfied (${phase}) — no pubkeys reported`);
        }))));
      }).pipe(finalize(() => config.gate.end()));
      const authTimeout = config.authTimeout;
      const timed$ = authTimeout === false ? phase$ : phase$.pipe(timeout({
        first: authTimeout ?? 30000,
        with: () => {
          phaseLine(`${phase} timed out after ${authTimeout ?? 30000}ms covering the handler and the wait`);
          return throwError(() => markTerminal(config.errors.timeout(reason)));
        }
      }));
      return timed$.pipe(ignoreElements(), endWith(true));
    };
    return source.pipe(tap((value) => {
      if (config.isProgress(value))
        setConsecutive(0);
    }), retry({
      delay: (error) => {
        if (isTerminal(error))
          return throwError(() => error);
        const reason = config.authRequiredReason(error);
        return reason === undefined ? throwError(() => error) : runPhase(reason);
      }
    }));
  });
}

// node_modules/applesauce-relay/dist/operators/reverse-switch-map.js
function reverseSwitchMap(project) {
  return operate((source, subscriber) => {
    let innerSubscriber = null;
    let index = 0;
    let isComplete = false;
    const checkComplete = () => {
      if (isComplete && !innerSubscriber)
        subscriber.complete();
    };
    source.subscribe(createOperatorSubscriber(subscriber, (value) => {
      const outerIndex = index++;
      const oldSubscriber = innerSubscriber;
      const self = innerSubscriber = createOperatorSubscriber(subscriber, (innerValue) => subscriber.next(innerValue), () => {
        if (innerSubscriber === self || innerSubscriber === null) {
          innerSubscriber = null;
          checkComplete();
        }
      });
      from(project(value, outerIndex)).subscribe(innerSubscriber);
      oldSubscriber?.unsubscribe();
    }, () => {
      isComplete = true;
      checkComplete();
    }));
  });
}

// node_modules/nostr-tools/lib/esm/nip42.js
var ClientAuth = 22242;
function makeAuthEvent(relayURL, challenge) {
  return {
    kind: ClientAuth,
    created_at: Math.floor(Date.now() / 1000),
    tags: [
      ["relay", relayURL],
      ["challenge", challenge]
    ],
    content: ""
  };
}

// node_modules/rxjs/dist/esm5/internal/observable/dom/WebSocketSubject.js
var DEFAULT_WEBSOCKET_CONFIG = {
  url: "",
  deserializer: function(e) {
    return JSON.parse(e.data);
  },
  serializer: function(value) {
    return JSON.stringify(value);
  }
};
var WEBSOCKETSUBJECT_INVALID_ERROR_OBJECT = "WebSocketSubject.error must be called with an object with an error code, and an optional reason: { code: number, reason: string }";
var WebSocketSubject = function(_super) {
  __extends(WebSocketSubject, _super);
  function WebSocketSubject(urlConfigOrSource, destination) {
    var _this = _super.call(this) || this;
    _this._socket = null;
    if (urlConfigOrSource instanceof Observable) {
      _this.destination = destination;
      _this.source = urlConfigOrSource;
    } else {
      var config = _this._config = __assign({}, DEFAULT_WEBSOCKET_CONFIG);
      _this._output = new Subject;
      if (typeof urlConfigOrSource === "string") {
        config.url = urlConfigOrSource;
      } else {
        for (var key in urlConfigOrSource) {
          if (urlConfigOrSource.hasOwnProperty(key)) {
            config[key] = urlConfigOrSource[key];
          }
        }
      }
      if (!config.WebSocketCtor && WebSocket) {
        config.WebSocketCtor = WebSocket;
      } else if (!config.WebSocketCtor) {
        throw new Error("no WebSocket constructor can be found");
      }
      _this.destination = new ReplaySubject;
    }
    return _this;
  }
  WebSocketSubject.prototype.lift = function(operator) {
    var sock = new WebSocketSubject(this._config, this.destination);
    sock.operator = operator;
    sock.source = this;
    return sock;
  };
  WebSocketSubject.prototype._resetState = function() {
    this._socket = null;
    if (!this.source) {
      this.destination = new ReplaySubject;
    }
    this._output = new Subject;
  };
  WebSocketSubject.prototype.multiplex = function(subMsg, unsubMsg, messageFilter) {
    var self = this;
    return new Observable(function(observer) {
      try {
        self.next(subMsg());
      } catch (err) {
        observer.error(err);
      }
      var subscription = self.subscribe({
        next: function(x) {
          try {
            if (messageFilter(x)) {
              observer.next(x);
            }
          } catch (err) {
            observer.error(err);
          }
        },
        error: function(err) {
          return observer.error(err);
        },
        complete: function() {
          return observer.complete();
        }
      });
      return function() {
        try {
          self.next(unsubMsg());
        } catch (err) {
          observer.error(err);
        }
        subscription.unsubscribe();
      };
    });
  };
  WebSocketSubject.prototype._connectSocket = function() {
    var _this = this;
    var _a = this._config, { WebSocketCtor, protocol, url, binaryType } = _a;
    var observer = this._output;
    var socket = null;
    try {
      socket = protocol ? new WebSocketCtor(url, protocol) : new WebSocketCtor(url);
      this._socket = socket;
      if (binaryType) {
        this._socket.binaryType = binaryType;
      }
    } catch (e) {
      observer.error(e);
      return;
    }
    var subscription = new Subscription(function() {
      _this._socket = null;
      if (socket && socket.readyState === 1) {
        socket.close();
      }
    });
    socket.onopen = function(evt) {
      var _socket = _this._socket;
      if (!_socket) {
        socket.close();
        _this._resetState();
        return;
      }
      var openObserver = _this._config.openObserver;
      if (openObserver) {
        openObserver.next(evt);
      }
      var queue = _this.destination;
      _this.destination = Subscriber.create(function(x) {
        if (socket.readyState === 1) {
          try {
            var serializer = _this._config.serializer;
            socket.send(serializer(x));
          } catch (e) {
            _this.destination.error(e);
          }
        }
      }, function(err) {
        var closingObserver = _this._config.closingObserver;
        if (closingObserver) {
          closingObserver.next(undefined);
        }
        if (err && err.code) {
          socket.close(err.code, err.reason);
        } else {
          observer.error(new TypeError(WEBSOCKETSUBJECT_INVALID_ERROR_OBJECT));
        }
        _this._resetState();
      }, function() {
        var closingObserver = _this._config.closingObserver;
        if (closingObserver) {
          closingObserver.next(undefined);
        }
        socket.close();
        _this._resetState();
      });
      if (queue && queue instanceof ReplaySubject) {
        subscription.add(queue.subscribe(_this.destination));
      }
    };
    socket.onerror = function(e) {
      _this._resetState();
      observer.error(e);
    };
    socket.onclose = function(e) {
      if (socket === _this._socket) {
        _this._resetState();
      }
      var closeObserver = _this._config.closeObserver;
      if (closeObserver) {
        closeObserver.next(e);
      }
      if (e.wasClean) {
        observer.complete();
      } else {
        observer.error(e);
      }
    };
    socket.onmessage = function(e) {
      try {
        var deserializer = _this._config.deserializer;
        observer.next(deserializer(e));
      } catch (err) {
        observer.error(err);
      }
    };
  };
  WebSocketSubject.prototype._subscribe = function(subscriber) {
    var _this = this;
    var source = this.source;
    if (source) {
      return source.subscribe(subscriber);
    }
    if (!this._socket) {
      this._connectSocket();
    }
    this._output.subscribe(subscriber);
    subscriber.add(function() {
      var _socket = _this._socket;
      if (_this._output.observers.length === 0) {
        if (_socket && (_socket.readyState === 1 || _socket.readyState === 0)) {
          _socket.close();
        }
        _this._resetState();
      }
    });
    return subscriber;
  };
  WebSocketSubject.prototype.unsubscribe = function() {
    var _socket = this._socket;
    if (_socket && (_socket.readyState === 1 || _socket.readyState === 0)) {
      _socket.close();
    }
    this._resetState();
    _super.prototype.unsubscribe.call(this);
  };
  return WebSocketSubject;
}(AnonymousSubject);

// node_modules/rxjs/dist/esm5/internal/observable/dom/webSocket.js
function webSocket(urlConfigOrSource) {
  return new WebSocketSubject(urlConfigOrSource);
}
// node_modules/applesauce-relay/dist/helpers/abort.js
function fromAbortSignal(signal) {
  return new Observable((subscriber) => {
    if (signal.aborted) {
      subscriber.next();
      subscriber.complete();
      return;
    }
    const abort = () => {
      subscriber.next();
      subscriber.complete();
    };
    signal.addEventListener("abort", abort, { once: true });
    return () => signal.removeEventListener("abort", abort);
  });
}

// node_modules/@noble/hashes/_u64.js
var fromNumH = (n) => n / 2 ** 32 | 0;
var fromNumL = (n) => n >>> 0;
function setU64FromNum(view, byteOffset, n, isLE) {
  const h = fromNumH(n);
  const l = fromNumL(n);
  view.setUint32(byteOffset, isLE ? l : h, isLE);
  view.setUint32(byteOffset + 4, isLE ? h : l, isLE);
}

// node_modules/@noble/hashes/utils.js
function isBytes3(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
}
var atitle = (title) => title ? `"${title}" ` : "";
function anumber3(n, title = "") {
  if (typeof n !== "number")
    throw new TypeError(atitle(title) + "expected number, got " + typeof n);
  if (!Number.isSafeInteger(n) || n < 0)
    throw new RangeError(atitle(title) + "expected integer >= 0, got " + n);
  return n;
}
function abytes3(value, length, title = "") {
  if (isBytes3(value) && (length === undefined || value.length === length))
    return value;
  if (length !== undefined)
    anumber3(length, "length");
  const bytes = isBytes3(value);
  const ofLen = length !== undefined ? ` of length ${length}` : "";
  const got = bytes ? `length=${value.length}` : `type=${typeof value}`;
  const message = atitle(title) + "expected Uint8Array" + ofLen + ", got " + got;
  if (!bytes)
    throw new TypeError(message);
  throw new RangeError(message);
}
var aobject = (value, label) => {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    throw new TypeError((label === "object" ? "" : `"${label}" `) + "expected object, got type=" + typeof value);
};
var aopts = (value, label) => {
  aobject(value, label);
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null)
    throw new TypeError(`"${label}" expected plain object`);
  if (Object.hasOwn(value, "__proto__"))
    throw new TypeError(`"${label}.__proto__" is not allowed`);
};
function aexists2(instance, checkFinished = true) {
  if (instance.destroyed)
    throw new Error("hash was destroyed");
  if (checkFinished && instance.finished)
    throw new Error("digest() was already called");
}
function aoutput2(out, instance) {
  abytes3(out, undefined, "output");
  const min = instance.outputLen;
  if (!(out.length >= min)) {
    throw new RangeError('"output" expected length >= ' + min);
  }
}
function clean2(...arrays) {
  for (let i = 0;i < arrays.length; i++) {
    arrays[i].fill(0);
  }
}
function createView2(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
function rotr2(word, shift) {
  return word << 32 - shift | word >>> shift;
}
function checkOpts(defaults, opts, title = "opts") {
  aopts(defaults, "defaults");
  if (opts !== undefined)
    aopts(opts, title);
  const merged = Object.assign(Object.create(null), defaults, opts);
  return merged;
}
function createHasher2(hashCons, info = {}) {
  if (typeof hashCons !== "function")
    throw new TypeError('"hashCons" expected function, got type=' + typeof hashCons);
  info = checkOpts({}, info, "info");
  const hashC = (msg, opts) => hashCons(opts).update(msg).digest();
  const tmp = hashCons(undefined);
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.canXOF = tmp.canXOF;
  hashC.create = (opts) => hashCons(opts);
  Object.assign(hashC, info);
  return Object.freeze(hashC);
}
var oidNist2 = (suffix) => ({
  oid: Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2, suffix])
});

// node_modules/@noble/hashes/_md.js
function Chi2(a, b, c) {
  return a & b ^ ~a & c;
}
function Maj2(a, b, c) {
  return a & b ^ a & c ^ b & c;
}

class HashMD2 {
  blockLen;
  outputLen;
  canXOF = false;
  padOffset;
  isLE;
  buffer;
  view;
  finished = false;
  length = 0;
  pos = 0;
  destroyed = false;
  constructor(blockLen, outputLen, padOffset, isLE) {
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView2(this.buffer);
  }
  update(data) {
    aexists2(this);
    abytes3(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    let processed = false;
    for (let pos = 0;pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        const dataView = createView2(data);
        for (;blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        processed = true;
        continue;
      }
      buffer.set(pos === 0 && take === len ? data : data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
        processed = true;
      }
    }
    this.length += data.length;
    if (processed)
      this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists2(this);
    aoutput2(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    buffer.fill(0, pos);
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      buffer.fill(0);
    }
    setU64FromNum(view, blockLen - 8, this.length * 8, isLE);
    this.process(view, 0);
    this.roundClean();
    const oview = out === buffer ? view : createView2(out);
    const len = this.outputLen;
    const outLen = len / 4;
    const state = this.get();
    if (len % 4 || outLen > state.length)
      throw new Error("invalid outputLen");
    for (let i = 0;i < outLen; i++)
      oview.setUint32(4 * i, state[i], isLE);
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneIntoMeta(to) {
    const { buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (pos)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
}
var SHA256_IV2 = /* @__PURE__ */ Uint32Array.from([
  1779033703,
  3144134277,
  1013904242,
  2773480762,
  1359893119,
  2600822924,
  528734635,
  1541459225
]);

// node_modules/@noble/hashes/sha2.js
var SHA256_K2 = /* @__PURE__ */ Uint32Array.from([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var SHA256_W2 = /* @__PURE__ */ new Uint32Array(64);

class SHA2_32B2 extends HashMD2 {
  A = 0;
  B = 0;
  C = 0;
  D = 0;
  E = 0;
  F = 0;
  G = 0;
  H = 0;
  constructor(outputLen, IV) {
    super(64, outputLen, 8, false);
    this.A = IV[0] | 0;
    this.B = IV[1] | 0;
    this.C = IV[2] | 0;
    this.D = IV[3] | 0;
    this.E = IV[4] | 0;
    this.F = IV[5] | 0;
    this.G = IV[6] | 0;
    this.H = IV[7] | 0;
  }
  get() {
    const { A, B, C, D, E, F, G, H } = this;
    return [A, B, C, D, E, F, G, H];
  }
  set(A, B, C, D, E, F, G, H) {
    this.A = A | 0;
    this.B = B | 0;
    this.C = C | 0;
    this.D = D | 0;
    this.E = E | 0;
    this.F = F | 0;
    this.G = G | 0;
    this.H = H | 0;
  }
  _cloneInto(to) {
    (to ||= new this.constructor).set(...this.get());
    return this._cloneIntoMeta(to);
  }
  process(view, offset) {
    for (let i = 0;i < 16; i++, offset += 4)
      SHA256_W2[i] = view.getUint32(offset, false);
    for (let i = 16;i < 64; i++) {
      const W15 = SHA256_W2[i - 15];
      const W2 = SHA256_W2[i - 2];
      const s0 = rotr2(W15, 7) ^ rotr2(W15, 18) ^ W15 >>> 3;
      const s1 = rotr2(W2, 17) ^ rotr2(W2, 19) ^ W2 >>> 10;
      SHA256_W2[i] = s1 + SHA256_W2[i - 7] + s0 + SHA256_W2[i - 16] | 0;
    }
    let { A, B, C, D, E, F, G, H } = this;
    for (let i = 0;i < 64; i++) {
      const sigma1 = rotr2(E, 6) ^ rotr2(E, 11) ^ rotr2(E, 25);
      const T1 = H + sigma1 + Chi2(E, F, G) + SHA256_K2[i] + SHA256_W2[i] | 0;
      const sigma0 = rotr2(A, 2) ^ rotr2(A, 13) ^ rotr2(A, 22);
      const T2 = sigma0 + Maj2(A, B, C) | 0;
      H = G;
      G = F;
      F = E;
      E = D + T1 | 0;
      D = C;
      C = B;
      B = A;
      A = T1 + T2 | 0;
    }
    A = A + this.A | 0;
    B = B + this.B | 0;
    C = C + this.C | 0;
    D = D + this.D | 0;
    E = E + this.E | 0;
    F = F + this.F | 0;
    G = G + this.G | 0;
    H = H + this.H | 0;
    this.set(A, B, C, D, E, F, G, H);
  }
  roundClean() {
    clean2(SHA256_W2);
  }
  destroy() {
    this.destroyed = true;
    this.set(0, 0, 0, 0, 0, 0, 0, 0);
    clean2(this.buffer);
  }
}

class _SHA2562 extends SHA2_32B2 {
  constructor() {
    super(32, SHA256_IV2);
  }
}
var sha2562 = /* @__PURE__ */ createHasher2(() => new _SHA2562, /* @__PURE__ */ oidNist2(1));

// node_modules/applesauce-relay/dist/lib/negentropy.js
var PROTOCOL_VERSION = 97;
var ID_SIZE = 32;
var FINGERPRINT_SIZE = 16;
var Mode = {
  Skip: 0,
  Fingerprint: 1,
  IdList: 2
};

class WrappedBuffer {
  _raw;
  length;
  constructor(buffer) {
    this._raw = new Uint8Array(buffer || 512);
    this.length = buffer ? buffer.length : 0;
  }
  unwrap() {
    return this._raw.subarray(0, this.length);
  }
  get capacity() {
    return this._raw.byteLength;
  }
  extend(buf) {
    if (buf instanceof WrappedBuffer)
      buf = buf.unwrap();
    if (typeof buf.length !== "number")
      throw Error("bad length");
    const targetSize = buf.length + this.length;
    if (this.capacity < targetSize) {
      const oldRaw = this._raw;
      const newCapacity = Math.max(this.capacity * 2, targetSize);
      this._raw = new Uint8Array(newCapacity);
      this._raw.set(oldRaw);
    }
    this._raw.set(buf, this.length);
    this.length += buf.length;
  }
  shift() {
    const first = this._raw[0];
    this._raw = this._raw.subarray(1);
    this.length--;
    return first;
  }
  shiftN(n = 1) {
    const firstSubarray = this._raw.subarray(0, n);
    this._raw = this._raw.subarray(n);
    this.length -= n;
    return firstSubarray;
  }
}
function decodeVarInt(buf) {
  let res = 0;
  let length = 0;
  while (true) {
    if (buf.length === 0)
      throw Error("parse ends prematurely");
    let byte = buf.shift();
    res = res * 128 + (byte & 127);
    if (res > Number.MAX_SAFE_INTEGER)
      throw Error("varint too large");
    if (++length > 8)
      throw Error("varint too long");
    if ((byte & 128) === 0)
      break;
  }
  return res;
}
function encodeVarInt(n) {
  if (!Number.isSafeInteger(n) || n < 0)
    throw Error("varint out of range");
  if (n === 0)
    return new WrappedBuffer([0]);
  let o = [];
  while (n !== 0) {
    o.push(n % 128);
    n = Math.floor(n / 128);
  }
  o.reverse();
  for (let i = 0;i < o.length - 1; i++)
    o[i] |= 128;
  return new WrappedBuffer(o);
}
function getByte(buf) {
  return getBytes(buf, 1)[0];
}
function getBytes(buf, n) {
  if (buf.length < n)
    throw Error("parse ends prematurely");
  return buf.shiftN(n);
}

class Accumulator {
  buf;
  sha256;
  constructor() {
    this.buf = new Uint8Array(ID_SIZE);
    this.sha256 = async (slice) => sha2562.create().update(slice).digest();
  }
  setToZero() {
    this.buf = new Uint8Array(ID_SIZE);
  }
  add(otherBuf) {
    let currCarry = 0, nextCarry = 0;
    let p = new DataView(this.buf.buffer);
    let po = new DataView(otherBuf.buffer);
    for (let i = 0;i < 8; i++) {
      let offset = i * 4;
      let orig = p.getUint32(offset, true);
      let otherV = po.getUint32(offset, true);
      let next = orig;
      next += currCarry;
      next += otherV;
      if (next > 4294967295)
        nextCarry = 1;
      p.setUint32(offset, next & 4294967295, true);
      currCarry = nextCarry;
      nextCarry = 0;
    }
  }
  negate() {
    let p = new DataView(this.buf.buffer);
    for (let i = 0;i < 8; i++) {
      let offset = i * 4;
      p.setUint32(offset, ~p.getUint32(offset, true));
    }
    let one = new Uint8Array(ID_SIZE);
    one[0] = 1;
    this.add(one);
  }
  async getFingerprint(n) {
    let input = new WrappedBuffer;
    input.extend(this.buf);
    input.extend(encodeVarInt(n));
    let hash = await this.sha256(input.unwrap());
    return hash.subarray(0, FINGERPRINT_SIZE);
  }
}

class NegentropyStorageVector {
  items;
  sealed;
  constructor() {
    this.items = [];
    this.sealed = false;
  }
  insert(timestamp, id) {
    if (this.sealed)
      throw Error("already sealed");
    id = loadInputBuffer(id);
    if (id.byteLength !== ID_SIZE)
      throw Error("bad id size for added item");
    this.items.push({ timestamp, id });
  }
  seal() {
    if (this.sealed)
      throw Error("already sealed");
    this.sealed = true;
    this.items.sort(itemCompare);
    for (let i = 1;i < this.items.length; i++) {
      if (itemCompare(this.items[i - 1], this.items[i]) === 0)
        throw Error("duplicate item inserted");
    }
  }
  unseal() {
    this.sealed = false;
  }
  size() {
    this._checkSealed();
    return this.items.length;
  }
  getItem(i) {
    this._checkSealed();
    if (i >= this.items.length)
      throw Error("out of range");
    return this.items[i];
  }
  iterate(begin, end, cb) {
    this._checkSealed();
    this._checkBounds(begin, end);
    for (let i = begin;i < end; ++i) {
      if (!cb(this.items[i], i))
        break;
    }
  }
  findLowerBound(begin, end, bound) {
    this._checkSealed();
    this._checkBounds(begin, end);
    return this._binarySearch(this.items, begin, end, (a) => itemCompare(a, bound) < 0);
  }
  async fingerprint(begin, end) {
    let out = new Accumulator;
    out.setToZero();
    this.iterate(begin, end, (item, _i) => {
      out.add(item.id);
      return true;
    });
    return await out.getFingerprint(end - begin);
  }
  _checkSealed() {
    if (!this.sealed)
      throw Error("not sealed");
  }
  _checkBounds(begin, end) {
    if (begin > end || end > this.items.length)
      throw Error("bad range");
  }
  _binarySearch(arr, first, last, cmp) {
    let count = last - first;
    while (count > 0) {
      let it = first;
      let step = Math.floor(count / 2);
      it += step;
      if (cmp(arr[it])) {
        first = ++it;
        count -= step + 1;
      } else {
        count = step;
      }
    }
    return first;
  }
}

class Negentropy {
  storage;
  frameSizeLimit;
  lastTimestampIn;
  lastTimestampOut;
  isInitiator;
  wantUint8ArrayOutput;
  constructor(storage, frameSizeLimit = 0) {
    if (frameSizeLimit !== 0 && frameSizeLimit < 4096)
      throw Error("frameSizeLimit too small");
    this.storage = storage;
    this.frameSizeLimit = frameSizeLimit;
    this.lastTimestampIn = 0;
    this.lastTimestampOut = 0;
  }
  _bound(timestamp, id) {
    return { timestamp, id: id ? id : new Uint8Array(0) };
  }
  async initiate() {
    if (this.isInitiator)
      throw Error("already initiated");
    this.isInitiator = true;
    let output = new WrappedBuffer;
    output.extend([PROTOCOL_VERSION]);
    await this.splitRange(0, this.storage.size(), this._bound(Number.MAX_VALUE), output);
    return this._renderOutput(output);
  }
  setInitiator() {
    this.isInitiator = true;
  }
  async reconcile(input) {
    let haveIds = [], needIds = [];
    let query = new WrappedBuffer(loadInputBuffer(input));
    this.lastTimestampIn = this.lastTimestampOut = 0;
    let fullOutput = new WrappedBuffer;
    fullOutput.extend([PROTOCOL_VERSION]);
    let protocolVersion = getByte(query);
    if (protocolVersion < 96 || protocolVersion > 111)
      throw Error("invalid negentropy protocol version byte");
    if (protocolVersion !== PROTOCOL_VERSION) {
      if (this.isInitiator)
        throw Error("unsupported negentropy protocol version requested: " + (protocolVersion - 96));
      else
        return [this._renderOutput(fullOutput), haveIds, needIds];
    }
    let storageSize = this.storage.size();
    let prevBound = this._bound(0);
    let prevIndex = 0;
    let skip = false;
    while (query.length !== 0) {
      let o = new WrappedBuffer;
      let doSkip = () => {
        if (skip) {
          skip = false;
          o.extend(this.encodeBound(prevBound));
          o.extend(encodeVarInt(Mode.Skip));
        }
      };
      let currBound = this.decodeBound(query);
      let mode = decodeVarInt(query);
      let lower = prevIndex;
      let upper = this.storage.findLowerBound(prevIndex, storageSize, currBound);
      if (mode === Mode.Skip) {
        skip = true;
      } else if (mode === Mode.Fingerprint) {
        let theirFingerprint = getBytes(query, FINGERPRINT_SIZE);
        let ourFingerprint = await this.storage.fingerprint(lower, upper);
        if (compareUint8Array(theirFingerprint, ourFingerprint) !== 0) {
          doSkip();
          await this.splitRange(lower, upper, currBound, o);
        } else {
          skip = true;
        }
      } else if (mode === Mode.IdList) {
        let numIds = decodeVarInt(query);
        let theirElems = {};
        for (let i = 0;i < numIds; i++) {
          let e = getBytes(query, ID_SIZE);
          if (this.isInitiator)
            theirElems[e] = e;
        }
        if (this.isInitiator) {
          skip = true;
          this.storage.iterate(lower, upper, (item) => {
            let k = item.id;
            if (!theirElems[k]) {
              if (this.isInitiator)
                haveIds.push(this.wantUint8ArrayOutput ? k : uint8ArrayToHex(k));
            } else {
              delete theirElems[k];
            }
            return true;
          });
          for (let v of Object.values(theirElems)) {
            needIds.push(this.wantUint8ArrayOutput ? v : uint8ArrayToHex(v));
          }
        } else {
          doSkip();
          let responseIds = new WrappedBuffer;
          let numResponseIds = 0;
          let endBound = currBound;
          this.storage.iterate(lower, upper, (item, index) => {
            if (this.exceededFrameSizeLimit(fullOutput.length + responseIds.length)) {
              endBound = item;
              upper = index;
              return false;
            }
            responseIds.extend(item.id);
            numResponseIds++;
            return true;
          });
          o.extend(this.encodeBound(endBound));
          o.extend(encodeVarInt(Mode.IdList));
          o.extend(encodeVarInt(numResponseIds));
          o.extend(responseIds);
          fullOutput.extend(o);
          o = new WrappedBuffer;
        }
      } else {
        throw Error("unexpected mode");
      }
      if (this.exceededFrameSizeLimit(fullOutput.length + o.length)) {
        let remainingFingerprint = await this.storage.fingerprint(upper, storageSize);
        fullOutput.extend(this.encodeBound(this._bound(Number.MAX_VALUE)));
        fullOutput.extend(encodeVarInt(Mode.Fingerprint));
        fullOutput.extend(remainingFingerprint);
        break;
      } else {
        fullOutput.extend(o);
      }
      prevIndex = upper;
      prevBound = currBound;
    }
    return [fullOutput.length === 1 && this.isInitiator ? null : this._renderOutput(fullOutput), haveIds, needIds];
  }
  async splitRange(lower, upper, upperBound, o) {
    let numElems = upper - lower;
    let buckets = 16;
    if (numElems < buckets * 2) {
      o.extend(this.encodeBound(upperBound));
      o.extend(encodeVarInt(Mode.IdList));
      o.extend(encodeVarInt(numElems));
      this.storage.iterate(lower, upper, (item) => {
        o.extend(item.id);
        return true;
      });
    } else {
      let itemsPerBucket = Math.floor(numElems / buckets);
      let bucketsWithExtra = numElems % buckets;
      let curr = lower;
      for (let i = 0;i < buckets; i++) {
        let bucketSize = itemsPerBucket + (i < bucketsWithExtra ? 1 : 0);
        let ourFingerprint = await this.storage.fingerprint(curr, curr + bucketSize);
        curr += bucketSize;
        let nextBound;
        if (curr === upper) {
          nextBound = upperBound;
        } else {
          let prevItem, currItem;
          this.storage.iterate(curr - 1, curr + 1, (item, index) => {
            if (index === curr - 1)
              prevItem = item;
            else
              currItem = item;
            return true;
          });
          nextBound = this.getMinimalBound(prevItem, currItem);
        }
        o.extend(this.encodeBound(nextBound));
        o.extend(encodeVarInt(Mode.Fingerprint));
        o.extend(ourFingerprint);
      }
    }
  }
  _renderOutput(o) {
    let buf = o.unwrap();
    if (!this.wantUint8ArrayOutput)
      return uint8ArrayToHex(buf);
    return buf;
  }
  exceededFrameSizeLimit(n) {
    return this.frameSizeLimit && n > this.frameSizeLimit - 200;
  }
  decodeTimestampIn(encoded) {
    let timestamp = decodeVarInt(encoded);
    timestamp = timestamp === 0 ? Number.MAX_VALUE : timestamp - 1;
    if (this.lastTimestampIn === Number.MAX_VALUE || timestamp === Number.MAX_VALUE) {
      this.lastTimestampIn = Number.MAX_VALUE;
      return Number.MAX_VALUE;
    }
    timestamp += this.lastTimestampIn;
    this.lastTimestampIn = timestamp;
    return timestamp;
  }
  decodeBound(encoded) {
    let timestamp = this.decodeTimestampIn(encoded);
    let len = decodeVarInt(encoded);
    if (len > ID_SIZE)
      throw Error("bound key too long");
    let id = getBytes(encoded, len);
    return { timestamp, id };
  }
  encodeTimestampOut(timestamp) {
    if (timestamp === Number.MAX_VALUE) {
      this.lastTimestampOut = Number.MAX_VALUE;
      return encodeVarInt(0);
    }
    let temp = timestamp;
    timestamp -= this.lastTimestampOut;
    this.lastTimestampOut = temp;
    return encodeVarInt(timestamp + 1);
  }
  encodeBound(key) {
    let output = new WrappedBuffer;
    output.extend(this.encodeTimestampOut(key.timestamp));
    output.extend(encodeVarInt(key.id.length));
    output.extend(key.id);
    return output;
  }
  getMinimalBound(prev, curr) {
    if (curr.timestamp !== prev.timestamp) {
      return this._bound(curr.timestamp);
    } else {
      let sharedPrefixBytes = 0;
      let currKey = curr.id;
      let prevKey = prev.id;
      for (let i = 0;i < ID_SIZE; i++) {
        if (currKey[i] !== prevKey[i])
          break;
        sharedPrefixBytes++;
      }
      return this._bound(curr.timestamp, curr.id.subarray(0, sharedPrefixBytes + 1));
    }
  }
}
function loadInputBuffer(inp) {
  if (typeof inp === "string")
    inp = hexToUint8Array(inp);
  return inp;
}
function hexToUint8Array(h) {
  if (h.startsWith("0x"))
    h = h.substr(2);
  if (h.length % 2 === 1)
    throw Error("odd length of hex string");
  let arr = new Uint8Array(h.length / 2);
  for (let i = 0;i < arr.length; i++)
    arr[i] = parseInt(h.substr(i * 2, 2), 16);
  return arr;
}
var uint8ArrayToHexLookupTable = new Array(256);
{
  const hexAlphabet = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "a", "b", "c", "d", "e", "f"];
  for (let i = 0;i < 256; i++) {
    uint8ArrayToHexLookupTable[i] = hexAlphabet[i >>> 4 & 15] + hexAlphabet[i & 15];
  }
}
function uint8ArrayToHex(arr) {
  let out = "";
  for (let i = 0, edx = arr.length;i < edx; i++) {
    out += uint8ArrayToHexLookupTable[arr[i]];
  }
  return out;
}
function compareUint8Array(a, b) {
  for (let i = 0;i < a.byteLength; i++) {
    if (a[i] < b[i])
      return -1;
    if (a[i] > b[i])
      return 1;
  }
  if (a.byteLength > b.byteLength)
    return 1;
  if (a.byteLength < b.byteLength)
    return -1;
  return 0;
}
function itemCompare(a, b) {
  if (a.timestamp === b.timestamp) {
    return compareUint8Array(a.id, b.id);
  }
  return a.timestamp - b.timestamp;
}

// node_modules/applesauce-relay/dist/negentropy.js
var log2 = logger.extend("negentropy");

class NegentropyError extends Error {
  reason;
  constructor(reason) {
    super(reason);
    this.reason = reason;
    this.name = "NegentropyError";
  }
}
async function buildStorageFromFilter(store, filter) {
  const storage = new NegentropyStorageVector;
  const pairs = await (store.getSyncPairs ? store.getSyncPairs(filter) : store.getByFilters(filter));
  for (const pair of pairs)
    storage.insert(pair.created_at, pair.id);
  storage.seal();
  return storage;
}
function buildStorageVector(items) {
  const storage = new NegentropyStorageVector;
  for (const item of items)
    storage.insert(item.created_at, item.id);
  storage.seal();
  return storage;
}
function negentropySync(storage, socket, filter, opts) {
  const id = opts?.id ?? nanoid();
  const abort$ = opts?.signal ? fromAbortSignal(opts.signal) : NEVER;
  return defer(() => {
    if (opts?.signal?.aborted)
      return EMPTY;
    const state = new Negentropy(storage, opts?.frameSizeLimit);
    let terminalRoundSeen = false;
    return from(state.initiate()).pipe(switchMap((initial) => socket.multiplex(() => {
      log2("Sending initial message", id, filter, initial);
      return ["NEG-OPEN", id, filter, initial];
    }, () => {
      log2("Closing sync", id);
      return ["NEG-CLOSE", id];
    }, (message) => (message[0] === "NEG-MSG" || message[0] === "NEG-ERR") && message[1] === id).pipe(map((message) => {
      if (message[0] === "NEG-ERR")
        throw new NegentropyError(message[2]);
      return message[2];
    }), concatMap(async (message) => {
      const [followUp, have, need] = await state.reconcile(message);
      if (followUp === null)
        terminalRoundSeen = true;
      if (followUp !== null)
        socket.next(["NEG-MSG", id, followUp]);
      return { followUp, round: { have, need } };
    }), takeWhile(({ followUp }) => followUp !== null, true), map(({ round }) => round), concatWith(defer(() => terminalRoundSeen ? EMPTY : throwError(() => new NegentropyError("error: negotiation completed before terminal round")))), takeUntil(abort$))), finalize(() => log2("Finished sync", id)));
  }).pipe(share());
}

// node_modules/applesauce-relay/dist/helpers/count.js
var HLL_HEX_LENGTH = 512;

class RelayCountResponseError extends Error {
  constructor(message) {
    super(message);
    this.name = "RelayCountResponseError";
  }
}
function decodeHll(value) {
  if (typeof value !== "string" || value.length !== HLL_HEX_LENGTH || !/^[0-9a-f]+$/i.test(value))
    throw new RelayCountResponseError("Invalid NIP-45 HLL value");
  const registers = new Uint8Array(256);
  for (let i = 0;i < registers.length; i++)
    registers[i] = Number.parseInt(value.slice(i * 2, i * 2 + 2), 16);
  return registers;
}
function encodeHll(registers) {
  return Array.from(registers, (value) => value.toString(16).padStart(2, "0")).join("");
}
function parseRelayCountResponse(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw new RelayCountResponseError("COUNT response must be an object");
  const source = value;
  if (!Object.hasOwn(source, "count") || !Number.isSafeInteger(source.count) || source.count < 0)
    throw new RelayCountResponseError("COUNT response count must be a non-negative safe integer");
  if (Object.hasOwn(source, "approximate") && typeof source.approximate !== "boolean")
    throw new RelayCountResponseError("COUNT response approximate must be boolean");
  if (Object.hasOwn(source, "hll") && typeof source.hll !== "string")
    throw new RelayCountResponseError("COUNT response hll must be a string");
  const result = {};
  for (const key of Object.keys(source))
    Object.defineProperty(result, key, { value: source[key], enumerable: true, writable: true, configurable: true });
  result.count = source.count;
  if (typeof source.approximate === "boolean")
    result.approximate = source.approximate;
  if (typeof source.hll === "string")
    result.hll = encodeHll(decodeHll(source.hll));
  return result;
}

// node_modules/applesauce-relay/dist/lib/reqs-subject.js
class ReqsSubject extends BehaviorSubject {
  filters = new Map;
  dirty = false;
  constructor() {
    super({});
  }
  get(id) {
    return this.filters.get(id);
  }
  set(id, filters) {
    this.filters.set(id, filters);
    this.changed();
  }
  delete(id) {
    if (this.filters.delete(id))
      this.changed();
  }
  changed() {
    if (this.observed)
      super.next(Object.fromEntries(this.filters));
    else
      this.dirty = true;
  }
  sync() {
    if (!this.dirty)
      return;
    this.dirty = false;
    super.next(Object.fromEntries(this.filters));
  }
  getValue() {
    this.sync();
    return super.getValue();
  }
  subscribe(...args) {
    this.sync();
    return super.subscribe(...args);
  }
}

// node_modules/applesauce-relay/dist/lib/socket-router.js
function getRoute(message) {
  if (!Array.isArray(message) || typeof message[1] !== "string")
    return;
  switch (message[0]) {
    case "EVENT":
    case "EOSE":
    case "CLOSED":
    case "COUNT":
      return ["sub", message[1]];
    case "OK":
      return ["ok", message[1]];
    default:
      return;
  }
}

class SocketRouter {
  source;
  routes = { sub: new Map, ok: new Map };
  size = 0;
  subscription = null;
  constructor(source) {
    this.source = source;
  }
  route(kind, id) {
    return new Observable((subscriber) => {
      const routes = this.routes[kind];
      let subscribers = routes.get(id);
      if (!subscribers)
        routes.set(id, subscribers = new Set);
      subscribers.add(subscriber);
      this.size++;
      this.connect();
      return () => {
        if (!subscribers.delete(subscriber))
          return;
        if (subscribers.size === 0 && routes.get(id) === subscribers)
          routes.delete(id);
        if (--this.size === 0) {
          this.subscription?.unsubscribe();
          this.subscription = null;
        }
      };
    });
  }
  connect() {
    if (this.subscription)
      return;
    const subscription = this.source.subscribe({
      next: (message) => this.dispatch(message),
      error: (error) => this.terminate((subscriber) => subscriber.error(error)),
      complete: () => this.terminate((subscriber) => subscriber.complete())
    });
    this.subscription = subscription.closed ? null : subscription;
  }
  dispatch(message) {
    const route = getRoute(message);
    if (!route)
      return;
    const subscribers = this.routes[route[0]].get(route[1]);
    if (!subscribers)
      return;
    if (subscribers.size === 1)
      subscribers.values().next().value.next(message);
    else
      for (const subscriber of Array.from(subscribers))
        if (subscribers.has(subscriber))
          subscriber.next(message);
  }
  terminate(notify) {
    const subscribers = [];
    for (const set of [...this.routes.sub.values(), ...this.routes.ok.values()]) {
      subscribers.push(...set);
      set.clear();
    }
    this.routes = { sub: new Map, ok: new Map };
    this.size = 0;
    this.subscription = null;
    for (const subscriber of subscribers)
      notify(subscriber);
  }
}

// node_modules/applesauce-relay/dist/operators/complete-when.js
function completeWhen(operator, check = (v) => !!v) {
  return connect((shared$) => {
    const complete$ = check ? shared$.pipe(operator, filter(check), take(1)) : shared$.pipe(operator, take(1));
    return shared$.pipe(takeUntil(complete$));
  });
}

// node_modules/applesauce-relay/dist/relay.js
var AUTH_REQUIRED_PREFIX = "auth-required:";
var DEFAULT_RETRY_CONFIG = {
  count: 3,
  delay: (_err, count) => timer(count * 1000),
  resetOnSuccess: true
};
function normalizeRetryConfig(config) {
  if (typeof config === "number")
    return { ...DEFAULT_RETRY_CONFIG, count: config };
  return { ...DEFAULT_RETRY_CONFIG, ...config ?? {} };
}
var SyncDirection;
(function(SyncDirection) {
  SyncDirection[SyncDirection["RECEIVE"] = 1] = "RECEIVE";
  SyncDirection[SyncDirection["SEND"] = 2] = "SEND";
  SyncDirection[SyncDirection["BOTH"] = 3] = "BOTH";
})(SyncDirection || (SyncDirection = {}));

class RelayClosedError extends Error {
  reason;
  constructor(reason) {
    super(reason);
    this.reason = reason;
    this.name = "RelayClosedError";
  }
}

class AuthRequiredError extends RelayClosedError {
  constructor(reason) {
    super(reason);
    this.name = "AuthRequiredError";
  }
}

class AuthHandlerError extends RelayClosedError {
  constructor(reason, cause) {
    super(reason);
    this.name = "AuthHandlerError";
    this.cause = cause;
  }
}

class AuthTimeoutError extends RelayClosedError {
  constructor(reason) {
    super(reason);
    this.name = "AuthTimeoutError";
  }
}

class RelayAuthChallengeTimeoutError extends Error {
  url;
  constructor(url) {
    super(`Timed out waiting to authenticate with ${url}`);
    this.url = url;
    this.name = "RelayAuthChallengeTimeoutError";
  }
}

class RelayAuthChallengeChangedError extends Error {
  url;
  constructor(url) {
    super(`Authentication challenge changed too many times for ${url}`);
    this.url = url;
    this.name = "RelayAuthChallengeChangedError";
  }
}

class RelayEventVerdictError extends Error {
  reason;
  constructor(reason) {
    super(reason);
    this.reason = reason;
    this.name = "RelayEventVerdictError";
  }
}

class RelayEventTimeoutError extends Error {
  url;
  constructor(url) {
    super(`Timed out waiting for OK response from ${url}`);
    this.url = url;
    this.name = "RelayEventTimeoutError";
  }
}

class RelayCountTimeoutError extends Error {
  url;
  constructor(url) {
    super(`Timed out waiting for COUNT response from ${url}`);
    this.url = url;
    this.name = "RelayCountTimeoutError";
  }
}

class RelayFirstResponseTimeoutError extends Error {
  url;
  constructor(url) {
    super(`Timed out waiting for a first response from ${url}`);
    this.url = url;
    this.name = "RelayFirstResponseTimeoutError";
  }
}

class RelayConnectionError extends Error {
  url;
  constructor(url, cause) {
    super(`Connection to ${url} failed${describeSocketError(cause)}`, { cause });
    this.url = url;
    this.name = "RelayConnectionError";
  }
}
function describeSocketError(event) {
  if (typeof event !== "object" || event === null)
    return "";
  const reason = "message" in event && typeof event.message === "string" && event.message || "error" in event && event.error instanceof Error && event.error.message || "";
  return reason ? `: ${reason}` : "";
}
function toConnectionError(error, url) {
  if (error instanceof Error)
    return error;
  if (typeof error === "object" && error !== null && "type" in error && error.type === "error")
    return new RelayConnectionError(url, error);
  return error;
}
function isReconnectableTransportError(error) {
  return typeof error === "object" && error !== null && "wasClean" in error && error.wasClean === false && "code" in error && typeof error.code === "number";
}
function isRetryablePublishError(error) {
  return error instanceof RelayEventTimeoutError || isReconnectableTransportError(error);
}
var CLOSED_ERROR_PREFIXES = new Map([
  ["auth-required", AuthRequiredError],
  ["unsupported", RelayClosedError],
  ["error", RelayClosedError],
  ["blocked", RelayClosedError],
  ["restricted", RelayClosedError],
  ["rate-limited", RelayClosedError],
  ["pow", RelayClosedError],
  ["invalid", RelayClosedError],
  ["duplicate", RelayClosedError],
  ["mute", RelayClosedError]
]);
function parseClosedError(reason) {
  const ErrorClass = CLOSED_ERROR_PREFIXES.get(reason.split(":")[0]);
  if (ErrorClass)
    return new ErrorClass(reason);
  return null;
}
function isReqProgress(message) {
  return message.type !== "OPEN";
}
function isTerminalAuthError(error) {
  return error instanceof AuthRequiredError || error instanceof AuthHandlerError || error instanceof AuthTimeoutError;
}
function interleave(a, b) {
  const result = [];
  for (let i = 0;i < Math.max(a.length, b.length); i++) {
    if (i < a.length)
      result.push(a[i]);
    if (i < b.length)
      result.push(b[i]);
  }
  return result;
}
function chunk(items, size) {
  const batches = [];
  for (let i = 0;i < items.length; i += size)
    batches.push(items.slice(i, i + size));
  return batches;
}
var PING_FILTER = {
  ids: ["aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"],
  limit: 0
};
var DEFAULT_INFORMATION_CACHE_MS = 86400000;

class Relay {
  url;
  log = logger.extend("Relay");
  authLog = this.log.extend("auth");
  socket;
  router;
  _ready$ = new BehaviorSubject(true);
  ready$ = this._ready$.asObservable();
  reconnectTimer;
  attempts$ = new BehaviorSubject(0);
  connected$ = new BehaviorSubject(false);
  challenge$ = new BehaviorSubject(null);
  authentications$ = new BehaviorSubject({});
  authAttemptTokens = new Map;
  latestAuthAttempt = null;
  authEventQueues = new Map;
  authenticatedPubkeys$;
  authenticated$;
  authenticatedAs$;
  authentication$ = new BehaviorSubject(null);
  authenticationResponse$ = new BehaviorSubject(null);
  notices$ = new BehaviorSubject([]);
  noticeLimit;
  error$ = new BehaviorSubject(null);
  message$;
  notice$;
  lastMessageReceivedAt = 0;
  _lastMessageAt$ = new BehaviorSubject(0);
  lastMessageAt$ = this._lastMessageAt$.asObservable();
  status$;
  information$;
  _nip11 = null;
  icon$;
  name$;
  limitations$;
  supported$;
  open$ = new Subject;
  close$ = new Subject;
  closing$ = new Subject;
  reqs$ = new ReqsSubject;
  get ready() {
    return this._ready$.value;
  }
  get connected() {
    return this.connected$.value;
  }
  get challenge() {
    return this.challenge$.value;
  }
  get notices() {
    return this.notices$.value;
  }
  get authenticated() {
    return this.authenticatedPubkeys.length > 0 || this.authenticationResponse?.ok === true;
  }
  get authentications() {
    return this.authentications$.value;
  }
  get authenticatedPubkeys() {
    return Object.entries(this.authentications$.value).filter(([, state]) => state.response?.ok === true).map(([pubkey]) => pubkey);
  }
  get authentication() {
    return this.authentication$.value;
  }
  get authenticatedAs() {
    const pubkeys = this.authenticatedPubkeys;
    if (pubkeys.length > 0)
      return pubkeys[pubkeys.length - 1];
    return this.authenticated ? this.authentication?.pubkey ?? null : null;
  }
  get authenticationResponse() {
    return this.authenticationResponse$.value;
  }
  get information() {
    return this._nip11;
  }
  get lastMessageAt() {
    return this._lastMessageAt$.value;
  }
  get reqs() {
    return this.reqs$.value;
  }
  eventTimeout = 1e4;
  publishTimeout = 30000;
  countTimeout = 1e4;
  keepAlive = 30000;
  enablePing = false;
  pingFrequency = 29000;
  pingTimeout = 20000;
  subscriptionReconnect;
  requestReconnect;
  publishRetry;
  onUnresponsive;
  resetState() {
    const authenticatedCount = this.authenticatedPubkeys.length;
    const challengeHeld = this.challenge$.value !== null;
    if (authenticatedCount > 0) {
      this.authLog(`Invalidating auth state on reset: dropping ${authenticatedCount} authenticated pubkey${authenticatedCount === 1 ? "" : "s"}${challengeHeld ? ", and the held challenge" : ""}`);
    }
    if (this.challenge$.value !== null)
      this.challenge$.next(null);
    if (Object.keys(this.authentications$.value).length > 0)
      this.authentications$.next({});
    if (this.authenticationResponse$.value)
      this.authenticationResponse$.next(null);
    if (this.authentication$.value !== null)
      this.authentication$.next(null);
    if (this.notices$.value.length > 0)
      this.notices$.next([]);
  }
  watchTower;
  internalSubscriptions = new Subscription;
  reconnectSubscription = null;
  destroy$ = new ReplaySubject(1);
  constructor(url, opts) {
    this.url = url;
    this.noticeLimit = opts?.noticeLimit ?? 100;
    if (!Number.isFinite(this.noticeLimit) || !Number.isInteger(this.noticeLimit) || this.noticeLimit < 0)
      throw new RangeError("noticeLimit must be a finite non-negative integer");
    this.authLog = this.log.extend("auth").extend(url);
    this.log = this.log.extend(url);
    if (opts?.eventTimeout !== undefined)
      this.eventTimeout = opts.eventTimeout;
    if (opts?.publishTimeout !== undefined)
      this.publishTimeout = opts.publishTimeout;
    if (opts?.countTimeout !== undefined)
      this.countTimeout = opts.countTimeout;
    if (opts?.keepAlive !== undefined)
      this.keepAlive = opts.keepAlive;
    if (opts?.enablePing !== undefined)
      this.enablePing = opts.enablePing;
    if (opts?.pingFrequency !== undefined)
      this.pingFrequency = opts.pingFrequency;
    if (opts?.pingTimeout !== undefined)
      this.pingTimeout = opts.pingTimeout;
    if (opts?.onUnresponsive !== undefined)
      this.onUnresponsive = opts.onUnresponsive;
    this.subscriptionReconnect = normalizeRetryConfig(opts?.subscriptionReconnect);
    this.requestReconnect = normalizeRetryConfig(opts?.requestReconnect);
    this.publishRetry = { ...DEFAULT_RETRY_CONFIG, ...opts?.publishRetry ?? {} };
    this.authenticatedPubkeys$ = this.authentications$.pipe(map((auths) => Object.entries(auths).filter(([, state]) => state.response?.ok === true).map(([pubkey]) => pubkey)));
    this.authenticated$ = combineLatest([this.authenticatedPubkeys$, this.authenticationResponse$]).pipe(map(([pubkeys, response]) => pubkeys.length > 0 || response?.ok === true), distinctUntilChanged());
    this.authenticatedAs$ = combineLatest([this.authenticatedPubkeys$, this.authenticated$, this.authentication$]).pipe(map(([pubkeys, authenticated, authEvent]) => {
      if (pubkeys.length > 0)
        return pubkeys[pubkeys.length - 1];
      return authenticated && authEvent ? authEvent.pubkey : null;
    }));
    this.reconnectTimer = Relay.createReconnectTimer(url);
    this.internalSubscriptions.add(this.open$.subscribe(() => {
      this.log("Connected");
      this.connected$.next(true);
      this.attempts$.next(0);
      this.error$.next(null);
      this.resetState();
    }));
    this.internalSubscriptions.add(this.close$.subscribe((event) => {
      if (this.connected$.value)
        this.log("Disconnected");
      else
        this.log("Failed to connect");
      if (this.connected$.value)
        this.connected$.next(false);
      this.resetState();
      if (!event.wasClean)
        this.startReconnectTimer(event);
    }));
    this.socket = webSocket({
      url,
      openObserver: this.open$,
      closeObserver: this.close$,
      closingObserver: this.closing$,
      WebSocketCtor: opts?.WebSocket
    });
    this.router = new SocketRouter(this.socket);
    this.information$ = defer(async () => {
      this.log("Fetching NIP-11 information document");
      const cache = opts?.informationCache;
      const cacheMs = opts?.informationCacheMs ?? DEFAULT_INFORMATION_CACHE_MS;
      const key = normalizeURL(this.url);
      if (cache && cacheMs > 0) {
        try {
          const cached = await cache.get(key);
          if (cached)
            return cached;
        } catch {}
      }
      const info = await Relay.fetchInformationDocument(this.url);
      if (info && cache && cacheMs > 0) {
        try {
          await cache.set(key, info, cacheMs);
        } catch {}
      }
      return info;
    }).pipe(catchError(() => of(null)), tap((info) => this._nip11 = info), shareReplay(1));
    this.limitations$ = this.information$.pipe(map((info) => info ? info.limitation : null));
    this.supported$ = this.information$.pipe(map((info) => info && Array.isArray(info.supported_nips) ? info.supported_nips.filter((n) => typeof n === "number") : null));
    this.icon$ = this.information$.pipe(map((info) => info?.icon || new URL("/favicon.ico", ensureHttpURL(this.url)).toString()));
    const fallbackName = this.url.replace(/^wss?:\/\//, "").replace(/\/$/, "");
    this.name$ = this.information$.pipe(map((info) => info?.name?.trim() || fallbackName), startWith(fallbackName), distinctUntilChanged());
    this.status$ = combineLatest({
      url: of(this.url),
      connected: this.connected$,
      authenticated: this.authenticated$,
      authenticatedAs: this.authenticatedAs$,
      authenticatedPubkeys: this.authenticatedPubkeys$,
      authentications: this.authentications$,
      ready: this._ready$,
      challenge: this.challenge$.asObservable()
    }).pipe(shareReplay(1));
    const listenForNotice = this.socket.pipe(filter((m) => Array.isArray(m) && m[0] === "NOTICE"), map((m) => m[1]), tap((notice) => {
      if (this.noticeLimit === 0)
        return;
      const notices = this.notices$.value;
      const start = Math.max(0, notices.length - this.noticeLimit + 1);
      this.notices$.next([...notices.slice(start), notice]);
    }));
    const ListenForChallenge = this.socket.pipe(filter((message) => message[0] === "AUTH"), map((m) => m[1]), tap((challenge) => {
      this.authLog(`Relay sent NIP-42 auth challenge: ${truncateForLog(challenge)}`);
      this.challenge$.next(challenge);
    }));
    const allMessagesSubject = new Subject;
    const listenForAllMessages = this.socket.pipe(tap((message) => {
      const now = Date.now();
      this.lastMessageReceivedAt = now;
      if (now !== this._lastMessageAt$.value)
        this._lastMessageAt$.next(now);
      allMessagesSubject.next(message);
    }));
    this.message$ = allMessagesSubject.asObservable();
    this.notice$ = this.message$.pipe(filter((m) => Array.isArray(m) && m[0] === "NOTICE"), map((m) => m[1]));
    const pingHealthCheck = this.connected$.pipe(switchMap((connected) => {
      if (!connected || !this.enablePing)
        return NEVER;
      return timer(this.pingFrequency, this.pingFrequency).pipe(mergeMap(() => {
        if (Date.now() - this.lastMessageReceivedAt < this.pingFrequency)
          return NEVER;
        const pingId = "ping:" + nanoid();
        this.send(["REQ", pingId, PING_FILTER]);
        return this.message$.pipe(filter((m) => Array.isArray(m) && (m[0] === "EOSE" || m[0] === "CLOSED") && m[1] === pingId), take(1), timeout({
          first: this.pingTimeout,
          with: () => {
            const now = Date.now();
            const action = this.onUnresponsive?.({
              url: this.url,
              lastMessageAt: this.lastMessageReceivedAt,
              now,
              attempts: this.attempts$.value
            }) ?? "reconnect";
            const err = new Error(`Relay ping timeout after ${this.pingTimeout}ms`);
            if (action === "reconnect") {
              this.log("Relay connection has become unresponsive, triggering reconnect");
              this.startReconnectTimer(err);
            } else if (action === "close") {
              this.log("Relay connection has become unresponsive, closing connection");
              this.error$.next(err);
              this.socket.complete();
            } else {
              this.log("Relay connection has become unresponsive (ignoring per policy)");
            }
            return NEVER;
          }
        }), finalize(() => this.send(["CLOSE", pingId])));
      }));
    }), catchError(() => NEVER));
    const watchers = merge(listenForAllMessages, listenForNotice, ListenForChallenge, pingHealthCheck).pipe(ignoreElements(), catchError((error) => {
      const converted = toConnectionError(error, this.url);
      this.startReconnectTimer(converted instanceof Error ? converted : new Error("Connection error"));
      return EMPTY;
    }), share({ resetOnRefCountZero: () => timer(this.keepAlive).pipe(takeUntil(this.destroy$)) }));
    this.watchTower = this.ready$.pipe(switchMap((ready) => ready ? watchers : NEVER), share());
  }
  startReconnectTimer(error) {
    if (!this.ready)
      return;
    this._ready$.next(false);
    this.attempts$.next(this.attempts$.value + 1);
    this.error$.next(error instanceof Error ? error : new Error("Connection error"));
    this.reconnectSubscription?.unsubscribe();
    this.reconnectSubscription = this.reconnectTimer(error, this.attempts$.value).pipe(take(1)).subscribe(() => {
      this.reconnectSubscription = null;
      this._ready$.next(true);
    });
  }
  isAuthenticated(pubkeys) {
    const required = Array.isArray(pubkeys) ? pubkeys : [pubkeys];
    return required.every((pubkey) => this.authentications$.value[pubkey]?.response?.ok === true);
  }
  authenticatedFor$(pubkeys) {
    const required = Array.isArray(pubkeys) ? pubkeys : [pubkeys];
    return this.authentications$.pipe(map((auths) => required.every((pubkey) => auths[pubkey]?.response?.ok === true)), distinctUntilChanged());
  }
  authSatisfied$(requirement) {
    if (typeof requirement === "boolean")
      return this.authenticated$;
    return this.authenticatedFor$(requirement);
  }
  missingPubkeysFor(requirement) {
    if (typeof requirement === "boolean")
      return null;
    if (typeof requirement === "string")
      return this.isAuthenticated(requirement) ? [] : [requirement];
    return requirement.filter((pubkey) => !this.isAuthenticated(pubkey));
  }
  satisfiedPubkeysFor(requirement) {
    if (typeof requirement === "boolean")
      return this.authenticatedPubkeys;
    const required = Array.isArray(requirement) ? requirement : [requirement];
    return required.filter((pubkey) => this.isAuthenticated(pubkey));
  }
  buildAuthContext(request, requirement, reason) {
    return {
      relay: this,
      url: this.url,
      challenge: this.challenge,
      request,
      requirement,
      missingPubkeys: this.missingPubkeysFor(requirement),
      reason
    };
  }
  authRetryOperator(describeRequest, opts, gate, isProgress, counter) {
    const waitForAuth = opts?.waitForAuth ?? true;
    const authTimeout = opts?.authTimeout ?? 30000;
    const authRetries = opts?.authRetries ?? 1;
    return authRetry({
      counter,
      waitForAuth,
      onAuthRequired: opts?.onAuthRequired,
      authTimeout,
      authRetries,
      isProgress,
      authRequiredReason: (error) => error instanceof AuthRequiredError ? error.reason : undefined,
      buildContext: (reason) => this.buildAuthContext(describeRequest(), waitForAuth, reason),
      authSatisfied$: (requirement) => this.authSatisfied$(requirement),
      satisfiedPubkeys: () => this.satisfiedPubkeysFor(waitForAuth),
      gate,
      log: this.authLog,
      errors: {
        exhausted: (reason) => new AuthRequiredError(reason),
        handler: (reason, cause) => new AuthHandlerError(reason, cause),
        timeout: (reason) => new AuthTimeoutError(reason)
      }
    });
  }
  waitForReady(source) {
    const observable = new Observable((observer) => source.subscribe({
      next: (value) => observer.next(value),
      error: (error) => observer.error(toConnectionError(error, this.url)),
      complete: () => observer.complete()
    }));
    if (this.ready)
      return observable;
    else
      return this.ready$.pipe(filter((ready) => ready), take(1), switchMap(() => observable));
  }
  multiplex(open, close, filter) {
    return this.socket.multiplex(open, close, filter);
  }
  send(message) {
    this.socket.next(message);
  }
  req(filters, opts) {
    const id = opts?.id ?? nanoid();
    const describeRequest = () => ({ verb: "REQ", id, filters: this.reqs$.get(id) ?? [] });
    return defer(() => {
      const resolved = typeof filters === "function" ? filters(this) : filters;
      const input = (isObservable(resolved) ? resolved : merge(of(resolved), NEVER)).pipe(map((value) => Array.isArray(value) ? value : [value]));
      const filtersComplete = input.pipe(ignoreElements(), endWith(true));
      let relayClosedSub = false;
      const messages = this.router.route("sub", id).pipe(filter((m) => m[0] === "EVENT" || m[0] === "CLOSED" || m[0] === "EOSE"), map((m) => {
        if (m[0] === "EVENT" && typeof m[2] === "object")
          return { type: "EVENT", from: this.url, id: m[1], event: m[2] };
        if (m[0] === "CLOSED")
          return { type: "CLOSED", from: this.url, id: m[1], reason: m[2] ?? "" };
        return { type: "EOSE", from: this.url, id: m[1] };
      }), map((m) => {
        if (m.type === "CLOSED") {
          relayClosedSub = true;
          if (m.reason.startsWith(AUTH_REQUIRED_PREFIX)) {
            this.authLog(`Relay refused ${describeWireRequest(describeRequest())} — authentication required: ${truncateForLog(m.reason)}`);
            throw new AuthRequiredError(m.reason);
          }
          const error = parseClosedError(m.reason);
          if (error)
            throw error;
        }
        return m;
      }), takeWhile((m) => m.type !== "CLOSED", true), share());
      const control = input.pipe(map((filters) => {
        relayClosedSub = false;
        this.socket.next(["REQ", id, ...filters]);
        this.reqs$.set(id, filters);
        return { type: "OPEN", id, filters, from: this.url };
      }), finalize(() => {
        if (!relayClosedSub)
          this.socket.next(["CLOSE", id]);
        this.reqs$.delete(id);
      }), switchMap((openMessage) => messages.pipe(startWith(openMessage))));
      const observable = merge(this.watchTower, control).pipe(takeUntil(messages.pipe(ignoreElements(), endWith(true))), takeUntil(filtersComplete), tap((message) => {
        if (message.type === "EVENT")
          addSeenRelay(message.event, this.url);
      }));
      return this.waitForReady(observable);
    }).pipe(share());
  }
  [RELAY_REQ_LIFECYCLE](filters, opts, gate = new AuthPhaseGate) {
    const id = opts?.id ?? nanoid();
    const repeatAfterClosed = { value: false };
    const authCounter = { consecutive: 0 };
    const describeRequest = () => ({ verb: "REQ", id, filters: this.reqs$.get(id) ?? [] });
    const attempt = defer(() => {
      repeatAfterClosed.value = false;
      return this.req(filters, { id }).pipe(tap((message) => {
        repeatAfterClosed.value = message.type === "CLOSED";
      }));
    });
    return attempt.pipe(this.authRetryOperator(describeRequest, opts, gate, isReqProgress, authCounter), this.customConnectionRetryOperator(opts?.reconnect), this.customRepeatOperator(opts?.resubscribe, () => repeatAfterClosed.value));
  }
  count(filters, id = nanoid(), opts) {
    const gate = new AuthPhaseGate;
    const authCounter = { consecutive: 0 };
    const describeRequest = () => ({
      verb: "COUNT",
      id,
      filters: Array.isArray(filters) ? filters : [filters]
    });
    const authOperator = this.authRetryOperator(describeRequest, opts, gate, () => true, authCounter);
    return defer(() => {
      let transportClose;
      const closeSubscription = this.close$.subscribe((event) => transportClose = event);
      const messages = this.router.route("sub", id).pipe(filter((m) => m[0] === "COUNT" || m[0] === "CLOSED"), map((m) => {
        if (m[0] === "COUNT")
          return parseRelayCountResponse(m[2]);
        const reason = m[2] ?? "";
        if (reason.startsWith(AUTH_REQUIRED_PREFIX)) {
          this.authLog(`Relay refused ${describeWireRequest(describeRequest())} — authentication required: ${truncateForLog(reason)}`);
          throw new AuthRequiredError(reason);
        }
        throw parseClosedError(reason) ?? new RelayClosedError(reason);
      }), share());
      const control = defer(() => {
        opts?.onSent?.();
        this.socket.next(Array.isArray(filters) ? ["COUNT", id, ...filters] : ["COUNT", id, filters]);
        return messages;
      });
      const countObservable = merge(this.watchTower, control).pipe(takeUntil(messages.pipe(ignoreElements(), endWith(true))));
      return this.waitForReady(countObservable).pipe(defaultIfEmpty(null), mergeMap((response) => response !== null ? of(response) : timer(0).pipe(mergeMap(() => throwError(() => transportClose && !transportClose.wasClean ? transportClose : new RelayCountResponseError("COUNT completed without a response"))))), finalize(() => closeSubscription.unsubscribe()));
    }).pipe(authOperator, this.customRetryOperator(opts?.retries ?? opts?.reconnect ?? true, this.publishRetry, isReconnectableTransportError), take(1), opts?.timeout === false ? identity : suspendableTimeout(opts?.timeout === true ? this.countTimeout : opts?.timeout ?? this.countTimeout, gate, {
      firstWhen: () => true,
      with: () => throwError(() => new RelayCountTimeoutError(this.url))
    }), share());
  }
  eventExchange(event, verb) {
    return this.waitForReady(defer(() => {
      const messages = this.router.route("ok", event.id).pipe(map((m) => {
        const ok = m[2];
        const message = m[3];
        return {
          ok,
          message,
          from: this.url,
          ...ok ? {} : { error: new RelayEventVerdictError(message) }
        };
      }), take(1), timeout({ first: this.eventTimeout, with: () => throwError(() => new RelayEventTimeoutError(this.url)) }), share());
      const control = defer(() => {
        if (verb === "AUTH")
          this.authLog(`Sending AUTH event for pubkey ${event.pubkey}`);
        this.socket.next([verb, event]);
        return messages;
      });
      return merge(this.watchTower, control).pipe(takeUntil(messages.pipe(ignoreElements(), endWith(true))), take(1));
    }));
  }
  event(event) {
    return this.eventExchange(event, "EVENT").pipe(map((response) => {
      if (!response.ok && response.message?.startsWith(AUTH_REQUIRED_PREFIX)) {
        this.authLog(`Relay refused ${describeWireRequest({ verb: "EVENT", event })} — authentication required: ${truncateForLog(response.message)}`);
        throw new AuthRequiredError(response.message);
      }
      return response;
    }));
  }
  authExchange(event, cancel$ = NEVER) {
    const authEvent = event;
    const attempt = Symbol("AUTH attempt");
    this.authAttemptTokens.set(event.pubkey, attempt);
    this.latestAuthAttempt = attempt;
    this.authentication$.next(authEvent);
    const { [event.pubkey]: _replaced, ...rest } = this.authentications$.value;
    this.authentications$.next({ ...rest, [event.pubkey]: { event: authEvent, response: null } });
    let releaseTurn;
    const turn = new Promise((resolve) => releaseTurn = resolve);
    const previous = this.authEventQueues.get(event.id) ?? Promise.resolve();
    const tail = previous.catch(() => {}).then(() => turn);
    this.authEventQueues.set(event.id, tail);
    tail.then(() => {
      if (this.authEventQueues.get(event.id) === tail)
        this.authEventQueues.delete(event.id);
    });
    return from(previous.catch(() => {})).pipe(takeUntil(cancel$), switchMap(() => this.eventExchange(event, "AUTH").pipe(takeUntil(cancel$), tap((result) => {
      if (this.authAttemptTokens.get(event.pubkey) === attempt)
        this.authentications$.next({
          ...this.authentications$.value,
          [event.pubkey]: { event: authEvent, response: result }
        });
      if (this.latestAuthAttempt === attempt)
        this.authenticationResponse$.next(result);
      this.authLog(`Relay ${result.ok ? "accepted" : "rejected"} AUTH for ${event.pubkey}: ${truncateForLog(result.message)}`);
    }))), finalize(() => releaseTurn()));
  }
  auth(event) {
    return lastValueFrom(this.authExchange(event));
  }
  negentropy(store, filter, opts) {
    const id = opts?.id ?? nanoid();
    const interaction = defer(async () => {
      if ((await this.getSupported())?.includes(77) === false)
        throw new Error("Relay does not support NIP-77");
      return Array.isArray(store) ? buildStorageVector(store) : buildStorageFromFilter(store, filter);
    }).pipe(switchMap((storage) => negentropySync(storage, this.socket, filter, { ...opts, id })), catchError((error) => {
      if (error instanceof Error && error.name === "NegentropyError") {
        const parsed = parseClosedError(error.message);
        if (parsed)
          return throwError(() => parsed);
      }
      return throwError(() => error);
    }));
    return this.waitForReady(interaction).pipe(share());
  }
  authenticate(signer, opts) {
    return (async () => {
      const signal = opts?.signal;
      const retries = opts?.challengeRetries ?? 1;
      if (!Number.isFinite(retries) || !Number.isInteger(retries) || retries < 0)
        throw new RangeError("challengeRetries must be a finite non-negative integer");
      if (opts?.timeout !== undefined && opts.timeout !== false && (!Number.isFinite(opts.timeout) || opts.timeout < 0))
        throw new RangeError("timeout must be false or a finite non-negative duration");
      const cancel$ = new Subject;
      let abandoned = false;
      let timeoutId;
      let removeAbort = () => {};
      let rejectCancellation;
      const cancellation = new Promise((_, reject) => rejectCancellation = reject);
      const abortReason = () => {
        if (signal?.reason !== undefined)
          return signal.reason;
        return new DOMException("The operation was aborted", "AbortError");
      };
      const abandon = (reason, stage) => {
        if (abandoned)
          return;
        abandoned = true;
        this.authLog(`${stage === "timeout" ? "Timed out" : "Aborted"} AUTH operation`);
        rejectCancellation(reason);
        cancel$.next();
        cancel$.complete();
      };
      if (signal) {
        const onAbort = () => abandon(abortReason(), "abort");
        signal.addEventListener("abort", onAbort, { once: true });
        removeAbort = () => signal.removeEventListener("abort", onAbort);
        if (signal.aborted)
          onAbort();
      }
      if (opts?.timeout !== false) {
        timeoutId = setTimeout(() => abandon(new RelayAuthChallengeTimeoutError(this.url), "timeout"), opts?.timeout ?? this.publishTimeout);
      }
      const bounded = (value) => Promise.race([value, cancellation]);
      const waitForChallenge = async () => {
        this.authLog("Waiting for NIP-42 authentication challenge");
        return bounded(firstValueFrom(merge(this.challenge$.pipe(filter((challenge) => challenge !== null)), this.watchTower).pipe(takeUntil(cancel$), take(1))));
      };
      try {
        let changes = 0;
        while (true) {
          const challenge = await waitForChallenge();
          if (abandoned)
            return await cancellation;
          this.authLog(`Signing AUTH event for challenge ${truncateForLog(challenge)}, waiting on signer`);
          const event = await bounded(Promise.resolve().then(() => signer.signEvent(makeAuthEvent(this.url, challenge))));
          if (abandoned)
            return await cancellation;
          if (this.challenge !== challenge) {
            changes += 1;
            this.authLog(`AUTH challenge changed after signing; discarding candidate and re-signing (${changes}/${retries})`);
            if (changes > retries)
              throw new RelayAuthChallengeChangedError(this.url);
            continue;
          }
          return await bounded(lastValueFrom(this.authExchange(event, cancel$)));
        }
      } finally {
        abandoned = true;
        cancel$.next();
        cancel$.complete();
        removeAbort();
        if (timeoutId !== undefined)
          clearTimeout(timeoutId);
      }
    })();
  }
  customRetryOperator(times, base, classifier = isRetryablePublishError) {
    if (times === false || times === undefined)
      return identity;
    const config = typeof times === "number" ? { ...base, count: times } : times === true ? base ?? {} : { ...base, ...times };
    return retry({
      ...config,
      delay: (error, count) => {
        if (!classifier(error))
          return throwError(() => error);
        if (typeof config.delay === "number")
          return timer(config.delay);
        if (typeof config.delay === "function")
          return config.delay(error, count);
        return of(null);
      }
    });
  }
  customConnectionRetryOperator(times, base) {
    if (times === false || times === undefined)
      return identity;
    const config = typeof times === "number" ? { ...base, count: times } : times === true ? base ?? {} : { ...base, ...times };
    return retry({
      ...config,
      delay: (error, count) => {
        if (!isReconnectableTransportError(error))
          return throwError(() => error);
        if (typeof config.delay === "number")
          return timer(config.delay);
        if (typeof config.delay === "function")
          return config.delay(error, count);
        return of(null);
      }
    });
  }
  customRepeatOperator(times, condition) {
    if (times === false || times === undefined)
      return identity;
    const delay = (repeatCount) => {
      if (condition && !condition())
        return EMPTY;
      if (typeof times === "object") {
        if (typeof times.delay === "number")
          return timer(times.delay);
        if (typeof times.delay === "function")
          return times.delay(repeatCount);
      }
      return of(null);
    };
    if (times === true)
      return repeat({ delay });
    else if (typeof times === "number")
      return repeat({ count: times, delay });
    else
      return repeat({ ...times, delay });
  }
  customSuspendableTimeoutOperator(timeout, defaultTimeout, gate, firstWhen) {
    if (timeout === false)
      return identity;
    else if (timeout === true)
      return suspendableTimeout(defaultTimeout, gate, { firstWhen });
    else
      return suspendableTimeout(timeout ?? defaultTimeout, gate, { firstWhen });
  }
  subscription(filters, opts) {
    return this[RELAY_REQ_LIFECYCLE](filters, {
      ...opts,
      reconnect: opts?.reconnect ?? this.subscriptionReconnect
    }).pipe(filter((message) => message.type === "EOSE" || message.type === "EVENT"), map((message) => message.type === "EOSE" ? "EOSE" : message.event), share());
  }
  request(filters, opts) {
    const gate = new AuthPhaseGate;
    const req = this[RELAY_REQ_LIFECYCLE](filters, {
      ...opts,
      reconnect: opts?.reconnect ?? this.requestReconnect
    }, gate);
    return req.pipe(opts?.complete ? completeWhen(opts?.complete) : identity, authSuspendableLifetime(opts?.timeout ?? 30000, gate), takeWhile((message) => message.type !== "EOSE"), filter((message) => message.type === "EVENT"), map((message) => message.event), share());
  }
  publish(event, opts) {
    const gate = new AuthPhaseGate;
    const authCounter = { consecutive: 0 };
    const describeRequest = () => ({ verb: "EVENT", event });
    const attempt = defer(() => this.event(event));
    return lastValueFrom(attempt.pipe(this.authRetryOperator(describeRequest, opts, gate, () => true, authCounter), this.customRetryOperator(opts?.retries ?? opts?.reconnect ?? true, this.publishRetry), this.customSuspendableTimeoutOperator(opts?.timeout, this.publishTimeout, gate, () => true)));
  }
  sync(store, filters, direction = SyncDirection.RECEIVE, opts) {
    const concurrency = opts?.concurrency ?? 4;
    if (!Number.isFinite(concurrency) || !Number.isInteger(concurrency) || concurrency <= 0)
      return throwError(() => new RangeError("concurrency must be a finite positive integer"));
    const batchSize = opts?.batchSize ?? 500;
    if (!Number.isFinite(batchSize) || !Number.isInteger(batchSize) || batchSize <= 0)
      return throwError(() => new RangeError("batchSize must be a finite positive integer"));
    const fromRelay = normalizeURL(this.url);
    const getEvents = async (ids) => {
      if (Array.isArray(store)) {
        const requested = new Set(ids);
        return store.filter((event) => requested.has(event.id));
      } else
        return store.getByFilters({ ids });
    };
    const authOptions = {
      waitForAuth: opts?.waitForAuth,
      onAuthRequired: opts?.onAuthRequired,
      authTimeout: opts?.authTimeout,
      authRetries: opts?.authRetries
    };
    const authGate = new AuthPhaseGate;
    const authCounter = { consecutive: 0 };
    const syncAuth = (describeRequest) => this.authRetryOperator(describeRequest, authOptions, authGate, () => false, authCounter);
    const toStore = "add" in store ? mapEventsToStore(store) : identity;
    const sendTask = (eventId) => defer(() => getEvents([eventId])).pipe(mergeMap(([event]) => !event ? EMPTY : defer(() => this.event(event)).pipe(syncAuth(() => ({ verb: "EVENT", event })), last2(), map((response) => {
      if (!response.ok)
        return {
          type: "send-failed",
          from: fromRelay,
          event,
          error: response.error ?? new RelayEventVerdictError(response.message ?? "Relay rejected event"),
          response
        };
      addSeenRelay(event, this.url);
      return { type: "sent", from: fromRelay, event, response };
    }), catchError((error) => isTerminalAuthError(error) ? throwError(() => error) : of({ type: "send-failed", from: fromRelay, event, error })))));
    const receiveTask = (ids) => defer(() => {
      const requestId = nanoid();
      const received = new Set;
      const transfer$ = this.req({ ids }, { id: requestId }).pipe(syncAuth(() => ({ verb: "REQ", id: requestId, filters: [{ ids }] })), takeWhile((message) => message.type !== "EOSE"), filter((message) => message.type === "EVENT"), map((message) => message.event), tap((event) => received.add(event.id)), toStore, map((event) => ({ type: "received", from: fromRelay, event })));
      const retry$ = defer(() => {
        const missing = ids.filter((id) => !received.has(id));
        return missing.length > 0 && missing.length < ids.length ? receiveTask(missing) : EMPTY;
      });
      return concat(transfer$, retry$);
    });
    return defer(() => {
      const id = nanoid();
      return this.negentropy(store, filters, { id }).pipe(syncAuth(() => ({ verb: "NEG-OPEN", id, filter: filters })));
    }).pipe(mergeMap(({ have, need }) => interleave(direction & SyncDirection.SEND ? have.map(sendTask) : [], direction & SyncDirection.RECEIVE ? chunk(need, batchSize).map(receiveTask) : [])), mergeAll(concurrency), this.customConnectionRetryOperator(opts?.reconnect), opts?.signal ? takeUntil(fromAbortSignal(opts.signal)) : identity, share());
  }
  close() {
    this.destroy$.next();
    this.destroy$.complete();
    this.reconnectSubscription?.unsubscribe();
    this.reconnectSubscription = null;
    this.internalSubscriptions.unsubscribe();
    if (this.connected$.value)
      this.connected$.next(false);
    this._ready$.next(false);
    this._ready$.complete();
    this.socket.unsubscribe();
  }
  async getInformation() {
    return firstValueFrom(this.information$);
  }
  async getLimitations() {
    return firstValueFrom(this.limitations$);
  }
  async getSupported() {
    return firstValueFrom(this.supported$);
  }
  static async fetchInformationDocument(url) {
    try {
      const response = await fetch(ensureHttpURL(url), {
        headers: { Accept: "application/nostr+json" },
        signal: AbortSignal.timeout(1e4)
      });
      return await response.json();
    } catch {
      return null;
    }
  }
  static createReconnectTimer(_relay) {
    return (_error, tries = 0) => {
      const delay = Math.min(Math.pow(1.5, tries) * 1000, 300000);
      return timer(delay);
    };
  }
  static afterOpen(condition) {
    return (source) => source.pipe(filter((m) => m.type === "OPEN"), switchMap(() => source.pipe(condition)));
  }
  static completeOr(...conditions) {
    return (source) => combineLatest(conditions.map((condition) => source.pipe(condition, startWith(false)))).pipe(map((all) => all.some((v) => !!v)));
  }
  static completeAnd(...conditions) {
    return (source) => combineLatest(conditions.map((condition) => source.pipe(condition, startWith(false)))).pipe(map((all) => all.every((v) => !!v)));
  }
  static defaultComplete(timeout, afterOpen = 1e4) {
    return this.completeOr(() => timer(timeout), this.afterOpen(() => timer(afterOpen)));
  }
}

// node_modules/applesauce-relay/dist/group.js
class RelayGroupError extends AggregateError {
  outcomes;
  constructor(entries) {
    super(entries.map(([, error]) => error), "All relays failed");
    this.name = "RelayGroupError";
    this.outcomes = Object.fromEntries(entries.map(([url, error]) => [url, { ok: false, error }]));
  }
}
var RELAY_AUTH_ERROR_NAMES = new Set([
  "AuthRequiredError",
  "AuthHandlerError",
  "AuthTimeoutError",
  "RelayAuthChallengeTimeoutError",
  "RelayAuthChallengeChangedError"
]);
function errorToPublishResponse(relay) {
  return catchError((err) => of({
    ok: false,
    from: relay.url,
    message: err?.message || "Unknown error",
    error: err
  }));
}

class RelayGroup {
  log = logger.extend("RelayGroup");
  relays$ = new BehaviorSubject([]);
  status$;
  get relays() {
    if (this.relays$ instanceof BehaviorSubject)
      return this.relays$.value;
    throw new Error("This group was created with an observable, relays are not available");
  }
  constructor(relays) {
    this.relays$ = Array.isArray(relays) ? new BehaviorSubject(relays) : relays;
    this.status$ = this.relays$.pipe(switchMap((relays) => {
      if (relays.length === 0)
        return of({});
      return merge(...relays.map((relay) => relay.status$)).pipe(scan((acc, status) => ({
        ...acc,
        [status.url]: status
      }), {}), startWith({}));
    }), shareReplay(1));
  }
  get controlled() {
    return this.relays$ instanceof BehaviorSubject === false;
  }
  has(relay) {
    if (this.controlled)
      throw new Error("This group was created with an observable, relays are not available");
    if (typeof relay === "string")
      return this.relays.some((r) => r.url === relay);
    return this.relays.includes(relay);
  }
  add(relay) {
    if (this.has(relay))
      return;
    this.relays$.next([...this.relays, relay]);
  }
  remove(relay) {
    if (!this.has(relay))
      return;
    this.relays$.next(this.relays.filter((r) => r !== relay));
  }
  internalSubscription(project) {
    const upstream = new WeakMap;
    const messages = this.relays$.pipe(reverseSwitchMap((relays) => {
      const observables = [];
      for (const relay of relays) {
        if (upstream.has(relay)) {
          observables.push(upstream.get(relay));
          continue;
        }
        const observable = project(relay).pipe(catchError((err) => of({ type: "ERROR", from: relay.url, error: err })));
        observables.push(observable);
        upstream.set(relay, observable);
      }
      return merge(...observables);
    }), share());
    return messages;
  }
  settledSubscription(mode, project, complete) {
    return new Observable((subscriber) => {
      const messages = new Subject;
      const relaySubscriptions = new Map;
      const states = new Map;
      let order = [];
      let settled = false;
      const finish = (kind, error) => {
        if (settled)
          return;
        settled = true;
        kind === "error" ? subscriber.error(error) : subscriber.complete();
      };
      const decide = () => {
        if (states.size === 0) {
          if (mode === "request")
            finish("complete");
          return;
        }
        const current = order.filter((url) => states.has(url));
        if (current.every((url) => states.get(url)?.status === "failed")) {
          finish("error", new RelayGroupError(current.map((url) => [url, states.get(url)?.error])));
          return;
        }
        if (mode === "request" && current.every((url) => {
          const status = states.get(url)?.status;
          return status === "eose" || status === "failed";
        }))
          finish("complete");
      };
      const completionSubscription = complete ? messages.pipe(complete, filter(Boolean), take(1)).subscribe({
        next: () => finish("complete"),
        error: (error) => finish("error", error)
      }) : Subscription.EMPTY;
      const membershipSubscription = this.relays$.subscribe({
        next: (relays) => {
          if (settled)
            return;
          const normalized = new Map;
          for (const relay of relays)
            normalized.set(normalizeURL(relay.url), relay);
          order = [...normalized.keys()];
          for (const url of [...states.keys()]) {
            const activeRelay = normalized.get(url);
            const existing = relaySubscriptions.get(url);
            if (!activeRelay || existing && existing.relay !== activeRelay) {
              states.delete(url);
              existing?.subscription.unsubscribe();
              relaySubscriptions.delete(url);
            }
          }
          for (const url of normalized.keys()) {
            if (states.has(url))
              continue;
            states.set(url, { status: "pending" });
          }
          for (const [url, relay] of normalized) {
            if (relaySubscriptions.has(url))
              continue;
            const relaySubscription = defer(() => project(relay)).subscribe({
              next: (message) => {
                if (settled || !states.has(url))
                  return;
                const status = message.type === "EVENT" ? "live" : message.type === "EOSE" ? mode === "request" ? "eose" : "live" : undefined;
                const changed = status !== undefined && states.get(url)?.status !== status;
                if (changed)
                  states.set(url, { status });
                subscriber.next(message);
                if (changed)
                  decide();
                if (!settled)
                  messages.next(message);
              },
              error: (error) => {
                if (settled || !states.has(url))
                  return;
                const message = { type: "ERROR", from: relay.url, error };
                states.set(url, { status: "failed", error });
                decide();
                if (!settled)
                  messages.next(message);
              }
            });
            relaySubscriptions.set(url, { relay, subscription: relaySubscription });
          }
          decide();
        },
        error: (error) => finish("error", error)
      });
      return () => {
        settled = true;
        membershipSubscription.unsubscribe();
        completionSubscription.unsubscribe();
        messages.complete();
        for (const { subscription } of relaySubscriptions.values())
          subscription.unsubscribe();
      };
    });
  }
  internalPublish(project) {
    const upstream = new WeakMap;
    return this.relays$.pipe(take(1), switchMap((relays) => {
      const observables = [];
      for (const relay of relays) {
        if (upstream.has(relay)) {
          observables.push(upstream.get(relay));
          continue;
        }
        const observable = project(relay).pipe(errorToPublishResponse(relay));
        observables.push(observable);
        upstream.set(relay, observable);
      }
      return merge(...observables);
    }), share());
  }
  req(filters, opts) {
    return this.internalSubscription((relay) => relay.req(filters, opts));
  }
  event(event) {
    return this.internalPublish((relay) => relay.event(event));
  }
  publish(event, opts) {
    return lastValueFrom(this.internalPublish((relay) => from(relay.publish(event, opts))).pipe(toArray(), defaultIfEmpty([])));
  }
  request(filters, opts) {
    const complete = opts?.complete ?? RelayGroup.completeAfterIdle();
    const firstResponseTimeout = opts?.firstResponseTimeout ?? 1e4;
    const gate = new AuthPhaseGate;
    return this.settledSubscription("request", (relay) => (typeof relay[RELAY_REQ_LIFECYCLE] === "function" ? relay[RELAY_REQ_LIFECYCLE](filters, { ...opts, reconnect: opts?.reconnect ?? relay.requestReconnect }, gate) : relay.req(filters, opts)).pipe(firstResponseTimeout === false ? identity : suspendableTimeout(firstResponseTimeout, gate, {
      firstWhen: (message) => message.type === "EVENT" || message.type === "EOSE",
      with: () => throwError(() => new RelayFirstResponseTimeoutError(relay.url))
    })), complete).pipe(authSuspendableLifetime(opts?.timeout ?? 30000, gate), filter((message) => message.type === "EVENT"), map((message) => message.event), opts?.eventStore === null ? identity : filterDuplicateEvents(opts?.eventStore ?? new EventMemory), share());
  }
  subscription(filters, opts) {
    return this.settledSubscription("subscription", (relay) => typeof relay[RELAY_REQ_LIFECYCLE] === "function" ? relay[RELAY_REQ_LIFECYCLE](filters, { ...opts, reconnect: opts?.reconnect ?? relay.subscriptionReconnect }) : relay.req(filters, opts)).pipe(filter((message) => message.type === "EVENT"), map((message) => message.event), opts?.eventStore === null ? identity : filterDuplicateEvents(opts?.eventStore ?? new EventMemory), share());
  }
  count(filters, id = nanoid(), opts) {
    const EMPTY_RETRACTION = Symbol("EMPTY_RETRACTION");
    const operation = new Observable((subscriber) => {
      const active = new Map;
      const outcomes = new Map;
      let order = [];
      let emitted = false;
      const snapshot = () => Object.fromEntries(order.filter((url) => outcomes.has(url)).map((url) => [url, outcomes.get(url)]));
      const finishIfSettled = () => {
        if (order.every((url) => outcomes.has(url))) {
          if (order.length === 0)
            subscriber.next(EMPTY_RETRACTION);
          subscriber.complete();
        }
      };
      const membership = this.relays$.subscribe({
        next: (relays) => {
          const latest = new Map;
          for (const relay of relays) {
            const url = normalizeURL(relay.url);
            latest.delete(url);
            latest.set(url, relay);
          }
          const nextOrder = [...latest.keys()];
          const changed = order.length !== nextOrder.length || nextOrder.some((url, index) => order[index] !== url || active.get(url)?.relay !== latest.get(url));
          for (const [url, entry] of active) {
            const relay = latest.get(url);
            if (!relay || relay !== entry.relay) {
              entry.sub.unsubscribe();
              active.delete(url);
              outcomes.delete(url);
            }
          }
          order = nextOrder;
          if (changed && emitted)
            subscriber.next(outcomes.size > 0 ? snapshot() : EMPTY_RETRACTION);
          if (order.length === 0)
            return finishIfSettled();
          for (const [url, relay] of latest) {
            if (active.has(url) || outcomes.has(url))
              continue;
            const token = Symbol(url);
            const entry = { relay, token, sub: Subscription.EMPTY };
            active.set(url, entry);
            const settle = (outcome) => {
              if (active.get(url)?.token !== token)
                return;
              outcomes.set(url, outcome);
              emitted = true;
              subscriber.next(snapshot());
              finishIfSettled();
            };
            entry.sub = defer(() => relay.count(filters, id, opts)).subscribe({
              next: (value) => settle({ ok: true, value }),
              error: (error) => settle({ ok: false, error })
            });
          }
          finishIfSettled();
        },
        error: (error) => subscriber.error(error),
        complete: () => finishIfSettled()
      });
      return () => {
        membership.unsubscribe();
        for (const entry of active.values())
          entry.sub.unsubscribe();
      };
    }).pipe(share({
      connector: () => new ReplaySubject(1),
      resetOnComplete: false,
      resetOnError: false,
      resetOnRefCountZero: true
    }));
    return operation.pipe(filter((value) => value !== EMPTY_RETRACTION));
  }
  sync(store, filter, direction, opts) {
    return new Observable((subscriber) => {
      const active = new Map;
      let processingMembership = false;
      const finishIfIdle = () => {
        if (!processingMembership && active.size === 0)
          subscriber.complete();
      };
      const membership = this.relays$.subscribe({
        next: (relays) => {
          if (subscriber.closed)
            return;
          processingMembership = true;
          const latest = new Map;
          for (const relay of relays)
            latest.set(normalizeURL(relay.url), relay);
          for (const [url, entry] of active) {
            if (latest.get(url) !== entry.relay) {
              entry.subscription.unsubscribe();
              active.delete(url);
            }
          }
          const additions = [];
          for (const [url, relay] of latest) {
            if (active.has(url))
              continue;
            const token = Symbol(url);
            active.set(url, { relay, token, subscription: Subscription.EMPTY });
            additions.push([url, relay, token]);
          }
          for (const [url, relay, token] of additions) {
            const subscription = defer(() => from(relay.getSupported())).pipe(switchMap((supported) => {
              if (!supported?.includes(77))
                throw new Error("Relay does not support NIP-77");
              return relay.sync(store, filter, direction, opts);
            }), catchError((error) => {
              const reason = RELAY_AUTH_ERROR_NAMES.has(error?.name) ? `an auth failure (${error.name})` : error?.message || "an unknown error";
              this.log(`Dropped relay ${relay.url} from group sync: ${reason}`, error);
              return of({ type: "relay-failed", from: url, error });
            })).subscribe({
              next: (message) => {
                if (active.get(url)?.token === token)
                  subscriber.next(message);
              },
              complete: () => {
                if (active.get(url)?.token !== token)
                  return;
                active.delete(url);
                finishIfIdle();
              }
            });
            if (active.get(url)?.token === token)
              active.get(url).subscription = subscription;
            else
              subscription.unsubscribe();
          }
          processingMembership = false;
          finishIfIdle();
        },
        error: (error) => subscriber.error(error),
        complete: finishIfIdle
      });
      return () => {
        membership.unsubscribe();
        for (const entry of active.values())
          entry.subscription.unsubscribe();
      };
    }).pipe(share());
  }
  static completeAfterFirstRelay(timeout = 5000) {
    return (source) => source.pipe(filter((m) => m.type === "EOSE")).pipe(take(1), switchMap(() => timer(timeout)), map(() => true));
  }
  static completeAfterIdle(opts) {
    const { grace = 3000, idle = 1500, cap = 15000, progress: progressTimeout = 5000 } = opts ?? {};
    return (source) => defer(() => {
      const seen = new Set;
      const traffic = source.pipe(share());
      const progress = traffic.pipe(filter((message) => {
        if (message.type !== "EVENT")
          return true;
        if (seen.has(message.event.id))
          return false;
        seen.add(message.event.id);
        return true;
      }), share());
      return progress.pipe(filter((m) => m.type === "EOSE"), take(1), switchMap(() => {
        const quiet = combineLatest([
          traffic.pipe(filter((m) => m.type === "EVENT"), startWith(null), switchMap(() => timer(idle).pipe(map(() => true), startWith(false)))),
          progress.pipe(filter((m) => m.type === "EVENT"), startWith(null), switchMap(() => timer(Math.max(idle, progressTimeout)).pipe(map(() => true), startWith(false))))
        ]).pipe(map(([idle, stalled]) => idle || stalled));
        return merge(combineLatest([timer(grace), quiet]).pipe(filter(([, isQuiet]) => isQuiet)), timer(cap));
      }), map(() => true));
    });
  }
  static completeOnAllEose() {
    return (source) => source.pipe(filter((message) => message.type === "OPEN" || message.type === "EOSE" || message.type === "ERROR"), scan((acc, message) => acc.set(message.from, message.type), new Map), map((all) => Array.from(all.values()).every((t) => t !== "OPEN")));
  }
  static completeOnAny(...conditions) {
    return connect((shared$) => merge(...conditions.map((condition) => shared$.pipe(condition))));
  }
  static completeOnAll(...conditions) {
    return connect((shared$) => combineLatest(conditions.map((condition) => shared$.pipe(condition))).pipe(map((all) => all.every((v) => !!v))));
  }
}
// node_modules/applesauce-relay/dist/pool.js
class RelayPool {
  relays$ = new BehaviorSubject(new Map);
  get relays() {
    return this.relays$.value;
  }
  status$;
  add$ = new Subject;
  remove$ = new Subject;
  added$ = this.add$.asObservable();
  removed$ = this.remove$.asObservable();
  liveness;
  options;
  constructor(options) {
    const { liveness, ...relayOptions } = options ?? {};
    this.options = options ? relayOptions : undefined;
    this.liveness = liveness ? Array.isArray(liveness) ? liveness : [liveness] : [];
    this.status$ = this.relays$.pipe(map((relayMap) => Array.from(relayMap.values())), combineLatestByValue((relay) => relay.status$), map((statuses) => Object.fromEntries(Array.from(statuses.values(), (status) => [status.url, status]))), shareReplay(1));
    for (const source of this.liveness)
      source.connectToPool?.(this);
  }
  filterRelays(relays) {
    for (const source of this.liveness)
      relays = source.filter(relays);
    return relays;
  }
  relay(url) {
    url = normalizeURL(url);
    let relay = this.relays.get(url);
    if (relay)
      return relay;
    relay = new Relay(url, this.options);
    this.relays.set(url, relay);
    this.relays$.next(this.relays);
    this.add$.next(relay);
    return relay;
  }
  group(relays) {
    const input = Array.isArray(relays) ? this.filterRelays(relays).map((url) => this.relay(url)) : relays.pipe(map((urls) => this.filterRelays(urls).map((url) => this.relay(url))));
    return new RelayGroup(input);
  }
  liveGroup(relays) {
    if (this.liveness.length === 0)
      return this.group(relays);
    const changes$ = merge(...this.liveness.map((source) => source.unhealthy$)).pipe(startWith(undefined));
    const input$ = isObservable(relays) ? relays : of(relays);
    return new RelayGroup(combineLatest([input$, changes$]).pipe(map(([urls]) => this.filterRelays(urls)), distinctUntilChanged((a, b) => a.length === b.length && a.every((url, i) => url === b[i])), map((urls) => urls.map((url) => this.relay(url)))));
  }
  remove(relay, close = true) {
    let instance;
    if (typeof relay === "string") {
      instance = this.relays.get(relay);
      if (!instance)
        return;
    } else if (Array.from(this.relays.values()).some((r) => r === relay)) {
      instance = relay;
    } else
      return;
    if (close)
      instance?.close();
    this.relays.delete(instance.url);
    this.relays$.next(this.relays);
    this.remove$.next(instance);
  }
  close() {
    for (const relay of [...this.relays.values()])
      this.remove(relay, true);
  }
  req(relays, filters, opts) {
    return this.liveGroup(relays).req(filters, opts);
  }
  event(relays, event) {
    return this.group(relays).event(event);
  }
  publish(relays, event, opts) {
    return this.group(relays).publish(event, opts);
  }
  request(relays, filters, opts) {
    return this.group(relays).request(filters, opts);
  }
  subscription(relays, filters, options) {
    return this.liveGroup(relays).subscription(filters, options);
  }
  subscriptionMap(relays, options) {
    const relays$ = isObservable(relays) ? relays : of(relays);
    return this.liveGroup(relays$.pipe(map((dir) => Object.keys(dir)))).subscription((relay) => {
      return relays$.pipe(map((dir) => dir[relay.url]), distinctUntilChanged(isFilterEqual));
    }, options);
  }
  outboxSubscription(outboxes, filter, options) {
    const filterMap = isObservable(outboxes) ? outboxes.pipe(map((outboxes) => createFilterMap(outboxes, filter))) : createFilterMap(outboxes, filter);
    return this.subscriptionMap(filterMap, options);
  }
  count(relays, filters, id, opts) {
    return this.group(relays).count(filters, id, opts);
  }
  sync(relays, store, filter, direction, opts) {
    return this.group(relays).sync(store, filter, direction, opts);
  }
}
// node_modules/idb/build/index.js
var instanceOfAny = (object, constructors) => constructors.some((c) => object instanceof c);
var idbProxyableTypes;
var cursorAdvanceMethods;
function getIdbProxyableTypes() {
  return idbProxyableTypes || (idbProxyableTypes = [
    IDBIndex,
    IDBObjectStore,
    IDBCursor,
    IDBDatabase,
    IDBTransaction
  ]);
}
function getCursorAdvanceMethods() {
  return cursorAdvanceMethods || (cursorAdvanceMethods = ["advance", "continue", "continuePrimaryKey"].map((method) => IDBCursor.prototype[method]));
}
var transactionDoneMap = new WeakMap;
var transformCache = new WeakMap;
var reverseTransformCache = new WeakMap;
function promisifyRequest(request) {
  const promise = new Promise((resolve, reject) => {
    const unlisten = () => {
      request.removeEventListener("success", success);
      request.removeEventListener("error", error);
    };
    const success = () => {
      resolve(wrap(request.result));
      unlisten();
    };
    const error = () => {
      reject(request.error);
      unlisten();
    };
    request.addEventListener("success", success);
    request.addEventListener("error", error);
  });
  reverseTransformCache.set(promise, request);
  return promise;
}
function cacheDonePromiseForTransaction(tx) {
  if (transactionDoneMap.has(tx))
    return;
  const done = new Promise((resolve, reject) => {
    const unlisten = () => {
      tx.removeEventListener("complete", complete);
      tx.removeEventListener("error", error);
      tx.removeEventListener("abort", error);
    };
    const complete = () => {
      resolve();
      unlisten();
    };
    const error = () => {
      reject(tx.error || new DOMException("AbortError", "AbortError"));
      unlisten();
    };
    tx.addEventListener("complete", complete);
    tx.addEventListener("error", error);
    tx.addEventListener("abort", error);
  });
  transactionDoneMap.set(tx, done);
}
var idbProxyTraps = {
  get(target, prop, receiver) {
    if (target instanceof IDBTransaction) {
      if (prop === "done")
        return transactionDoneMap.get(target);
      if (prop === "store") {
        return receiver.objectStoreNames[1] ? undefined : receiver.objectStore(receiver.objectStoreNames[0]);
      }
    }
    return wrap(target[prop]);
  },
  set(target, prop, value) {
    target[prop] = value;
    return true;
  },
  has(target, prop) {
    if (target instanceof IDBTransaction && (prop === "done" || prop === "store")) {
      return true;
    }
    return prop in target;
  }
};
function replaceTraps(callback) {
  idbProxyTraps = callback(idbProxyTraps);
}
function wrapFunction(func) {
  if (getCursorAdvanceMethods().includes(func)) {
    return function(...args) {
      func.apply(unwrap(this), args);
      return wrap(this.request);
    };
  }
  return function(...args) {
    return wrap(func.apply(unwrap(this), args));
  };
}
function transformCachableValue(value) {
  if (typeof value === "function")
    return wrapFunction(value);
  if (value instanceof IDBTransaction)
    cacheDonePromiseForTransaction(value);
  if (instanceOfAny(value, getIdbProxyableTypes()))
    return new Proxy(value, idbProxyTraps);
  return value;
}
function wrap(value) {
  if (value instanceof IDBRequest)
    return promisifyRequest(value);
  if (transformCache.has(value))
    return transformCache.get(value);
  const newValue = transformCachableValue(value);
  if (!Object.is(newValue, value)) {
    transformCache.set(value, newValue);
    reverseTransformCache.set(newValue, value);
  }
  return newValue;
}
var unwrap = (value) => reverseTransformCache.get(value);
function openDB(name, version, { blocked, upgrade, blocking, terminated } = {}) {
  const request = indexedDB.open(name, version);
  const openPromise = wrap(request);
  if (upgrade) {
    request.addEventListener("upgradeneeded", (event) => {
      upgrade(wrap(request.result), event.oldVersion, event.newVersion, wrap(request.transaction), event);
    });
  }
  if (blocked) {
    request.addEventListener("blocked", (event) => blocked(event.oldVersion, event.newVersion, event));
  }
  openPromise.then((db) => {
    if (terminated)
      db.addEventListener("close", () => terminated());
    if (blocking) {
      db.addEventListener("versionchange", (event) => blocking(event.oldVersion, event.newVersion, event));
    }
  }).catch(() => {});
  return openPromise;
}
var readMethods = ["get", "getKey", "getAll", "getAllKeys", "count"];
var writeMethods = ["put", "add", "delete", "clear"];
var cachedMethods = {};
function getMethod(target, prop) {
  if (!(target instanceof IDBDatabase && !(prop in target) && typeof prop === "string")) {
    return;
  }
  if (cachedMethods[prop])
    return cachedMethods[prop];
  const targetFuncName = prop.replace(/FromIndex$/, "");
  const useIndex = prop !== targetFuncName;
  const isWrite = writeMethods.includes(targetFuncName);
  if (!(targetFuncName in (useIndex ? IDBIndex : IDBObjectStore).prototype) || !(isWrite || readMethods.includes(targetFuncName))) {
    return;
  }
  const method = async function(storeName, ...args) {
    const tx = this.transaction(storeName, isWrite ? "readwrite" : "readonly");
    let target = tx.store;
    if (useIndex)
      target = target.index(args.shift());
    return (await Promise.all([
      target[targetFuncName](...args),
      isWrite && tx.done
    ]))[0];
  };
  return cachedMethods[prop] = method;
}
replaceTraps((oldTraps) => ({
  ...oldTraps,
  get: (target, prop, receiver) => getMethod(target, prop) || oldTraps.get(target, prop, receiver),
  has: (target, prop) => !!getMethod(target, prop) || oldTraps.has(target, prop)
}));
var advanceMethodProps = ["advance", "continue", "continuePrimaryKey"];
var methodMap = {};
var advanceResults = new WeakMap;
var ittrProxiedCursorToOriginalProxy = new WeakMap;
var cursorIteratorTraps = {
  get(target, prop) {
    if (!advanceMethodProps.includes(prop))
      return target[prop];
    let cachedFunc = methodMap[prop];
    if (!cachedFunc) {
      cachedFunc = methodMap[prop] = function(...args) {
        advanceResults.set(this, ittrProxiedCursorToOriginalProxy.get(this)[prop](...args));
      };
    }
    return cachedFunc;
  }
};
async function* iterate(...args) {
  let cursor = this;
  if (!(cursor instanceof IDBCursor)) {
    cursor = await cursor.openCursor(...args);
  }
  if (!cursor)
    return;
  cursor = cursor;
  const proxiedCursor = new Proxy(cursor, cursorIteratorTraps);
  ittrProxiedCursorToOriginalProxy.set(proxiedCursor, cursor);
  reverseTransformCache.set(proxiedCursor, unwrap(cursor));
  while (cursor) {
    yield proxiedCursor;
    cursor = await (advanceResults.get(proxiedCursor) || cursor.continue());
    advanceResults.delete(proxiedCursor);
  }
}
function isIteratorProp(target, prop) {
  return prop === Symbol.asyncIterator && instanceOfAny(target, [IDBIndex, IDBObjectStore, IDBCursor]) || prop === "iterate" && instanceOfAny(target, [IDBIndex, IDBObjectStore]);
}
replaceTraps((oldTraps) => ({
  ...oldTraps,
  get(target, prop, receiver) {
    if (isIteratorProp(target, prop))
      return iterate;
    return oldTraps.get(target, prop, receiver);
  },
  has(target, prop) {
    return isIteratorProp(target, prop) || oldTraps.has(target, prop);
  }
}));

// node_modules/nostr-idb/dist/database/database.js
init_nostr();
init_common();
var NOSTR_IDB_NAME = "nostr-idb";
var NOSTR_IDB_VERSION = 3;
async function openDB2(name = NOSTR_IDB_NAME, callbacks) {
  return await openDB(name, NOSTR_IDB_VERSION, {
    ...callbacks,
    async upgrade(db, oldVersion, newVersion, transaction, event) {
      if (oldVersion === 0) {
        const events = db.createObjectStore("events");
        events.createIndex("id", "event.id", { unique: true });
        events.createIndex("pubkey", "event.pubkey");
        events.createIndex("kind", "event.kind");
        events.createIndex("created_at", "event.created_at");
        events.createIndex("tags", "tags", { multiEntry: true });
        const used = db.createObjectStore("used", { keyPath: "uid" });
        used.createIndex("date", "date");
      }
      if (oldVersion === 1) {
        db.deleteObjectStore("events");
        db.deleteObjectStore("used");
        db.deleteObjectStore("seen");
      }
      if (oldVersion <= 2)
        await migrateReplaceableEventUIDs(transaction);
      if (callbacks?.upgrade)
        callbacks.upgrade(db, oldVersion, newVersion, transaction, event);
    }
  });
}
async function migrateReplaceableEventUIDs(transaction) {
  const objectStore = transaction.objectStore("events");
  let cursor = await objectStore.openCursor();
  const eventsToMigrate = [];
  while (cursor) {
    const oldKey = cursor.primaryKey;
    const record = cursor.value;
    const event = record.event;
    if (isReplaceableKind2(event.kind) || isAddressableKind2(event.kind)) {
      const newKey = getEventUID2(event);
      if (oldKey !== newKey) {
        eventsToMigrate.push({ oldKey, newKey, value: record });
      }
    }
    cursor = await cursor.continue();
  }
  for (const { oldKey, newKey, value } of eventsToMigrate) {
    await objectStore.delete(oldKey);
    await objectStore.put(value, newKey);
  }
}

// node_modules/nostr-idb/dist/database/index.js
init_query_filter();

// node_modules/nostr-idb/dist/database/query-misc.js
function countEvents(db) {
  return db.transaction("events", "readonly").store.count();
}
// node_modules/nostr-idb/dist/database/insert.js
init_nostr();
init_common();
async function addEvents(db, events) {
  events = events.filter((event) => validateEvent2(event));
  const replaceableEvents = events.filter((e) => isReplaceableKind2(e.kind) || isAddressableKind2(e.kind));
  const existingEvents = {};
  if (replaceableEvents.length > 0) {
    const readTransaction = db.transaction("events", "readonly");
    const promises = replaceableEvents.map((e) => {
      const uid = getEventUID2(e);
      return readTransaction.store.get(uid).then((r) => r && (existingEvents[uid] = r.event.created_at));
    });
    readTransaction.commit();
    await Promise.all(promises);
  }
  const writeTransaction = db.transaction("events", "readwrite");
  for (const event of events) {
    const uid = getEventUID2(event);
    if (!existingEvents[uid] || event.created_at > existingEvents[uid]) {
      writeTransaction.objectStore("events").put({
        event,
        tags: getEventTags(event)
      }, uid);
    }
  }
  await writeTransaction.commit();
}
async function updateUsed(db, uids) {
  const trans = db.transaction("used", "readwrite");
  const nowUnix = Math.floor(new Date().valueOf() / 1000);
  for (const uid of uids) {
    trans.objectStore("used").put({
      uid,
      date: nowUnix
    });
  }
  await trans.commit();
}
// node_modules/nostr-idb/dist/debug.js
var debug = __toESM(require_browser(), 1);
var logger3 = debug.default("nostr-idb");

// node_modules/nostr-idb/dist/database/prune.js
var log3 = logger3.extend("prune");
async function pruneLastUsed(db, maxEvents, skip) {
  const count = await countEvents(db);
  if (count <= maxEvents)
    return [];
  const diff = count - maxEvents;
  if (diff <= 0)
    return [];
  log3(`Pruning database to ${maxEvents}`);
  const used = (await db.getAll("used")).sort((a, b) => a.date - b.date);
  const uidsToDelete = [];
  let i = diff;
  for (const entry of used) {
    if (i <= 0)
      break;
    const uid = entry.uid;
    if (skip) {
      const row = await db.get("events", uid);
      if (row && skip(row.event))
        continue;
    }
    uidsToDelete.push(uid);
    i--;
  }
  if (uidsToDelete.length === 0)
    return [];
  const eventsTransaction = db.transaction("events", "readwrite");
  const usedTransaction = db.transaction("used", "readwrite");
  const promises = [];
  for (const uid of uidsToDelete) {
    promises.push(eventsTransaction.store.delete(uid));
    promises.push(usedTransaction.store.delete(uid));
  }
  eventsTransaction.commit();
  usedTransaction.commit();
  await Promise.all([
    ...promises,
    eventsTransaction.done,
    usedTransaction.done
  ]);
  log3(`Removed ${uidsToDelete.length} old events`);
  return uidsToDelete;
}

// node_modules/nostr-idb/dist/database/index.js
init_common();

// node_modules/nostr-idb/dist/database/delete.js
init_nostr();
init_query_filter();
async function deleteEvent(db, eventId, indexCache) {
  const transaction = db.transaction("events", "readwrite");
  const objectStore = transaction.objectStore("events");
  const existingEvent = await objectStore.get(eventId);
  if (!existingEvent) {
    await transaction.commit();
    return false;
  }
  await objectStore.delete(eventId);
  await transaction.commit();
  if (indexCache) {
    const event = existingEvent.event;
    indexCache.removeEvent(event);
  }
  return true;
}
async function deleteReplaceable(db, pubkey, kind, identifier, indexCache) {
  if (!isReplaceableKind2(kind) && !isAddressableKind2(kind)) {
    throw new Error(`Kind ${kind} is not replaceable`);
  }
  const uid = `${kind}:${pubkey}:${identifier ?? ""}`;
  return await deleteEvent(db, uid, indexCache);
}
async function deleteByFilters(db, filters, indexCache) {
  const eventIds = await getIdsForFilters(db, filters, indexCache);
  return await deleteEventsByIds(db, Array.from(eventIds), indexCache);
}
async function deleteEventsByIds(db, eventIds, indexCache) {
  if (eventIds.length === 0)
    return 0;
  const transaction = db.transaction("events", "readwrite");
  const objectStore = transaction.objectStore("events");
  let deletedCount = 0;
  const eventsToDelete = [];
  for (const eventId of eventIds) {
    const eventData = await objectStore.get(eventId);
    if (eventData) {
      eventsToDelete.push(eventData.event);
      await objectStore.delete(eventId);
      deletedCount++;
    }
  }
  await transaction.commit();
  if (indexCache && eventsToDelete.length > 0) {
    for (const event of eventsToDelete) {
      indexCache.removeEvent(event);
    }
  }
  return deletedCount;
}
async function deleteAllEvents(db, indexCache) {
  const transaction = db.transaction("events", "readwrite");
  await transaction.objectStore("events").clear();
  await transaction.commit();
  if (indexCache) {
    indexCache.clear();
  }
}
// node_modules/nostr-idb/dist/cache/write-queue.js
init_nostr();
var log4 = logger3.extend("WriteQueue");

class WriteQueue {
  db;
  queuedIds = new Set;
  eventQueue = [];
  lastUsedQueue = new Set;
  processEvents = null;
  constructor(db) {
    this.db = db;
  }
  addEvent(event) {
    const uid = getEventUID2(event);
    if (this.queuedIds.has(uid))
      return;
    this.eventQueue.push(event);
    this.queuedIds.add(uid);
    this.touch(event);
  }
  addEvents(events) {
    const arr = events.filter((e) => !this.queuedIds.has(getEventUID2(e)));
    if (arr.length === 0)
      return;
    this.eventQueue.push(...arr);
    for (const event of arr)
      this.queuedIds.add(getEventUID2(event));
    this.touch(arr);
  }
  touch(event) {
    if (Array.isArray(event)) {
      for (const e of event)
        this.lastUsedQueue.add(getEventUID2(e));
    } else {
      this.lastUsedQueue.add(getEventUID2(event));
    }
  }
  matchPending(filters) {
    return this.eventQueue.filter((e) => matchFilters(filters, e));
  }
  async flush(count = 1000) {
    if (this.eventQueue.length > 0) {
      let events = [];
      for (let i = 0;i < count; i++) {
        const event = this.eventQueue.shift();
        if (!event)
          break;
        events.push(event);
        this.queuedIds.delete(getEventUID2(event));
      }
      if (this.processEvents) {
        events = await this.processEvents(events) || events;
      }
      await addEvents(this.db, events);
      log4(`Wrote ${events.length} to database`);
      if (this.eventQueue.length > 0)
        log4(`${this.eventQueue.length} left`);
    }
    if (this.lastUsedQueue.size > 0) {
      await updateUsed(this.db, this.lastUsedQueue);
      this.lastUsedQueue.clear();
    }
  }
  clear() {
    this.eventQueue = [];
  }
}
// node_modules/nostr-idb/dist/cache/index-cache.js
init_common();
var log5 = logger3.extend("cache:indexes");

class Index extends Set {
  type;
  key;
  constructor(values, type, key) {
    super(values);
    this.type = type;
    this.key = key;
  }
}

class IndexCache {
  kinds = new Map;
  pubkeys = new Map;
  tags = new Map;
  get count() {
    return this.kinds.size + this.pubkeys.size + this.tags.size;
  }
  max = 1000;
  lastUsed = [];
  useIndex(index) {
    const i = this.lastUsed.indexOf(index);
    if (i !== -1)
      this.lastUsed.splice(i, i + 1);
    this.lastUsed.push(index);
  }
  getKindIndex(kind) {
    const index = this.kinds.get(kind);
    if (index)
      this.useIndex(index);
    return index;
  }
  setKindIndex(kind, uids) {
    const index = new Index(uids, "kind", kind);
    this.kinds.set(kind, index);
    this.useIndex(index);
    this.pruneIndexes();
  }
  getPubkeyIndex(pubkey) {
    const index = this.pubkeys.get(pubkey);
    if (index)
      this.useIndex(index);
    return index;
  }
  setPubkeyIndex(pubkey, uids) {
    const index = new Index(uids, "pubkey", pubkey);
    this.pubkeys.set(pubkey, index);
    this.useIndex(index);
    this.pruneIndexes();
  }
  getTagIndex(tagAndValue) {
    const index = this.tags.get(tagAndValue);
    if (index)
      this.useIndex(index);
    return index;
  }
  setTagIndex(tagAndValue, uids) {
    const index = new Index(uids, "tag", tagAndValue);
    this.tags.set(tagAndValue, index);
    this.useIndex(index);
    this.pruneIndexes();
  }
  addEventToIndexes(event) {
    const uid = getEventUID2(event);
    this.getKindIndex(event.kind)?.add(uid);
    this.getPubkeyIndex(event.pubkey)?.add(uid);
    const tags = getEventTags(event);
    for (const tag of tags) {
      this.getTagIndex(tag)?.add(uid);
    }
  }
  removeEvent(event) {
    const uid = getEventUID2(event);
    this.getKindIndex(event.kind)?.delete(uid);
    this.getPubkeyIndex(event.pubkey)?.delete(uid);
    const tags = getEventTags(event);
    for (const tag of tags) {
      this.getTagIndex(tag)?.delete(uid);
    }
  }
  clear() {
    this.kinds.clear();
    this.pubkeys.clear();
    this.tags.clear();
    this.lastUsed = [];
  }
  pruneIndexes() {
    while (this.lastUsed.length > 0 && this.lastUsed.length > this.max) {
      const index = this.lastUsed.shift();
      if (!index)
        return;
      log5(`Forgetting ${index.type}:${index.key}`);
      switch (index.type) {
        case "kind":
          this.kinds.delete(index.key);
          break;
        case "pubkey":
          this.pubkeys.delete(index.key);
          break;
        case "tag":
          this.tags.delete(index.key);
          break;
      }
    }
  }
}
// node_modules/nostr-idb/dist/nostrdb/nostrdb.js
init_nostr();
init_nostr();
init_common();
init_query_filter();

// node_modules/nostr-idb/dist/lib/nanoid.js
var nanoid2 = (size = 21) => crypto.getRandomValues(new Uint8Array(size)).reduce((id, byte) => {
  byte &= 63;
  if (byte < 36) {
    id += byte.toString(36);
  } else if (byte < 62) {
    id += (byte - 26).toString(36).toUpperCase();
  } else if (byte > 62) {
    id += "-";
  } else {
    id += "_";
  }
  return id;
}, "");

// node_modules/nostr-idb/dist/nostrdb/nostrdb.js
init_utils();
var defaultOptions = {
  batchWrite: 1000,
  writeInterval: 100,
  cacheIndexes: 1000,
  pruneInterval: 1000 * 60,
  maxEvents: 1e4,
  maxMemoryEvents: 1e4
};
var log6 = logger3.extend("nostridb");

class NostrIDB {
  options;
  running = false;
  writeInterval;
  pruneInterval;
  pruning = false;
  eventMap = new Map;
  writeQueue = null;
  indexCache;
  db = null;
  baseEoseTimeout = 4400;
  subscriptions = new Map;
  constructor(db, opts = {}) {
    this.options = {
      ...defaultOptions,
      ...opts,
      maxMemoryEvents: opts.maxMemoryEvents ?? opts.maxEvents ?? defaultOptions.maxMemoryEvents
    };
    if (!Number.isInteger(this.options.maxMemoryEvents) || this.options.maxMemoryEvents < 0)
      throw new Error("maxMemoryEvents must be a non-negative integer");
    if (db) {
      this.db = db;
      this.writeQueue = new WriteQueue(db);
    }
    this.indexCache = new IndexCache;
    this.indexCache.max = this.options.cacheIndexes;
    this.start();
  }
  async getDb() {
    if (this.db)
      return this.db;
    this.db = await openDB2();
    return this.db;
  }
  async getWriteQueue() {
    if (this.writeQueue)
      return this.writeQueue;
    const db = await this.getDb();
    this.writeQueue = new WriteQueue(db);
    return this.writeQueue;
  }
  async flush() {
    const queue = await this.getWriteQueue();
    await queue.flush();
    this.writeInterval = setTimeout(this.flush.bind(this), this.options.writeInterval);
  }
  async start() {
    if (this.running)
      return;
    log6("Starting");
    this.running = true;
    const db = await this.getDb();
    await this.flush();
    this.pruneInterval = setInterval(() => {
      if (this.pruning)
        return;
      this.pruning = true;
      pruneLastUsed(db, this.options.maxEvents).then((uids) => {
        if (uids.length === 0)
          return;
        for (const uid of uids)
          this.eventMap.delete(uid);
        this.indexCache.clear();
      }).catch((error) => log6("pruning failed", error)).finally(() => {
        this.pruning = false;
      });
    }, this.options.pruneInterval);
  }
  async stop() {
    if (!this.running)
      return;
    if (this.writeInterval) {
      clearTimeout(this.writeInterval);
      this.writeInterval = undefined;
    }
    if (this.pruneInterval) {
      clearInterval(this.pruneInterval);
      this.pruneInterval = undefined;
    }
    this.running = false;
    log6("Stopped");
  }
  async add(event) {
    if (!isEphemeralKind2(event.kind)) {
      const queue = await this.getWriteQueue();
      queue.addEvent(event);
      this.indexCache.addEventToIndexes(event);
    }
    const uid = getEventUID2(event);
    if (!this.eventMap.has(uid)) {
      if (!isEphemeralKind2(event.kind))
        this.addToEventMaps([event]);
      for (const [_id, sub] of this.subscriptions) {
        if (sub.event && matchFilters(sub.filters, event))
          sub.event(event);
      }
    }
    return true;
  }
  async event(id) {
    const db = await this.getDb();
    const result = await db.get("events", id);
    return result?.event;
  }
  async replaceable(kind, author, identifier) {
    return this.event([kind, author, identifier ?? ""].join(":"));
  }
  async count(filters) {
    const f = Array.isArray(filters) ? filters : [filters];
    const db = await this.getDb();
    return await countEventsForFilters(db, f);
  }
  async query(filters) {
    const f = Array.isArray(filters) ? filters : [filters];
    const db = await this.getDb();
    const queue = await this.getWriteQueue();
    const eventsFromQueue = queue.matchPending(f);
    const filterEvents = await getEventsForFilters(db, eventsFromQueue.length ? f.map(({ limit, ...filter }) => filter) : f, this.indexCache, this.eventMap);
    this.addToEventMaps(filterEvents);
    const idsFromQueue = new Set(eventsFromQueue.map((e) => getEventUID2(e)));
    const events = eventsFromQueue.length > 0 ? [
      ...filterEvents.filter((e) => !idsFromQueue.has(getEventUID2(e))),
      ...eventsFromQueue
    ] : filterEvents;
    return selectEventsForFilters(events, f);
  }
  async* subscribe(filters) {
    const f = Array.isArray(filters) ? filters : [filters];
    const queue = [];
    const seenUids = new Set;
    let notify = null;
    let done = false;
    const sub = this.subscribeInternal(f, {
      event: (event) => {
        const uid = getEventUID2(event);
        if (seenUids.has(uid))
          return;
        seenUids.add(uid);
        queue.push(event);
        if (notify) {
          const fn = notify;
          notify = null;
          fn();
        }
      },
      complete: () => {
        done = true;
        if (notify) {
          const fn = notify;
          notify = null;
          fn();
        }
      }
    });
    try {
      while (true) {
        while (queue.length > 0) {
          yield queue.shift();
        }
        if (done)
          break;
        await new Promise((resolve) => {
          notify = resolve;
        });
      }
    } finally {
      sub.close();
    }
  }
  async supports() {
    return [];
  }
  async deleteEvent(eventId) {
    const db = await this.getDb();
    const deleted = await deleteEvent(db, eventId, this.indexCache);
    this.eventMap.delete(eventId);
    return deleted;
  }
  async deleteReplaceable(pubkey, kind, identifier) {
    const db = await this.getDb();
    const deleted = await deleteReplaceable(db, pubkey, kind, identifier, this.indexCache);
    if (deleted) {
      const uid = `${kind}:${pubkey}:${identifier ?? ""}`;
      this.eventMap.delete(uid);
    }
    return deleted;
  }
  async deleteByFilters(filters) {
    const f = Array.isArray(filters) ? filters : [filters];
    const db = await this.getDb();
    const eventIds = await this.getEventIdsForFilters(f);
    const deletedCount = await deleteByFilters(db, f, this.indexCache);
    if (deletedCount > 0) {
      for (const eventId of eventIds) {
        this.eventMap.delete(eventId);
      }
    }
    return deletedCount;
  }
  async deleteAllEvents() {
    const db = await this.getDb();
    await deleteAllEvents(db, this.indexCache);
    this.eventMap.clear();
  }
  async getEventIdsForFilters(filters) {
    const db = await this.getDb();
    await Promise.resolve().then(() => init_query_filter());
    const eventIds = await getIdsForFilters(db, filters, this.indexCache);
    return Array.from(eventIds);
  }
  addToEventMaps(events) {
    for (const event of events) {
      const uid = getEventUID2(event);
      this.eventMap.delete(uid);
      this.eventMap.set(uid, event);
      while (this.eventMap.size > this.options.maxMemoryEvents) {
        this.eventMap.delete(this.eventMap.keys().next().value);
      }
    }
  }
  subscribeInternal(filters, options) {
    const id = nanoid2();
    const sub = {
      id,
      filters,
      closed: false,
      close: () => this.unsubscribe(id),
      ...options
    };
    this.subscriptions.set(id, sub);
    this.executeSubscription(sub);
    return sub;
  }
  async executeSubscription(sub) {
    const start = new Date().valueOf();
    log6(`Running ${sub.id}`, sub.filters);
    const queue = await this.getWriteQueue();
    const eventsFromQueue = queue.matchPending(sub.filters);
    return new Promise(async (res) => {
      const db = await this.getDb();
      const timeout = setTimeout(() => {
        if (sub.eose && !sub.closed)
          sub.eose();
        res();
      }, this.baseEoseTimeout);
      getEventsForFilters(db, eventsFromQueue.length ? sub.filters.map(({ limit, ...filter }) => filter) : sub.filters, this.indexCache, this.eventMap).then((filterEvents) => {
        clearTimeout(timeout);
        this.addToEventMaps(filterEvents);
        if (sub.event && !sub.closed) {
          const idsFromQueue = new Set(eventsFromQueue.map((e) => getEventUID2(e)));
          const events = eventsFromQueue.length > 0 ? [
            ...filterEvents.filter((e) => !idsFromQueue.has(getEventUID2(e))),
            ...eventsFromQueue
          ] : filterEvents;
          for (const event of selectEventsForFilters(events, sub.filters)) {
            try {
              sub.event(event);
            } catch (error) {
              log6(`event handler failed with error`, error);
            }
          }
          const delta = new Date().valueOf() - start;
          log6(`Finished ${sub.id} took ${delta}ms and got ${events.length} events`);
        }
        if (sub.eose && !sub.closed)
          sub.eose();
        res();
      });
    });
  }
  unsubscribe(id) {
    const subscription = this.subscriptions.get(id);
    if (subscription) {
      log6(`Closing ${id}`);
      subscription.closed = true;
      subscription.complete?.();
      this.subscriptions.delete(id);
    }
  }
}
// node_modules/marked/lib/marked.esm.js
function v() {
  return { async: false, breaks: false, extensions: null, gfm: true, hooks: null, pedantic: false, renderer: null, silent: false, tokenizer: null, walkTokens: null };
}
var y = v();
function ee(a) {
  y = a;
}
var B = { exec: () => null };
function I(a) {
  let e = [];
  return (t) => {
    let n = Math.max(0, Math.min(3, t - 1)), s = e[n];
    return s || (s = a(n), e[n] = s), s;
  };
}
function c(a, e = "") {
  let t = typeof a == "string" ? a : a.source, n = { replace: (s, r) => {
    let o = typeof r == "string" ? r : r.source;
    return o = o.replace(T.caret, "$1"), t = t.replace(s, o), n;
  }, getRegex: () => new RegExp(t, e) };
  return n;
}
var Me = ((a = "") => {
  try {
    return !!new RegExp("(?<=1)(?<!1)" + a);
  } catch {
    return false;
  }
})();
var T = { codeRemoveIndent: /^(?: {0,3}\t| {1,4})/gm, outputLinkReplace: /\\([\[\]])/g, indentCodeCompensation: /^(\s+)(?:```)/, beginningSpace: /^\s+/, endingHash: /#$/, startingSpaceChar: /^ /, endingSpaceChar: / $/, endingSpaceTabChar: /[ \t]$/, nonSpaceChar: /[^ ]/, newLineCharGlobal: /\n/g, tabCharGlobal: /\t/g, leadingSpaceTab: /^[ \t]+/, multipleSpaceGlobal: /\s+/g, blankLine: /^[ \t]*$/, doubleBlankLine: /\n[ \t]*\n[ \t]*$/, blockquoteStart: /^ {0,3}>/, blockquoteSetextReplace: /\n {0,3}((?:=+|-+) *)(?=\n|$)/g, blockquoteSetextReplace2: /^ {0,3}>[ \t]?/gm, blockquoteMarkerWhitespace: /^( {0,3}>)([ \t]+)/gm, listReplaceNesting: /^ {1,4}(?=( {4})*[^ ])/g, listIsTask: /^\[[ xX]\] +\S/, listReplaceTask: /^\[[ xX]\] +/, listTaskCheckbox: /\[[ xX]\]/, anyLine: /\n.*\n/, hrefBrackets: /^<(.*)>$/, tableDelimiter: /[:|]/, tableAlignChars: /^\||\| *$/g, tableRowBlankLine: /\n[ \t]*$/, tableAlignRight: /^ *-+: *$/, tableAlignCenter: /^ *:-+: *$/, tableAlignLeft: /^ *:-+ *$/, startATag: /^<a /i, endATag: /^<\/a>/i, startPreScriptTag: /^<(pre|code|kbd|script)(\s|>)/i, endPreScriptTag: /^<\/(pre|code|kbd|script)(\s|>)/i, startAngleBracket: /^</, endAngleBracket: />$/, pedanticHrefTitle: /^([^'"]*[^\s])\s+(['"])(.*)\2/, unicodeAlphaNumeric: /[\p{L}\p{N}]/u, numericCharacterReference: /&#(?:(\d{1,7})|[Xx]([A-Fa-f0-9]{1,6}));/, numericCharacterReferenceOrAmpersand: /&#(?:(\d{1,7})|[Xx]([A-Fa-f0-9]{1,6}));|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g, escapeTest: /[&<>"']/, escapeReplace: /[&<>"']/g, escapeTestNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/, escapeReplaceNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g, caret: /(^|[^\[])\^/g, percentDecode: /%25/g, findPipe: /\|/g, splitPipe: / \|/, slashPipe: /\\\|/g, carriageReturn: /\r\n|\r/g, spaceLine: /^ +$/gm, notSpaceStart: /^\S*/, endingNewline: /\n$/, listItemRegex: (a) => new RegExp(`^( {0,3}${a})((?:[	 ][^\\n]*)?(?:\\n|$))`), nextBulletRegex: I((a) => new RegExp(`^ {0,${a}}(?:[*+-]|\\d{1,9}[.)])((?:[ 	][^\\n]*)?(?:\\n|$))`)), hrRegex: I((a) => new RegExp(`^ {0,${a}}((?:-[ 	]*){3,}|(?:_[ 	]*){3,}|(?:\\*[ 	]*){3,})(?:\\n+|$)`)), fencesBeginRegex: I((a) => new RegExp(`^ {0,${a}}(?:\`\`\`|~~~)`)), headingBeginRegex: I((a) => new RegExp(`^ {0,${a}}#{1,6}(?:\\s|$)`)), pedanticHeadingBeginRegex: I((a) => new RegExp(`^ {0,${a}}#`)), htmlBeginRegex: I((a) => new RegExp(`^ {0,${a}}(?:</?(?:${K})(?: +|$|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)`, "i")), blockquoteBeginRegex: I((a) => new RegExp(`^ {0,${a}}>`)) };
var Ce = /^(?:[ \t]*(?:\n|$))+/;
var Ee = /^((?: {4}| {0,3}\t)[^\n]+(?:\n(?:[ \t]*(?:\n|$))*)?)+/;
var Ie = /^ {0,3}(`{3,}(?=[^`\n]*(?:\n|$))|~{3,})([^\n]*)(?:\n|$)(?:|([\s\S]*?)(?:\n|$))(?: {0,3}\1[~`]* *(?=\n|$)|$)/;
var U = /^ {0,3}((?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/;
var Be = /^ {0,3}(#{1,6})(?=\s|$)(.*)(?:\n+|$)/;
var ne = / {0,3}(?:[*+-]|\d{1,9}[.)])/;
var me = /^(?!bull |blockCode|fences|blockquote|heading|html|table)((?:.|\n(?!\s*?\n|bull |fences|blockquote|heading|hr|html|table))+?)\n {0,3}(=+|-+) *(?:\n+|$)/;
var xe = c(me).replace(/bull/g, ne).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, / {0,3}#{1,6}(?:\s|$)/).replace(/hr/g, / {0,3}(?:(?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/).replace(/html/g, / {0,3}<[^\n>]+>\n/).replace(/\|table/g, "").getRegex();
var De = c(me).replace(/bull/g, ne).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, / {0,3}#{1,6}(?:\s|$)/).replace(/hr/g, / {0,3}(?:(?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/).replace(/html/g, / {0,3}<[^\n>]+>\n/).replace(/table/g, / {0,3}\|?(?:[:\- ]*\|)+[\:\- ]*\n/).getRegex();
var re = /^([^\n]+(?:\n(?!hr|heading|lheading|blockquote|fences|list|html|table|[ \t]+\n)[^\n]+)*)/;
var qe = /^[^\n]+/;
var se = /(?!\s*\])(?:\\[\s\S]|[^\[\]\\])+/;
var Ze = c(/^ {0,3}\[(label)\]: *(?:\n[ \t]*)?([^<\s][^\s]*|<.*?>)(?:(?: +(?:\n[ \t]*)?| *\n[ \t]*)(title))? *(?:\n+|$)/).replace("label", se).replace("title", /(?:"(?:\\"?|[^"\\])*"|'[^'\n]*(?:\n[^'\n]+)*\n?'|\([^()]*\))/).getRegex();
var ve = c(/^(bull)([ \t][^\n]*?)?(?:\n|$)/).replace(/bull/g, ne).getRegex();
var K = "address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|meta|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul";
var ie = /<!--(?:-?>|[\s\S]*?(?:-->|$))/;
var He = c("^ {0,3}(?:<(script|pre|style|textarea)[\\s>][\\s\\S]*?(?:</\\1>[^\\n]*\\n*|$)|comment[^\\n]*(\\n+|$)|<\\?[\\s\\S]*?(?:\\?>[^\\n]*\\n*|$)|<![A-Z][\\s\\S]*?(?:>[^\\n]*\\n*|$)|<!\\[CDATA\\[[\\s\\S]*?(?:\\]\\]>[^\\n]*\\n*|$)|</?(tag)(?:[ \\t]+|\\n|/?>|$)[\\s\\S]*?(?:(?:\\n[ \t]*)+\\n|$)|<(?!(?:script|pre|style|textarea)(?![a-z0-9-]))([a-z][a-z0-9-]*)(?:attribute)*? */?>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ \t]*)+\\n|$)|</[a-z][a-z0-9-]*\\s*>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ \t]*)+\\n|$))", "i").replace("comment", ie).replace("tag", K).replace("attribute", / +[a-zA-Z:_][\w.:-]*(?: *= *"[^"\n]*"| *= *'[^'\n]*'| *= *[^\s"'=<>`]+)?/).getRegex();
var be = (a) => c(re).replace("hr", U).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("|lheading", "").replace("|table", "").replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", a).replace("html", " {0,3}(?:</?(?:tag)(?: +|\\n|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)").replace("tag", K).getRegex();
var Ge = be(/ {0,3}(?:[*+-]|1[.)])[ \t]+[^ \t\n]/);
var Ne = be(/ {0,3}(?:[*+-]|\d{1,9}[.)])(?:[ \t]|\n|$)/);
var Qe = c(/^( {0,3}> ?(?:(?![ \t]*(?:\n|$))(paragraph)|[^\n]*)(?:\n|$))+/).replace("paragraph", Ne).getRegex();
var oe = { blockquote: Qe, code: Ee, def: Ze, fences: Ie, heading: Be, hr: U, html: He, lheading: xe, list: ve, newline: Ce, paragraph: Ge, table: B, text: qe };
var ke = c("^ *([^\\n ].*)\\n {0,3}((?:\\| *)?:?-+:? *(?:\\| *:?-+:? *)*(?:\\| *)?)(?:\\n((?:(?! *\\n|hr|heading|blockquote|code|fences|list|html).*(?:\\n|$))*)\\n*|$)").replace("hr", U).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("blockquote", " {0,3}>").replace("code", "(?: {4}| {0,3}\t)[^\\n]").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", " {0,3}(?:[*+-]|1[.)])[ \\t]").replace("html", " {0,3}(?:</?(?:tag)(?: +|\\n|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)").replace("tag", K).getRegex();
var je = { ...oe, lheading: De, table: ke, paragraph: c(re).replace("hr", U).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("|lheading", "").replace("table", ke).replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", " {0,3}(?:[*+-]|1[.)])[ \\t]+[^ \\t\\n]").replace("html", " {0,3}(?:</?(?:tag)(?: +|\\n|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)").replace("tag", K).getRegex() };
var Fe = { ...oe, html: c(`^ *(?:comment *(?:\\n|\\s*$)|<(tag)[\\s\\S]+?</\\1> *(?:\\n{2,}|\\s*$)|<tag(?:"[^"]*"|'[^']*'|\\s[^'"/>\\s]*)*?/?> *(?:\\n{2,}|\\s*$))`).replace("comment", ie).replace(/tag/g, "(?!(?:a|em|strong|small|s|cite|q|dfn|abbr|data|time|code|var|samp|kbd|sub|sup|i|b|u|mark|ruby|rt|rp|bdi|bdo|span|br|wbr|ins|del|img)\\b)\\w+(?!:|[^\\w\\s@]*@)\\b").getRegex(), def: /^ *\[([^\]]+)\]: *<?([^\s>]+)>?(?: +(["(][^\n]+[")]))? *(?:\n+|$)/, heading: /^(#{1,6})(.*)(?:\n+|$)/, fences: B, lheading: /^(.+?)\n {0,3}(=+|-+) *(?:\n+|$)/, paragraph: c(re).replace("hr", U).replace("heading", ` *#{1,6} *[^
]`).replace("lheading", xe).replace("|table", "").replace("blockquote", " {0,3}>").replace("|fences", "").replace("|list", "").replace("|html", "").replace("|tag", "").getRegex() };
var Ue = /^\\([!"#$%&'()*+,\-./:;<=>?@\[\]\\^_`{|}~])/;
var Ke = /^(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/;
var Re = /^( {2,}|\\)\n(?!\s*$)[ \t]*/;
var We = /^(`+|[^`])(?:(?= {2,}\n)|[\s\S]*?(?:(?=[\\<!\[`*_]|\b_|$)|[^ ](?= {2,}\n)))/;
var $ = /[\p{P}\p{S}]/u;
var H = /[\s\p{P}\p{S}]/u;
var W = /[^\s\p{P}\p{S}]/u;
var Xe = c(/^((?![*_])punctSpace)/, "u").replace(/punctSpace/g, H).getRegex();
var Ve = /[\p{Pi}\p{Ps}"']/u;
var Te = /(?!~)[\p{P}\p{S}]/u;
var Je = /(?!~)[\s\p{P}\p{S}]/u;
var Ye = /(?:[^\s\p{P}\p{S}]|~)/u;
var et = c(/link|precode-code|html/, "g").replace("link", /\[(?:[^\[\]`]|(?<a>`+)[^`]+\k<a>(?!`))*?\]\((?:\\[\s\S]|[^\\\(\)]|\((?:\\[\s\S]|[^\\\(\)])*\))*\)/).replace("precode-", Me ? "(?<!`)()" : "(^^|[^`])").replace("code", /(?<b>`+)[^`]+\k<b>(?!`)/).replace("html", /<(?! )[^<>]*?>/).getRegex();
var Oe = /^(?:\*+(?:((?!\*)punct)|([^\s*]))?)|^_+(?:((?!_)punct)|([^\s_]))?/;
var tt = c(Oe, "u").replace(/punct/g, $).getRegex();
var nt = c(Oe, "u").replace(/punct/g, Te).getRegex();
var rt = /^(?:\*+(?:((?!\*)(?!openQuote)punct)|([^\s*]))?)|^_+(?:((?!_)(?!openQuote)punct)|([^\s_]))?/;
var st = c(rt, "u").replace(/openQuote/g, Ve).replace(/punct/g, $).getRegex();
var we = "^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)punctSpace(\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|notPunctSpace(\\*+)(?=notPunctSpace)";
var it = c(we, "gu").replace(/notPunctSpace/g, W).replace(/punctSpace/g, H).replace(/punct/g, $).getRegex();
var ot = c(we, "gu").replace(/notPunctSpace/g, Ye).replace(/punctSpace/g, Je).replace(/punct/g, Te).getRegex();
var at = "^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)[\\s](\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|(?:(?!\\*)punct|notPunctSpace)(\\*+)(?!\\*)(?=notPunctSpace)";
var lt = c(at, "gu").replace(/notPunctSpace/g, W).replace(/punctSpace/g, H).replace(/punct/g, $).getRegex();
var ut = c("^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)punctSpace(_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)", "gu").replace(/notPunctSpace/g, W).replace(/punctSpace/g, H).replace(/punct/g, $).getRegex();
var pt = "^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)[\\s](_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)|(?:(?!_)punct|notPunctSpace)(_+)(?!_)(?=notPunctSpace)";
var ct = c(pt, "gu").replace(/notPunctSpace/g, W).replace(/punctSpace/g, H).replace(/punct/g, $).getRegex();
var ht = c(/^~~?(?:((?!~)punct)|[^\s~])/, "u").replace(/punct/g, $).getRegex();
var dt = "^[^~]+(?=[^~])|(?!~)punct(~~?)(?=[\\s]|$)|notPunctSpace(~~?)(?!~)(?=punctSpace|$)|(?!~)punctSpace(~~?)(?=notPunctSpace)|[\\s](~~?)(?!~)(?=punct)|(?!~)punct(~~?)(?!~)(?=punct)|notPunctSpace(~~?)(?=notPunctSpace)";
var kt = c(dt, "gu").replace(/notPunctSpace/g, W).replace(/punctSpace/g, H).replace(/punct/g, $).getRegex();
var gt = c(/\\(punct)/, "gu").replace(/punct/g, $).getRegex();
var ft = c(/(`+)(?:[^`]|[^`][\s\S]*?[^`])\1(?!`)|`+|\\(punct)/, "gu").replace(/punct/g, $).getRegex();
var mt = c(/^<(scheme:[^\s\x00-\x1f<>]*|email)>/).replace("scheme", /[a-zA-Z][a-zA-Z0-9+.-]{1,31}/).replace("email", /[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+(@)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+(?![-_])/).getRegex();
var xt = c(ie).replace("(?:-->|$)", "-->").getRegex();
var bt = c("^comment|^</[a-zA-Z][a-zA-Z0-9-]*\\s*>|^<[a-zA-Z][a-zA-Z0-9-]*(?:attribute)*?\\s*/?>|^<\\?[\\s\\S]*?\\?>|^<![a-zA-Z]+\\s[\\s\\S]*?>|^<!\\[CDATA\\[[\\s\\S]*?\\]\\]>").replace("comment", xt).replace("attribute", /\s+[a-zA-Z:_][\w.:-]*(?:\s*=\s*"[^"]*"|\s*=\s*'[^']*'|\s*=\s*[^\s"'=<>`]+)?/).getRegex();
var Pe = /\[(?:\\[\s\S]|[^\[\]\\])*\]/;
var Y = c(/(?:\[(?:brackets|\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\])|[^\[\]\\`])*?/).replace("brackets", Pe).getRegex();
var Rt = c(/^!?\[(label)\]\([ \t\n]*(href)(?:(?:[ \t]+(?:\n[ \t]*)?|\n[ \t]*)(title))?[ \t\n]*\)/).replace("label", Y).replace("href", /<(?:\\.|[^\n<>\\])+>|[^ \t\n\x00-\x1f]+|(?=\))/).replace("title", /"(?:\\"?|[^"\\])*"|'(?:\\'?|[^'\\])*'|\((?:\\\)?|[^)\\])*\)/).getRegex();
var Tt = c(/^!?\[(label)\]\[(ref)\]/).replace("label", Y).replace("ref", se).getRegex();
var Ot = c(/^!?\[(ref)\](?:\[\])?/).replace("ref", se).getRegex();
var ge = /(?!\s*\])(?:\\[\s\S]|[^\[\]\\]){1,999}/;
var wt = c(/(?:[^\[\]\\`]*(?:\[(?:brackets|\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\]))){0,999}?[^\[\]\\`]*?/).replace("brackets", Pe).getRegex();
var Pt = c("reflink|nolink(?!\\()", "g").replace("reflink", c(/^!?\[(label)\]\[(ref)\]/).replace("label", wt).replace("ref", ge).getRegex()).replace("nolink", c(/^!?\[(ref)\](?:\[\])?/).replace("ref", ge).getRegex()).getRegex();
var fe = /[hH][tT][tT][pP][sS]?|[fF][tT][pP]/;
var yt = /[A-Za-z0-9._+-]+@[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![\w-])/;
var St = c(/(?:mailto:email|xmpp:email(?:\/[A-Za-z0-9@.]+)?)/).replace(/email/g, yt).getRegex();
var ae = { _backpedal: B, anyPunctuation: gt, anyPunctuationOutsideCode: ft, autolink: mt, blockSkip: et, br: Re, code: Ke, del: B, delLDelim: B, delRDelim: B, emStrongLDelim: tt, emStrongRDelimAst: it, emStrongRDelimUnd: ut, escape: Ue, link: Rt, nolink: Ot, punctuation: Xe, reflink: Tt, reflinkSearch: Pt, tag: bt, text: We, url: B };
var _t = { ...ae, emStrongLDelim: st, emStrongRDelimAst: lt, emStrongRDelimUnd: ct, link: c(/^!?\[(label)\]\((.*?)\)/).replace("label", Y).getRegex(), reflink: c(/^!?\[(label)\]\s*\[([^\]]*)\]/).replace("label", Y).getRegex() };
var te = { ...ae, emStrongRDelimAst: ot, emStrongLDelim: nt, delLDelim: ht, delRDelim: kt, url: c(/^emailProtocol|^((?:protocol):\/\/|www\.)(?:[a-zA-Z0-9\-]+\.?)+[^\s<]*|^email/).replace("emailProtocol", St).replace("protocol", fe).replace("email", /[A-Za-z0-9._+-]+(@)[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![\w-])/).getRegex(), _backpedal: /(?:[^?!.,:;*_'"~()&]+|\([^)]*\)|&(?![a-zA-Z0-9]+;$)|[?!.,:;*_'"~)]+(?!$))+/, del: /^(~~?)(?=[^\s~])((?:\\[\s\S]|[^\\])*?(?:\\[\s\S]|[^\s~\\]))\1(?=[^~]|$)/, text: c(/^(?:[^a-zA-Z0-9](?=emailProtocol)|(`+|~+|[^`~])(?:(?=[`~])|(?= {2,}\n)|(?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)|[\s\S]*?(?:(?=[\\<!\[`*~_]|\b_|protocol:\/\/|www\.|$)|[^ ](?= {2,}\n)|[^a-zA-Z0-9](?=emailProtocol)|[^a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-](?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@))))/).replace("protocol", fe).replace(/emailProtocol/g, /(?:mailto|xmpp):/).getRegex() };
var $t = { ...te, br: c(Re).replace("{2,}", "*").getRegex(), text: c(te.text).replace("\\b_", "\\b_| {2,}\\n").replace(/\{2,\}/g, "*").getRegex() };
var X = { normal: oe, gfm: je, pedantic: Fe };
var G = { normal: ae, gfm: te, breaks: $t, pedantic: _t };
var Lt = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
var ye = (a) => Lt[a];
function P(a, e) {
  if (e) {
    if (T.escapeTest.test(a))
      return a.replace(T.escapeReplace, ye);
  } else if (T.escapeTestNoEncode.test(a))
    return a.replace(T.escapeReplaceNoEncode, ye);
  return a;
}
function Se(a) {
  return T.numericCharacterReference.test(a) ? a.replace(T.numericCharacterReferenceOrAmpersand, (e, t, n) => {
    if (t === undefined && n === undefined)
      return "&amp;";
    let s = t === undefined ? Number.parseInt(n, 16) : Number.parseInt(t, 10);
    return s === 0 || s > 1114111 || s >= 55296 && s <= 57343 ? "�" : s === 38 ? "&amp;" : String.fromCodePoint(s);
  }) : a;
}
function le(a) {
  try {
    a = encodeURI(a).replace(T.percentDecode, "%");
  } catch {
    return null;
  }
  return a;
}
function ue(a, e) {
  let t = a.replace(T.findPipe, (r, o, i) => {
    let l = false, u = o;
    for (;--u >= 0 && i[u] === "\\"; )
      l = !l;
    return l ? "|" : " |";
  }), n = t.split(T.splitPipe), s = 0;
  if (n[0].trim() || n.shift(), n.length > 0 && !n.at(-1)?.trim() && n.pop(), e)
    if (n.length > e)
      n.splice(e);
    else
      for (;n.length < e; )
        n.push("");
  for (;s < n.length; s++)
    n[s] = n[s].trim().replace(T.slashPipe, "|");
  return n;
}
function z(a, e, t) {
  let n = a.length;
  if (n === 0)
    return "";
  let s = 0;
  for (;s < n; ) {
    let r = a.charAt(n - s - 1);
    if (r === e && !t)
      s++;
    else if (r !== e && t)
      s++;
    else
      break;
  }
  return a.slice(0, n - s);
}
function pe(a) {
  let e = a.split(`
`), t = e.length - 1;
  for (;t >= 0 && T.blankLine.test(e[t]); )
    t--;
  return e.length - t <= 2 ? a : e.slice(0, t + 1).join(`
`);
}
function N(a) {
  return a.trim().toLowerCase().toUpperCase().toLowerCase();
}
function ce(a, e) {
  if (a.indexOf(e[0]) === -1 && a.indexOf(e[1]) === -1)
    return -1;
  let t = 0;
  for (let n = 0;n < a.length; n++)
    if (a[n] === "\\")
      n++;
    else if (a[n] === e[0])
      t++;
    else if (a[n] === e[1] && (t--, t < 0))
      return n;
  return t > 0 ? -2 : -1;
}
function V(a, e = 0) {
  let t = e, n = "";
  for (let s of a)
    if (s === "\t") {
      let r = 4 - t % 4;
      n += " ".repeat(r), t += r;
    } else
      n += s, t++;
  return n;
}
function _e(a, e, t, n, s) {
  let r = e.href, o = e.title || null, i = a[1].replace(s.other.outputLinkReplace, "$1"), l = a[0].charAt(0) === "!", u = n.state.inLink, h = n.state.linkEmitted, p = n.state.inRawBlock;
  n.state.inLink = true, n.state.linkEmitted = false;
  let d = n.inlineTokens(i), g = n.state.linkEmitted;
  if (n.state.linkEmitted = h, n.state.inLink = u, !l) {
    if (g) {
      n.state.inRawBlock = p;
      return;
    }
    n.state.linkEmitted = true;
  }
  return { type: l ? "image" : "link", raw: t, href: r, title: o, text: i, tokens: d };
}
function At(a, e, t) {
  let n = a.match(t.other.indentCodeCompensation);
  if (n === null)
    return e;
  let s = n[1];
  return e.split(`
`).map((r) => {
    let o = r.match(t.other.beginningSpace);
    if (o === null)
      return r;
    let [i] = o;
    return r.slice(Math.min(i.length, s.length));
  }).join(`
`);
}
function $e(a, e, t, n) {
  if (!e.includes("<"))
    return false;
  for (let s = 0;s < e.length; s++) {
    if (e[s] === "\\") {
      s++;
      continue;
    }
    if (e[s] === "`") {
      let i = n.inline.code.exec(e.slice(s));
      if (i) {
        s += i[0].length - 1;
        continue;
      }
    }
    if (e[s] !== "<")
      continue;
    let r = a.slice(t + s), o = n.inline.tag.exec(r) || n.inline.autolink.exec(r);
    if (o) {
      if (o[0].length > e.length - s)
        return true;
      s += o[0].length - 1;
    }
  }
  return false;
}
var _ = class {
  options;
  rules;
  lexer;
  constructor(e) {
    this.options = e || y;
  }
  space(e) {
    let t = this.rules.block.newline.exec(e);
    if (t && t[0].length > 0)
      return { type: "space", raw: t[0] };
  }
  code(e) {
    let t = this.rules.block.code.exec(e);
    if (t) {
      let n = this.options.pedantic ? t[0] : pe(t[0]), s = n.replace(this.rules.other.codeRemoveIndent, "");
      return { type: "code", raw: n, codeBlockStyle: "indented", text: s };
    }
  }
  fences(e) {
    let t = this.rules.block.fences.exec(e);
    if (t) {
      let n = t[0], s = At(n, t[3] || "", this.rules);
      return { type: "code", raw: n, lang: t[2] ? t[2].trim().replace(this.rules.inline.anyPunctuation, "$1") : t[2], text: s };
    }
  }
  heading(e) {
    let t = this.rules.block.heading.exec(e);
    if (t) {
      let n = t[2].trim();
      if (this.rules.other.endingHash.test(n)) {
        let s = z(n, "#");
        (this.options.pedantic || !s || this.rules.other.endingSpaceTabChar.test(s)) && (n = s.trim());
      }
      return { type: "heading", raw: z(t[0], `
`), depth: t[1].length, text: n, tokens: this.lexer.inline(n) };
    }
  }
  hr(e) {
    let t = this.rules.block.hr.exec(e);
    if (t)
      return { type: "hr", raw: z(t[0], `
`) };
  }
  blockquote(e) {
    let t = this.rules.block.blockquote.exec(e);
    if (t) {
      let n = z(t[0], `
`).split(`
`), s = "", r = "", o = [];
      for (;n.length > 0; ) {
        let i = false, l = [], u;
        for (u = 0;u < n.length; u++)
          if (this.rules.other.blockquoteStart.test(n[u]))
            l.push(n[u]), i = true;
          else if (!i)
            l.push(n[u]);
          else
            break;
        n = n.slice(u);
        let h = l.join(`
`), p = h.replace(this.rules.other.blockquoteMarkerWhitespace, (k, b, x) => b + V(x, b.length)).replace(this.rules.other.blockquoteSetextReplace, `
    $1`).replace(this.rules.other.blockquoteSetextReplace2, "");
        s = s ? `${s}
${h}` : h, r = r ? `${r}
${p}` : p;
        let d = this.lexer.state.top;
        if (this.lexer.state.top = true, this.lexer.blockTokens(p, o, true), this.lexer.state.top = d, n.length === 0)
          break;
        let g = o.at(-1);
        if (g?.type === "code" || g?.type === "heading" || g?.type === "hr" || g?.type === "html")
          break;
        if (g?.type === "blockquote") {
          let k = g, b = n.join(`
`), x = k.raw + `
` + b.replace(this.rules.other.blockquoteSetextReplace2, ""), f = this.blockquote(x);
          o[o.length - 1] = f;
          let S = x.substring(f.raw.length).replace(/^\n/, ""), R = S ? S.split(`
`).length : 0, C = R ? n.slice(0, -R) : n;
          C.length > 0 && (s = `${s}
${C.join(`
`)}`), r = r.substring(0, r.length - k.text.length) + f.text;
          break;
        } else if (g?.type === "list") {
          let k = g, b = k.raw + `
` + n.join(`
`), x = this.list(b);
          o[o.length - 1] = x;
          let f = x.raw.length > k.raw.length ? b.slice(k.raw.length + 1, x.raw.length).split(`
`).length : 0;
          if (f > 0) {
            let S = n.slice(0, f).join(`
`);
            s = `${s}
${S}`, r = `${r}
${S}`;
          }
          n = n.slice(f);
          continue;
        }
      }
      return { type: "blockquote", raw: s, tokens: o, text: r };
    }
  }
  list(e) {
    let t = this.rules.block.list.exec(e);
    if (t) {
      let n = e, s = () => n.length - e.length, r = t[1].trim(), o = r.length > 1, i = { type: "list", raw: "", ordered: o, start: o ? +r.slice(0, -1) : "", loose: false, items: [] };
      r = o ? `\\d{1,9}\\${r.slice(-1)}` : `\\${r}`, this.options.pedantic && (r = o ? r : "[*+-]");
      let l = this.rules.other.listItemRegex(r), u = false;
      for (;e; ) {
        let p = false, d = "";
        if (!(t = l.exec(e)) || this.rules.block.hr.test(e))
          break;
        let g = s();
        e = e.substring(t[0].length);
        let k = t[2].split(`
`, 1)[0], b = t[1].length, x = this.options.pedantic ? V(k, b) : k.replace(this.rules.other.leadingSpaceTab, (Q) => V(Q, b)), f = e.split(`
`, 1)[0], S = !x.trim(), R = 0;
        if (this.options.pedantic ? (R = 2, d = x.trimStart()) : S ? R = b + 1 : (R = x.search(this.rules.other.nonSpaceChar), R = R > 4 ? 1 : R, d = x.slice(R), R += b), S && this.rules.other.blankLine.test(f) && (e = e.substring(f.length + 1), p = true), !p) {
          let Q = this.rules.other.nextBulletRegex(R), E = this.rules.other.hrRegex(R), j = this.rules.other.fencesBeginRegex(R), F = this.options.pedantic ? this.rules.other.pedanticHeadingBeginRegex(R) : this.rules.other.headingBeginRegex(R), Le = this.rules.other.htmlBeginRegex(R), Ae = this.rules.other.blockquoteBeginRegex(R);
          for (;e; ) {
            let he = e.split(`
`, 1)[0], Z;
            if (f = he, this.options.pedantic ? (f = f.replace(this.rules.other.listReplaceNesting, "  "), Z = f) : Z = f.replace(this.rules.other.leadingSpaceTab, (de) => V(de)), j.test(f) || F.test(f) || Le.test(f) || Ae.test(f) || Q.test(f) || E.test(f))
              break;
            if (Z.search(this.rules.other.nonSpaceChar) >= R || !f.trim())
              d += `
` + Z.slice(R);
            else {
              if (S || x.replace(this.rules.other.tabCharGlobal, "    ").search(this.rules.other.nonSpaceChar) >= 4 || j.test(x) || F.test(x) || E.test(x))
                break;
              let ze = !this.options.pedantic && /^ {0,3}(?:=+|-+) *$/.test(f) && this.rules.block.lheading.test(`${x}
${f}`) ? `    ${Z.replace(/^ {0,3}/, "")}` : f;
              d += `
` + ze;
            }
            S = !f.trim(), e = e.substring(he.length + 1), x = Z.slice(R);
          }
        }
        let C = n.slice(g, s());
        i.loose || (u ? i.loose = true : this.rules.other.doubleBlankLine.test(C) && (u = true)), i.items.push({ type: "list_item", raw: C, task: !!this.options.gfm && this.rules.other.listIsTask.test(d), loose: false, text: d, tokens: [] });
      }
      let h = i.items.at(-1);
      if (h)
        h.raw = h.raw.trimEnd(), h.text = h.text.trimEnd();
      else
        return;
      i.raw = n.slice(0, s()).trimEnd();
      for (let p of i.items)
        if (this.lexer.state.top = false, p.tokens = this.lexer.blockTokens(p.text, []), !i.loose) {
          let d = p.tokens.filter((k) => k.type === "space"), g = d.length > 0 && d.some((k) => this.rules.other.anyLine.test(k.raw));
          i.loose = g;
        }
      for (let p of i.items) {
        let d = p.tokens[0];
        if (p.task && (d?.type === "text" || d?.type === "paragraph")) {
          p.text = p.text.replace(this.rules.other.listReplaceTask, ""), d.raw = d.raw.replace(this.rules.other.listReplaceTask, ""), d.text = d.text.replace(this.rules.other.listReplaceTask, "");
          for (let k = this.lexer.inlineQueue.length - 1;k >= 0; k--)
            if (this.rules.other.listIsTask.test(this.lexer.inlineQueue[k].src)) {
              this.lexer.inlineQueue[k].src = this.lexer.inlineQueue[k].src.replace(this.rules.other.listReplaceTask, "");
              break;
            }
          let g = this.rules.other.listTaskCheckbox.exec(p.raw);
          if (g) {
            let k = { type: "checkbox", raw: g[0] + " ", checked: g[0] !== "[ ]" };
            p.checked = k.checked, i.loose ? p.tokens[0] && ["paragraph", "text"].includes(p.tokens[0].type) && "tokens" in p.tokens[0] && p.tokens[0].tokens ? (p.tokens[0].raw = k.raw + p.tokens[0].raw, p.tokens[0].text = k.raw + p.tokens[0].text, p.tokens[0].tokens.unshift(k)) : p.tokens.unshift({ type: "paragraph", raw: k.raw, text: k.raw, tokens: [k] }) : p.tokens.unshift(k);
          }
        } else
          p.task && (p.task = false);
      }
      if (i.loose)
        for (let p of i.items) {
          p.loose = true;
          for (let d of p.tokens)
            d.type === "text" && (d.type = "paragraph");
        }
      return i;
    }
  }
  html(e) {
    let t = this.rules.block.html.exec(e);
    if (t) {
      let n = pe(t[0]);
      return { type: "html", block: true, raw: n, pre: t[1] === "pre" || t[1] === "script" || t[1] === "style", text: n };
    }
  }
  def(e) {
    let t = this.rules.block.def.exec(e);
    if (t) {
      if (!this.rules.other.startAngleBracket.test(t[2]) && ce(t[2], "()") !== -1)
        return;
      let n = N(t[1]).replace(this.rules.other.multipleSpaceGlobal, " "), s = t[2] ? t[2].replace(this.rules.other.hrefBrackets, "$1").replace(this.rules.inline.anyPunctuation, "$1") : "", r = t[3] ? t[3].substring(1, t[3].length - 1).replace(this.rules.inline.anyPunctuation, "$1") : t[3];
      return { type: "def", tag: n, raw: z(t[0], `
`), href: s, title: r };
    }
  }
  table(e) {
    let t = this.rules.block.table.exec(e);
    if (!t || !this.rules.other.tableDelimiter.test(t[2]))
      return;
    let n = ue(t[1]), s = t[2].replace(this.rules.other.tableAlignChars, "").split("|"), r = t[3]?.trim() ? t[3].replace(this.rules.other.tableRowBlankLine, "").split(`
`) : [], o = { type: "table", raw: z(t[0], `
`), header: [], align: [], rows: [] };
    if (n.length === s.length) {
      for (let i of s)
        this.rules.other.tableAlignRight.test(i) ? o.align.push("right") : this.rules.other.tableAlignCenter.test(i) ? o.align.push("center") : this.rules.other.tableAlignLeft.test(i) ? o.align.push("left") : o.align.push(null);
      for (let i = 0;i < n.length; i++)
        o.header.push({ text: n[i], tokens: this.lexer.inline(n[i]), header: true, align: o.align[i] });
      for (let i of r)
        o.rows.push(ue(i, o.header.length).map((l, u) => ({ text: l, tokens: this.lexer.inline(l), header: false, align: o.align[u] })));
      return o;
    }
  }
  lheading(e) {
    let t = this.rules.block.lheading.exec(e);
    if (t) {
      let n = t[1].trim();
      return { type: "heading", raw: z(t[0], `
`), depth: t[2].charAt(0) === "=" ? 1 : 2, text: n, tokens: this.lexer.inline(n) };
    }
  }
  paragraph(e) {
    let t = this.rules.block.paragraph.exec(e);
    if (t) {
      let n = t[1].charAt(t[1].length - 1) === `
` ? t[1].slice(0, -1) : t[1];
      return { type: "paragraph", raw: t[0], text: n, tokens: this.lexer.inline(n) };
    }
  }
  text(e) {
    let t = this.rules.block.text.exec(e);
    if (t)
      return { type: "text", raw: t[0], text: t[0], tokens: this.lexer.inline(t[0]) };
  }
  escape(e) {
    let t = this.rules.inline.escape.exec(e);
    if (t)
      return { type: "escape", raw: t[0], text: t[1] };
  }
  tag(e) {
    let t = this.rules.inline.tag.exec(e);
    if (t)
      return !this.lexer.state.inLink && this.rules.other.startATag.test(t[0]) ? this.lexer.state.inLink = true : this.lexer.state.inLink && this.rules.other.endATag.test(t[0]) && (this.lexer.state.inLink = false), !this.lexer.state.inRawBlock && this.rules.other.startPreScriptTag.test(t[0]) ? this.lexer.state.inRawBlock = true : this.lexer.state.inRawBlock && this.rules.other.endPreScriptTag.test(t[0]) && (this.lexer.state.inRawBlock = false), { type: "html", raw: t[0], inLink: this.lexer.state.inLink, inRawBlock: this.lexer.state.inRawBlock, block: false, text: t[0] };
  }
  link(e) {
    if (this.lexer.state.linkParenPossible === false)
      return;
    let t = this.rules.inline.link.exec(e);
    if (t) {
      let n = t[0].charAt(0) === "!" ? 2 : 1;
      if (!this.options.pedantic && $e(e, t[1], n, this.rules))
        return;
      let s = t[2].trim();
      if (!this.options.pedantic && this.rules.other.startAngleBracket.test(s)) {
        if (!this.rules.other.endAngleBracket.test(s))
          return;
        let i = z(s.slice(0, -1), "\\");
        if ((s.length - i.length) % 2 === 0)
          return;
      } else {
        let i = ce(t[2], "()");
        if (i === -2)
          return;
        if (i > -1) {
          let u = (t[0].indexOf("!") === 0 ? 5 : 4) + t[1].length + i;
          t[2] = t[2].substring(0, i), t[0] = t[0].substring(0, u).trim(), t[3] = "";
        }
      }
      let r = t[2], o = "";
      if (this.options.pedantic) {
        let i = this.rules.other.pedanticHrefTitle.exec(r);
        i && (r = i[1], o = i[3]);
      } else
        o = t[3] ? t[3].slice(1, -1) : "";
      return r = r.trim(), this.rules.other.startAngleBracket.test(r) && (this.options.pedantic && !this.rules.other.endAngleBracket.test(s) ? r = r.slice(1) : r = r.slice(1, -1)), _e(t, { href: r && r.replace(this.rules.inline.anyPunctuation, "$1"), title: o && o.replace(this.rules.inline.anyPunctuation, "$1") }, t[0], this.lexer, this.rules);
    }
  }
  reflink(e, t) {
    let n;
    if ((n = this.rules.inline.reflink.exec(e)) || (n = this.rules.inline.nolink.exec(e))) {
      let s = n[0].charAt(0) === "!" ? 2 : 1;
      if (!this.options.pedantic && $e(e, n[1], s, this.rules))
        return;
      let r = (n[2] || n[1]).replace(this.rules.other.multipleSpaceGlobal, " "), o = t[N(r)];
      if (!o) {
        let i = n[0].charAt(0);
        return { type: "text", raw: i, text: i };
      }
      return _e(n, o, n[0], this.lexer, this.rules);
    }
  }
  emStrong(e, t, n = "") {
    let s = this.rules.inline.emStrongLDelim.exec(e);
    if (!s || !s[1] && !s[2] && !s[3] && !s[4])
      return;
    let r = s[0][0], o = n === r, i = t.length - e.length, l = i;
    for (;!this.options.pedantic && l > 0 && t[l - 1] === r; )
      l--;
    let u = [...t.slice(Math.max(0, l - 2), l)].at(-1) ?? "", h = u === "*" || u === "_" || !!this.rules.inline.punctuation.exec(u);
    l < i && (n = u);
    let p = l < i ? h : !!this.rules.inline.punctuation.exec(n);
    if (s[4] && n.match(this.rules.other.unicodeAlphaNumeric))
      return;
    let d = s[1] || s[3] || "";
    if (!d || !n || p) {
      let g = [...s[0]].length - 1, k, b, x = g, f = 0, S = i - l + g, R = !this.options.pedantic && !!u.trim() && (!!d || r === "*" && !h), C = r === "*" ? this.rules.inline.emStrongRDelimAst : this.rules.inline.emStrongRDelimUnd;
      for (C.lastIndex = 0, t = t.slice(-1 * e.length + g);(s = C.exec(t)) !== null; ) {
        if (k = s[1] || s[2] || s[3] || s[4] || s[5] || s[6], !k)
          continue;
        if (b = [...k].length, s[3] || s[4]) {
          x += b;
          continue;
        } else if (s[5] || s[6] || R) {
          if (o && (s[5] || s[6]))
            break;
          if (S % 3 && !((S + b) % 3)) {
            f += b;
            continue;
          }
        }
        if (x -= b, x > 0)
          continue;
        b = Math.min(b, b + x + f);
        let Q = [...s[0]][0].length, E = e.slice(0, g + s.index + Q + b);
        if (Math.min(g, b) % 2) {
          let F = E.slice(1, -1);
          return { type: "em", raw: E, text: F, tokens: this.lexer.inlineTokens(F) };
        }
        let j = E.slice(2, -2);
        return { type: "strong", raw: E, text: j, tokens: this.lexer.inlineTokens(j) };
      }
    }
  }
  codespan(e) {
    let t = this.rules.inline.code.exec(e);
    if (t) {
      let n = t[2].replace(this.rules.other.newLineCharGlobal, " "), s = this.rules.other.nonSpaceChar.test(n), r = this.rules.other.startingSpaceChar.test(n) && this.rules.other.endingSpaceChar.test(n);
      return s && r && (n = n.substring(1, n.length - 1)), { type: "codespan", raw: t[0], text: n };
    }
  }
  br(e) {
    let t = this.rules.inline.br.exec(e);
    if (t)
      return { type: "br", raw: t[0] };
  }
  del(e, t, n = "") {
    let s = this.rules.inline.delLDelim.exec(e);
    if (!s)
      return;
    if (!(s[1] || "") || !n || this.rules.inline.punctuation.exec(n)) {
      let o = [...s[0]].length - 1, i, l, u = o, h = this.rules.inline.delRDelim;
      for (h.lastIndex = 0, t = t.slice(-1 * e.length + o);(s = h.exec(t)) !== null; ) {
        if (i = s[1] || s[2] || s[3] || s[4] || s[5] || s[6], !i || (l = [...i].length, l !== o))
          continue;
        if (s[3] || s[4]) {
          u += l;
          continue;
        }
        if (u -= l, u > 0)
          continue;
        l = Math.min(l, l + u);
        let p = [...s[0]][0].length, d = e.slice(0, o + s.index + p + l), g = d.slice(o, -o);
        return { type: "del", raw: d, text: g, tokens: this.lexer.inlineTokens(g) };
      }
    }
  }
  autolink(e) {
    let t = this.rules.inline.autolink.exec(e);
    if (t) {
      let n, s;
      return t[2] === "@" ? (n = t[1], s = "mailto:" + n) : (n = t[1], s = n), { type: "link", raw: t[0], text: n, href: s, autolink: true, tokens: [{ type: "text", raw: n, text: n }] };
    }
  }
  url(e) {
    let t;
    if (t = this.rules.inline.url.exec(e)) {
      let n, s;
      if (t[2] === "@")
        n = t[0], s = "mailto:" + n;
      else {
        let r;
        do
          r = t[0], t[0] = this.rules.inline._backpedal.exec(t[0])?.[0] ?? "";
        while (r !== t[0]);
        n = t[0], t[1] === "www." ? s = "http://" + t[0] : s = t[0];
      }
      return { type: "link", raw: t[0], text: n, href: s, autolink: true, tokens: [{ type: "text", raw: n, text: n }] };
    }
  }
  inlineText(e) {
    let t = this.rules.inline.text.exec(e);
    if (t) {
      let n = this.lexer.state.inRawBlock;
      return { type: "text", raw: t[0], text: n ? t[0] : Se(t[0]), escaped: n };
    }
  }
};
var O = class a {
  tokens;
  options;
  state;
  inlineQueue;
  tokenizer;
  constructor(e) {
    this.tokens = [], this.tokens.links = Object.create(null), this.options = e || y, this.options.tokenizer = this.options.tokenizer || new _, this.tokenizer = this.options.tokenizer, this.tokenizer.options = this.options, this.tokenizer.lexer = this, this.inlineQueue = [], this.state = { inLink: false, inRawBlock: false, linkEmitted: false, linkParenPossible: true, top: true };
    let t = { other: T, block: X.normal, inline: G.normal };
    this.options.pedantic ? (t.block = X.pedantic, t.inline = G.pedantic) : this.options.gfm && (t.block = X.gfm, this.options.breaks ? t.inline = G.breaks : t.inline = G.gfm), this.tokenizer.rules = t;
  }
  static get rules() {
    return { block: X, inline: G };
  }
  static lex(e, t) {
    return new a(t).lex(e);
  }
  static lexInline(e, t) {
    return new a(t).inlineTokens(e);
  }
  lex(e) {
    e = e.replace(T.carriageReturn, `
`), this.blockTokens(e, this.tokens);
    for (let t = 0;t < this.inlineQueue.length; t++) {
      let n = this.inlineQueue[t];
      this.state.inRawBlock = false, this.inlineTokens(n.src, n.tokens);
    }
    return this.inlineQueue = [], this.tokens;
  }
  blockTokens(e, t = [], n = false) {
    this.tokenizer.lexer = this, this.options.pedantic && (e = e.replace(T.tabCharGlobal, "    ").replace(T.spaceLine, ""));
    let s = 1 / 0;
    for (;e; ) {
      if (e.length < s)
        s = e.length;
      else {
        this.infiniteLoopError(e.charCodeAt(0));
        break;
      }
      let r;
      if (this.options.extensions?.block?.some((i) => (r = i.call({ lexer: this }, e, t)) ? (e = e.substring(r.raw.length), t.push(r), true) : false))
        continue;
      if (r = this.tokenizer.space(e)) {
        e = e.substring(r.raw.length);
        let i = t.at(-1);
        r.raw.length === 1 && i !== undefined ? i.raw += `
` : t.push(r);
        continue;
      }
      if (r = this.tokenizer.code(e)) {
        e = e.substring(r.raw.length);
        let i = t.at(-1);
        i?.type === "paragraph" || i?.type === "text" ? (i.raw += (i.raw.endsWith(`
`) ? "" : `
`) + r.raw, i.text += `
` + r.text, this.inlineQueue.at(-1).src = i.text) : t.push(r);
        continue;
      }
      if (r = this.tokenizer.fences(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      if (r = this.tokenizer.heading(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      if (r = this.tokenizer.hr(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      if (r = this.tokenizer.blockquote(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      if (r = this.tokenizer.list(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      if (r = this.tokenizer.html(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      if (r = this.tokenizer.def(e)) {
        e = e.substring(r.raw.length);
        let i = t.at(-1);
        i?.type === "paragraph" || i?.type === "text" ? (i.raw += (i.raw.endsWith(`
`) ? "" : `
`) + r.raw, i.text += `
` + r.raw, this.inlineQueue.at(-1).src = i.text) : (this.tokens.links[r.tag] || (this.tokens.links[r.tag] = { href: r.href, title: r.title }), t.push(r));
        continue;
      }
      if (r = this.tokenizer.table(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      if (r = this.tokenizer.lheading(e)) {
        e = e.substring(r.raw.length), t.push(r);
        continue;
      }
      let o = e;
      if (this.options.extensions?.startBlock) {
        let i = 1 / 0, l = e.slice(1), u;
        this.options.extensions.startBlock.forEach((h) => {
          u = h.call({ lexer: this }, l), typeof u == "number" && u >= 0 && (i = Math.min(i, u));
        }), i < 1 / 0 && i >= 0 && (o = e.substring(0, i + 1));
      }
      if (this.state.top && (r = this.tokenizer.paragraph(o))) {
        let i = t.at(-1);
        n && i?.type === "paragraph" ? (i.raw += (i.raw.endsWith(`
`) ? "" : `
`) + r.raw, i.text += `
` + r.text, this.inlineQueue.pop(), this.inlineQueue.at(-1).src = i.text) : t.push(r), n = o.length !== e.length, e = e.substring(r.raw.length);
        continue;
      }
      if (r = this.tokenizer.text(e)) {
        e = e.substring(r.raw.length);
        let i = t.at(-1);
        i?.type === "text" ? (i.raw += (i.raw.endsWith(`
`) ? "" : `
`) + r.raw, i.text += `
` + r.text, this.inlineQueue.pop(), this.inlineQueue.at(-1).src = i.text) : t.push(r);
        continue;
      }
      if (e) {
        this.infiniteLoopError(e.charCodeAt(0));
        break;
      }
    }
    return this.state.top = true, t;
  }
  inline(e, t = []) {
    return this.inlineQueue.push({ src: e, tokens: t }), t;
  }
  linkInText(e) {
    if (!e.includes("["))
      return false;
    let t = this.tokenizer.rules.inline.link;
    for (let n of e.matchAll(this.tokenizer.rules.inline.blockSkip))
      if (t.test(n[0]) && e.charAt(n.index - 1) !== "!")
        return true;
    for (let n of e.matchAll(this.tokenizer.rules.inline.reflinkSearch)) {
      let s = n[0], r = s.lastIndexOf("[");
      if (!(s.charAt(0) === "!" || !Object.hasOwn(this.tokens.links, N(s.slice(r + 1, -1)))) && !(r > 1 && this.linkInText(s.slice(1, r - 1))))
        return true;
    }
    return false;
  }
  inlineTokens(e, t = []) {
    this.tokenizer.lexer = this;
    let n = this.state.linkParenPossible;
    this.state.linkParenPossible = n && e.includes(")");
    try {
      return this.#e(e, t);
    } finally {
      this.state.linkParenPossible = n;
    }
  }
  #e(e, t) {
    let n = e.includes("*") || e.includes("_") || e.includes("~") || this.options.hooks?.emStrongMask || this.tokenizer.emStrong !== _.prototype.emStrong || this.tokenizer.del !== _.prototype.del ? this.#t(e) : e, s = false, r = "", o = 1 / 0;
    for (;e; ) {
      if (e.length < o)
        o = e.length;
      else {
        this.infiniteLoopError(e.charCodeAt(0));
        break;
      }
      s || (r = ""), s = false;
      let i;
      if (this.options.extensions?.inline?.some((u) => (i = u.call({ lexer: this }, e, t)) ? (e = e.substring(i.raw.length), t.push(i), true) : false))
        continue;
      if (i = this.tokenizer.escape(e)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (i = this.tokenizer.tag(e)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (i = this.tokenizer.link(e)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (i = this.tokenizer.reflink(e, this.tokens.links)) {
        e = e.substring(i.raw.length);
        let u = t.at(-1);
        i.type === "text" && u?.type === "text" ? (u.raw += i.raw, u.text += i.text) : t.push(i);
        continue;
      }
      if (i = this.tokenizer.emStrong(e, n, r)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (i = this.tokenizer.codespan(e)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (i = this.tokenizer.br(e)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (i = this.tokenizer.del(e, n, r)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (i = this.tokenizer.autolink(e)) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      if (!this.state.inLink && (i = this.tokenizer.url(e))) {
        e = e.substring(i.raw.length), t.push(i);
        continue;
      }
      let l = e;
      if (this.options.extensions?.startInline) {
        let u = 1 / 0, h = e.slice(1), p;
        this.options.extensions.startInline.forEach((d) => {
          p = d.call({ lexer: this }, h), typeof p == "number" && p >= 0 && (u = Math.min(u, p));
        }), u < 1 / 0 && u >= 0 && (l = e.substring(0, u + 1));
      }
      if (i = this.tokenizer.inlineText(l)) {
        e = e.substring(i.raw.length), i.raw.slice(-1) !== "_" && (r = i.raw.slice(-1)), s = true;
        let u = t.at(-1);
        u?.type === "text" ? (u.raw += i.raw, u.text += i.text) : t.push(i);
        continue;
      }
      if (e) {
        this.infiniteLoopError(e.charCodeAt(0));
        break;
      }
    }
    return t;
  }
  #t(e) {
    let t = e;
    if (this.tokens.links && e.includes("[")) {
      let n = this.tokenizer.rules.inline.reflinkSearch, s = (r) => {
        let o = r.lastIndexOf("[");
        if (!Object.hasOwn(this.tokens.links, N(r.slice(o + 1, -1))))
          return r;
        if (o > 1 && r.charAt(0) !== "!") {
          let i = r.slice(1, o - 1);
          if (this.linkInText(i))
            return "[" + i.replace(n, s) + "][" + "a".repeat(r.length - o - 2) + "]";
        }
        return "[" + "a".repeat(r.length - 2) + "]";
      };
      t = t.replace(n, s);
    }
    return t = t.replace(this.tokenizer.rules.inline.anyPunctuationOutsideCode, (n, s, r) => r ? "+".repeat(n.length) : s ? s + n.slice(s.length, -s.length).replace(/`/g, "+") + s : n), t = t.replace(this.tokenizer.rules.inline.blockSkip, (n, s, r) => {
      let o = r ? r.length : 0;
      return n.slice(0, o) + "[" + "a".repeat(n.length - o - 2) + "]";
    }), t = this.options.hooks?.emStrongMask?.call({ lexer: this }, t) ?? t, t;
  }
  infiniteLoopError(e) {
    let t = "Infinite loop on byte: " + e;
    if (this.options.silent)
      console.error(t);
    else
      throw new Error(t);
  }
};
var L = class {
  options;
  parser;
  constructor(e) {
    this.options = e || y;
  }
  space(e) {
    return "";
  }
  code({ text: e, lang: t, escaped: n }) {
    let s = (t || "").match(T.notSpaceStart)?.[0], r = e ? e.replace(T.endingNewline, "") + `
` : "";
    return s ? '<pre><code class="language-' + P(s) + '">' + (n ? r : P(r, true)) + `</code></pre>
` : "<pre><code>" + (n ? r : P(r, true)) + `</code></pre>
`;
  }
  blockquote({ tokens: e }) {
    return `<blockquote>
${this.parser.parse(e)}</blockquote>
`;
  }
  html({ text: e }) {
    return e;
  }
  def(e) {
    return "";
  }
  heading({ tokens: e, depth: t }) {
    return `<h${t}>${this.parser.parseInline(e)}</h${t}>
`;
  }
  hr(e) {
    return `<hr>
`;
  }
  list(e) {
    let { ordered: t, start: n } = e, s = "";
    for (let i = 0;i < e.items.length; i++) {
      let l = e.items[i];
      s += this.listitem(l);
    }
    let r = t ? "ol" : "ul", o = t && n !== 1 ? ' start="' + n + '"' : "";
    return "<" + r + o + `>
` + s + "</" + r + `>
`;
  }
  listitem(e) {
    return `<li>${this.parser.parse(e.tokens)}</li>
`;
  }
  checkbox({ checked: e }) {
    return "<input " + (e ? 'checked="" ' : "") + 'disabled="" type="checkbox"> ';
  }
  paragraph({ tokens: e }) {
    return `<p>${this.parser.parseInline(e)}</p>
`;
  }
  table(e) {
    let t = "", n = "";
    for (let r = 0;r < e.header.length; r++)
      n += this.tablecell(e.header[r]);
    t += this.tablerow({ text: n });
    let s = "";
    for (let r = 0;r < e.rows.length; r++) {
      let o = e.rows[r];
      n = "";
      for (let i = 0;i < o.length; i++)
        n += this.tablecell(o[i]);
      s += this.tablerow({ text: n });
    }
    return s && (s = `<tbody>${s}</tbody>`), `<table>
<thead>
` + t + `</thead>
` + s + `</table>
`;
  }
  tablerow({ text: e }) {
    return `<tr>
${e}</tr>
`;
  }
  tablecell(e) {
    let t = this.parser.parseInline(e.tokens), n = e.header ? "th" : "td";
    return (e.align ? `<${n} align="${e.align}">` : `<${n}>`) + t + `</${n}>
`;
  }
  strong({ tokens: e }) {
    return `<strong>${this.parser.parseInline(e)}</strong>`;
  }
  em({ tokens: e }) {
    return `<em>${this.parser.parseInline(e)}</em>`;
  }
  codespan({ text: e }) {
    return `<code>${P(e, true)}</code>`;
  }
  br(e) {
    return "<br>";
  }
  del({ tokens: e }) {
    return `<del>${this.parser.parseInline(e)}</del>`;
  }
  link({ href: e, title: t, text: n, tokens: s, autolink: r }) {
    let o = r ? P(n, true) : this.parser.parseInline(s), i = le(e);
    if (i === null)
      return o;
    e = P(i, r);
    let l = '<a href="' + e + '"';
    return t && (l += ' title="' + P(t) + '"'), l += ">" + o + "</a>", l;
  }
  image({ href: e, title: t, text: n, tokens: s }) {
    s && (n = this.parser.parseInline(s, this.parser.textRenderer));
    let r = le(e);
    if (r === null)
      return P(n);
    e = r;
    let o = `<img src="${P(e)}" alt="${P(n)}"`;
    return t && (o += ` title="${P(t)}"`), o += ">", o;
  }
  text(e) {
    return "tokens" in e && e.tokens ? this.parser.parseInline(e.tokens) : ("escaped" in e) && e.escaped ? e.text : P(e.text);
  }
};
var M = class {
  parser;
  strong({ text: e, tokens: t }) {
    return t ? this.parser.parseInline(t, this) : e;
  }
  em({ text: e, tokens: t }) {
    return t ? this.parser.parseInline(t, this) : e;
  }
  codespan({ text: e }) {
    return e;
  }
  del({ text: e, tokens: t }) {
    return t ? this.parser.parseInline(t, this) : e;
  }
  html({ text: e }) {
    return e;
  }
  text({ text: e }) {
    return e;
  }
  link({ text: e, tokens: t }) {
    return t ? this.parser.parseInline(t, this) : e;
  }
  image({ text: e, tokens: t }) {
    return t ? this.parser.parseInline(t, this) : e;
  }
  br() {
    return "";
  }
  checkbox({ raw: e }) {
    return e;
  }
};
var w = class a {
  options;
  renderer;
  textRenderer;
  constructor(e) {
    this.options = e || y, this.options.renderer = this.options.renderer || new L, this.renderer = this.options.renderer, this.renderer.options = this.options, this.renderer.parser = this, this.textRenderer = new M, this.textRenderer.parser = this;
  }
  static parse(e, t) {
    return new a(t).parse(e);
  }
  static parseInline(e, t) {
    return new a(t).parseInline(e);
  }
  parse(e) {
    this.renderer.parser = this;
    let t = "";
    for (let n = 0;n < e.length; n++) {
      let s = e[n];
      if (this.options.extensions?.renderers?.[s.type]) {
        let o = s, i = this.options.extensions.renderers[o.type].call({ parser: this }, o);
        if (i !== false || !["space", "hr", "heading", "code", "table", "blockquote", "list", "checkbox", "html", "def", "paragraph", "text"].includes(o.type)) {
          t += i || "";
          continue;
        }
      }
      let r = s;
      switch (r.type) {
        case "space": {
          t += this.renderer.space(r);
          break;
        }
        case "hr": {
          t += this.renderer.hr(r);
          break;
        }
        case "heading": {
          t += this.renderer.heading(r);
          break;
        }
        case "code": {
          t += this.renderer.code(r);
          break;
        }
        case "table": {
          t += this.renderer.table(r);
          break;
        }
        case "blockquote": {
          t += this.renderer.blockquote(r);
          break;
        }
        case "list": {
          t += this.renderer.list(r);
          break;
        }
        case "checkbox": {
          t += this.renderer.checkbox(r);
          break;
        }
        case "html": {
          t += this.renderer.html(r);
          break;
        }
        case "def": {
          t += this.renderer.def(r);
          break;
        }
        case "paragraph": {
          t += this.renderer.paragraph(r);
          break;
        }
        case "text": {
          t += this.renderer.text(r);
          break;
        }
        default: {
          let o = 'Token with "' + r.type + '" type was not found.';
          if (this.options.silent)
            return console.error(o), "";
          throw new Error(o);
        }
      }
    }
    return t;
  }
  parseInline(e, t = this.renderer) {
    this.renderer.parser = this;
    let n = "";
    for (let s = 0;s < e.length; s++) {
      let r = e[s];
      if (this.options.extensions?.renderers?.[r.type]) {
        let i = this.options.extensions.renderers[r.type].call({ parser: this }, r);
        if (i !== false || !["escape", "html", "link", "image", "checkbox", "strong", "em", "codespan", "br", "del", "text"].includes(r.type)) {
          n += i || "";
          continue;
        }
      }
      let o = r;
      switch (o.type) {
        case "escape": {
          n += t.text(o);
          break;
        }
        case "html": {
          n += t.html(o);
          break;
        }
        case "link": {
          n += t.link(o);
          break;
        }
        case "image": {
          n += t.image(o);
          break;
        }
        case "checkbox": {
          n += t.checkbox(o);
          break;
        }
        case "strong": {
          n += t.strong(o);
          break;
        }
        case "em": {
          n += t.em(o);
          break;
        }
        case "codespan": {
          n += t.codespan(o);
          break;
        }
        case "br": {
          n += t.br(o);
          break;
        }
        case "del": {
          n += t.del(o);
          break;
        }
        case "text": {
          n += t.text(o);
          break;
        }
        default: {
          let i = 'Token with "' + o.type + '" type was not found.';
          if (this.options.silent)
            return console.error(i), "";
          throw new Error(i);
        }
      }
    }
    return n;
  }
};
var A = class {
  options;
  block;
  constructor(e) {
    this.options = e || y;
  }
  static passThroughHooks = new Set(["preprocess", "postprocess", "processAllTokens", "emStrongMask"]);
  static passThroughHooksRespectAsync = new Set(["preprocess", "postprocess", "processAllTokens"]);
  preprocess(e) {
    return e;
  }
  postprocess(e) {
    return e;
  }
  processAllTokens(e) {
    return e;
  }
  emStrongMask(e) {
    return e;
  }
  provideLexer(e = this.block) {
    return e ? O.lex : O.lexInline;
  }
  provideParser(e = this.block) {
    return e ? w.parse : w.parseInline;
  }
};
function D(a, e) {
  if (Array.isArray(e))
    for (let t = 0;t < e.length; t++)
      a.push(e[t]);
  else
    a.push(e);
}
var J = class {
  defaults = v();
  options = this.setOptions;
  parse = this.parseMarkdown(true);
  parseInline = this.parseMarkdown(false);
  Parser = w;
  Renderer = L;
  TextRenderer = M;
  Lexer = O;
  Tokenizer = _;
  Hooks = A;
  constructor(...e) {
    this.use(...e);
  }
  walkTokens(e, t) {
    let n = [];
    for (let s of e)
      switch (D(n, t.call(this, s)), s.type) {
        case "table": {
          let r = s;
          for (let o of r.header)
            D(n, this.walkTokens(o.tokens, t));
          for (let o of r.rows)
            for (let i of o)
              D(n, this.walkTokens(i.tokens, t));
          break;
        }
        case "list": {
          let r = s;
          D(n, this.walkTokens(r.items, t));
          break;
        }
        default: {
          let r = s;
          this.defaults.extensions?.childTokens?.[r.type] ? this.defaults.extensions.childTokens[r.type].forEach((o) => {
            let i = r[o].flat(1 / 0);
            D(n, this.walkTokens(i, t));
          }) : r.tokens && D(n, this.walkTokens(r.tokens, t));
        }
      }
    return n;
  }
  use(...e) {
    let t = this.defaults.extensions || { renderers: {}, childTokens: {} };
    return e.forEach((n) => {
      let s = { ...n };
      if (s.async = this.defaults.async || s.async || false, n.extensions && (n.extensions.forEach((r) => {
        if (!r.name)
          throw new Error("extension name required");
        if ("renderer" in r) {
          let o = t.renderers[r.name];
          o ? t.renderers[r.name] = function(...i) {
            let l = r.renderer.apply(this, i);
            return l === false && (l = o.apply(this, i)), l;
          } : t.renderers[r.name] = r.renderer;
        }
        if ("tokenizer" in r) {
          if (!r.level || r.level !== "block" && r.level !== "inline")
            throw new Error("extension level must be 'block' or 'inline'");
          let o = t[r.level];
          o ? o.unshift(r.tokenizer) : t[r.level] = [r.tokenizer], r.start && (r.level === "block" ? t.startBlock ? t.startBlock.push(r.start) : t.startBlock = [r.start] : r.level === "inline" && (t.startInline ? t.startInline.push(r.start) : t.startInline = [r.start]));
        }
        "childTokens" in r && r.childTokens && (t.childTokens[r.name] = r.childTokens);
      }), s.extensions = t), n.renderer) {
        let r = this.defaults.renderer || new L(this.defaults);
        for (let o in n.renderer) {
          if (!(o in r))
            throw new Error(`renderer '${o}' does not exist`);
          if (["options", "parser"].includes(o))
            continue;
          let i = o, l = n.renderer[i], u = r[i];
          r[i] = (...h) => {
            let p = l.apply(r, h);
            return p === false && (p = u.apply(r, h)), p || "";
          };
        }
        s.renderer = r;
      }
      if (n.tokenizer) {
        let r = this.defaults.tokenizer || new _(this.defaults);
        for (let o in n.tokenizer) {
          if (!(o in r))
            throw new Error(`tokenizer '${o}' does not exist`);
          if (["options", "rules", "lexer"].includes(o))
            continue;
          let i = o, l = n.tokenizer[i], u = r[i];
          r[i] = (...h) => {
            let p = l.apply(r, h);
            return p === false && (p = u.apply(r, h)), p;
          };
        }
        s.tokenizer = r;
      }
      if (n.hooks) {
        let r = this.defaults.hooks || new A;
        for (let o in n.hooks) {
          if (!(o in r))
            throw new Error(`hook '${o}' does not exist`);
          if (["options", "block"].includes(o))
            continue;
          let i = o, l = n.hooks[i], u = r[i];
          A.passThroughHooks.has(o) ? r[i] = (h) => {
            if (r.options.async && A.passThroughHooksRespectAsync.has(o))
              return (async () => {
                let d = await l.call(r, h);
                return u.call(r, d);
              })();
            let p = l.call(r, h);
            return u.call(r, p);
          } : r[i] = (...h) => {
            if (r.options.async)
              return (async () => {
                let d = await l.apply(r, h);
                return d === false && (d = await u.apply(r, h)), d;
              })();
            let p = l.apply(r, h);
            return p === false && (p = u.apply(r, h)), p;
          };
        }
        s.hooks = r;
      }
      if (n.walkTokens) {
        let r = this.defaults.walkTokens, o = n.walkTokens;
        s.walkTokens = function(i) {
          let l = [];
          return l.push(o.call(this, i)), r && D(l, r.call(this, i)), l;
        };
      }
      this.defaults = { ...this.defaults, ...s };
    }), this;
  }
  setOptions(e) {
    return this.defaults = { ...this.defaults, ...e }, this;
  }
  lexer(e, t) {
    return O.lex(e, t ?? this.defaults);
  }
  parser(e, t) {
    return w.parse(e, t ?? this.defaults);
  }
  parseMarkdown(e) {
    return (n, s) => {
      let r = { ...s }, o = { ...this.defaults, ...r }, i = this.onError(!!o.silent, !!o.async);
      if (this.defaults.async === true && r.async === false)
        return i(new Error("marked(): The async option was set to true by an extension. Remove async: false from the parse options object to return a Promise."));
      if (typeof n > "u" || n === null)
        return i(new Error("marked(): input parameter is undefined or null"));
      if (typeof n != "string")
        return i(new Error("marked(): input parameter is of type " + Object.prototype.toString.call(n) + ", string expected"));
      if (o.hooks && (o.hooks.options = o, o.hooks.block = e), o.async)
        return (async () => {
          let l = o.hooks ? await o.hooks.preprocess(n) : n, h = await (o.hooks ? await o.hooks.provideLexer(e) : e ? O.lex : O.lexInline)(l, o), p = o.hooks ? await o.hooks.processAllTokens(h) : h;
          o.walkTokens && await Promise.all(this.walkTokens(p, o.walkTokens));
          let g = await (o.hooks ? await o.hooks.provideParser(e) : e ? w.parse : w.parseInline)(p, o);
          return o.hooks ? await o.hooks.postprocess(g) : g;
        })().catch(i);
      try {
        o.hooks && (n = o.hooks.preprocess(n));
        let u = (o.hooks ? o.hooks.provideLexer(e) : e ? O.lex : O.lexInline)(n, o);
        o.hooks && (u = o.hooks.processAllTokens(u)), o.walkTokens && this.walkTokens(u, o.walkTokens);
        let p = (o.hooks ? o.hooks.provideParser(e) : e ? w.parse : w.parseInline)(u, o);
        return o.hooks && (p = o.hooks.postprocess(p)), p;
      } catch (l) {
        return i(l);
      }
    };
  }
  onError(e, t) {
    return (n) => {
      if (n.message += `
Please report this to https://github.com/markedjs/marked.`, e) {
        let s = "<p>An error occurred:</p><pre>" + P(n.message + "", true) + "</pre>";
        return t ? Promise.resolve(s) : s;
      }
      if (t)
        return Promise.reject(n);
      throw n;
    };
  }
};
var q = new J;
function m(a, e) {
  return q.parse(a, e);
}
m.options = m.setOptions = function(a) {
  return q.setOptions(a), m.defaults = q.defaults, ee(m.defaults), m;
};
m.getDefaults = v;
m.defaults = y;
function zt(...a) {
  return q.use(...a), m.defaults = q.defaults, ee(m.defaults), m;
}
m.use = zt;
m.walkTokens = function(a, e) {
  return q.walkTokens(a, e);
};
m.parseInline = q.parseInline;
m.Parser = w;
m.parser = w.parse;
m.Renderer = L;
m.TextRenderer = M;
m.Lexer = O;
m.lexer = O.lex;
m.Tokenizer = _;
m.Hooks = A;
m.parse = m;
var Tn = m.options;
var On = m.setOptions;
var wn = m.walkTokens;
var Pn = m.parseInline;
var Sn = w.parse;
var _n = O.lex;
export {
  EventStore,
  NostrIDB,
  RelayPool,
  decode as decodePointer,
  getCommentReplyPointer,
  getInboxes,
  getProfileContent,
  getZapAmount,
  getZapRequest,
  getZapSender,
  isFromCache,
  isValidComment,
  isValidZap,
  markFromCache,
  _n as markdownTokens,
  normalizeURL,
  npubEncode,
  persistEventsToCache,
  verifyEvent
};
