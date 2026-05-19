const loader = document.querySelector("[data-loader]");
const speed = document.querySelector("[data-speed]");
const meterStatus = document.querySelector(".meter i");
const canvas = document.querySelector("[data-signal]");
const ctx = canvas.getContext("2d");
const root = document.documentElement;
const videoFrame = document.querySelector("[data-video-frame]");
const videoResume = document.querySelector("[data-video-resume]");
const testimonialForm = document.querySelector("[data-testimonial-form]");
const testimonialsGrid = document.querySelector("[data-testimonials-grid]");
const SUPABASE_URL = "https://cgvdtjdczjznwnrbkrxw.supabase.co";
const SUPABASE_KEY = "sb_publishable_8umFMv7it_f9B6lPgO2Muw_tLxfjezG";
const TESTIMONIALS_TABLE = "testimonials";
const TESTIMONIALS_BUCKET = "testimonial-photos";
const supabaseClient = window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

document.body.classList.add("is-loading");

const savedTheme = localStorage.getItem("portfolio-theme") || "light";
const savedMotion = localStorage.getItem("portfolio-motion") || "waves";
const savedSpeed = Number(localStorage.getItem("portfolio-speed") || 1);
root.dataset.theme = savedTheme;

window.addEventListener("load", () => {
  window.setTimeout(() => {
    loader.classList.add("is-hidden");
    document.body.classList.remove("is-loading");
  }, 1800);
});

function glitchBuildingStatus() {
  if (!meterStatus) return;
  meterStatus.textContent = "Under Construction";
  meterStatus.dataset.text = "Under Construction";
  meterStatus.classList.add("is-glitching");

  window.setTimeout(() => {
    meterStatus.textContent = ".?.:";
    meterStatus.dataset.text = ".?.:";
    meterStatus.classList.remove("is-glitching");
  }, 920);
}

if (meterStatus) {
  meterStatus.dataset.text = meterStatus.textContent;
  window.setInterval(glitchBuildingStatus, 5200);
}

function playVideoResume() {
  if (!videoResume || !videoFrame) return;
  videoResume.muted = true;
  videoResume.play().then(() => {
    videoFrame.classList.add("is-playing");
  }).catch(() => {
    videoFrame.classList.remove("is-playing");
  });
}

function pauseVideoResume() {
  if (!videoResume || !videoFrame) return;
  videoResume.pause();
  videoFrame.classList.remove("is-playing");
}

if (videoResume && videoFrame) {
  videoFrame.addEventListener("mouseenter", playVideoResume);
  videoFrame.addEventListener("focusin", playVideoResume);

  const videoObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          playVideoResume();
        } else {
          pauseVideoResume();
        }
      });
    },
    { threshold: 0.45 }
  );

  videoObserver.observe(videoFrame);
}

const TESTIMONIALS_KEY = "portfolio-testimonials";
let testimonials = [];
let usingSupabaseTestimonials = false;

