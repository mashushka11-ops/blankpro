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
        ["receiverBirth"].forEach(function (id) {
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

    // Паспортная строка: серия, номер, кем выдан и дата выдачи (отдельными полями).
    function passportText(seriesVal, numberVal, issuedVal, dateVal) {
        const series = compactValue(seriesVal);
        const number = compactValue(numberVal);
        const issued = compactValue(issuedVal);
        const date = previewDate(dateVal, "issue");
        const parts = [];
        if (series || number) {
            parts.push("паспорт серия " + show(series, "____") + " № " + show(number, "______"));
        } else {
            parts.push("паспорт серия ____ № ______");
        }
        parts.push("выдан " + show(issued, "________________________"));
        parts.push("дата выдачи " + show(date, "«   » ______________ 20__ г."));
        return parts.join(", ");
    }

    function receiverPassportLine(data) {
        const parts = [];
        const birth = previewDate(data.receiverBirth, "birth");
        if (birth) parts.push("дата рождения: " + birth);
        parts.push(passportText(data.receiverPassSer, data.receiverPassNum, data.receiverPassIssued, data.receiverPassDate));
        return parts.join(", ");
    }

    function senderPassportLine(data) {
        return passportText(data.senderPassSer, data.senderPassNum, data.senderPassIssued, data.senderPassDate);
    }

    function collectData() {
        return {
            city: val("city"),
            docDate: val("docDate"),
            purpose: val("purpose") || "loan",
            returnDate: val("returnDate"),
            interestType: val("interestType") || "none",
            interestRate: val("interestRate"),
            basis: val("basis"),
            amount: val("amount"),
            receiverFio: val("receiverFio"),
            receiverBirth: val("receiverBirth"),
            receiverPassSer: val("receiverPassSer"),
            receiverPassNum: val("receiverPassNum"),
            receiverPassIssued: val("receiverPassIssued"),
            receiverPassDate: val("receiverPassDate"),
            receiverAddress: val("receiverAddress"),
            senderFio: val("senderFio"),
            senderPassSer: val("senderPassSer"),
            senderPassNum: val("senderPassNum"),
            senderPassIssued: val("senderPassIssued"),
            senderPassDate: val("senderPassDate"),
            senderAddress: val("senderAddress"),
        };
    }

    // money.js уже возвращает готовый формат «150 000 (Сто пятьдесят тысяч) рублей 00 копеек»:
    // число, сумма прописью и «рублей 00 копеек» внутри одной строки.
    // Поэтому ничего не добавляем вокруг — иначе число и «рублей 00 копеек» дублируются.
    function moneyOrBlank(amount) {
        const words = money.rublesInWords(amount);
        return words || "________ (________________) рублей 00 копеек";
    }

    function buildBlocks(data) {
        const city = data.city ? "г. " + data.city.replace(/^г.\s*/i, " ") : "г. ____";
        const dateText = previewDate(data.docDate, "document") || "«   » ______________ 20__ г.";
        const receiver = show(data.receiverFio, "__________________________");
        const sender = show(data.senderFio, "__________________________");
        const receiverAddress = show(data.receiverAddress);
        const senderAddress = show(data.senderAddress);
        const amountText = moneyOrBlank(data.amount);
        const returnDateText = previewDate(data.returnDate, "document") || "«   » ______________ 20__ г.";

        const blocks = [
            { type: "title", text: "Расписка в получении денежных средств" },
            { type: "meta", left: city, right: dateText },
        ];

        if (data.purpose === "loan") {
            blocks.push({
                type: "p",
                text:
                    "Я, " +
                    receiver +
                    ", " +
                    (data.receiverBirth ? "дата рождения: " + data.receiverBirth + " г., " : "") +

                    receiverPassportLine(data) +
                    ", зарегистрированный(ая) по адресу: " +
                    receiverAddress +
                    ", получил(а) от " +
                    sender +
                    ", " +
                    senderPassportLine(data) +
                    ", зарегистрированного(ой) по адресу: " +
                    senderAddress +
                    ", наличными денежными средствами сумму займа в размере " +
                    amountText +
                    ".",
            });
            blocks.push({
                type: "p",
                text:
                    "Настоящая расписка подтверждает заключение между сторонами договора займа и факт передачи мне указанной суммы в полном объёме. В соответствии с пунктом 1 статьи 807 Гражданского кодекса Российской Федерации договор займа между гражданами считается заключённым с момента передачи суммы займа. Настоящая расписка составлена в подтверждение договора займа и его условий согласно статье 808 ГК РФ.",
            });
            blocks.push({
                type: "p",
                text:
                    "Обязуюсь возвратить Займодавцу всю сумму займа в срок до " +
                    returnDateText +
                    " включительно (статья 810 ГК РФ). Допускается досрочный возврат суммы займа без дополнительного согласия Займодавца.",
            });
            if (data.interestType === "rate") {
                const rate = compactValue(data.interestRate) || "____";
                blocks.push({
                    type: "p",
                    text:
                        "За пользование суммой займа обязуюсь уплачивать Займодавцу проценты из расчёта " +
                        rate +
                        "% годовых. Проценты начисляются со дня, следующего за днём передачи суммы займа, по день фактического возврата суммы займа включительно и уплачиваются одновременно с возвратом суммы займа (статья 809 ГК РФ).",
                });
            } else {
                blocks.push({
                    type: "p",
                    text: "Заём является беспроцентным: проценты за пользование суммой займа не начисляются и не уплачиваются (пункт 1 статьи 809 ГК РФ).",
                });
            }
            blocks.push({
                type: "p",
                text:
                    "Возврат суммы займа и уплата процентов подтверждаются распиской Займодавца о получении денежных средств либо соответствующей отметкой на настоящей расписке. Расписка составлена и подписана мною собственноручно в одном экземпляре, который хранится у Займодавца до полного исполнения обязательств.",
            });
        } else {
            const basisText = data.basis || "оплаты по договору ________________________ от «   » ______________ 20__ г.";
            blocks.push({
                type: "p",
                text:
                    "Я, " +
                    receiver +
                    ", " +
                    receiverPassportLine(data) +
                    ", зарегистрированный(ая) по адресу: " +
                    receiverAddress +
                    ", получил(а) от " +
                    sender +
                    ", " +
                    senderPassportLine(data) +
                    ", зарегистрированного(ой) по адресу: " +
                    senderAddress +
                    ", наличными денежными средствами сумму в размере " +
                    amountText +
                    " в счёт " +
                    basisText +
                    ".",
            });
            blocks.push({
                type: "p",
                text:
                    "Указанная сумма получена мною в полном объёме и пересчитана в момент подписания настоящей расписки. Претензий по сумме, срокам и порядку передачи денежных средств не имею. Настоящая расписка подтверждает надлежащее исполнение Плательщиком обязательства по передаче указанной суммы.",
            });
            blocks.push({
                type: "p",
                text:
                    "Расписка составлена и подписана мною собственноручно в одном экземпляре, который хранится у Плательщика.",
            });
        }

        blocks.push({
            type: "signs",
            leftTitle: "Денежные средства передал:",
            leftLines: [sender, senderPassportLine(data), "Адрес: " + senderAddress],
            rightTitle: "Денежные средства получил в полном объёме:",
            rightLines: [receiver, receiverPassportLine(data), "Адрес: " + receiverAddress],
        });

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
                    // Таблица из 2 строк: первая — реквизиты, вторая — линии подписей.
                    // Подписи обеих сторон всегда на одном горизонтальном уровне,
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
                        '<div class="signature-section" style="width:98%;margin-top:18px;padding-bottom:12px;page-break-inside:avoid;break-inside:avoid;overflow:visible;height:auto;max-height:none;">' +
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
        const hint = document.getElementById("amountWordsHint");
        if (hint) hint.textContent = money.rublesInWords(val("amount"));
    }

    function fieldWrap(id) {
        const el = document.getElementById(id);
        return el ? el.parentElement : null;
    }

    function setWrapVisible(id, visible) {
        const wrap = fieldWrap(id);
        if (wrap) wrap.style.display = visible ? "" : "none";
    }

    function syncPurposeFields() {
        const isLoan = (val("purpose") || "loan") === "loan";
        const isRate = val("interestType") === "rate";
        setWrapVisible("returnDate", isLoan);
        setWrapVisible("interestType", isLoan);
        setWrapVisible("interestRate", isLoan && isRate);
        setWrapVisible("basis", !isLoan);
    }

    function paragraph(text, options) {
        const opts = options || {};
        return new docx.Paragraph({
            alignment: opts.align || docx.AlignmentType.JUSTIFIED,
            spacing: { after: opts.after || 140, line: 276 },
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
                                        paragraph("_____________ / _________________ /", { indent: false, align: docx.AlignmentType.LEFT }),
                                        paragraph("подпись / расшифровка ФИО", { indent: false, align: docx.AlignmentType.LEFT }),
                                    ]),
                                    signCell([
                                        paragraph("_____________ / _________________ /", { indent: false, align: docx.AlignmentType.LEFT }),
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
                            margin: { top: 1000, right: 850, bottom: 1000, left: 1418 },
                        },
                    },
                    children: children,
                },
            ],
        });

        const blob = await docx.Packer.toBlob(doc);
        saveAs(blob, "raspiska.docx");
    }

    function setFieldValue(id, value) {
        const el = document.getElementById(id);
        if (!el) return;
        el.value = value;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
    }

    function todayRu() {
        const today = new Date();
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const day = String(today.getDate()).padStart(2, "0");
        return day + "." + month + "." + today.getFullYear();
    }

    function plusYearsRu(years) {
        const dt = new Date();
        dt.setFullYear(dt.getFullYear() + years);
        const month = String(dt.getMonth() + 1).padStart(2, "0");
        const day = String(dt.getDate()).padStart(2, "0");
        return day + "." + month + "." + dt.getFullYear();
    }

    function fillDemo() {
        setFieldValue("city", "Москва");
        setFieldValue("docDate", todayRu());
        setFieldValue("purpose", "loan");
        setFieldValue("returnDate", plusYearsRu(1));
        setFieldValue("interestType", "none");
        setFieldValue("interestRate", "");
        setFieldValue("basis", "");
        setFieldValue("amount", "150000");
        setFieldValue("receiverFio", "Иванов Иван Иванович");
        setFieldValue("receiverBirth", "15.03.1985");
        setFieldValue("receiverPassSer", "4510");
        setFieldValue("receiverPassNum", "123456");
        setFieldValue("receiverPassIssued", "ОВД района Тверской г. Москвы");
        setFieldValue("receiverPassDate", "20.04.2010");
        setFieldValue("receiverAddress", "г. Москва, ул. Тверская, д. 1, кв. 1");
        setFieldValue("senderFio", "Петров Пётр Петрович");
        setFieldValue("senderPassSer", "4512");
        setFieldValue("senderPassNum", "654321");
        setFieldValue("senderPassIssued", "ОВД района Арбат г. Москвы");
        setFieldValue("senderPassDate", "15.05.2015");
        setFieldValue("senderAddress", "г. Москва, ул. Арбат, д. 10, кв. 5");
        syncPurposeFields();
        updateHints();
        renderPreview();
    }

    function setDefaultDates() {
        const dateInput = document.getElementById("docDate");
        if (dateInput && !dateInput.value) dateInput.value = todayRu();
    }

    document.addEventListener("DOMContentLoaded", function () {
        const form = document.getElementById("raspiska-form");
        if (window.BlankProMasks) window.BlankProMasks.bind(form);
        bindBirthDateValidation();
        setDefaultDates();
        syncPurposeFields();

        if (form) {
            form.addEventListener("input", function () {
                syncPurposeFields();
                updateHints();
                renderPreview();
            });
            form.addEventListener("change", function () {
                syncPurposeFields();
                updateHints();
                renderPreview();
            });
        }

        const demoBtn = document.getElementById("fill-demo") || document.querySelector("[data-fill-demo]");
        if (demoBtn) demoBtn.addEventListener("click", fillDemo);

        const downloadBtn = document.getElementById("download-docx");
        if (downloadBtn) downloadBtn.addEventListener("click", downloadDocx);

        if (window.BlankProPdf) window.BlankProPdf.bind({ filename: "raspiska.pdf" });

        updateHints();
        renderPreview();
    });
})();