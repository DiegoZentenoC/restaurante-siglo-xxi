
/**
 * Restaurante Siglo XXI
 * Módulo de gestión de usuarios.
 *
 * Operaciones CRUD, validación de datos y reglas de negocio.
 * Persistencia demostrativa mediante LocalStorage.
 */

"use strict";

// Etiquetas de los perfiles del sistema.

const NOMBRES_PERFILES = Object.freeze({
    [ROLES.ADMINISTRADOR]: "Administrador",
    [ROLES.CLIENTE]: "Cliente",
    [ROLES.BODEGA]: "Bodega",
    [ROLES.FINANZAS]: "Finanzas",
    [ROLES.COCINA]: "Cocina"
});

/**
 * Obtiene todos los usuarios registrados.
 *
 * @returns {Array}
 */

function listarUsuarios() {
    return obtenerDatos(STORAGE_KEYS.USUARIOS);
}

/**
 * Busca un usuario mediante su identificador.
 *
 * @param {number} id
 * @returns {Object|null}
 */

function buscarUsuarioPorId(id) {
    return listarUsuarios().find(
        usuario => usuario.id === Number(id)
    ) || null;
}

/**
 * Filtra los usuarios por nombre, cuenta y perfil.
 *
 * @param {string} busqueda
 * @param {string} perfil
 * @returns {Array}
 */

function filtrarUsuarios(busqueda = "", perfil = "") {
    const termino = busqueda.trim().toLowerCase();

    return listarUsuarios().filter(usuario => {
        const coincideBusqueda =
            usuario.nombre.toLowerCase().includes(termino) ||
            usuario.usuario.toLowerCase().includes(termino);

        const coincidePerfil =
            perfil === "" || usuario.rol === perfil;

        return coincideBusqueda && coincidePerfil;
    });
}

/**
 * Comprueba si existe un nombre de usuario duplicado.
 *
 * @param {string} nombreUsuario
 * @param {number|null} idExcluir
 * @returns {boolean}
 */

function existeUsuario(nombreUsuario, idExcluir = null) {
    return listarUsuarios().some(usuario =>
        usuario.usuario.toLowerCase() ===
            nombreUsuario.trim().toLowerCase() &&
        usuario.id !== idExcluir
    );
}

/**
 * Comprueba si la sesión corresponde a un administrador.
 *
 * @returns {boolean}
 */

function tienePermisoAdministrativo() {
    const sesion = obtenerSesion();

    return sesion !== null &&
        sesion.rol === ROLES.ADMINISTRADOR;
}

/**
 * Valida los datos ingresados en el formulario.
 *
 * @param {Object} datos
 * @param {number|null} id
 * @returns {Array<string>}
 */

function validarDatosUsuario(datos, id = null) {
    const errores = [];

    const nombre = String(datos.nombre ?? "").trim();
    const usuario = String(datos.usuario ?? "").trim();
    const contrasena = String(datos.contrasena ?? "");

    if (nombre.length < 3 || nombre.length > 100) {
        errores.push(
            "El nombre debe contener entre 3 y 100 caracteres."
        );
    }

    if (!/^[a-zA-Z0-9._-]{3,30}$/.test(usuario)) {
        errores.push(
            "El usuario debe contener entre 3 y 30 caracteres válidos."
        );
    }

    if (existeUsuario(usuario, id)) {
        errores.push(
            "El nombre de usuario ya se encuentra registrado."
        );
    }

    if (id === null || contrasena !== "") {
        if (contrasena.length < 8 || contrasena.length > 128) {
            errores.push(
                "La contraseña debe contener entre 8 y 128 caracteres."
            );
        }
    }

    if (!Object.values(ROLES).includes(datos.rol)) {
        errores.push(
            "Debes seleccionar un perfil válido."
        );
    }

    if (typeof datos.activo !== "boolean") {
        errores.push(
            "El estado del usuario no es válido."
        );
    }

    return errores;
}

