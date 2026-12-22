
/**
 * Restaurante Siglo XXI
 * Módulo de gestión de mesas.
 *
 * Operaciones CRUD, validaciones y control de disponibilidad.
 * Persistencia demostrativa mediante LocalStorage.
 */

"use strict";

// Ubicaciones disponibles dentro del restaurante.

const UBICACIONES_MESAS = Object.freeze([
    "Salón principal",
    "Terraza",
    "Segundo piso"
]);

// Estados disponibles para las mesas.

const ESTADOS_MESAS = Object.freeze({
    DISPONIBLE: "disponible",
    OCUPADA: "ocupada",
    FUERA_SERVICIO: "fuera-servicio"
});

// Etiquetas de presentación de los estados.

const NOMBRES_ESTADOS_MESAS = Object.freeze({
    [ESTADOS_MESAS.DISPONIBLE]: "Disponible",
    [ESTADOS_MESAS.OCUPADA]: "Ocupada",
    [ESTADOS_MESAS.FUERA_SERVICIO]: "Fuera de servicio"
});

/**
 * Obtiene todas las mesas registradas.
 *
 * @returns {Array}
 */

function listarMesas() {
    return obtenerDatos(STORAGE_KEYS.MESAS);
}

/**
 * Busca una mesa mediante su identificador.
 *
 * @param {number} id
 * @returns {Object|null}
 */

function buscarMesaPorId(id) {
    return listarMesas().find(
        mesa => mesa.id === Number(id)
    ) || null;
}

/**
 * Formatea el número de una mesa.
 *
 * @param {number} numero
 * @returns {string}
 */

function formatearNumeroMesa(numero) {
    return String(numero).padStart(2, "0");
}

/**
 * Filtra las mesas según los criterios seleccionados.
 *
 * @param {string} busqueda
 * @param {string} ubicacion
 * @param {string} estado
 * @returns {Array}
 */

function filtrarMesas(
    busqueda = "",
    ubicacion = "",
    estado = ""
) {
    const termino = busqueda.trim().toLowerCase();

    return listarMesas().filter(mesa => {

        const nombreMesa =
            `mesa ${formatearNumeroMesa(mesa.numero)}`;

        const coincideBusqueda =
            nombreMesa.includes(termino) ||
            String(mesa.numero).includes(termino) ||
            mesa.ubicacion.toLowerCase().includes(termino);

        const coincideUbicacion =
            ubicacion === "" ||
            mesa.ubicacion === ubicacion;

        const coincideEstado =
            estado === "" ||
            mesa.estado === estado;

        return coincideBusqueda &&
            coincideUbicacion &&
            coincideEstado;

    }).sort((a, b) => a.numero - b.numero);
}

/**
 * Comprueba si existe una mesa con el mismo número.
 *
 * @param {number} numero
 * @param {number|null} idExcluir
 * @returns {boolean}
 */

function existeMesa(numero, idExcluir = null) {
    return listarMesas().some(mesa =>
        mesa.numero === Number(numero) &&
        mesa.id !== idExcluir
    );
}

/**
 * Valida los datos de una mesa.
 *
 * @param {Object} datos
 * @param {number|null} id
 * @returns {Array<string>}
 */

function validarDatosMesa(datos, id = null) {
    const errores = [];

    const numero = Number(datos.numero);

    const capacidad = Number(datos.capacidad);

    if (
        !Number.isInteger(numero) ||
        numero < 1 ||
        numero > 999
    ) {
        errores.push(
            "El número de mesa debe estar entre 1 y 999."
        );
    }

    if (existeMesa(numero, id)) {
        errores.push(
            "Ya existe una mesa con ese número."
        );
    }

    if (
        !Number.isInteger(capacidad) ||
        capacidad < 1 ||
        capacidad > 20
    ) {
        errores.push(
            "La capacidad debe estar entre 1 y 20 personas."
        );
    }

    if (!UBICACIONES_MESAS.includes(datos.ubicacion)) {
        errores.push(
            "Debes seleccionar una ubicación válida."
        );
    }

    if (!Object.values(ESTADOS_MESAS).includes(datos.estado)) {
        errores.push(
            "Debes seleccionar un estado válido."
        );
    }

    return errores;
}

/**
 * Genera un identificador persistente para las mesas.
 *
 * @param {Array} mesas
 * @returns {number}
 */

function generarIdMesa(mesas) {
    const clave = "sigloXXI_ultimoIdMesa";

    const ultimoId = Number(obtenerDatos(clave, 0));

    const maximoActual = mesas.reduce(
        (maximo, mesa) =>
            Math.max(maximo, mesa.id),
        0
    );

    const nuevoId = Math.max(
        Number.isSafeInteger(ultimoId) ? ultimoId : 0,
        maximoActual
    ) + 1;

    if (!guardarDatos(clave, nuevoId)) {
        throw new Error(
            "No fue posible generar el identificador."
        );
    }

    return nuevoId;
}

