
/**
 * Restaurante Siglo XXI
 * Módulo de gestión de productos.
 *
 * Operaciones CRUD, validación y reglas de negocio.
 * Persistencia demostrativa mediante LocalStorage.
 */

"use strict";

// Categorías disponibles en la carta digital.

const CATEGORIAS_PRODUCTOS = Object.freeze([
    "Entradas",
    "Platos de fondo",
    "Ensaladas",
    "Postres",
    "Bebidas",
    "Cafetería"
]);

/**
 * Formatea un precio en pesos chilenos.
 *
 * @param {number} precio
 * @returns {string}
 */

function formatearPrecio(precio) {
    return new Intl.NumberFormat("es-CL", {
        style: "currency",
        currency: "CLP",
        maximumFractionDigits: 0
    }).format(precio);
}

/**
 * Obtiene todos los productos registrados.
 *
 * @returns {Array}
 */

function listarProductos() {
    return obtenerDatos(STORAGE_KEYS.PRODUCTOS);
}

/**
 * Busca un producto mediante su identificador.
 *
 * @param {number} id
 * @returns {Object|null}
 */

function buscarProductoPorId(id) {
    return listarProductos().find(
        producto => producto.id === Number(id)
    ) || null;
}

/**
 * Filtra los productos según los criterios seleccionados.
 *
 * @param {string} busqueda
 * @param {string} categoria
 * @param {string} estado
 * @returns {Array}
 */

function filtrarProductos(
    busqueda = "",
    categoria = "",
    estado = ""
) {
    const termino = busqueda.trim().toLowerCase();

    return listarProductos().filter(producto => {

        const coincideBusqueda =
            producto.nombre.toLowerCase().includes(termino) ||
            producto.descripcion.toLowerCase().includes(termino);

        const coincideCategoria =
            categoria === "" ||
            producto.categoria === categoria;

        const coincideEstado =
            estado === "" ||
            producto.disponible === (estado === "disponible");

        return coincideBusqueda &&
            coincideCategoria &&
            coincideEstado;
    });
}

/**
 * Comprueba si existe un producto con el mismo nombre.
 *
 * @param {string} nombre
 * @param {number|null} idExcluir
 * @returns {boolean}
 */

function existeProducto(nombre, idExcluir = null) {
    return listarProductos().some(producto =>
        producto.nombre.toLowerCase() ===
        nombre.trim().toLowerCase() &&
        producto.id !== idExcluir
    );
}

/**
 * Valida los datos de un producto.
 *
 * @param {Object} datos
 * @param {number|null} id
 * @returns {Array<string>}
 */

function validarDatosProducto(datos, id = null) {
    const errores = [];

    const nombre = String(datos.nombre ?? "").trim();

    const descripcion = String(
        datos.descripcion ?? ""
    ).trim();

    const precio = Number(datos.precio);

    const tiempo = Number(datos.tiempoPreparacion);

    const imagen = String(datos.imagen ?? "").trim();

    if (nombre.length < 3 || nombre.length > 100) {
        errores.push(
            "El nombre debe contener entre 3 y 100 caracteres."
        );
    }

    if (existeProducto(nombre, id)) {
        errores.push(
            "Ya existe un producto con ese nombre."
        );
    }

    if (
        descripcion.length < 5 ||
        descripcion.length > 300
    ) {
        errores.push(
            "La descripción debe contener entre 5 y 300 caracteres."
        );
    }

    if (!CATEGORIAS_PRODUCTOS.includes(datos.categoria)) {
        errores.push(
            "Debes seleccionar una categoría válida."
        );
    }

    if (
        !Number.isInteger(precio) ||
        precio <= 0 ||
        precio > 1000000
    ) {
        errores.push(
            "El precio debe ser un número entero entre $1 y $1.000.000."
        );
    }

    if (
        datos.tiempoPreparacion === "" ||
        datos.tiempoPreparacion == null ||
        !Number.isInteger(tiempo) ||
        tiempo < 0 ||
        tiempo > 180
    ) {
        errores.push(
            "El tiempo de preparación debe estar entre 0 y 180 minutos."
        );
    }

    if (
        imagen !== "" &&
        !/^img\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(imagen)
    ) {
        errores.push(
            "La imagen debe corresponder a un archivo válido de la carpeta img."
        );
    }

    if (typeof datos.disponible !== "boolean") {
        errores.push(
            "El estado de disponibilidad no es válido."
        );
    }

    return errores;
}