function loadTestimonials() {
  try {
    return JSON.parse(localStorage.getItem(TESTIMONIALS_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveTestimonials() {
  localStorage.setItem(TESTIMONIALS_KEY, JSON.stringify(testimonials));
}

async function loadSupabaseTestimonials() {
  if (!supabaseClient) return null;

  const { data, error } = await supabaseClient
    .from(TESTIMONIALS_TABLE)
    .select("id,name,role,quote,image_url,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("Supabase testimonials unavailable. Falling back to localStorage.", error.message);
    return null;
  }

  usingSupabaseTestimonials = true;
  return data.map((item) => ({
    id: item.id,
    name: item.name,
    role: item.role,
    quote: item.quote,
    image: item.image_url || "",
  }));
}

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "F";
}

function makeTestimonialFallback(name) {
  const fallback = document.createElement("span");
  fallback.className = "testimonial-avatar";
  fallback.textContent = getInitials(name);
  fallback.setAttribute("aria-hidden", "true");
  return fallback;
}

function renderTestimonials() {
  if (!testimonialsGrid) return;
  testimonialsGrid.innerHTML = "";

  if (!testimonials.length) {
    const empty = document.createElement("p");
    empty.className = "testimonial-empty";
    empty.textContent = "No testimonials added yet.";
    testimonialsGrid.append(empty);
    return;
  }

  testimonials.forEach((testimonial) => {
    const card = document.createElement("article");
    card.className = "testimonial-card";

    const person = document.createElement("div");
    person.className = "testimonial-person";

    const identity = document.createElement("div");
    const name = document.createElement("strong");
    const role = document.createElement("span");
    name.textContent = testimonial.name;
    role.textContent = testimonial.role;
    identity.append(name, role);

    if (testimonial.image) {
      const image = document.createElement("img");
      image.src = testimonial.image;
      image.alt = `${testimonial.name} profile photo`;
      image.addEventListener("error", () => {
        image.replaceWith(makeTestimonialFallback(testimonial.name));
      }, { once: true });
      person.append(image, identity);
    } else {
      person.append(makeTestimonialFallback(testimonial.name), identity);
    }

    const quote = document.createElement("p");
    quote.textContent = `"${testimonial.quote}"`;
    card.append(person, quote);
    testimonialsGrid.append(card);
  });
}

if (testimonialForm) {
  testimonialForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(testimonialForm);
    const imageFile = formData.get("image");
    const image = imageFile instanceof File && imageFile.size
      ? await prepareProfileImage(imageFile)
      : "";

    if (image === null) return;

    const testimonial = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      name: String(formData.get("name") || "").trim(),
      role: String(formData.get("role") || "").trim(),
      image,
      quote: String(formData.get("quote") || "").trim(),
    };

    if (!testimonial.name || !testimonial.role || !testimonial.quote) return;
    if (usingSupabaseTestimonials && supabaseClient) {
      const saved = await saveSupabaseTestimonial(testimonial, imageFile);
      if (!saved) return;
      testimonials = [saved, ...testimonials];
    } else {
      testimonials = [testimonial, ...testimonials];
      saveTestimonials();
    }

    renderTestimonials();
    testimonialForm.reset();
  });
}

async function initTestimonials() {
  if (!testimonialsGrid) return;
  testimonialsGrid.innerHTML = '<p class="testimonial-empty">Loading testimonials...</p>';

  const remoteTestimonials = await loadSupabaseTestimonials();
  testimonials = remoteTestimonials || loadTestimonials();
  renderTestimonials();
}

function validateProfileImage(file) {
  const maxSize = 1024 * 1024 * 1.5;
  if (!file.type.startsWith("image/") || file.size > maxSize) {
    alert("Please upload a PNG, JPG, or WebP image under 1.5 MB.");
    return false;
  }

  return true;
}

function prepareProfileImage(file) {
  if (!validateProfileImage(file)) return Promise.resolve(null);

  if (usingSupabaseTestimonials) {
    return Promise.resolve("");
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result || "")));
    reader.addEventListener("error", () => resolve(null));
    reader.readAsDataURL(file);
  });
}

