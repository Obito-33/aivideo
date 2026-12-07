// TP VTC website settings. The publishable key is designed for browser use.
const SUPABASE_URL = "https://hmwthntjqrfxmhczhscw.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_cUPo1h18sA8p8fAaj5p2RA_X36m63Aa";
const ADMIN_USERNAME = "jesustyson";
const ADMIN_EMAIL = "jamaltyson378@gmail.com";
const BUCKET = "vtc_videos";
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = (id) => document.getElementById(id);
let isAdmin = false;

function setStatus(id, message, isError = false) {
  const el = $(id);
  el.textContent = message;
  el.style.color = isError ? "#ff8d8d" : "#f4bd55";
}

function safeFileName(name) {
  return name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-");
}

async function loadVideos() {
  const gallery = $("videoGallery");
  gallery.innerHTML = '<p class="empty-state">Loading videos...</p>';
  const { data, error } = await supabaseClient
    .from("videos")
    .select("id,title,video_url,file_path,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    gallery.innerHTML = '<p class="empty-state">Could not load videos. Check database setup and RLS policies.</p>';
    console.error(error);
    return;
  }

  $("videoCount").textContent = `${data.length} VIDEOS`;
  if (!data.length) {
    gallery.innerHTML = '<p class="empty-state">No videos yet. Admin can upload the first cinematic video.</p>';
    return;
  }

  gallery.innerHTML = "";
  data.forEach((video) => {
    const card = document.createElement("article");
    card.className = "video-card";
    const thumb = document.createElement("video");
    thumb.className = "video-thumb";
    thumb.src = video.video_url;
    thumb.preload = "metadata";
    thumb.muted = true;
    thumb.playsInline = true;
    thumb.addEventListener("click", () => openVideo(video));
    const body = document.createElement("div");
    body.className = "video-card-body";
    const title = document.createElement("h3");
    title.textContent = video.title;
    const actions = document.createElement("div");
    actions.className = "card-actions";
    const watch = document.createElement("button");
    watch.className = "small-btn";
    watch.textContent = "WATCH";
    watch.addEventListener("click", () => openVideo(video));
    const download = document.createElement("a");
    download.href = video.video_url;
    download.target = "_blank";
    download.rel = "noopener";
    download.download = "";
    download.textContent = "DOWNLOAD";
    actions.append(watch, download);

    if (isAdmin) {
      const edit = document.createElement("button");
      edit.className = "small-btn";
      edit.textContent = "EDIT TITLE";
      edit.addEventListener("click", () => editVideoTitle(video));
      const remove = document.createElement("button");
      remove.className = "small-btn admin-delete";
      remove.textContent = "DELETE";
      remove.addEventListener("click", () => deleteVideo(video));
      actions.append(edit, remove);
    }
    body.append(title, actions);
    card.append(thumb, body);
    gallery.append(card);
  });
}

function openVideo(video) {
  $("modalVideoTitle").textContent = video.title;
  $("modalVideo").src = video.video_url;
  $("downloadVideoBtn").href = video.video_url;
  $("downloadVideoBtn").setAttribute("download", `${safeFileName(video.title)}.mp4`);
  $("videoModal").classList.remove("hidden");
  $("modalVideo").play().catch(() => {});
}

async function editVideoTitle(video) {
  const nextTitle = prompt("Enter the new video title:", video.title);
  if (!nextTitle || !nextTitle.trim()) return;
  const { error } = await supabaseClient.from("videos").update({ title: nextTitle.trim() }).eq("id", video.id);
  if (error) return alert(`Could not update title: ${error.message}`);
  await loadVideos();
}

async function deleteVideo(video) {
  if (!confirm(`Delete "${video.title}"?`)) return;
  if (video.file_path) {
    const { error: storageError } = await supabaseClient.storage.from(BUCKET).remove([video.file_path]);
    if (storageError) console.warn("Storage delete warning:", storageError.message);
  }
  const { error } = await supabaseClient.from("videos").delete().eq("id", video.id);
  if (error) return alert(`Could not delete video: ${error.message}`);
  await loadVideos();
}

async function checkAdminSession() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) {
    isAdmin = false;
    $("adminPanel").classList.add("hidden");
    await loadVideos();
    return;
  }
  const { data, error } = await supabaseClient
    .from("vtc_admins")
    .select("user_id")
    .eq("user_id", session.user.id)
    .maybeSingle();

  isAdmin = !error && !!data;
 $("adminPanel").classList.toggle("hidden", !isAdmin);

if (adminPollArea) {
  adminPollArea.classList.toggle("hidden", !isAdmin);
}

if (!isAdmin) await supabaseClient.auth.signOut();

await loadVideos();
}

$("enterBtn").addEventListener("click", async () => {
  $("welcomeScreen").classList.add("hidden-screen");
  const music = $("themeMusic");
  music.play().then(updateMusicButton).catch(() => {});
  await checkAdminSession();
});

