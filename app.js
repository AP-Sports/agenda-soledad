(() => {
  "use strict";

  const STORAGE_KEY = "soledad-agenda-reservas-v1";
  const START_DATE = new Date(2026, 11, 9, 12);
  const END_DATE = new Date(2027, 1, 25, 12);
  const SCHEDULE = {
    1: ["13:00", "18:00"],
    3: ["13:00"],
    4: ["08:00", "10:00"]
  };
  const DAY_NAMES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const MONTH_NAMES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  const $ = (id) => document.getElementById(id);
  const dialog = $("booking-dialog");
  const input = $("client-name");
  let selectedSlotId = null;
  let weekOffset = 0;

  function dateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function formatDate(date, options = {}) {
    return new Intl.DateTimeFormat("es-AR", options).format(date);
  }

  function makeSlots() {
    const slots = [];
    for (let date = new Date(START_DATE); date <= END_DATE; date.setDate(date.getDate() + 1)) {
      const times = SCHEDULE[date.getDay()] || [];
      for (const time of times) {
        slots.push({
          id: `${dateKey(date)}_${time.replace(":", "")}`,
          date: new Date(date),
          time
        });
      }
    }
    return slots;
  }

  const slots = makeSlots();
  const weeks = [];
  for (const slot of slots) {
    const monday = new Date(slot.date);
    const day = monday.getDay();
    monday.setDate(monday.getDate() - (day === 0 ? 6 : day - 1));
    const key = dateKey(monday);
    let week = weeks.find(item => item.key === key);
    if (!week) {
      week = { key, monday, slots: [] };
      weeks.push(week);
    }
    week.slots.push(slot);
  }

  function loadBookings() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
    } catch {
      return {};
    }
  }

  let bookings = loadBookings();

  function saveBookings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    } catch {
      alert("No se pudo guardar en este navegador. Revisá el espacio disponible o la configuración de privacidad.");
    }
  }

  function updateSummary() {
    const reserved = slots.filter(slot => bookings[slot.id]?.booked).length;
    $("reserved-count").textContent = reserved;
    $("free-count").textContent = slots.length - reserved;
    $("week-count").textContent = weeks.length;
  }

  function render() {
    const week = weeks[weekOffset];
    if (!week) return;

    $("period-title").textContent = `${MONTH_NAMES[week.monday.getMonth()]} ${week.monday.getFullYear()}`;
    $("previous").disabled = weekOffset === 0;
    $("next").disabled = weekOffset === weeks.length - 1;

    const end = week.slots[week.slots.length - 1].date;
    $("weeks").innerHTML = "";
    const card = document.createElement("article");
    card.className = "week-card";

    const heading = document.createElement("div");
    heading.className = "week-heading";
    const title = document.createElement("h3");
    title.className = "day-title";
    title.textContent = `Semana del ${formatDate(week.monday, { day: "numeric", month: "long" })}`;
    const range = document.createElement("span");
    range.className = "week-date";
    range.textContent = formatDate(end, { day: "numeric", month: "short" });
    heading.append(title, range);

    const list = document.createElement("div");
    list.className = "slot-list";
    for (const slot of week.slots) {
      const booking = bookings[slot.id] || {};
      const isBooked = Boolean(booking.booked);
      const button = document.createElement("button");
      button.type = "button";
      button.className = `slot${isBooked ? " is-booked" : ""}`;
      button.setAttribute("aria-label", `${DAY_NAMES[slot.date.getDay()]} ${formatDate(slot.date, { day: "numeric", month: "long" })}, ${slot.time}, ${isBooked ? "reservado" : "disponible"}`);

      const time = document.createElement("span");
      time.className = "slot-time";
      time.textContent = slot.time;

      const details = document.createElement("span");
      details.className = "slot-details";
      const state = document.createElement("span");
      state.className = "slot-state";
      state.textContent = isBooked ? "Reservado" : "Disponible";
      details.append(state);

      if (isBooked && booking.client) {
        const client = document.createElement("span");
        client.className = "slot-client";
        client.textContent = booking.client;
        details.append(client);
      }

      const badge = document.createElement("span");
      badge.className = "slot-badge";
      badge.textContent = isBooked ? "Ocupado" : "Libre";
      button.append(time, details, badge);
      button.addEventListener("click", () => openBooking(slot));
      list.append(button);
    }

    card.append(heading, list);
    $("weeks").append(card);
    updateSummary();
  }

  function openBooking(slot) {
    selectedSlotId = slot.id;
    const booking = bookings[slot.id] || {};
    const booked = Boolean(booking.booked);
    $("dialog-heading").textContent = booked ? "Editar reserva" : "Reservar horario";
    $("dialog-date").textContent = `${DAY_NAMES[slot.date.getDay()]} ${formatDate(slot.date, { day: "numeric", month: "long", year: "numeric" })} · ${slot.time} hs`;
    input.value = booking.client || "";
    $("release-booking").classList.toggle("visible", booked);
    $("save-booking").textContent = booked ? "Guardar cambios" : "Guardar reserva";
    dialog.showModal();
    input.focus();
  }

  $("booking-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!selectedSlotId) return;
    if (dialog.returnValue === "cancel") {
      dialog.close();
      return;
    }
    bookings[selectedSlotId] = { booked: true, client: input.value.trim() };
    saveBookings();
    dialog.close();
    render();
  });

  $("release-booking").addEventListener("click", () => {
    if (!selectedSlotId) return;
    delete bookings[selectedSlotId];
    saveBookings();
    dialog.close();
    render();
  });

  $("previous").addEventListener("click", () => {
    if (weekOffset > 0) {
      weekOffset--;
      render();
    }
  });

  $("next").addEventListener("click", () => {
    if (weekOffset < weeks.length - 1) {
      weekOffset++;
      render();
    }
  });

  $("reset").addEventListener("click", () => {
    if (!confirm("¿Querés borrar todas las reservas y dejar todos los horarios disponibles?")) return;
    bookings = {};
    saveBookings();
    render();
  });

  render();
})();