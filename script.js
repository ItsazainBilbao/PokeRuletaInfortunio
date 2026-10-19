// --- CONSTANTES Y VARIABLES ---
const colores_tipos = {
    1: "#A8A77A", 2: "#C22E28", 3: "#A98FF3", 4: "#A33EA1", 5: "#E2BF65", 6: "#B6A136",
    7: "#A8B820", 8: "#735797", 9: "#B7B7CE", 10: "#EE8130", 11: "#6390F0", 12: "#7AC74C",
    13: "#F7D02C", 14: "#F95587", 15: "#96D9D6", 16: "#6F35FC", 17: "#705746", 18: "#D685AD"
};
const nombres_tipos_go = {
    1: "NORMAL", 2: "FIGHTING", 3: "FLYING", 4: "POISON", 5: "GROUND", 6: "ROCK",
    7: "BUG", 8: "GHOST", 9: "STEEL", 10: "FIRE", 11: "WATER", 12: "GRASS",
    13: "ELECTRIC", 14: "PSYCHIC", 15: "ICE", 16: "DRAGON", 17: "DARK", 18: "FAIRY"
};
const rangos_generaciones = {
    1: [1, 151], 2: [152, 251], 3: [252, 386],
    4: [387, 493], 5: [494, 649], 6: [650, 721],
    7: [722, 809], 8: [810, 905], 9: [906, 1025]
};

// ARRAY DE 30 GRUPOS
const nombres_grupos_tematicos = [
    "Team Rocket", "Team Aqua", "Team Magma", "Team Galactic", "Team Plasma",
    "Team Flare", "Team Skull", "Team Yell", "Team Star", "Alto Mando",
    "Frente Batalla", "Paraíso Aether", "Liga Pokémon", "Ases del Frente", "Campeones",
    "Gimnasio Roca", "Gimnasio Agua", "Gimnasio Planta", "Gimnasio Fuego", "Gimnasio Eléctrico",
    "Gimnasio Psíquico", "Gimnasio Lucha", "Gimnasio Veneno", "Gimnasio Bicho", "Gimnasio Fantasma",
    "Gimnasio Hielo", "Gimnasio Dragón", "Gimnasio Acero", "Gimnasio Hada", "Gimnasio Siniestro"
];

let participantes_base = [];       
let participantes_pendientes = []; 
let participantes_activos = [];    
let tempParticipantes = []; 
let historialNombres = new Set();  
let historialUI = [];              
let historialEvoluciones = {}; 
let cacheIconos = {}; 

let anguloActual = 0;
let girando = false;
let modoAuto = false; 
let ganadorActual = null;

// Variables para deshacer (Reroll)
let ultimoPokemonName = null;
let ultimoGrupoIdx = null;

const sonidoOpciones = new Audio("assets/quien-quiere-ser-millonario_ScfDHTc.mp3");

let cantidadGrupos = 0;
let miembrosGrupos = [];
let nombresGruposActivos = []; // Guarda los nombres aleatorios seleccionados para esta sesión

const canvas = document.getElementById("canvasRuleta");
const ctx = canvas.getContext("2d");
const cx = canvas.width / 2;
const cy = canvas.height / 2;
const radio = 270;

// --- INICIALIZACIÓN Y STORAGE ---
function inicializarUI() {
    cargarDesdeStorage();

    let opcionesHTML = `
        <div class="botones-gens">
            <button class="btn-small" onclick="toggleGeneraciones(true)">Todas</button>
            <button class="btn-small" onclick="toggleGeneraciones(false)">Ninguna</button>
        </div>`;
    for (let i = 1; i <= 9; i++) {
        opcionesHTML += `<label><input type="checkbox" id="chkGen_${i}" checked> Generación ${i}</label>`;
    }
    document.getElementById("opcionesGens").innerHTML = opcionesHTML;
    
    document.getElementById('numGrupos').value = cantidadGrupos; 
    
    inicializarGrupos(); 

    if (historialUI.length > 0) {
        let listHTML = historialUI.map(t => `<div style="padding: 5px 0; border-bottom: 1px solid #eee;">${t}</div>`).join('');
        document.getElementById("listaHistorial").innerHTML = listHTML;
    }

    prepararDatos();
}

