
/**
 * Restaurante Siglo XXI
 * Módulo de gestión de proveedores.
 *
 * Operaciones CRUD, validación de RUT y datos comerciales.
 * Persistencia demostrativa mediante LocalStorage.
 */

"use strict";

// Categorías comerciales de proveedores.

const CATEGORIAS_PROVEEDORES = Object.freeze([
    "Carnes y pescados",
    "Frutas y verduras",
    "Abarrotes",
    "Lácteos y huevos",
    "Bebidas",
    "Panadería",
    "Limpieza e higiene",
    "Otros"
]);

/* ========================================
   VALIDACIÓN Y FORMATEO DE RUT
======================================== */

/**
 * Elimina puntos, guiones y espacios del RUT.
 *
 * @param {string} rut
 * @returns {string}
 */

function limpiarRut(rut) {
    return String(rut ?? "")
        .replace(/[.\s-]/g, "")
        .toUpperCase();
}

/**
 * Valida un RUT chileno mediante módulo 11.
 *
 * @param {string} rut
 * @returns {boolean}
 */

function validarRut(rut) {
    const rutLimpio = limpiarRut(rut);

    if (!/^[0-9]{7,8}[0-9K]$/.test(rutLimpio)) {
        return false;
    }

    const cuerpo = rutLimpio.slice(0, -1);

    const digitoVerificador = rutLimpio.slice(-1);

    if (Number(cuerpo) === 0) {
        return false;
    }

    let suma = 0;

    let multiplicador = 2;

    for (let i = cuerpo.length - 1; i >= 0; i--) {
        suma += Number(cuerpo[i]) * multiplicador;

        multiplicador++;

        if (multiplicador > 7) {
            multiplicador = 2;
        }
    }

    const resultado = 11 - (suma % 11);

    let digitoCalculado;

    if (resultado === 11) {
        digitoCalculado = "0";

    } else if (resultado === 10) {
        digitoCalculado = "K";

    } else {
        digitoCalculado = String(resultado);
    }

    return digitoVerificador === digitoCalculado;
}

/**
 * Aplica el formato estándar chileno al RUT.
 *
 * @param {string} rut
 * @returns {string}
 */

function formatearRut(rut) {
    const rutLimpio = limpiarRut(rut);

    if (!/^[0-9]{7,8}[0-9K]$/.test(rutLimpio)) {
        return rutLimpio;
    }

    const cuerpo = rutLimpio.slice(0, -1);

    const digito = rutLimpio.slice(-1);

    const cuerpoFormateado = cuerpo.replace(
        /\B(?=(\d{3})+(?!\d))/g,
        "."
    );

    return `${cuerpoFormateado}-${digito}`;
}

/* ========================================
   CONSULTA DE PROVEEDORES
======================================== */

/**
 * Obtiene todos los proveedores registrados.
 *
 * @returns {Array}
 */

function listarProveedores() {
    return obtenerDatos(STORAGE_KEYS.PROVEEDORES);
}

/**
 * Busca un proveedor por su identificador.
 *
 * @param {number} id
 * @returns {Object|null}
 */

function buscarProveedorPorId(id) {
    return listarProveedores().find(
        proveedor => proveedor.id === Number(id)
    ) || null;
}

/**
 * Obtiene los proveedores activos.
 *
 * @returns {Array}
 */

function obtenerProveedoresActivos() {
    return listarProveedores()
        .filter(proveedor => proveedor.activo)
        .sort((a, b) =>
            a.razonSocial.localeCompare(
                b.razonSocial,
                "es-CL"
            )
        );
}

/**
 * Filtra los proveedores registrados.
 *
 * @param {string} busqueda
 * @param {string} categoria
 * @param {string} estado
 * @returns {Array}
 */

function filtrarProveedores(
    busqueda = "",
    categoria = "",
    estado = ""
) {
    const termino = busqueda.trim().toLowerCase();

    const terminoRut = limpiarRut(busqueda);

    return listarProveedores().filter(proveedor => {

        const coincideBusqueda =
            termino === "" ||

            proveedor.razonSocial
                .toLowerCase()
                .includes(termino) ||

            proveedor.contacto
                .toLowerCase()
                .includes(termino) ||

            (
                terminoRut !== "" &&
                limpiarRut(proveedor.rut)
                    .includes(terminoRut)
            );

        const coincideCategoria =
            categoria === "" ||
            proveedor.categoria === categoria;

        const coincideEstado =
            estado === "" ||
            proveedor.activo === (estado === "activo");

        return coincideBusqueda &&
            coincideCategoria &&
            coincideEstado;

    }).sort((a, b) =>
        a.razonSocial.localeCompare(
            b.razonSocial,
            "es-CL"
        )
    );
}

/**
 * Comprueba si un RUT ya está registrado.
 *
 * @param {string} rut
 * @param {number|null} idExcluir
 * @returns {boolean}
 */

function existeProveedor(rut, idExcluir = null) {
    const rutNormalizado = limpiarRut(rut);

    return listarProveedores().some(proveedor =>
        limpiarRut(proveedor.rut) === rutNormalizado &&
        proveedor.id !== idExcluir
    );
}

