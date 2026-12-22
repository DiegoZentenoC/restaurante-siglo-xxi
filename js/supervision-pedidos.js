
"use strict";

/* =====================================================
   SUPERVISIÓN ADMINISTRATIVA DE PEDIDOS
   Restaurante Siglo XXI
===================================================== */

/**
 * Genera la interfaz de supervisión de pedidos.
 *
 * @param {HTMLElement} contenedor
 */
function mostrarSupervisionPedidos(contenedor) {

    contenedor.innerHTML = `

        <div class="content-card">

            <h2 class="section-title mb-3">

                <i class="bi bi-receipt me-2"></i>

                Supervisión de pedidos

            </h2>

            <p class="text-muted">

                Consulta y supervisa los pedidos
                registrados en el restaurante.

            </p>

            <div class="row g-3 mb-4">

                <div class="col-6 col-xl">

                    <div class="indicador-modulo">

                        <span>Total pedidos</span>

                        <h3 id="adminTotalPedidos">0</h3>

                    </div>

                </div>

                <div class="col-6 col-xl">

                    <div class="indicador-modulo">

                        <span>Pendientes</span>

                        <h3 id="adminPedidosPendientes"
                            class="text-warning">0</h3>

                    </div>

                </div>

                <div class="col-6 col-xl">

                    <div class="indicador-modulo">

                        <span>En preparación</span>

                        <h3 id="adminPedidosPreparacion"
                            class="text-primary">0</h3>

                    </div>

                </div>

                <div class="col-6 col-xl">

                    <div class="indicador-modulo">

                        <span>Listos</span>

                        <h3 id="adminPedidosListos"
                            class="text-success">0</h3>

                    </div>

                </div>

                <div class="col-6 col-xl">

                    <div class="indicador-modulo">

                        <span>Pagados</span>

                        <h3 id="adminPedidosPagados"
                            class="text-success">0</h3>

                    </div>

                </div>

            </div>

            <div class="row g-3 mb-4">

                <div class="col-12 col-md-6">

                    <label for="buscarPedidoAdmin"
                           class="form-label">

                        Buscar pedido

                    </label>

                    <input type="search"
                           id="buscarPedidoAdmin"
                           class="form-control"
                           placeholder="Número, cliente o mesa">

                </div>

                <div class="col-12 col-md-4">

                    <label for="filtroEstadoPedidoAdmin"
                           class="form-label">

                        Estado del pedido

                    </label>

                    <select id="filtroEstadoPedidoAdmin"
                            class="form-select">

                        <option value="">
                            Todos los estados
                        </option>

                        <option value="pendiente">
                            Pendiente
                        </option>

                        <option value="en-preparacion">
                            En preparación
                        </option>

                        <option value="listo">
                            Listo
                        </option>

                        <option value="entregado">
                            Entregado
                        </option>

                        <option value="pagado">
                            Pagado
                        </option>

                        <option value="cancelado">
                            Cancelado
                        </option>

                    </select>

                </div>

                <div class="col-12 col-md-2
                            d-flex align-items-end">

                    <button type="button"
                            id="btnActualizarPedidosAdmin"
                            class="btn btn-outline-secondary w-100">

                        <i class="bi bi-arrow-clockwise me-1"></i>

                        Actualizar

                    </button>

                </div>

            </div>

            <div class="table-responsive">

                <table class="table align-middle">

                    <thead>

                        <tr>

                            <th>Pedido</th>
                            <th>Cliente</th>
                            <th>Mesa</th>
                            <th>Fecha</th>
                            <th>Total</th>
                            <th>Estado</th>
                            <th>Acciones</th>

                        </tr>

                    </thead>

                    <tbody id="tablaPedidosAdmin">

                        <tr>

                            <td colspan="7"
                                class="text-center text-muted py-4">

                                Cargando pedidos...

                            </td>

                        </tr>

                    </tbody>

                </table>

            </div>

            <p id="contadorPedidosAdmin"
               class="text-muted mb-0">

                Mostrando 0 pedidos.

            </p>

        </div>

    `;

    crearModalDetallePedidoAdmin(contenedor);

    actualizarIndicadoresPedidosAdmin();

    renderizarTablaPedidosAdmin();

    configurarFiltrosPedidosAdmin();

    configurarAccionesPedidosAdmin();

}