function cargarDesdeStorage() {
    const guardados = localStorage.getItem('ruleta_participantes');
    if (guardados) {
        try { participantes_base = JSON.parse(guardados); } catch(e) { participantes_base = []; }
    }
    const pendientes = sessionStorage.getItem('ruleta_pendientes');
    if (pendientes) {
        try { participantes_pendientes = JSON.parse(pendientes); } catch(e) { participantes_pendientes = [...participantes_base]; }
    } else {
        participantes_pendientes = [...participantes_base];
    }
    const histUI = sessionStorage.getItem('ruleta_historialUI');
    if (histUI) historialUI = JSON.parse(histUI);
    
    const histN = sessionStorage.getItem('ruleta_historialNombres');
    if (histN) historialNombres = new Set(JSON.parse(histN));
    
    const histEvo = localStorage.getItem('ruleta_evoluciones');
    if (histEvo) historialEvoluciones = JSON.parse(histEvo);

    const nGrupos = sessionStorage.getItem('ruleta_numGrupos');
    if (nGrupos !== null) cantidadGrupos = parseInt(nGrupos);

    const mGrupos = sessionStorage.getItem('ruleta_grupos');
    if (mGrupos) miembrosGrupos = JSON.parse(mGrupos);

    const nGActivos = sessionStorage.getItem('ruleta_nombresGruposActivos');
    if (nGActivos) nombresGruposActivos = JSON.parse(nGActivos);
}

function guardarEstadoSesion() {
    sessionStorage.setItem('ruleta_pendientes', JSON.stringify(participantes_pendientes));
    sessionStorage.setItem('ruleta_historialUI', JSON.stringify(historialUI));
    sessionStorage.setItem('ruleta_historialNombres', JSON.stringify([...historialNombres])); 
    sessionStorage.setItem('ruleta_numGrupos', cantidadGrupos.toString());
    sessionStorage.setItem('ruleta_grupos', JSON.stringify(miembrosGrupos));
    sessionStorage.setItem('ruleta_nombresGruposActivos', JSON.stringify(nombresGruposActivos));
    localStorage.setItem('ruleta_evoluciones', JSON.stringify(historialEvoluciones)); 
}

// --- GRUPOS Y OPCIONES ---
function toggleGeneraciones(estado) {
    for (let i = 1; i <= 9; i++) {
        let chk = document.getElementById(`chkGen_${i}`);
        if (chk) chk.checked = estado;
    }
}

function inicializarGrupos() {
    let valorInput = parseInt(document.getElementById('numGrupos').value);
    cantidadGrupos = isNaN(valorInput) ? 0 : valorInput; 
    
    const contenedor = document.getElementById('contenedorGrupos');
    const btnAuto = document.getElementById('btnAuto'); 
    const panelExportar = document.getElementById('panelExportar');
    
    if (cantidadGrupos > 0) {
        // Solo barajamos nombres si es una inicialización nueva real
        if (miembrosGrupos.length !== cantidadGrupos) {
            let barajados = [...nombres_grupos_tematicos].sort(() => Math.random() - 0.5);
            nombresGruposActivos = barajados.slice(0, cantidadGrupos);
            miembrosGrupos = Array.from({length: cantidadGrupos}, () => []);
        }
        
        contenedor.style.display = "flex"; 
        if (btnAuto) btnAuto.style.display = ""; 
        if (panelExportar) panelExportar.style.display = "block"; 
        renderizarGrupos();
    } else {
        miembrosGrupos = [];
        nombresGruposActivos = [];
        contenedor.style.display = "none"; 
        contenedor.innerHTML = "";
        if (btnAuto) btnAuto.style.display = "none"; 
        if (panelExportar) panelExportar.style.display = "none";
    }
    guardarEstadoSesion(); 
}

function renderizarGrupos() {
    const contenedor = document.getElementById('contenedorGrupos');
    contenedor.innerHTML = "";
    for (let i = 0; i < cantidadGrupos; i++) {
        let nombreG = nombresGruposActivos[i] || "Grupo " + (i+1);
        
        let html = `<div class="grupo-card">
            <div class="grupo-titulo">${nombreG}</div>
            <ul class="grupo-lista">`;
        if (miembrosGrupos[i]) {
            miembrosGrupos[i].forEach(miembro => {
                html += `<li><img src="${miembro.img}" alt="${miembro.poke}"> ${miembro.nombre}</li>`;
            });
        }
        html += `</ul></div>`;
        contenedor.innerHTML += html;
    }
}

