import { onRequestPost as handleLead } from "./functions/api/lead.js";
import { onRequestGet as handleBooked } from "./functions/api/booked.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/lead" && request.method === "POST") {
      return handleLead({ request, env });
    }
    if (url.pathname === "/api/booked" && request.method === "GET") {
      return handleBooked({ request, env });
    }
    return env.ASSETS.fetch(request);
  }
};
