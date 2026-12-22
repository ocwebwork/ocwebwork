function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function headerList_() {
  return [
    "Timestamp",
    "Name",
    "Business",
    "Current Website",
    "Email",
    "Budget",
    "Message",
    "Phone",
    "Form Type",
    "Slot Start PT",
    "Slot Label",
    "Page",
    "Interest",
    "Status"
  ];
}

function ensureHeaders_(sheet) {
  var needed = headerList_();
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(needed);
    sheet.getRange(1, 1, 1, needed.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
    return needed;
  }
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  for (var i = 0; i < needed.length; i++) {
    if (headers.indexOf(needed[i]) === -1) {
      var col = sheet.getLastColumn() + 1;
      sheet.getRange(1, col).setValue(needed[i]).setFontWeight("bold");
      headers.push(needed[i]);
    }
  }
  return headers;
}

function readPayload_(e) {
  var d = (e && e.parameter) ? e.parameter : {};
  if ((!d.name && !d.email && !d.website && !d.current_website) && e && e.postData && e.postData.contents) {
    try { d = JSON.parse(e.postData.contents); } catch (ignore) {}
  }
  return d || {};
}

function rowFromPayload_(headers, d) {
  var formType = d.form_type || "preview";
  var message = d.message || "";
  var website = d.current_website || d.website || "";
  if (formType === "booking" && d.slot_label && String(message).indexOf(d.slot_label) === -1) {
    message = "Requested call: " + d.slot_label + (message ? ". " + message : "");
  }
  var values = {
    "Timestamp": new Date().toLocaleString("en-US", { timeZone: "America/Los_Angeles" }),
    "Name": d.name || "",
    "Business": d.business || "",
    "Current Website": website,
    "Email": d.email || "",
    "Budget": d.budget || "",
    "Message": message,
    "Phone": d.phone || "",
    "Form Type": formType,
    "Slot Start PT": d.slot_start_pt || "",
    "Slot Label": d.slot_label || "",
    "Page": d.page || "",
    "Interest": d.interest || "",
    "Status": formType === "booking" ? "requested" : ""
  };
  return headers.map(function (header) {
    return values.hasOwnProperty(header) ? values[header] : "";
  });
}

function notify_(d) {
  var formType = d.form_type || "preview";
  var who = d.business || d.name || d.current_website || d.website || "Website visitor";
  var subject = formType === "booking"
    ? "Call request: " + who + " - " + (d.slot_label || "")
    : formType === "1-hour-preview"
      ? "1-hour preview: " + who
      : "Preview request: " + who;
  var lines = [
    "Form: " + formType,
    "Name: " + (d.name || ""),
    "Business: " + (d.business || ""),
    "Email: " + (d.email || ""),
    "Phone: " + (d.phone || ""),
    "Website: " + (d.current_website || d.website || ""),
    "Slot: " + (d.slot_label || ""),
    "Page: " + (d.page || ""),
    "Interest: " + (d.interest || ""),
    "",
    d.message || ""
  ];
  MailApp.sendEmail("projects@ocwebwork.com", subject, lines.join("\n"));
}

function bookedSlots_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Sheet1")
    || SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  if (sheet.getLastRow() < 2) return [];
  var headers = ensureHeaders_(sheet);
  var slotCol = headers.indexOf("Slot Start PT");
  var statusCol = headers.indexOf("Status");
  if (slotCol === -1) return [];
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues();
  var slots = [];
  for (var i = 0; i < rows.length; i++) {
    var status = statusCol === -1 ? "" : String(rows[i][statusCol] || "").toLowerCase();
    var slot = String(rows[i][slotCol] || "");
    if (slot && (status === "booked" || status === "confirmed")) slots.push(slot);
  }
  return slots;
}

function doPost(e) {
  try {
    var d = readPayload_(e);
    if (d._gotcha) return jsonOut_({ ok: true, result: "ok" });
    var formType = d.form_type || "preview";
    var website = d.current_website || d.website || "";
    if (!d.email) return jsonOut_({ ok: false, result: "error", error: "Email is required" });
    if (formType === "1-hour-preview") {
      if (!website) return jsonOut_({ ok: false, result: "error", error: "Website and email are required" });
      d.current_website = website;
      if (!d.message) d.message = "1-hour preview request";
    } else if (!d.name) {
      return jsonOut_({ ok: false, result: "error", error: "Name and email are required" });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Sheet1") || ss.getActiveSheet();
    var headers = ensureHeaders_(sheet);
    sheet.appendRow(rowFromPayload_(headers, d));
    try { notify_(d); } catch (mailErr) {}
    return jsonOut_({ ok: true, result: "ok" });
  } catch (err) {
    return jsonOut_({ ok: false, result: "error", error: err.toString() });
  }
}

function doGet(e) {
  var action = e && e.parameter && e.parameter.action;
  if (action === "booked") {
    try {
      return jsonOut_({ ok: true, result: "ok", slots: bookedSlots_() });
    } catch (err) {
      return jsonOut_({ ok: false, result: "error", slots: [], error: err.toString() });
    }
  }
  return jsonOut_({ ok: true, result: "ok", message: "OC Web Work form endpoint is live." });
}