/**
 * Obtiene los indicadores generales de ocupación.
 *
 * @returns {Object}
 */

function obtenerIndicadoresMesas() {
    const mesas = listarMesas();

    return {
        total: mesas.length,

        disponibles: mesas.filter(mesa =>
            mesa.estado === ESTADOS_MESAS.DISPONIBLE
        ).length,

        ocupadas: mesas.filter(mesa =>
            mesa.estado === ESTADOS_MESAS.OCUPADA
        ).length,

        fueraServicio: mesas.filter(mesa =>
            mesa.estado === ESTADOS_MESAS.FUERA_SERVICIO
        ).length
    };
}

/**
 * Obtiene las mesas disponibles para recibir clientes.
 *
 * @returns {Array}
 */

function obtenerMesasDisponibles() {
    return listarMesas()
        .filter(mesa =>
            mesa.estado === ESTADOS_MESAS.DISPONIBLE
        )
        .sort((a, b) => a.numero - b.numero);
}

/**
 * Comprueba si una mesa tiene pedidos asociados.
 *
 * @param {number} id
 * @returns {boolean}
 */

function mesaTienePedidos(id) {
    const pedidos = obtenerDatos(STORAGE_KEYS.PEDIDOS);

    return pedidos.some(
        pedido => Number(pedido.mesaId) === Number(id)
    );
}

/**
 * Comprueba si una mesa tiene pedidos sin finalizar.
 *
 * @param {number} id
 * @returns {boolean}
 */

function mesaTienePedidosActivos(id) {
    const pedidos = obtenerDatos(STORAGE_KEYS.PEDIDOS);

    const estadosFinalizados = [
        "pagado",
        "cancelado"
    ];

    return pedidos.some(pedido =>
        Number(pedido.mesaId) === Number(id) &&
        !estadosFinalizados.includes(pedido.estado)
    );
}

/**
 * Registra una nueva mesa.
 *
 * @param {Object} datos
 * @returns {Object}
 */

function crearMesa(datos) {
    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para crear mesas."
        };
    }

    const errores = validarDatosMesa(datos);

    if (errores.length > 0) {
        return {
            exito: false,
            mensaje: errores.join(" ")
        };
    }

    const mesas = listarMesas();

    let id;

    try {
        id = generarIdMesa(mesas);

    } catch (error) {
        return {
            exito: false,
            mensaje: error.message
        };
    }

    const nuevaMesa = {
        id,
        numero: Number(datos.numero),
        capacidad: Number(datos.capacidad),
        ubicacion: datos.ubicacion,
        estado: datos.estado,
        fechaCreacion: new Date().toISOString()
    };

    mesas.push(nuevaMesa);

    if (!guardarDatos(STORAGE_KEYS.MESAS, mesas)) {
        return {
            exito: false,
            mensaje: "No fue posible guardar la mesa."
        };
    }

    return {
        exito: true,
        mensaje: "Mesa registrada correctamente."
    };
}

/**
 * Actualiza una mesa existente.
 *
 * @param {number} id
 * @param {Object} datos
 * @returns {Object}
 */

function actualizarMesa(id, datos) {
    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para modificar mesas."
        };
    }

    id = Number(id);

    const mesas = listarMesas();

    const indice = mesas.findIndex(
        mesa => mesa.id === id
    );

    if (indice === -1) {
        return {
            exito: false,
            mensaje: "La mesa no existe."
        };
    }

    const errores = validarDatosMesa(datos, id);

    if (errores.length > 0) {
        return {
            exito: false,
            mensaje: errores.join(" ")
        };
    }

    const mesaActual = mesas[indice];

    // Protege las mesas que tienen pedidos activos.

    if (mesaTienePedidosActivos(id)) {

        const modificaEstado =
            datos.estado !== ESTADOS_MESAS.OCUPADA;

        const modificaNumero =
            Number(datos.numero) !== mesaActual.numero;

        const modificaCapacidad =
            Number(datos.capacidad) !== mesaActual.capacidad;

        const modificaUbicacion =
            datos.ubicacion !== mesaActual.ubicacion;

        if (
            modificaEstado ||
            modificaNumero ||
            modificaCapacidad ||
            modificaUbicacion
        ) {
            return {
                exito: false,
                mensaje:
                    "La mesa tiene pedidos activos. " +
                    "Debes finalizar los pedidos antes de modificarla."
            };
        }
    }

    mesas[indice] = {
        ...mesaActual,
        numero: Number(datos.numero),
        capacidad: Number(datos.capacidad),
        ubicacion: datos.ubicacion,
        estado: datos.estado,
        fechaModificacion: new Date().toISOString()
    };

    if (!guardarDatos(STORAGE_KEYS.MESAS, mesas)) {
        return {
            exito: false,
            mensaje: "No fue posible actualizar la mesa."
        };
    }

    return {
        exito: true,
        mensaje: "Mesa actualizada correctamente."
    };
}