/* BACKGROUND MUSIC CONTROLS — no separate TP sound effect */
const music = $("themeMusic");
const musicVolume = $("musicVolume");
const musicVolumeValue = $("musicVolumeValue");
const musicMuteBtn = $("musicMuteBtn");
const savedMusicVolume = Number(localStorage.getItem("tp_vtc_music_volume"));
const initialMusicVolume = Number.isFinite(savedMusicVolume) && localStorage.getItem("tp_vtc_music_volume") !== null
  ? Math.min(100, Math.max(0, savedMusicVolume))
  : 50;

music.volume = initialMusicVolume / 100;
musicVolume.value = String(initialMusicVolume);
musicVolumeValue.value = initialMusicVolume + "%";
musicVolumeValue.textContent = initialMusicVolume + "%";

const savedMusicMuted = localStorage.getItem("tp_vtc_music_muted") === "true";
music.muted = savedMusicMuted;
musicMuteBtn.textContent = savedMusicMuted ? "UNMUTE" : "MUTE";
musicMuteBtn.setAttribute("aria-pressed", String(savedMusicMuted));

function updateMusicButton() {
  const playing = !music.paused;
  $("musicBtn").textContent = playing ? "♫ Pause Music" : "♫ Play Music";
  $("musicBtn").setAttribute("aria-pressed", String(playing));
}

musicVolume.addEventListener("input", () => {
  const volume = Math.min(100, Math.max(0, Number(musicVolume.value)));
  music.volume = volume / 100;
  musicVolumeValue.value = volume + "%";
  musicVolumeValue.textContent = volume + "%";
  localStorage.setItem("tp_vtc_music_volume", String(volume));

  if (volume > 0 && music.muted) {
    music.muted = false;
    localStorage.setItem("tp_vtc_music_muted", "false");
    musicMuteBtn.textContent = "MUTE";
    musicMuteBtn.setAttribute("aria-pressed", "false");
  }
});

musicMuteBtn.addEventListener("click", () => {
  music.muted = !music.muted;
  localStorage.setItem("tp_vtc_music_muted", String(music.muted));
  musicMuteBtn.textContent = music.muted ? "UNMUTE" : "MUTE";
  musicMuteBtn.setAttribute("aria-pressed", String(music.muted));
});

$("musicBtn").addEventListener("click", async () => {
  if (music.paused) {
    try {
      await music.play();
      updateMusicButton();
    } catch {
      alert("Music file could not be played. Check that theme.mp3.aac exists in the repository root.");
    }
  } else {
    music.pause();
    updateMusicButton();
  }
});

music.addEventListener("play", updateMusicButton);
music.addEventListener("pause", updateMusicButton);

$("loginOpenBtn").addEventListener("click", () => $("loginModal").classList.remove("hidden"));
$("loginCloseBtn").addEventListener("click", () => $("loginModal").classList.add("hidden"));
$("videoCloseBtn").addEventListener("click", () => {
  $("modalVideo").pause();
  $("modalVideo").removeAttribute("src");
  $("videoModal").classList.add("hidden");
});
$("videoModal").addEventListener("click", (event) => {
  if (event.target === $("videoModal")) $("videoCloseBtn").click();
});

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = $("adminUsername").value.trim();
  const password = $("adminPassword").value;
  if (username !== ADMIN_USERNAME) {
    setStatus("loginStatus", "Incorrect username.", true);
    return;
  }
  setStatus("loginStatus", "Signing in...");
  const { error } = await supabaseClient.auth.signInWithPassword({ email: ADMIN_EMAIL, password });
  if (error) {
    setStatus("loginStatus", "Login failed. Check your Supabase email and password.", true);
    console.error(error);
    return;
  }
  await checkAdminSession();
  if (isAdmin) {
    $("loginModal").classList.add("hidden");
    $("loginForm").reset();
    setStatus("loginStatus", "");
  } else {
    setStatus("loginStatus", "This account is not registered as a TP VTC admin.", true);
  }
});

$("logoutBtn").addEventListener("click", async () => {
  await supabaseClient.auth.signOut();
  isAdmin = false;
  $("adminPanel").classList.add("hidden");
  await loadVideos();
});

$("uploadForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isAdmin) return setStatus("uploadStatus", "Admin login required.", true);
  const file = $("videoFile").files[0];
  const title = $("videoTitle").value.trim();
  if (!file) return setStatus("uploadStatus", "Choose a video file.", true);
  if (file.size > MAX_VIDEO_BYTES) return setStatus("uploadStatus", "Video is larger than 50 MB.", true);
  if (!["video/mp4", "video/webm", "video/quicktime"].includes(file.type)) {
    return setStatus("uploadStatus", "Use MP4, WebM, or MOV video.", true);
  }

  setStatus("uploadStatus", "Uploading video...");
  const path = `${Date.now()}-${safeFileName(file.name)}`;
  const { error: uploadError } = await supabaseClient.storage.from(BUCKET).upload(path, file, {
    cacheControl: "3600", upsert: false, contentType: file.type
  });
  if (uploadError) return setStatus("uploadStatus", `Upload failed: ${uploadError.message}`, true);

  const { data: publicData } = supabaseClient.storage.from(BUCKET).getPublicUrl(path);
  const { error: insertError } = await supabaseClient.from("videos").insert({
    title: title || "TAMIL PASANGA VTC AI",
    video_url: publicData.publicUrl,
    file_path: path
  });
  if (insertError) {
    await supabaseClient.storage.from(BUCKET).remove([path]);
    return setStatus("uploadStatus", `Database save failed: ${insertError.message}`, true);
  }
  $("uploadForm").reset();
  $("videoTitle").value = "TAMIL PASANGA VTC AI";
  setStatus("uploadStatus", "Video uploaded successfully!");
  await loadVideos();
});