/**
 * Cuenta los administradores activos del sistema.
 *
 * @returns {number}
 */

function contarAdministradoresActivos() {
    return listarUsuarios().filter(usuario =>
        usuario.rol === ROLES.ADMINISTRADOR &&
        usuario.activo === true
    ).length;
}

/**
 * Genera un identificador persistente y no reutilizable
 * para los usuarios del prototipo.
 *
 * @param {Array} usuarios
 * @returns {number}
 */

function generarIdUsuario(usuarios) {
    const clave = "sigloXXI_ultimoIdUsuario";

    const ultimoId = Number(obtenerDatos(clave, 0));

    const maximoActual = usuarios.reduce(
        (maximo, usuario) => Math.max(maximo, usuario.id),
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
 * Registra un nuevo usuario.
 *
 * @param {Object} datos
 * @returns {Object}
 */

function crearUsuario(datos) {
    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para crear usuarios."
        };
    }

    const errores = validarDatosUsuario(datos);

    if (errores.length > 0) {
        return {
            exito: false,
            mensaje: errores.join(" ")
        };
    }

    const usuarios = listarUsuarios();

    let id;

    try {
        id = generarIdUsuario(usuarios);

    } catch (error) {
        return {
            exito: false,
            mensaje: error.message
        };
    }

    const nuevoUsuario = {
        id,
        nombre: datos.nombre.trim(),
        usuario: datos.usuario.trim().toLowerCase(),
        contrasena: datos.contrasena,
        rol: datos.rol,
        activo: datos.activo,
        fechaCreacion: new Date().toISOString()
    };

    usuarios.push(nuevoUsuario);

    if (!guardarDatos(STORAGE_KEYS.USUARIOS, usuarios)) {
        return {
            exito: false,
            mensaje: "No fue posible guardar el usuario."
        };
    }

    return {
        exito: true,
        mensaje: "Usuario registrado correctamente."
    };
}

/**
 * Actualiza los datos de un usuario existente.
 *
 * @param {number} id
 * @param {Object} datos
 * @returns {Object}
 */

function actualizarUsuario(id, datos) {
    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para modificar usuarios."
        };
    }

    id = Number(id);

    const usuarios = listarUsuarios();

    const indice = usuarios.findIndex(
        usuario => usuario.id === id
    );

    if (indice === -1) {
        return {
            exito: false,
            mensaje: "El usuario no existe."
        };
    }

    const errores = validarDatosUsuario(datos, id);

    if (errores.length > 0) {
        return {
            exito: false,
            mensaje: errores.join(" ")
        };
    }

    const usuarioActual = usuarios[indice];
    const sesion = obtenerSesion();

    // Protección de la propia cuenta administrativa.

    if (
        sesion.id === id &&
        (
            datos.activo === false ||
            datos.rol !== ROLES.ADMINISTRADOR
        )
    ) {
        return {
            exito: false,
            mensaje:
                "No puedes desactivar ni cambiar el perfil de tu propia cuenta."
        };
    }

    // Protección del último administrador activo.

    const pierdePermisos =
        usuarioActual.rol === ROLES.ADMINISTRADOR &&
        usuarioActual.activo === true &&
        (
            datos.rol !== ROLES.ADMINISTRADOR ||
            datos.activo === false
        );

    if (
        pierdePermisos &&
        contarAdministradoresActivos() <= 1
    ) {
        return {
            exito: false,
            mensaje:
                "Debe existir al menos un administrador activo."
        };
    }

    usuarios[indice] = {
        ...usuarioActual,
        nombre: datos.nombre.trim(),
        usuario: datos.usuario.trim().toLowerCase(),
        contrasena: datos.contrasena !== ""
            ? datos.contrasena
            : usuarioActual.contrasena,
        rol: datos.rol,
        activo: datos.activo,
        fechaModificacion: new Date().toISOString()
    };

    if (!guardarDatos(STORAGE_KEYS.USUARIOS, usuarios)) {
        return {
            exito: false,
            mensaje: "No fue posible actualizar el usuario."
        };
    }

    return {
        exito: true,
        mensaje: "Usuario actualizado correctamente."
    };
}

