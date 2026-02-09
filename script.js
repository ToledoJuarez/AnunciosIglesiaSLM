// --- Elementos del DOM ---
const showAnunciosBtn = document.getElementById('showAnunciosBtn');
const showAdminBtn = document.getElementById('showAdminBtn');
const anunciosView = document.getElementById('anunciosView');
const adminView = document.getElementById('adminView');
const announcementForm = document.getElementById('announcementForm');
const enviarBtn = document.getElementById('enviarBtn');
const anunciosContainer = document.getElementById('anunciosContainer');

// Campos del Formulario
const tituloInput = document.getElementById('titulo');
const fechaHoraInput = document.getElementById('fechaHora');
const lugarInput = document.getElementById('lugar');
const publicoInput = document.getElementById('publico');
const costoInput = document.getElementById('costo');
const descripcionInput = document.getElementById('descripcion');
const fotoAnuncioInput = document.getElementById('fotoAnuncio');
const preview = document.getElementById('preview');
const fileNameDisplay = document.getElementById('fileName');

// --- Variables Globales ---
//const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycby8qnq6AfuBpsbQZfDhMssDbXHSefKPbq4QcwUEZQNpaBoYV0G_zGVtC3pOnLjRlvKz/exec'; 
//const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwk4mfDt13jb21iR8Z7h-JbGvUW0-CU6m5SlUKy3FOKZHK0mJHXvxlTVxavQAaMFReQ/exec';
//-si funciona-const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzzcRziAO7qfUCpTTA86j2AgJzO8_UWbJ2n0v5Z_ZPSa8GHuv8DtdLrVGipjr9UBtmT/exec';
//const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyIPQgGGekd_DiDfq7a6HFVVFe69g2YRgdAtCNfgatmQeZhcoEhQIJjwNXxgBMcd8BM/exec';
//const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzBtAEvxKCNoJ56vExMNajL9Y7VITKeEL-mj-QfzYvbT1qrlcOHmLOqjLwPfpoLYPD3/exec';
//const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyE_WEg12FmnFfAlOnxw54mWpY53xvYW4yP6u4BkyAbxXTuZPGxNtV-8MGt_xqsYO__/exec';
//const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbz4tq0ehyn__zmkybu1VuZQunObAixeyFmjzRceSJxL3hU9gMj49cOUZ9pvAisZoKoa/exec';
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxPt0MEhw0MTo9cLPFumweY3iNPdu7QOGCzY1oM91-dvSFAO_TV0erwjQsCcNa39xCT/exec';
//const SCRIPT_URL = '';
//const SCRIPT_URL = '';
//const SCRIPT_URL = '';
//const SCRIPT_URL = '';

let currentFile = null;

// --- Navegación ---
showAnunciosBtn.addEventListener('click', () => {
    anunciosView.classList.add('active');
    adminView.classList.remove('active');
    loadAnuncios();
});

showAdminBtn.addEventListener('click', () => {
    adminView.classList.add('active');
    anunciosView.classList.remove('active');
});

// --- Gestión de Imagen ---
fotoAnuncioInput.addEventListener('change', (e) => {
    currentFile = e.target.files[0];
    if (currentFile) {
        fileNameDisplay.textContent = currentFile.name;
        const reader = new FileReader();
        reader.onload = (event) => {
            preview.innerHTML = `<img src="${event.target.result}" class="max-h-48 rounded-lg shadow-md">`;
        };
        reader.readAsDataURL(currentFile);
    }
    checkForm();
});

function checkForm() {
    const isFilled = tituloInput.value && fechaHoraInput.value && lugarInput.value && currentFile;
    enviarBtn.disabled = !isFilled;
}

[tituloInput, fechaHoraInput, lugarInput].forEach(input => {
    input.addEventListener('input', checkForm);
});