/**
 * Calcula los indicadores generales.
 *
 * @returns {Object}
 */

function obtenerIndicadoresProveedores() {
    const proveedores = listarProveedores();

    return {
        total: proveedores.length,

        activos: proveedores.filter(
            proveedor => proveedor.activo
        ).length,

        inactivos: proveedores.filter(
            proveedor => !proveedor.activo
        ).length
    };
}

/* ========================================
   VALIDACIONES COMERCIALES
======================================== */

/**
 * Valida los datos ingresados del proveedor.
 *
 * @param {Object} datos
 * @param {number|null} id
 * @returns {Array<string>}
 */

function validarDatosProveedor(datos, id = null) {
    const errores = [];

    const rut = limpiarRut(datos.rut);

    const razonSocial = String(
        datos.razonSocial ?? ""
    ).trim();

    const contacto = String(
        datos.contacto ?? ""
    ).trim();

    const telefono = String(
        datos.telefono ?? ""
    ).trim();

    const correo = String(
        datos.correo ?? ""
    ).trim();

    const direccion = String(
        datos.direccion ?? ""
    ).trim();

    if (!validarRut(rut)) {
        errores.push(
            "Debes ingresar un RUT chileno válido."
        );

    } else if (existeProveedor(rut, id)) {
        errores.push(
            "Ya existe un proveedor con ese RUT."
        );
    }

    if (
        razonSocial.length < 3 ||
        razonSocial.length > 120
    ) {
        errores.push(
            "La razón social debe contener entre 3 y 120 caracteres."
        );
    }

    if (
        !CATEGORIAS_PROVEEDORES.includes(datos.categoria)
    ) {
        errores.push(
            "Debes seleccionar una categoría válida."
        );
    }

    if (
        contacto.length < 3 ||
        contacto.length > 100
    ) {
        errores.push(
            "El nombre del contacto debe contener entre 3 y 100 caracteres."
        );
    }

    const telefonoLimpio = telefono.replace(
        /[\s()-]/g,
        ""
    );

    if (
        !/^(?:\+56)?[2-9]\d{8}$/.test(telefonoLimpio)
    ) {
        errores.push(
            "Debes ingresar un teléfono chileno válido."
        );
    }

    if (
        correo.length > 150 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
    ) {
        errores.push(
            "Debes ingresar un correo electrónico válido."
        );
    }

    if (
        direccion.length < 5 ||
        direccion.length > 200
    ) {
        errores.push(
            "La dirección debe contener entre 5 y 200 caracteres."
        );
    }

    if (typeof datos.activo !== "boolean") {
        errores.push(
            "Debes seleccionar un estado válido."
        );
    }

    return errores;
}

/**
 * Normaliza los datos antes de almacenarlos.
 *
 * @param {Object} datos
 * @returns {Object}
 */

function normalizarDatosProveedor(datos) {
    return {
        rut: formatearRut(datos.rut),

        razonSocial: datos.razonSocial.trim(),

        categoria: datos.categoria,

        contacto: datos.contacto.trim(),

        telefono: datos.telefono.trim(),

        correo: datos.correo.trim().toLowerCase(),

        direccion: datos.direccion.trim(),

        activo: datos.activo
    };
}

/**
 * Genera un identificador persistente.
 *
 * @param {Array} proveedores
 * @returns {number}
 */

function generarIdProveedor(proveedores) {
    const clave = "sigloXXI_ultimoIdProveedor";

    const ultimoId = Number(
        obtenerDatos(clave, 0)
    );

    const maximoActual = proveedores.reduce(
        (maximo, proveedor) =>
            Math.max(maximo, proveedor.id),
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
 * Comprueba si existen órdenes de compra asociadas.
 *
 * @param {number} id
 * @returns {boolean}
 */

function proveedorTieneCompras(id) {
    const compras = obtenerDatos(
        STORAGE_KEYS.COMPRAS
    );

    return compras.some(compra =>
        Number(compra.proveedorId) === Number(id)
    );
}

/* ========================================
   OPERACIONES CRUD
======================================== */

/**
 * Registra un nuevo proveedor.
 *
 * @param {Object} datos
 * @returns {Object}
 */

function crearProveedor(datos) {
    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para registrar proveedores."
        };
    }

    const errores = validarDatosProveedor(datos);

    if (errores.length > 0) {
        return {
            exito: false,
            mensaje: errores.join(" ")
        };
    }

    const proveedores = listarProveedores();

    let id;

    try {
        id = generarIdProveedor(proveedores);

    } catch (error) {
        return {
            exito: false,
            mensaje: error.message
        };
    }

    const nuevoProveedor = {
        id,

        ...normalizarDatosProveedor(datos),

        fechaCreacion: new Date().toISOString()
    };

    proveedores.push(nuevoProveedor);

    if (
        !guardarDatos(
            STORAGE_KEYS.PROVEEDORES,
            proveedores
        )
    ) {
        return {
            exito: false,
            mensaje: "No fue posible guardar el proveedor."
        };
    }

    return {
        exito: true,
        mensaje: "Proveedor registrado correctamente."
    };
}

