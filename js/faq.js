(function () {
  function setPanelHeight(panel, height) {
    panel.style.height = height;
  }

  function openItem(item, panel) {
    item.open = true;
    setPanelHeight(panel, "0px");
    requestAnimationFrame(function () {
      setPanelHeight(panel, panel.scrollHeight + "px");
    });
  }

  function closeItem(item, panel) {
    setPanelHeight(panel, panel.scrollHeight + "px");
    requestAnimationFrame(function () {
      setPanelHeight(panel, "0px");
    });
    panel.addEventListener(
      "transitionend",
      function () {
        item.open = false;
        panel.style.height = "";
      },
      { once: true }
    );
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".faq-accordion .faq-item").forEach(function (item) {
      const summary = item.querySelector(".faq-summary");
      const panel = item.querySelector(".faq-panel");
      if (!summary || !panel) return;

      if (item.open) {
        panel.style.height = "auto";
      } else {
        panel.style.height = "0px";
      }

      panel.addEventListener("transitionend", function (event) {
        if (event.propertyName !== "height") return;
        if (item.open && panel.style.height !== "0px") {
          panel.style.height = "auto";
        }
      });

      summary.addEventListener("click", function (event) {
        event.preventDefault();
        if (item.open) {
          closeItem(item, panel);
        } else {
          openItem(item, panel);
        }
      });
    });
  });
})();
