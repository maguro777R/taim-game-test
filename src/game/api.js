export const API_ENDPOINT = "https://jsonplaceholder.typicode.com/posts";

export async function submitGameEvent(event) {
  const payload = {
    eventType: event.eventType,
    creatureName: event.creatureName,
    level: event.level,
    timestamp: event.timestamp || new Date().toISOString(),
    partySize: event.partySize,
  };

  try {
    const response = await fetch(API_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Request failed with ${response.status}`);
    }

    const data = await response.json();
    console.info("Game event submitted", payload, data);
    return { ok: true, message: `API sync ok: ${payload.eventType}` };
  } catch (error) {
    console.warn("Game event submit failed", error);
    return { ok: false, message: `API sync failed: ${payload.eventType}` };
  }
}
