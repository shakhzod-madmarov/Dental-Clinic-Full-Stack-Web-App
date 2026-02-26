export const normalizeText = (input = "") => {
  if (!input) return "";

  let s = String(input).toLowerCase();

  s = s.replace(/[`´‘’ʼ']/g, "");

  s = s.replace(/дж/g, "j");

  const map = {
    а: "a",
    б: "b",
    в: "v",
    г: "g",
    д: "d",
    е: "e",
    ё: "yo",
    ж: "j",
    з: "z",
    и: "i",
    й: "y",
    к: "k",
    л: "l",
    м: "m",
    н: "n",
    о: "o",
    п: "p",
    р: "r",
    с: "s",
    т: "t",
    у: "u",
    ф: "f",
    х: "x",
    ц: "s",
    ч: "ch",
    ш: "sh",
    щ: "sh",
    ъ: "",
    ы: "i",
    ь: "",
    э: "e",
    ю: "yu",
    я: "ya",
    қ: "k", 
    ғ: "g",
    ў: "o",
    ҳ: "h",
    ң: "ng",
    ӣ: "i",
    ӯ: "u",
  };

  let out = "";

  for (const ch of s) {
    if (map[ch] !== undefined) {
      out += map[ch];
      continue;
    }

    if (/[a-z0-9]/.test(ch)) {
      out += ch;
      continue;
    }

    if (/\s/.test(ch)) {
      out += " ";
      continue;
    }
  }

  out = out.replace(/q/g, "k");

  return out.replace(/\s+/g, " ").trim();
};
