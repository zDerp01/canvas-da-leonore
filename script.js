
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

// Tools
const pencil = document.getElementById('pencil');
const eraser = document.getElementById('eraser');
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

    canvas.toBlob(async (blob) => {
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
                mensagemInput.value = '';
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
        ctx.clearRect(0, 0, canvas.width, canvas.height);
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

// Change color
colorPicker.addEventListener('input', (e) => {
    currentColor = e.target.value;
});

// Start drawing
canvas.addEventListener('pointerdown', (e) => {
    drawing = true;
    saveState();

    const rect = canvas.getBoundingClientRect();

    ctx.beginPath();
    ctx.moveTo(
        (e.clientX - rect.left) * canvas.width / rect.width,
        (e.clientY - rect.top) * canvas.height / rect.height
    );

    canvas.setPointerCapture(e.pointerId);
});

// Draw
canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;

    const rect = canvas.getBoundingClientRect();

    const x = (e.clientX - rect.left) * canvas.width / rect.width;
    const y = (e.clientY - rect.top) * canvas.height / rect.height;

    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (currentTool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
    } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = currentColor;
    }

    ctx.lineTo(x, y);
    ctx.stroke();
});

// Stop drawing
function stopDrawing() {
    drawing = false;
    ctx.beginPath();
    ctx.globalCompositeOperation = 'source-over';
}

canvas.addEventListener('pointerup', stopDrawing);
canvas.addEventListener('pointercancel', stopDrawing);

// Undo button
undo.addEventListener('click', undoDrawing);

// Clear canvas
clear.addEventListener('click', () => {
    saveState();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
});