/**
 * Actualiza los indicadores de supervisión
 * utilizando los pedidos registrados.
 */
function actualizarIndicadoresPedidosAdmin() {

    const pedidos = listarPedidos();

    const pendientes = pedidos.filter(
        pedido => pedido.estado === ESTADOS_PEDIDOS.PENDIENTE
    ).length;

    const preparacion = pedidos.filter(
        pedido => pedido.estado === ESTADOS_PEDIDOS.PREPARACION
    ).length;

    const listos = pedidos.filter(
        pedido => pedido.estado === ESTADOS_PEDIDOS.LISTO
    ).length;

    const pagados = pedidos.filter(
        pedido => pedido.estado === ESTADOS_PEDIDOS.PAGADO
    ).length;

    actualizarTexto(
        "adminTotalPedidos",
        pedidos.length
    );

    actualizarTexto(
        "adminPedidosPendientes",
        pendientes
    );

    actualizarTexto(
        "adminPedidosPreparacion",
        preparacion
    );

    actualizarTexto(
        "adminPedidosListos",
        listos
    );

    actualizarTexto(
        "adminPedidosPagados",
        pagados
    );

}


/**
 * Genera una etiqueta visual según el estado del pedido.
 *
 * @param {string} estado
 * @returns {HTMLElement}
 */
function crearEstadoPedidoAdmin(estado) {

    const estados = {
        "pendiente": ["Pendiente", "warning text-dark"],
        "en-preparacion": ["En preparación", "primary"],
        "listo": ["Listo", "success"],
        "entregado": ["Entregado", "info text-dark"],
        "pagado": ["Pagado", "success"],
        "cancelado": ["Cancelado", "danger"]
    };

    const [nombre, color] = estados[estado] ||
        ["Desconocido", "secondary"];

    const etiqueta = document.createElement("span");

    etiqueta.className = `badge bg-${color}`;

    etiqueta.textContent = nombre;

    return etiqueta;

}


/**
 * Genera una fila para la tabla de pedidos.
 *
 * @param {Object} pedido
 * @returns {HTMLTableRowElement}
 */
function crearFilaPedidoAdmin(pedido) {

    const fila = document.createElement("tr");

    const fecha = new Date(
        pedido.fechaCreacion
    ).toLocaleDateString("es-CL");

    const datos = [
        pedido.numero,
        pedido.nombreCliente,
        `Mesa ${String(pedido.numeroMesa).padStart(2, "0")}`,
        fecha,
        formatearPrecio(pedido.total)
    ];

    datos.forEach(dato => {

        const celda = document.createElement("td");

        celda.textContent = dato;

        fila.appendChild(celda);

    });

    const celdaEstado = document.createElement("td");

    celdaEstado.appendChild(
        crearEstadoPedidoAdmin(pedido.estado)
    );

    fila.appendChild(celdaEstado);

    const celdaAcciones = document.createElement("td");

    const botonDetalle = document.createElement("button");

    botonDetalle.type = "button";

    botonDetalle.className =
        "btn btn-sm btn-outline-secondary";

    botonDetalle.dataset.id = pedido.id;

    botonDetalle.dataset.accionPedidoAdmin = "detalle";

    botonDetalle.title = "Ver detalle del pedido";

    botonDetalle.setAttribute(
        "aria-label",
        `Ver detalle del pedido ${pedido.numero}`
    );

    botonDetalle.innerHTML =
        '<i class="bi bi-eye"></i>';

    celdaAcciones.appendChild(botonDetalle);

    fila.appendChild(celdaAcciones);

    return fila;

}


/**
 * Renderiza los pedidos registrados en la tabla.
 */