/**
 * Genera un identificador persistente para los productos.
 *
 * @param {Array} productos
 * @returns {number}
 */

function generarIdProducto(productos) {
    const clave = "sigloXXI_ultimoIdProducto";

    const ultimoId = Number(obtenerDatos(clave, 0));

    const maximoActual = productos.reduce(
        (maximo, producto) =>
            Math.max(maximo, producto.id),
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
 * Registra un nuevo producto.
 *
 * @param {Object} datos
 * @returns {Object}
 */

function crearProducto(datos) {
    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para crear productos."
        };
    }

    const errores = validarDatosProducto(datos);

    if (errores.length > 0) {
        return {
            exito: false,
            mensaje: errores.join(" ")
        };
    }

    const productos = listarProductos();

    let id;

    try {
        id = generarIdProducto(productos);

    } catch (error) {
        return {
            exito: false,
            mensaje: error.message
        };
    }

    const nuevoProducto = {
        id,
        nombre: datos.nombre.trim(),
        descripcion: datos.descripcion.trim(),
        categoria: datos.categoria,
        precio: Number(datos.precio),
        tiempoPreparacion: Number(datos.tiempoPreparacion),
        imagen: String(datos.imagen ?? "").trim(),
        disponible: datos.disponible,
        fechaCreacion: new Date().toISOString()
    };

    productos.push(nuevoProducto);

    if (!guardarDatos(STORAGE_KEYS.PRODUCTOS, productos)) {
        return {
            exito: false,
            mensaje: "No fue posible guardar el producto."
        };
    }

    return {
        exito: true,
        mensaje: "Producto registrado correctamente."
    };
}

/**
 * Actualiza un producto existente.
 *
 * @param {number} id
 * @param {Object} datos
 * @returns {Object}
 */

function actualizarProducto(id, datos) {
    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para modificar productos."
        };
    }

    id = Number(id);

    const productos = listarProductos();

    const indice = productos.findIndex(
        producto => producto.id === id
    );

    if (indice === -1) {
        return {
            exito: false,
            mensaje: "El producto no existe."
        };
    }

    const errores = validarDatosProducto(datos, id);

    if (errores.length > 0) {
        return {
            exito: false,
            mensaje: errores.join(" ")
        };
    }

    productos[indice] = {
        ...productos[indice],
        nombre: datos.nombre.trim(),
        descripcion: datos.descripcion.trim(),
        categoria: datos.categoria,
        precio: Number(datos.precio),
        tiempoPreparacion: Number(datos.tiempoPreparacion),
        imagen: String(datos.imagen ?? "").trim(),
        disponible: datos.disponible,
        fechaModificacion: new Date().toISOString()
    };

    if (!guardarDatos(STORAGE_KEYS.PRODUCTOS, productos)) {
        return {
            exito: false,
            mensaje: "No fue posible actualizar el producto."
        };
    }

    return {
        exito: true,
        mensaje: "Producto actualizado correctamente."
    };
}

/**
 * Comprueba si un producto está asociado a otros registros.
 *
 * @param {number} id
 * @returns {boolean}
 */

function productoTieneDependencias(id) {
    id = Number(id);

    const recetas = obtenerDatos(STORAGE_KEYS.RECETAS);

    const pedidos = obtenerDatos(STORAGE_KEYS.PEDIDOS);

    const tieneRecetas = recetas.some(
        receta => Number(receta.productoId) === id
    );

    const tienePedidos = pedidos.some(pedido =>
        Array.isArray(pedido.detalles) &&
        pedido.detalles.some(
            detalle => Number(detalle.productoId) === id
        )
    );

    return tieneRecetas || tienePedidos;
}

