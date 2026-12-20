(() => {
  "use strict";

  // Status online (Supabase Realtime Presence) + counter pengunjung unik.
  // Kunci anon memang publik; akses tabel dibatasi lewat RLS + RPC.
  const SUPABASE_URL = "https://cztxiwuhrmjmisqfshwl.supabase.co";
  const SUPABASE_ANON_KEY =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN6dHhpd3Vocm1qbWlzcWZzaHdsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3NTA2MTEsImV4cCI6MjExMzMyNjYxMX0.muo561BJa-YjizcFKi4Nxgvt4FOfMF72lSYLEjA9rFA";

  const VISITOR_KEY = "urjuzah.visitor";
  const ONLINE_CHANNEL = "online:quran-poems";
  const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  const $ = (id) => document.getElementById(id);
  const statsEl = $("liveStats");
  const onlineEl = $("onlineStat");
  const onlineCountEl = $("onlineCount");
  const visitorEl = $("visitorStat");
  const visitorCountEl = $("visitorCount");

  if (!statsEl || !onlineEl || !onlineCountEl || !visitorEl || !visitorCountEl) {
    return;
  }

  const lib = window.supabase;
  if (!lib || typeof lib.createClient !== "function") return;

  const fmt = new Intl.NumberFormat("id-ID");

  const makeId = () => {
    try {
      if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
      }
      const bytes = new Uint8Array(16);
      window.crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      return [
        hex.slice(0, 8),
        hex.slice(8, 12),
        hex.slice(12, 16),
        hex.slice(16, 20),
        hex.slice(20),
      ].join("-");
    } catch {
      return "10000000-1000-4000-8000-" + String(Date.now()).padStart(12, "0").slice(-12);
    }
  };

  const readVisitorId = () => {
    try {
      const saved = localStorage.getItem(VISITOR_KEY);
      if (saved && UUID_RE.test(saved)) return saved;
      const id = makeId();
      localStorage.setItem(VISITOR_KEY, id);
      return id;
    } catch {
      return makeId();
    }
  };

  const visitorId = readVisitorId();

  let client;
  try {
    client = lib.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  } catch {
    return;
  }

  const showStats = () => {
    statsEl.hidden = false;
  };

  // Pengunjung unik: ID anonim per browser, dihitung sekali oleh RPC.
  const loadVisitorCount = () => {
    client
      .rpc("register_visitor", { p_id: visitorId })
      .then(({ data, error }) => {
        if (error) return;
        const total = Number(data);
        if (!Number.isFinite(total)) return;
        const label = fmt.format(total);
        visitorCountEl.textContent = label;
        visitorEl.title = label + " pengunjung unik";
        visitorEl.hidden = false;
        showStats();
      })
      .catch(() => {});
  };

  // Online: key presence memakai ID pengunjung, jadi beberapa tab di browser
  // yang sama tetap dihitung satu orang.
  try {
    const channel = client.channel(ONLINE_CHANNEL, {
      config: { presence: { key: visitorId } },
    });

    let tracked = false;

    const renderOnline = () => {
      const state = channel.presenceState() || {};
      const count = Object.keys(state).length;
      if (count < 1) return;
      const label = fmt.format(count);
      onlineCountEl.textContent = label;
      onlineEl.title = label + " pengunjung sedang online";
      onlineEl.hidden = false;
      showStats();
    };

    channel.on("presence", { event: "sync" }, renderOnline);
    channel.on("presence", { event: "join" }, renderOnline);
    channel.on("presence", { event: "leave" }, renderOnline);

    channel.subscribe((status) => {
      if (status !== "SUBSCRIBED" || tracked) return;
      tracked = true;
      Promise.resolve(
        channel.track({ online: true, at: new Date().toISOString() })
      ).catch(() => {});
    });

    window.addEventListener("pagehide", () => {
      try {
        client.removeChannel(channel);
      } catch {
        /* abaikan */
      }
    });
  } catch {
    /* realtime tidak tersedia */
  }

  loadVisitorCount();
})();
