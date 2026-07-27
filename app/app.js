const form = document.querySelector("#create-form");
const prompt = document.querySelector("#prompt");
const assets = document.querySelector("#assets");
const fileList = document.querySelector("#file-list");
const errorBox = document.querySelector("#form-error");
const progressPanel = document.querySelector("#progress-panel");
const resultPanel = document.querySelector("#result-panel");
const statusLabel = document.querySelector("#status-label");
const statusMessage = document.querySelector("#status-message");
const progressBar = document.querySelector("#progress-bar");
const resultVideo = document.querySelector("#result-video");
const downloadLink = document.querySelector("#download-link");
const dropZone = document.querySelector("#drop-zone");

const examples = [
  "Creá un reel premium para presentar un curso de fotografía móvil. Quiero que genere inscripciones.",
  "Convertí este material en un video corto, dinámico y profesional para Instagram.",
  "Hacé un video de lanzamiento para una nueva app de finanzas. Estilo tecnológico y directo.",
];

document.querySelector("#example-button").addEventListener("click", () => {
  prompt.value = examples[Math.floor(Math.random() * examples.length)];
  prompt.focus();
});

const showFiles = () => {
  fileList.innerHTML = [...assets.files].map((file) => `<span class="file-chip">${file.name}</span>`).join("");
};
assets.addEventListener("change", showFiles);
for (const event of ["dragenter", "dragover"]) dropZone.addEventListener(event, () => dropZone.classList.add("dragging"));
for (const event of ["dragleave", "drop"]) dropZone.addEventListener(event, () => dropZone.classList.remove("dragging"));

const order = ["queued", "analyzing", "planning", "rendering", "reviewing", "repairing", "completed"];
const renderStatus = (job) => {
  statusLabel.textContent = job.status.toUpperCase();
  statusMessage.textContent = job.message;
  progressBar.style.width = `${job.progress}%`;
  document.querySelectorAll(".steps span").forEach((step) => {
    const normalized = job.status === "repairing" ? "reviewing" : job.status;
    step.classList.toggle("active", order.indexOf(step.dataset.step) <= order.indexOf(normalized));
  });
};

const poll = async (id) => {
  const response = await fetch(`/api/jobs/${id}`);
  const job = await response.json();
  renderStatus(job);
  if (job.status === "failed") throw new Error(job.error || "No pudimos completar el video.");
  if (job.status === "completed") {
    progressPanel.hidden = true;
    resultPanel.hidden = false;
    resultVideo.src = job.outputUrl;
    downloadLink.href = job.outputUrl;
    document.querySelector("#quality-copy").textContent = `Puntaje automático: ${job.quality?.score || 0}/100. Imagen, formato y legibilidad revisados.`;
    return;
  }
  setTimeout(() => poll(id).catch(showError), 1200);
};

const showError = (error) => {
  errorBox.textContent = error.message || String(error);
  form.querySelector("button[type=submit]").disabled = false;
  progressPanel.hidden = true;
};

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorBox.textContent = "";
  if (!prompt.value.trim() && assets.files.length === 0) {
    errorBox.textContent = "Contanos una idea o subí un archivo.";
    return;
  }
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  const body = new FormData();
  body.append("prompt", prompt.value);
  for (const file of assets.files) body.append("assets", file);
  try {
    const response = await fetch("/api/jobs", {method: "POST", body});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "No pudimos iniciar el proyecto.");
    form.closest(".hero").hidden = true;
    resultPanel.hidden = true;
    progressPanel.hidden = false;
    await poll(result.id);
  } catch (error) {
    showError(error);
  }
});

document.querySelector("#new-video").addEventListener("click", () => {
  resultVideo.pause();
  resultVideo.removeAttribute("src");
  resultPanel.hidden = true;
  document.querySelector(".hero").hidden = false;
  form.querySelector("button[type=submit]").disabled = false;
  prompt.value = "";
  assets.value = "";
  showFiles();
  window.scrollTo({top: 0, behavior: "smooth"});
});