async function uploadTestimonialImage(file, testimonialId) {
  if (!supabaseClient || !(file instanceof File) || !file.size) return "";
  if (!validateProfileImage(file)) return null;

  const extension = file.name.split(".").pop() || "jpg";
  const path = `${testimonialId}.${extension.toLowerCase()}`;
  const { error } = await supabaseClient.storage
    .from(TESTIMONIALS_BUCKET)
    .upload(path, file, { cacheControl: "3600", upsert: true });

  if (error) {
    alert("Could not upload the profile photo yet. Check the Supabase storage bucket and policies.");
    console.warn("Supabase image upload failed.", error.message);
    return null;
  }

  const { data } = supabaseClient.storage.from(TESTIMONIALS_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

async function saveSupabaseTestimonial(testimonial, imageFile) {
  const id = testimonial.id;
  const imageUrl = await uploadTestimonialImage(imageFile, id);
  if (imageUrl === null) return null;

  const { data, error } = await supabaseClient
    .from(TESTIMONIALS_TABLE)
    .insert({
      id,
      name: testimonial.name,
      role: testimonial.role,
      quote: testimonial.quote,
      image_url: imageUrl,
    })
    .select("id,name,role,quote,image_url,created_at")
    .single();

  if (error) {
    alert("Could not save the testimonial yet. Check the Supabase table and RLS policies.");
    console.warn("Supabase testimonial insert failed.", error.message);
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    role: data.role,
    quote: data.quote,
    image: data.image_url || "",
  };
}

initTestimonials();

const revealTargets = document.querySelectorAll(
  ".thought, .work-section, .video-section, .about-section, .experience-section, .declaration-section, .testimonials-section"
);
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
      }
    });
  },
  { threshold: 0.22 }
);

revealTargets.forEach((target) => revealObserver.observe(target));

let width = 0;
let height = 0;
let dots = [];
let frame = 0;
let motionMode = savedMotion;
let motionSpeed = Number.isFinite(savedSpeed) ? savedSpeed : 1;

function makeMotionPanel() {
  const panel = document.createElement("form");
  panel.className = "motion-panel";
  panel.innerHTML = `
    <label>
      Motion
      <div class="motion-row">
        <select aria-label="Background motion">
          <option value="waves">Wave field</option>
          <option value="orbits">Orbit mesh</option>
          <option value="lissajous">Lissajous</option>
        </select>
        <button type="button" aria-label="Toggle dark mode">Dark</button>
      </div>
    </label>
    <label>
      Speed
      <input aria-label="Animation speed" type="range" min="0.2" max="2.4" step="0.1" value="${motionSpeed}" />
    </label>
  `;

  const select = panel.querySelector("select");
  const button = panel.querySelector("button");
  const range = panel.querySelector("input");
  select.value = motionMode;
  button.textContent = root.dataset.theme === "dark" ? "Light" : "Dark";

  select.addEventListener("change", () => {
    motionMode = select.value;
    localStorage.setItem("portfolio-motion", motionMode);
  });

  range.addEventListener("input", () => {
    motionSpeed = Number(range.value);
    localStorage.setItem("portfolio-speed", String(motionSpeed));
  });

  button.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("portfolio-theme", root.dataset.theme);
    button.textContent = root.dataset.theme === "dark" ? "Light" : "Dark";
  });

  document.body.append(panel);
}

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  const dotCount = Math.min(54, Math.max(24, Math.floor(width / 24)));
  dots = Array.from({ length: dotCount }, (_, index) => ({
    x: (index * 97) % width,
    y: (index * 53) % height,
    r: 1 + (index % 4) * 0.35,
    dx: 0.25 + (index % 5) * 0.05,
    dy: 0.18 + (index % 3) * 0.04,
  }));
}

function drawSignal() {
  frame += motionSpeed;
  ctx.clearRect(0, 0, width, height);
  const dark = root.dataset.theme === "dark";
  ctx.strokeStyle = dark ? "rgba(242, 238, 230, 0.22)" : "rgba(23, 23, 23, 0.17)";
  ctx.fillStyle = dark ? "rgba(236, 118, 100, 0.62)" : "rgba(200, 79, 63, 0.52)";

  if (motionMode === "orbits") {
    drawOrbitMesh(dark);
  } else if (motionMode === "lissajous") {
    drawLissajous(dark);
  } else {
    drawWaveField(dark);
  }

  if (speed) {
    const value = 10.4 + Math.sin(frame / 48) * 0.8 * motionSpeed;
    speed.textContent = value.toFixed(1);
  }

  window.requestAnimationFrame(drawSignal);
}