/**
 * Elimina un producto del sistema.
 *
 * @param {number} id
 * @returns {Object}
 */

function eliminarProducto(id) {
    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para eliminar productos."
        };
    }

    id = Number(id);

    const producto = buscarProductoPorId(id);

    if (!producto) {
        return {
            exito: false,
            mensaje: "El producto no existe."
        };
    }

    if (productoTieneDependencias(id)) {
        return {
            exito: false,
            mensaje:
                "El producto tiene registros asociados. " +
                "Puedes cambiar su disponibilidad."
        };
    }

    const productosActualizados = listarProductos().filter(
        registro => registro.id !== id
    );

    if (
        !guardarDatos(
            STORAGE_KEYS.PRODUCTOS,
            productosActualizados
        )
    ) {
        return {
            exito: false,
            mensaje: "No fue posible eliminar el producto."
        };
    }

    return {
        exito: true,
        mensaje: "Producto eliminado correctamente."
    };
}


/* ========================================
   INTERFAZ GRÁFICA DE PRODUCTOS
======================================== */

/**
 * Construye la interfaz del mantenedor de productos.
 *
 * @param {HTMLElement} contenedor
 */

function mostrarModuloProductos(contenedor) {
    contenedor.innerHTML = `
        <section class="content-card">

            <div class="d-flex flex-wrap justify-content-between
                        align-items-center gap-3 mb-4">

                <div>

                    <h2 class="section-title mb-2">
                        Gestión de productos
                    </h2>

                    <p class="text-muted mb-0">
                        Administra los productos de la carta digital.
                    </p>

                </div>

                <button
                    type="button"
                    class="btn btn-principal px-4"
                    id="btnNuevoProducto">

                    <i class="bi bi-plus-circle me-2"></i>
                    Nuevo producto

                </button>

            </div>

            <!-- Mensajes de retroalimentación -->

            <div
                id="mensajeProductos"
                class="alert d-none"
                role="alert">
            </div>

            <!-- Filtros de búsqueda -->

            <div class="row g-3 mb-4">

                <div class="col-12 col-md-6">

                    <label
                        for="buscarProducto"
                        class="form-label">
                        Buscar producto
                    </label>

                    <div class="input-group">

                        <span class="input-group-text">
                            <i class="bi bi-search"></i>
                        </span>

                        <input
                            type="search"
                            class="form-control"
                            id="buscarProducto"
                            placeholder="Buscar por nombre o descripción">

                    </div>

                </div>

                <div class="col-12 col-md-3">

                    <label
                        for="filtroCategoria"
                        class="form-label">
                        Categoría
                    </label>

                    <select
                        class="form-select"
                        id="filtroCategoria">

                        <option value="">
                            Todas las categorías
                        </option>

                    </select>

                </div>

                <div class="col-12 col-md-3">

                    <label
                        for="filtroDisponibilidad"
                        class="form-label">
                        Disponibilidad
                    </label>

                    <select
                        class="form-select"
                        id="filtroDisponibilidad">

                        <option value="">
                            Todos los estados
                        </option>

                        <option value="disponible">
                            Disponible
                        </option>

                        <option value="no-disponible">
                            No disponible
                        </option>

                    </select>

                </div>

            </div>

            <!-- Tabla de productos -->

            <div class="table-responsive">

                <table class="table table-hover align-middle">

                    <caption class="visually-hidden">
                        Listado de productos registrados
                    </caption>

                    <thead>

                        <tr>
                            <th scope="col">ID</th>
                            <th scope="col">Producto</th>
                            <th scope="col">Categoría</th>
                            <th scope="col">Precio</th>
                            <th scope="col">Preparación</th>
                            <th scope="col">Estado</th>
                            <th scope="col">Acciones</th>
                        </tr>

                    </thead>

                    <tbody id="tablaProductos"></tbody>

                </table>

            </div>

            <div
                class="text-muted small"
                id="contadorProductos"
                aria-live="polite">
            </div>

        </section>
    `;

    crearModalProducto(contenedor);
    crearModalEliminarProducto(contenedor);
    cargarCategoriasProductos();
    configurarFiltrosProductos();
    configurarAccionesProductos();
    renderizarTablaProductos();
}


