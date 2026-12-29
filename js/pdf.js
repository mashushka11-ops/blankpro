(function (global) {
  // Порядок значений: верх, право, низ, лево (в мм).
  const PAGE_MARGIN = new Array(10, 18, 12, 20);
  const CONTENT_WIDTH_MM = 170;
  const CONTENT_HEIGHT_MM = 252;
  // html2pdf.js принимает массив полей в порядке: верх, лево, низ, право.
  const HTML2PDF_MARGIN = new Array(
    PAGE_MARGIN.at(0),
    PAGE_MARGIN.at(3),
    PAGE_MARGIN.at(2),
    PAGE_MARGIN.at(1)
  );

  function sourceSheet() {
    const area = document.getElementById("print-area");
    if (area) return area.querySelector(".a4-sheet") || area;
    return document.getElementById("document-sheet");
  }

  function createPageBreak() {
    const pageBreak = document.createElement("div");
    pageBreak.className = "html2pdf__page-break";
    pageBreak.setAttribute("aria-hidden", "true");
    pageBreak.style.cssText =
      "display:block;width:100%;height:0;min-height:0;margin:0;padding:0;overflow:hidden;border:0;font-size:0;line-height:0;";
    return pageBreak;
  }

  function isSection7Heading(el) {
    if (!el || el.tagName !== "H2") return false;
    const text = String(el.textContent || "").trim();
    return /^7\./.test(text) || /^7\s/.test(text);
  }

  function removeEmptySpacersBefore(container, el) {
    let prev = el.previousElementSibling;
    while (prev) {
      const tag = prev.tagName;
      const isEmpty =
        (tag === "DIV" || tag === "P" || tag === "SPAN") &&
        String(prev.textContent || "").trim() === "";
      if (!isEmpty) break;
      const toRemove = prev;
      prev = prev.previousElementSibling;
      toRemove.parentNode.removeChild(toRemove);
    }
  }

  function resetTopSpacing(el) {
    el.style.setProperty("margin-top", "0px", "important");
    el.style.setProperty("padding-top", "0px", "important");
  }

  function unlockHeights(root) {
    if (!root) return;
    root.style.setProperty("overflow", "visible", "important");
    root.style.setProperty("height", "auto", "important");
    root.style.setProperty("max-height", "none", "important");
    root.style.setProperty("min-height", "0", "important");
    root.querySelectorAll("*").forEach(function (el) {
      el.style.setProperty("overflow", "visible", "important");
      el.style.setProperty("max-height", "none", "important");
      if (el.classList && el.classList.contains("html2pdf__page-break")) {
        el.style.setProperty("height", "0", "important");
        el.style.setProperty("min-height", "0", "important");
      } else {
        el.style.setProperty("height", "auto", "important");
        el.style.setProperty("min-height", "0", "important");
      }
    });
  }

  function insertSmartPageBreaks(container) {
    const containerWidth = container.getBoundingClientRect().width || container.offsetWidth;
    const pxPerMm = containerWidth / CONTENT_WIDTH_MM;
    const maxPageHeightPx = (CONTENT_HEIGHT_MM - 2) * pxPerMm;
    const blocks = Array.from(container.children);

    let pageStartTop = container.getBoundingClientRect().top;
    for (let i = 0; i < blocks.length; i += 1) {
      const el = blocks[i];
      if (!el || !el.parentNode) continue;
      const rect = el.getBoundingClientRect();
      const isHeading = el.tagName === "H1" || el.tagName === "H2" || el.tagName === "H3";
      const nextEl = blocks[i + 1];

      if (isSection7Heading(el)) {
        removeEmptySpacersBefore(container, el);
        if (rect.top > pageStartTop + 5) {
          container.insertBefore(createPageBreak(), el);
          resetTopSpacing(el);
          pageStartTop = el.getBoundingClientRect().top;
        }
        continue;
      }

      let bottomEdge = rect.bottom;
      if (isHeading && nextEl) {
        bottomEdge = nextEl.getBoundingClientRect().bottom;
      }

      if (rect.top > pageStartTop + 5 && bottomEdge - pageStartTop > maxPageHeightPx) {
        container.insertBefore(createPageBreak(), el);
        resetTopSpacing(el);
        pageStartTop = el.getBoundingClientRect().top;
      }
    }
  }

  function preparePdfClone(clone) {
    clone.removeAttribute("id");
    clone.classList.add("is-pdf-render");
    clone.style.setProperty("width", CONTENT_WIDTH_MM + "mm", "important");
    clone.style.setProperty("min-width", CONTENT_WIDTH_MM + "mm", "important");
    clone.style.setProperty("max-width", CONTENT_WIDTH_MM + "mm", "important");
    clone.style.setProperty("min-height", "0", "important");
    clone.style.setProperty("height", "auto", "important");
    clone.style.setProperty("max-height", "none", "important");
    clone.style.setProperty("margin", "0", "important");
    // ВАЖНО: добавляем padding-bottom чтобы html2canvas не срезал нижние строки
    clone.style.setProperty("padding", "0 0 24px 0", "important");
    clone.style.setProperty("box-shadow", "none", "important");
    clone.style.setProperty("background", "#ffffff", "important");
    clone.style.setProperty("box-sizing", "border-box", "important");
    clone.style.setProperty("overflow", "visible", "important");
    unlockHeights(clone);

    clone.querySelectorAll("*").forEach(function (el) {
      el.style.setProperty("box-sizing", "border-box", "important");
      el.style.setProperty("max-width", "100%", "important");
      el.style.setProperty("min-width", "0", "important");
      el.style.setProperty("overflow-wrap", "anywhere", "important");
    });

    // Запрещаем разрывы внутри абзацев, заголовков и блоков подписей
    clone.querySelectorAll("p, h2, .signature-section, .sign-columns, .sign-col").forEach(function (el) {
      el.style.setProperty("page-break-inside", "avoid", "important");
      el.style.setProperty("break-inside", "avoid", "important");
    });

    clone.querySelectorAll("p").forEach(function (el) {
      el.style.setProperty("page-break-inside", "avoid", "important");
      el.style.setProperty("break-inside", "avoid", "important");
      if (!el.closest(".meta-row")) {
        el.style.textAlign = "left";
      }
      el.style.wordSpacing = "normal";
      el.style.letterSpacing = "normal";
    });

    clone.querySelectorAll("tr, td, th, table, div, section, article").forEach(function (el) {
      el.style.setProperty("page-break-inside", "auto", "important");
      el.style.setProperty("break-inside", "auto", "important");
    });

    clone.querySelectorAll("div, span, td").forEach(function (el) {
      if (!el.closest(".meta-row")) {
        el.style.textAlign = "left";
      }
      el.style.wordSpacing = "normal";
      el.style.letterSpacing = "normal";
    });

    clone
      .querySelectorAll(".signature-section, .signature-block, .sign-grid, .sign-block, .sign-footer, .sign-col, .sign-columns")
      .forEach(function (el) {
        el.style.setProperty("overflow", "visible", "important");
        el.style.setProperty("height", "auto", "important");
        el.style.setProperty("max-height", "none", "important");
        el.style.setProperty("min-height", "0", "important");
        // Добавляем padding-bottom к блоку подписей
        if (el.classList.contains("signature-section")) {
          el.style.setProperty("padding-bottom", "18px", "important");
        }
      });

    const metaRow = clone.querySelector(".meta-row");
    if (metaRow) {
      metaRow.style.setProperty("width", "100%", "important");
      metaRow.style.setProperty("max-width", "100%", "important");
      metaRow.style.setProperty("box-sizing", "border-box", "important");
      if (metaRow.lastElementChild) {
        metaRow.lastElementChild.style.textAlign = "right";
      }
    }

    clone.querySelectorAll(".field-empty").forEach(function (el) {
      el.style.background = "transparent";
      el.style.color = "inherit";
      el.style.padding = "0";
    });
  }

  function downloadPdf(filename) {
    const sheet = sourceSheet();
    if (!sheet) {
      global.alert("Не найден лист документа для сохранения в PDF.");
      return Promise.resolve();
    }
    if (!global.html2pdf) {
      global.alert("Не удалось загрузить библиотеку PDF. Проверьте подключение к интернету и обновите страницу.");
      return Promise.resolve();
    }

    const clone = sheet.cloneNode(true);
    preparePdfClone(clone);

    const holder = document.createElement("div");
    holder.setAttribute("aria-hidden", "true");
    holder.style.position = "fixed";
    holder.style.left = "-10000px";
    holder.style.top = "0";
    holder.style.width = CONTENT_WIDTH_MM + "mm";
    holder.style.minWidth = CONTENT_WIDTH_MM + "mm";
    holder.style.maxWidth = CONTENT_WIDTH_MM + "mm";
    holder.style.height = "auto";
    holder.style.maxHeight = "none";
    holder.style.minHeight = "0";
    holder.style.overflow = "visible";
    holder.style.boxSizing = "border-box";
    holder.style.background = "#ffffff";
    holder.appendChild(clone);
    document.body.appendChild(holder);

    unlockHeights(clone);
    insertSmartPageBreaks(clone);
    unlockHeights(clone);

    // Вычисляем высоту с запасом +60px чтобы html2canvas не срезал низ
    const cloneHeight = clone.getBoundingClientRect().height || clone.offsetHeight;
    const windowHeight = cloneHeight + 60;

    const options = {
      margin: HTML2PDF_MARGIN,
      filename: filename || "dokument.pdf",
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        scrollX: 0,
        scrollY: 0,
        windowHeight: windowHeight,
      },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: {
        mode: ["legacy"],
        before: ".html2pdf__page-break",
      },
    };

    return global
      .html2pdf()
      .set(options)
      .from(clone)
      .save()
      .then(function () {
        holder.remove();
      })
      .catch(function () {
        holder.remove();
        global.alert("Не удалось сформировать PDF. Попробуйте ещё раз или воспользуйтесь кнопкой «Печать».");
      });
  }

  function bind(options) {
    const opts = options || {};
    const pdfBtn = document.getElementById(opts.pdfButtonId || "download-pdf");
    const printBtn = document.getElementById(opts.printButtonId || "print-doc");
    const filename = opts.filename || document.body.getAttribute("data-pdf-name") || "dokument.pdf";

    if (pdfBtn) {
      pdfBtn.addEventListener("click", function () {
        pdfBtn.disabled = true;
        downloadPdf(filename).finally(function () {
          pdfBtn.disabled = false;
        });
      });
    }

    if (printBtn) {
      printBtn.addEventListener("click", function () {
        global.print();
      });
    }
  }

  global.BlankProPdf = {
    download: downloadPdf,
    bind: bind,
  };
})(window);