/**
 * Actualiza un proveedor existente.
 *
 * @param {number} id
 * @param {Object} datos
 * @returns {Object}
 */

function actualizarProveedor(id, datos) {
    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para modificar proveedores."
        };
    }

    id = Number(id);

    const proveedores = listarProveedores();

    const indice = proveedores.findIndex(
        proveedor => proveedor.id === id
    );

    if (indice === -1) {
        return {
            exito: false,
            mensaje: "El proveedor no existe."
        };
    }

    const errores = validarDatosProveedor(datos, id);

    if (errores.length > 0) {
        return {
            exito: false,
            mensaje: errores.join(" ")
        };
    }

    const proveedorActual = proveedores[indice];

    // Protege la identidad tributaria del proveedor
    // cuando existen órdenes de compra asociadas.

    if (
        proveedorTieneCompras(id) &&
        limpiarRut(datos.rut) !==
        limpiarRut(proveedorActual.rut)
    ) {
        return {
            exito: false,
            mensaje:
                "No puedes modificar el RUT de un proveedor " +
                "con órdenes de compra asociadas."
        };
    }

    proveedores[indice] = {
        ...proveedorActual,

        ...normalizarDatosProveedor(datos),

        fechaModificacion: new Date().toISOString()
    };

    if (
        !guardarDatos(
            STORAGE_KEYS.PROVEEDORES,
            proveedores
        )
    ) {
        return {
            exito: false,
            mensaje: "No fue posible actualizar el proveedor."
        };
    }

    return {
        exito: true,
        mensaje: "Proveedor actualizado correctamente."
    };
}

/**
 * Elimina un proveedor registrado.
 *
 * @param {number} id
 * @returns {Object}
 */

function eliminarProveedor(id) {
    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para eliminar proveedores."
        };
    }

    id = Number(id);

    const proveedor = buscarProveedorPorId(id);

    if (!proveedor) {
        return {
            exito: false,
            mensaje: "El proveedor no existe."
        };
    }

    if (proveedorTieneCompras(id)) {
        return {
            exito: false,
            mensaje:
                "El proveedor tiene órdenes de compra asociadas. " +
                "Puedes cambiar su estado a inactivo."
        };
    }

    const proveedoresActualizados =
        listarProveedores().filter(
            registro => registro.id !== id
        );

    if (
        !guardarDatos(
            STORAGE_KEYS.PROVEEDORES,
            proveedoresActualizados
        )
    ) {
        return {
            exito: false,
            mensaje: "No fue posible eliminar el proveedor."
        };
    }

    return {
        exito: true,
        mensaje: "Proveedor eliminado correctamente."
    };
}


/* ========================================
   INTERFAZ GRÁFICA DE PROVEEDORES
======================================== */

/**
 * Construye la interfaz del mantenedor de proveedores.
 *
 * @param {HTMLElement} contenedor
 */

function mostrarModuloProveedores(contenedor) {
    contenedor.innerHTML = `
        <section class="content-card">

            <div class="d-flex flex-wrap justify-content-between
                        align-items-center gap-3 mb-4">

                <div>

                    <h2 class="section-title mb-2">
                        Gestión de proveedores
                    </h2>

                    <p class="text-muted mb-0">
                        Administra los proveedores y contactos
                        comerciales del restaurante.
                    </p>

                </div>

                <button
                    type="button"
                    class="btn btn-principal px-4"
                    id="btnNuevoProveedor">

                    <i class="bi bi-plus-circle me-2"></i>
                    Nuevo proveedor

                </button>

            </div>

            <div
                id="mensajeProveedores"
                class="alert d-none"
                role="alert">
            </div>

            <!-- Indicadores generales -->

            <div class="row g-3 mb-4">

                <div class="col-12 col-md-4">

                    <div class="indicador-modulo">

                        <i class="bi bi-truck text-secondary"></i>

                        <span>Total proveedores</span>

                        <strong
                            id="indicadorTotalProveedores">0</strong>

                    </div>

                </div>

                <div class="col-6 col-md-4">

                    <div class="indicador-modulo">

                        <i class="bi bi-check-circle text-success"></i>

                        <span>Activos</span>

                        <strong
                            class="text-success"
                            id="indicadorProveedoresActivos">0</strong>

                    </div>

                </div>

                <div class="col-6 col-md-4">

                    <div class="indicador-modulo">

                        <i class="bi bi-x-circle text-secondary"></i>

                        <span>Inactivos</span>

                        <strong
                            class="text-secondary"
                            id="indicadorProveedoresInactivos">0</strong>

                    </div>

                </div>

            </div>

            <!-- Filtros de búsqueda -->

            <div class="row g-3 mb-4">

                <div class="col-12 col-md-6">

                    <label
                        for="buscarProveedor"
                        class="form-label">

                        Buscar proveedor

                    </label>

                    <div class="input-group">

                        <span class="input-group-text">

                            <i class="bi bi-search"></i>

                        </span>

                        <input
                            type="search"
                            class="form-control"
                            id="buscarProveedor"
                            placeholder="Buscar por razón social, RUT o contacto">

                    </div>

                </div>

                <div class="col-12 col-md-3">

                    <label
                        for="filtroCategoriaProveedor"
                        class="form-label">

                        Categoría

                    </label>

                    <select
                        class="form-select"
                        id="filtroCategoriaProveedor">

                        <option value="">
                            Todas las categorías
                        </option>

                    </select>

                </div>

                <div class="col-12 col-md-3">

                    <label
                        for="filtroEstadoProveedor"
                        class="form-label">

                        Estado

                    </label>

                    <select
                        class="form-select"
                        id="filtroEstadoProveedor">

                        <option value="">
                            Todos los estados
                        </option>

                        <option value="activo">
                            Activo
                        </option>

                        <option value="inactivo">
                            Inactivo
                        </option>

                    </select>

                </div>

            </div>

            <!-- Listado de proveedores -->

            <div class="table-responsive">

                <table class="table table-hover align-middle">

                    <caption class="visually-hidden">
                        Listado de proveedores registrados
                    </caption>

                    <thead>

                        <tr>

                            <th scope="col">ID</th>

                            <th scope="col">Proveedor</th>

                            <th scope="col">Categoría</th>

                            <th scope="col">Contacto</th>

                            <th scope="col">Estado</th>

                            <th scope="col">Acciones</th>

                        </tr>

                    </thead>

                    <tbody id="tablaProveedores"></tbody>

                </table>

            </div>

            <div
                class="text-muted small"
                id="contadorProveedores"
                aria-live="polite">
            </div>

        </section>
    `;

    crearModalProveedor(contenedor);

    crearModalEliminarProveedor(contenedor);

    cargarCategoriasProveedores();

    configurarFiltrosProveedores();

    configurarAccionesProveedores();

    actualizarVistaProveedores();
}