// --- LÓGICA DE PREPARACIÓN DE RULETA ---
function prepararDatos() {
    participantes_activos = [];
    
    if (participantes_pendientes.length === 0) {
        if (participantes_base.length > 0) {
            document.getElementById("estado").innerText = "¡Todos han participado! Reinicia la sesión.";
        } else {
            document.getElementById("estado").innerText = "Añade Participantes";
        }
        dibujarRuleta();
        
        if (modoAuto) {
            detenerModoAuto();
            document.getElementById("estado").innerText = "¡Reparto masivo completado!";
        }
        return;
    }

    let tiposDisponibles = Array.from({length: 18}, (_, i) => i + 1).sort(() => Math.random() - 0.5);
    while(tiposDisponibles.length < participantes_pendientes.length) {
        let extra = Array.from({length: 18}, (_, i) => i + 1).sort(() => Math.random() - 0.5);
        tiposDisponibles = tiposDisponibles.concat(extra);
    }

    let promesasImagenes = [];

    participantes_pendientes.forEach((p, i) => {
        let pClon = {...p};
        pClon.type_id = tiposDisponibles[i];
        pClon.color = colores_tipos[pClon.type_id];
        participantes_activos.push(pClon);

        if (!cacheIconos[pClon.type_id]) {
            let nombre_tipo = nombres_tipos_go[pClon.type_id];
            let url = `https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/Images/Types/POKEMON_TYPE_${nombre_tipo}.png`;
            let img = new Image();
            img.src = url;
            
            let promesa = new Promise((resolve) => {
                img.onload = () => { cacheIconos[pClon.type_id] = img; resolve(); };
                img.onerror = () => { cacheIconos[pClon.type_id] = null; resolve(); }; 
            });
            promesasImagenes.push(promesa);
        }
    });

    Promise.all(promesasImagenes).then(() => {
        dibujarRuleta();
        if (modoAuto && participantes_pendientes.length > 0 && !girando) {
            iniciarGiro();
        } else if (!modoAuto && !girando) {
            document.getElementById("estado").innerText = "¡Todo listo para Asignar!";
        }
    });
}

function dibujarRuleta() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const total = participantes_activos.length;
    if (total === 0) {
        ctx.font = "bold 24px Arial";
        ctx.fillStyle = "gray";
        ctx.textAlign = "center";
        let mensaje = participantes_base.length > 0 ? "¡Completado!" : "No hay participantes";
        ctx.fillText(mensaje, cx, cy);
        return;
    }
    const radPorSeccion = (2 * Math.PI) / total;
    participantes_activos.forEach((p, i) => {
        const inicio = (anguloActual * Math.PI / 180) + (i * radPorSeccion);
        const fin = inicio + radPorSeccion;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radio, inicio, fin);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "black";
        ctx.stroke();

        const anguloMedio = inicio + (radPorSeccion / 2);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(anguloMedio);
        ctx.font = "bold " + (total === 1 ? "20px" : "14px") + " Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "black";
        ctx.strokeText(p.nombre, 140, 0); 
        ctx.fillStyle = "white";
        ctx.fillText(p.nombre, 140, 0);   
        if (cacheIconos[p.type_id]) {
            ctx.drawImage(cacheIconos[p.type_id], 200, -22, 45, 45);
        }
        ctx.restore();
    });
}

// --- LÓGICA DE GIRO ---
function iniciarGiro() {
    if (girando || participantes_activos.length === 0) return;
    girando = true;
    estadoBotones(true);
    document.getElementById("estado").innerText = "Girando...";

    let sumaPesos = participantes_activos.reduce((sum, p) => sum + p.bias, 0);
    let rnd = Math.random() * sumaPesos;
    let indexGanador = 0;
    
    for (let i = 0; i < participantes_activos.length; i++) {
        rnd -= participantes_activos[i].bias;
        if (rnd <= 0) { indexGanador = i; break; }
    }
    ganadorActual = participantes_activos[indexGanador];

    const gradosPorSeccion = 360 / participantes_activos.length;
    const anguloDestino = 360 - (indexGanador * gradosPorSeccion + gradosPorSeccion / 2);
    const giroNecesario = (anguloDestino - anguloActual) % 360;
    const vueltasExtra = Math.floor(Math.random() * 5) + 4; 
    let giroRestante = (giroNecesario < 0 ? 360 + giroNecesario : giroNecesario) + (360 * vueltasExtra);

    function animar() {
        if (giroRestante > 0) {
            let paso = Math.max(0.5, giroRestante / 20); 
            anguloActual = (anguloActual + paso) % 360;
            giroRestante -= paso;
            dibujarRuleta();
            requestAnimationFrame(animar); 
        } else {
            buscarPokemonGanador();
        }
    }
    animar();
}

