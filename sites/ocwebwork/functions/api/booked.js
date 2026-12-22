const DEFAULT_SHEET_URL = "https://script.google.com/macros/s/AKfycbxYqZMhPyvMjeLjCXeguDpyaym-omAv2ibMpmE8J9HXpsKsZdviwIGYPC_taV9qQp6eTQ/exec";

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

export async function onRequestGet(context) {
  const sheetUrl = (context.env && context.env.SHEET_URL) || DEFAULT_SHEET_URL;
  const join = sheetUrl.indexOf("?") === -1 ? "?" : "&";
  try {
    const upstream = await fetch(sheetUrl + join + "action=booked", { redirect: "follow" });
    const text = await upstream.text();
    let parsed = {};
    try { parsed = JSON.parse(text); } catch (err) { parsed = {}; }
    if (upstream.ok && parsed && Array.isArray(parsed.slots)) {
      return json({ ok: true, slots: parsed.slots.filter(function (slot) {
        return typeof slot === "string" && slot.length < 40;
      }) });
    }
  } catch (err) {}
  return json({ ok: true, slots: [] });
}
