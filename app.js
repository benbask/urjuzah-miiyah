(() => {
  "use strict";

  const DATA = window.POEM_DATA;
  if (!DATA || !Array.isArray(DATA.verses)) {
    console.error("Data bait tidak ditemukan.");
    return;
  }

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };

  const ICON_PLAY =
    '<svg class="ico-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  const ICON_PAUSE =
    '<svg class="ico-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zM13 5h3v14h-3z"/></svg>';

  const STORE = {
    theme: "urjuzah.theme",
    size: "urjuzah.size",
    reciter: "urjuzah.reciter",
  };

  const readStore = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const writeStore = (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* penyimpanan tidak tersedia */
    }
  };

  /* ----------------------------------------------------------
     Tema terang / gelap
     ---------------------------------------------------------- */

  const themeMeta = $('meta[name="theme-color"]');
  const applyTheme = (theme) => {
    document.documentElement.dataset.theme = theme;
    if (themeMeta) themeMeta.content = theme === "dark" ? "#050d0a" : "#efe6d3";
    writeStore(STORE.theme, theme);
  };
  applyTheme(readStore(STORE.theme) || "dark");

  $("#themeToggle").addEventListener("click", () => {
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });

  /* ----------------------------------------------------------
     Ukuran teks Arab
     ---------------------------------------------------------- */

  let storedSize = parseInt(readStore(STORE.size) || "", 10);
  if (!Number.isFinite(storedSize)) storedSize = 0;
  let arSize = storedSize || 0;

  const applySize = (size) => {
    arSize = Math.max(22, Math.min(46, size));
    document.documentElement.style.setProperty("--ar-size", arSize + "px");
    writeStore(STORE.size, String(arSize));
  };
  if (arSize) applySize(arSize);

  $("#fontUp").addEventListener("click", () => applySize((arSize || 30) + 2));
  $("#fontDown").addEventListener("click", () => applySize((arSize || 30) - 2));

  /* ----------------------------------------------------------
     Data & render daftar bait
     ---------------------------------------------------------- */

  const verseByN = new Map(DATA.verses.map((v) => [v.n, v]));
  const LAST_N = Math.max(...DATA.verses.map((v) => v.n));
  const cards = new Map();
  const baitWords = new Map();
  const searchBlobs = new Map();

  const versesEl = $("#verses");
  const frag = document.createDocumentFragment();

  const normalize = (value) =>
    String(value)
      .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/[،؛؟.:!()\[\]{}"«»'’‘,]/g, "")
      .toLowerCase()
      .trim();

  const appendWords = (parent, words, verse, entries) => {
    words.forEach((word) => {
      if (word.pre) parent.appendChild(document.createTextNode(word.pre));
      const button = make("button", "word", word.t);
      button.type = "button";
      button.setAttribute(
        "aria-label",
        `Kata ${word.t}${word.g ? ": " + word.g : ""}, bait ${verse.n}`
      );
      const index = entries.length;
      button.addEventListener("click", () => openSheet(verse.n, index));
      parent.appendChild(button);
      if (word.post) {
        parent.appendChild(make("span", "punct", word.post));
      }
      parent.appendChild(document.createTextNode(" "));
      entries.push({ el: button, word, hemi: parent.dataset.hemi });
    });
  };

  let actualWordCount = 0;

  for (const verse of DATA.verses) {
    const li = make("li", "bait");
    li.id = "bait-" + verse.n;
    li.dataset.n = String(verse.n);

    const head = make("div", "bait-head");
    const index = make("div", "bait-index");
    index.append(
      make("span", "n", String(verse.n).padStart(2, "0")),
      make("span", "lbl", verse.isIntro ? "Pembuka" : "Bait")
    );

    const play = make("button", "bait-play");
    play.type = "button";
    play.dataset.n = String(verse.n);
    play.setAttribute(
      "aria-label",
      verse.isIntro ? "Putar pembuka" : `Putar bait ${verse.n}`
    );
    play.innerHTML = ICON_PLAY + ICON_PAUSE;
    play.addEventListener("click", () => toggleVerse(verse.n));
    head.append(index, play);

    const bayt = make("div", "bayt");
    const entries = [];

    if (verse.isIntro) {
      bayt.classList.add("bayt-intro");
      const arLine = (className, text) => {
        const p = make("p", className, text);
        p.lang = "ar";
        p.dir = "rtl";
        return p;
      };
      bayt.append(
        arLine("intro-bismillah", verse.first),
        arLine("intro-title", verse.second),
        arLine("intro-author", verse.authorAr || DATA.author)
      );
    } else {
      const first = make("p", "hemistich");
      first.lang = "ar";
      first.dir = "rtl";
      first.dataset.hemi = "first";
      const second = make("p", "hemistich");
      second.lang = "ar";
      second.dir = "rtl";
      second.dataset.hemi = "second";

      appendWords(first, verse.firstWords, verse, entries);
      appendWords(second, verse.secondWords, verse, entries);
      actualWordCount += entries.length;

      bayt.append(first, second);
    }

    const translation = make("p", "translation");
    const parts = verse.translationParts.length
      ? verse.translationParts
      : [verse.translation || "Terjemahan belum tersedia."];
    parts.forEach((part, i) => {
      if (i > 0) translation.appendChild(make("span", "tp-sep", "…"));
      translation.appendChild(make("span", "tp", part));
    });

    li.append(head, bayt, translation);
    if (verse.isIntro) {
      li.classList.add("bait-intro");
      if (verse.note) li.append(make("p", "intro-note", verse.note));
    }
    frag.appendChild(li);

    cards.set(verse.n, li);
    baitWords.set(verse.n, entries);
    searchBlobs.set(
      verse.n,
      normalize(
        [
          verse.first,
          verse.second,
          verse.translation,
          entries.map((e) => e.word.g).join(" "),
          "#" + verse.n,
        ].join(" ")
      )
    );
  }

  versesEl.appendChild(frag);
  $("#wordTotal").textContent = String(actualWordCount);

  /* ----------------------------------------------------------
     Kredit
     ---------------------------------------------------------- */

  const creditEl = $("#translationCredit");
  creditEl.textContent = DATA.translation.credit;
  if (DATA.translation.sourcePage) {
    creditEl.appendChild(document.createTextNode(" "));
    const link = make("a", null, "Sumber terjemahan");
    link.href = DATA.translation.sourcePage;
    link.target = "_blank";
    link.rel = "noopener";
    creditEl.appendChild(link);
  }

  const reciterSelect = $("#reciter");
  const recitations = [...DATA.recitations].sort((a, b) => {
    if (a.id === DATA.defaultRecitation) return -1;
    if (b.id === DATA.defaultRecitation) return 1;
    return 0;
  });

  const audioCredits = $("#audioCredits");
  for (const rec of recitations) {
    const line = make("span", null, rec.name + ": " + (rec.audioCredit || "Rekaman audio") + ". ");
    if (rec.sourcePage) {
      const link = make("a", null, "Sumber");
      link.href = rec.sourcePage;
      link.target = "_blank";
      link.rel = "noopener";
      line.appendChild(link);
    }
    audioCredits.appendChild(line);
  }
  audioCredits.appendChild(
    make(
      "span",
      null,
      "Catatan: sebagian rekaman membacakan bait 75 dan 76 secara terbalik; pemutar memetakan setiap bait ke potongan audionya sendiri."
    )
  );

  /* ----------------------------------------------------------
     Pemutar audio
     ---------------------------------------------------------- */

  const audio = new Audio();
  audio.preload = "metadata";

  const playerEl = $("#player");
  const playerToggle = $("#playerToggle");
  const playerTitle = $("#playerTitle");
  const playerSub = $("#playerSub");
  const seek = $("#seek");
  const timeNow = $("#timeNow");
  const timeEnd = $("#timeEnd");
  const playerTrack = $("#playerTrack");
  const playAllBtn = $("#playAll");
  const playAllLabel = $("#playAll span");

  // Label melayang di atas kata yang sedang dibacakan.
  const wordTip = make("div", "word-tip");
  wordTip.hidden = true;
  wordTip.setAttribute("aria-hidden", "true");
  document.body.appendChild(wordTip);

  const state = {
    verse: null,
    playing: false,
    loading: false,
    mode: "all",
    rec: recitations[0],
  };

  // Tahan layar tetap menyala selama audio berjalan (Screen Wake Lock API).
  let wakeLock = null;
  const wakeLockSupported = "wakeLock" in navigator;

  const releaseWakeLock = () => {
    if (!wakeLock) return;
    const lock = wakeLock;
    wakeLock = null;
    lock.release().catch(() => {});
  };

  const requestWakeLock = () => {
    if (!wakeLockSupported || document.visibilityState !== "visible") return;
    if (wakeLock) return;
    navigator.wakeLock
      .request("screen")
      .then((lock) => {
        if (!state.playing) {
          lock.release().catch(() => {});
          return;
        }
        wakeLock = lock;
        lock.addEventListener("release", () => {
          if (wakeLock === lock) wakeLock = null;
        });
      })
      .catch(() => {});
  };

  let savedReciter = readStore(STORE.reciter);
  const initialRec = recitations.find((r) => r.id === savedReciter) || recitations[0];

  recitations.forEach((rec) => {
    const option = document.createElement("option");
    option.value = rec.id;
    option.textContent = rec.name;
    reciterSelect.appendChild(option);
  });
  reciterSelect.value = initialRec.id;
  state.rec = initialRec;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const formatTime = (seconds) => {
    if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
    const total = Math.floor(seconds);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return m + ":" + String(s).padStart(2, "0");
  };

  const verseTime = (n) => state.rec.verses.find((v) => v.n === n);

  // Padding batas playback: beri ruang sebelum kata pertama dan sesudah kata
  // terakhir agar konsonan/vokal di tepi bait tidak terpotong.
  const PLAY_PAD = {
    lead: 0.12,
    tailRatio: 0.85,
    tailMax: 0.5,
    fade: 0.16,
  };

  // Awal bait berikutnya dihitung menurut urutan waktu, bukan nomor, karena
  // pada sebagian rekaman urutan bait 75/76 terbalik.
  let startCache = { id: "", starts: [] };

  const nextVerseStart = (start) => {
    if (startCache.id !== state.rec.id) {
      startCache = {
        id: state.rec.id,
        starts: state.rec.verses.map((v) => v.start).sort((a, b) => a - b),
      };
    }
    for (const s of startCache.starts) {
      if (s > start + 0.001) return s;
    }
    return Number.isFinite(audio.duration) && audio.duration > 0
      ? audio.duration
      : state.rec.durationSec || 0;
  };

  const playRange = (n) => {
    const vt = verseTime(n);
    if (!vt) return null;
    const gap = Math.max(0, nextVerseStart(vt.start) - vt.end);
    // Tanpa jeda (bait menyambung langsung), jangan tambah ekor yang masuk ke
    // awal bait berikutnya.
    const tail =
      gap > 0.02
        ? Math.min(PLAY_PAD.tailMax, gap * PLAY_PAD.tailRatio)
        : 0;
    return {
      vt,
      start: Math.max(0, vt.start - PLAY_PAD.lead),
      end: vt.end + tail,
      tail,
    };
  };

  const stopsAfterVerse = () =>
    !(state.mode === "all" && state.verse != null && state.verse < LAST_N);

  const applyFade = () => {
    if (state.verse == null) return;
    // Fade hanya saat pemutaran memang berhenti; pada lanjut otomatis audio
    // dibiarkan menyambung tanpa turun volume agar tidak terasa terpotong.
    if (!stopsAfterVerse()) {
      audio.volume = 1;
      return;
    }
    const range = playRange(state.verse);
    if (!range) return;
    const fade = Math.min(PLAY_PAD.fade, range.tail * 0.9);
    if (fade < 0.02) {
      audio.volume = 1;
      return;
    }
    const remain = range.end - audio.currentTime;
    audio.volume = remain < fade ? clamp(remain / fade, 0, 1) : 1;
  };

  let raf = 0;
  let speakingIndex = -1;
  let speakingVerse = 0;
  let advancing = false;

  const stopLoop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  const ensureAudioSource = () => {
    if (audio.dataset.rec !== state.rec.id) {
      audio.src = state.rec.file;
      audio.dataset.rec = state.rec.id;
      audio.load();
    }
  };

  const showPlayer = () => {
    if (playerEl.hidden) {
      playerEl.hidden = false;
      document.body.classList.add("has-player");
    }
  };

  const updatePlayerUI = () => {
    playerEl.classList.toggle("is-playing", state.playing);
    playerEl.classList.toggle("is-loading", state.loading);
    playerToggle.setAttribute("aria-label", state.playing ? "Jeda" : "Putar");

    const active = state.playing ? state.verse : null;
    for (const [n, card] of cards) {
      card.classList.toggle("is-playing", n === active);
    }

    if (state.verse != null) {
      playerTitle.textContent =
        state.verse === 0 ? "Bait 0 · Pembuka" : "Bait " + state.verse;
      const vt = verseTime(state.verse);
      playerSub.textContent =
        state.rec.name + (vt ? " · " + formatTime(vt.end - vt.start) : "");
      timeEnd.textContent = vt ? formatTime(vt.end - vt.start) : "0:00";
    } else {
      playerTitle.textContent = "Al-Urjuzah al-Mi'iyyah";
      playerSub.textContent = state.rec.name;
    }

    const allPlaying = state.mode === "all" && state.playing;
    playAllLabel.textContent = allPlaying ? "Jeda" : "Putar semua";
    playAllBtn.setAttribute("aria-label", allPlaying ? "Jeda pemutaran" : "Putar semua bait");
  };

  let tipEntry = null;

  const hideWordTip = () => {
    if (!wordTip.hidden) wordTip.hidden = true;
    tipEntry = null;
  };

  const updateWordTip = () => {
    if (!state.playing || speakingIndex < 0) {
      hideWordTip();
      return;
    }
    const entries = baitWords.get(state.verse);
    const entry = entries && entries[speakingIndex];
    if (!entry || !entry.word.g) {
      hideWordTip();
      return;
    }
    if (entry !== tipEntry) {
      wordTip.textContent = entry.word.g;
      tipEntry = entry;
    }
    const rect = entry.el.getBoundingClientRect();
    if (rect.width === 0 || rect.bottom < 0 || rect.top > window.innerHeight) {
      hideWordTip();
      return;
    }
    wordTip.hidden = false;
    const gap = 10;
    const edge = 8;
    const w = wordTip.offsetWidth;
    const h = wordTip.offsetHeight;
    let left = rect.left + rect.width / 2 - w / 2;
    left = Math.max(edge, Math.min(window.innerWidth - w - edge, left));
    let top = rect.top - h - gap;
    const below = top < edge;
    if (below) top = rect.bottom + gap;
    wordTip.style.transform =
      "translate(" + Math.round(left) + "px," + Math.round(top) + "px)";
    wordTip.classList.toggle("is-below", below);
  };

  const clearSpeaking = () => {
    if (speakingIndex >= 0) {
      const entries = baitWords.get(speakingVerse) || baitWords.get(state.verse);
      if (entries && entries[speakingIndex]) {
        entries[speakingIndex].el.classList.remove("is-speaking");
      }
    }
    speakingIndex = -1;
    hideWordTip();
  };

  const setSpeaking = (index) => {
    if (index === speakingIndex) return;
    const entries = baitWords.get(state.verse);
    if (!entries) return;
    if (speakingIndex >= 0) {
      const previous = baitWords.get(speakingVerse);
      if (previous && previous[speakingIndex]) {
        previous[speakingIndex].el.classList.remove("is-speaking");
      }
    }
    speakingIndex = index;
    speakingVerse = state.verse;
    if (index >= 0 && entries[index]) {
      entries[index].el.classList.add("is-speaking");
    }
  };

  const findSpeakingIndex = (t) => {
    const vt = verseTime(state.verse);
    if (!vt) return -1;
    const verse = verseByN.get(state.verse);
    if (!verse) return -1;
    const firstWords = verse.firstWords.length;
    const firstTimes = vt.firstTimes || [];
    const secondTimes = vt.secondTimes || [];
    if (!firstTimes.length && !secondTimes.length) return -1;
    if (firstTimes.length && firstTimes.length !== firstWords) return -1;
    if (secondTimes.length && secondTimes.length !== verse.secondWords.length) return -1;

    let index = -1;
    for (let i = 0; i < firstTimes.length; i++) {
      const span = firstTimes[i];
      if (t >= span[0] && t < span[1]) return i;
      if (t >= span[0]) index = i;
    }
    for (let i = 0; i < secondTimes.length; i++) {
      const span = secondTimes[i];
      if (t >= span[0] && t < span[1]) return firstWords + i;
      if (t >= span[0]) index = firstWords + i;
    }
    return index;
  };

  const updateProgress = () => {
    const vt = verseTime(state.verse);
    if (!vt) return;
    const duration = Math.max(0.1, vt.end - vt.start);
    const elapsed = clamp(audio.currentTime - vt.start, 0, duration);
    const p = elapsed / duration;
    seek.value = String(Math.round(p * 1000));
    seek.style.setProperty("--p", (p * 100).toFixed(2) + "%");
    playerTrack.style.transform = "scaleX(" + p.toFixed(4) + ")";
    timeNow.textContent = formatTime(elapsed);
    timeEnd.textContent = formatTime(duration);
  };

  const scrollToCard = (n, auto) => {
    const card = cards.get(n);
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const outOfView = rect.top < 74 || rect.bottom > window.innerHeight - 18;
    if (auto || outOfView) {
      window.requestAnimationFrame(() => {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  };

  const advanceTo = (next) => {
    const range = playRange(next);
    if (!range) return;
    clearSpeaking();
    state.verse = next;
    state.mode = "all";
    state.playing = true;
    state.loading = false;
    audio.volume = 1;
    // Lanjutkan audio yang sama bila posisinya sudah dekat; kalau tidak
    // (mis. bait 75/76 yang urutannya terbalik di rekaman), lompat ke awal bait.
    if (Math.abs(audio.currentTime - range.start) > 0.6) {
      try {
        audio.currentTime = range.start;
      } catch {
        /* metadata belum siap */
      }
    }
    scrollToCard(next, true);
    updatePlayerUI();
    startLoop();
  };

  const maybeAdvance = () => {
    const range = playRange(state.verse);
    if (!range || advancing) return;
    if (audio.currentTime < range.end) return;

    if (state.mode === "all" && state.verse < LAST_N) {
      advancing = true;
      advanceTo(state.verse + 1);
      window.setTimeout(() => {
        advancing = false;
      }, 700);
    } else {
      audio.pause();
      audio.currentTime = range.end;
      updateProgress();
      setSpeaking(-1);
      updatePlayerUI();
    }
  };

  const loop = () => {
    if (audio.paused) {
      raf = 0;
      return;
    }
    updateProgress();
    applyFade();
    maybeAdvance();
    setSpeaking(findSpeakingIndex(audio.currentTime));
    updateWordTip();
    raf = requestAnimationFrame(loop);
  };

  const startLoop = () => {
    stopLoop();
    raf = requestAnimationFrame(loop);
  };

  const playVerse = (n, options = {}) => {
    const verse = verseByN.get(n);
    const range = playRange(n);
    if (!verse || !range) return;

    if (state.verse !== n) clearSpeaking();
    state.verse = n;
    state.mode = options.mode || state.mode || "all";
    state.loading = true;
    showPlayer();
    ensureAudioSource();
    updatePlayerUI();

    const begin = () => {
      try {
        audio.currentTime = range.start;
      } catch {
        /* metadata belum siap */
      }
      audio.volume = 1;
      const result = audio.play();
      if (result && typeof result.catch === "function") {
        result.catch(() => {
          state.loading = false;
          state.playing = false;
          playerSub.textContent = "Audio tidak dapat diputar di perangkat ini";
          updatePlayerUI();
        });
      }
    };

    if (audio.readyState >= 1) {
      begin();
    } else {
      const onReady = () => {
        audio.removeEventListener("loadedmetadata", onReady);
        begin();
      };
      audio.addEventListener("loadedmetadata", onReady);
      audio.load();
    }

    scrollToCard(n, options.auto);
  };

  const toggleVerse = (n) => {
    const range = playRange(n);
    if (!range) return;
    if (state.verse === n && !audio.paused) {
      audio.pause();
      return;
    }
    if (
      state.verse === n &&
      audio.paused &&
      audio.currentTime >= range.start &&
      audio.currentTime < range.end - 0.02
    ) {
      audio.volume = 1;
      audio.play().catch(() => {});
      return;
    }
    playVerse(n, { mode: "single" });
  };

  audio.addEventListener("play", () => {
    state.playing = true;
    state.loading = false;
    requestWakeLock();
    updatePlayerUI();
    startLoop();
  });

  audio.addEventListener("pause", () => {
    state.playing = false;
    state.loading = false;
    releaseWakeLock();
    audio.volume = 1;
    stopLoop();
    clearSpeaking();
    updatePlayerUI();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      if (state.playing && !audio.paused) requestWakeLock();
    } else {
      releaseWakeLock();
    }
  });

  window.addEventListener("pagehide", releaseWakeLock);

  audio.addEventListener("waiting", () => {
    state.loading = true;
    updatePlayerUI();
  });

  audio.addEventListener("playing", () => {
    state.loading = false;
    state.playing = true;
    updatePlayerUI();
    startLoop();
  });

  audio.addEventListener("timeupdate", () => {
    if (!audio.paused) {
      updateProgress();
      maybeAdvance();
    }
  });

  audio.addEventListener("error", () => {
    if (!audio.src) return;
    state.loading = false;
    state.playing = false;
    playerSub.textContent = "Audio tidak tersedia";
    updatePlayerUI();
  });

  playerToggle.addEventListener("click", () => {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    if (state.verse == null) {
      playVerse(1, { mode: "all" });
      return;
    }
    const range = playRange(state.verse);
    if (range && (audio.currentTime < range.start || audio.currentTime >= range.end - 0.02)) {
      audio.currentTime = range.start;
    }
    audio.volume = 1;
    audio.play().catch(() => {});
  });

  $("#prevVerse").addEventListener("click", () => {
    if (state.verse == null) return;
    playVerse(Math.max(0, state.verse - 1), { mode: state.mode });
  });

  $("#nextVerse").addEventListener("click", () => {
    if (state.verse == null) return;
    playVerse(Math.min(LAST_N, state.verse + 1), { mode: state.mode });
  });

  $("#closePlayer").addEventListener("click", () => {
    audio.pause();
    releaseWakeLock();
    audio.volume = 1;
    state.playing = false;
    state.verse = null;
    state.loading = false;
    stopLoop();
    clearSpeaking();
    playerEl.hidden = true;
    document.body.classList.remove("has-player");
    updatePlayerUI();
  });

  seek.addEventListener("input", () => {
    const vt = verseTime(state.verse);
    if (!vt) return;
    const p = Number(seek.value) / 1000;
    audio.volume = 1;
    audio.currentTime = vt.start + p * (vt.end - vt.start);
    updateProgress();
  });

  playAllBtn.addEventListener("click", () => {
    if (state.playing && state.mode === "all") {
      audio.pause();
      return;
    }
    const start = state.verse != null ? state.verse : 0;
    playVerse(start, { mode: "all" });
  });

  reciterSelect.addEventListener("change", () => {
    const rec = recitations.find((r) => r.id === reciterSelect.value);
    if (!rec) return;

    const wasPlaying = state.playing || state.loading;
    const vtOld = verseTime(state.verse);
    let ratio = 0;
    if (vtOld && Number.isFinite(audio.duration) && audio.duration > 0) {
      ratio = clamp(
        (audio.currentTime - vtOld.start) / Math.max(0.1, vtOld.end - vtOld.start),
        0,
        1
      );
    }

    state.rec = rec;
    writeStore(STORE.reciter, rec.id);
    audio.pause();
    state.playing = false;
    state.loading = false;
    clearSpeaking();
    stopLoop();
    audio.removeAttribute("src");
    audio.dataset.rec = "";

    if (playerEl.hidden === false) {
      ensureAudioSource();

      if (wasPlaying) {
        const range = playRange(state.verse);
        state.loading = true;
        const begin = () => {
          if (range) {
            try {
              audio.currentTime = range.start + ratio * (range.end - range.start);
            } catch {
              /* metadata belum siap */
            }
          }
          audio.volume = 1;
          state.loading = false;
          const result = audio.play();
          if (result && typeof result.catch === "function") {
            result.catch(() => {
              state.playing = false;
              updatePlayerUI();
            });
          }
        };
        if (audio.readyState >= 1) {
          begin();
        } else {
          const onReady = () => {
            audio.removeEventListener("loadedmetadata", onReady);
            begin();
          };
          audio.addEventListener("loadedmetadata", onReady);
          audio.load();
        }
      } else {
        updateProgress();
      }
    }

    updatePlayerUI();
  });

  /* ----------------------------------------------------------
     Pencarian
     ---------------------------------------------------------- */

  const searchInput = $("#search");
  const resultEl = $("#result");
  const emptyEl = $("#empty");

  const runSearch = (raw) => {
    const query = raw.trim();
    const nq = normalize(query);
    const numberQuery = /^\d{1,3}$/.test(query) ? Number(query) : null;
    let count = 0;

    for (const [n, card] of cards) {
      let match = !nq;
      if (nq) {
        const blob = searchBlobs.get(n) || "";
        match = blob.includes(nq) || numberQuery === n;
      }
      card.hidden = !match;
      if (match) count++;
    }

    if (nq) {
      resultEl.textContent = count ? count + " hasil" : "Tidak ada hasil";
    } else {
      resultEl.textContent = DATA.verseCount + " bait · pembuka";
    }
    emptyEl.hidden = count > 0;
  };

  let searchTimer = 0;
  searchInput.addEventListener("input", () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => runSearch(searchInput.value), 90);
  });

  searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      searchInput.value = "";
      runSearch("");
      searchInput.blur();
    }
  });

  $("#clearSearch").addEventListener("click", () => {
    searchInput.value = "";
    runSearch("");
    searchInput.focus();
  });

  document.addEventListener("keydown", (event) => {
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (
      event.key === "/" &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !/^(INPUT|TEXTAREA|SELECT)$/.test(tag)
    ) {
      event.preventDefault();
      searchInput.focus();
    }
    if (event.key === "Escape" && !sheet.hidden) {
      closeSheet();
    }
  });

  /* ----------------------------------------------------------
     Popup arti per kata
     ---------------------------------------------------------- */

  const sheet = $("#sheet");
  const backdrop = $("#backdrop");
  const sheetKicker = $("#sheetKicker");
  const sheetWord = $("#sheetWord");
  const sheetTranslit = $("#sheetTranslit");
  const sheetMeaning = $("#sheetMeaning");
  const ctxAr = $("#ctxAr");
  const ctxId = $("#ctxId");
  const prevWordBtn = $("#prevWord");
  const nextWordBtn = $("#nextWord");

  let sheetVerseN = 0;
  let sheetIndex = 0;
  let lastFocus = null;
  let closeTimer = 0;

  // Geser kartu ke bawah untuk menutup. Offset disimpan di CSS variable
  // supaya animasi tetap ditangani CSS (termasuk versi desktop yang di tengah).
  const sheetBody = $(".sheet-body", sheet);
  const SHEET_DRAG_GUARD = "button, a, input, textarea, select, label";

  let sheetDrag = null;
  let sheetPointerId = null;

  const resetSheetDrag = () => {
    sheetDrag = null;
    sheet.classList.remove("is-dragging");
    backdrop.classList.remove("is-dragging");
    sheet.style.removeProperty("--sheet-drag");
    backdrop.style.removeProperty("opacity");
  };

  const canStartSheetDrag = (target) => {
    if (!sheet.classList.contains("open")) return false;
    if (target && target.closest && target.closest(SHEET_DRAG_GUARD)) {
      return false;
    }
    // Jangan rebut gestur saat isi kartu sedang di-scroll.
    if (
      sheetBody &&
      target &&
      target.closest(".sheet-body") &&
      sheetBody.scrollTop > 0
    ) {
      return false;
    }
    return true;
  };

  const beginSheetDrag = (x, y) => {
    sheetDrag = {
      startX: x,
      startY: y,
      lastT: performance.now(),
      startT: performance.now(),
      offset: 0,
      active: false,
    };
  };

  const moveSheetDrag = (x, y, event) => {
    if (!sheetDrag) return false;
    const dy = y - sheetDrag.startY;
    const dx = x - sheetDrag.startX;
    if (!sheetDrag.active) {
      if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return false;
      if (dy <= 0 || Math.abs(dx) > Math.abs(dy)) {
        sheetDrag = null;
        return false;
      }
      sheetDrag.active = true;
      sheet.classList.add("is-dragging");
      backdrop.classList.add("is-dragging");
    }
    if (dy <= 0) return true;
    if (event && event.cancelable) event.preventDefault();
    sheetDrag.offset = dy;
    sheetDrag.lastT = performance.now();
    sheet.style.setProperty("--sheet-drag", dy.toFixed(1) + "px");
    const height = sheet.offsetHeight || 400;
    backdrop.style.opacity = String(
      Math.max(0.12, 1 - dy / (height * 1.5))
    );
    return true;
  };

  const finishSheetDrag = (allowClose) => {
    const state = sheetDrag;
    sheetDrag = null;
    if (!state || !state.active) return;
    const velocity = state.offset / Math.max(1, state.lastT - state.startT);
    const threshold = Math.min(
      120,
      Math.max(64, (sheet.offsetHeight || 400) * 0.22)
    );
    const dismiss =
      allowClose &&
      (state.offset > threshold ||
        (state.offset > 40 && velocity > 0.55));
    resetSheetDrag();
    if (dismiss) closeSheet();
  };

  sheet.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length !== 1 || !canStartSheetDrag(event.target)) {
        return;
      }
      const t = event.touches[0];
      beginSheetDrag(t.clientX, t.clientY);
    },
    { passive: true }
  );

  sheet.addEventListener(
    "touchmove",
    (event) => {
      if (!sheetDrag || event.touches.length !== 1) return;
      const t = event.touches[0];
      moveSheetDrag(t.clientX, t.clientY, event);
    },
    { passive: false }
  );

  const endSheetTouch = (event) => {
    if (!sheetDrag) return;
    finishSheetDrag(event.type !== "touchcancel");
  };

  sheet.addEventListener("touchend", endSheetTouch, { passive: true });
  sheet.addEventListener("touchcancel", endSheetTouch, { passive: true });

  sheet.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" || event.button !== 0) return;
    if (!canStartSheetDrag(event.target)) return;
    sheetPointerId = event.pointerId;
    beginSheetDrag(event.clientX, event.clientY);
    try {
      sheet.setPointerCapture(event.pointerId);
    } catch {
      /* pointer capture tidak tersedia */
    }
  });

  sheet.addEventListener("pointermove", (event) => {
    if (event.pointerId !== sheetPointerId || !sheetDrag) return;
    moveSheetDrag(event.clientX, event.clientY, event);
  });

  const endSheetPointer = (event) => {
    if (event.pointerId !== sheetPointerId) return;
    sheetPointerId = null;
    finishSheetDrag(event.type !== "pointercancel");
  };

  sheet.addEventListener("pointerup", endSheetPointer);
  sheet.addEventListener("pointercancel", endSheetPointer);

  const specialTranslit = {
    الله: "Allah",
    لله: "lillāh",
    بالله: "billāh",
    والله: "wallāh",
    أبو: "Abu",
    أبي: "Abi",
    إبراهيم: "Ibrahim",
    مكة: "Makkah",
    المدينة: "Madinah",
    جبريل: "Jibril",
    النجاشي: "An-Najasyi",
  };

  const LETTERS = {
    ا: "a",
    أ: "a",
    إ: "i",
    آ: "aa",
    ٱ: "a",
    ب: "b",
    ت: "t",
    ث: "ts",
    ج: "j",
    ح: "ḥ",
    خ: "kh",
    د: "d",
    ذ: "dz",
    ر: "r",
    ز: "z",
    س: "s",
    ش: "sy",
    ص: "ṣ",
    ض: "ḍ",
    ط: "ṭ",
    ظ: "ẓ",
    ع: "ʿ",
    غ: "gh",
    ف: "f",
    ق: "q",
    ك: "k",
    ل: "l",
    م: "m",
    ن: "n",
    ه: "h",
    و: "w",
    ي: "y",
    ى: "a",
    ء: "ʾ",
    ئ: "ʾ",
    ؤ: "ʾ",
  };

  const VOWELS = {
    "َ": "a",
    "ُ": "u",
    "ِ": "i",
    "ً": "an",
    "ٌ": "un",
    "ٍ": "in",
    "ْ": "",
    "ٰ": "aa",
  };

  const SUN = "تثدذرزسشصضطظلن";

  const translit = (word) => {
    if (!word) return "";
    const bare = word.replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, "");
    if (specialTranslit[bare]) return specialTranslit[bare];

    let out = "";
    let i = 0;
    const skip = new Set();

    // Awalan: (و/ف/ب/ك/ل) + ال
    const pro = /^([وفبكل])?([َُِ]?)(ا)([َُِ]?)(ل)([ْ]?)/.exec(word);
    if (pro) {
      const baseLetter = pro[1];
      const baseVowel = pro[2];
      const base = baseLetter
        ? (LETTERS[baseLetter] || "") + (baseVowel ? VOWELS[baseVowel] : "")
        : "";
      let t = pro[0].length;
      while (t < word.length && /[\u064B-\u0652\u0670]/.test(word[t])) t++;
      const third = word[t] || "";
      if (SUN.includes(third)) {
        out = (base || "a") + (LETTERS[third] || "") + "-";
        if (word[t + 1] === "ّ") skip.add(t + 1);
        else if (word[t + 2] === "ّ") skip.add(t + 2);
      } else {
        out = base ? base + "l-" : "al-";
      }
      i = t;
    }

    let lastCons = "";
    let lastVowel = "";

    // Kata yang huruf awalnya tidak berharakat (mis. وبعدُ)
    if (i === 0 && (word[0] === "و" || word[0] === "ف") && !/[َُِ]/.test(word[1] || "")) {
      out = word[0] === "و" ? "wa" : "fa";
      lastVowel = "a";
      i = 1;
    }

    while (i < word.length) {
      const ch = word[i];

      if (skip.has(i)) {
        i++;
        continue;
      }

      if (ch === "ّ") {
        if (lastVowel) {
          out = out.slice(0, out.length - lastVowel.length) + lastCons + lastVowel;
        } else {
          out += lastCons;
        }
        lastVowel = "";
        i++;
        continue;
      }
      if (ch === "ْ") {
        i++;
        continue;
      }
      if (VOWELS[ch]) {
        const vowel = VOWELS[ch];
        out += vowel;
        lastVowel = vowel;
        i++;
        continue;
      }

      if (ch === "ا" && word[i - 1] === "ً") {
        i++;
        continue;
      }

      if (ch === "ا" && word[i + 1] === "ً") {
        i++;
        continue;
      }

      if (ch === "ا" && out) {
        if (out.endsWith("a")) out = out.slice(0, -1) + "ā";
        else if (!/[aeiouāīū-]$/.test(out)) out += "ā";
        else out += "a";
        lastCons = "";
        lastVowel = "ā";
        i += "َُِ".includes(word[i + 1] || "") ? 2 : 1;
        continue;
      }

      if (ch === "ى" && out.endsWith("a")) {
        out = out.slice(0, -1) + "ā";
        lastCons = "";
        lastVowel = "ā";
        i++;
        continue;
      }

      if (
        ch === "و" &&
        (i === word.length - 1 || word[i + 1] === "ا") &&
        out &&
        !/[aeiouāīū]$/.test(out)
      ) {
        out += "ū";
        lastCons = "";
        lastVowel = "ū";
        i += word[i + 1] === "ا" ? 2 : 1;
        continue;
      }

      if (ch === "ي" && i === word.length - 1 && out && !/[aeiouāīū]$/.test(out)) {
        out += "ī";
        lastCons = "";
        lastVowel = "ī";
        i++;
        continue;
      }

      if (ch === "ة") {
        const next = word[i + 1] || "";
        if ("ًٌٍَُِ".includes(next)) {
          out += "t";
          lastCons = "t";
          lastVowel = "";
          i++;
          continue;
        }
        out += "h";
        lastCons = "h";
        lastVowel = "";
        i++;
        continue;
      }

      if (ch === "ي" && word[i + 1] === "ّ") {
        out += "y";
        lastCons = "y";
        lastVowel = "";
        i++;
        continue;
      }
      if (ch === "و" && word[i + 1] === "ّ") {
        out += "w";
        lastCons = "w";
        lastVowel = "";
        i++;
        continue;
      }

      if (ch === "ي" && out.endsWith("i") && !/[َُِ]/.test(word[i + 1] || "")) {
        out = out.slice(0, -1) + "ī";
        lastCons = "y";
        lastVowel = "ī";
        i++;
        continue;
      }
      if (ch === "و" && out.endsWith("u") && !/[َُِ]/.test(word[i + 1] || "")) {
        out = out.slice(0, -1) + "ū";
        lastCons = "w";
        lastVowel = "ū";
        i += word[i + 1] === "ا" ? 2 : 1;
        continue;
      }

      if (ch === "أ" || ch === "إ" || ch === "آ") {
        const next = word[i + 1] || "";
        const vowel =
          next === "ُ"
            ? "u"
            : next === "ِ"
              ? "i"
              : next === "َ"
                ? "a"
                : ch === "آ"
                  ? "ā"
                  : ch === "إ"
                    ? "i"
                    : "a";
        const dropHamza = out === "" || out.endsWith("-");
        out += (dropHamza ? "" : "ʾ") + vowel;
        lastCons = "";
        lastVowel = vowel;
        i += "َُِ".includes(next) ? 2 : 1;
        continue;
      }

      let letter = LETTERS[ch];
      if (letter) {
        out += letter;
        lastCons = letter;
        lastVowel = "";
        if ("اأإآٱ".includes(ch) && "َُِ".includes(word[i + 1] || "")) {
          i += 2;
          continue;
        }
      }
      i++;
    }

    return out;
  };

  const clearActiveWords = () => {
    for (const card of cards.values()) {
      for (const entry of baitWords.get(Number(card.dataset.n)) || []) {
        entry.el.classList.remove("is-active");
      }
    }
  };

  const populateSheet = () => {
    const verse = verseByN.get(sheetVerseN);
    const entries = baitWords.get(sheetVerseN);
    if (!verse || !entries || !entries[sheetIndex]) return;

    const current = entries[sheetIndex];
    const word = current.word;

    sheetKicker.textContent =
      "Bait " + sheetVerseN + " · Kata " + (sheetIndex + 1) + " dari " + entries.length;
    sheetWord.textContent = (word.pre || "") + word.t;
    sheetTranslit.textContent = translit(word.t);
    sheetMeaning.textContent = word.g || "Arti belum tersedia.";

    ctxAr.textContent = "";
    entries.forEach((entry, i) => {
      if (i > 0 && entries[i - 1].hemi !== entry.hemi) {
        ctxAr.appendChild(document.createElement("br"));
      } else if (i > 0) {
        ctxAr.appendChild(document.createTextNode(" "));
      }
      if (entry.word.pre) ctxAr.appendChild(document.createTextNode(entry.word.pre));
      if (i === sheetIndex) {
        const mark = document.createElement("mark");
        mark.textContent = entry.word.t;
        ctxAr.appendChild(mark);
      } else {
        ctxAr.appendChild(document.createTextNode(entry.word.t));
      }
      if (entry.word.post) ctxAr.appendChild(document.createTextNode(entry.word.post));
    });

    ctxId.textContent = verse.translation;

    prevWordBtn.disabled = sheetIndex === 0;
    nextWordBtn.disabled = sheetIndex === entries.length - 1;

    $$(".word", sheet).forEach((el) => el.classList.remove("is-active"));
    current.el.classList.add("is-active");
  };

  const openSheet = (n, index) => {
    const entries = baitWords.get(n);
    if (!entries || !entries[index]) return;

    window.clearTimeout(closeTimer);
    resetSheetDrag();
    sheetVerseN = n;
    sheetIndex = index;
    lastFocus = entries[index].el;

    sheet.hidden = false;
    backdrop.hidden = false;
    document.body.classList.add("sheet-open");
    populateSheet();

    window.requestAnimationFrame(() => {
      sheet.classList.add("open");
      backdrop.classList.add("open");
    });

    $("#sheetClose").focus({ preventScroll: true });
  };

  const closeSheet = () => {
    resetSheetDrag();
    sheet.classList.remove("open");
    backdrop.classList.remove("open");
    document.body.classList.remove("sheet-open");
    clearActiveWords();

    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => {
      sheet.hidden = true;
      backdrop.hidden = true;
    }, 300);

    if (lastFocus && document.contains(lastFocus)) {
      lastFocus.focus({ preventScroll: true });
    }
  };

  const moveSheet = (delta) => {
    const entries = baitWords.get(sheetVerseN);
    if (!entries) return;
    const next = sheetIndex + delta;
    if (next < 0 || next >= entries.length) return;
    entries[sheetIndex].el.classList.remove("is-active");
    sheetIndex = next;
    populateSheet();
    entries[sheetIndex].el.classList.add("is-active");
  };

  $("#sheetClose").addEventListener("click", closeSheet);
  backdrop.addEventListener("click", closeSheet);
  prevWordBtn.addEventListener("click", () => moveSheet(-1));
  nextWordBtn.addEventListener("click", () => moveSheet(1));

  sheet.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const focusable = $$("button:not(:disabled), [href], input", sheet).filter(
      (el) => el.offsetParent !== null
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  /* ----------------------------------------------------------
     Tombol About: mengapung di kanan bawah saat halaman digulir
     ---------------------------------------------------------- */

  const aboutLink = $(".about-link");

  if (aboutLink) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const FLOAT_AT = 48;
    let aboutFloating = null;
    let aboutFrame = 0;

    const aboutLift = () => {
      if (!playerEl || playerEl.hidden) return 0;
      return playerEl.getBoundingClientRect().height + 12;
    };

    const setAboutLift = () => {
      aboutLink.style.setProperty("--about-lift", aboutLift() + "px");
    };

    const applyAboutState = (next, animate) => {
      if (next === aboutFloating) {
        if (next) setAboutLift();
        return;
      }

      const first = aboutLink.getBoundingClientRect();
      aboutLink.classList.toggle("is-floating", next);
      aboutFloating = next;
      setAboutLift();

      if (!animate || reduceMotion.matches) return;

      const last = aboutLink.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (!dx && !dy) return;

      aboutLink.animate(
        [
          { transform: "translate(" + dx + "px," + dy + "px)" },
          { transform: "translate(0, 0)" },
        ],
        { duration: 340, easing: "cubic-bezier(0.22, 0.9, 0.28, 1)" }
      );
    };

    const updateAboutLink = () => {
      aboutFrame = 0;
      applyAboutState(window.scrollY > FLOAT_AT, true);
    };

    const queueAboutUpdate = () => {
      if (!aboutFrame) aboutFrame = window.requestAnimationFrame(updateAboutLink);
    };

    window.addEventListener("scroll", queueAboutUpdate, { passive: true });
    window.addEventListener("resize", queueAboutUpdate);

    // Panel pemutar bisa muncul, tertutup, atau berubah tinggi: jaga tombol
    // tetap berada di atas panel (posisi vertikal dan z-index).
    if (playerEl) {
      new MutationObserver(queueAboutUpdate).observe(playerEl, {
        attributes: true,
        attributeFilter: ["hidden", "class"],
      });
      if ("ResizeObserver" in window) {
        new ResizeObserver(queueAboutUpdate).observe(playerEl);
      }
    }

    applyAboutState(window.scrollY > FLOAT_AT, false);
  }

  /* ----------------------------------------------------------
     Mulai
     ---------------------------------------------------------- */

  runSearch("");

  if (location.hash && /^#bait-\d+$/.test(location.hash)) {
    const n = Number(location.hash.replace("#bait-", ""));
    const card = cards.get(n);
    if (card) {
      window.requestAnimationFrame(() => {
        card.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  // Muat metadata qari pertama agar pemutaran pertama responsif.
  ensureAudioSource();
  updatePlayerUI();
  playerEl.hidden = true;
  document.body.classList.remove("has-player");
})();