async function obtenerEvolucion(nombreAnterior) {
    try {
        let resSpecies = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${nombreAnterior}`);
        let dataSpecies = await resSpecies.json();
        
        let resChain = await fetch(dataSpecies.evolution_chain.url);
        let dataChain = await resChain.json();

        function buscarSiguiente(cadena, objetivo) {
            if (cadena.species.name === objetivo) {
                return cadena.evolves_to.length > 0 ? cadena.evolves_to[0].species.name : null;
            }
            for (let i = 0; i < cadena.evolves_to.length; i++) {
                let resultado = buscarSiguiente(cadena.evolves_to[i], objetivo);
                if (resultado) return resultado;
            }
            return null;
        }

        let nombreEvo = buscarSiguiente(dataChain.chain, dataSpecies.name);
        if (nombreEvo) {
            let resEvoPoke = await fetch(`https://pokeapi.co/api/v2/pokemon/${nombreEvo}`);
            return await resEvoPoke.json();
        }
    } catch (e) { console.log("No se pudo obtener evolución de", nombreAnterior); }
    return null;
}

async function buscarPokemonGanador() {
    document.getElementById("estado").innerText = `Buscando acompañante para ${ganadorActual.nombre}...`;
    try {
        let usarEvo = document.getElementById("chkEvolucion")?.checked;
        let datosPokeDefinitivo = null;

        if (usarEvo && historialEvoluciones[ganadorActual.nombre]) {
            document.getElementById("estado").innerText = `¡Buscando la evolución de ${ganadorActual.nombre}!`;
            datosPokeDefinitivo = await obtenerEvolucion(historialEvoluciones[ganadorActual.nombre]);
        }

        if (!datosPokeDefinitivo) {
            let resTipo = await fetch(`https://pokeapi.co/api/v2/type/${ganadorActual.type_id}`);
            let datosTipo = await resTipo.json();
            let listaTodos = datosTipo.pokemon;
            
            let listaFiltrada = [];
            let megasPermitidos = document.getElementById("chkMegas")?.checked;
            let regionalesPermitidos = document.getElementById("chkRegionales")?.checked;

            listaTodos.forEach(p => {
                let urlPoke = p.pokemon.url;
                let nombrePoke = p.pokemon.name;
                let pokeId = parseInt(urlPoke.split('/').filter(Boolean).pop());
                if (isNaN(pokeId)) return;

                let incluir = false;
                if (pokeId <= 1025) {
                    for (let [gen, rango] of Object.entries(rangos_generaciones)) {
                        if (pokeId >= rango[0] && pokeId <= rango[1]) {
                            if (document.getElementById(`chkGen_${gen}`)?.checked) incluir = true;
                            break;
                        }
                    }
                } else {
                    let esRegional = ["-alola", "-galar", "-hisui", "-paldea"].some(s => nombrePoke.includes(s));
                    if (esRegional) {
                        if (regionalesPermitidos) incluir = true;
                    } else if (megasPermitidos) {
                        if (["-mega", "-primal", "-gmax"].some(s => nombrePoke.includes(s))) incluir = true;
                    }
                }
                if (incluir) listaFiltrada.push(p);
            });

            let listaSinRepetir = listaFiltrada.filter(p => !historialNombres.has(p.pokemon.name));
            if (listaSinRepetir.length === 0) {
                listaSinRepetir = listaTodos.filter(p => {
                    let id = parseInt(p.pokemon.url.split('/').filter(Boolean).pop());
                    return id <= 1025 && !historialNombres.has(p.pokemon.name);
                });
                if (listaSinRepetir.length === 0) listaSinRepetir = listaTodos;
            }

            let pokeElegido = listaSinRepetir[Math.floor(Math.random() * listaSinRepetir.length)].pokemon;
            let resDetalle = await fetch(pokeElegido.url);
            datosPokeDefinitivo = await resDetalle.json();
        }

        historialNombres.add(datosPokeDefinitivo.name);
        historialEvoluciones[ganadorActual.nombre] = datosPokeDefinitivo.name;

        let urlImagen = datosPokeDefinitivo.sprites.other["official-artwork"]?.front_default;
        if (!urlImagen) urlImagen = datosPokeDefinitivo.sprites.front_default;

        let nombreFormateado = datosPokeDefinitivo.name.charAt(0).toUpperCase() + datosPokeDefinitivo.name.slice(1).replace(/-/g, " ");
        let textoHistorial = "";
        let textoResultado = "";
        ultimoPokemonName = datosPokeDefinitivo.name; 
        ultimoGrupoIdx = -1; 

        if (cantidadGrupos > 0) {
            let minAlumnos = Math.min(...miembrosGrupos.map(g => g.length));
            let candidatos = [];
            miembrosGrupos.forEach((g, i) => { if (g.length === minAlumnos) candidatos.push(i); });
            let grupoAsignado = candidatos[Math.floor(Math.random() * candidatos.length)];
            
            ultimoGrupoIdx = grupoAsignado; 

            miembrosGrupos[grupoAsignado].push({ nombre: ganadorActual.nombre, poke: nombreFormateado, img: urlImagen });
            renderizarGrupos();
            let nombreG = nombresGruposActivos[grupoAsignado];
            textoHistorial = `► [${nombreG}] ${ganadorActual.nombre} - ${nombreFormateado}`;
            textoResultado = `ASIGNADO AL ${nombreG.toUpperCase()}: ${ganadorActual.nombre}`;
        } else {
            textoHistorial = `► ${ganadorActual.nombre} - ${nombreFormateado}`;
            textoResultado = `A PRESENTAR: ${ganadorActual.nombre}`;
        }

        historialUI.push(textoHistorial);
        document.getElementById("listaHistorial").innerHTML = historialUI.map(t => `<div style="padding: 5px 0; border-bottom: 1px solid #eee;">${t}</div>`).join('');
        
        participantes_pendientes = participantes_pendientes.filter(p => p.nombre !== ganadorActual.nombre);
        guardarEstadoSesion(); 
        
        document.getElementById("resNombre").innerText = textoResultado;
        document.getElementById("resPoke").innerText = `¡Te acompaña ${nombreFormateado}!`;
        document.getElementById("resImg").src = urlImagen;
        document.getElementById("estado").innerText = "¡Listo!";
        
        if (document.getElementById("chkGritos")?.checked && datosPokeDefinitivo.cries?.latest) {
            let grito = new Audio(datosPokeDefinitivo.cries.latest);
            grito.volume = 0.4;
            grito.play().catch(e => console.log("Audio bloqueado:", e));
        }

        document.getElementById("modalResultado").style.display = "flex";
        
        let btnReroll = document.getElementById("btnReroll");
        if (btnReroll) {
            btnReroll.style.display = modoAuto ? "none" : "block";
        }

        if (modoAuto) {
            setTimeout(() => {
                if (document.getElementById("modalResultado").style.display === "flex" && modoAuto) {
                    cerrarModal('modalResultado', true);
                }
            }, 2500); 
        } else {
            girando = false; 
        }

    } catch (error) {
        console.error(error);
        detenerModoAuto();
        estadoBotones(false);
        girando = false;
    }
}