/**
 * Elimina un usuario del sistema.
 *
 * @param {number} id
 * @returns {Object}
 */

function eliminarUsuario(id) {
    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para eliminar usuarios."
        };
    }

    id = Number(id);

    const sesion = obtenerSesion();
    const usuario = buscarUsuarioPorId(id);

    if (!usuario) {
        return {
            exito: false,
            mensaje: "El usuario no existe."
        };
    }

    if (sesion.id === id) {
        return {
            exito: false,
            mensaje: "No puedes eliminar tu propia cuenta."
        };
    }

    if (
        usuario.rol === ROLES.ADMINISTRADOR &&
        usuario.activo === true &&
        contarAdministradoresActivos() <= 1
    ) {
        return {
            exito: false,
            mensaje:
                "No puedes eliminar al último administrador activo."
        };
    }

    const usuariosActualizados = listarUsuarios().filter(
        registro => registro.id !== id
    );

    if (
        !guardarDatos(
            STORAGE_KEYS.USUARIOS,
            usuariosActualizados
        )
    ) {
        return {
            exito: false,
            mensaje: "No fue posible eliminar el usuario."
        };
    }

    return {
        exito: true,
        mensaje: "Usuario eliminado correctamente."
    };
}


/* ========================================
   INTERFAZ GRÁFICA DE USUARIOS
======================================== */

/**
 * Construye la interfaz del mantenedor de usuarios.
 *
 * @param {HTMLElement} contenedor
 */

function mostrarModuloUsuarios(contenedor) {
    contenedor.innerHTML = `
        <section class="content-card">

            <div class="d-flex flex-wrap justify-content-between
                        align-items-center gap-3 mb-4">

                <div>
                    <h2 class="section-title mb-2">
                        Gestión de usuarios
                    </h2>

                    <p class="text-muted mb-0">
                        Administra las cuentas y perfiles del sistema.
                    </p>
                </div>

                <button
                    type="button"
                    class="btn btn-principal px-4"
                    id="btnNuevoUsuario">

                    <i class="bi bi-person-plus me-2"></i>
                    Nuevo usuario

                </button>

            </div>

            <!-- Mensajes de retroalimentación -->

            <div
                id="mensajeUsuarios"
                class="alert d-none"
                role="alert">
            </div>

            <!-- Filtros de búsqueda -->

            <div class="row g-3 mb-4">

                <div class="col-12 col-md-6">

                    <label
                        for="buscarUsuario"
                        class="form-label">
                        Buscar usuario
                    </label>

                    <div class="input-group">

                        <span class="input-group-text">
                            <i class="bi bi-search"></i>
                        </span>

                        <input
                            type="search"
                            class="form-control"
                            id="buscarUsuario"
                            placeholder="Buscar por nombre o usuario">

                    </div>

                </div>

                <div class="col-12 col-md-3">

                    <label
                        for="filtroPerfil"
                        class="form-label">
                        Perfil
                    </label>

                    <select
                        class="form-select"
                        id="filtroPerfil">

                        <option value="">Todos los perfiles</option>
                        <option value="administrador">Administrador</option>
                        <option value="cliente">Cliente</option>
                        <option value="bodega">Bodega</option>
                        <option value="finanzas">Finanzas</option>
                        <option value="cocina">Cocina</option>

                    </select>

                </div>

                <div class="col-12 col-md-3">

                    <label
                        for="filtroEstado"
                        class="form-label">
                        Estado
                    </label>

                    <select
                        class="form-select"
                        id="filtroEstado">

                        <option value="">Todos los estados</option>
                        <option value="activo">Activo</option>
                        <option value="inactivo">Inactivo</option>

                    </select>

                </div>

            </div>

            <!-- Tabla de usuarios -->

            <div class="table-responsive">

                <table class="table table-hover align-middle">

                    <caption class="visually-hidden">
                        Listado de usuarios registrados
                    </caption>

                    <thead>

                        <tr>
                            <th scope="col">ID</th>
                            <th scope="col">Nombre completo</th>
                            <th scope="col">Usuario</th>
                            <th scope="col">Perfil</th>
                            <th scope="col">Estado</th>
                            <th scope="col">Acciones</th>
                        </tr>

                    </thead>

                    <tbody id="tablaUsuarios"></tbody>

                </table>

            </div>

            <div class="text-muted small"
                 id="contadorUsuarios"
                 aria-live="polite">
            </div>

        </section>
    `;

    crearModalUsuario(contenedor);
    crearModalEliminarUsuario(contenedor);
    configurarFiltrosUsuarios();
    configurarAccionesUsuarios();
    renderizarTablaUsuarios();
}