/**
 * Carga las categorías en el filtro.
 */

function cargarCategoriasProveedores() {
    const selector = document.getElementById(
        "filtroCategoriaProveedor"
    );

    CATEGORIAS_PROVEEDORES.forEach(categoria => {

        const opcion = document.createElement("option");

        opcion.value = categoria;

        opcion.textContent = categoria;

        selector.appendChild(opcion);
    });
}

/**
 * Actualiza los indicadores generales.
 */

function actualizarIndicadoresProveedores() {
    const indicadores =
        obtenerIndicadoresProveedores();

    actualizarTexto(
        "indicadorTotalProveedores",
        indicadores.total
    );

    actualizarTexto(
        "indicadorProveedoresActivos",
        indicadores.activos
    );

    actualizarTexto(
        "indicadorProveedoresInactivos",
        indicadores.inactivos
    );
}

/**
 * Obtiene los proveedores según los filtros.
 *
 * @returns {Array}
 */

function obtenerProveedoresFiltrados() {
    return filtrarProveedores(

        document.getElementById(
            "buscarProveedor"
        ).value,

        document.getElementById(
            "filtroCategoriaProveedor"
        ).value,

        document.getElementById(
            "filtroEstadoProveedor"
        ).value

    );
}

/**
 * Construye una celda de texto.
 *
 * @param {string|number} contenido
 * @returns {HTMLTableCellElement}
 */

function crearCeldaProveedor(contenido) {
    const celda = document.createElement("td");

    celda.textContent = contenido;

    return celda;
}

/**
 * Construye la celda de identificación comercial.
 *
 * @param {Object} proveedor
 * @returns {HTMLTableCellElement}
 */

function crearCeldaNombreProveedor(proveedor) {
    const celda = document.createElement("td");

    const nombre = document.createElement("div");

    nombre.className = "fw-semibold";

    nombre.textContent = proveedor.razonSocial;

    const rut = document.createElement("div");

    rut.className = "small text-muted";

    rut.textContent = `RUT: ${proveedor.rut}`;

    celda.append(nombre, rut);

    return celda;
}

/**
 * Construye la celda de contacto comercial.
 *
 * @param {Object} proveedor
 * @returns {HTMLTableCellElement}
 */

function crearCeldaContactoProveedor(proveedor) {
    const celda = document.createElement("td");

    const contacto = document.createElement("div");

    contacto.className = "fw-semibold";

    contacto.textContent = proveedor.contacto;

    const telefono = document.createElement("div");

    telefono.className = "small text-muted";

    telefono.textContent = proveedor.telefono;

    const correo = document.createElement("div");

    correo.className = "small text-muted text-break";

    correo.textContent = proveedor.correo;

    celda.append(contacto, telefono, correo);

    return celda;
}

/**
 * Construye el indicador de estado.
 *
 * @param {boolean} activo
 * @returns {HTMLElement}
 */

function crearIndicadorEstadoProveedor(activo) {
    const indicador = document.createElement("span");

    indicador.className = activo
        ? "badge text-bg-success"
        : "badge text-bg-secondary";

    indicador.textContent = activo
        ? "Activo"
        : "Inactivo";

    return indicador;
}

/**
 * Construye los botones de acciones administrativas.
 *
 * @param {Object} proveedor
 * @returns {HTMLTableCellElement}
 */

