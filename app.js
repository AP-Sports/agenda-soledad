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
  const dates = [];
  for (const slot of slots) {
    const key = dateKey(slot.date);
    let day = dates.find(item => item.key === key);
    if (!day) {
      day = { key, date: slot.date, slots: [] };
      dates.push(day);
    }
    day.slots.push(slot);
  }

  const months = [];
  for (const day of dates) {
    const key = `${day.date.getFullYear()}-${day.date.getMonth()}`;
    let month = months.find(item => item.key === key);
    if (!month) {
      month = { key, date: day.date, days: [] };
      months.push(month);
    }
    month.days.push(day);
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
    $("total-count").textContent = slots.length;
  }

  function render() {
    const container = $("months");
    container.innerHTML = "";

    for (const month of months) {
      const section = document.createElement("section");
      section.className = "month-section";

      const monthTitle = document.createElement("h3");
      monthTitle.className = "month-title";
      monthTitle.textContent = `${MONTH_NAMES[month.date.getMonth()]} ${month.date.getFullYear()}`;
      section.append(monthTitle);

      const dayList = document.createElement("div");
      dayList.className = "day-list";

      for (const day of month.days) {
        const card = document.createElement("article");
        card.className = "day-card";

        const heading = document.createElement("div");
        heading.className = "day-heading";
        const title = document.createElement("h4");
        title.className = "day-title";
        title.textContent = `${DAY_NAMES[day.date.getDay()]} ${formatDate(day.date, { day: "numeric" })}`;
        heading.append(title);

        const list = document.createElement("div");
        list.className = "slot-list";

        for (const slot of day.slots) {
          const booking = bookings[slot.id] || {};
          const isBooked = Boolean(booking.booked);
          const button = document.createElement("button");
          button.type = "button";
          button.className = `slot${isBooked ? " is-booked" : ""}`;
          button.setAttribute("aria-label", `${DAY_NAMES[slot.date.getDay()]} ${formatDate(slot.date, { day: "numeric", month: "long" })}, ${slot.time}, ${isBooked ? "reservado" : "disponible"}`);

          const time = document.createElement("span");
          time.className = "slot-time";
          time.textContent = `${slot.time} hs`;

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
        dayList.append(card);
      }

      section.append(dayList);
      container.append(section);
    }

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
    const client = input.value.trim();
    if (!client) {
      input.setCustomValidity("Escribí un nombre para confirmar la reserva.");
      input.reportValidity();
      return;
    }
    input.setCustomValidity("");
    bookings[selectedSlotId] = { booked: true, client };
    saveBookings();
    dialog.close();
    render();
  });

  input.addEventListener("input", () => input.setCustomValidity(""));
  $("cancel-booking").addEventListener("click", () => dialog.close());

  $("release-booking").addEventListener("click", () => {
    if (!selectedSlotId) return;
    if (!confirm("¿Seguro que querés marcar este turno como disponible? Se eliminará la reserva actual.")) return;
    delete bookings[selectedSlotId];
    saveBookings();
    dialog.close();
    render();
  });

  $("reset").addEventListener("click", () => {
    if (!confirm("¿Querés borrar todas las reservas y dejar todos los horarios disponibles?")) return;
    bookings = {};
    saveBookings();
    render();
  });

  render();
})();