/**
 * Carga dinámicamente las categorías disponibles.
 */

function cargarCategoriasProductos() {
    const selector = document.getElementById(
        "filtroCategoria"
    );

    CATEGORIAS_PRODUCTOS.forEach(categoria => {
        const opcion = document.createElement("option");

        opcion.value = categoria;
        opcion.textContent = categoria;

        selector.appendChild(opcion);
    });
}

/**
 * Construye una celda de texto.
 *
 * @param {string|number} contenido
 * @returns {HTMLTableCellElement}
 */

function crearCeldaProducto(contenido) {
    const celda = document.createElement("td");

    celda.textContent = contenido;

    return celda;
}

/**
 * Construye la información principal del producto.
 *
 * @param {Object} producto
 * @returns {HTMLTableCellElement}
 */

function crearCeldaNombreProducto(producto) {
    const celda = document.createElement("td");

    const nombre = document.createElement("div");

    nombre.className = "fw-semibold";
    nombre.textContent = producto.nombre;

    const descripcion = document.createElement("small");

    descripcion.className = "text-muted";
    descripcion.textContent = producto.descripcion;

    celda.append(nombre, descripcion);

    return celda;
}

/**
 * Construye el indicador de disponibilidad.
 *
 * @param {boolean} disponible
 * @returns {HTMLElement}
 */

function crearIndicadorDisponibilidad(disponible) {
    const indicador = document.createElement("span");

    indicador.className = disponible
        ? "badge text-bg-success"
        : "badge text-bg-secondary";

    indicador.textContent = disponible
        ? "Disponible"
        : "No disponible";

    return indicador;
}

/**
 * Construye un botón de acción para un producto.
 *
 * @param {number} id
 * @param {string} accion
 * @param {string} etiqueta
 * @param {string} icono
 * @param {string} estilo
 * @returns {HTMLButtonElement}
 */

function crearBotonAccionProducto(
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
    boton.dataset.accionProducto = accion;

    boton.title = etiqueta;

    boton.setAttribute("aria-label", etiqueta);

    const elementoIcono = document.createElement("i");

    elementoIcono.className = `bi ${icono}`;

    elementoIcono.setAttribute("aria-hidden", "true");

    boton.appendChild(elementoIcono);

    return boton;
}

/**
 * Construye las acciones disponibles para un producto.
 *
 * @param {Object} producto
 * @returns {HTMLTableCellElement}
 */

function crearAccionesProducto(producto) {
    const celda = document.createElement("td");

    const acciones = document.createElement("div");

    acciones.className = "table-actions";

    const editar = crearBotonAccionProducto(
        producto.id,
        "editar",
        `Editar ${producto.nombre}`,
        "bi-pencil-square",
        "btn-outline-primary"
    );

    const eliminar = crearBotonAccionProducto(
        producto.id,
        "eliminar",
        `Eliminar ${producto.nombre}`,
        "bi-trash",
        "btn-outline-danger"
    );

    acciones.append(editar, eliminar);

    celda.appendChild(acciones);

    return celda;
}

/**
 * Construye una fila de la tabla de productos.
 *
 * @param {Object} producto
 * @returns {HTMLTableRowElement}
 */