/**
 * Elimina una mesa del sistema.
 *
 * @param {number} id
 * @returns {Object}
 */

function eliminarMesa(id) {
    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para eliminar mesas."
        };
    }

    id = Number(id);

    const mesa = buscarMesaPorId(id);

    if (!mesa) {
        return {
            exito: false,
            mensaje: "La mesa no existe."
        };
    }

    if (mesa.estado === ESTADOS_MESAS.OCUPADA) {
        return {
            exito: false,
            mensaje: "No puedes eliminar una mesa ocupada."
        };
    }

    if (mesaTienePedidos(id)) {
        return {
            exito: false,
            mensaje:
                "La mesa tiene pedidos asociados. " +
                "Puedes dejarla fuera de servicio."
        };
    }

    const mesasActualizadas = listarMesas().filter(
        registro => registro.id !== id
    );

    if (
        !guardarDatos(
            STORAGE_KEYS.MESAS,
            mesasActualizadas
        )
    ) {
        return {
            exito: false,
            mensaje: "No fue posible eliminar la mesa."
        };
    }

    return {
        exito: true,
        mensaje: "Mesa eliminada correctamente."
    };
}


/* ========================================
   INTERFAZ GRÁFICA DE MESAS
======================================== */

/**
 * Construye la interfaz del mantenedor de mesas.
 *
 * @param {HTMLElement} contenedor
 */

function mostrarModuloMesas(contenedor) {
    contenedor.innerHTML = `
        <section class="content-card">

            <div class="d-flex flex-wrap justify-content-between
                        align-items-center gap-3 mb-4">

                <div>

                    <h2 class="section-title mb-2">
                        Gestión de mesas
                    </h2>

                    <p class="text-muted mb-0">
                        Administra la distribución y disponibilidad
                        de las mesas del restaurante.
                    </p>

                </div>

                <button
                    type="button"
                    class="btn btn-principal px-4"
                    id="btnNuevaMesa">

                    <i class="bi bi-plus-circle me-2"></i>
                    Nueva mesa

                </button>

            </div>

            <div
                id="mensajeMesas"
                class="alert d-none"
                role="alert">
            </div>

            <!-- Indicadores de ocupación -->

            <div class="row g-3 mb-4">

                <div class="col-6 col-lg-3">

                    <div class="indicador-modulo">

                        <i class="bi bi-grid text-secondary"></i>

                        <span>Total mesas</span>

                        <strong id="indicadorTotalMesas">0</strong>

                    </div>

                </div>

                <div class="col-6 col-lg-3">

                    <div class="indicador-modulo">

                        <i class="bi bi-check-circle text-success"></i>

                        <span>Disponibles</span>

                        <strong
                            class="text-success"
                            id="indicadorMesasDisponibles">0</strong>

                    </div>

                </div>

                <div class="col-6 col-lg-3">

                    <div class="indicador-modulo">

                        <i class="bi bi-people text-warning"></i>

                        <span>Ocupadas</span>

                        <strong
                            class="text-warning"
                            id="indicadorMesasOcupadas">0</strong>

                    </div>

                </div>

                <div class="col-6 col-lg-3">

                    <div class="indicador-modulo">

                        <i class="bi bi-tools text-secondary"></i>

                        <span>Fuera de servicio</span>

                        <strong
                            class="text-secondary"
                            id="indicadorMesasFueraServicio">0</strong>

                    </div>

                </div>

            </div>

            <!-- Filtros -->

            <div class="row g-3 mb-4">

                <div class="col-12 col-md-6">

                    <label
                        for="buscarMesa"
                        class="form-label">
                        Buscar mesa
                    </label>

                    <div class="input-group">

                        <span class="input-group-text">
                            <i class="bi bi-search"></i>
                        </span>

                        <input
                            type="search"
                            class="form-control"
                            id="buscarMesa"
                            placeholder="Buscar por número o ubicación">

                    </div>

                </div>

                <div class="col-12 col-md-3">

                    <label
                        for="filtroUbicacionMesa"
                        class="form-label">
                        Ubicación
                    </label>

                    <select
                        class="form-select"
                        id="filtroUbicacionMesa">

                        <option value="">
                            Todas las ubicaciones
                        </option>

                    </select>

                </div>

                <div class="col-12 col-md-3">

                    <label
                        for="filtroEstadoMesa"
                        class="form-label">
                        Estado
                    </label>

                    <select
                        class="form-select"
                        id="filtroEstadoMesa">

                        <option value="">
                            Todos los estados
                        </option>

                    </select>

                </div>

            </div>

            <!-- Representación visual -->

            <h3 class="section-title fs-5 mb-3">
                <i class="bi bi-grid-3x3-gap me-2"></i>
                Distribución de mesas
            </h3>

            <div class="d-flex flex-wrap gap-3 mb-3 small">

                <span>
                    <i class="bi bi-circle-fill text-success me-1"></i>
                    Disponible
                </span>

                <span>
                    <i class="bi bi-circle-fill text-warning me-1"></i>
                    Ocupada
                </span>

                <span>
                    <i class="bi bi-circle-fill text-secondary me-1"></i>
                    Fuera de servicio
                </span>

            </div>

            <div
                class="row g-3 mb-4"
                id="distribucionMesas">
            </div>

            <hr>

            <!-- Listado administrativo -->

            <h3 class="section-title fs-5 my-4">

                <i class="bi bi-list-ul me-2"></i>
                Listado de mesas

            </h3>

            <div class="table-responsive">

                <table class="table table-hover align-middle">

                    <caption class="visually-hidden">
                        Listado de mesas registradas
                    </caption>

                    <thead>

                        <tr>
                            <th scope="col">ID</th>
                            <th scope="col">Mesa</th>
                            <th scope="col">Capacidad</th>
                            <th scope="col">Ubicación</th>
                            <th scope="col">Estado</th>
                            <th scope="col">Acciones</th>
                        </tr>

                    </thead>

                    <tbody id="tablaMesas"></tbody>

                </table>

            </div>

            <div
                class="text-muted small"
                id="contadorMesas"
                aria-live="polite">
            </div>

        </section>
    `;

    crearModalMesa(contenedor);
    crearModalEliminarMesa(contenedor);
    cargarFiltrosMesas();
    configurarFiltrosMesas();
    configurarAccionesMesas();
    actualizarVistaMesas();
}



