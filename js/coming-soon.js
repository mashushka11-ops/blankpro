(function () {
  document.addEventListener("DOMContentLoaded", function () {
    const title = document.body.getAttribute("data-title") || "Документ";
    const mount = document.getElementById("coming-soon");
    if (!mount) return;
    mount.innerHTML =
      '<section class="max-w-3xl mx-auto px-4 sm:px-6 py-16">' +
      '<p class="text-sm font-semibold text-accent mb-3">Конструктор документов</p>' +
      '<h1 class="text-3xl font-bold tracking-tight">' + title + "</h1>" +
      '<div class="card p-6 mt-6">' +
      "<p class=\"text-slate-600\">Этот бланк входит в линейку БланкПро и будет доступен для заполнения на следующем этапе. Сейчас можно подготовить договор найма квартиры с живым предпросмотром листа А4, суммой прописью и выгрузкой в Word и PDF.</p>" +
      '<div class="mt-5 flex flex-wrap gap-3">' +
      '<a class="btn-primary" href="arenda.html">Открыть договор аренды</a>' +
      '<a class="btn-secondary" href="index.html">На главную</a>' +
      "</div></div></section>";
  });
})();