function crearFilaProducto(producto) {
    const fila = document.createElement("tr");

    fila.append(
        crearCeldaProducto(producto.id),

        crearCeldaNombreProducto(producto),

        crearCeldaProducto(producto.categoria),

        crearCeldaProducto(
            formatearPrecio(producto.precio)
        ),

        crearCeldaProducto(
            `${producto.tiempoPreparacion} min`
        )
    );

    const celdaEstado = document.createElement("td");

    celdaEstado.appendChild(
        crearIndicadorDisponibilidad(
            producto.disponible
        )
    );

    fila.appendChild(celdaEstado);

    fila.appendChild(
        crearAccionesProducto(producto)
    );

    return fila;
}

/**
 * Presenta un mensaje cuando no existen productos.
 *
 * @param {HTMLElement} tabla
 */

function mostrarTablaProductosVacia(tabla) {
    const fila = document.createElement("tr");

    const celda = document.createElement("td");

    celda.colSpan = 7;

    celda.className = "text-center text-muted py-5";

    const icono = document.createElement("i");

    icono.className = "bi bi-box-seam fs-2 d-block mb-3";

    icono.setAttribute("aria-hidden", "true");

    const mensaje = document.createElement("div");

    mensaje.textContent = listarProductos().length === 0
        ? "Todavía no existen productos registrados."
        : "No se encontraron productos con los filtros seleccionados.";

    celda.append(icono, mensaje);

    fila.appendChild(celda);

    tabla.appendChild(fila);
}

/**
 * Actualiza la tabla según los filtros seleccionados.
 */

function renderizarTablaProductos() {
    const tabla = document.getElementById(
        "tablaProductos"
    );

    if (!tabla) {
        return;
    }

    const busqueda = document
        .getElementById("buscarProducto").value;

    const categoria = document
        .getElementById("filtroCategoria").value;

    const estado = document
        .getElementById("filtroDisponibilidad").value;

    const productos = filtrarProductos(
        busqueda,
        categoria,
        estado
    );

    tabla.replaceChildren();

    if (productos.length === 0) {
        mostrarTablaProductosVacia(tabla);

    } else {
        const fragmento = document.createDocumentFragment();

        productos.forEach(producto => {
            fragmento.appendChild(
                crearFilaProducto(producto)
            );
        });

        tabla.appendChild(fragmento);
    }

    document.getElementById("contadorProductos")
        .textContent =
        `Mostrando ${productos.length} de ` +
        `${listarProductos().length} productos registrados.`;
}

/**
 * Configura los eventos de búsqueda y filtrado.
 */

function configurarFiltrosProductos() {
    document
        .getElementById("buscarProducto")
        .addEventListener(
            "input",
            renderizarTablaProductos
        );

    document
        .getElementById("filtroCategoria")
        .addEventListener(
            "change",
            renderizarTablaProductos
        );

    document
        .getElementById("filtroDisponibilidad")
        .addEventListener(
            "change",
            renderizarTablaProductos
        );
}

/**
 * Presenta mensajes de confirmación o error.
 *
 * @param {string} mensaje
 * @param {string} tipo
 */

function mostrarMensajeProductos(
    mensaje,
    tipo = "success"
) {
    const alerta = document.getElementById(
        "mensajeProductos"
    );

    if (!alerta) {
        return;
    }

    alerta.className = `alert alert-${tipo}`;

    alerta.textContent = mensaje;
}


/* ========================================
   FORMULARIO MODAL DE PRODUCTOS
======================================== */

/**
 * Construye el formulario reutilizable de productos.
 *
 * @param {HTMLElement} contenedor
 */