/**
 * Carga las opciones de ubicación y estado.
 */

function cargarFiltrosMesas() {
    const ubicaciones = document.getElementById(
        "filtroUbicacionMesa"
    );

    const estados = document.getElementById(
        "filtroEstadoMesa"
    );

    UBICACIONES_MESAS.forEach(ubicacion => {
        const opcion = document.createElement("option");

        opcion.value = ubicacion;
        opcion.textContent = ubicacion;

        ubicaciones.appendChild(opcion);
    });

    Object.entries(NOMBRES_ESTADOS_MESAS)
        .forEach(([valor, nombre]) => {

            const opcion = document.createElement("option");

            opcion.value = valor;
            opcion.textContent = nombre;

            estados.appendChild(opcion);
        });
}

/**
 * Actualiza los indicadores generales de ocupación.
 */

function actualizarIndicadoresMesas() {
    const indicadores = obtenerIndicadoresMesas();

    actualizarTexto(
        "indicadorTotalMesas",
        indicadores.total
    );

    actualizarTexto(
        "indicadorMesasDisponibles",
        indicadores.disponibles
    );

    actualizarTexto(
        "indicadorMesasOcupadas",
        indicadores.ocupadas
    );

    actualizarTexto(
        "indicadorMesasFueraServicio",
        indicadores.fueraServicio
    );
}

/**
 * Obtiene las mesas según los filtros de la interfaz.
 *
 * @returns {Array}
 */

function obtenerMesasFiltradas() {
    return filtrarMesas(

        document.getElementById("buscarMesa").value,

        document.getElementById("filtroUbicacionMesa").value,

        document.getElementById("filtroEstadoMesa").value

    );
}

/**
 * Construye un indicador de estado.
 *
 * @param {string} estado
 * @returns {HTMLElement}
 */

function crearIndicadorEstadoMesa(estado) {
    const indicador = document.createElement("span");

    const estilos = {
        disponible: "text-bg-success",
        ocupada: "text-bg-warning",
        "fuera-servicio": "text-bg-secondary"
    };

    indicador.className =
        `badge ${estilos[estado] || "text-bg-secondary"}`;

    indicador.textContent =
        NOMBRES_ESTADOS_MESAS[estado] || "Desconocido";

    return indicador;
}

/**
 * Construye la representación gráfica de una mesa.
 *
 * @param {Object} mesa
 * @returns {HTMLElement}
 */

