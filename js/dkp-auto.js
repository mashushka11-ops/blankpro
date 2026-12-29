(function () {
  const money = window.BlankProMoney;
  const BLANK = "________________";

  function val(id) {
    const el = document.getElementById(id);
    return el ? String(el.value || "").trim() : "";
  }

  function show(value, fallback) {
    return value ? value : fallback || BLANK;
  }

  function compactValue(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function isValidBirthDate(value) {
    const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(String(value || "").trim());
    if (!m) return false;
    const day = Number(m[1]);
    const month = Number(m[2]);
    const year = Number(m[3]);
    const dt = new Date(year, month - 1, day);
    if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) return false;
    const now = new Date();
    now.setHours(23, 59, 59, 999);
    return year >= 1920 && dt <= now;
  }

  function previewDate(value, kind) {
    if (kind === "birth") {
      return isValidBirthDate(value) ? money.formatDateRu(value) : "";
    }
    const masks = window.BlankProMasks;
    if (masks) {
      const allowed = kind === "issue" ? masks.isValidIssueDate(value) : masks.isValidDocumentDate(value);
      if (!allowed) return "";
    }
    return money.formatDateRu(value);
  }

  function bindBirthDateValidation() {
    ["sellerBirthDate", "buyerBirthDate"].forEach(function (id) {
      const input = document.getElementById(id);
      if (!input) return;
      function syncBirthState() {
        const raw = String(input.value || "").trim();
        const wrap = input.parentElement;
        const errEl = wrap ? wrap.querySelector(".field-error, .mask-error, [data-error-for], p.text-red-600, p.text-rose-600") : null;
        if (!raw) {
          input.classList.remove("is-invalid", "border-red-500", "border-rose-500");
          input.removeAttribute("aria-invalid");
          if (errEl) errEl.remove();
          return;
        }
        if (isValidBirthDate(raw)) {
          input.classList.remove("is-invalid", "border-red-500", "border-rose-500");
          input.removeAttribute("aria-invalid");
          if (errEl) errEl.remove();
        }
      }
      input.addEventListener("input", syncBirthState);
      input.addEventListener("blur", syncBirthState);
      input.addEventListener("change", syncBirthState);
    });
  }

  function passportLine(prefix) {
    const birthDate = previewDate(val(prefix + "BirthDate"), "birth");
    const series = compactValue(val(prefix + "PassportSeries")).replace(/\s/g, " ");
    const number = compactValue(val(prefix + "PassportNumber")).replace(/\s/g, " ");
    const issued = compactValue(val(prefix + "PassportIssued"));
    const date = previewDate(val(prefix + "PassportDate"), "issue");
    const code = compactValue(val(prefix + "PassportCode"));
    const parts = [];
    if (birthDate) parts.push("дата рождения: " + birthDate);
    if (series || number) {
      parts.push("паспорт серия " + show(series, "__") + " № " + show(number, "____"));
    } else {
      parts.push("паспорт серия ____ № ______");
    }
    if (issued) parts.push("выдан " + issued);
    if (date) parts.push(date);
    if (code) parts.push("код подразделения " + code);
    return parts.join(", ");
  }

  function collectData() {
    return {
      city: val("city"),
      contractDate: val("contractDate"),
      sellerName: val("sellerName"),
      sellerAddress: val("sellerAddress"),
      buyerName: val("buyerName"),
      buyerAddress: val("buyerAddress"),
      carBrand: val("carBrand"),
      carVin: val("carVin").toUpperCase(),
      carType: val("carType"),
      carCategory: val("carCategory"),
      carYear: val("carYear"),
      carColor: val("carColor"),
      carBody: val("carBody").toUpperCase(),
      carPlate: val("carPlate").toUpperCase(),
      ptsNumber: val("ptsNumber").toUpperCase(),
      ptsDate: val("ptsDate"),
      ptsIssued: val("ptsIssued"),
      stsNumber: val("stsNumber").toUpperCase(),
      stsDate: val("stsDate"),
      stsIssued: val("stsIssued"),
      carPrice: val("carPrice"),
      paymentMethod: val("paymentMethod"),
      keysCount: val("keysCount") || "2",
    };
  }

  function paymentText(code) {
    if (code === "transfer_on_sign") {
      return "Оплата стоимости Транспортного средства производится Покупателем путём безналичного перевода денежных средств на банковский счёт Продавца при подписании настоящего Договора.";
    }
    if (code === "paid_before") {
      return "Стоимость Транспортного средства оплачена Покупателем Продавцу в полном объёме до подписания настоящего Договора. Подписание Договора подтверждает факт полного расчёта между Сторонами.";
    }
    return "Оплата стоимости Транспортного средства производится Покупателем наличными денежными средствами при подписании настоящего Договора. Подписание Договора подтверждает получение Продавцом полной суммы оплаты.";
  }

  function moneyOrBlank(amount) {
    const words = money.rublesInWords(amount);
    return words || "________ (________________) рублей 00 копеек";
  }

  function docLine(number, dateVal, issued) {
    const numPart = show(number, "____________");
    const dateFormatted = previewDate(dateVal, "issue");
    const parts = [numPart];
    if (dateFormatted) parts.push("от " + dateFormatted);
    if (issued) parts.push("выдан " + issued);
    return parts.join(", ");
  }

  function buildBlocks(data) {
    const city = data.city ? "г. " + data.city.replace(/^г.\s*/i, " ") : "г. ____";
    const dateText = previewDate(data.contractDate, "document") || "«   » ______________ 20__ г.";
    const seller = show(data.sellerName, " __________________________ ");
    const buyer = show(data.buyerName, " __________________________ ");
    const ptsFull = docLine(data.ptsNumber, data.ptsDate, data.ptsIssued);
    const stsFull = docLine(data.stsNumber, data.stsDate, data.stsIssued);

    return [
      { type: "title", text: "Договор купли-продажи транспортного средства" },
      { type: "meta", left: city, right: dateText },
      {
        type: "p",
        text:
          seller +
          ", " +
          passportLine("seller") +
          ", зарегистрированный(ая) по адресу: " +
          show(data.sellerAddress) +
          ", именуемый(ая) в дальнейшем «Продавец», с одной стороны, и " +
          buyer +
          ", " +
          passportLine("buyer") +
          ", зарегистрированный(ая) по адресу: " +
          show(data.buyerAddress) +
          ", именуемый(ая) в дальнейшем «Покупатель», с другой стороны, совместно именуемые «Стороны», заключили настоящий Договор о нижеследующем:",
      },
      { type: "h", text: "1. Предмет договора" },
      {
        type: "p",
        text: "1.1. Продавец обязуется передать в собственность Покупателя, а Покупатель обязуется принять и оплатить следующее транспортное средство (далее — «Автомобиль»):",
      },
      {
        type: "carTable",
        rows: [
          ["Марка, модель ТС", show(data.carBrand)],
          ["Идентификационный номер (VIN)", show(data.carVin, "_________________")],
          ["Тип ТС / Категория", show(data.carType, "Легковой") + " / категория «" + show(data.carCategory, "B") + "»"],
          ["Год выпуска", show(data.carYear, "____") + " г."],
          ["Цвет кузова", show(data.carColor)],
          ["Номер кузова (шасси)", show(data.carBody, "Совпадает с VIN")],
          ["Государственный регистрационный знак", show(data.carPlate, "отсутствует")],
          ["Паспорт транспортного средства (ПТС)", ptsFull],
          ["Свидетельство о регистрации ТС (СТС)", stsFull],
        ],
      },
      {
        type: "p",
        text: "1.2. Продавец гарантирует, что на момент заключения настоящего Договора Автомобиль принадлежит Продавцу на праве собственности, никому не продан, не заложен, в споре, под арестом и запретом на регистрационные действия не состоит, правами третьих лиц не обременён.",
      },
      { type: "h", text: "2. Стоимость автомобиля и порядок расчётов" },
      {
        type: "p",
        text:
          "2.1. Стоимость Автомобиля согласована Сторонами и составляет " +
          moneyOrBlank(data.carPrice) +
          ". Цена является окончательной и изменению в одностороннем порядке не подлежит.",
      },
      { type: "p", text: "2.2. " + paymentText(data.paymentMethod) },
      { type: "h", text: "3. Передача автомобиля и переход права собственности" },
      {
        type: "p",
        text:
          "3.1. Одновременно с подписанием настоящего Договора Продавец передаёт Покупателю Автомобиль, относящиеся к нему документы (ПТС / выписку из ЭПТС, СТС), а также комплект ключей в количестве " +
          show(data.keysCount, "2") +
          " шт.",
      },
      {
        type: "p",
        text: "3.2. Покупатель осмотрел Автомобиль до подписания Договора, проверил его техническое состояние, комплектность и сверку идентификационных номеров. Претензий к состоянию Автомобиля Покупатель не имеет.",
      },
      {
        type: "p",
        text: "3.3. Право собственности на Автомобиль, а также риск его случайной гибели или повреждения переходят к Покупателю с момента подписания настоящего Договора.",
      },
      {
        type: "p",
        text: "3.4. Покупатель обязуется в течение 10 (десяти) календарных дней с даты подписания настоящего Договора обратиться в регистрационное подразделение ГИБДД для изменения регистрационных данных о собственнике Автомобиля.",
      },
      { type: "h", text: "4. Заключительные положения" },
      {
        type: "p",
        text: "4.1. Настоящий Договор составлен в трёх экземплярах, имеющих одинаковую юридическую силу: по одному экземпляру для Продавца и Покупателя, и один экземпляр для представления в органы ГИБДД.",
      },
      {
        type: "p",
        text: "4.2. Во всём остальном, что не предусмотрено настоящим Договором, Стороны руководствуются главой 30 Гражданского кодекса Российской Федерации.",
      },
      { type: "h", text: "Реквизиты и подписи сторон" },
      {
        type: "signs",
        leftTitle: "Продавец",
        leftLines: [seller, passportLine("seller"), "Адрес: " + show(data.sellerAddress)],
        rightTitle: "Покупатель",
        rightLines: [buyer, passportLine("buyer"), "Адрес: " + show(data.buyerAddress)],
      },
    ];
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderPreview() {
    const sheet = document.getElementById("document-sheet");
    if (!sheet) return;
    const blocks = buildBlocks(collectData());

    sheet.innerHTML = blocks
      .map(function (block, i) {
        if (block.type === "title") return "<h1>" + escapeHtml(block.text) + "</h1>";
        if (block.type === "h" && blocks[i + 1] && blocks[i + 1].type === "signs") {
          return "";
        }
        if (block.type === "h") return '<h2 style="page-break-after:avoid;break-after:avoid;">' + escapeHtml(block.text) + "</h2>";
        if (block.type === "meta") {
          return (
            '<div class="meta-row" style="width:98%;"><span>' +
            escapeHtml(block.left) +
            "</span><span>" +
            escapeHtml(block.right) +
            "</span></div>"
          );
        }
        if (block.type === "carTable") {
          const rowsHtml = block.rows
            .map(function (row) {
              return (
                '<div style="display:flex;align-items:stretch;width:100%;border-top:1px solid #334155;box-sizing:border-box;page-break-inside:avoid;break-inside:avoid;">' +
                '<div style="width:44%;padding:4px 8px 5px;font-weight:700;border-left:1px solid #334155;border-right:1px solid #334155;box-sizing:border-box;line-height:1.35;text-align:left;">' +
                escapeHtml(row[0]) +
                "</div>" +
                '<div style="width:56%;padding:4px 8px 5px;border-right:1px solid #334155;box-sizing:border-box;line-height:1.35;text-align:left;word-break:break-word;">' +
                escapeHtml(row[1]) +
                "</div>" +
                "</div>"
              );
            })
            .join("");
          return (
            '<div style="width:98%;border-bottom:1px solid #334155;margin:8px 0 12px;font-size:0.93em;box-sizing:border-box;page-break-inside:avoid;break-inside:avoid;">' +
            rowsHtml +
            "</div>"
          );
        }
        if (block.type === "signs") {
          // Таблица из 2 строк: первая — реквизиты, вторая — линии подписей.
          // Это гарантирует, что подписи обеих сторон всегда на одном уровне,
          // даже если количество строк реквизитов разное.
          function signDetailsCell(title, lines) {
            const linesHtml = lines
              .map(function (line) {
                return (
                  '<p style="margin:0 0 3px;text-indent:0;text-align:left;line-height:1.35;word-break:break-word;font-size:12pt;">' +
                  escapeHtml(line) +
                  "</p>"
                );
              })
              .join("");
            return (
              '<td style="width:48%;vertical-align:top;padding:0;overflow:visible;">' +
              '<p style="margin:0 0 6px;text-indent:0;text-align:left;font-size:12pt;font-weight:bold;">' +
              escapeHtml(title) +
              "</p>" +
              linesHtml +
              "</td>"
            );
          }

          function signLineCell() {
            return (
              '<td style="width:48%;vertical-align:bottom;padding-top:22px;overflow:visible;">' +
              '<p style="margin:0 0 4px;text-indent:0;text-align:left;letter-spacing:0;font-size:12pt;line-height:1.35;">_____________ / _________________ /</p>' +
              '<p style="margin:0;text-indent:0;font-size:9pt;color:#475569;text-align:left;line-height:1.35;">подпись / расшифровка ФИО</p>' +
              "</td>"
            );
          }

          return (
            '<div class="signature-section" style="width:98%;margin-top:12px;padding-bottom:12px;page-break-inside:avoid;break-inside:avoid;overflow:visible;height:auto;max-height:none;">' +
            '<h2 style="margin:12px 0 8px;">Реквизиты и подписи сторон</h2>' +
            '<table style="width:100%;border-collapse:collapse;table-layout:fixed;overflow:visible;">' +
            "<tbody>" +
            "<tr>" +
            signDetailsCell(block.leftTitle, block.leftLines) +
            '<td style="width:4%;"></td>' +
            signDetailsCell(block.rightTitle, block.rightLines) +
            "</tr>" +
            "<tr>" +
            signLineCell() +
            '<td style="width:4%;"></td>' +
            signLineCell() +
            "</tr>" +
            "</tbody>" +
            "</table>" +
            "</div>"
          );
        }
        return '<p style="width:98%;page-break-inside:avoid;break-inside:avoid;">' + escapeHtml(block.text) + "</p>";
      })
      .join("");
  }

  function updateHints() {
    const priceHint = document.getElementById("priceWordsHint");
    if (priceHint) priceHint.textContent = money.rublesInWords(val("carPrice"));
    const vinInput = document.getElementById("carVin");
    const vinCount = document.getElementById("vinCount");
    if (vinInput && vinCount) {
      const cleaned = vinInput.value.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "").slice(0, 17);
      if (vinInput.value !== cleaned) vinInput.value = cleaned;
      vinCount.textContent = cleaned.length + "/17";
    }
  }

  function paragraph(text, options) {
    const opts = options || {};
    return new docx.Paragraph({
      alignment: opts.align || docx.AlignmentType.JUSTIFIED,
      spacing: { after: 140, line: 276 },
      indent: opts.indent === false ? undefined : { firstLine: 567 },
      children: [
        new docx.TextRun({
          text: text,
          font: "Times New Roman",
          size: 24,
          bold: !!opts.bold,
        }),
      ],
    });
  }

  async function downloadDocx() {
    if (!window.docx || !window.saveAs) {
      window.alert("Не удалось загрузить библиотеку формирования Word. Проверьте подключение к интернету и обновите страницу.");
      return;
    }
    const blocks = buildBlocks(collectData());
    const children = [];
    const noBorder = { style: docx.BorderStyle.NONE, size: 0, color: "FFFFFF" };
    const invisibleBorders = {
      top: noBorder,
      bottom: noBorder,
      left: noBorder,
      right: noBorder,
      insideHorizontal: noBorder,
      insideVertical: noBorder,
    };

    blocks.forEach(function (block) {
      if (block.type === "title") {
        children.push(
          new docx.Paragraph({
            alignment: docx.AlignmentType.CENTER,
            spacing: { after: 240 },
            children: [new docx.TextRun({ text: block.text.toUpperCase(), bold: true, font: "Times New Roman", size: 28 })],
          })
        );
      } else if (block.type === "meta") {
        children.push(
          new docx.Table({
            width: { size: 100, type: docx.WidthType.PERCENTAGE },
            borders: invisibleBorders,
            rows: [
              new docx.TableRow({
                children: [
                  new docx.TableCell({
                    width: { size: 50, type: docx.WidthType.PERCENTAGE },
                    borders: invisibleBorders,
                    children: [paragraph(block.left, { indent: false, align: docx.AlignmentType.LEFT })],
                  }),
                  new docx.TableCell({
                    width: { size: 50, type: docx.WidthType.PERCENTAGE },
                    borders: invisibleBorders,
                    children: [paragraph(block.right, { indent: false, align: docx.AlignmentType.RIGHT })],
                  }),
                ],
              }),
            ],
          })
        );
      } else if (block.type === "h") {
        children.push(
          new docx.Paragraph({
            alignment: docx.AlignmentType.CENTER,
            spacing: { before: 200, after: 140 },
            children: [new docx.TextRun({ text: block.text.toUpperCase(), bold: true, font: "Times New Roman", size: 24 })],
          })
        );
      } else if (block.type === "carTable") {
        const thinBorder = { style: docx.BorderStyle.SINGLE, size: 4, color: "64748B" };
        const cellBorders = { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder };
        const tableRows = block.rows.map(function (row) {
          return new docx.TableRow({
            children: [
              new docx.TableCell({
                width: { size: 44, type: docx.WidthType.PERCENTAGE },
                borders: cellBorders,
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                children: [
                  new docx.Paragraph({
                    spacing: { after: 0 },
                    children: [new docx.TextRun({ text: row[0], bold: true, font: "Times New Roman", size: 22 })],
                  }),
                ],
              }),
              new docx.TableCell({
                width: { size: 56, type: docx.WidthType.PERCENTAGE },
                borders: cellBorders,
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                children: [
                  new docx.Paragraph({
                    spacing: { after: 0 },
                    children: [new docx.TextRun({ text: row[1], font: "Times New Roman", size: 22 })],
                  }),
                ],
              }),
            ],
          });
        });
        children.push(
          new docx.Table({
            width: { size: 100, type: docx.WidthType.PERCENTAGE },
            rows: tableRows,
          })
        );
      } else if (block.type === "signs") {
        function signCell(paragraphs) {
          return new docx.TableCell({
            width: { size: 50, type: docx.WidthType.PERCENTAGE },
            borders: invisibleBorders,
            margins: { top: 60, bottom: 60, left: 0, right: 200 },
            children: paragraphs,
          });
        }
        function detailParagraphs(title, lines) {
          const items = [paragraph(title, { bold: true, indent: false, align: docx.AlignmentType.LEFT })];
          lines.forEach(function (line) {
            items.push(paragraph(line, { indent: false, align: docx.AlignmentType.LEFT }));
          });
          return items;
        }
        children.push(
          new docx.Table({
            width: { size: 100, type: docx.WidthType.PERCENTAGE },
            borders: invisibleBorders,
            rows: [
              new docx.TableRow({
                children: [
                  signCell(detailParagraphs(block.leftTitle, block.leftLines)),
                  signCell(detailParagraphs(block.rightTitle, block.rightLines)),
                ],
              }),
              new docx.TableRow({
                children: [
                  signCell([
                    paragraph("____________________________", { indent: false, align: docx.AlignmentType.LEFT }),
                    paragraph("подпись / расшифровка", { indent: false, align: docx.AlignmentType.LEFT }),
                  ]),
                  signCell([
                    paragraph("____________________________", { indent: false, align: docx.AlignmentType.LEFT }),
                    paragraph("подпись / расшифровка", { indent: false, align: docx.AlignmentType.LEFT }),
                  ]),
                ],
              }),
            ],
          })
        );
      } else {
        children.push(paragraph(block.text));
      }
    });

    const doc = new docx.Document({
      sections: [
        {
          properties: {
            page: {
              size: { width: 11906, height: 16838 },
              margin: { top: 1000, right: 850, bottom: 1000, left: 1418 },
            },
          },
          children: children,
        },
      ],
    });

    const blob = await docx.Packer.toBlob(doc);
    saveAs(blob, "dkp-avtomobilya.docx");
  }

  function todayRu() {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return day + "." + month + "." + today.getFullYear();
  }

  function setDefaultDates() {
    const dateInput = document.getElementById("contractDate");
    if (dateInput && !dateInput.value) dateInput.value = todayRu();
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (window.BlankProMasks) window.BlankProMasks.bind(document.getElementById("dkp-form"));
    bindBirthDateValidation();
    setDefaultDates();

    const form = document.getElementById("dkp-form");
    if (form) {
      form.addEventListener("input", function () {
        updateHints();
        renderPreview();
      });
      form.addEventListener("change", function () {
        updateHints();
        renderPreview();
      });
    }

    const downloadBtn = document.getElementById("download-docx");
    if (downloadBtn) downloadBtn.addEventListener("click", downloadDocx);

    if (window.BlankProPdf) window.BlankProPdf.bind({ filename: "dkp-avtomobilya.pdf" });

    updateHints();
    renderPreview();
  });
})();