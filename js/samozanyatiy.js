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

  function previewDate(value, kind) {
    const masks = window.BlankProMasks;
    if (masks) {
      const allowed = kind === "issue" ? masks.isValidIssueDate(value) : masks.isValidDocumentDate(value);
      if (!allowed) return "";
    }
    return money.formatDateRu(value);
  }

  function passportText(prefix) {
    const series = val(prefix + "PassportSeries");
    const number = val(prefix + "PassportNumber");
    const issued = val(prefix + "PassportIssued");
    const date = previewDate(val(prefix + "PassportDate"), "issue");
    const code = val(prefix + "PassportCode");
    const parts = ["паспорт серия " + show(series, "__") + " № " + show(number, "____")];
    if (issued) parts.push("выдан " + issued);
    if (date) parts.push(date);
    if (code) parts.push("код подразделения " + code);
    return parts.join(", ");
  }

  function bankDetails(prefix) {
    const account = val(prefix + "Account");
    const bankName = val(prefix + "BankName");
    const corrAccount = val(prefix + "CorrAccount");
    const bik = val(prefix + "Bik");
    const parts = [];
    if (account) parts.push("р/с " + account);
    if (bankName) parts.push("в банке " + bankName);
    if (corrAccount) parts.push("к/с " + corrAccount);
    if (bik) parts.push("БИК " + bik);
    return parts.join(", ");
  }

  function collectData() {
    return {
      city: val("city"),
      contractNumber: val("contractNumber"),
      contractDate: val("contractDate"),
      customerType: val("customerType") || "org",
      orgKind: val("orgKind") || "ooo",
      customerOrgName: val("customerOrgName"),
      customerInn: val("customerInn"),
      customerOgrn: val("customerOgrn"),
      customerSigner: val("customerSigner"),
      customerBasis: val("customerBasis"),
      customerOrgAddress: val("customerOrgAddress"),
      customerBank: bankDetails("customer"),
      customerPersonName: val("customerPersonName"),
      customerPersonAddress: val("customerPersonAddress"),
      executorName: val("executorName"),
      executorInn: val("executorInn"),
      executorAddress: val("executorAddress"),
      executorSbpPhone: val("executorSbpPhone"),
      executorBank: bankDetails("executor"),
      servicesText: val("servicesText"),
      serviceStart: val("serviceStart"),
      serviceEnd: val("serviceEnd"),
      servicePrice: val("servicePrice"),
      paymentOrder: val("paymentOrder") || "postpay",
      payDays: val("payDays") || "5",
    };
  }

  function customerTitle(data) {
    if (data.customerType === "person") return show(data.customerPersonName, "______________________________");
    return show(data.customerOrgName, "______________________________");
  }

  function customerPreamble(data) {
    if (data.customerType === "person") {
      return (
        show(data.customerPersonName, "__________________________") +
        ", " +
        passportText("customer") +
        ", зарегистрированный(ая) по адресу: " +
        show(data.customerPersonAddress) +
        ", именуемый(ая) в дальнейшем «Заказчик», с одной стороны, и "
      );
    }
    const ogrnLabel = data.orgKind === "ip" ? "ОГРНИП " : "ОГРН ";
    const basis = data.customerBasis || (data.orgKind === "ip" ? "ОГРНИП (________________)" : "Устава (________________)");
    return (
      show(data.customerOrgName, " ____________________________") +
      ", ИНН " +
      show(data.customerInn, "________") +
      ", " +
      ogrnLabel +
      " " +
      show(data.customerOgrn) +
      ", в лице " +
      show(data.customerSigner, " ______________________") +
      ", действующего(ей) на основании " +
      basis +
      ", именуемое(ый) в дальнейшем «Заказчик», с одной стороны, и "
    );
  }

  function customerSignLines(data) {
    if (data.customerType === "person") {
      return [
        show(data.customerPersonName, "________________________________"),
        passportText("customer"),
        "Адрес: " + show(data.customerPersonAddress),
      ];
    }
    const lines = [
      show(data.customerOrgName, "____________________________"),
      "ИНН " + show(data.customerInn, "________") + ", " + (data.orgKind === "ip" ? "ОГРНИП " : "ОГРН ") + show(data.customerOgrn),
      "Адрес: " + show(data.customerOrgAddress),
    ];
    if (data.customerBank) lines.push(data.customerBank);
    if (data.customerSigner) lines.push(data.customerSigner);
    return lines;
  }

  function executorSignLines(data) {
    const lines = [
      show(data.executorName, "____________________________"),
      "ИНН " + show(data.executorInn, "________"),
      passportText("executor"),
      "Адрес: " + show(data.executorAddress),
      "Плательщик НПД",
    ];
    if (data.executorBank) lines.push(data.executorBank);
    if (data.executorSbpPhone) lines.push("СБП: " + data.executorSbpPhone);
    return lines;
  }

  function moneyOrBlank(amount) {
    const words = money.rublesInWords(amount);
    return words || "________ (________________) рублей 00 копеек";
  }

  function paymentText(data) {
    const days = data.payDays || "5";
    if (data.paymentOrder === "prepay") {
      return "Заказчик оплачивает 100% стоимости услуг в порядке предоплаты в течение " + days + " рабочих дней с даты подписания настоящего Договора.";
    }
    if (data.paymentOrder === "split") {
      return "Заказчик оплачивает 50% стоимости услуг в течение " + days + " рабочих дней с даты подписания настоящего Договора и оставшиеся 50% в течение " + days + " рабочих дней после подписания акта оказанных услуг.";
    }
    return "Заказчик оплачивает 100% стоимости услуг после подписания акта оказанных услуг в течение " + days + " рабочих дней с даты подписания акта.";
  }

  function buildBlocks(data) {
    const city = data.city ? "г. " + data.city.replace(/^г.\s*/i, " ") : "г. ____";
    const number = data.contractNumber ? "№ " + data.contractNumber : "№ ______";
    const dateText = previewDate(data.contractDate, "document") || "«   » ______________ 20__ г.";
    const start = previewDate(data.serviceStart, "document") || "«   » ______________ 20__ г.";
    const end = previewDate(data.serviceEnd, "document") || "«   » ______________ 20__ г.";
    const executor = show(data.executorName, "________________________________");

    return [
      { type: "title", text: "Договор оказания услуг" },
      { type: "meta", left: city + ", " + number, right: dateText },
      {
        type: "p",
        text:
          customerPreamble(data) +
          executor +
          ", ИНН " +
          show(data.executorInn, "____________") +
          ", " +
          passportText("executor") +
          ", зарегистрированный(ая) по адресу: " +
          show(data.executorAddress) +
          ", являющийся(аяся) физическим лицом, применяющим специальный налоговый режим «Налог на профессиональный доход» (самозанятым) в соответствии с Федеральным законом от 27.11.2018 № 422-ФЗ, именуемый(ая) в дальнейшем «Исполнитель», с другой стороны, совместно именуемые «Стороны», заключили настоящий Договор о нижеследующем:",
      },
      { type: "h", text: "1. Предмет договора" },
      {
        type: "p",
        text:
          "1.1. Исполнитель обязуется по заданию Заказчика оказать следующие услуги (выполнить работы): " +
          show(data.servicesText, "________________________________") +
          ", а Заказчик обязуется принять и оплатить эти услуги. Оказание услуг регулируется главой 39 Гражданского кодекса Российской Федерации, включая статьи 779–783 ГК РФ.",
      },
      {
        type: "p",
        text: "1.2. Срок оказания услуг: с " + start + " по " + end + " включительно, если Стороны письменно не согласуют иной срок.",
      },
      {
        type: "p",
        text:
          "1.3. Сдача-приёмка услуг оформляется актом оказанных услуг. Заказчик в течение 5 (пяти) рабочих дней после получения акта подписывает его либо направляет мотивированный отказ. Если в указанный срок отказ не направлен, услуги считаются принятыми.",
      },
      { type: "h", text: "2. Стоимость услуг и порядок расчётов" },
      {
        type: "p",
        text:
          "2.1. Стоимость услуг по настоящему Договору составляет " +
          moneyOrBlank(data.servicePrice) +
          ". Цена не облагается НДС и НДФЛ на основании части 8 статьи 2 и статьи 15 Федерального закона от 27.11.2018 № 422-ФЗ, поскольку Исполнитель применяет специальный налоговый режим «Налог на профессиональный доход».",
      },
      { type: "p", text: "2.2. " + paymentText(data) },
      {
        type: "p",
        text:
          "2.3. Исполнитель обязан сформировать и передать Заказчику чек из приложения «Мой налог» в момент расчёта, а при безналичной оплате — не позднее 9-го числа месяца, следующего за месяцем расчёта.",
      },
      { type: "h", text: "3. Налоговые гарантии" },
      {
        type: "p",
        text:
          "3.1. Исполнитель гарантирует, что на дату заключения Договора состоит на учёте как плательщик налога на профессиональный доход. Исполнитель обязан письменно уведомить Заказчика об утрате этого статуса, в том числе в связи с превышением лимита дохода 2,4 млн рублей или снятием с учёта, в течение 3 (трёх) рабочих дней.",
      },
      {
        type: "p",
        text:
          "3.2. Если чек не был выдан либо статус плательщика НПД был утрачен без уведомления Заказчика, Исполнитель возмещает Заказчику документально подтверждённые убытки, включая доначисленный НДФЛ по ставке 13% и страховые взносы.",
      },
      { type: "h", text: "4. Ответственность сторон" },
      {
        type: "p",
        text:
          "4.1. За нарушение сроков оказания услуг или оплаты Сторона, допустившая нарушение, уплачивает другой Стороне неустойку в размере 0,1% от суммы неисполненного обязательства за каждый день просрочки, если Стороны письменно не согласовали иной размер.",
      },
      {
        type: "p",
        text: "4.2. Исполнитель оказывает услуги лично, если Заказчик письменно не согласился на привлечение третьих лиц.",
      },
      { type: "h", text: "5. Заключительные положения" },
      {
        type: "p",
        text: "5.1. Договор вступает в силу с даты подписания и действует до полного исполнения обязательств Сторонами.",
      },
      {
        type: "p",
        text: "5.2. Споры разрешаются путём переговоров, а при недостижении согласия — в суде в соответствии с законодательством Российской Федерации.",
      },
      {
        type: "p",
        text: "5.3. Договор составлен в двух экземплярах, имеющих одинаковую юридическую силу, по одному для каждой из Сторон.",
      },
      { type: "h", text: "Реквизиты и подписи сторон" },
      {
        type: "signs",
        leftTitle: "Заказчик",
        leftLines: customerSignLines(data),
        rightTitle: "Исполнитель",
        rightLines: executorSignLines(data),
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
        if (block.type === "signs") {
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
              '<p style="margin:0 0 4px;text-indent:0;text-align:left;letter-spacing:0;font-size:12pt;line-height:1.35;">____________________________</p>' +
              '<p style="margin:0;text-indent:0;font-size:9pt;color:#475569;text-align:left;line-height:1.35;">подпись / расшифровка</p>' +
              "</td>"
            );
          }

          return (
            '<div class="signature-section" style="width:98%;margin-top:12px;padding-bottom:24px;page-break-inside:avoid;break-inside:avoid;overflow:visible;height:auto;max-height:none;">' +
            '<h2 style="margin:12px 0 8px;font-size:12pt;text-align:center;text-transform:uppercase;">Реквизиты и подписи сторон</h2>' +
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

  function updateMoneyHints() {
    const hint = document.getElementById("priceWordsHint");
    if (hint) hint.textContent = money.rublesInWords(val("servicePrice"));
  }

  function paragraph(text, options) {
    const opts = options || {};
    return new docx.Paragraph({
      alignment: opts.align || docx.AlignmentType.JUSTIFIED,
      spacing: { after: opts.after || 160, line: 276 },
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

    blocks.forEach(function (block) {
      if (block.type === "title") {
        children.push(
          new docx.Paragraph({
            alignment: docx.AlignmentType.CENTER,
            spacing: { after: 280 },
            children: [new docx.TextRun({ text: block.text.toUpperCase(), bold: true, font: "Times New Roman", size: 28 })],
          })
        );
      } else if (block.type === "meta") {
        const metaBorder = { style: docx.BorderStyle.NONE, size: 0, color: "FFFFFF" };
        const metaBorders = {
          top: metaBorder,
          bottom: metaBorder,
          left: metaBorder,
          right: metaBorder,
          insideHorizontal: metaBorder,
          insideVertical: metaBorder,
        };
        children.push(
          new docx.Table({
            width: { size: 100, type: docx.WidthType.PERCENTAGE },
            borders: metaBorders,
            rows: [
              new docx.TableRow({
                children: [
                  new docx.TableCell({
                    width: { size: 60, type: docx.WidthType.PERCENTAGE },
                    borders: metaBorders,
                    children: [paragraph(block.left, { indent: false, align: docx.AlignmentType.LEFT, after: 360 })],
                  }),
                  new docx.TableCell({
                    width: { size: 40, type: docx.WidthType.PERCENTAGE },
                    borders: metaBorders,
                    children: [paragraph(block.right, { indent: false, align: docx.AlignmentType.RIGHT, after: 360 })],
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
            spacing: { before: 240, after: 160 },
            children: [new docx.TextRun({ text: block.text.toUpperCase(), bold: true, font: "Times New Roman", size: 24 })],
          })
        );
      } else if (block.type === "signs") {
        const noBorder = { style: docx.BorderStyle.NONE, size: 0, color: "FFFFFF" };
        const invisibleBorders = { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder };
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
            borders: {
              top: noBorder,
              bottom: noBorder,
              left: noBorder,
              right: noBorder,
              insideHorizontal: noBorder,
              insideVertical: noBorder,
            },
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
              margin: { top: 1134, right: 850, bottom: 1134, left: 1418 },
            },
          },
          children: children,
        },
      ],
    });

    const blob = await docx.Packer.toBlob(doc);
    saveAs(blob, "dogovor-okazaniya-uslug-samozanyatym.docx");
  }

  function setToggle(groupId, attr, value) {
    document.querySelectorAll("#" + groupId + " button").forEach(function (btn) {
      btn.classList.toggle("is-on", btn.getAttribute(attr) === value);
    });
  }

  function refreshDigits(input) {
    if (!input) return;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function applyOrgKind(kind) {
    const inn = document.getElementById("customerInn");
    const ogrn = document.getElementById("customerOgrn");
    const label = document.getElementById("customerOgrnLabel");
    const isIp = kind === "ip";
    document.getElementById("orgKind").value = kind;
    setToggle("org-kind-toggle", "data-org-kind", kind);
    if (inn) {
      inn.setAttribute("data-digits", isIp ? "12" : "10");
      inn.setAttribute("maxlength", isIp ? "12" : "10");
      inn.placeholder = isIp ? "000000000000" : "0000000000";
      if (inn.value.length > (isIp ? 12 : 10)) inn.value = inn.value.slice(0, isIp ? 12 : 10);
      refreshDigits(inn);
    }
    if (ogrn) {
      ogrn.setAttribute("data-digits", isIp ? "15" : "13");
      ogrn.setAttribute("maxlength", isIp ? "15" : "13");
      ogrn.placeholder = isIp ? "000000000000000" : "0000000000000";
      if (ogrn.value.length > (isIp ? 15 : 13)) ogrn.value = ogrn.value.slice(0, isIp ? 15 : 13);
      refreshDigits(ogrn);
    }
    if (label) label.textContent = isIp ? "ОГРНИП" : "ОГРН";
    const orgNameLabel = document.getElementById("customerOrgNameLabel");
    const orgName = document.getElementById("customerOrgName");
    if (orgNameLabel) orgNameLabel.textContent = isIp ? "ФИО индивидуального предпринимателя" : "Наименование организации";
    if (orgName) orgName.placeholder = isIp ? "ИП Иванов Иван Иванович" : "ООО «Вектор»";
  }

  function applyCustomerType(type) {
    document.getElementById("customerType").value = type;
    setToggle("customer-type-toggle", "data-customer-type", type);
    document.getElementById("customer-org-fields").classList.toggle("hidden", type !== "org");
    document.getElementById("customer-person-fields").classList.toggle("hidden", type !== "person");
    renderPreview();
  }

  function todayRu() {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return day + "." + month + "." + today.getFullYear();
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (window.BlankProMasks) window.BlankProMasks.bind(document.getElementById("npd-form"));
    const dateInput = document.getElementById("contractDate");
    if (dateInput && !dateInput.value) dateInput.value = todayRu();
    const payDays = document.getElementById("payDays");
    if (payDays && !payDays.value) payDays.value = "5";

    document.querySelectorAll("#customer-type-toggle button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyCustomerType(btn.getAttribute("data-customer-type"));
      });
    });
    document.querySelectorAll("#org-kind-toggle button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyOrgKind(btn.getAttribute("data-org-kind"));
        renderPreview();
      });
    });

    const form = document.getElementById("npd-form");
    if (form) {
      form.addEventListener("input", function () {
        renderPreview();
        updateMoneyHints();
      });
      form.addEventListener("change", function () {
        renderPreview();
        updateMoneyHints();
      });
    }

    const downloadBtn = document.getElementById("download-docx");
    if (downloadBtn) downloadBtn.addEventListener("click", downloadDocx);

    if (window.BlankProPdf) window.BlankProPdf.bind({ filename: "dogovor-samozanyatogo.pdf" });

    applyOrgKind("ooo");
    renderPreview();
    updateMoneyHints();
  });
})();