function crearTarjetaMesa(mesa) {
    const columna = document.createElement("div");

    columna.className = "col-6 col-md-4 col-xl-3";

    const tarjeta = document.createElement("div");

    const estadosValidos = Object.values(ESTADOS_MESAS);

    const estado = estadosValidos.includes(mesa.estado)
        ? mesa.estado
        : ESTADOS_MESAS.FUERA_SERVICIO;

    tarjeta.className = `tarjeta-mesa mesa-${estado}`;

    const icono = document.createElement("i");

    icono.className = "bi bi-grid-1x2 icono-mesa";

    icono.setAttribute("aria-hidden", "true");

    const titulo = document.createElement("h4");

    titulo.className = "fs-5 mb-1";

    titulo.textContent =
        `Mesa ${formatearNumeroMesa(mesa.numero)}`;

    const capacidad = document.createElement("div");

    capacidad.className = "small";

    capacidad.textContent =
        `${mesa.capacidad} personas`;

    const ubicacion = document.createElement("div");

    ubicacion.className = "small text-muted mb-2";

    ubicacion.textContent = mesa.ubicacion;

    tarjeta.append(
        icono,
        titulo,
        capacidad,
        ubicacion,
        crearIndicadorEstadoMesa(mesa.estado)
    );

    columna.appendChild(tarjeta);

    return columna;
}

/**
 * Actualiza la distribución visual de las mesas.
 *
 * @param {Array} mesas
 */

function renderizarDistribucionMesas(mesas) {
    const contenedor = document.getElementById(
        "distribucionMesas"
    );

    contenedor.replaceChildren();

    if (mesas.length === 0) {
        const mensaje = document.createElement("div");

        mensaje.className =
            "col-12 text-center text-muted py-4";

        mensaje.textContent = listarMesas().length === 0
            ? "Todavía no existen mesas registradas."
            : "No se encontraron mesas con los filtros seleccionados.";

        contenedor.appendChild(mensaje);

        return;
    }

    const fragmento = document.createDocumentFragment();

    mesas.forEach(mesa => {
        fragmento.appendChild(crearTarjetaMesa(mesa));
    });

    contenedor.appendChild(fragmento);
}

/**
 * Construye una celda de texto.
 *
 * @param {string|number} contenido
 * @returns {HTMLTableCellElement}
 */

function crearCeldaMesa(contenido) {
    const celda = document.createElement("td");

    celda.textContent = contenido;

    return celda;
}

/**
 * Construye los botones de acciones de una mesa.
 *
 * @param {Object} mesa
 * @returns {HTMLTableCellElement}
 */

function crearAccionesMesa(mesa) {
    const celda = document.createElement("td");

    const acciones = document.createElement("div");

    acciones.className = "table-actions";

    const opciones = [
        {
            accion: "editar",
            etiqueta: "Editar mesa",
            icono: "bi-pencil-square",
            estilo: "btn-outline-primary"
        },
        {
            accion: "eliminar",
            etiqueta: "Eliminar mesa",
            icono: "bi-trash",
            estilo: "btn-outline-danger"
        }
    ];

    opciones.forEach(opcion => {
        const boton = document.createElement("button");

        boton.type = "button";

        boton.className = `btn btn-sm ${opcion.estilo}`;

        boton.dataset.id = String(mesa.id);

        boton.dataset.accionMesa = opcion.accion;

        const etiqueta =
            `${opcion.etiqueta} ${mesa.numero}`;

        boton.title = etiqueta;

        boton.setAttribute("aria-label", etiqueta);

        const icono = document.createElement("i");

        icono.className = `bi ${opcion.icono}`;

        icono.setAttribute("aria-hidden", "true");

        boton.appendChild(icono);

        if (
            opcion.accion === "eliminar" &&
            mesa.estado === ESTADOS_MESAS.OCUPADA
        ) {
            boton.disabled = true;
            boton.title = "No puedes eliminar una mesa ocupada.";
        }

        acciones.appendChild(boton);
    });

    celda.appendChild(acciones);

    return celda;
}

/**
 * Construye una fila de la tabla.
 *
 * @param {Object} mesa
 * @returns {HTMLTableRowElement}
 */

function crearFilaMesa(mesa) {
    const fila = document.createElement("tr");

    fila.append(
        crearCeldaMesa(mesa.id),

        crearCeldaMesa(
            `Mesa ${formatearNumeroMesa(mesa.numero)}`
        ),

        crearCeldaMesa(`${mesa.capacidad} personas`),

        crearCeldaMesa(mesa.ubicacion)
    );

    const celdaEstado = document.createElement("td");

    celdaEstado.appendChild(
        crearIndicadorEstadoMesa(mesa.estado)
    );

    fila.append(
        celdaEstado,
        crearAccionesMesa(mesa)
    );

    return fila;
}

/**
 * Actualiza el listado administrativo.
 *
 * @param {Array} mesas
 */

function renderizarTablaMesas(mesas) {
    const tabla = document.getElementById("tablaMesas");

    tabla.replaceChildren();

    if (mesas.length === 0) {
        const fila = document.createElement("tr");

        const celda = document.createElement("td");

        celda.colSpan = 6;

        celda.className = "text-center text-muted py-4";

        celda.textContent = "No existen mesas para mostrar.";

        fila.appendChild(celda);

        tabla.appendChild(fila);

    } else {
        const fragmento = document.createDocumentFragment();

        mesas.forEach(mesa => {
            fragmento.appendChild(crearFilaMesa(mesa));
        });

        tabla.appendChild(fragmento);
    }

    document.getElementById("contadorMesas")
        .textContent =
        `Mostrando ${mesas.length} de ` +
        `${listarMesas().length} mesas registradas.`;
}

