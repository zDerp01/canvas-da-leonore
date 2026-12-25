const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

// Tools
const pencil = document.getElementById('pencil');
const eraser = document.getElementById('eraser');
const bucket = document.getElementById('bucket');
const colorPicker = document.getElementById('color-picker');
const undo = document.getElementById('undo');
const clear = document.getElementById('clear');
const save = document.getElementById('save');

// Drawing settings
let drawing = false;
let currentTool = 'pencil';
let currentColor = '#000000';
let brushSize = 3;

let history = [];

// Inicializa o canvas com fundo branco
function fillBackgroundWhite() {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}
fillBackgroundWhite();

const menuModal = document.getElementById('menuModal');
const nomeInput = document.getElementById('nome');
const btnCancelar = document.getElementById('btnCancelar');
const btnEnviar = document.getElementById('btnEnviar');

const webhookUrl = 'https://discord.com/api/webhooks/1584236191904043122/XG4P9bQ4iDIaMwpAFpzQ59JiN0A7ZRGfAPd-Tn8Cghj0qbweODE-tBew0rXRpcJ-aT8O';

save.addEventListener('click', () => {
    menuModal.classList.remove('hidden');
    nomeInput.focus();
});

btnCancelar.addEventListener('click', () => {
    menuModal.classList.add('hidden');
    nomeInput.value = '';
});

btnEnviar.addEventListener('click', () => {
    const mensagemCustom = nomeInput.value.trim() || 'Nao dei nome a isto pq sou foleira\n\nAssinado: Leonore';
    btnEnviar.disabled = true; // evita cliques duplos

    // Cria um canvas temporário com fundo branco garantido para exportar
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const exportCtx = exportCanvas.getContext('2d');
    exportCtx.fillStyle = '#ffffff';
    exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    exportCtx.drawImage(canvas, 0, 0);

    exportCanvas.toBlob(async (blob) => {
        if (!blob) {
            btnEnviar.disabled = false;
            return;
        }

        const formData = new FormData();
        formData.append('files[0]', blob, 'desenho.png');
        formData.append('payload_json', JSON.stringify({
            content: mensagemCustom
        }));

        try {
            const response = await fetch(webhookUrl, {
                method: 'POST',
                body: formData
            });

            if (response.ok) {
                console.log('Enviado para o Discord!');
                menuModal.classList.add('hidden');
                nomeInput.value = '';
            } else {
                console.error('Erro do Discord:', response.status, await response.text());
            }
        } catch (err) {
            console.error('Erro de rede:', err);
        } finally {
            btnEnviar.disabled = false;
        }
    }, 'image/png');
});

// Converte cor HEX (#rrggbb) para RGBA
function hexToRgba(hex) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    return [r, g, b, 255];
}

// Algoritmo Flood Fill (Balde de Tinta)
function floodFill(startX, startY, fillColorHex) {
    const width = canvas.width;
    const height = canvas.height;
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

    startX = Math.floor(startX);
    startY = Math.floor(startY);

    if (startX < 0 || startX >= width || startY < 0 || startY >= height) return;

    const targetIndex = (startY * width + startX) * 4;
    const targetR = data[targetIndex];
    const targetG = data[targetIndex + 1];
    const targetB = data[targetIndex + 2];
    const targetA = data[targetIndex + 3];

    const [fillR, fillG, fillB, fillA] = hexToRgba(fillColorHex);

    // Se já for da mesma cor, não faz nada
    if (targetR === fillR && targetG === fillG && targetB === fillB && targetA === fillA) {
        return;
    }

    const tolerance = 32; // ajuda a preencher bem junto às bordas suavizadas do lápis
    function matchesTarget(idx) {
        return (
            Math.abs(data[idx] - targetR) <= tolerance &&
            Math.abs(data[idx + 1] - targetG) <= tolerance &&
            Math.abs(data[idx + 2] - targetB) <= tolerance &&
            Math.abs(data[idx + 3] - targetA) <= tolerance
        );
    }

    const stack = [[startX, startY]];
    const visited = new Uint8Array(width * height);

    while (stack.length > 0) {
        const [x, y] = stack.pop();
        if (x < 0 || x >= width || y < 0 || y >= height) continue;

        const pos = y * width + x;
        if (visited[pos]) continue;

        const idx = pos * 4;
        if (!matchesTarget(idx)) continue;

        visited[pos] = 1;
        data[idx] = fillR;
        data[idx + 1] = fillG;
        data[idx + 2] = fillB;
        data[idx + 3] = fillA;

        stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }

    ctx.putImageData(imageData, 0, 0);
}

// Save canvas state
function saveState() {
    history.push(canvas.toDataURL());
}

// Restore previous state
function undoDrawing() {
    if (history.length === 0) return;

    const previousState = history.pop();
    const img = new Image();

    img.src = previousState;

    img.onload = () => {
        fillBackgroundWhite();
        ctx.drawImage(img, 0, 0);
    };
}

// Select pencil
pencil.addEventListener('click', () => {
    currentTool = 'pencil';
});

// Select eraser
eraser.addEventListener('click', () => {
    currentTool = 'eraser';
});

// Select bucket
bucket.addEventListener('click', () => {
    currentTool = 'bucket';
});

// Change color
colorPicker.addEventListener('input', (e) => {
    currentColor = e.target.value;
});

// Start drawing / Fill with bucket
canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * canvas.width / rect.width;
    const y = (e.clientY - rect.top) * canvas.height / rect.height;

    saveState();

    if (currentTool === 'bucket') {
        floodFill(x, y, currentColor);
        return;
    }

    drawing = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
    canvas.setPointerCapture(e.pointerId);
});

// Draw
canvas.addEventListener('pointermove', (e) => {
    if (!drawing || currentTool === 'bucket') return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * canvas.width / rect.width;
    const y = (e.clientY - rect.top) * canvas.height / rect.height;

    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'source-over';

    if (currentTool === 'eraser') {
        ctx.strokeStyle = '#ffffff'; // apaga pintando de branco
    } else {
        ctx.strokeStyle = currentColor;
    }

    ctx.lineTo(x, y);
    ctx.stroke();
});

// Stop drawing
function stopDrawing() {
    drawing = false;
    ctx.beginPath();
}

canvas.addEventListener('pointerup', stopDrawing);
canvas.addEventListener('pointercancel', stopDrawing);

// Undo button
undo.addEventListener('click', undoDrawing);

// Clear canvas
clear.addEventListener('click', () => {
    saveState();
    fillBackgroundWhite();
});