const DEFAULT_SHEET_URL = "https://script.google.com/macros/s/AKfycbxYqZMhPyvMjeLjCXeguDpyaym-omAv2ibMpmE8J9HXpsKsZdviwIGYPC_taV9qQp6eTQ/exec";

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

function clean(value, max) {
  return String(value || "").trim().slice(0, max || 2000);
}

export async function onRequestPost(context) {
  let data;
  try {
    data = await context.request.json();
  } catch (err) {
    return json({ ok: false, error: "Invalid JSON" }, 400);
  }

  if (clean(data._gotcha, 200)) {
    return json({ ok: true });
  }

  const formType = clean(data.form_type, 40) || "preview";
  const name = clean(data.name, 120);
  const email = clean(data.email, 200);
  const website = clean(data.website || data.current_website, 300);
  if (!email || email.indexOf("@") === -1) {
    return json({ ok: false, error: "A valid email is required" }, 400);
  }
  if (formType === "1-hour-preview") {
    if (!website || website.indexOf(".") === -1) {
      return json({ ok: false, error: "A website is required" }, 400);
    }
  } else if (!name) {
    return json({ ok: false, error: "Name and email are required" }, 400);
  }
  if (formType === "booking" && !clean(data.slot_start_pt, 40)) {
    return json({ ok: false, error: "A time slot is required" }, 400);
  }

  const payload = {
    name: name,
    business: clean(data.business, 160),
    current_website: website || clean(data.current_website, 300),
    email: email,
    phone: clean(data.phone, 40),
    message: clean(data.message, 4000),
    form_type: formType,
    slot_start_pt: clean(data.slot_start_pt, 40),
    slot_label: clean(data.slot_label, 80),
    page: clean(data.page, 200),
    interest: clean(data.interest, 40),
    budget: ""
  };

  const sheetUrl = (context.env && context.env.SHEET_URL) || DEFAULT_SHEET_URL;
  let upstream;
  try {
    upstream = await fetch(sheetUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "follow"
    });
  } catch (err) {
    return json({ ok: false, error: "Could not reach the lead sheet" }, 502);
  }

  const text = await upstream.text();
  let parsed = {};
  try { parsed = JSON.parse(text); } catch (err) { parsed = {}; }
  const saved = upstream.ok && (parsed.ok === true || parsed.result === "ok");
  if (!saved) {
    return json({ ok: false, error: "The lead sheet did not confirm the save" }, 502);
  }
  return json({ ok: true });
}