/**
 * Actualiza todos los componentes del módulo.
 */

function actualizarVistaMesas() {
    const mesas = obtenerMesasFiltradas();

    actualizarIndicadoresMesas();

    renderizarDistribucionMesas(mesas);

    renderizarTablaMesas(mesas);
}

/**
 * Configura los eventos de búsqueda y filtrado.
 */

function configurarFiltrosMesas() {
    document
        .getElementById("buscarMesa")
        .addEventListener("input", actualizarVistaMesas);

    document
        .getElementById("filtroUbicacionMesa")
        .addEventListener("change", actualizarVistaMesas);

    document
        .getElementById("filtroEstadoMesa")
        .addEventListener("change", actualizarVistaMesas);
}

/**
 * Presenta mensajes de confirmación o error.
 *
 * @param {string} mensaje
 * @param {string} tipo
 */

function mostrarMensajeMesas(mensaje, tipo = "success") {
    const alerta = document.getElementById("mensajeMesas");

    if (!alerta) {
        return;
    }

    alerta.className = `alert alert-${tipo}`;

    alerta.textContent = mensaje;
}


/* ========================================
   REGISTRO Y EDICIÓN DE MESAS
======================================== */

/**
 * Construye el formulario modal de mesas.
 *
 * @param {HTMLElement} contenedor
 */

function crearModalMesa(contenedor) {
    const plantilla = document.createElement("div");

    plantilla.innerHTML = `
        <div
            class="modal fade"
            id="modalMesa"
            tabindex="-1"
            aria-labelledby="tituloModalMesa"
            aria-hidden="true">

            <div class="modal-dialog modal-dialog-centered">

                <div class="modal-content">

                    <form id="formularioMesa" novalidate>

                        <div class="modal-header">

                            <h2
                                class="modal-title fs-5"
                                id="tituloModalMesa">
                                Registrar mesa
                            </h2>

                            <button
                                type="button"
                                class="btn-close"
                                data-bs-dismiss="modal"
                                aria-label="Cerrar">
                            </button>

                        </div>

                        <div class="modal-body">

                            <input type="hidden" id="idMesa">

                            <div
                                id="mensajeFormularioMesa"
                                class="alert alert-danger d-none"
                                role="alert">
                            </div>

                            <p class="text-muted small">
                                Los campos marcados con (*) son
                                obligatorios.
                            </p>

                            <div class="row g-3">

                                <div class="col-md-6">

                                    <label
                                        for="numeroMesa"
                                        class="form-label">
                                        Número de mesa *
                                    </label>

                                    <input
                                        type="number"
                                        class="form-control"
                                        id="numeroMesa"
                                        min="1"
                                        max="999"
                                        step="1"
                                        placeholder="Ej: 1"
                                        required>

                                </div>

                                <div class="col-md-6">

                                    <label
                                        for="capacidadMesa"
                                        class="form-label">
                                        Capacidad *
                                    </label>

                                    <input
                                        type="number"
                                        class="form-control"
                                        id="capacidadMesa"
                                        min="1"
                                        max="20"
                                        step="1"
                                        placeholder="Ej: 4"
                                        required>

                                </div>

                                <div class="col-12">

                                    <label
                                        for="ubicacionMesa"
                                        class="form-label">
                                        Ubicación *
                                    </label>

                                    <select
                                        class="form-select"
                                        id="ubicacionMesa"
                                        required>

                                        <option value="">
                                            Selecciona una ubicación
                                        </option>

                                    </select>

                                </div>

                                <div class="col-12">

                                    <label
                                        for="estadoMesa"
                                        class="form-label">
                                        Estado *
                                    </label>

                                    <select
                                        class="form-select"
                                        id="estadoMesa"
                                        required>
                                    </select>

                                </div>

                            </div>

                            <div class="alert alert-light border mt-4 mb-0">

                                <i class="bi bi-info-circle me-2"></i>

                                <small>
                                    Las mesas disponibles podrán
                                    seleccionarse desde el módulo
                                    de clientes.
                                </small>

                            </div>

                        </div>

                        <div class="modal-footer">

                            <button
                                type="button"
                                class="btn btn-outline-secondary"
                                data-bs-dismiss="modal">
                                Cancelar
                            </button>

                            <button
                                type="submit"
                                class="btn btn-confirmar">

                                <i class="bi bi-check-circle me-2"></i>
                                Guardar mesa

                            </button>

                        </div>

                    </form>

                </div>

            </div>

        </div>
    `;

    contenedor.appendChild(
        plantilla.firstElementChild
    );

    cargarOpcionesFormularioMesa();

    document
        .getElementById("formularioMesa")
        .addEventListener(
            "submit",
            procesarFormularioMesa
        );

    const modal = document.getElementById("modalMesa");

    modal.addEventListener("shown.bs.modal", () => {
        document.getElementById("numeroMesa").focus();
    });

    modal.addEventListener("hidden.bs.modal", () => {
        bootstrap.Modal.getInstance(modal)?.dispose();
    });
}