/**
 * Construye una celda de texto de forma segura.
 *
 * @param {string|number} contenido
 * @returns {HTMLTableCellElement}
 */

function crearCeldaUsuario(contenido) {
    const celda = document.createElement("td");

    celda.textContent = contenido;

    return celda;
}

/**
 * Construye un indicador del estado del usuario.
 *
 * @param {boolean} activo
 * @returns {HTMLElement}
 */

function crearIndicadorEstado(activo) {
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
 * Construye un botón de acción para la tabla.
 *
 * @param {number} id
 * @param {string} accion
 * @param {string} etiqueta
 * @param {string} icono
 * @param {string} estilo
 * @returns {HTMLButtonElement}
 */

function crearBotonAccionUsuario(
    id,
    accion,
    etiqueta,
    icono,
    estilo
) {
    const boton = document.createElement("button");

    boton.type = "button";
    boton.className = `btn btn-sm ${estilo}`;
    boton.dataset.id = String(id);
    boton.dataset.accionUsuario = accion;
    boton.title = etiqueta;

    boton.setAttribute("aria-label", etiqueta);

    const elementoIcono = document.createElement("i");

    elementoIcono.className = `bi ${icono}`;
    elementoIcono.setAttribute("aria-hidden", "true");

    boton.appendChild(elementoIcono);

    return boton;
}

/**
 * Construye las acciones disponibles para un usuario.
 *
 * @param {Object} usuario
 * @returns {HTMLTableCellElement}
 */

function crearAccionesUsuario(usuario) {
    const celda = document.createElement("td");

    const acciones = document.createElement("div");
    acciones.className = "table-actions";

    const editar = crearBotonAccionUsuario(
        usuario.id,
        "editar",
        `Editar usuario ${usuario.usuario}`,
        "bi-pencil-square",
        "btn-outline-primary"
    );

    const eliminar = crearBotonAccionUsuario(
        usuario.id,
        "eliminar",
        `Eliminar usuario ${usuario.usuario}`,
        "bi-trash",
        "btn-outline-danger"
    );

    const sesion = obtenerSesion();

    if (sesion && sesion.id === usuario.id) {
        eliminar.disabled = true;
        eliminar.title = "No puedes eliminar tu propia cuenta.";
    }

    acciones.append(editar, eliminar);
    celda.appendChild(acciones);

    return celda;
}

/**
 * Construye una fila de la tabla de usuarios.
 *
 * @param {Object} usuario
 * @returns {HTMLTableRowElement}
 */

function crearFilaUsuario(usuario) {
    const fila = document.createElement("tr");

    fila.append(
        crearCeldaUsuario(usuario.id),
        crearCeldaUsuario(usuario.nombre),
        crearCeldaUsuario(usuario.usuario),
        crearCeldaUsuario(
            NOMBRES_PERFILES[usuario.rol] || "Sin perfil"
        )
    );

    const celdaEstado = document.createElement("td");

    celdaEstado.appendChild(
        crearIndicadorEstado(usuario.activo)
    );

    fila.appendChild(celdaEstado);
    fila.appendChild(crearAccionesUsuario(usuario));

    return fila;
}

/**
 * Presenta un mensaje cuando no existen resultados.
 *
 * @param {HTMLElement} tabla
 */

function mostrarTablaUsuariosVacia(tabla) {
    const fila = document.createElement("tr");
    const celda = document.createElement("td");

    celda.colSpan = 6;
    celda.className = "text-center text-muted py-4";

    celda.textContent =
        "No se encontraron usuarios con los filtros seleccionados.";

    fila.appendChild(celda);
    tabla.appendChild(fila);
}

/**
 * Actualiza la tabla según los filtros seleccionados.
 */

function renderizarTablaUsuarios() {
    const tabla = document.getElementById("tablaUsuarios");

    if (!tabla) {
        return;
    }

    const busqueda = document
        .getElementById("buscarUsuario").value;

    const perfil = document
        .getElementById("filtroPerfil").value;

    const estado = document
        .getElementById("filtroEstado").value;

    let usuarios = filtrarUsuarios(busqueda, perfil);

    if (estado !== "") {
        usuarios = usuarios.filter(usuario =>
            usuario.activo === (estado === "activo")
        );
    }

    tabla.replaceChildren();

    if (usuarios.length === 0) {
        mostrarTablaUsuariosVacia(tabla);

    } else {
        const fragmento = document.createDocumentFragment();

        usuarios.forEach(usuario => {
            fragmento.appendChild(crearFilaUsuario(usuario));
        });

        tabla.appendChild(fragmento);
    }

    const contador = document.getElementById(
        "contadorUsuarios"
    );

    contador.textContent =
        `Mostrando ${usuarios.length} de ` +
        `${listarUsuarios().length} usuarios registrados.`;
}

/**
 * Configura los eventos de los filtros.
 */

function configurarFiltrosUsuarios() {
    document
        .getElementById("buscarUsuario")
        .addEventListener("input", renderizarTablaUsuarios);

    document
        .getElementById("filtroPerfil")
        .addEventListener("change", renderizarTablaUsuarios);

    document
        .getElementById("filtroEstado")
        .addEventListener("change", renderizarTablaUsuarios);
}

/**
 * Presenta mensajes de confirmación o error.
 *
 * @param {string} mensaje
 * @param {string} tipo
 */

function mostrarMensajeUsuarios(mensaje, tipo = "success") {
    const alerta = document.getElementById("mensajeUsuarios");

    if (!alerta) {
        return;
    }

    alerta.className = `alert alert-${tipo}`;
    alerta.textContent = mensaje;
}


/* ========================================
   FORMULARIO MODAL DE USUARIOS
======================================== */

/**
 * Construye el formulario reutilizable de usuarios.
 *
 * @param {HTMLElement} contenedor
 */

function crearModalUsuario(contenedor) {
    const plantilla = document.createElement("div");

    plantilla.innerHTML = `
        <div
            class="modal fade"
            id="modalUsuario"
            tabindex="-1"
            aria-labelledby="tituloModalUsuario"
            aria-hidden="true">

            <div class="modal-dialog modal-dialog-centered">

                <div class="modal-content">

                    <div class="modal-header">

                        <h2
                            class="modal-title fs-5"
                            id="tituloModalUsuario">
                            Nuevo usuario
                        </h2>

                        <button
                            type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Cerrar">
                        </button>

                    </div>

                    <form id="formularioUsuario">

                        <div class="modal-body">

                            <input
                                type="hidden"
                                id="idUsuario">

                            <div
                                id="mensajeFormularioUsuario"
                                class="alert d-none"
                                role="alert">
                            </div>

                            <div class="mb-3">

                                <label
                                    for="nombreCompletoUsuario"
                                    class="form-label">
                                    Nombre completo *
                                </label>

                                <input
                                    type="text"
                                    class="form-control"
                                    id="nombreCompletoUsuario"
                                    minlength="3"
                                    maxlength="100"
                                    placeholder="Ej. Juan Pérez"
                                    required>

                            </div>

                            <div class="mb-3">

                                <label
                                    for="cuentaUsuario"
                                    class="form-label">
                                    Nombre de usuario *
                                </label>

                                <input
                                    type="text"
                                    class="form-control"
                                    id="cuentaUsuario"
                                    minlength="3"
                                    maxlength="30"
                                    autocomplete="off"
                                    placeholder="Ej. jperez"
                                    required>

                            </div>

                            <div class="mb-3">

                                <label
                                    for="claveUsuario"
                                    class="form-label">
                                    Contraseña
                                </label>

                                <input
                                    type="password"
                                    class="form-control"
                                    id="claveUsuario"
                                    minlength="8"
                                    maxlength="128"
                                    autocomplete="new-password"
                                    aria-describedby="ayudaClaveUsuario"
                                    placeholder="Mínimo 8 caracteres">

                                <div
                                    class="form-text"
                                    id="ayudaClaveUsuario">
                                </div>

                            </div>

                            <div class="mb-3">

                                <label
                                    for="perfilUsuario"
                                    class="form-label">
                                    Perfil *
                                </label>

                                <select
                                    class="form-select"
                                    id="perfilUsuario"
                                    required>

                                    <option value="">
                                        Seleccionar perfil
                                    </option>

                                    <option value="administrador">
                                        Administrador
                                    </option>

                                    <option value="cliente">
                                        Cliente
                                    </option>

                                    <option value="bodega">
                                        Bodega
                                    </option>

                                    <option value="finanzas">
                                        Finanzas
                                    </option>

                                    <option value="cocina">
                                        Cocina
                                    </option>

                                </select>

                            </div>

                            <div class="mb-3">

                                <label
                                    for="estadoUsuario"
                                    class="form-label">
                                    Estado *
                                </label>

                                <select
                                    class="form-select"
                                    id="estadoUsuario"
                                    required>

                                    <option value="activo">
                                        Activo
                                    </option>

                                    <option value="inactivo">
                                        Inactivo
                                    </option>

                                </select>

                            </div>

                            <small class="text-muted">
                                (*) Campos obligatorios.
                            </small>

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
                                class="btn btn-principal px-4">

                                <i class="bi bi-check-lg me-2"></i>
                                Guardar usuario

                            </button>

                        </div>

                    </form>

                </div>

            </div>

        </div>
    `;

    contenedor.appendChild(plantilla.firstElementChild);

    document
        .getElementById("formularioUsuario")
        .addEventListener("submit", procesarFormularioUsuario);

    const modal = document.getElementById("modalUsuario");

    modal.addEventListener("shown.bs.modal", () => {
        document.getElementById("nombreCompletoUsuario").focus();
    });

    modal.addEventListener("hidden.bs.modal", () => {
        bootstrap.Modal.getInstance(modal)?.dispose();
    });
}

/**
 * Limpia los datos y mensajes del formulario.
 */

function limpiarFormularioUsuario() {
    const formulario = document.getElementById(
        "formularioUsuario"
    );

    formulario.reset();

    document.getElementById("idUsuario").value = "";

    const alerta = document.getElementById(
        "mensajeFormularioUsuario"
    );

    alerta.className = "alert d-none";
    alerta.textContent = "";
}

/**
 * Abre el formulario para registrar un nuevo usuario.
 */

function abrirModalNuevoUsuario() {
    limpiarFormularioUsuario();

    actualizarTexto(
        "tituloModalUsuario",
        "Registrar nuevo usuario"
    );

    actualizarTexto(
        "ayudaClaveUsuario",
        "La contraseña debe contener al menos 8 caracteres."
    );

    document.getElementById("claveUsuario").required = true;
    document.querySelector(
    'label[for="claveUsuario"]'
    ).textContent = "Contraseña *";
    document.getElementById("perfilUsuario").disabled = false;
    document.getElementById("estadoUsuario").disabled = false;
    document.getElementById("estadoUsuario").value = "activo";

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modalUsuario")
    );

    modal.show();
}

