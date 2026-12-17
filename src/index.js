
const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbyWA4DX3UX-xxeXiWIreGZ12SlNhJNCRPU7pBbKIzDMhuo9BB4HkmVkSmiMFkAIjscezg/exec";

const ALLOWED_ORIGIN =
  "https://kurikulum-trensains.pages.dev";

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...headers
    }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const method = request.method;

    // Pemeriksaan status Worker
    if (method === "GET" && !origin) {
      return json({
        success: true,
        application: "Kurikulum Trensains",
        worker: "kurikulum-trensains",
        status: "online"
      });
    }

    // Konfigurasi CORS
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };

    // Validasi Origin
    if (origin !== ALLOWED_ORIGIN) {
      return json({
        success: false,
        message: "Origin tidak diizinkan."
      }, 403);
    }

    // Preflight
    if (method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: cors
      });
    }

    // Hanya POST
    if (method !== "POST") {
      return json({
        success: false,
        message: "Method tidak diizinkan."
      }, 405, cors);
    }

    // Validasi secret
    if (!env.CF_GATEWAY_KEY) {
      return json({
        success: false,
        message: "CF_GATEWAY_KEY belum dikonfigurasi."
      }, 500, cors);
    }

    try {
      const payload = await request.json();

      if (
        !payload ||
        typeof payload !== "object" ||
        Array.isArray(payload)
      ) {
        return json({
          success: false,
          message: "Format data tidak valid."
        }, 400, cors);
      }

      // Tambahkan secret untuk Apps Script
      payload._gatewayKey = env.CF_GATEWAY_KEY;

      // Kirim ke Apps Script
      const response = await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload),
        redirect: "follow"
      });

      const result = await response.text();

      return new Response(result, {
        status: response.status,
        headers: {
          ...cors,
          "Content-Type":
            response.headers.get("Content-Type") ||
            "application/json; charset=utf-8"
        }
      });

    } catch (error) {
      return json({
        success: false,
        message: "Terjadi kesalahan pada gateway."
      }, 500, cors);
    }
  }
};