/**
 * Carga las ubicaciones y estados disponibles.
 */

function cargarOpcionesFormularioMesa() {
    const ubicaciones = document.getElementById(
        "ubicacionMesa"
    );

    const estados = document.getElementById(
        "estadoMesa"
    );

    UBICACIONES_MESAS.forEach(ubicacion => {
        const opcion = document.createElement("option");

        opcion.value = ubicacion;
        opcion.textContent = ubicacion;

        ubicaciones.appendChild(opcion);
    });

    Object.entries(NOMBRES_ESTADOS_MESAS)
        .forEach(([valor, nombre]) => {

            const opcion = document.createElement("option");

            opcion.value = valor;
            opcion.textContent = nombre;

            estados.appendChild(opcion);
        });
}

/**
 * Restablece los campos del formulario.
 */

function limpiarFormularioMesa() {
    const formulario = document.getElementById(
        "formularioMesa"
    );

    formulario.reset();

    formulario.classList.remove("was-validated");

    document.getElementById("idMesa").value = "";

    document.getElementById("estadoMesa").value =
        ESTADOS_MESAS.DISPONIBLE;

    const mensaje = document.getElementById(
        "mensajeFormularioMesa"
    );

    mensaje.classList.add("d-none");

    mensaje.textContent = "";
}

/**
 * Abre el formulario de registro.
 */

function abrirModalNuevaMesa() {
    limpiarFormularioMesa();

    actualizarTexto(
        "tituloModalMesa",
        "Registrar nueva mesa"
    );

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modalMesa")
    );

    modal.show();
}

/**
 * Abre el formulario de edición.
 *
 * @param {number} id
 */

function abrirModalEditarMesa(id) {
    const mesa = buscarMesaPorId(id);

    if (!mesa) {
        mostrarMensajeMesas(
            "La mesa seleccionada no existe.",
            "danger"
        );

        return;
    }

    limpiarFormularioMesa();

    actualizarTexto(
        "tituloModalMesa",
        "Editar mesa"
    );

    document.getElementById("idMesa").value =
        mesa.id;

    document.getElementById("numeroMesa").value =
        mesa.numero;

    document.getElementById("capacidadMesa").value =
        mesa.capacidad;

    document.getElementById("ubicacionMesa").value =
        mesa.ubicacion;

    document.getElementById("estadoMesa").value =
        mesa.estado;

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modalMesa")
    );

    modal.show();
}

/**
 * Recupera los datos ingresados en el formulario.
 *
 * @returns {Object}
 */

function obtenerDatosFormularioMesa() {
    return {
        numero: document.getElementById(
            "numeroMesa"
        ).value,

        capacidad: document.getElementById(
            "capacidadMesa"
        ).value,

        ubicacion: document.getElementById(
            "ubicacionMesa"
        ).value,

        estado: document.getElementById(
            "estadoMesa"
        ).value
    };
}

/**
 * Procesa el registro o actualización de una mesa.
 *
 * @param {Event} evento
 */

function procesarFormularioMesa(evento) {
    evento.preventDefault();

    const formulario = evento.currentTarget;

    const alerta = document.getElementById(
        "mensajeFormularioMesa"
    );

    alerta.classList.add("d-none");

    if (!formulario.checkValidity()) {
        formulario.classList.add("was-validated");

        alerta.textContent =
            "Completa correctamente los campos obligatorios.";

        alerta.classList.remove("d-none");

        formulario.querySelector(":invalid")?.focus();

        return;
    }

    const id = document.getElementById("idMesa").value;

    const datos = obtenerDatosFormularioMesa();

    const resultado = id
        ? actualizarMesa(Number(id), datos)
        : crearMesa(datos);

    if (!resultado.exito) {
        alerta.textContent = resultado.mensaje;

        alerta.classList.remove("d-none");

        return;
    }

    const modal = bootstrap.Modal.getInstance(
        document.getElementById("modalMesa")
    );

    modal?.hide();

    actualizarVistaMesas();

    actualizarIndicadores();

    mostrarMensajeMesas(resultado.mensaje);
}

/**
 * Configura los eventos de las acciones administrativas.
 */

