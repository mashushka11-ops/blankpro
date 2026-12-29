(function (global) {
  const DATE_ERROR = "Укажите корректную календарную дату";
  const DATE_INCOMPLETE = "Введите дату полностью в формате ДД.ММ.ГГГГ";
  const DATE_ISSUE_ERROR = "Дата выдачи не может быть в будущем (допустимо с 1997 г. по сегодня)";
  const PHONE_INCOMPLETE = "Введите полный номер телефона";
  const ISSUE_MIN = { day: 1, month: 10, year: 1997 };

  function digitsOnly(value, maxLen) {
    const digits = String(value || "").replace(/\D/g, "");
    return typeof maxLen === "number" ? digits.slice(0, maxLen) : digits;
  }

  function maskDeptCode(value) {
    const digits = digitsOnly(value, 6);
    if (digits.length > 3) return digits.slice(0, 3) + "-" + digits.slice(3);
    return digits;
  }

  function maskDate(value) {
    const digits = digitsOnly(value, 8);
    if (digits.length > 4) return digits.slice(0, 2) + "." + digits.slice(2, 4) + "." + digits.slice(4);
    if (digits.length > 2) return digits.slice(0, 2) + "." + digits.slice(2);
    return digits;
  }

  function maskCadastral(value) {
    const raw = String(value || "");
    let digitIndex = 0;
    let extraColonAt = null;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw.charAt(i);
      if (ch >= "0" && ch <= "9") digitIndex += 1;
      else if (ch === ":" && digitIndex > 4 && extraColonAt === null) extraColonAt = digitIndex;
    }

    const digits = digitsOnly(raw);
    const head = digits.slice(0, 4);
    const rest = digits.slice(4);
    let quarter = rest;
    let objectPart = "";
    let showObjectColon = false;

    if (extraColonAt !== null) {
      const quarterLen = Math.min(Math.max(extraColonAt - 4, 0), 7);
      quarter = rest.slice(0, quarterLen);
      objectPart = rest.slice(quarterLen, quarterLen + 6);
      showObjectColon = true;
    } else {
      quarter = rest.slice(0, 7);
    }

    if (!head.length) return "";
    if (head.length <= 2) return head.length === 2 ? head + ":" : head;
    if (head.length < 4) return head.slice(0, 2) + ":" + head.slice(2);
    let out = head.slice(0, 2) + ":" + head.slice(2, 4) + ":" + quarter;
    if (showObjectColon) out += ":" + objectPart;
    return out;
  }

  function normalizePhoneDigits(value) {
    let digits = digitsOnly(value);
    if (!digits) return "";
    if (digits.charAt(0) === "8") digits = "7" + digits.slice(1);
    else if (digits.charAt(0) !== "7") digits = "7" + digits;
    return digits.slice(0, 11);
  }

  function maskPhone(value) {
    const digits = normalizePhoneDigits(value);
    if (!digits) return "";
    const national = digits.slice(1);
    let out = "+7 (";
    out += national.slice(0, 3);
    if (national.length >= 3) out += ")";
    if (national.length > 3) out += " " + national.slice(3, 6);
    if (national.length > 6) out += "-" + national.slice(6, 8);
    if (national.length > 8) out += "-" + national.slice(8, 10);
    return out;
  }

  function phoneNationalBeforeCaret(input) {
    const value = String(input.value || "");
    const caret = input.selectionStart || 0;
    const beforeDigits = digitsOnly(value.slice(0, caret));
    const rawDigits = digitsOnly(value);
    const startedWithCountry =
      value.indexOf("+7") === 0 || rawDigits.charAt(0) === "7" || rawDigits.charAt(0) === "8";
    if (startedWithCountry && beforeDigits.length) return Math.max(beforeDigits.length - 1, 0);
    return beforeDigits.length;
  }

  function restorePhoneCaret(input, nationalBefore) {
    if (document.activeElement !== input) return;
    const value = input.value;
    if (!value) return;
    if (nationalBefore <= 0) {
      const open = value.indexOf("(");
      const pos = open >= 0 ? open + 1 : value.length;
      input.setSelectionRange(pos, pos);
      return;
    }
    let seen = 0;
    let skippedCountry = false;
    let pos = 0;
    while (pos < value.length) {
      if (/\d/.test(value.charAt(pos))) {
        if (!skippedCountry) skippedCountry = true;
        else {
          seen += 1;
          if (seen === nationalBefore) {
            pos += 1;
            break;
          }
        }
      }
      pos += 1;
    }
    if (seen >= nationalBefore) {
      while (pos < value.length && (value.charAt(pos) === ")" || value.charAt(pos) === " " || value.charAt(pos) === "-")) {
        pos += 1;
      }
    }
    input.setSelectionRange(pos, pos);
  }

  function applyPhoneMask(input, previousValue) {
    const raw = String(input.value || "");
    const digits = digitsOnly(raw);
    if (!digits) {
      input.value = "";
      return;
    }
    const normalized = normalizePhoneDigits(raw);
    const prev = String(previousValue || "");
    if (normalized.length <= 1 && prev.indexOf("+7") === 0 && raw.length < prev.length) {
      input.value = "";
      return;
    }
    const nationalBefore = phoneNationalBeforeCaret(input);
    input.value = maskPhone(raw);
    restorePhoneCaret(input, nationalBefore);
  }

  function validatePhoneInput(input, force) {
    const digits = normalizePhoneDigits(input.value);
    if (!digits) {
      clearInvalid(input);
      return true;
    }
    if (digits.length === 11) {
      clearInvalid(input);
      return true;
    }
    if (force) {
      setInvalid(input, PHONE_INCOMPLETE);
      return false;
    }
    return false;
  }

  function maskArea(value) {
    const raw = String(value || "").replace(/[^\d.,]/g, "");
    const firstSep = raw.search(/[.,]/);
    if (firstSep === -1) return raw.replace(/\D/g, "");
    const sep = raw.charAt(firstSep);
    const intPart = raw.slice(0, firstSep).replace(/\D/g, "");
    const frac = raw.slice(firstSep + 1).replace(/\D/g, "");
    return intPart + sep + frac;
  }

  function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function daysInMonth(month, year) {
    const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return days[month - 1] || 0;
  }

  function parseRuDate(value) {
    const match = String(value || "").trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (!match) return null;
    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);
    if (month < 1 || month > 12) return null;
    if (day < 1 || day > daysInMonth(month, year)) return null;
    return { day: day, month: month, year: year };
  }

  function dateKey(parts) {
    return parts.year * 10000 + parts.month * 100 + parts.day;
  }

  function todayParts() {
    const now = new Date();
    return { day: now.getDate(), month: now.getMonth() + 1, year: now.getFullYear() };
  }

  function isCalendarDate(value) {
    return !!parseRuDate(value);
  }

  function isValidDocumentDate(value) {
    const parts = parseRuDate(value);
    if (!parts) return false;
    return parts.year >= 2000 && parts.year <= 2100;
  }

  function isValidIssueDate(value) {
    const parts = parseRuDate(value);
    if (!parts) return false;
    const key = dateKey(parts);
    return key >= dateKey(ISSUE_MIN) && key <= dateKey(todayParts());
  }

  function isValidDate(value, kind) {
    return kind === "issue" ? isValidIssueDate(value) : isValidDocumentDate(value);
  }

  function dateKind(input) {
    return input.getAttribute("data-date-kind") === "issue" ? "issue" : "document";
  }

  function ensureErrorNode(input) {
    let node = input.parentElement.querySelector(".field-error");
    if (!node) {
      node = document.createElement("p");
      node.className = "field-error hidden";
      input.insertAdjacentElement("afterend", node);
    }
    return node;
  }

  function setInvalid(input, message) {
    input.classList.add("is-invalid", "border-red-500");
    const node = ensureErrorNode(input);
    node.textContent = message;
    node.classList.remove("hidden");
  }

  function clearInvalid(input) {
    input.classList.remove("is-invalid", "border-red-500");
    const node = input.parentElement.querySelector(".field-error");
    if (node) {
      node.textContent = "";
      node.classList.add("hidden");
    }
  }

  function dateErrorMessage(value, kind) {
    const digits = digitsOnly(value, 8);
    if (digits.length < 8) return DATE_INCOMPLETE;
    const masked = maskDate(digits);
    if (!isCalendarDate(masked)) return DATE_ERROR;
    if (kind === "document" && !isValidDocumentDate(masked)) return DATE_ERROR;
    if (kind === "issue" && !isValidIssueDate(masked)) return DATE_ISSUE_ERROR;
    return "";
  }

  function isPartialDateInvalid(value, kind) {
    const digits = digitsOnly(value, 8);
    if (digits.length >= 2) {
      const day = Number(digits.slice(0, 2));
      if (day < 1 || day > 31) return true;
    }
    if (digits.length >= 4) {
      const month = Number(digits.slice(2, 4));
      if (month < 1 || month > 12) return true;
    }
    if (digits.length === 8) return !!dateErrorMessage(maskDate(digits), kind);
    return false;
  }

  function validateDateInput(input, force) {
    const value = String(input.value || "").trim();
    const kind = dateKind(input);
    if (!value) {
      clearInvalid(input);
      return true;
    }
    const digits = digitsOnly(value, 8);
    if (force && digits.length < 8) {
      setInvalid(input, DATE_INCOMPLETE);
      return false;
    }
    if (isPartialDateInvalid(value, kind)) {
      setInvalid(input, digits.length < 8 ? DATE_ERROR : dateErrorMessage(value, kind) || DATE_ERROR);
      return false;
    }
    if (digits.length === 8) {
      const message = dateErrorMessage(value, kind);
      if (message) {
        setInvalid(input, message);
        return false;
      }
    }
    clearInvalid(input);
    return digits.length === 8 && isValidDate(value, kind);
  }

  function digitNeed(input) {
    return Number(input.getAttribute("data-digits") || 0);
  }

  function digitLengthMessage(need) {
    if (need === 4) return "Нужно 4 цифры";
    if (need === 6) return "Нужно 6 цифр";
    if (need === 9) return "Нужно 9 цифр";
    if (need === 10) return "Нужно 10 цифр";
    if (need === 12) return "Нужно 12 цифр";
    if (need === 13) return "Нужно 13 цифр";
    if (need === 15) return "Нужно 15 цифр";
    if (need === 20) return "Нужно 20 цифр";
    return "Нужно " + need + " цифр";
  }

  function updateCounter(input) {
    const need = digitNeed(input);
    if (!need || !input.id) return;
    const node = document.querySelector('[data-count-for="' + input.id + '"]');
    if (!node) return;
    const count = digitsOnly(input.value).length;
    node.textContent = count + "/" + need;
    const complete = count === need;
    node.classList.toggle("is-complete", complete);
    node.classList.toggle("text-emerald-600", complete);
  }

  function validateDigitLength(input, force) {
    const need = digitNeed(input);
    if (!need) return true;
    const count = digitsOnly(input.value).length;
    if (!count || count >= need) {
      clearInvalid(input);
      return true;
    }
    if (force) {
      setInvalid(input, digitLengthMessage(need));
      return false;
    }
    return false;
  }

  function focusNext(input, previousCount) {
    const nextId = input.getAttribute("data-next");
    const need = digitNeed(input);
    if (!nextId || !need) return;
    const count = digitsOnly(input.value).length;
    if (count === need && previousCount < need) {
      const next = document.getElementById(nextId);
      if (next) next.focus();
    }
  }

  function rememberCaret(input) {
    const caret = input.selectionStart || 0;
    return digitsOnly(input.value.slice(0, caret)).length;
  }

  function restoreCaret(input, digitsBefore) {
    if (document.activeElement !== input) return;
    const value = input.value;
    let pos = 0;
    let seen = 0;
    while (pos < value.length && seen < digitsBefore) {
      if (/\d/.test(value.charAt(pos))) seen += 1;
      pos += 1;
    }
    if (value.charAt(pos) === ":" || value.charAt(pos) === "-" || value.charAt(pos) === ".") pos += 1;
    input.setSelectionRange(pos, pos);
  }

  function applyMask(input, previousValue) {
    const type = input.getAttribute("data-mask");
    if (type === "phone") {
      applyPhoneMask(input, previousValue);
      return;
    }
    const digitsBefore = rememberCaret(input);
    if (type === "digits") {
      const max = Number(input.getAttribute("maxlength") || input.getAttribute("data-max") || 0) || undefined;
      input.value = digitsOnly(input.value, max);
    } else if (type === "amount") {
      input.value = digitsOnly(input.value);
    } else if (type === "area") {
      input.value = maskArea(input.value);
    } else if (type === "dept") {
      input.value = maskDeptCode(input.value);
    } else if (type === "date") {
      input.value = maskDate(input.value);
      validateDateInput(input, false);
    } else if (type === "cadastral") {
      input.value = maskCadastral(input.value);
    }
    restoreCaret(input, digitsBefore);
  }

  function bind(root) {
    const scope = root || document;
    scope.querySelectorAll("[data-mask]").forEach(function (input) {
      let previousDigits = digitsOnly(input.value).length;
      let previousValue = input.value;
      input.addEventListener("input", function () {
        const before = previousDigits;
        applyMask(input, previousValue);
        updateCounter(input);
        validateDigitLength(input, false);
        if (input.getAttribute("data-mask") === "phone") validatePhoneInput(input, false);
        focusNext(input, before);
        previousDigits = digitsOnly(input.value).length;
        previousValue = input.value;
      });
      input.addEventListener("paste", function () {
        window.setTimeout(function () {
          const before = previousDigits;
          applyMask(input, previousValue);
          updateCounter(input);
          validateDigitLength(input, false);
          if (input.getAttribute("data-mask") === "phone") validatePhoneInput(input, false);
          focusNext(input, before);
          previousDigits = digitsOnly(input.value).length;
          previousValue = input.value;
        }, 0);
      });
      if (input.getAttribute("data-mask") === "date") {
        input.addEventListener("blur", function () {
          validateDateInput(input, true);
        });
      }
      if (input.getAttribute("data-mask") === "phone") {
        input.addEventListener("blur", function () {
          validatePhoneInput(input, true);
        });
      }
      if (digitNeed(input)) {
        updateCounter(input);
        input.addEventListener("blur", function () {
          validateDigitLength(input, true);
        });
      }
    });
  }

  global.BlankProMasks = {
    digitsOnly: digitsOnly,
    maskDeptCode: maskDeptCode,
    maskDate: maskDate,
    maskCadastral: maskCadastral,
    maskArea: maskArea,
    maskPhone: maskPhone,
    normalizePhoneDigits: normalizePhoneDigits,
    isValidDate: isValidDate,
    isValidDocumentDate: isValidDocumentDate,
    isValidIssueDate: isValidIssueDate,
    bind: bind,
  };
})(window);
