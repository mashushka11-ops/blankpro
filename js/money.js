(function (global) {
  const ONES_M = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];
  const ONES_F = ["", "одна", "две", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];
  const TEENS = [
    "десять",
    "одиннадцать",
    "двенадцать",
    "тринадцать",
    "четырнадцать",
    "пятнадцать",
    "шестнадцать",
    "семнадцать",
    "восемнадцать",
    "девятнадцать",
  ];
  const TENS = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
  const HUNDREDS = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];

  const SCALES = [
    { value: 1000000000, forms: ["миллиард", "миллиарда", "миллиардов"], feminine: false },
    { value: 1000000, forms: ["миллион", "миллиона", "миллионов"], feminine: false },
    { value: 1000, forms: ["тысяча", "тысячи", "тысяч"], feminine: true },
  ];

  function morph(n, forms) {
    const n100 = Math.abs(n) % 100;
    const n10 = n100 % 10;
    if (n100 > 10 && n100 < 20) return forms[2];
    if (n10 > 1 && n10 < 5) return forms[1];
    if (n10 === 1) return forms[0];
    return forms[2];
  }

  function triadToWords(num, feminine) {
    const n = Number(num) || 0;
    if (!n) return "";
    const parts = [];
    const h = Math.floor(n / 100);
    const t = Math.floor((n % 100) / 10);
    const o = n % 10;
    if (h) parts.push(HUNDREDS[h]);
    if (t === 1) {
      parts.push(TEENS[o]);
    } else {
      if (t) parts.push(TENS[t]);
      if (o) parts.push((feminine ? ONES_F : ONES_M)[o]);
    }
    return parts.join(" ");
  }

  function integerToWords(value) {
    let n = Math.floor(Math.abs(Number(value) || 0));
    if (n === 0) return "ноль";
    const parts = [];
    SCALES.forEach(function (scale) {
      const count = Math.floor(n / scale.value);
      if (count) {
        parts.push(triadToWords(count, scale.feminine));
        parts.push(morph(count, scale.forms));
        n %= scale.value;
      }
    });
    if (n) parts.push(triadToWords(n, false));
    return parts.join(" ").replace(/\s+/g, " ").trim();
  }

  function capitalize(text) {
    if (!text) return "";
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function parseAmount(raw) {
    if (raw === null || raw === undefined) return null;
    const normalized = String(raw).replace(/\s/g, "").replace(",", ".");
    if (!normalized) return null;
    const num = Number(normalized);
    if (!Number.isFinite(num) || num < 0) return null;
    return Math.round(num * 100) / 100;
  }

  function formatNumber(amount) {
    const parsed = parseAmount(amount);
    if (parsed === null) return "";
    return new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: parsed % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(parsed);
  }

  function rublesInWords(amount) {
    const parsed = parseAmount(amount);
    if (parsed === null) return "";
    const rubles = Math.floor(parsed);
    const kopecks = Math.round((parsed - rubles) * 100);
    const words = capitalize(integerToWords(rubles));
    const rubWord = morph(rubles, ["рубль", "рубля", "рублей"]);
    const kopWord = morph(kopecks, ["копейка", "копейки", "копеек"]);
    const kopPadded = String(kopecks).padStart(2, "0");
    return formatNumber(rubles) + " (" + words + ") " + rubWord + " " + kopPadded + " " + kopWord;
  }

  function parseDateParts(value) {
    if (!value) return null;
    const raw = String(value).trim();
    let day;
    let month;
    let year;
    const ru = raw.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (ru) {
      day = Number(ru[1]);
      month = Number(ru[2]);
      year = Number(ru[3]);
    } else if (iso) {
      year = Number(iso[1]);
      month = Number(iso[2]);
      day = Number(iso[3]);
    } else {
      return null;
    }
    if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1997 || year > 2100) return null;
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      return null;
    }
    return { day: day, month: month, year: year };
  }

  function formatDateRu(value) {
    const parts = parseDateParts(value);
    if (!parts) return "";
    const months = [
      "января",
      "февраля",
      "марта",
      "апреля",
      "мая",
      "июня",
      "июля",
      "августа",
      "сентября",
      "октября",
      "ноября",
      "декабря",
    ];
    const day = String(parts.day).padStart(2, "0");
    return "«" + day + "» " + months[parts.month - 1] + " " + parts.year + " г.";
  }

  global.BlankProMoney = {
    parseAmount: parseAmount,
    formatNumber: formatNumber,
    rublesInWords: rublesInWords,
    integerToWords: integerToWords,
    formatDateRu: formatDateRu,
    parseDateParts: parseDateParts,
    morph: morph,
  };
})(window);