function drawWaveField(dark) {
  const spacing = Math.max(26, Math.min(48, width / 28));
  const amp = Math.min(34, Math.max(14, width / 46));
  ctx.lineWidth = 1.25;

  for (let y = -spacing; y < height + spacing; y += spacing) {
    const hueShift = y / Math.max(height, 1);
    ctx.strokeStyle = dark
      ? `rgba(${120 + hueShift * 60}, ${170 + hueShift * 40}, 226, 0.2)`
      : `rgba(${66 + hueShift * 100}, ${95 + hueShift * 45}, ${120 + hueShift * 70}, 0.18)`;
    ctx.beginPath();
    for (let x = -20; x <= width + 20; x += 12) {
      const theta = x * 0.012 + frame * 0.018;
      const quad = (x - width / 2) * (x - width / 2) * 0.000006;
      const wave =
        Math.sin(theta + quad) * amp +
        Math.sin(theta * 0.61 + y * 0.018 - frame * 0.012) * amp * 0.42;
      const py = y + wave;
      if (x === -20) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
  }

  dots.forEach((dot, index) => {
    const theta = frame * 0.01 + index * 0.7;
    const x = (dot.x + Math.sin(theta) * 18 + width) % width;
    const y = (dot.y + Math.cos(theta * 1.3) * 14 + height) % height;
    ctx.fillStyle = dark ? "rgba(121, 192, 156, 0.62)" : "rgba(200, 79, 63, 0.52)";
    ctx.beginPath();
    ctx.arc(x, y, dot.r, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawOrbitMesh(dark) {
  const cx = width * 0.52;
  const cy = height * 0.48;
  const count = Math.min(42, dots.length);
  const points = [];
  ctx.lineWidth = 1.15;

  for (let i = 0; i < count; i += 1) {
    const theta = i * 0.56 + frame * 0.012;
    const radius = 80 + ((i * 29) % Math.min(width, height, 360));
    const wobble = Math.sin(theta * 2.1 + frame * 0.01) * 24;
    const x = cx + Math.cos(theta) * (radius + wobble);
    const y = cy + Math.sin(theta * 1.37) * (radius * 0.45 + wobble);
    points.push({ x, y });
  }

  ctx.strokeStyle = dark ? "rgba(131, 174, 226, 0.26)" : "rgba(69, 111, 159, 0.23)";
  points.forEach((point, index) => {
    const next = points[(index + 5) % points.length];
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.lineTo(next.x, next.y);
    ctx.stroke();
  });

  ctx.fillStyle = dark ? "rgba(236, 118, 100, 0.68)" : "rgba(168, 122, 43, 0.58)";
  points.forEach((point, index) => {
    ctx.beginPath();
    ctx.arc(point.x, point.y, 1.45 + (index % 4) * 0.38, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawLissajous(dark) {
  const cx = width / 2;
  const cy = height / 2;
  const scale = Math.min(width, height) * 0.36;
  ctx.lineWidth = 1.15;
  ctx.strokeStyle = dark ? "rgba(242, 238, 230, 0.28)" : "rgba(23, 23, 23, 0.2)";

  for (let line = 0; line < 5; line += 1) {
    ctx.beginPath();
    for (let i = 0; i <= 420; i += 1) {
      const t = i / 420 * Math.PI * 2;
      const theta = t + frame * 0.012 + line * 0.34;
      const x = cx + Math.sin(3 * theta + line) * scale * (0.95 - line * 0.08);
      const y = cy + Math.sin(4 * theta + frame * 0.006) * scale * 0.62;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  ctx.fillStyle = dark ? "rgba(216, 170, 88, 0.66)" : "rgba(200, 79, 63, 0.54)";
  for (let i = 0; i < 16; i += 1) {
    const t = i / 16 * Math.PI * 2 + frame * 0.018;
    const x = cx + Math.sin(3 * t) * scale * 0.72;
    const y = cy + Math.sin(4 * t) * scale * 0.46;
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

window.addEventListener("resize", resizeCanvas);
makeMotionPanel();
resizeCanvas();
drawSignal();
