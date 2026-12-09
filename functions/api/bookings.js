export async function onRequest(context) {
  const { request, env } = context;
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate"
  };

  const respond = (data, status = 200) =>
    new Response(JSON.stringify(data), { status, headers });

  try {
    if (!env.DB) return respond({ error: "La base de datos no está configurada." }, 500);

    if (request.method === "GET") {
      const result = await env.DB.prepare(
        "SELECT slot_id, client FROM reservas ORDER BY slot_id"
      ).all();

      const bookings = {};
      for (const row of result.results || []) {
        bookings[row.slot_id] = { booked: true, client: row.client };
      }
      return respond({ bookings });
    }

    if (request.method === "PUT") {
      const body = await request.json();
      const slotId = typeof body.slotId === "string" ? body.slotId : "";
      const client = typeof body.client === "string" ? body.client.trim() : "";

      if (!/^\d{4}-\d{2}-\d{2}_\d{4}$/.test(slotId)) {
        return respond({ error: "El horario indicado no es válido." }, 400);
      }
      if (!client || client.length > 70) {
        return respond({ error: "Ingresá un nombre de hasta 70 caracteres." }, 400);
      }

      await env.DB.prepare(
        "INSERT INTO reservas (slot_id, client, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(slot_id) DO UPDATE SET client = excluded.client, updated_at = CURRENT_TIMESTAMP"
      ).bind(slotId, client).run();

      return respond({ ok: true });
    }

    if (request.method === "DELETE") {
      const url = new URL(request.url);
      if (url.searchParams.get("all") === "1") {
        await env.DB.prepare("DELETE FROM reservas").run();
        return respond({ ok: true });
      }

      const slotId = url.searchParams.get("slotId") || "";
      if (!/^\d{4}-\d{2}-\d{2}_\d{4}$/.test(slotId)) {
        return respond({ error: "El horario indicado no es válido." }, 400);
      }
      await env.DB.prepare("DELETE FROM reservas WHERE slot_id = ?").bind(slotId).run();
      return respond({ ok: true });
    }

    return respond({ error: "Método no permitido." }, 405);
  } catch (error) {
    return respond({ error: "No se pudo completar la operación. Intentá nuevamente." }, 500);
  }
}