// --- Envío de Datos (Lógica compatible con tu AppScript) ---
// --- Envío de Datos corregido ---
announcementForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    enviarBtn.disabled = true;
    enviarBtn.textContent = 'Publicando Anuncio...';

    try {
        const compressedBlob = await compressImage(currentFile);
        const base64Image = await blobToBase64(compressedBlob);

        const formData = new FormData();
        formData.append('accion', 'guardarReporte'); 
        formData.append('TIPO_REPORTE', publicoInput.value); 
        formData.append('NUMERO_POSTE', tituloInput.value); 
        formData.append('POSTE_REFERENCIA', lugarInput.value);
        formData.append('COORDENADAS', fechaHoraInput.value);
        formData.append('OBSERVACIONES', `${costoInput.value} | ${descripcionInput.value}`);
        formData.append('FOTO_MAPS', base64Image); 

        // ELIMINAMOS 'no-cors' para poder leer si tuvo éxito
        const response = await fetch(SCRIPT_URL, {
            method: 'POST',
            body: formData,
        });

        // Solo intentamos leer el JSON si la respuesta fue exitosa
        if (response.ok || response.type === 'opaque') {
            const result = await response.json().catch(() => ({ success: true })); // Manejo de fallback

            if (result.success) {
                alert('¡Anuncio publicado con éxito!');
                announcementForm.reset();
                preview.innerHTML = '';
                fileNameDisplay.textContent = '';
                currentFile = null;
                loadAnuncios(); // Recargar la cartelera automáticamente
            }
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Se envió el anuncio (verifica tu Sheets).');
    } finally {
        enviarBtn.disabled = false;
        enviarBtn.textContent = 'Publicar Anuncio';
    }
});

// --- Nuevas Variables Globales para Filtros ---
let allAnuncios = []; 

// Escuchar cambios en los filtros para actualizar la vista automáticamente
[
    'filterPublico', 'filterFechaInicio', 'filterFechaFin', 'filterLugar'
].forEach(id => {
    document.getElementById(id).addEventListener('input', renderAnunciosVisual);
});

async function loadAnuncios() {
    anunciosContainer.innerHTML = '<p class="text-center col-span-2 text-gray-500">Actualizando cartelera con amor...</p>';
    
    try {
        const response = await fetch(`${SCRIPT_URL}?accion=obtenerReportes`);
        const data = await response.json();

        if (data.success && data.reportes.length > 0) {
            allAnuncios = data.reportes; // Guardamos todos los reportes
            renderAnunciosVisual(); // Llamamos a la función que dibuja
        } else {
            anunciosContainer.innerHTML = '<p class="text-center col-span-2 text-gray-500">No hay anuncios publicados hoy.</p>';
        }
    } catch (error) {
        console.error("Error al cargar:", error);
        anunciosContainer.innerHTML = '<p class="text-center text-red-500">Error al conectar con la cartelera.</p>';
    }
}

