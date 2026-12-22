(function () {
  var cfg = window.OCWW_BOOKING;
  var tz = cfg.timezone;

  function sanitizeBusiness(raw) {
    if (!raw) return "";
    var value = String(raw).replace(/\+/g, " ");
    try { value = decodeURIComponent(value); } catch (err) {}
    value = value.replace(/[^A-Za-z0-9 &'.\-]/g, "");
    value = value.replace(/\s+/g, " ").trim();
    if (value.length > 60) value = value.slice(0, 60).trim();
    return value;
  }

  function partsInZone(date) {
    var fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
    var map = {};
    fmt.formatToParts(date).forEach(function (part) {
      if (part.type !== "literal") map[part.type] = part.value;
    });
    return {
      weekday: map.weekday,
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day),
      hour: Number(map.hour),
      minute: Number(map.minute),
      second: Number(map.second)
    };
  }

  function ymd(parts) {
    return String(parts.year) + "-" + String(parts.month).padStart(2, "0") + "-" + String(parts.day).padStart(2, "0");
  }

  function weekdayIndex(date) {
    var name = partsInZone(date).weekday;
    return { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[name];
  }

  function offsetMinutes(date) {
    var p = partsInZone(date);
    var asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    return (asUTC - date.getTime()) / 60000;
  }

  function ptLocalToUtcMs(day, hm) {
    var bits = day.split("-").map(Number);
    var time = hm.split(":").map(Number);
    var guess = Date.UTC(bits[0], bits[1] - 1, bits[2], time[0], time[1], 0);
    for (var i = 0; i < 4; i++) {
      var off = offsetMinutes(new Date(guess));
      guess = Date.UTC(bits[0], bits[1] - 1, bits[2], time[0], time[1], 0) - off * 60000;
    }
    return guess;
  }

  function isoWithOffset(day, hm) {
    var ms = ptLocalToUtcMs(day, hm);
    var off = offsetMinutes(new Date(ms));
    var sign = off >= 0 ? "+" : "-";
    var abs = Math.abs(off);
    var oh = String(Math.floor(abs / 60)).padStart(2, "0");
    var om = String(abs % 60).padStart(2, "0");
    return day + "T" + hm + ":00" + sign + oh + ":" + om;
  }

  function addDaysYmd(day, count) {
    var ms = ptLocalToUtcMs(day, "12:00") + count * 86400000;
    return ymd(partsInZone(new Date(ms)));
  }

  function formatDayLabel(day) {
    var ms = ptLocalToUtcMs(day, "12:00");
    return new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      weekday: "short",
      month: "short",
      day: "numeric"
    }).format(new Date(ms));
  }

  function formatTimeLabel(hm) {
    var bits = hm.split(":").map(Number);
    var hour = bits[0];
    var suffix = hour >= 12 ? "PM" : "AM";
    var h12 = hour % 12;
    if (h12 === 0) h12 = 12;
    return h12 + ":" + String(bits[1]).padStart(2, "0") + " " + suffix;
  }

  function formatSlotLabel(day, hm) {
    var ms = ptLocalToUtcMs(day, hm);
    var datePart = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      weekday: "short",
      month: "short",
      day: "numeric"
    }).format(new Date(ms));
    return datePart + ", " + formatTimeLabel(hm) + " PT";
  }

  function minutes(hm) {
    var bits = hm.split(":").map(Number);
    return bits[0] * 60 + bits[1];
  }

  function hmFromMinutes(total) {
    var h = Math.floor(total / 60);
    var m = total % 60;
    return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
  }

  function openDays() {
    var today = ymd(partsInZone(new Date()));
    var days = [];
    var cursor = addDaysYmd(today, 1);
    while (days.length < cfg.openDayCount) {
      var idx = weekdayIndex(new Date(ptLocalToUtcMs(cursor, "12:00")));
      if (cfg.weeklyHours[idx]) days.push(cursor);
      cursor = addDaysYmd(cursor, 1);
    }
    return days;
  }

  function slotsForDay(day) {
    var idx = weekdayIndex(new Date(ptLocalToUtcMs(day, "12:00")));
    var hours = cfg.weeklyHours[idx];
    if (!hours) return [];
    var start = minutes(hours.start);
    var end = minutes(hours.end);
    var leadMs = Date.now() + cfg.minLeadHours * 3600000;
    var out = [];
    for (var t = start; t + cfg.slotMinutes <= end; t += cfg.slotMinutes) {
      var hm = hmFromMinutes(t);
      var utc = ptLocalToUtcMs(day, hm);
      if (utc >= leadMs) out.push(hm);
    }
    return out;
  }

  var heading = document.getElementById("bookHeading");
  var businessField = document.getElementById("bookBusiness");
  var params = new URLSearchParams(location.search);
  var businessName = sanitizeBusiness(params.get("b") || "");
  if (heading) {
    heading.textContent = businessName
      ? "Let's go over the homepage preview for " + businessName
      : "Let's go over your new homepage preview";
  }
  if (businessField && businessName) businessField.value = businessName;

  var interestField = document.getElementById("bookInterest");
  if (interestField) {
    var interest = params.get("interest") || "";
    interestField.value = interest === "booking" || interest === "rebuild" ? interest : "";
  }
  var pageField = document.getElementById("bookPage");
  if (pageField) pageField.value = location.pathname;

  var dayList = document.getElementById("dayList");
  var timeList = document.getElementById("timeList");
  var timeHelp = document.getElementById("timeHelp");
  var form = document.getElementById("bookForm");
  var slotStart = document.getElementById("slotStart");
  var slotLabel = document.getElementById("slotLabel");
  var chosen = document.getElementById("chosenSlot");
  var selectedDay = "";
  var selectedTime = "";
  var taken = {};

  function renderDays() {
    dayList.textContent = "";
    openDays().forEach(function (day) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = formatDayLabel(day);
      btn.setAttribute("aria-pressed", day === selectedDay ? "true" : "false");
      btn.addEventListener("click", function () {
        selectedDay = day;
        selectedTime = "";
        slotStart.value = "";
        slotLabel.value = "";
        chosen.textContent = "";
        renderDays();
        renderTimes();
      });
      dayList.appendChild(btn);
    });
  }

  function renderTimes() {
    timeList.textContent = "";
    if (!selectedDay) {
      timeHelp.textContent = "Pick a day first.";
      return;
    }
    var slots = slotsForDay(selectedDay);
    if (!slots.length) {
      timeHelp.textContent = "No open times left that day. Pick another day.";
      return;
    }
    timeHelp.textContent = "Times are Pacific Time.";
    slots.forEach(function (hm) {
      var iso = isoWithOffset(selectedDay, hm);
      var btn = document.createElement("button");
      btn.type = "button";
      var isTaken = !!taken[iso];
      btn.textContent = isTaken ? formatTimeLabel(hm) + " Taken" : formatTimeLabel(hm);
      btn.disabled = isTaken;
      btn.setAttribute("aria-pressed", selectedTime === hm ? "true" : "false");
      btn.addEventListener("click", function () {
        selectedTime = hm;
        slotStart.value = iso;
        slotLabel.value = formatSlotLabel(selectedDay, hm);
        chosen.textContent = "Selected: " + slotLabel.value;
        renderTimes();
      });
      timeList.appendChild(btn);
    });
  }

  async function loadTaken() {
    try {
      var res = await fetch("/api/booked");
      var body = await res.json();
      if (res.ok && body && body.ok === true && Array.isArray(body.slots)) {
        body.slots.forEach(function (slot) { taken[slot] = true; });
        if (selectedDay) renderTimes();
      }
    } catch (err) {}
  }

  renderDays();
  renderTimes();
  loadTaken();

  if (!form) return;
  var status = document.querySelector("[data-book-status]");
  var btn = form.querySelector('button[type="submit"]');
  var original = btn.textContent;

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (form._gotcha.value) return;
    if (!slotStart.value || !slotLabel.value) {
      window.OCWW.setStatus(status, "err", "Pick a day and time first.");
      return;
    }
    btn.disabled = true;
    btn.textContent = "Sending...";
    var first = form.name.value.trim().split(/\s+/)[0] || "there";
    var payload = {
      name: form.name.value.trim(),
      business: form.business.value.trim(),
      email: form.email.value.trim(),
      phone: form.phone.value.trim(),
      current_website: form.current_website.value.trim(),
      message: form.message.value.trim(),
      form_type: "booking",
      slot_start_pt: slotStart.value,
      slot_label: slotLabel.value,
      page: pageField ? pageField.value : location.pathname,
      interest: interestField ? interestField.value : "",
      _gotcha: form._gotcha.value
    };
    if (payload.slot_label && payload.message.indexOf(payload.slot_label) === -1) {
      payload.message = ("Requested call: " + payload.slot_label + (payload.message ? ". " + payload.message : "")).trim();
    }
    try {
      await window.OCWW.postLead(payload);
      form.hidden = true;
      document.getElementById("schedulerPick").hidden = true;
      window.OCWW.setStatus(status, "ok", "Thanks, " + first + ". We got your request for " + payload.slot_label.replace(", ", " at ") + ". We'll confirm by email shortly. Need to change it? Reply to our email or call or text (949) 836-8430.");
    } catch (err) {
      btn.disabled = false;
      btn.textContent = original;
      window.OCWW.setStatus(status, "err", "That didn't go through. Please try again, or email projects@ocwebwork.com with the time you'd like.");
    }
  });
})();