function crearAccionesProveedor(proveedor) {
    const celda = document.createElement("td");

    const acciones = document.createElement("div");

    acciones.className = "table-actions";

    const opciones = [
        {
            accion: "editar",
            etiqueta: "Editar proveedor",
            icono: "bi-pencil-square",
            estilo: "btn-outline-primary"
        },
        {
            accion: "eliminar",
            etiqueta: "Eliminar proveedor",
            icono: "bi-trash",
            estilo: "btn-outline-danger"
        }
    ];

    opciones.forEach(opcion => {

        const boton = document.createElement("button");

        boton.type = "button";

        boton.className =
            `btn btn-sm ${opcion.estilo}`;

        boton.dataset.id = String(proveedor.id);

        boton.dataset.accionProveedor = opcion.accion;

        const etiqueta =
            `${opcion.etiqueta}: ${proveedor.razonSocial}`;

        boton.title = etiqueta;

        boton.setAttribute(
            "aria-label",
            etiqueta
        );

        const icono = document.createElement("i");

        icono.className = `bi ${opcion.icono}`;

        icono.setAttribute("aria-hidden", "true");

        boton.appendChild(icono);

        acciones.appendChild(boton);
    });

    celda.appendChild(acciones);

    return celda;
}

/**
 * Construye una fila del listado de proveedores.
 *
 * @param {Object} proveedor
 * @returns {HTMLTableRowElement}
 */

function crearFilaProveedor(proveedor) {
    const fila = document.createElement("tr");

    fila.append(

        crearCeldaProveedor(proveedor.id),

        crearCeldaNombreProveedor(proveedor),

        crearCeldaProveedor(proveedor.categoria),

        crearCeldaContactoProveedor(proveedor)

    );

    const celdaEstado = document.createElement("td");

    celdaEstado.appendChild(
        crearIndicadorEstadoProveedor(proveedor.activo)
    );

    fila.append(

        celdaEstado,

        crearAccionesProveedor(proveedor)

    );

    return fila;
}

/**
 * Actualiza el listado administrativo.
 *
 * @param {Array} proveedores
 */

function renderizarTablaProveedores(proveedores) {
    const tabla = document.getElementById(
        "tablaProveedores"
    );

    tabla.replaceChildren();

    if (proveedores.length === 0) {

        const fila = document.createElement("tr");

        const celda = document.createElement("td");

        celda.colSpan = 6;

        celda.className =
            "text-center text-muted py-4";

        celda.textContent =
            listarProveedores().length === 0

                ? "Todavía no existen proveedores registrados."

                : "No se encontraron proveedores con los filtros seleccionados.";

        fila.appendChild(celda);

        tabla.appendChild(fila);

    } else {

        const fragmento =
            document.createDocumentFragment();

        proveedores.forEach(proveedor => {

            fragmento.appendChild(
                crearFilaProveedor(proveedor)
            );

        });

        tabla.appendChild(fragmento);
    }

    document.getElementById("contadorProveedores")
        .textContent =
        `Mostrando ${proveedores.length} de ` +
        `${listarProveedores().length} proveedores registrados.`;
}

/**
 * Actualiza los indicadores y el listado.
 */

function actualizarVistaProveedores() {
    const proveedores =
        obtenerProveedoresFiltrados();

    actualizarIndicadoresProveedores();

    renderizarTablaProveedores(proveedores);
}

/**
 * Configura los eventos de búsqueda y filtrado.
 */

function configurarFiltrosProveedores() {
    document
        .getElementById("buscarProveedor")
        .addEventListener(
            "input",
            actualizarVistaProveedores
        );

    document
        .getElementById("filtroCategoriaProveedor")
        .addEventListener(
            "change",
            actualizarVistaProveedores
        );

    document
        .getElementById("filtroEstadoProveedor")
        .addEventListener(
            "change",
            actualizarVistaProveedores
        );
}

/**
 * Presenta mensajes de confirmación o error.
 *
 * @param {string} mensaje
 * @param {string} tipo
 */

function mostrarMensajeProveedores(
    mensaje,
    tipo = "success"
) {
    const alerta = document.getElementById(
        "mensajeProveedores"
    );

    if (!alerta) {
        return;
    }

    alerta.className = `alert alert-${tipo}`;

    alerta.textContent = mensaje;
}


/* ========================================
   FORMULARIO DE PROVEEDORES
======================================== */

/**
 * Construye el formulario de registro y edición.
 *
 * @param {HTMLElement} contenedor
 */