function crearModalProducto(contenedor) {
    const plantilla = document.createElement("div");

    plantilla.innerHTML = `
        <div
            class="modal fade"
            id="modalProducto"
            tabindex="-1"
            aria-labelledby="tituloModalProducto"
            aria-hidden="true">

            <div class="modal-dialog modal-lg
                        modal-dialog-centered
                        modal-dialog-scrollable">

                <div class="modal-content">

                    <div class="modal-header">

                        <h2
                            class="modal-title fs-5"
                            id="tituloModalProducto">
                            Nuevo producto
                        </h2>

                        <button
                            type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Cerrar">
                        </button>

                    </div>

                    <form id="formularioProducto">

                        <div class="modal-body">

                            <input
                                type="hidden"
                                id="idProducto">

                            <div
                                id="mensajeFormularioProducto"
                                class="alert d-none"
                                role="alert">
                            </div>

                            <div class="row g-3">

                                <!-- Nombre del producto -->

                                <div class="col-12">

                                    <label
                                        for="nombreProducto"
                                        class="form-label">
                                        Nombre del producto *
                                    </label>

                                    <input
                                        type="text"
                                        class="form-control"
                                        id="nombreProducto"
                                        minlength="3"
                                        maxlength="100"
                                        placeholder="Ej. Lomo a lo pobre"
                                        required>

                                </div>

                                <!-- Descripción -->

                                <div class="col-12">

                                    <label
                                        for="descripcionProducto"
                                        class="form-label">
                                        Descripción *
                                    </label>

                                    <textarea
                                        class="form-control"
                                        id="descripcionProducto"
                                        rows="3"
                                        minlength="5"
                                        maxlength="300"
                                        placeholder="Describe los ingredientes y características del producto"
                                        required></textarea>

                                    <div class="form-text">
                                        Máximo 300 caracteres.
                                    </div>

                                </div>

                                <!-- Categoría -->

                                <div class="col-12 col-md-6">

                                    <label
                                        for="categoriaProducto"
                                        class="form-label">
                                        Categoría *
                                    </label>

                                    <select
                                        class="form-select"
                                        id="categoriaProducto"
                                        required>

                                        <option value="">
                                            Seleccionar categoría
                                        </option>

                                    </select>

                                </div>

                                <!-- Precio -->

                                <div class="col-12 col-md-6">

                                    <label
                                        for="precioProducto"
                                        class="form-label">
                                        Precio de venta *
                                    </label>

                                    <div class="input-group">

                                        <span class="input-group-text">
                                            $
                                        </span>

                                        <input
                                            type="number"
                                            class="form-control"
                                            id="precioProducto"
                                            min="1"
                                            max="1000000"
                                            step="1"
                                            placeholder="12990"
                                            required>

                                        <span class="input-group-text">
                                            CLP
                                        </span>

                                    </div>

                                </div>

                                <!-- Tiempo de preparación -->

                                <div class="col-12 col-md-6">

                                    <label
                                        for="tiempoProducto"
                                        class="form-label">
                                        Tiempo de preparación *
                                    </label>

                                    <div class="input-group">

                                        <input
                                            type="number"
                                            class="form-control"
                                            id="tiempoProducto"
                                            min="0"
                                            max="180"
                                            step="1"
                                            placeholder="25"
                                            required>

                                        <span class="input-group-text">
                                            min
                                        </span>

                                    </div>

                                </div>

                                <!-- Disponibilidad -->

                                <div class="col-12 col-md-6">

                                    <label
                                        for="disponibilidadProducto"
                                        class="form-label">
                                        Disponibilidad *
                                    </label>

                                    <select
                                        class="form-select"
                                        id="disponibilidadProducto"
                                        required>

                                        <option value="disponible">
                                            Disponible
                                        </option>

                                        <option value="no-disponible">
                                            No disponible
                                        </option>

                                    </select>

                                </div>

                                <!-- Imagen del producto -->

                                <div class="col-12">

                                    <label
                                        for="imagenProducto"
                                        class="form-label">
                                        Ruta de imagen
                                    </label>

                                    <input
                                        type="text"
                                        class="form-control"
                                        id="imagenProducto"
                                        maxlength="150"
                                        placeholder="img/lomo-a-lo-pobre.jpg">

                                    <div class="form-text">
                                        Campo opcional. Utiliza una
                                        imagen de la carpeta img.
                                    </div>

                                </div>

                                <div class="col-12">

                                    <small class="text-muted">
                                        (*) Campos obligatorios.
                                    </small>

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
                                class="btn btn-principal px-4">

                                <i class="bi bi-check-lg me-2"></i>
                                Guardar producto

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

    cargarCategoriasFormularioProducto();

    document
        .getElementById("formularioProducto")
        .addEventListener(
            "submit",
            procesarFormularioProducto
        );

    const modal = document.getElementById(
        "modalProducto"
    );

    modal.addEventListener("shown.bs.modal", () => {
        document
            .getElementById("nombreProducto")
            .focus();
    });

    modal.addEventListener("hidden.bs.modal", () => {
        bootstrap.Modal.getInstance(modal)?.dispose();
    });
}

/**
 * Carga las categorías en el formulario.
 */

function cargarCategoriasFormularioProducto() {
    const selector = document.getElementById(
        "categoriaProducto"
    );

    CATEGORIAS_PRODUCTOS.forEach(categoria => {
        const opcion = document.createElement("option");

        opcion.value = categoria;
        opcion.textContent = categoria;

        selector.appendChild(opcion);
    });
}

/**
 * Restablece los campos y mensajes del formulario.
 */

function limpiarFormularioProducto() {
    document
        .getElementById("formularioProducto")
        .reset();

    document.getElementById("idProducto").value = "";

    const alerta = document.getElementById(
        "mensajeFormularioProducto"
    );

    alerta.className = "alert d-none";
    alerta.textContent = "";
}

/**
 * Abre el formulario de registro.
 */

function abrirModalNuevoProducto() {
    limpiarFormularioProducto();

    actualizarTexto(
        "tituloModalProducto",
        "Registrar nuevo producto"
    );

    document
        .getElementById("disponibilidadProducto")
        .value = "disponible";

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modalProducto")
    );

    modal.show();
}

/**
 * Abre el formulario de edición.
 *
 * @param {number} id
 */

function abrirModalEditarProducto(id) {
    const producto = buscarProductoPorId(id);

    if (!producto) {
        mostrarMensajeProductos(
            "El producto seleccionado no existe.",
            "danger"
        );

        return;
    }

    limpiarFormularioProducto();

    actualizarTexto(
        "tituloModalProducto",
        "Editar producto"
    );

    document.getElementById("idProducto").value =
        producto.id;

    document.getElementById("nombreProducto").value =
        producto.nombre;

    document.getElementById("descripcionProducto").value =
        producto.descripcion;

    document.getElementById("categoriaProducto").value =
        producto.categoria;

    document.getElementById("precioProducto").value =
        producto.precio;

    document.getElementById("tiempoProducto").value =
        producto.tiempoPreparacion;

    document.getElementById("imagenProducto").value =
        producto.imagen || "";

    document
        .getElementById("disponibilidadProducto")
        .value = producto.disponible
            ? "disponible"
            : "no-disponible";

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modalProducto")
    );

    modal.show();
}

/**
 * Recupera los datos ingresados en el formulario.
 *
 * @returns {Object}
 */

function obtenerDatosFormularioProducto() {
    return {
        nombre: document
            .getElementById("nombreProducto")
            .value.trim(),

        descripcion: document
            .getElementById("descripcionProducto")
            .value.trim(),

        categoria: document
            .getElementById("categoriaProducto")
            .value,

        precio: document
            .getElementById("precioProducto")
            .value,

        tiempoPreparacion: document
            .getElementById("tiempoProducto")
            .value,

        imagen: document
            .getElementById("imagenProducto")
            .value.trim(),

        disponible: document
            .getElementById("disponibilidadProducto")
            .value === "disponible"
    };
}

/**
 * Procesa la creación o modificación del producto.
 *
 * @param {Event} evento
 */

function procesarFormularioProducto(evento) {
    evento.preventDefault();

    const id = document.getElementById(
        "idProducto"
    ).value;

    const datos = obtenerDatosFormularioProducto();

    const resultado = id === ""
        ? crearProducto(datos)
        : actualizarProducto(Number(id), datos);

    if (!resultado.exito) {
        const alerta = document.getElementById(
            "mensajeFormularioProducto"
        );

        alerta.className = "alert alert-danger";
        alerta.textContent = resultado.mensaje;

        return;
    }

    const modal = bootstrap.Modal.getInstance(
        document.getElementById("modalProducto")
    );

    if (modal) {
        modal.hide();
    }

    renderizarTablaProductos();

    actualizarIndicadores();

    mostrarMensajeProductos(resultado.mensaje);
}

/**
 * Configura los eventos de creación y edición.
 */

function configurarAccionesProductos() {
    document
        .getElementById("btnNuevoProducto")
        .addEventListener(
            "click",
            abrirModalNuevoProducto
        );

    document
        .getElementById("tablaProductos")
        .addEventListener("click", evento => {

            const boton = evento.target.closest(
                "button[data-accion-producto]"
            );

            if (!boton || boton.disabled) {
                return;
            }

            const id = Number(boton.dataset.id);

            const accion = boton.dataset.accionProducto;

            if (accion === "editar") {
                abrirModalEditarProducto(id);

            } else if (accion === "eliminar") {
                abrirModalEliminarProducto(id);
            }

        });
}


/* ========================================
   ELIMINACIÓN DE PRODUCTOS
======================================== */

/**
 * Construye el modal de confirmación de eliminación.
 *
 * @param {HTMLElement} contenedor
 */

function crearModalEliminarProducto(contenedor) {
    const plantilla = document.createElement("div");

    plantilla.innerHTML = `
        <div
            class="modal fade"
            id="modalEliminarProducto"
            tabindex="-1"
            aria-labelledby="tituloEliminarProducto"
            aria-hidden="true">

            <div class="modal-dialog modal-dialog-centered">

                <div class="modal-content">

                    <div class="modal-header">

                        <h2
                            class="modal-title fs-5"
                            id="tituloEliminarProducto">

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
                            ¿Deseas eliminar este producto?
                        </h5>

                        <p
                            class="fw-semibold"
                            id="nombreEliminarProducto">
                        </p>

                        <p class="text-muted mb-0">
                            Esta acción es permanente y no
                            podrá deshacerse.
                        </p>

                        <input
                            type="hidden"
                            id="idEliminarProducto">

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
                            id="btnConfirmarEliminarProducto">

                            <i class="bi bi-trash me-2"></i>
                            Eliminar producto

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
        .getElementById("btnConfirmarEliminarProducto")
        .addEventListener(
            "click",
            confirmarEliminarProducto
        );

    const modal = document.getElementById(
        "modalEliminarProducto"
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
 * Abre la confirmación de eliminación.
 *
 * @param {number} id
 */

function abrirModalEliminarProducto(id) {
    const producto = buscarProductoPorId(id);

    if (!producto) {
        mostrarMensajeProductos(
            "El producto seleccionado no existe.",
            "danger"
        );

        return;
    }

    if (productoTieneDependencias(id)) {
        mostrarMensajeProductos(
            "El producto tiene recetas o pedidos asociados. " +
            "Puedes modificar su disponibilidad.",
            "warning"
        );

        return;
    }

    document.getElementById("idEliminarProducto")
        .value = producto.id;

    document.getElementById("nombreEliminarProducto")
        .textContent = producto.nombre;

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modalEliminarProducto")
    );

    modal.show();
}

/**
 * Ejecuta la eliminación del producto seleccionado.
 */

function confirmarEliminarProducto() {
    const id = Number(
        document.getElementById("idEliminarProducto").value
    );

    const resultado = eliminarProducto(id);

    const modal = bootstrap.Modal.getInstance(
        document.getElementById("modalEliminarProducto")
    );

    if (modal) {
        modal.hide();
    }

    if (!resultado.exito) {
        mostrarMensajeProductos(
            resultado.mensaje,
            "danger"
        );

        return;
    }

    renderizarTablaProductos();

    actualizarIndicadores();

    mostrarMensajeProductos(resultado.mensaje);
}
