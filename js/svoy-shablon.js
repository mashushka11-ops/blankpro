(function () {
  const STORAGE_KEY = "blankpro.customTemplate";
  const TOKEN_RE = /(\{\{\s*([^{}]+?)\s*\}\}|\[\s*([^\[\]]+?)\s*\]|_{3,})/g;
  const money = window.BlankProMoney;

  const state = {
    template: "",
    values: {},
    fields: [],
    tokens: [],
  };

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function parseTemplate(text) {
    const tokens = [];
    const fields = [];
    const seen = {};
    let blankCount = 0;
    let lastIndex = 0;
    let match;
    TOKEN_RE.lastIndex = 0;

    while ((match = TOKEN_RE.exec(text))) {
      if (match.index > lastIndex) {
        tokens.push({ type: "text", value: text.slice(lastIndex, match.index) });
      }

      if (match[0].charAt(0) === "_") {
        blankCount += 1;
        const key = "blank_" + blankCount;
        fields.push({ key: key, label: "Пропуск " + blankCount, raw: match[0] });
        tokens.push({ type: "field", key: key, raw: match[0] });
      } else {
        const label = String(match[2] || match[3] || "").trim();
        const key = "name_" + label.toLowerCase();
        if (!seen[key]) {
          seen[key] = true;
          fields.push({ key: key, label: label, raw: match[0] });
        }
        tokens.push({ type: "field", key: key, raw: match[0] });
      }

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      tokens.push({ type: "text", value: text.slice(lastIndex) });
    }

    return { tokens: tokens, fields: fields };
  }

  function fieldValue(key) {
    return String(state.values[key] || "").trim();
  }

  function filledText() {
    return state.tokens
      .map(function (token) {
        if (token.type === "text") return token.value;
        return fieldValue(token.key) || token.raw;
      })
      .join("");
  }

  function renderPreview() {
    const sheet = document.getElementById("document-sheet");
    if (!sheet) return;
    if (!state.template.trim()) {
      sheet.innerHTML = '<span class="placeholder">Здесь появится текст вашего документа.</span>';
      return;
    }
    sheet.innerHTML = state.tokens
      .map(function (token) {
        if (token.type === "text") return escapeHtml(token.value);
        const value = fieldValue(token.key);
        if (value) return escapeHtml(value);
        return '<span class="field-empty">' + escapeHtml(token.raw) + "</span>";
      })
      .join("");
  }

  function renderFields() {
    const box = document.getElementById("fields-box");
    if (!box) return;
    if (!state.fields.length) {
      box.innerHTML = '<p class="text-sm text-slate-500">Поля появятся, когда в тексте будут метки [ФИО], {{Дата}} или пропуски ___.</p>';
      return;
    }

    box.innerHTML = state.fields
      .map(function (field) {
        const value = state.values[field.key] || "";
        return (
          "<div>" +
          '<label class="field-label" for="field-' +
          field.key +
          '">' +
          escapeHtml(field.label) +
          "</label>" +
          '<input class="field-input" id="field-' +
          field.key +
          '" data-field-key="' +
          field.key +
          '" value="' +
          escapeHtml(value) +
          '" />' +
          "</div>"
        );
      })
      .join("");
  }

  function syncAmountWords() {
    const amountField = state.fields.find(function (field) {
      return field.label.toLowerCase() === "сумма";
    });
    const wordsField = state.fields.find(function (field) {
      return field.label.toLowerCase() === "сумма прописью";
    });
    if (!amountField || !wordsField || !money) return;
    const words = money.rublesInWords(state.values[amountField.key]);
    if (words) state.values[wordsField.key] = words;
  }

  function applyTemplate(text, keepValues) {
    state.template = text;
    const parsed = parseTemplate(text);
    state.tokens = parsed.tokens;
    state.fields = parsed.fields;
    if (!keepValues) {
      const nextValues = {};
      state.fields.forEach(function (field) {
        if (state.values[field.key]) nextValues[field.key] = state.values[field.key];
      });
      state.values = nextValues;
    }
    syncAmountWords();
    renderFields();
    renderPreview();
  }

  function insertAtCursor(text) {
    const area = document.getElementById("template-text");
    const start = area.selectionStart || 0;
    const end = area.selectionEnd || 0;
    area.value = area.value.slice(0, start) + text + area.value.slice(end);
    const caret = start + text.length;
    area.focus();
    area.setSelectionRange(caret, caret);
    applyTemplate(area.value, true);
  }

  function setStatus(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text || "";
  }

  function readTextFile(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () {
        resolve(String(reader.result || ""));
      };
      reader.onerror = reject;
      reader.readAsText(file, "UTF-8");
    });
  }

  function readDocxFile(file) {
    if (!window.mammoth) {
      return Promise.reject(new Error("mammoth"));
    }
    return file.arrayBuffer().then(function (buffer) {
      return window.mammoth.extractRawText({ arrayBuffer: buffer });
    }).then(function (result) {
      return String(result.value || "");
    });
  }

  async function handleFile(file) {
    if (!file) return;
    const name = file.name.toLowerCase();
    try {
      let text = "";
      if (name.endsWith(".txt")) {
        text = await readTextFile(file);
      } else if (name.endsWith(".docx")) {
        text = await readDocxFile(file);
      } else {
        setStatus("file-status", "Поддерживаются только файлы .docx и .txt.");
        return;
      }
      const area = document.getElementById("template-text");
      area.value = text;
      applyTemplate(text, false);
      setStatus("file-status", "Файл «" + file.name + "» загружен. Текст можно править ниже.");
    } catch (error) {
      setStatus("file-status", "Не удалось прочитать файл. Проверьте формат и подключение к интернету.");
    }
  }

  function saveTemplate() {
    const payload = {
      template: state.template,
      values: state.values,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    setStatus("save-status", "Бланк сохранён в этом браузере и откроется при следующем визите.");
  }

  function restoreTemplate() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const payload = JSON.parse(raw);
      const area = document.getElementById("template-text");
      area.value = payload.template || "";
      state.values = payload.values || {};
      applyTemplate(area.value, true);
      if (area.value) {
        setStatus("save-status", "Загружен бланк, сохранённый ранее в этом браузере.");
      }
    } catch (error) {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  async function downloadDocx() {
    if (!window.docx || !window.saveAs) {
      window.alert("Не удалось загрузить библиотеку формирования Word. Проверьте подключение к интернету и обновите страницу.");
      return;
    }
    const text = filledText() || " ";
    const children = text.split(/\n/).map(function (line) {
      return new docx.Paragraph({
        spacing: { after: 120, line: 276 },
        children: [
          new docx.TextRun({
            text: line,
            font: "Times New Roman",
            size: 24,
          }),
        ],
      });
    });

    const doc = new docx.Document({
      sections: [
        {
          properties: {
            page: {
              size: { width: 11906, height: 16838 },
              margin: { top: 1134, right: 850, bottom: 1134, left: 1418 },
            },
          },
          children: children,
        },
      ],
    });

    const blob = await docx.Packer.toBlob(doc);
    saveAs(blob, "svoy-dokument.docx");
  }

  function bindDropzone() {
    const zone = document.getElementById("dropzone");
    const input = document.getElementById("file-input");
    zone.addEventListener("click", function () {
      input.click();
    });
    zone.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        input.click();
      }
    });
    input.addEventListener("change", function () {
      handleFile(input.files && input.files[0]);
      input.value = "";
    });
    ["dragenter", "dragover"].forEach(function (name) {
      zone.addEventListener(name, function (event) {
        event.preventDefault();
        zone.classList.add("is-dragover");
      });
    });
    ["dragleave", "drop"].forEach(function (name) {
      zone.addEventListener(name, function (event) {
        event.preventDefault();
        zone.classList.remove("is-dragover");
      });
    });
    zone.addEventListener("drop", function (event) {
      const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      handleFile(file);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    bindDropzone();
    restoreTemplate();
    applyTemplate(document.getElementById("template-text").value, true);

    document.getElementById("template-text").addEventListener("input", function (event) {
      applyTemplate(event.target.value, true);
    });

    document.getElementById("hint-bar").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-insert]");
      if (btn) insertAtCursor(btn.getAttribute("data-insert"));
    });

    document.getElementById("fields-box").addEventListener("input", function (event) {
      const key = event.target.getAttribute("data-field-key");
      if (!key) return;
      state.values[key] = event.target.value;
      syncAmountWords();
      const wordsField = state.fields.find(function (field) {
        return field.label.toLowerCase() === "сумма прописью";
      });
      if (wordsField) {
        const wordsInput = document.getElementById("field-" + wordsField.key);
        if (wordsInput) wordsInput.value = state.values[wordsField.key] || "";
      }
      renderPreview();
    });

    document.getElementById("save-template").addEventListener("click", saveTemplate);
    document.getElementById("download-docx").addEventListener("click", downloadDocx);
    if (window.BlankProPdf) window.BlankProPdf.bind({ filename: "svoy-dokument.pdf" });
  });
})();