/**
 * Abre el formulario con los datos de un usuario existente.
 *
 * @param {number} id
 */

function abrirModalEditarUsuario(id) {
    const usuario = buscarUsuarioPorId(id);

    if (!usuario) {
        mostrarMensajeUsuarios(
            "El usuario seleccionado no existe.",
            "danger"
        );

        return;
    }

    limpiarFormularioUsuario();

    actualizarTexto(
        "tituloModalUsuario",
        "Editar usuario"
    );

    actualizarTexto(
        "ayudaClaveUsuario",
        "Deja este campo vacío para conservar la contraseña actual."
    );

    document.getElementById("idUsuario").value =
        usuario.id;

    document.getElementById("nombreCompletoUsuario").value =
        usuario.nombre;

    document.getElementById("cuentaUsuario").value =
        usuario.usuario;

    document.getElementById("claveUsuario").required =
        false;
    document.querySelector(
        'label[for="claveUsuario"]'
    ).textContent = "Contraseña";

    document.getElementById("perfilUsuario").value =
        usuario.rol;

    document.getElementById("estadoUsuario").value =
        usuario.activo ? "activo" : "inactivo";

    // Restringe cambios de perfil y estado de la cuenta propia.

    const sesion = obtenerSesion();
    const esCuentaPropia = sesion && sesion.id === usuario.id;

    document.getElementById("perfilUsuario").disabled =
        esCuentaPropia;

    document.getElementById("estadoUsuario").disabled =
        esCuentaPropia;

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modalUsuario")
    );

    modal.show();
}

