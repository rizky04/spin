const wheel = document.getElementById('wheel');
const entriesInput = document.getElementById('entries');
const excelFileInput = document.getElementById('excelFile');
const importStatus = document.getElementById('importStatus');
const spinButton = document.getElementById('spinButton');
const winnerText = document.getElementById('winnerText');
const winnerLabel = document.getElementById('winnerLabel');
const entryCount = document.getElementById('entryCount');
const removeWinnerButton = document.getElementById('removeWinner');
const shuffleEntriesButton = document.getElementById('shuffleEntries');
const clearEntriesButton = document.getElementById('clearEntries');
const addSampleButton = document.getElementById('addSample');
const fullscreenButton = document.getElementById('fullscreenButton');
const wheelStage = document.querySelector('.wheel-stage');
const winnerToast = document.getElementById('winnerToast');
const winnerToastText = document.getElementById('winnerToastText');
const celebrationCanvas = document.getElementById('celebrationCanvas');
const celebrationContext = celebrationCanvas.getContext('2d');

const sampleSets = [
  ['Pizza', 'Burger', 'Sushi', 'Nasi Goreng', 'Mie Ayam', 'Sate', 'Dimsum'],
  ['Team A', 'Team B', 'Team C', 'Team D', 'Team E', 'Team F'],
  ['Hadiah 1', 'Hadiah 2', 'Voucher', 'Bonus Spin', 'Merch', 'Mystery Box']
];

const palette = ['#ff6b35', '#2ec4b6', '#3a86ff', '#ef476f', '#ffd166', '#118ab2', '#8338ec', '#06d6a0'];
let entries = [];
let currentRotation = 0;
let lastWinner = '';
let spinning = false;
let toastTimer = null;
let celebrationFrame = 0;
let celebrationStart = 0;
let confettiPieces = [];

function resizeCelebrationCanvas() {
  if (!celebrationCanvas || !wheelStage) return;

  const rect = wheelStage.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  celebrationCanvas.width = Math.max(1, Math.floor(rect.width * scale));
  celebrationCanvas.height = Math.max(1, Math.floor(rect.height * scale));
  celebrationContext.setTransform(scale, 0, 0, scale, 0, 0);
}

function updateFullscreenButton() {
  if (!fullscreenButton || !wheelStage) return;

  const isFullscreen = document.fullscreenElement === wheelStage;
  fullscreenButton.textContent = isFullscreen ? 'Exit Fullscreen' : 'Fullscreen';
  document.body.classList.toggle('fullscreen-active', isFullscreen);
  window.setTimeout(resizeCelebrationCanvas, 120);
}

function showWinnerToast(winner) {
  if (!winnerToast || !winnerToastText) return;

  winnerToastText.textContent = winner;
  winnerToast.classList.add('is-visible');

  if (toastTimer) {
    window.clearTimeout(toastTimer);
  }

  toastTimer = window.setTimeout(() => {
    winnerToast.classList.remove('is-visible');
  }, 3600);
}

function createConfettiBurst(winner) {
  resizeCelebrationCanvas();

  const rect = wheelStage.getBoundingClientRect();
  const centerX = rect.width / 2;
  const centerY = rect.height * 0.2;
  const burstCount = Math.min(100, Math.max(36, winner.length * 5));

  confettiPieces = Array.from({ length: burstCount }, (_, index) => {
    const spread = (Math.PI * 2 * index) / burstCount;
    const speed = 2.8 + Math.random() * 4.2;

    return {
      x: centerX,
      y: centerY,
      vx: Math.cos(spread) * speed * (0.55 + Math.random()),
      vy: Math.sin(spread) * speed - (2.4 + Math.random() * 2.6),
      size: 6 + Math.random() * 8,
      rotation: Math.random() * 360,
      rotationSpeed: -8 + Math.random() * 16,
      color: palette[index % palette.length],
      life: 0,
      maxLife: 70 + Math.random() * 32
    };
  });

  celebrationStart = performance.now();
  if (celebrationFrame) {
    window.cancelAnimationFrame(celebrationFrame);
  }
  celebrationFrame = window.requestAnimationFrame(runCelebrationFrame);
}

function runCelebrationFrame(timestamp) {
  const rect = wheelStage.getBoundingClientRect();
  celebrationContext.clearRect(0, 0, rect.width, rect.height);

  confettiPieces = confettiPieces.filter((piece) => {
    piece.life += 1;
    piece.x += piece.vx;
    piece.y += piece.vy;
    piece.vy += 0.11;
    piece.vx *= 0.995;
    piece.rotation += piece.rotationSpeed;

    const progress = piece.life / piece.maxLife;
    const alpha = Math.max(0, 1 - progress);

    celebrationContext.save();
    celebrationContext.translate(piece.x, piece.y);
    celebrationContext.rotate((piece.rotation * Math.PI) / 180);
    celebrationContext.globalAlpha = alpha;
    celebrationContext.fillStyle = piece.color;
    celebrationContext.fillRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size * 0.66);
    celebrationContext.restore();

    return piece.life < piece.maxLife;
  });

  const elapsed = timestamp - celebrationStart;
  if (confettiPieces.length && elapsed < 4200) {
    celebrationFrame = window.requestAnimationFrame(runCelebrationFrame);
    return;
  }

  celebrationContext.clearRect(0, 0, rect.width, rect.height);
  celebrationFrame = 0;
}

function setImportStatus(message, isError = false) {
  importStatus.textContent = message;
  importStatus.style.color = isError ? '#c1121f' : '';
}