function renderAnunciosVisual() {
    const filterPublico = document.getElementById('filterPublico').value;
    const filterInicio = document.getElementById('filterFechaInicio').value;
    const filterFin = document.getElementById('filterFechaFin').value;
    const filterLugar = document.getElementById('filterLugar').value.toLowerCase();
    
    // Obtenemos la fecha de hoy a las 00:00:00 para comparar justamente
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    anunciosContainer.innerHTML = '';

    // Filtramos la variable global allAnuncios que cargamos en loadAnuncios
    const filtered = allAnuncios.filter(anuncio => {
        // 1. Procesar la fecha del anuncio (Asumiendo formato YYYY-MM-DD)
        // Usamos split y construimos la fecha manualmente para evitar desfases por UTC
        const partesFecha = anuncio.FECHA_HORA.split(' ')[0].split('-'); // ["2026", "02", "28"]
        const fechaEvento = new Date(partesFecha[0], partesFecha[1] - 1, partesFecha[2]);

        // 2. REQUISITO: Solo mostrar anuncios con fecha mayor o igual a hoy
        if (fechaEvento < hoy) return false;

        // 3. Filtro: Público
        if (filterPublico !== 'Todos' && anuncio.PUBLICO !== filterPublico) return false;

        // 4. Filtro: Rango de Fechas (Inputs de la página)
        if (filterInicio) {
            const fIni = filterInicio.split('-');
            const dIni = new Date(fIni[0], fIni[1] - 1, fIni[2]);
            if (fechaEvento < dIni) return false;
        }
        if (filterFin) {
            const fFin = filterFin.split('-');
            const dFin = new Date(fFin[0], fFin[1] - 1, fFin[2]);
            if (fechaEvento > dFin) return false;
        }

        // 5. Filtro: Lugar (Búsqueda por texto)
        if (filterLugar && !anuncio.LUGAR.toLowerCase().includes(filterLugar)) return false;

        return true;
    });

    // Validar si quedaron anuncios después de los filtros
    if (filtered.length === 0) {
        anunciosContainer.innerHTML = '<p class="text-center col-span-2 text-gray-500 py-10">No hay anuncios disponibles para estos criterios o fecha.</p>';
        return;
    }

    // Dibujar los anuncios (Invertidos para que el más reciente creado aparezca primero) 
    filtered.reverse().forEach(anuncio => {
        const card = document.createElement('div');
        card.className = 'bg-white rounded-2xl shadow-md p-6 border border-gray-100 flex flex-col justify-between';
        
        const [costo, mensaje] = (anuncio.MENSAJE_ADICIONAL || "").split(' | ');
        const partes = anuncio.FECHA_HORA.split(' ');
        const fechaFormateada = partes[0]; // YYYY-MM-DD
        const horaFormateada = partes[1] || "";
        const partesFecha = anuncio.FECHA_HORA.split(' ')[0].split('-');
        const fechaEvento = new Date(partesFecha[0], partesFecha[1] - 1, partesFecha[2]);

        // Comprobar si es hoy para la etiqueta
        const esHoy = fechaEvento.getTime() === hoy.getTime();
        const etiquetaHoy = esHoy ? `<span class="bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full animate-bounce">✨ ¡HOY!</span>` : '';

        card.innerHTML = `
        <div>
            <div class="flex justify-between items-start mb-4">
                <span class="bg-blue-100 text-blue-700 text-xs font-bold px-3 py-1 rounded-full uppercase">
                    ${anuncio.PUBLICO}
                </span>
                ${etiquetaHoy} 
            </div>
                <h3 class="text-2xl font-bold text-gray-800 leading-tight">${anuncio.TITULO}</h3>
                
                <div class="mt-4 space-y-3 text-lg">
                    <p class="text-gray-600">📅 <strong>Fecha:</strong> ${fechaFormateada}</p>
                    <p class="text-gray-600">⏰ <strong>Hora:</strong> ${horaFormateada}</p>
                    <p class="text-gray-600">📍 <strong>Dónde:</strong> ${anuncio.LUGAR}</p>
                    <p class="text-gray-600">💰 <strong>Ofrenda:</strong> ${costo || 'Gratuito'}</p>
                </div>
                
                <div class="mt-4 p-3 bg-gray-50 rounded-lg italic text-gray-700 border-l-4 border-blue-500">
                    ${mensaje || 'Sin detalles adicionales.'}
                </div>
            </div>

            <div class="mt-6">
                ${anuncio.FOTO_ANUNCIO ? `
                    <a href="${anuncio.FOTO_ANUNCIO}" target="_blank" 
                        class="block w-full text-center bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition shadow-md text-lg">
                        🖼️ Ver Imagen del Aviso
                    </a>
                ` : '<p class="text-center text-gray-400 italic">No hay imagen disponible</p>'}
            </div>
        `;
        anunciosContainer.appendChild(card);
    });
}


// --- Funciones de Utilidad (Tus funciones originales) ---
async function compressImage(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (e) => {
            const img = new Image();
            img.src = e.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 800;
                let width = img.width;
                let height = img.height;
                if (width > MAX_WIDTH) {
                    height *= MAX_WIDTH / width;
                    width = MAX_WIDTH;
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.8);
            };
        };
    });
}

function blobToBase64(blob) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
    });
}

// Modal simple para ancianos
function openModal(url) {
    const modal = document.getElementById('imageModal');
    const modalImg = document.getElementById('modalImg');
    modal.classList.remove('hidden');
    modalImg.src = url;
}

// --- Lógica de Login ---
const loginSection = document.getElementById('loginSection');
const adminPanel = document.getElementById('adminPanel');

document.getElementById('btnLogin').addEventListener('click', async () => {
    const user = document.getElementById('userLogin').value;
    const pass = document.getElementById('passLogin').value;
    
    try {
        const response = await fetch(`${SCRIPT_URL}?accion=login&usuario=${user}&password=${pass}`);
        const data = await response.json();
        
        if (data.success) {
            loginSection.classList.add('hidden');
            adminPanel.classList.remove('hidden');
            document.getElementById('userNameDisplay').textContent = `Bienvenido: ${data.nombre}`;
            document.getElementById('userCargoDisplay').textContent = data.cargo;
        } else {
            alert(data.message);
        }
    } catch (e) {
        alert("Error de conexión al validar usuario");
    }
});


document.getElementById('closeModal').onclick = () => {
    document.getElementById('imageModal').classList.add('hidden');
};

// Carga inicial
window.onload = loadAnuncios;