/**
 * Obtiene los datos ingresados en el formulario.
 *
 * @returns {Object}
 */

function obtenerDatosFormularioUsuario() {
    return {
        nombre: document
            .getElementById("nombreCompletoUsuario")
            .value.trim(),

        usuario: document
            .getElementById("cuentaUsuario")
            .value.trim(),

        contrasena: document
            .getElementById("claveUsuario")
            .value,

        rol: document
            .getElementById("perfilUsuario")
            .value,

        activo: document
            .getElementById("estadoUsuario")
            .value === "activo"
    };
}

/**
 * Procesa el registro o modificación de un usuario.
 *
 * @param {Event} evento
 */

function procesarFormularioUsuario(evento) {
    evento.preventDefault();

    const id = document.getElementById("idUsuario").value;
    const datos = obtenerDatosFormularioUsuario();

    const resultado = id === ""
        ? crearUsuario(datos)
        : actualizarUsuario(Number(id), datos);

    if (!resultado.exito) {
        const alerta = document.getElementById(
            "mensajeFormularioUsuario"
        );

        alerta.className = "alert alert-danger";
        alerta.textContent = resultado.mensaje;

        return;
    }

    const modal = bootstrap.Modal.getInstance(
        document.getElementById("modalUsuario")
    );

    if (modal) {
        modal.hide();
    }

    renderizarTablaUsuarios();
    actualizarIndicadores();

    const sesion = obtenerSesion();

    if (sesion) {
        mostrarUsuario(sesion);
    }

    mostrarMensajeUsuarios(resultado.mensaje);
}