function crearModalProveedor(contenedor) {
    const plantilla = document.createElement("div");

    plantilla.innerHTML = `
        <div
            class="modal fade"
            id="modalProveedor"
            tabindex="-1"
            aria-labelledby="tituloModalProveedor"
            aria-hidden="true">

            <div class="modal-dialog modal-lg
                        modal-dialog-centered
                        modal-dialog-scrollable">

                <div class="modal-content">

                    <div class="modal-header">

                        <h2
                            class="modal-title fs-5"
                            id="tituloModalProveedor">

                            Nuevo proveedor

                        </h2>

                        <button
                            type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Cerrar">
                        </button>

                    </div>

                    <form id="formularioProveedor" novalidate>

                        <div class="modal-body">

                            <input
                                type="hidden"
                                id="idProveedor">

                            <div
                                id="mensajeFormularioProveedor"
                                class="alert alert-danger d-none"
                                role="alert">
                            </div>

                            <p class="text-muted small">
                                Los campos marcados con (*) son obligatorios.
                            </p>

                            <div class="row g-3">

                                <div class="col-md-4">

                                    <label
                                        for="rutProveedor"
                                        class="form-label">

                                        RUT *

                                    </label>

                                    <input
                                        type="text"
                                        class="form-control"
                                        id="rutProveedor"
                                        placeholder="12.345.678-5"
                                        maxlength="12"
                                        aria-describedby="ayudaRutProveedor"
                                        required>

                                    <div
                                        id="ayudaRutProveedor"
                                        class="form-text"
                                        aria-live="polite">

                                        Ingresa el RUT con su dígito verificador.

                                    </div>

                                </div>

                                <div class="col-md-8">

                                    <label
                                        for="razonSocialProveedor"
                                        class="form-label">

                                        Razón social *

                                    </label>

                                    <input
                                        type="text"
                                        class="form-control"
                                        id="razonSocialProveedor"
                                        minlength="3"
                                        maxlength="120"
                                        placeholder="Nombre de la empresa"
                                        required>

                                </div>

                                <div class="col-md-6">

                                    <label
                                        for="categoriaProveedor"
                                        class="form-label">

                                        Categoría *

                                    </label>

                                    <select
                                        class="form-select"
                                        id="categoriaProveedor"
                                        required>

                                        <option value="">
                                            Selecciona una categoría
                                        </option>

                                    </select>

                                </div>

                                <div class="col-md-6">

                                    <label
                                        for="contactoProveedor"
                                        class="form-label">

                                        Nombre del contacto *

                                    </label>

                                    <input
                                        type="text"
                                        class="form-control"
                                        id="contactoProveedor"
                                        minlength="3"
                                        maxlength="100"
                                        placeholder="Nombre del representante"
                                        required>

                                </div>

                                <div class="col-md-6">

                                    <label
                                        for="telefonoProveedor"
                                        class="form-label">

                                        Teléfono *

                                    </label>

                                    <input
                                        type="tel"
                                        class="form-control"
                                        id="telefonoProveedor"
                                        placeholder="+56 9 1234 5678"
                                        maxlength="20"
                                        required>

                                </div>

                                <div class="col-md-6">

                                    <label
                                        for="correoProveedor"
                                        class="form-label">

                                        Correo electrónico *

                                    </label>

                                    <input
                                        type="email"
                                        class="form-control"
                                        id="correoProveedor"
                                        placeholder="ventas@empresa.example"
                                        maxlength="150"
                                        required>

                                </div>

                                <div class="col-12">

                                    <label
                                        for="direccionProveedor"
                                        class="form-label">

                                        Dirección comercial *

                                    </label>

                                    <input
                                        type="text"
                                        class="form-control"
                                        id="direccionProveedor"
                                        minlength="5"
                                        maxlength="200"
                                        placeholder="Calle, número y comuna"
                                        required>

                                </div>

                                <div class="col-md-6">

                                    <label
                                        for="estadoProveedor"
                                        class="form-label">

                                        Estado *

                                    </label>

                                    <select
                                        class="form-select"
                                        id="estadoProveedor"
                                        required>

                                        <option value="activo">
                                            Activo
                                        </option>

                                        <option value="inactivo">
                                            Inactivo
                                        </option>

                                    </select>

                                </div>

                                <div class="col-12">

                                    <div class="alert alert-light
                                                border mb-0 small">

                                        <i class="bi bi-info-circle me-2"></i>

                                        Los proveedores activos estarán
                                        disponibles para futuras órdenes
                                        de compra.

                                    </div>

                                </div>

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
                                Guardar proveedor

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

    cargarCategoriasFormularioProveedor();

    document
        .getElementById("formularioProveedor")
        .addEventListener(
            "submit",
            procesarFormularioProveedor
        );

    const campoRut = document.getElementById(
        "rutProveedor"
    );

    campoRut.addEventListener("input", () => {

        campoRut.classList.remove(
            "is-valid",
            "is-invalid"
        );

        campoRut.setCustomValidity("");

        const ayuda = document.getElementById(
            "ayudaRutProveedor"
        );

        ayuda.className = "form-text";

        ayuda.textContent =
            "Ingresa el RUT con su dígito verificador.";
    });

    campoRut.addEventListener(
        "blur",
        validarRutFormularioProveedor
    );

    const modal = document.getElementById(
        "modalProveedor"
    );

    modal.addEventListener("shown.bs.modal", () => {

        document.getElementById(
            campoRut.readOnly
                ? "razonSocialProveedor"
                : "rutProveedor"
        ).focus();
    });

    modal.addEventListener("hidden.bs.modal", () => {

        bootstrap.Modal.getInstance(modal)?.dispose();

    });
}

/**
 * Carga las categorías del formulario.
 */

function cargarCategoriasFormularioProveedor() {
    const selector = document.getElementById(
        "categoriaProveedor"
    );

    CATEGORIAS_PROVEEDORES.forEach(categoria => {

        const opcion = document.createElement("option");

        opcion.value = categoria;

        opcion.textContent = categoria;

        selector.appendChild(opcion);
    });
}

/**
 * Valida y formatea el RUT ingresado.
 *
 * @returns {boolean}
 */

function validarRutFormularioProveedor() {
    const campo = document.getElementById(
        "rutProveedor"
    );

    const ayuda = document.getElementById(
        "ayudaRutProveedor"
    );

    const id = Number(
        document.getElementById("idProveedor").value
    ) || null;

    campo.classList.remove(
        "is-valid",
        "is-invalid"
    );

    let mensaje = "";

    if (!validarRut(campo.value)) {

        mensaje = "El RUT ingresado no es válido.";

    } else if (existeProveedor(campo.value, id)) {

        mensaje = "Este RUT ya se encuentra registrado.";
    }

    if (mensaje !== "") {

        campo.classList.add("is-invalid");

        campo.setCustomValidity(mensaje);

        ayuda.className = "form-text text-danger";

        ayuda.textContent = mensaje;

        return false;
    }

    campo.value = formatearRut(campo.value);

    campo.classList.add("is-valid");

    campo.setCustomValidity("");

    ayuda.className = "form-text text-success";

    ayuda.textContent = "RUT válido y disponible.";

    return true;
}

/**
 * Restablece el formulario.
 */

function limpiarFormularioProveedor() {
    const formulario = document.getElementById(
        "formularioProveedor"
    );

    formulario.reset();

    formulario.classList.remove("was-validated");

    document.getElementById("idProveedor").value = "";

    const campoRut = document.getElementById(
        "rutProveedor"
    );

    campoRut.readOnly = false;

    campoRut.setCustomValidity("");

    campoRut.classList.remove(
        "is-valid",
        "is-invalid"
    );

    const ayuda = document.getElementById(
        "ayudaRutProveedor"
    );

    ayuda.className = "form-text";

    ayuda.textContent =
        "Ingresa el RUT con su dígito verificador.";

    const alerta = document.getElementById(
        "mensajeFormularioProveedor"
    );

    alerta.classList.add("d-none");

    alerta.textContent = "";

    document.getElementById(
        "estadoProveedor"
    ).value = "activo";
}

/**
 * Abre el formulario de registro.
 */

function abrirModalNuevoProveedor() {
    limpiarFormularioProveedor();

    actualizarTexto(
        "tituloModalProveedor",
        "Nuevo proveedor"
    );

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modalProveedor")
    ).show();
}

/**
 * Abre el formulario de edición.
 *
 * @param {number} id
 */

function abrirModalEditarProveedor(id) {
    const proveedor = buscarProveedorPorId(id);

    if (!proveedor) {

        mostrarMensajeProveedores(
            "El proveedor seleccionado no existe.",
            "danger"
        );

        return;
    }

    limpiarFormularioProveedor();

    actualizarTexto(
        "tituloModalProveedor",
        "Editar proveedor"
    );

    document.getElementById(
        "idProveedor"
    ).value = proveedor.id;

    document.getElementById(
        "rutProveedor"
    ).value = proveedor.rut;

    document.getElementById(
        "razonSocialProveedor"
    ).value = proveedor.razonSocial;

    document.getElementById(
        "categoriaProveedor"
    ).value = proveedor.categoria;

    document.getElementById(
        "contactoProveedor"
    ).value = proveedor.contacto;

    document.getElementById(
        "telefonoProveedor"
    ).value = proveedor.telefono;

    document.getElementById(
        "correoProveedor"
    ).value = proveedor.correo;

    document.getElementById(
        "direccionProveedor"
    ).value = proveedor.direccion;

    document.getElementById(
        "estadoProveedor"
    ).value = proveedor.activo
            ? "activo"
            : "inactivo";

    validarRutFormularioProveedor();

    if (proveedorTieneCompras(id)) {

        document.getElementById(
            "rutProveedor"
        ).readOnly = true;

        document.getElementById(
            "ayudaRutProveedor"
        ).textContent =
            "El RUT está protegido por órdenes de compra asociadas.";
    }

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modalProveedor")
    ).show();
}

/**
 * Recupera los datos ingresados.
 *
 * @returns {Object}
 */

function obtenerDatosFormularioProveedor() {
    return {

        rut: document.getElementById(
            "rutProveedor"
        ).value,

        razonSocial: document.getElementById(
            "razonSocialProveedor"
        ).value,

        categoria: document.getElementById(
            "categoriaProveedor"
        ).value,

        contacto: document.getElementById(
            "contactoProveedor"
        ).value,

        telefono: document.getElementById(
            "telefonoProveedor"
        ).value,

        correo: document.getElementById(
            "correoProveedor"
        ).value,

        direccion: document.getElementById(
            "direccionProveedor"
        ).value,

        activo: document.getElementById(
            "estadoProveedor"
        ).value === "activo"
    };
}

/**
 * Procesa el registro o modificación.
 *
 * @param {Event} evento
 */

function procesarFormularioProveedor(evento) {
    evento.preventDefault();

    const formulario = evento.currentTarget;

    const alerta = document.getElementById(
        "mensajeFormularioProveedor"
    );

    alerta.classList.add("d-none");

    const rutValido =
        validarRutFormularioProveedor();

    formulario.classList.add("was-validated");

    if (!formulario.checkValidity() || !rutValido) {

        alerta.textContent =
            "Revisa los campos obligatorios y los datos ingresados.";

        alerta.classList.remove("d-none");

        return;
    }

    const id = Number(
        document.getElementById("idProveedor").value
    );

    const datos =
        obtenerDatosFormularioProveedor();

    const resultado = id

        ? actualizarProveedor(id, datos)

        : crearProveedor(datos);

    if (!resultado.exito) {

        alerta.textContent = resultado.mensaje;

        alerta.classList.remove("d-none");

        return;
    }

    bootstrap.Modal.getInstance(
        document.getElementById("modalProveedor")
    )?.hide();

    actualizarVistaProveedores();

    mostrarMensajeProveedores(resultado.mensaje);
}

/**
 * Configura las acciones administrativas.
 */

function configurarAccionesProveedores() {
    document
        .getElementById("btnNuevoProveedor")
        .addEventListener(
            "click",
            abrirModalNuevoProveedor
        );

    document
        .getElementById("tablaProveedores")
        .addEventListener("click", evento => {

            const boton = evento.target.closest(
                "button[data-accion-proveedor]"
            );

            if (!boton || boton.disabled) {
                return;
            }

            const id = Number(boton.dataset.id);

            const accion =
                boton.dataset.accionProveedor;


            if (accion === "editar") {

                abrirModalEditarProveedor(id);

            } else if (accion === "eliminar") {

                abrirModalEliminarProveedor(id);

            }

        });
}


/* ========================================
   ELIMINACIÓN DE PROVEEDORES
======================================== */

/**
 * Construye el modal de confirmación de eliminación.
 *
 * @param {HTMLElement} contenedor
 */

function crearModalEliminarProveedor(contenedor) {
    const plantilla = document.createElement("div");

    plantilla.innerHTML = `
        <div
            class="modal fade"
            id="modalEliminarProveedor"
            tabindex="-1"
            aria-labelledby="tituloEliminarProveedor"
            aria-hidden="true">

            <div class="modal-dialog modal-dialog-centered">

                <div class="modal-content">

                    <div class="modal-header">

                        <h2
                            class="modal-title fs-5"
                            id="tituloEliminarProveedor">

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

                        <i
                            class="bi bi-exclamation-triangle
                                   text-danger display-4"
                            aria-hidden="true">
                        </i>

                        <h5 class="mt-3">
                            ¿Deseas eliminar este proveedor?
                        </h5>

                        <p
                            class="fw-semibold mb-1"
                            id="nombreEliminarProveedor">
                        </p>

                        <p
                            class="text-muted small"
                            id="rutEliminarProveedor">
                        </p>

                        <p class="text-muted mb-0">
                            Esta acción es permanente y no
                            podrá deshacerse.
                        </p>

                        <input
                            type="hidden"
                            id="idEliminarProveedor">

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
                            id="btnConfirmarEliminarProveedor">

                            <i class="bi bi-trash me-2"></i>
                            Eliminar proveedor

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
        .getElementById("btnConfirmarEliminarProveedor")
        .addEventListener(
            "click",
            confirmarEliminarProveedor
        );

    const modal = document.getElementById(
        "modalEliminarProveedor"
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

function abrirModalEliminarProveedor(id) {
    const proveedor = buscarProveedorPorId(id);

    if (!proveedor) {

        mostrarMensajeProveedores(
            "El proveedor seleccionado no existe.",
            "danger"
        );

        return;
    }

    // Protege el historial de órdenes de compra.

    if (proveedorTieneCompras(id)) {

        mostrarMensajeProveedores(
            "El proveedor tiene órdenes de compra asociadas. " +
            "Puedes cambiar su estado a inactivo.",
            "warning"
        );

        return;
    }

    document.getElementById(
        "idEliminarProveedor"
    ).value = proveedor.id;

    document.getElementById(
        "nombreEliminarProveedor"
    ).textContent = proveedor.razonSocial;

    document.getElementById(
        "rutEliminarProveedor"
    ).textContent = `RUT: ${proveedor.rut}`;

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modalEliminarProveedor")
    ).show();
}

/**
 * Ejecuta la eliminación del proveedor seleccionado.
 */

function confirmarEliminarProveedor() {
    const id = Number(
        document.getElementById(
            "idEliminarProveedor"
        ).value
    );

    const resultado = eliminarProveedor(id);

    const modal = bootstrap.Modal.getInstance(
        document.getElementById("modalEliminarProveedor")
    );

    modal?.hide();

    if (!resultado.exito) {

        mostrarMensajeProveedores(
            resultado.mensaje,
            "danger"
        );

        return;
    }

    actualizarVistaProveedores();

    mostrarMensajeProveedores(resultado.mensaje);
}