// --- REROLL ---
function reTirarPokemon(event) {
    event.stopPropagation(); 
    
    if (ultimoGrupoIdx !== -1) {
        miembrosGrupos[ultimoGrupoIdx].pop();
        renderizarGrupos();
    }
    
    historialUI.pop();
    historialNombres.delete(ultimoPokemonName);
    
    participantes_pendientes.push(ganadorActual);
    
    document.getElementById("modalResultado").style.display = "none";
    buscarPokemonGanador();
}

// --- AUTOMÁTICO ---
function repartirTodoAutomatico() {
    let btnAuto = document.getElementById("btnAuto");
    if (modoAuto) {
        detenerModoAuto();
        document.getElementById("estado").innerText = "Reparto automático detenido.";
        return;
    }
    if (girando || participantes_pendientes.length === 0) return;
    
    if (!confirm("🚨 ¡ALERTA ROJA! 🚨\n\nEstás a punto de usar 'Velocidad Extrema' ⚡. \n\nLa ruleta entrará en modo frenesí 🌪️ y empezará a escupir alumnos y Pokémon a diestro y siniestro hasta vaciar la lista.\n\n💥 ¿Estás listo para desatar el caos en clase? 💥")) return;

    modoAuto = true;
    if(btnAuto) {
        btnAuto.innerText = "Detener Reparto";
        btnAuto.style.backgroundColor = "#d9534f"; 
    }
    iniciarGiro(); 
}

