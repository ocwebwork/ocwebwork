(function () {
  document.querySelectorAll("[data-pick-group]").forEach(function (group) {
    group.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn || !group.contains(btn)) return;
      group.querySelectorAll("button").forEach(function (other) {
        other.setAttribute("aria-pressed", other === btn ? "true" : "false");
      });
      var note = document.getElementById("bookNote");
      if (note) note.hidden = true;
    });
  });

  var bookBtn = document.getElementById("bookPreview");
  if (bookBtn) {
    bookBtn.addEventListener("click", function () {
      var pack = document.querySelector('[data-pick-group="package"] button[aria-pressed="true"]');
      var day = document.querySelector('[data-pick-group="day"] button[aria-pressed="true"]');
      var time = document.querySelector('[data-pick-group="time"] button[aria-pressed="true"]');
      var note = document.getElementById("bookNote");
      if (!note) return;
      note.hidden = false;
      note.textContent = "Concept preview only. " + (pack ? pack.textContent : "A package") + " on " + (day ? day.textContent : "a day") + " at " + (time ? time.textContent : "a time") + ". Nothing was sent.";
    });
  }
})();