function renderizarTablaPedidosAdmin() {

    const tabla = document.getElementById(
        "tablaPedidosAdmin"
    );

    const pedidos = obtenerPedidosFiltradosAdmin();

    tabla.replaceChildren();

    if (pedidos.length === 0) {

        tabla.innerHTML = `
            <tr>
                <td colspan="7"
                    class="text-center text-muted py-4">
                    No se encontraron pedidos con los filtros seleccionados.
                </td>
            </tr>
        `;

    } else {

        const fragmento = document.createDocumentFragment();

        pedidos.forEach(pedido => {

            fragmento.appendChild(
                crearFilaPedidoAdmin(pedido)
            );

        });

        tabla.appendChild(fragmento);

    }

    actualizarTexto(
        "contadorPedidosAdmin",
        `Mostrando ${pedidos.length} pedido(s).`
    );

}


/**
 * Obtiene los pedidos según los filtros seleccionados.
 *
 * @returns {Array}
 */
function obtenerPedidosFiltradosAdmin() {

    const busqueda = document.getElementById(
        "buscarPedidoAdmin"
    ).value.trim().toLowerCase();

    const estado = document.getElementById(
        "filtroEstadoPedidoAdmin"
    ).value;

    return listarPedidos().filter(pedido => {

        const numeroMesa = String(
            pedido.numeroMesa
        ).padStart(2, "0");

        const coincideBusqueda = [

            pedido.numero,
            pedido.nombreCliente,
            `Mesa ${numeroMesa}`,
            String(pedido.numeroMesa)

        ].some(valor =>
            String(valor).toLowerCase().includes(busqueda)
        );

        const coincideEstado =
            estado === "" || pedido.estado === estado;

        return coincideBusqueda && coincideEstado;

    });

}


/**
 * Configura los filtros y la actualización
 * de la supervisión administrativa.
 */
function configurarFiltrosPedidosAdmin() {

    document.getElementById(
        "buscarPedidoAdmin"
    ).addEventListener(
        "input",
        renderizarTablaPedidosAdmin
    );

    document.getElementById(
        "filtroEstadoPedidoAdmin"
    ).addEventListener(
        "change",
        renderizarTablaPedidosAdmin
    );

    document.getElementById(
        "btnActualizarPedidosAdmin"
    ).addEventListener("click", () => {

        actualizarIndicadoresPedidosAdmin();

        renderizarTablaPedidosAdmin();

    });

}


/**
 * Crea la ventana de detalle de pedidos.
 *
 * @param {HTMLElement} contenedor
 */
function crearModalDetallePedidoAdmin(contenedor) {

    const modal = document.createElement("div");

    modal.className = "modal fade";

    modal.id = "modalDetallePedidoAdmin";

    modal.tabIndex = -1;

    modal.setAttribute(
        "aria-labelledby",
        "tituloDetallePedidoAdmin"
    );

    modal.innerHTML = `

        <div class="modal-dialog modal-lg
                    modal-dialog-centered
                    modal-dialog-scrollable">

            <div class="modal-content">

                <div class="modal-header">

                    <h5 class="modal-title"
                        id="tituloDetallePedidoAdmin">

                        Detalle del pedido

                    </h5>

                    <button type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Cerrar">
                    </button>

                </div>

                <div class="modal-body">

                    <div class="row g-3 mb-4">

                        <div class="col-md-6">

                            <small class="text-muted">
                                Cliente
                            </small>

                            <p id="detalleClienteAdmin"
                               class="fw-semibold mb-0"></p>

                        </div>

                        <div class="col-md-6">

                            <small class="text-muted">
                                Mesa
                            </small>

                            <p id="detalleMesaAdmin"
                               class="fw-semibold mb-0"></p>

                        </div>

                        <div class="col-md-6">

                            <small class="text-muted">
                                Fecha del pedido
                            </small>

                            <p id="detalleFechaAdmin"
                               class="mb-0"></p>

                        </div>

                        <div class="col-md-6">

                            <small class="text-muted">
                                Estado
                            </small>

                            <div id="detalleEstadoAdmin"></div>

                        </div>

                    </div>

                    <h6 class="section-title mb-3">
                        Productos solicitados
                    </h6>

                    <div class="table-responsive">

                        <table class="table align-middle">

                            <thead>

                                <tr>

                                    <th>Producto</th>
                                    <th>Cantidad</th>
                                    <th>Precio unitario</th>
                                    <th>Subtotal</th>

                                </tr>

                            </thead>

                            <tbody id="detalleProductosAdmin">
                            </tbody>

                        </table>

                    </div>

                    <hr>

                    <div class="d-flex
                                justify-content-between
                                align-items-center mb-3">

                        <strong>Total del pedido</strong>

                        <h4 id="detalleTotalAdmin"
                            class="text-success mb-0"></h4>

                    </div>

                    <div class="alert alert-light border mb-0">

                        <i class="bi bi-credit-card me-2"></i>

                        Método de pago:

                        <strong id="detalleMetodoPagoAdmin">
                        </strong>

                    </div>

                </div>

                <div class="modal-footer">

                    <button type="button"
                            class="btn btn-outline-secondary"
                            data-bs-dismiss="modal">

                        Cerrar

                    </button>

                </div>

            </div>

        </div>

    `;

    contenedor.appendChild(modal);

    modal.addEventListener("hide.bs.modal", () => {

        const elementoActivo = document.activeElement;

        if (modal.contains(elementoActivo)) {

            elementoActivo.blur();

        }

    });

    modal.addEventListener("hidden.bs.modal", () => {

        bootstrap.Modal.getInstance(modal)?.dispose();

    });

}