function configurarAccionesMesas() {
    document
        .getElementById("btnNuevaMesa")
        .addEventListener(
            "click",
            abrirModalNuevaMesa
        );

    document
        .getElementById("tablaMesas")
        .addEventListener("click", evento => {

            const boton = evento.target.closest(
                "button[data-accion-mesa]"
            );

            if (!boton || boton.disabled) {
                return;
            }

            const id = Number(boton.dataset.id);

            const accion = boton.dataset.accionMesa;


            if (accion === "editar") {
                abrirModalEditarMesa(id);

            } else if (accion === "eliminar") {
                abrirModalEliminarMesa(id);
            }

        });
}


/* ========================================
   ELIMINACIÓN DE MESAS
======================================== */

/**
 * Construye el modal de confirmación de eliminación.
 *
 * @param {HTMLElement} contenedor
 */

function crearModalEliminarMesa(contenedor) {
    const plantilla = document.createElement("div");

    plantilla.innerHTML = `
        <div
            class="modal fade"
            id="modalEliminarMesa"
            tabindex="-1"
            aria-labelledby="tituloEliminarMesa"
            aria-hidden="true">

            <div class="modal-dialog modal-dialog-centered">

                <div class="modal-content">

                    <div class="modal-header">

                        <h2
                            class="modal-title fs-5"
                            id="tituloEliminarMesa">

                            Confirmar eliminación

                        </h2>

                        <button
                            type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Cerrar">
                        </button>

                    </div>

                    <div class="modal-body text-center">

                        <i class="bi bi-exclamation-triangle
                                  text-danger display-4"
                           aria-hidden="true"></i>

                        <h5 class="mt-3">
                            ¿Deseas eliminar esta mesa?
                        </h5>

                        <p
                            class="fw-semibold"
                            id="nombreEliminarMesa">
                        </p>

                        <p class="text-muted mb-0">
                            Esta acción es permanente y no
                            podrá deshacerse.
                        </p>

                        <input
                            type="hidden"
                            id="idEliminarMesa">

                    </div>

                    <div class="modal-footer">

                        <button
                            type="button"
                            class="btn btn-outline-secondary"
                            data-bs-dismiss="modal">

                            Cancelar

                        </button>

                        <button
                            type="button"
                            class="btn btn-danger"
                            id="btnConfirmarEliminarMesa">

                            <i class="bi bi-trash me-2"></i>
                            Eliminar mesa

                        </button>

                    </div>

                </div>

            </div>

        </div>
    `;

    contenedor.appendChild(
        plantilla.firstElementChild
    );

    document
        .getElementById("btnConfirmarEliminarMesa")
        .addEventListener(
            "click",
            confirmarEliminarMesa
        );

    const modal = document.getElementById(
        "modalEliminarMesa"
    );

    modal.addEventListener("hidden.bs.modal", () => {
        bootstrap.Modal.getInstance(modal)?.dispose();
    });

    modal.addEventListener("shown.bs.modal", () => {
        modal.querySelector(
            ".modal-footer [data-bs-dismiss]"
        ).focus();
    });
}

/**
 * Abre el modal de confirmación.
 *
 * @param {number} id
 */

function abrirModalEliminarMesa(id) {
    const mesa = buscarMesaPorId(id);

    if (!mesa) {
        mostrarMensajeMesas(
            "La mesa seleccionada no existe.",
            "danger"
        );

        return;
    }

    // Impide eliminar mesas ocupadas.

    if (mesa.estado === ESTADOS_MESAS.OCUPADA) {
        mostrarMensajeMesas(
            "No puedes eliminar una mesa ocupada.",
            "warning"
        );

        return;
    }

    // Protege el historial de pedidos.

    if (mesaTienePedidos(id)) {
        mostrarMensajeMesas(
            "La mesa tiene pedidos asociados. " +
            "Puedes dejarla fuera de servicio.",
            "warning"
        );

        return;
    }

    document.getElementById("idEliminarMesa")
        .value = mesa.id;

    document.getElementById("nombreEliminarMesa")
        .textContent =
        `Mesa ${formatearNumeroMesa(mesa.numero)} - ` +
        mesa.ubicacion;

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modalEliminarMesa")
    );

    modal.show();
}

/**
 * Ejecuta la eliminación de la mesa seleccionada.
 */

function confirmarEliminarMesa() {
    const id = Number(
        document.getElementById("idEliminarMesa").value
    );

    const resultado = eliminarMesa(id);

    const modal = bootstrap.Modal.getInstance(
        document.getElementById("modalEliminarMesa")
    );

    modal?.hide();

    if (!resultado.exito) {
        mostrarMensajeMesas(
            resultado.mensaje,
            "danger"
        );

        return;
    }

    actualizarVistaMesas();

    actualizarIndicadores();

    mostrarMensajeMesas(resultado.mensaje);
}
