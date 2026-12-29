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

  function previewDate(value, kind) {
    const masks = window.BlankProMasks;
    if (masks) {
      const allowed = kind === "issue" ? masks.isValidIssueDate(value) : masks.isValidDocumentDate(value);
      if (!allowed) return "";
    }
    return money.formatDateRu(value);
  }

  // opts.withIssuePlaceholder — для блока реквизитов: всегда печатаем строку
  // «кем/когда выдан», даже если поля пустые (в преамбуле плейсхолдер не нужен).
  function passportLine(prefix, opts) {
    const options = opts || {};
    const series = compactValue(val(prefix + "PassportSeries"));
    const number = compactValue(val(prefix + "PassportNumber"));
    const issued = compactValue(val(prefix + "PassportIssued"));
    const date = previewDate(val(prefix + "PassportDate"), "issue");
    const code = compactValue(val(prefix + "PassportCode"));
    const parts = [];
    if (series || number) {
      parts.push("паспорт серия " + show(series, "____") + " № " + show(number, "______"));
    } else {
      parts.push("паспорт серия ____ № ______");
    }
    if (issued) {
      parts.push("выдан " + issued);
    } else if (options.withIssuePlaceholder) {
      parts.push("выдан ________________________");
    }
    if (date) parts.push(date);
    if (code) parts.push("код подразделения " + code);
    return parts.join(", ");
  }

  function collectData() {
    return {
      city: val("city"),
      contractDate: val("contractDate"),
      landlordName: val("landlordName"),
      landlordAddress: val("landlordAddress"),
      tenantName: val("tenantName"),
      tenantAddress: val("tenantAddress"),
      flatAddress: val("flatAddress"),
      flatArea: val("flatArea"),
      flatFloor: val("flatFloor"),
      flatRooms: val("flatRooms"),
      cadastral: val("cadastral"),
      ownershipDoc: val("ownershipDoc"),
      rentAmount: val("rentAmount"),
      payDay: val("payDay"),
      hasDeposit: val("hasDeposit") === "yes",
      depositAmount: val("depositAmount"),
      utilities: val("utilities"),
      termStart: val("termStart"),
      termEnd: val("termEnd"),
      residents: val("residents"),
    };
  }

  function utilitiesText(code) {
    if (code === "tenant_all") {
      return "Наниматель самостоятельно и за свой счёт оплачивает все коммунальные платежи, связанные с пользованием жилым помещением, включая плату за содержание жилого помещения.";
    }
    if (code === "included") {
      return "Плата за коммунальные услуги включена в ежемесячную плату за наём. Наймодатель обеспечивает расчёты с поставщиками коммунальных ресурсов, если иное не согласовано сторонами дополнительно.";
    }
    return "Наниматель оплачивает коммунальные услуги по показаниям индивидуальных приборов учёта. Плату за содержание жилого помещения и взнос на капитальный ремонт несёт Наймодатель, если стороны письменно не согласовали иное.";
  }

  function moneyOrBlank(amount) {
    const words = money.rublesInWords(amount);
    return words || "________ (________________) рублей 00 копеек";
  }

  function buildBlocks(data) {
    const city = data.city ? "г. " + data.city.replace(/^г.\s*/i, " ") : "г. ____";
    const dateText = previewDate(data.contractDate, "document") || "«   » ______________ 20___ г.";
    const landlord = show(data.landlordName, " __________________________ ");
    const tenant = show(data.tenantName, " ___________ ");
    const residents = data.residents || "Наниматель";
    const start = previewDate(data.termStart, "document") || "«   » ______________ 20___ г.";
    const end = previewDate(data.termEnd, "document") || "«   » ______________ 20___ г.";
    const payDay = data.payDay || "___";

    const blocks = [
      { type: "title", text: "Договор найма жилого помещения" },
      { type: "meta", left: city, right: dateText },
      {
        type: "p",
        text:
          landlord +
          ", " +
          passportLine("landlord") +
          ", зарегистрированный(ая) по адресу: " +
          show(data.landlordAddress) +
          ", именуемый(ая) в дальнейшем «Наймодатель», с одной стороны, и " +
          tenant +
          ", " +
          passportLine("tenant") +
          ", зарегистрированный(ая) по адресу: " +
          show(data.tenantAddress) +
          ", именуемый(ая) в дальнейшем «Наниматель», с другой стороны, совместно именуемые «Стороны», заключили настоящий Договор о нижеследующем:",
      },
      { type: "h", text: "1. Предмет договора" },
      {
        type: "p",
        text:
          "1.1. Наймодатель передаёт Нанимателю за плату во владение и пользование для проживания изолированное жилое помещение — квартиру, расположенную по адресу: " +
          show(data.flatAddress) +
          ", общей площадью " +
          show(data.flatArea, "____") +
          " кв. м" +
          (data.flatFloor ? ", этаж " + data.flatFloor : "") +
          (data.flatRooms ? ", количество комнат " + data.flatRooms : "") +
          ", кадастровый номер " +
          show(data.cadastral) +
          ".",
      },
      {
        type: "p",
        text:
          "1.2. Жилое помещение принадлежит Наймодателю на праве собственности на основании: " +
          show(data.ownershipDoc) +
          ". Наймодатель подтверждает, что на дату заключения Договора помещение не продано, не заложено, в споре и под арестом не состоит, правами третьих лиц не обременено, если иное прямо не указано сторонами.",
      },
      {
        type: "p",
        text:
          "1.3. Жилое помещение предоставляется для проживания Нанимателя и следующих лиц: " +
          residents +
          ". Вселение иных лиц допускается только с письменного согласия Наймодателя, за исключением случаев, предусмотренных законом.",
      },
      {
        type: "p",
        text:
          "1.4. Передача жилого помещения осуществляется по акту приёма-передачи, который является неотъемлемой частью настоящего Договора. В акте указываются состояние помещения, перечень имущества и показания приборов учёта.",
      },
      { type: "h", text: "2. Срок найма" },
      {
        type: "p",
        text:
          "2.1. Жилое помещение передаётся Нанимателю на срок с " +
          start +
          " по " +
          end +
          " включительно.",
      },
      {
        type: "p",
        text:
          "2.2. Если ни одна из Сторон не заявит о прекращении Договора не позднее чем за 30 (тридцать) календарных дней до окончания срока, Стороны вправе заключить соглашение о найме на новый срок. Продолжение проживания после истечения срока само по себе не означает заключение договора на неопределённый срок, если Стороны не договорились об ином.",
      },
      { type: "h", text: "3. Плата за наём и порядок расчётов" },
      {
        type: "p",
        text:
          "3.1. Ежемесячная плата за наём жилого помещения составляет " +
          moneyOrBlank(data.rentAmount) +
          ". Размер платы может быть изменён только по письменному соглашению Сторон.",
      },
      {
        type: "p",
        text:
          "3.2. Наниматель вносит плату за наём ежемесячно не позднее " +
          payDay +
          " числа оплачиваемого месяца путём передачи наличных денежных средств либо безналичного перевода по реквизитам, указанным Наймодателем.",
      },
    ];

    if (data.hasDeposit) {
      blocks.push({
        type: "p",
        text:
          "3.3. При заключении Договора Наниматель передаёт Наймодателю страховой депозит (залог) в размере " +
          moneyOrBlank(data.depositAmount) +
          ". Залог обеспечивает исполнение обязательств Нанимателя по внесению платы, сохранности помещения и имущества. При прекращении Договора и отсутствии задолженности и ущерба залог возвращается Нанимателю в течение 10 (десяти) рабочих дней. Наймодатель вправе удержать из залога документально подтверждённые суммы задолженности и стоимость восстановительного ремонта.",
      });
    } else {
      blocks.push({
        type: "p",
        text: "3.3. Страховой депозит (залог) по настоящему Договору не устанавливается.",
      });
    }

    blocks.push(
      { type: "p", text: "3.4. " + utilitiesText(data.utilities) },
      { type: "h", text: "4. Права и обязанности сторон" },
      {
        type: "p",
        text:
          "4.1. Наймодатель обязан передать Нанимателю свободное жилое помещение в состоянии, пригодном для проживания, и не препятствовать пользованию помещением в течение срока найма.",
      },
      {
        type: "p",
        text:
          "4.2. Наниматель обязан использовать помещение только для проживания, своевременно вносить плату, соблюдать правила пользования жилыми помещениями, содержать помещение в чистоте и не производить переустройство и перепланировку без письменного согласия Наймодателя.",
      },
      {
        type: "p",
        text:
          "4.3. Наниматель несёт ответственность за действия проживающих совместно с ним лиц. Сдача помещения в поднаём допускается только с письменного согласия Наймодателя.",
      },
      {
        type: "p",
        text:
          "4.4. Наймодатель вправе проверять состояние помещения не чаще одного раза в месяц, предварительно уведомив Нанимателя, кроме случаев аварии.",
      },
      { type: "h", text: "5. Ответственность сторон" },
      {
        type: "p",
        text:
          "5.1. За просрочку внесения платы Наймодатель вправе потребовать неустойку в размере 0,1% от суммы задолженности за каждый день просрочки, если Стороны письменно не согласовали иной размер.",
      },
      {
        type: "p",
        text:
          "5.2. Наниматель возмещает ущерб, причинённый жилому помещению и имуществу Наймодателя по вине Нанимателя или проживающих с ним лиц. Наймодатель отвечает за недостатки помещения, которые не были оговорены при заключении Договора и препятствуют проживанию.",
      },
      { type: "h", text: "6. Изменение и расторжение договора" },
      {
        type: "p",
        text:
          "6.1. Договор может быть изменён или расторгнут по соглашению Сторон, а также в случаях, предусмотренных Гражданским кодексом Российской Федерации, включая статьи 687 и 688 ГК РФ.",
      },
      {
        type: "p",
        text:
          "6.2. Наниматель вправе расторгнуть Договор, письменно предупредив Наймодателя за 30 (тридцать) календарных дней. При досрочном освобождении помещения Наниматель оплачивает фактический срок проживания и передаёт помещение по акту.",
      },
      { type: "h", text: "7. Заключительные положения" },
      {
        type: "p",
        text:
          "7.1. Настоящий Договор составлен в двух экземплярах, имеющих одинаковую юридическую силу, по одному для каждой из Сторон.",
      },
      {
        type: "p",
        text:
          "7.2. Споры разрешаются путём переговоров, а при недостижении согласия — в суде в соответствии с законодательством Российской Федерации.",
      },
      {
        type: "p",
        text:
          "7.3. Во всём, что не урегулировано Договором, Стороны руководствуются главой 35 Гражданского кодекса Российской Федерации и иными нормами жилищного и гражданского законодательства РФ.",
      },
      {
        type: "signs",
        leftTitle: "Наймодатель",
        leftLines: [
          landlord,
          passportLine("landlord", { withIssuePlaceholder: true }),
          "Адрес: " + show(data.landlordAddress, "________________________"),
        ],
        rightTitle: "Наниматель",
        rightLines: [
          tenant,
          passportLine("tenant", { withIssuePlaceholder: true }),
          "Адрес: " + show(data.tenantAddress, "________________________"),
        ],
      }
    );
    return blocks;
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
      .map(function (block) {
        if (block.type === "title") {
          return "<h1>" + escapeHtml(block.text) + "</h1>";
        }
        if (block.type === "h") {
          return "<h2>" + escapeHtml(block.text) + "</h2>";
        }
        if (block.type === "meta") {
          return (
            '<div class="meta-row"><span>' +
            escapeHtml(block.left) +
            "</span><span>" +
            escapeHtml(block.right) +
            "</span></div>"
          );
        }
        if (block.type === "signs") {
          function signBlock(title, lines) {
            const linesHtml = lines
              .map(function (line) {
                return (
                  '<p style="margin:0 0 4px;text-indent:0;text-align:left;line-height:1.35;">' +
                  escapeHtml(line) +
                  "</p>"
                );
              })
              .join("");
            return (
              '<div class="sign-block">' +
              '<p style="margin:0 0 6px;text-indent:0;text-align:left;"><strong>' +
              escapeHtml(title) +
              "</strong></p>" +
              linesHtml +
              "</div>"
            );
          }

          function signFooterCol() {
            return (
              '<div class="sign-col">' +
              '<p style="margin:24px 0 2px;text-indent:0;text-align:left;white-space:nowrap;">_____________ / _________________ /</p>' +
              '<p style="margin:0 0 8px;text-indent:0;font-size:9pt;line-height:1.25;color:#475569;text-align:left;">подпись / расшифровка ФИО</p>' +
              "</div>"
            );
          }

          return (
            '<div class="signature-section" style="width:100%;margin-top:16px;">' +
            '<h2 style="margin:0 0 12px;text-align:center;text-transform:uppercase;">Реквизиты и подписи сторон</h2>' +
            '<div class="sign-grid">' +
            signBlock(block.leftTitle, block.leftLines) +
            signBlock(block.rightTitle, block.rightLines) +
            '<div class="sign-footer">' +
            signFooterCol() +
            signFooterCol() +
            "</div>" +
            "</div>" +
            "</div>"
          );
        }
        return "<p>" + escapeHtml(block.text) + "</p>";
      })
      .join("");
  }

  function updateMoneyHints() {
    const rentHint = document.getElementById("rentWordsHint");
    const depositHint = document.getElementById("depositWordsHint");
    if (rentHint) rentHint.textContent = money.rublesInWords(val("rentAmount"));
    if (depositHint) depositHint.textContent = money.rublesInWords(val("depositAmount"));
  }

  function paragraph(text, options) {
    const opts = options || {};
    return new docx.Paragraph({
      alignment: opts.align || docx.AlignmentType.JUSTIFIED,
      spacing: { after: 160, line: 276 },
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
                    width: { size: 50, type: docx.WidthType.PERCENTAGE },
                    borders: metaBorders,
                    children: [paragraph(block.left, { indent: false, align: docx.AlignmentType.LEFT })],
                  }),
                  new docx.TableCell({
                    width: { size: 50, type: docx.WidthType.PERCENTAGE },
                    borders: metaBorders,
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
            spacing: { before: 240, after: 160 },
            children: [new docx.TextRun({ text: block.text.toUpperCase(), bold: true, font: "Times New Roman", size: 24 })],
          })
        );
      } else if (block.type === "signs") {
        const noBorder = { style: docx.BorderStyle.NONE, size: 0, color: "FFFFFF" };
        const invisibleBorders = {
          top: noBorder,
          bottom: noBorder,
          left: noBorder,
          right: noBorder,
        };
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
                    paragraph("подпись / расшифровка ФИО", { indent: false, align: docx.AlignmentType.LEFT }),
                  ]),
                  signCell([
                    paragraph("____________________________", { indent: false, align: docx.AlignmentType.LEFT }),
                    paragraph("подпись / расшифровка ФИО", { indent: false, align: docx.AlignmentType.LEFT }),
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
    saveAs(blob, "dogovor-nayma-zhilya.docx");
  }

  function bindDepositToggle() {
    const hidden = document.getElementById("hasDeposit");
    const wrap = document.getElementById("deposit-amount-wrap");
    document.querySelectorAll("#deposit-toggle button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("#deposit-toggle button").forEach(function (item) {
          item.classList.remove("is-on");
        });
        btn.classList.add("is-on");
        hidden.value = btn.getAttribute("data-deposit");
        wrap.classList.toggle("hidden", hidden.value !== "yes");
        renderPreview();
        updateMoneyHints();
      });
    });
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
    bindDepositToggle();
    if (window.BlankProMasks) window.BlankProMasks.bind(document.getElementById("arenda-form"));
    setDefaultDates();

    const form = document.getElementById("arenda-form");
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

    if (window.BlankProPdf) window.BlankProPdf.bind({ filename: "dogovor-arendy.pdf" });

    renderPreview();
    updateMoneyHints();
  });
})();