/**
 * Configura las acciones de creación y edición.
 */

function configurarAccionesUsuarios() {
    document
        .getElementById("btnNuevoUsuario")
        .addEventListener("click", abrirModalNuevoUsuario);

    document
        .getElementById("tablaUsuarios")
        .addEventListener("click", evento => {
            const boton = evento.target.closest(
                "button[data-accion-usuario]"
            );

            if (!boton || boton.disabled) {
                return;
            }

            const id = Number(boton.dataset.id);
            const accion = boton.dataset.accionUsuario;

            if (accion === "editar") {
                abrirModalEditarUsuario(id);

            } else if (accion === "eliminar") {
                abrirModalEliminarUsuario(id);
            }
        });
}


/* ========================================
   ELIMINACIÓN DE USUARIOS
======================================== */

/**
 * Construye el modal de confirmación de eliminación.
 *
 * @param {HTMLElement} contenedor
 */

function crearModalEliminarUsuario(contenedor) {
    const plantilla = document.createElement("div");

    plantilla.innerHTML = `
        <div
            class="modal fade"
            id="modalEliminarUsuario"
            tabindex="-1"
            aria-labelledby="tituloEliminarUsuario"
            aria-hidden="true">

            <div class="modal-dialog modal-dialog-centered">

                <div class="modal-content">

                    <div class="modal-header">

                        <h2
                            class="modal-title fs-5"
                            id="tituloEliminarUsuario">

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
                                  text-danger display-4"></i>

                        <h5 class="mt-3">
                            ¿Deseas eliminar este usuario?
                        </h5>

                        <p
                            class="fw-semibold"
                            id="nombreEliminarUsuario">
                        </p>

                        <p class="text-muted mb-0">
                            Esta acción es permanente y no
                            podrá deshacerse.
                        </p>

                        <input
                            type="hidden"
                            id="idEliminarUsuario">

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
                            id="btnConfirmarEliminarUsuario">

                            <i class="bi bi-trash me-2"></i>
                            Eliminar usuario

                        </button>

                    </div>

                </div>

            </div>

        </div>
    `;

    contenedor.appendChild(plantilla.firstElementChild);

    document
        .getElementById("btnConfirmarEliminarUsuario")
        .addEventListener(
            "click",
            confirmarEliminarUsuario
        );

    const modal = document.getElementById(
        "modalEliminarUsuario"
    );

    modal.addEventListener("hidden.bs.modal", () => {
        bootstrap.Modal.getInstance(modal)?.dispose();
    });

    modal.addEventListener("shown.bs.modal", () => {
        modal.querySelector(".modal-footer [data-bs-dismiss]")
            .focus();
    });
}