/* PART 1 - REQUIREMENT 2
   TP TOUCH VOICE
*/

document.addEventListener("click", function (event) {
  if (event.target.closest("#generalNavBtn")) return;

  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();

  const tpVoice = new SpeechSynthesisUtterance("T P... T P...");
  tpVoice.lang = "en-IN";
  tpVoice.pitch = 1.8;
  tpVoice.rate = 0.85;
  tpVoice.volume = 1;

  window.speechSynthesis.speak(tpVoice);
});


window.addEventListener("load", async () => {
  await checkAdminSession();
});
/* GENERAL AND VIDEOS NAVIGATION */


/* VIDEOS, GENERAL AND DRAGOON NAVIGATION */

$("generalNavBtn").addEventListener("click", () => {
  $("generalPage").classList.remove("hidden");
  $("dragoonPage").classList.add("hidden");
  document.querySelector(".hero").classList.add("hidden");
  document.querySelector(".gallery-section").classList.add("hidden");
});

$("videosNavBtn").addEventListener("click", () => {
  $("generalPage").classList.add("hidden");
  $("dragoonPage").classList.add("hidden");
  document.querySelector(".hero").classList.remove("hidden");
  document.querySelector(".gallery-section").classList.remove("hidden");
});

$("dragoonNavBtn").addEventListener("click", () => {
  $("generalPage").classList.add("hidden");
  $("dragoonPage").classList.remove("hidden");
  document.querySelector(".hero").classList.add("hidden");
  document.querySelector(".gallery-section").classList.add("hidden");
});

/* ETS2 TRUCK BRANDS AND MODELS */

const ets2Trucks = [
  { brand: "DAF", models: ["XF105", "XF Euro 6", "XF", "XG", "XG+", "XD"] },
  { brand: "IVECO", models: ["Stralis", "Stralis Hi-Way", "S-Way"] },
  { brand: "MAN", models: ["TGX Euro 5", "TGX Euro 6", "TG3 TGX"] },
  { brand: "MERCEDES-BENZ", models: ["Actros", "New Actros"] },
  { brand: "RENAULT", models: ["Magnum", "Premium", "T", "E-Tech T"] },
  { brand: "SCANIA", models: ["R 2009", "Streamline", "R", "S", "S BEV"] },
  { brand: "VOLVO", models: ["FH3", "FH4", "FH5", "FH6"] }
];

const truckGrid = $("truckGrid");

truckGrid.innerHTML = ets2Trucks.map(truck => `
  <div class="general-card">
    <h2>${truck.brand}</h2>
    <ul>
      ${truck.models.map(model => `<li>${model}</li>`).join("")}
    </ul>
    <p>HP, torque, gearbox, fuel tank and speed vary by configuration.</p>
  </div>
`).join("");
/* TP VTC - AUTOMATIC LIVE WEATHER */

