(function () {
  function qs(name) {
    var params = new URLSearchParams(location.search);
    return params.get(name) || "";
  }

  function setStatus(el, kind, text) {
    if (!el) return;
    el.hidden = false;
    el.className = "form-status " + kind;
    el.textContent = text;
  }

  function fillHidden(form) {
    var page = form.querySelector('[name="page"]');
    var interest = form.querySelector('[name="interest"]');
    if (page) page.value = location.pathname;
    if (interest) {
      var value = qs("interest");
      interest.value = value === "booking" || value === "rebuild" ? value : "";
    }
  }

  async function postLead(payload) {
    var res = await fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    var body = {};
    try { body = await res.json(); } catch (err) { body = {}; }
    if (res.ok && body && body.ok === true) return body;
    throw new Error("submit failed");
  }

  function bindPreviewForm(form) {
    if (!form) return;
    fillHidden(form);
    var status = form.parentNode.querySelector("[data-form-status]");
    var btn = form.querySelector('button[type="submit"]');
    var original = btn ? btn.textContent : "";

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (form.querySelector('[name="_gotcha"]').value) return;
      if (status) {
        status.hidden = true;
        status.textContent = "";
      }
      btn.disabled = true;
      btn.textContent = "Sending...";
      var payload = {
        name: form.name.value.trim(),
        business: form.business.value.trim(),
        current_website: form.current_website.value.trim(),
        email: form.email.value.trim(),
        phone: form.phone.value.trim(),
        message: form.message.value.trim(),
        form_type: form.form_type.value,
        page: form.page.value,
        interest: form.interest.value,
        _gotcha: form._gotcha.value
      };
      try {
        await postLead(payload);
        form.hidden = true;
        setStatus(status, "ok", "Got it. We'll send your homepage preview and reply the same day, usually within a few hours. If it's urgent, call or text (949) 836-8430 or email projects@ocwebwork.com.");
      } catch (err) {
        btn.disabled = false;
        btn.textContent = original;
        setStatus(status, "err", "That didn't go through. Please try again, or email us directly at projects@ocwebwork.com.");
      }
    });
  }

  function bindHourForm(form) {
    if (!form) return;
    var page = form.querySelector('[name="page"]');
    if (page) page.value = location.pathname;
    var status = form.parentNode.querySelector("[data-form-status]");
    var btn = form.querySelector('button[type="submit"]');
    var original = btn ? btn.textContent : "";

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (form.querySelector('[name="_gotcha"]').value) return;
      var website = form.website.value.trim();
      var email = form.email.value.trim();
      if (!website || website.indexOf(".") === -1) {
        setStatus(status, "err", "Please enter your website, like yourbusiness.com.");
        return;
      }
      if (!email || email.indexOf("@") === -1) {
        setStatus(status, "err", "Please enter an email we can send the preview to.");
        return;
      }
      if (status) {
        status.hidden = true;
        status.textContent = "";
      }
      btn.disabled = true;
      btn.textContent = "Sending...";
      try {
        await postLead({
          website: website,
          current_website: website,
          email: email,
          form_type: "1-hour-preview",
          page: form.page.value,
          message: "1-hour preview request",
          _gotcha: form._gotcha.value
        });
        form.hidden = true;
        setStatus(status, "ok", "Got it. We'll send your preview within an hour. If it's urgent, call or text (949) 836-8430.");
      } catch (err) {
        btn.disabled = false;
        btn.textContent = original;
        setStatus(status, "err", "That didn't go through. Please try again, or email us directly at projects@ocwebwork.com.");
      }
    });
  }

  window.OCWW = window.OCWW || {};
  window.OCWW.postLead = postLead;
  window.OCWW.setStatus = setStatus;
  bindPreviewForm(document.getElementById("previewForm"));
  bindPreviewForm(document.getElementById("contactForm"));
  bindHourForm(document.getElementById("hourForm"));
})();