function detenerModoAuto() {
    modoAuto = false;
    let btnAuto = document.getElementById("btnAuto");
    if(btnAuto) {
        btnAuto.innerText = "Repartir Todos";
        btnAuto.style.backgroundColor = "#20b2aa";
    }
    estadoBotones(false);
}

// --- LÓGICA DEL EDITOR DINÁMICO ---
function cargarEditorDesdeBase() {
    tempParticipantes = JSON.parse(JSON.stringify(participantes_base));
    if (tempParticipantes.length === 0) {
        tempParticipantes.push({nombre: "", bias: 1.0});
    }
    renderizarFilasEditor();
}

function renderizarFilasEditor() {
    const container = document.getElementById("editorContainer");
    if (!container) return;
    
    container.innerHTML = "";

    tempParticipantes.forEach((p, index) => {
        container.innerHTML += `
            <div class="editor-row" style="margin-bottom: 8px; display: flex; align-items: center; gap: 5px;">
                <span style="font-size: 12px; color: #999; width: 20px; text-align: right;">${index + 1}.</span>
                <input type="text" value="${p.nombre}" placeholder="Nombre" 
                    onchange="actualizarDatoTemp(${index}, 'nombre', this.value)" style="flex: 2; padding: 4px;">
                <span style="font-size: 11px;">Bias:</span>
                <input type="number" step="0.1" value="${p.bias}" 
                    onchange="actualizarDatoTemp(${index}, 'bias', this.value)" style="width: 50px; padding: 4px;">
                <button onclick="eliminarFilaEditor(${index})" 
                    style="background: none; border: none; color: #d9534f; cursor: pointer; font-weight: bold; padding: 0 5px;">✕</button>
            </div>`;
    });
}

function actualizarDatoTemp(index, campo, valor) {
    if (campo === 'bias') {
        tempParticipantes[index][campo] = parseFloat(valor) || 1.0;
    } else {
        tempParticipantes[index][campo] = valor.trim();
    }
}

function añadirFilaEditor() {
    tempParticipantes.push({nombre: "", bias: 1.0});
    renderizarFilasEditor();
    
    const container = document.getElementById("editorContainer");
    if(container) container.scrollTop = container.scrollHeight;
}

function eliminarFilaEditor(index) {
    tempParticipantes.splice(index, 1);
    renderizarFilasEditor();
}

function importarCSV(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const contenido = e.target.result;
        const lineas = contenido.split('\n');
        
        lineas.forEach(linea => {
            if (linea.trim() === "") return;
            const columnas = linea.split(/[;,]/);
            const nombre = columnas[0] ? columnas[0].trim() : "";
            const bias = columnas[1] ? parseFloat(columnas[1]) : 1.0;

            if (nombre !== "") {
                tempParticipantes.push({
                    nombre: nombre,
                    bias: isNaN(bias) ? 1.0 : bias
                });
            }
        });
        
        renderizarFilasEditor();
        event.target.value = ""; 
    };
    reader.readAsText(file);
}

function guardarParticipantes() {
    participantes_base = tempParticipantes.filter(p => p.nombre !== "");
    localStorage.setItem('ruleta_participantes', JSON.stringify(participantes_base));
    participantes_pendientes = [...participantes_base];
    guardarEstadoSesion();
    cerrarModal('modalEditar');
    prepararDatos();
}

// --- EXPORTAR PDF Y CSV ---
function exportarCSV() {
    if (cantidadGrupos === 0 || miembrosGrupos.length === 0) return alert("No hay grupos generados para exportar.");
    
    let csv = "Grupo,Alumno,Pokémon\n";
    miembrosGrupos.forEach((grupo, i) => {
        let nombreG = nombresGruposActivos[i] || "Grupo " + (i+1);
        grupo.forEach(m => {
            csv += `"${nombreG}","${m.nombre}","${m.poke}"\n`;
        });
    });

    let blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csv], { type: 'text/csv;charset=utf-8;' }); 
    let link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "Grupos_Pokemon.csv";
    link.click();
}

