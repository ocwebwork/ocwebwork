(function () {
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

})();