async function loadTPWeather() {
  const panel = $("weatherPanel");

  panel.innerHTML = "<p>📍 Detecting your location...</p>";

  if (!navigator.geolocation) {
    panel.innerHTML = "<p>Location is not supported by your browser.</p>";
    return;
  }

  navigator.geolocation.getCurrentPosition(async (position) => {
    try {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;

      panel.innerHTML = "<p>Loading live weather...</p>";

      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7`;

      const response = await fetch(url);
      if (!response.ok) throw new Error("Weather unavailable");

      const data = await response.json();
      const current = data.current;
      const daily = data.daily;

      const weatherNames = {
        0: "Clear Sky ☀️",
        1: "Mainly Clear 🌤️",
        2: "Partly Cloudy ⛅",
        3: "Cloudy ☁️",
        45: "Fog 🌫️",
        48: "Fog 🌫️",
        51: "Light Drizzle 🌦️",
        61: "Rain 🌧️",
        63: "Moderate Rain 🌧️",
        65: "Heavy Rain ⛈️",
        80: "Rain Showers 🌦️",
        95: "Thunderstorm ⛈️"
      };

      const hourIndex = Math.max(0,
        data.hourly.time.findIndex(t => t >= current.time)
      );

      const rain = data.hourly.precipitation_probability[hourIndex] ?? "N/A";

      panel.innerHTML = `
        <h2>${weatherNames[current.weather_code] || "Weather Update"}</h2>
        <h1>${current.temperature_2m}°C</h1>
        <p>Feels like: ${current.apparent_temperature}°C</p>
        <p>💧 Humidity: ${current.relative_humidity_2m}%</p>
        <p>💨 Wind: ${current.wind_speed_10m} km/h</p>
        <p>🌧️ Rain Probability: ${rain}%</p>
        <h3>7 DAY FORECAST</h3>
        <div class="weather-days">
          ${daily.time.map((day, i) => `
            <div class="weather-day">
              <b>${new Date(day + "T12:00:00").toLocaleDateString("en-IN", {weekday:"short"})}</b>
              <p>${weatherNames[daily.weather_code[i]] || "Weather"}</p>
              <p>${daily.temperature_2m_max[i]}° / ${daily.temperature_2m_min[i]}°C</p>
            </div>
          `).join("")}
        </div>
      `;

    } catch (error) {
      panel.innerHTML = "<p>Weather could not load. Please try again.</p>";
      console.error(error);
    }

  }, () => {
    panel.innerHTML = "<p>📍 Please allow location access to view your local weather.</p>";
  });
}
console.log("TP WEATHER BUTTON CONNECTED");

$("generalNavBtn").addEventListener("click", () => {
  console.log("GENERAL BUTTON CLICKED");
  loadTPWeather();
});

/* TP VTC - GENERAL PAGE WELCOME VOICE */

/* TP VTC - TAMIL WELCOME VOICE */

$("generalNavBtn").addEventListener("click", () => {

  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();

  const welcomeVoice = new SpeechSynthesisUtterance(
    "வணக்கம்! தமிழ் பசங்க வி டி சி உங்களை அன்புடன் வரவேற்கிறது!"
  );

  welcomeVoice.lang = "ta-IN";
  welcomeVoice.pitch = 1.5;
  welcomeVoice.rate = 0.85;
  welcomeVoice.volume = 1;

  window.speechSynthesis.speak(welcomeVoice);

});

/* DRAGOON AI GENERATOR - DAILY LIMIT UI */


/* DRAGOON AI GENERATOR - FLUX IMAGE GENERATION */

const dragoonGenerateBtn = $("dragoonGenerateBtn");
const dragoonCount = $("dragoonCount");
const dragoonResult = $("dragoonResult");
const dragoonDownloadBtn = $("dragoonDownloadBtn");

const DRAGOON_LIMIT = 3;

const DRAGOON_WORKER_URL =
  "https://tp-dragoon-ai.jamaltyson378.workers.dev/";

const now = new Date();
const today =
  now.getFullYear() + "-" +
  String(now.getMonth() + 1).padStart(2, "0") + "-" +
  String(now.getDate()).padStart(2, "0");

const storageKey = "tp_dragoon_" + today;

function updateDragoonCount() {
  const used = Number(localStorage.getItem(storageKey) || 0);

  dragoonCount.textContent =
    `Daily Free Generations: ${Math.max(0, DRAGOON_LIMIT - used)} / 3`;
}

updateDragoonCount();

dragoonGenerateBtn.addEventListener("click", async () => {
  const used = Number(localStorage.getItem(storageKey) || 0);
  const prompt = $("dragoonPrompt").value.trim();

  if (used >= DRAGOON_LIMIT) {
    dragoonResult.textContent =
      "Daily limit reached! Come back tomorrow.";
    return;
  }

  if (!prompt) {
    dragoonResult.textContent =
      "Please describe your image first.";
    return;
  }

  dragoonGenerateBtn.disabled = true;
  dragoonDownloadBtn.classList.add("hidden");
  dragoonResult.textContent =
    "🔥 DRAGOON AI is creating your image... Please wait.";

  try {
    const response = await fetch(DRAGOON_WORKER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        prompt: prompt
      })
    });

    const data = await response.json();

    if (!response.ok || !data.success || !data.image) {
      throw new Error(data.error || "Image generation failed.");
    }

    localStorage.setItem(storageKey, used + 1);
    updateDragoonCount();

    dragoonResult.innerHTML = "";

    const image = document.createElement("img");
    image.src = data.image;
    image.alt = "DRAGOON AI Generated Image";

    dragoonResult.appendChild(image);

    dragoonDownloadBtn.classList.remove("hidden");

    dragoonResult.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

  } catch (error) {
    console.error("DRAGOON AI Error:", error);

    dragoonResult.textContent =
      "Image generation failed: " + error.message;
  } finally {
    dragoonGenerateBtn.disabled = false;
  }
});

dragoonDownloadBtn.addEventListener("click", () => {
  const image = dragoonResult.querySelector("img");

  if (!image) return;

  const link = document.createElement("a");
  link.href = image.src;
  link.download = "TP-DRAGOON-AI-" + Date.now() + ".jpg";

  document.body.appendChild(link);
  link.click();
  link.remove();
});


/* TP & ETS2 QUIZ - BASIC SETUP */


/* TP & ETS2 KNOWLEDGE CHALLENGE */

const quizQuestions = {
  en: [
    { q: "Which truck brand is famous for the S-Way?", o: ["Volvo", "IVECO", "Scania", "MAN"], a: 1 },
    { q: "Which company makes the TGX truck?", o: ["MAN", "DAF", "Renault", "Mercedes-Benz"], a: 0 },
    { q: "What does HP mean in truck engines?", o: ["High Pressure", "Horsepower", "Heavy Power", "Heat Performance"], a: 1 },
    { q: "Which game is ETS2?", o: ["Euro Train Simulator 2", "Euro Truck Simulator 2", "European Travel 2", "Extreme Truck Series 2"], a: 1 },
    { q: "Which company makes the FH series?", o: ["Volvo", "DAF", "IVECO", "MAN"], a: 0 },
    { q: "What is the main purpose of a retarder?", o: ["Increase speed", "Reduce fuel tank size", "Help slow the truck", "Increase cargo weight"], a: 2 },
    { q: "What does VTC mean in TruckersMP?", o: ["Virtual Trucking Company", "Vehicle Travel Control", "Virtual Transport Course", "Vehicle Truck Club"], a: 0 },
    { q: "Which is the official name of our community?", o: ["Tamil Drivers Club", "Tamil Pasanga VTC", "South Truck Team", "Indian Truck Group"], a: 1 },
    { q: "What is our website's motto?", o: ["Drive Alone", "Speed Is Everything", "Brotherhood Forever", "Only Heavy Trucks"], a: 2 },
    { q: "Which platform is used by our website to store videos?", o: ["Supabase", "Paint", "Calculator", "Notepad"], a: 0 }
  ],
  ta: [
    { q: "S-Way என்ற டிரக் எந்த நிறுவனத்தைச் சேர்ந்தது?", o: ["Volvo", "IVECO", "Scania", "MAN"], a: 1 },
    { q: "TGX டிரக்கை தயாரிக்கும் நிறுவனம் எது?", o: ["MAN", "DAF", "Renault", "Mercedes-Benz"], a: 0 },
    { q: "டிரக் எஞ்சினில் HP என்பதன் பொருள் என்ன?", o: ["High Pressure", "Horsepower", "Heavy Power", "Heat Performance"], a: 1 },
    { q: "ETS2 என்பது எந்த விளையாட்டு?", o: ["Euro Train Simulator 2", "Euro Truck Simulator 2", "European Travel 2", "Extreme Truck Series 2"], a: 1 },
    { q: "FH டிரக் தொடரை தயாரிக்கும் நிறுவனம் எது?", o: ["Volvo", "DAF", "IVECO", "MAN"], a: 0 },
    { q: "Retarder-ன் முக்கிய பயன்பாடு என்ன?", o: ["வேகத்தை அதிகரிக்க", "எரிபொருள் டேங்கை குறைக்க", "டிரக்கின் வேகத்தைக் குறைக்க உதவ", "சரக்கு எடையை அதிகரிக்க"], a: 2 },
    { q: "TruckersMP-ல் VTC என்பதன் விரிவாக்கம் என்ன?", o: ["Virtual Trucking Company", "Vehicle Travel Control", "Virtual Transport Course", "Vehicle Truck Club"], a: 0 },
    { q: "நமது சமூகத்தின் சரியான பெயர் என்ன?", o: ["Tamil Drivers Club", "Tamil Pasanga VTC", "South Truck Team", "Indian Truck Group"], a: 1 },
    { q: "நமது இணையதளத்தின் Motto என்ன?", o: ["Drive Alone", "Speed Is Everything", "Brotherhood Forever", "Only Heavy Trucks"], a: 2 },
    { q: "நமது இணையதளத்தில் வீடியோக்களை சேமிக்க பயன்படுத்துவது எது?", o: ["Supabase", "Paint", "Calculator", "Notepad"], a: 0 }
  ]
};

let quizIndex = 0;
let quizScore = 0;
let quizPlayer = "";
let quizLang = "en";

const startQuizBtn = $("startQuizBtn");
const quizArea = $("quizArea");
const quizResult = $("quizResult");

startQuizBtn.addEventListener("click", () => {
  quizPlayer = $("quizPlayerName").value.trim();
  quizLang = $("quizLanguage").value;

  if (!quizPlayer) {
    alert(quizLang === "ta" ? "உங்கள் பெயரை உள்ளிடவும்!" : "Please enter your name!");
    $("quizPlayerName").focus();
    return;
  }

  quizIndex = 0;
  quizScore = 0;
  quizResult.innerHTML = "";
  showQuizQuestion();
});

function showQuizQuestion() {
  const questions = quizQuestions[quizLang];
  const question = questions[quizIndex];

  quizArea.innerHTML = `
    <h3>${quizLang === "ta" ? "கேள்வி" : "Question"} ${quizIndex + 1} / 10</h3>
    <h3>${question.q}</h3>
    <div class="quiz-options">
      ${question.o.map((option, index) => `
        <button type="button" class="quiz-option" data-answer="${index}">
          ${option}
        </button>
      `).join("")}
    </div>
  `;

  quizArea.querySelectorAll(".quiz-option").forEach(button => {
    button.addEventListener("click", () => {
      const selected = Number(button.dataset.answer);
      if (selected === question.a) quizScore++;

      quizIndex++;

      if (quizIndex < questions.length) {
        showQuizQuestion();
      } else {
        showQuizResult();
      }
    });
  });
}

function showQuizResult() {
  quizArea.innerHTML = "";

  const certificateMark =
    quizScore === 10 ? 10 :
    quizScore === 9 ? 9 : 8;

  quizResult.innerHTML = `
    <div id="quizCertificate">
    <img
     src="https://obito-33.github.io/aivideo/tamilpasangalogo.jpeg"
     alt="TAMIL PASANGA VTC Logo"
     style="width:130px;height:130px;object-fit:contain;display:block;margin:0 auto 20px;">
     <h2>🏆 TAMIL PASANGA VTC</h2>
      <h3>KNOWLEDGE CHALLENGE CERTIFICATE</h3>
      <p>${quizLang === "ta" ? "வழங்கப்படுகிறது" : "This certificate is proudly presented to"}</p>
      <h1>${escapeQuizText(quizPlayer)}</h1>
      <h2>${quizScore} / 10</h2>
      <p>${quizLang === "ta" ? "சான்றிதழ் மதிப்பெண்" : "Certificate Mark"}: ${certificateMark} / 10</p>
      <h3>BROTHERHOOD FOREVER ❤️</h3>
    </div>
    <button type="button" id="quizRestartBtn">
      ${quizLang === "ta" ? "மீண்டும் விளையாடு" : "PLAY AGAIN"}
    </button>
    <button type="button" id="quizPrintBtn">
      ${quizLang === "ta" ? "சான்றிதழ் பதிவிறக்கம் / Print" : "DOWNLOAD CERTIFICATE"}
    </button>
  `;

  $("quizRestartBtn").addEventListener("click", () => {
    quizResult.innerHTML = "";
    quizIndex = 0;
    quizScore = 0;
    showQuizQuestion();
  });

  $("quizPrintBtn").addEventListener("click", () => {
    const certificate = $("quizCertificate").outerHTML;
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow pop-ups to print the certificate.");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>TP VTC Certificate</title>
        <style>
          body { font-family: Arial; text-align: center; padding: 30px; }
          #quizCertificate {
            border: 8px double #b8860b;
            padding: 45px 20px;
            margin: 20px auto;
            max-width: 750px;
          }
          h1 { font-size: 38px; color: #9b6b12; }
          h2 { color: #9b6b12; }
        </style>
      </head>
      <body>${certificate}</body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  });
}

function escapeQuizText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

/* TAMIL PASANGA VTC - VOTING SYSTEM */

const votingPollArea = $("votingPollArea");
const votingResultArea = $("votingResultArea");
const adminPollArea = $("adminPollArea");

const VOTER_TOKEN_KEY = "tp_vtc_voter_token";

function getVoterToken() {
  let token = localStorage.getItem(VOTER_TOKEN_KEY);

  if (!token) {
    token = crypto.randomUUID();
    localStorage.setItem(VOTER_TOKEN_KEY, token);
  }

  return token;
}

function updateVotingAdminUI() {
  adminPollArea.classList.toggle("hidden", !isAdmin);
}

async function loadVotingPoll() {
  updateVotingAdminUI();

  votingPollArea.textContent = "Loading voting poll...";
  votingResultArea.innerHTML = "";

  const { data: polls, error } = await supabaseClient
    .from("vtc_polls")
    .select("id, question, created_at")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1);

  if (error) {
    votingPollArea.textContent = "Could not load poll: " + error.message;
    console.error(error);
    return;
  }

  if (!polls || polls.length === 0) {
    votingPollArea.textContent = "No active voting poll available.";
    return;
  }

  const poll = polls[0];

  const { data: options, error: optionError } = await supabaseClient
    .from("vtc_poll_options")
    .select("id, option_text")
    .eq("poll_id", poll.id)
    .order("id");

  if (optionError) {
    votingPollArea.textContent = "Could not load voting options.";
    console.error(optionError);
    return;
  }

  votingPollArea.innerHTML = "";

  const heading = document.createElement("h3");
  heading.textContent = poll.question;
  votingPollArea.appendChild(heading);

  options.forEach(option => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "🗳️ " + option.option_text;

    button.addEventListener("click", () => {
      submitVotingPoll(poll.id, option.id);
    });

    votingPollArea.appendChild(button);
  });

  const resultButton = document.createElement("button");
  resultButton.type = "button";
  resultButton.textContent = "📊 VIEW RESULTS";
  resultButton.addEventListener("click", () => {
    showVotingResults(poll.id);
  });

  votingPollArea.appendChild(resultButton);
}

async function submitVotingPoll(pollId, optionId) {
  const votedKey = "tp_vtc_voted_" + pollId;

  if (localStorage.getItem(votedKey)) {
    alert("You have already voted in this poll!");
    return;
  }

  const voterToken = getVoterToken();

  const { error } = await supabaseClient
    .from("vtc_poll_votes")
    .insert({
      poll_id: pollId,
      option_id: optionId,
      voter_token: voterToken
    });

  if (error) {
    if (error.code === "23505") {
      localStorage.setItem(votedKey, "yes");
      alert("You have already voted in this poll!");
    } else {
      alert("Vote failed: " + error.message);
    }
    return;
  }

  localStorage.setItem(votedKey, "yes");

  alert("Your vote has been submitted successfully!");

  await showVotingResults(pollId);
}

async function showVotingResults(pollId) {
  votingResultArea.textContent = "Loading results...";

  const { data, error } = await supabaseClient.rpc(
    "get_poll_results",
    { p_poll_id: pollId }
  );

  if (error) {
    votingResultArea.textContent =
      "Could not load results: " + error.message;
    console.error(error);
    return;
  }

  votingResultArea.innerHTML = "<h3>📊 VOTING RESULTS</h3>";

  data.forEach(item => {
    const line = document.createElement("p");
    line.textContent =
      item.option_text + " — " + item.vote_count + " votes";

    votingResultArea.appendChild(line);
  });
}

/* ADMIN - CREATE POLL */

$("createPollBtn").addEventListener("click", async () => {
  if (!isAdmin) {
    alert("Admin login required!");
    return;
  }

  const question = $("pollQuestion").value.trim();
  const option1 = $("pollOption1").value.trim();
  const option2 = $("pollOption2").value.trim();

  if (!question || !option1 || !option2) {
    alert("Please fill in the question and both options.");
    return;
  }

  const createButton = $("createPollBtn");
  createButton.disabled = true;
  createButton.textContent = "CREATING...";

  try {
    const { data: poll, error: pollError } = await supabaseClient
      .from("vtc_polls")
      .insert({ question: question })
      .select("id")
      .single();

    if (pollError) throw pollError;

    const { error: optionsError } = await supabaseClient
      .from("vtc_poll_options")
      .insert([
        { poll_id: poll.id, option_text: option1 },
        { poll_id: poll.id, option_text: option2 }
      ]);

    if (optionsError) throw optionsError;

    $("pollQuestion").value = "";
    $("pollOption1").value = "";
    $("pollOption2").value = "";

    alert("New voting poll created successfully!");

    await loadVotingPoll();

  } catch (error) {
    console.error("Voting poll error:", error);
    alert("Could not create poll: " + error.message);
  } finally {
    createButton.disabled = false;
    createButton.textContent = "CREATE POLL";
  }
});

/* REFRESH ADMIN ACCESS AFTER LOGIN */

supabaseClient.auth.onAuthStateChange(() => {
  setTimeout(() => {
    updateVotingAdminUI();
    loadVotingPoll();
  }, 0);
});

/* LOAD VOTING SYSTEM */

window.addEventListener("load", () => {
  loadVotingPoll();
});


/* TP VTC - MEMBER FEEDBACK SYSTEM */

const submitFeedbackBtn = $("submitFeedbackBtn");

submitFeedbackBtn.addEventListener("click", async () => {
  const name = $("feedbackName").value.trim();
  const rating = Number($("feedbackRating").value);
  const feedback = $("feedbackMessage").value.trim();
  const suggestion = $("feedbackSuggestion").value.trim();

  if (!name || !feedback) {
    setStatus(
      "feedbackStatus",
      "Please enter your name and feedback.",
      true
    );
    return;
  }

  submitFeedbackBtn.disabled = true;
  submitFeedbackBtn.textContent = "SUBMITTING...";

  try {
    const { error } = await supabaseClient
      .from("vtc_feedback")
      .insert({
        member_name: name,
        rating: rating,
        feedback: feedback,
        suggestion: suggestion || null
      });

    if (error) throw error;

    $("feedbackName").value = "";
    $("feedbackMessage").value = "";
    $("feedbackSuggestion").value = "";
    $("feedbackRating").value = "5";

    setStatus(
      "feedbackStatus",
      "Thank you! Your feedback was submitted successfully."
    );

  } catch (error) {
    console.error("Feedback error:", error);

    setStatus(
      "feedbackStatus",
      "Feedback failed: " + error.message,
      true
    );
  } finally {
    submitFeedbackBtn.disabled = false;
    submitFeedbackBtn.textContent = "SUBMIT FEEDBACK";
  }
});

/* ADMIN - LOAD MEMBER FEEDBACK */

async function loadAdminFeedback() {
  if (!isAdmin) return;

  $("adminFeedbackArea").classList.remove("hidden");

  const list = $("feedbackList");
  list.textContent = "Loading feedback...";

  const { data, error } = await supabaseClient
    .from("vtc_feedback")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Could not load feedback: " + error.message;
    console.error(error);
    return;
  }

  list.innerHTML = "";

  if (!data.length) {
    list.textContent = "No feedback received yet.";
    return;
  }

  data.forEach(item => {
    const card = document.createElement("div");
    card.className = "general-card";

    const name = document.createElement("h3");
    name.textContent = item.member_name;

    const rating = document.createElement("p");
    rating.textContent = "Rating: " + "⭐".repeat(item.rating);

    const message = document.createElement("p");
    message.textContent = "Feedback: " + item.feedback;

    const suggestion = document.createElement("p");
    suggestion.textContent =
      "Suggestion: " + (item.suggestion || "None");

    const date = document.createElement("small");
    date.textContent = new Date(item.created_at).toLocaleString();

    card.append(name, rating, message, suggestion, date);
    list.appendChild(card);
  });
}

/* UPDATE ADMIN FEEDBACK ACCESS */

const originalFeedbackCheck = checkAdminSession;

checkAdminSession = async function () {
  await originalFeedbackCheck();

  if (isAdmin) {
    await loadAdminFeedback();
  } else {
    $("adminFeedbackArea").classList.add("hidden");
  }
};


/* TP VTC - DAILY DIVINE VERSES */

const divineVerses = {
  jesus: [
    {
      ref: "Psalm 23:1",
      en: "The Lord is my shepherd; I shall not want.",
      ta: "கர்த்தர் என் மேய்ப்பராயிருக்கிறார்; எனக்குக் குறைவில்லை.",
    },
    {
      ref: "Matthew 11:28",
      en: "Come to me, all who are weary, and I will give you rest.",
      ta: "வருத்தப்பட்டுப் பாரஞ்சுமக்கிறவர்களே, என்னிடத்தில் வாருங்கள்; நான் உங்களுக்கு இளைப்பாறுதல் தருவேன்.",
    },
    {
      ref: "Philippians 4:6",
      en: "Do not be anxious about anything. Bring your requests to God in prayer.",
      ta: "எதைக்குறித்தும் கவலைப்படாமல், ஜெபத்தினால் உங்கள் விண்ணப்பங்களை தேவனுக்குத் தெரியப்படுத்துங்கள்.",
    }
  ],

  shivan: [
    {
      ref: "Shiva Purana – Daily Reflection",
      en: "Remember Lord Shiva with devotion. Let truth, kindness and self-control guide your life.",
      ta: "சிவபெருமானை பக்தியுடன் நினையுங்கள். உண்மை, கருணை, சுயக்கட்டுப்பாடு உங்கள் வாழ்க்கையை வழிநடத்தட்டும்."
    },
    {
      ref: "Shiva Purana – Daily Reflection",
      en: "Let go of pride and anger. Walk the path of devotion and inner peace.",
      ta: "ஆணவத்தையும் கோபத்தையும் விடுங்கள். பக்தி மற்றும் மன அமைதியின் பாதையில் செல்லுங்கள்."
    },
    {
      ref: "Shiva Purana – Daily Reflection",
      en: "See goodness in others and fill your heart with compassion.",
      ta: "மற்றவர்களிடம் நல்லதைப் பாருங்கள்; உங்கள் உள்ளத்தில் கருணையை வளர்த்துக்கொள்ளுங்கள்."
    }
  ],

  allah: [
    {
      ref: "Qur'an 2:286",
      en: "Allah does not burden a soul beyond what it can bear.",
      ta: "எந்த ஓர் ஆன்மாவிற்கும் அதன் சக்திக்கு மீறி அல்லாஹ் சுமையை ஏற்படுத்துவதில்லை."
    },
    {
      ref: "Qur'an 13:28",
      en: "Surely, in the remembrance of Allah hearts find peace.",
      ta: "அல்லாஹ்வை நினைவுகூர்வதன் மூலம் உள்ளங்கள் அமைதி பெறுகின்றன."
    },
    {
      ref: "Qur'an 94:5-6",
      en: "Indeed, with hardship comes ease.",
      ta: "நிச்சயமாக துன்பத்துடன் இலகுவும் இருக்கிறது."
    }
  ]
};

function getDivineDayIndex() {
  const today = new Date();
  const start = new Date(today.getFullYear(), 0, 0);
  const day = Math.floor((today - start) / 86400000);
  return day;
}

function createDivineCard(title, verse, language) {
  const card = document.createElement("div");
  card.className = "divine-verse-card";

  const heading = document.createElement("h3");
  heading.textContent = title;

  const message = document.createElement("p");
  message.textContent = language === "ta" ? verse.ta : verse.en;

  const reference = document.createElement("small");
  reference.textContent = "Source: " + verse.ref;

  card.append(heading, message, reference);
  return card;
}

$("getDivineVerseBtn").addEventListener("click", () => {
  const name = $("divineName").value.trim();
  const language = $("divineLanguage").value;
  const choice = $("divineChoice").value;
  const result = $("divineVerseResult");

  result.innerHTML = "";

  if (!name) {
    result.textContent = language === "ta"
      ? "தயவுசெய்து உங்கள் பெயரை உள்ளிடுங்கள்."
      : "Please enter your name.";
    return;
  }

  const dayIndex = getDivineDayIndex();

  const welcome = document.createElement("h3");
  welcome.textContent = language === "ta"
    ? `வணக்கம் ${name}! இன்றைய ஆன்மீக சிந்தனைகள்`
    : `Welcome ${name}! Today's Divine Reflections`;

  result.appendChild(welcome);

  const selected = choice === "all"
    ? ["jesus", "shivan", "allah"]
    : [choice];

  const titles = {
    jesus: language === "ta" ? "இயேசு – Holy Bible" : "Jesus – Holy Bible",
    shivan: language === "ta" ? "சிவபெருமான் – சிவ புராணம்" : "Shiva – Shiva Purana",
    allah: language === "ta" ? "அல்லாஹ் – Holy Qur'an" : "Allah – Holy Qur'an"
  };

  selected.forEach(god => {
    const verses = divineVerses[god];
    const verse = verses[dayIndex % verses.length];

    result.appendChild(
      createDivineCard(titles[god], verse, language)
    );
  });
});