function exportarPDF() {
    if (cantidadGrupos === 0 || miembrosGrupos.length === 0) return alert("No hay grupos generados para imprimir.");
    
    let ventana = window.open('', '', 'width=800,height=600');
    ventana.document.write('<html><head><title>Grupos Pokémon</title>');
    ventana.document.write('<style>body{font-family: Arial, sans-serif; padding: 20px;} .grupo{margin-bottom: 20px; page-break-inside: avoid; border: 1px solid #ddd; border-radius: 8px; padding: 15px;} .grupo h3{background: #f4f4f4; padding: 10px; margin-top: 0; border-radius: 4px;} li{list-style: none; margin: 8px 0; font-size: 18px; display: flex; align-items: center;} img{width: 40px; height: 40px; margin-right: 15px;}</style>');
    ventana.document.write('</head><body><h2>Resultados de la Ruleta Pokémon</h2>');
    
    miembrosGrupos.forEach((grupo, i) => {
        let nombreG = nombresGruposActivos[i] || "Grupo " + (i+1);
        ventana.document.write(`<div class="grupo"><h3>${nombreG}</h3><ul>`);
        grupo.forEach(m => {
            ventana.document.write(`<li><img src="${m.img}"> <b>${m.nombre}</b>&nbsp;- ${m.poke}</li>`);
        });
        ventana.document.write(`</ul></div>`);
    });
    
    ventana.document.write('</body></html>');
    ventana.document.close();
    
    setTimeout(() => { ventana.print(); }, 1000);
}

// --- MODALES ---
function mostrarModal(id) {
    if (girando) return;
    document.getElementById(id).style.display = "flex";
    if (id === 'modalEditar') cargarEditorDesdeBase();
}

function cerrarModal(id, redibujar = false) {
    document.getElementById(id).style.display = "none";
    if (redibujar) {
        estadoBotones(false);
        document.getElementById("estado").innerText = "¡Haz clic en 'Girar' para el siguiente!";
        girando = false;
        prepararDatos(); 
    }
}

function estadoBotones(desactivar) {
    document.getElementById("btnGirar").disabled = desactivar;
    document.getElementById("btnEditar").disabled = desactivar;
    document.getElementById("btnOpciones").disabled = desactivar;
    document.getElementById("btnHistorial").disabled = desactivar;
    document.getElementById("btnReiniciar").disabled = desactivar;
    let btnAuto = document.getElementById("btnAuto");
    if (btnAuto) btnAuto.disabled = modoAuto ? false : desactivar;
}

function guardarOpciones() {
    inicializarGrupos(); 
    sonidoOpciones.volume = 0.5; 
    sonidoOpciones.currentTime = 0; 
    sonidoOpciones.play().catch(e => console.log(e));
    cerrarModal('modalOpciones');
}

// --- LIMPIEZA TOTAL ---
function borrarParticipantes() {
    if (confirm("¿Estás seguro de que quieres borrar a todos los participantes para empezar una clase nueva?")) {
        participantes_base = [];
        participantes_pendientes = [];
        historialNombres.clear();
        historialUI = [];
        miembrosGrupos = Array.from({length: cantidadGrupos}, () => []); 
        
        localStorage.removeItem('ruleta_participantes');
        sessionStorage.clear(); 
        
        document.getElementById("listaHistorial").innerHTML = "Aún no hay registros.";
        renderizarGrupos(); 
        tempParticipantes = [{nombre: "", bias: 1.0}];
        renderizarFilasEditor();
        prepararDatos();
        cerrarModal('modalEditar');
    }
}

function reiniciarSesion() {
    if (confirm("¿Quieres reiniciar los grupos y la ruleta para volver a sortear con esta misma clase?")) {
        historialNombres.clear();
        historialUI = [];
        document.getElementById("listaHistorial").innerHTML = "Aún no hay registros.";
        
        detenerModoAuto();
        
        miembrosGrupos = Array.from({length: cantidadGrupos}, () => []);
        
        // Volvemos a barajar los nombres para que la nueva sesión tenga grupos distintos
        let barajados = [...nombres_grupos_tematicos].sort(() => Math.random() - 0.5);
        nombresGruposActivos = barajados.slice(0, cantidadGrupos);
        
        renderizarGrupos(); 
        
        participantes_pendientes = [...participantes_base];
        guardarEstadoSesion(); 
        prepararDatos();
        document.getElementById("estado").innerText = "¡Sesión reiniciada!";
    }
}

inicializarUI();