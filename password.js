(() => {
  "use strict";
  const sets = {
    upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lower: "abcdefghijklmnopqrstuvwxyz",
    number: "0123456789",
    symbol: "!@#$%^&*()-_+=?"
  };

  function categories(length, enabled, excludeSimilar) {
    if (!Number.isInteger(length) || length < 8 || length > 64)
      throw new RangeError("密码长度须为 8 至 64 的整数");
    if (!Array.isArray(enabled) || !enabled.length)
      throw new TypeError("请至少选择一种字符");
    return [...new Set(enabled)].map(key => {
      if (typeof key !== "string" || !Object.prototype.hasOwnProperty.call(sets, key))
        throw new TypeError("未知字符类型");
      return excludeSimilar ? sets[key].replace(/[0Oo1Il]/g, "") : sets[key];
    });
  }

  function generate(length, enabled, excludeSimilar = false) {
    const groups = categories(length, enabled, excludeSimilar);
    const alphabet = groups.join("");
    const limit = 256 - (256 % alphabet.length);
    const bytes = new Uint8Array(128);
    if (!window.crypto || typeof window.crypto.getRandomValues !== "function")
      throw new Error("当前浏览器不支持安全随机数");
    let candidate = "";
    for (let batch = 0; batch < 128; batch++) {
      window.crypto.getRandomValues(bytes);
      for (const byte of bytes) {
        // Keep only complete multiples of the alphabet size to avoid modulo bias.
        if (byte >= limit) continue;
        candidate += alphabet[byte % alphabet.length];
        if (candidate.length !== length) continue;
        // Reject the entire draw so all valid passwords remain equiprobable.
        if (groups.every(group => [...candidate].some(ch => group.includes(ch))))
          return candidate;
        candidate = "";
      }
    }
    throw new Error("随机数生成异常，请重试");
  }

  function entropy(length, enabled, excludeSimilar = false) {
    const groups = categories(length, enabled, excludeSimilar);
    // Inclusion-exclusion counts strings containing every requested group.
    function count(i, size) {
      if (i === groups.length) return size ** length;
      return count(i + 1, size + groups[i].length) - count(i + 1, size);
    }
    return Math.log2(count(0, 0));
  }

  window.CatKeys = Object.freeze({ generate, entropy });
})();