/**
 * Abre el detalle de un pedido registrado.
 *
 * @param {number} id
 */
function abrirDetallePedidoAdmin(id) {

    const pedido = buscarPedidoPorId(id);

    if (!pedido) {

        alert("El pedido seleccionado no existe.");

        return;

    }

    actualizarTexto(
        "tituloDetallePedidoAdmin",
        `Detalle del pedido ${pedido.numero}`
    );

    actualizarTexto(
        "detalleClienteAdmin",
        pedido.nombreCliente
    );

    actualizarTexto(
        "detalleMesaAdmin",
        `Mesa ${String(pedido.numeroMesa).padStart(2, "0")}`
    );

    actualizarTexto(
        "detalleFechaAdmin",
        new Date(pedido.fechaCreacion)
            .toLocaleString("es-CL")
    );

    actualizarTexto(
        "detalleTotalAdmin",
        formatearPrecio(pedido.total)
    );

    actualizarTexto(
        "detalleMetodoPagoAdmin",
        pedido.metodoPago || "Pendiente de pago"
    );

    const estado = document.getElementById(
        "detalleEstadoAdmin"
    );

    estado.replaceChildren(
        crearEstadoPedidoAdmin(pedido.estado)
    );

    const tabla = document.getElementById(
        "detalleProductosAdmin"
    );

    tabla.replaceChildren();

    pedido.detalles.forEach(detalle => {

        const fila = document.createElement("tr");

        const datos = [

            detalle.nombre,
            detalle.cantidad,
            formatearPrecio(detalle.precioUnitario),
            formatearPrecio(detalle.subtotal)

        ];

        datos.forEach(dato => {

            const celda = document.createElement("td");

            celda.textContent = dato;

            fila.appendChild(celda);

        });

        tabla.appendChild(fila);

    });

    const modal = document.getElementById(
        "modalDetallePedidoAdmin"
    );

    bootstrap.Modal.getOrCreateInstance(modal).show();

}


/**
 * Configura las acciones de la tabla de pedidos.
 */
function configurarAccionesPedidosAdmin() {

    document.getElementById(
        "tablaPedidosAdmin"
    ).addEventListener("click", evento => {

        const boton = evento.target.closest(
            "button[data-accion-pedido-admin]"
        );

        if (!boton || boton.disabled) {

            return;

        }

        const id = Number(boton.dataset.id);

        if (boton.dataset.accionPedidoAdmin === "detalle") {

            abrirDetallePedidoAdmin(id);

        }

    });

}