/**
 * Presenta la confirmación antes de eliminar un usuario.
 *
 * @param {number} id
 */

function abrirModalEliminarUsuario(id) {
    const usuario = buscarUsuarioPorId(id);
    const sesion = obtenerSesion();

    if (!usuario) {
        mostrarMensajeUsuarios(
            "El usuario seleccionado no existe.",
            "danger"
        );

        return;
    }

    if (!sesion || sesion.id === usuario.id) {
        mostrarMensajeUsuarios(
            "No puedes eliminar tu propia cuenta.",
            "danger"
        );

        return;
    }

    document.getElementById("idEliminarUsuario").value =
        usuario.id;

    document.getElementById("nombreEliminarUsuario")
        .textContent = `${usuario.nombre} (${usuario.usuario})`;

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modalEliminarUsuario")
    );

    modal.show();
}

/**
 * Ejecuta la eliminación del usuario seleccionado.
 */

function confirmarEliminarUsuario() {
    const id = Number(
        document.getElementById("idEliminarUsuario").value
    );

    const resultado = eliminarUsuario(id);

    const modal = bootstrap.Modal.getInstance(
        document.getElementById("modalEliminarUsuario")
    );

    if (modal) {
        modal.hide();
    }

    if (!resultado.exito) {
        mostrarMensajeUsuarios(
            resultado.mensaje,
            "danger"
        );

        return;
    }

    renderizarTablaUsuarios();
    actualizarIndicadores();

    mostrarMensajeUsuarios(resultado.mensaje);
}