function parseEntries() {
  entries = entriesInput.value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);

  entryCount.textContent = String(entries.length);
  if (!entries.length) {
    winnerLabel.textContent = 'Kosong';
    winnerText.textContent = 'Tambahkan minimal 1 item';
    spinButton.disabled = true;
  } else {
    winnerLabel.textContent = lastWinner || 'Belum ada';
    if (!lastWinner) winnerText.textContent = 'No winners yet...';
    spinButton.disabled = false;
  }

  renderWheel();
}

function renderWheel() {
  wheel.innerHTML = '';

  if (!entries.length) {
    wheel.style.background = 'linear-gradient(135deg, #d9deea, #f1f4fa)';
    return;
  }

  const angle = 360 / entries.length;
  const segments = entries
    .map((_, index) => {
      const start = index * angle;
      const end = start + angle;
      return `${palette[index % palette.length]} ${start}deg ${end}deg`;
    })
    .join(', ');

  wheel.style.background = `conic-gradient(${segments})`;

  const labels = document.createElement('div');
  labels.className = 'wheel-labels';

  entries.forEach((entry, index) => {
    const label = document.createElement('div');
    label.className = 'wheel-label';
    const rotation = index * angle + angle / 2 - 90;
    label.style.transform = `rotate(${rotation}deg) translateY(-50%)`;
    label.textContent = entry;
    labels.appendChild(label);
  });

  wheel.appendChild(labels);
}

function pickWinner(finalRotation) {
  const normalized = (360 - (finalRotation % 360)) % 360;
  const slice = 360 / entries.length;
  const index = Math.floor(normalized / slice) % entries.length;
  return entries[index];
}

function spinWheel() {
  if (spinning || !entries.length) return;
  spinning = true;
  spinButton.disabled = true;

  const extraSpins = 5 + Math.floor(Math.random() * 4);
  const randomOffset = Math.random() * 360;
  currentRotation += extraSpins * 360 + randomOffset;
  wheel.style.transform = `rotate(${currentRotation}deg)`;

  window.setTimeout(() => {
    lastWinner = pickWinner(currentRotation);
    winnerText.textContent = lastWinner;
    winnerLabel.textContent = lastWinner;
    showWinnerToast(lastWinner);
    createConfettiBurst(lastWinner);
    spinButton.disabled = entries.length === 0;
    spinning = false;
  }, 6200);
}

async function toggleFullscreen() {
  if (!wheelStage || !fullscreenButton) return;

  try {
    if (document.fullscreenElement === wheelStage) {
      await document.exitFullscreen();
      return;
    }

    await wheelStage.requestFullscreen();
  } catch (error) {
    setImportStatus('Browser tidak mengizinkan mode fullscreen pada halaman ini.', true);
  }
}

function removeWinner() {
  if (!lastWinner) return;
  const winnerIndex = entries.indexOf(lastWinner);
  if (winnerIndex !== -1) entries.splice(winnerIndex, 1);
  entriesInput.value = entries.join('\n');
  lastWinner = '';
  winnerLabel.textContent = 'Belum ada';
  winnerText.textContent = entries.length ? 'No winners yet...' : 'Tambahkan minimal 1 item';
  parseEntries();
}

function shuffleEntries() {
  const shuffled = [...entries];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  entriesInput.value = shuffled.join('\n');
  parseEntries();
}

function extractEntriesFromSheet(rows) {
  return rows
    .flat()
    .map((cell) => (cell ?? '').toString().trim())
    .filter(Boolean);
}

function importExcelFile(event) {
  const [file] = event.target.files || [];
  if (!file) return;

  if (typeof XLSX === 'undefined') {
    setImportStatus('Library Excel belum termuat. Coba refresh halaman.', true);
    return;
  }

  setImportStatus(`Mengimpor: ${file.name}`);
  const reader = new FileReader();

  reader.onload = (loadEvent) => {
    try {
      const data = new Uint8Array(loadEvent.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
      const importedEntries = extractEntriesFromSheet(rows);

      if (!importedEntries.length) {
        setImportStatus('File berhasil dibaca, tapi tidak ada data yang bisa dipakai.', true);
        return;
      }

      entriesInput.value = importedEntries.join('\n');
      lastWinner = '';
      parseEntries();
      setImportStatus(`Berhasil impor ${importedEntries.length} item dari ${file.name}.`);
    } catch (error) {
      setImportStatus('File gagal dibaca. Pastikan format Excel atau CSV valid.', true);
    } finally {
      excelFileInput.value = '';
    }
  };

  reader.onerror = () => {
    setImportStatus('Terjadi error saat membaca file.', true);
    excelFileInput.value = '';
  };

  reader.readAsArrayBuffer(file);
}

entriesInput.addEventListener('input', parseEntries);
excelFileInput.addEventListener('change', importExcelFile);
spinButton.addEventListener('click', spinWheel);
removeWinnerButton.addEventListener('click', removeWinner);
shuffleEntriesButton.addEventListener('click', shuffleEntries);
clearEntriesButton.addEventListener('click', () => {
  entriesInput.value = '';
  lastWinner = '';
  parseEntries();
});
addSampleButton.addEventListener('click', () => {
  const sample = sampleSets[Math.floor(Math.random() * sampleSets.length)];
  entriesInput.value = sample.join('\n');
  lastWinner = '';
  parseEntries();
});
fullscreenButton.addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', updateFullscreenButton);
window.addEventListener('resize', resizeCelebrationCanvas);

parseEntries();
updateFullscreenButton();
resizeCelebrationCanvas();
