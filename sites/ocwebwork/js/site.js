(function () {
  var range = document.getElementById("baRange");
  var before = document.getElementById("baBefore");
  var handle = document.getElementById("baHandle");
  var knob = document.getElementById("baKnob");
  if (range && before && handle && knob) {
    function setSplit(v) {
      var pct = v + "%";
      before.style.setProperty("--split", pct);
      handle.style.left = pct;
      knob.style.left = pct;
    }
    range.addEventListener("input", function () { setSplit(this.value); });
    setSplit(range.value);
  }

  var bar = document.getElementById("mobileBar");
  var hero = document.getElementById("hero");
  if (bar && hero) {
    document.body.classList.add("has-mobile-bar");
    var onScroll = function () {
      var past = window.scrollY > hero.offsetHeight - 40;
      bar.classList.toggle("is-visible", past);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  if (location.hash === "#engineer") {
    var preview = document.getElementById("preview");
    if (preview) preview.scrollIntoView();
  }

  var demoBook = document.getElementById("demoBook");
  if (demoBook) {
    demoBook.querySelectorAll(".demo-picks").forEach(function (group) {
      group.addEventListener("click", function (e) {
        var btn = e.target.closest("button");
        if (!btn || !group.contains(btn)) return;
        group.querySelectorAll("button").forEach(function (other) {
          other.setAttribute("aria-pressed", other === btn ? "true" : "false");
        });
      });
    });
  }
})();
