
"use strict";

/* ========================================
   RESTAURANTE SIGLO XXI
   MÓDULO DE FINANZAS
======================================== */

/**
 * Formatea un monto en pesos chilenos.
 */
function formatearMontoFinanzas(monto) {

    return new Intl.NumberFormat("es-CL", {

        style: "currency",
        currency: "CLP",
        maximumFractionDigits: 0

    }).format(monto);

}

/**
 * Obtiene la fecha local en formato YYYY-MM-DD.
 */
function obtenerFechaLocalFinanzas(fecha = new Date()) {

    const anio = fecha.getFullYear();

    const mes = String(
        fecha.getMonth() + 1
    ).padStart(2, "0");

    const dia = String(
        fecha.getDate()
    ).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;

}

/**
 * Recupera los movimientos financieros.
 */
function listarMovimientosFinanzas() {

    return obtenerDatos(
        STORAGE_KEYS.FINANZAS
    );

}

/**
 * Recupera los pedidos listos pendientes de pago.
 */
function obtenerPedidosPorCobrar() {

    return listarPedidos().filter(

        pedido => pedido.estado === "listo"

    );

}

/**
 * Calcula los indicadores financieros del día.
 */
function obtenerIndicadoresFinanzas() {

    const hoy = obtenerFechaLocalFinanzas();

    const movimientos = listarMovimientosFinanzas();

    const movimientosDia = movimientos.filter(

        movimiento => movimiento.fecha === hoy

    );

    const ingresos = movimientosDia

        .filter(
            movimiento => movimiento.tipo === "ingreso"
        )

        .reduce(
            (total, movimiento) =>
                total + Number(movimiento.monto),
            0
        );

    const egresos = movimientosDia

        .filter(
            movimiento => movimiento.tipo === "egreso"
        )

        .reduce(
            (total, movimiento) =>
                total + Number(movimiento.monto),
            0
        );

    return {

        ingresos,

        egresos,

        utilidad: ingresos - egresos,

        pedidosPorCobrar:
            obtenerPedidosPorCobrar().length

    };

}

/**
 * Actualiza los indicadores del panel.
 */
function actualizarIndicadoresFinanzas() {

    const indicadores = obtenerIndicadoresFinanzas();

    document.getElementById(
        "ingresosDia"
    ).textContent = formatearMontoFinanzas(
        indicadores.ingresos
    );

    document.getElementById(
        "egresosDia"
    ).textContent = formatearMontoFinanzas(
        indicadores.egresos
    );

    const utilidad = document.getElementById(
        "utilidadDia"
    );

    utilidad.textContent = formatearMontoFinanzas(
        indicadores.utilidad
    );

    utilidad.classList.toggle(
        "text-success",
        indicadores.utilidad >= 0
    );

    utilidad.classList.toggle(
        "text-danger",
        indicadores.utilidad < 0
    );

    document.getElementById(
        "pedidosPorCobrar"
    ).textContent = indicadores.pedidosPorCobrar;

}

/**
 * Configura el cierre de sesión.
 */
function configurarCierreSesionFinanzas() {

    document.getElementById(
        "btnCerrarSesion"
    ).addEventListener("click", () => {

        if (confirm("¿Deseas cerrar sesión?")) {

            cerrarSesion();

        }

    });

}

/**
 * Inicializa el perfil de finanzas.
 */
function inicializarFinanzas() {

    const sesion = protegerRuta(
        ROLES.FINANZAS
    );

    if (!sesion) {

        return;

    }

    document.getElementById(
        "nombreUsuario"
    ).textContent = sesion.nombre;

    configurarCierreSesionFinanzas();

    actualizarIndicadoresFinanzas();

    document.getElementById(
        "btnRegistrarPago"
    ).addEventListener(
        "click",
        mostrarFormularioPago
    );

    document.getElementById(
        "btnRegistrarEgreso"
    ).addEventListener(
        "click",
        mostrarFormularioEgreso
    );

    document.getElementById(
        "btnMovimientos"
    ).addEventListener(
        "click",
        mostrarMovimientosFinanzas
    );
    document.getElementById(
        "btnBalance"
    ).addEventListener(
        "click",
        mostrarBalanceFinanzas
    );

}


document.addEventListener(

    "DOMContentLoaded",

    inicializarFinanzas

);


/* ========================================
   REGISTRO DE PAGOS
======================================== */

/**
 * Métodos de pago disponibles.
 */
const METODOS_PAGO = Object.freeze([

    "Efectivo",
    "Tarjeta de débito",
    "Tarjeta de crédito",
    "Transferencia"

]);

/**
 * Registra el pago de un pedido y actualiza
 * los movimientos financieros y las mesas.
 *
 * @param {number} pedidoId Identificador del pedido.
 * @param {string} metodoPago Método seleccionado.
 * @returns {Object} Resultado de la operación.
 */
function registrarPagoPedido(pedidoId, metodoPago) {

    const sesion = obtenerSesion();

    if (!sesion || sesion.rol !== ROLES.FINANZAS) {

        return {
            exito: false,
            mensaje: "No tienes permisos para registrar pagos."
        };

    }

    if (!METODOS_PAGO.includes(metodoPago)) {

        return {
            exito: false,
            mensaje: "Selecciona un método de pago válido."
        };

    }

    const pedidos = listarPedidos();

    const pedido = pedidos.find(

        item => Number(item.id) === Number(pedidoId)

    );

    if (!pedido || pedido.estado !== "listo") {

        return {
            exito: false,
            mensaje: "El pedido no está disponible para cobro."
        };

    }

    const movimientos = listarMovimientosFinanzas();

    const pagoExistente = movimientos.some(

        movimiento =>
            movimiento.tipo === "ingreso" &&
            Number(movimiento.pedidoId) === Number(pedidoId)

    );

    if (pagoExistente) {

        return {
            exito: false,
            mensaje: "Este pedido ya tiene un pago registrado."
        };

    }

    const monto = Number(pedido.total);

    if (!Number.isFinite(monto) || monto <= 0) {

        return {
            exito: false,
            mensaje: "El monto del pedido no es válido."
        };

    }

    const mesas = obtenerDatos(STORAGE_KEYS.MESAS);

    const mesa = mesas.find(

        item => Number(item.id) === Number(pedido.mesaId)

    );

    if (!mesa) {

        return {
            exito: false,
            mensaje: "No se encontró la mesa asociada."
        };

    }

    // Respaldos para revertir cambios ante errores.

    const respaldoMovimientos = structuredClone(movimientos);

    const respaldoPedidos = structuredClone(pedidos);

    const respaldoMesas = structuredClone(mesas);

    const fechaActual = new Date().toISOString();

    const movimiento = {

        id: generarId(movimientos),

        tipo: "ingreso",

        concepto: `Venta ${pedido.numero}`,

        categoria: "Ventas",

        pedidoId: pedido.id,

        monto: monto,

        metodoPago: metodoPago,

        fecha: obtenerFechaLocalFinanzas(),

        fechaCreacion: fechaActual,

        usuarioId: sesion.id

    };

    movimientos.push(movimiento);

    pedido.estado = "pagado";

    pedido.metodoPago = metodoPago;

    pedido.fechaPago = fechaActual;

    pedido.fechaModificacion = fechaActual;

    // Liberar la mesa si no tiene otros pedidos activos.

    const tienePedidosActivos = pedidos.some(

        item =>
            Number(item.mesaId) === Number(mesa.id) &&
            !["pagado", "cancelado"].includes(item.estado)

    );

    if (!tienePedidosActivos && mesa.estado === "ocupada") {

        mesa.estado = "disponible";

        mesa.fechaModificacion = fechaActual;

    }

    // Guardar los registros relacionados.

    const guardadoCorrecto =

        guardarDatos(STORAGE_KEYS.FINANZAS, movimientos) &&

        guardarDatos(STORAGE_KEYS.PEDIDOS, pedidos) &&

        guardarDatos(STORAGE_KEYS.MESAS, mesas);

    if (!guardadoCorrecto) {

        const restauracionCorrecta = [

            guardarDatos(
                STORAGE_KEYS.FINANZAS,
                respaldoMovimientos
            ),

            guardarDatos(
                STORAGE_KEYS.PEDIDOS,
                respaldoPedidos
            ),

            guardarDatos(
                STORAGE_KEYS.MESAS,
                respaldoMesas
            )

        ].every(resultado => resultado === true);

        return {

            exito: false,

            mensaje: restauracionCorrecta

                ? "No fue posible registrar el pago."

                : "Error de almacenamiento. Revisa los registros antes de continuar."

        };

    }

    return {

        exito: true,

        mensaje: `Pago del pedido ${pedido.numero} registrado correctamente.`,

        movimiento: movimiento

    };

}


/* ========================================
   INTERFAZ DE REGISTRO DE PAGOS
======================================== */

/**
 * Muestra mensajes de confirmación o error.
 */
function mostrarMensajeFinanzas(mensaje, tipo = "success") {

    const contenedor = document.getElementById(
        "mensajeFinanzas"
    );

    contenedor.className = `alert alert-${tipo} mb-3`;

    contenedor.textContent = mensaje;

}

/**
 * Muestra el formulario de registro de pagos.
 */
function mostrarFormularioPago() {

    const contenedor = document.getElementById(
        "contenidoFinanzas"
    );

    contenedor.innerHTML = `

        <h2 class="section-title mb-3">

            <i class="bi bi-credit-card me-2"></i>

            Registrar pago de pedido

        </h2>

        <p class="text-muted">

            Selecciona un pedido listo para registrar
            su pago.

        </p>

        <form id="formularioPago">

            <div class="row g-3 mb-4">

                <div class="col-12 col-md-6">

                    <label for="pedidoPago"
                           class="form-label">

                        Pedido pendiente de cobro *

                    </label>

                    <select id="pedidoPago"
                            class="form-select"
                            required>

                        <option value="">

                            Seleccionar pedido

                        </option>

                    </select>

                </div>

                <div class="col-12 col-md-6">

                    <label for="metodoPago"
                           class="form-label">

                        Método de pago *

                    </label>

                    <select id="metodoPago"
                            class="form-select"
                            required>

                        <option value="">

                            Seleccionar método

                        </option>

                    </select>

                </div>

            </div>

            <div id="detallePedidoPago"
                 class="border rounded p-3 mb-4">

                <p class="text-muted mb-0">

                    Selecciona un pedido para consultar
                    su información.

                </p>

            </div>

            <div class="d-flex justify-content-end
                        align-items-center gap-3 mb-4">

                <strong>Total por cobrar:</strong>

                <strong id="totalPedidoPago"
                        class="fs-3 text-success">

                    $0

                </strong>

            </div>

            <button type="submit"
                    id="btnConfirmarPago"
                    class="btn btn-confirmar"
                    disabled>

                <i class="bi bi-check-circle me-2"></i>

                Confirmar pago

            </button>

        </form>

    `;

    const selectorPedido = document.getElementById(
        "pedidoPago"
    );

    const selectorMetodo = document.getElementById(
        "metodoPago"
    );

    const pedidos = obtenerPedidosPorCobrar();

    pedidos.forEach(pedido => {

        const opcion = document.createElement("option");

        opcion.value = pedido.id;

        opcion.textContent =

            `${pedido.numero} - Mesa ${pedido.numeroMesa} - ` +

            formatearMontoFinanzas(pedido.total);

        selectorPedido.appendChild(opcion);

    });

    METODOS_PAGO.forEach(metodo => {

        const opcion = document.createElement("option");

        opcion.value = metodo;

        opcion.textContent = metodo;

        selectorMetodo.appendChild(opcion);

    });

    if (pedidos.length === 0) {

        selectorPedido.disabled = true;

        mostrarMensajeFinanzas(

            "No existen pedidos pendientes de cobro.",

            "info"

        );

    }

    selectorPedido.addEventListener(

        "change",

        actualizarDetallePago

    );

    selectorMetodo.addEventListener(

        "change",

        actualizarDetallePago

    );

    document.getElementById(
        "formularioPago"
    ).addEventListener(

        "submit",

        procesarFormularioPago

    );

}

/**
 * Actualiza el detalle del pedido seleccionado.
 */
function actualizarDetallePago() {

    const id = Number(

        document.getElementById("pedidoPago").value

    );

    const metodo = document.getElementById(
        "metodoPago"
    ).value;

    const pedido = obtenerPedidosPorCobrar().find(

        item => Number(item.id) === id

    );

    const detalle = document.getElementById(
        "detallePedidoPago"
    );

    const total = document.getElementById(
        "totalPedidoPago"
    );

    const boton = document.getElementById(
        "btnConfirmarPago"
    );

    detalle.replaceChildren();

    if (!pedido) {

        detalle.textContent =

            "Selecciona un pedido para consultar su información.";

        total.textContent = formatearMontoFinanzas(0);

        boton.disabled = true;

        return;

    }

    const titulo = document.createElement("h5");

    titulo.textContent =

        `${pedido.numero} - Mesa ${pedido.numeroMesa}`;

    detalle.appendChild(titulo);

    const lista = document.createElement("ul");

    lista.className = "mb-0";

    pedido.detalles.forEach(producto => {

        const elemento = document.createElement("li");

        elemento.textContent =

            `${producto.cantidad} × ${producto.nombre}`;

        lista.appendChild(elemento);

    });

    detalle.appendChild(lista);

    total.textContent = formatearMontoFinanzas(

        pedido.total

    );

    boton.disabled = !METODOS_PAGO.includes(metodo);

}

/**
 * Procesa la confirmación del pago.
 */
function procesarFormularioPago(evento) {

    evento.preventDefault();

    const id = Number(

        document.getElementById("pedidoPago").value

    );

    const metodo = document.getElementById(
        "metodoPago"
    ).value;

    if (!confirm("¿Confirmas el registro de este pago?")) {

        return;

    }

    const resultado = registrarPagoPedido(id, metodo);

    if (!resultado.exito) {

        mostrarMensajeFinanzas(

            resultado.mensaje,

            "danger"

        );

        return;

    }

    actualizarIndicadoresFinanzas();

    mostrarFormularioPago();

    mostrarMensajeFinanzas(resultado.mensaje);

}


/* ==========================================
   REGISTRO DE EGRESOS
========================================== */

const CATEGORIAS_EGRESOS = Object.freeze([
    "Abastecimiento",
    "Servicios básicos",
    "Remuneraciones",
    "Arriendo",
    "Mantenimiento",
    "Transporte",
    "Otros"
]);

/**
 * Valida y registra un egreso del restaurante.
 * @param {Object} datos Datos del egreso.
 * @returns {Object} Resultado de la operación.
 */
function registrarEgreso(datos) {

    const sesion = obtenerSesion();

    if (!sesion || sesion.rol !== ROLES.FINANZAS) {
        return {
            exito: false,
            mensaje: "No tienes permisos para registrar egresos."
        };
    }

    const concepto = String(datos.concepto ?? "").trim();
    const monto = Number(datos.monto);
    const fecha = String(datos.fecha ?? "");
    const categoria = datos.categoria;
    const metodoPago = datos.metodoPago;

    if (concepto.length < 3 || concepto.length > 150) {
        return {
            exito: false,
            mensaje: "El concepto debe contener entre 3 y 150 caracteres."
        };
    }

    if (!CATEGORIAS_EGRESOS.includes(categoria)) {
        return {
            exito: false,
            mensaje: "Selecciona una categoría válida."
        };
    }

    if (!Number.isSafeInteger(monto) || monto <= 0) {
        return {
            exito: false,
            mensaje: "El monto debe ser un número entero superior a cero."
        };
    }

    const fechaValida = new Date(`${fecha}T00:00:00Z`);

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
        Number.isNaN(fechaValida.getTime()) ||
        fechaValida.toISOString().slice(0, 10) !== fecha
    ) {
        return {
            exito: false,
            mensaje: "Ingresa una fecha válida."
        };
    }

    if (!Object.values(METODOS_PAGO).includes(metodoPago)) {
        return {
            exito: false,
            mensaje: "Selecciona un método de pago válido."
        };
    }

    const movimientos = obtenerDatos(
        STORAGE_KEYS.FINANZAS
    );

    const egreso = {
        id: generarId(movimientos),
        tipo: "egreso",
        concepto: concepto,
        categoria: categoria,
        pedidoId: null,
        monto: monto,
        metodoPago: metodoPago,
        fecha: fecha,
        fechaCreacion: new Date().toISOString(),
        usuarioId: sesion.id,
        observaciones: String(
            datos.observaciones ?? ""
        ).trim()
    };

    if (!guardarDatos(
        STORAGE_KEYS.FINANZAS,
        [...movimientos, egreso]
    )) {
        return {
            exito: false,
            mensaje: "No fue posible registrar el egreso."
        };
    }

    return {
        exito: true,
        mensaje: "Egreso registrado correctamente.",
        movimiento: egreso
    };
}


/* ==========================================
   FORMULARIO DE EGRESOS
========================================== */

/**
 * Genera el formulario de registro de egresos.
 * @param {HTMLElement} contenedor
 */
function mostrarFormularioEgreso() {

    const contenedor = document.getElementById(
        "contenidoFinanzas"
    );

    const fechaActual = new Date()
        .toLocaleDateString("sv-SE");

    contenedor.innerHTML = `

        <div class="content-card">

            <h5 class="section-title mb-3">
                <i class="bi bi-wallet2 me-2"></i>
                Registrar egreso
            </h5>

            <p class="text-muted">
                Registra los gastos operacionales
                del restaurante.
            </p>

            <div id="mensajeEgreso"
                 class="alert d-none"
                 role="alert">
            </div>

            <form id="formularioEgreso">

                <div class="row g-3">

                    <div class="col-12">

                        <label for="conceptoEgreso"
                               class="form-label">
                            Concepto del egreso *
                        </label>

                        <input type="text"
                               class="form-control"
                               id="conceptoEgreso"
                               minlength="3"
                               maxlength="150"
                               placeholder="Ej. Compra de insumos"
                               required>

                    </div>

                    <div class="col-md-6">

                        <label for="categoriaEgreso"
                               class="form-label">
                            Categoría *
                        </label>

                        <select class="form-select"
                                id="categoriaEgreso"
                                required>

                            <option value="">
                                Seleccionar categoría
                            </option>

                        </select>

                    </div>

                    <div class="col-md-6">

                        <label for="montoEgreso"
                               class="form-label">
                            Monto *
                        </label>

                        <div class="input-group">

                            <span class="input-group-text">
                                $
                            </span>

                            <input type="number"
                                   class="form-control"
                                   id="montoEgreso"
                                   min="1"
                                   step="1"
                                   placeholder="15000"
                                   required>

                        </div>

                    </div>

                    <div class="col-md-6">

                        <label for="fechaEgreso"
                               class="form-label">
                            Fecha *
                        </label>

                        <input type="date"
                               class="form-control"
                               id="fechaEgreso"
                               value="${fechaActual}"
                               required>

                    </div>

                    <div class="col-md-6">

                        <label for="metodoPagoEgreso"
                               class="form-label">
                            Método de pago *
                        </label>

                        <select class="form-select"
                                id="metodoPagoEgreso"
                                required>

                            <option value="">
                                Seleccionar método
                            </option>

                        </select>

                    </div>

                    <div class="col-12">

                        <label for="observacionesEgreso"
                               class="form-label">
                            Observaciones
                        </label>

                        <textarea class="form-control"
                                  id="observacionesEgreso"
                                  rows="3"
                                  maxlength="300"
                                  placeholder="Información adicional del gasto"></textarea>

                    </div>

                    <div class="col-12">

                        <button type="submit"
                                class="btn btn-confirmar">

                            <i class="bi bi-check-circle me-2"></i>
                            Registrar egreso

                        </button>

                    </div>

                </div>

            </form>

        </div>

    `;

    const selectorCategoria = document.getElementById(
        "categoriaEgreso"
    );

    CATEGORIAS_EGRESOS.forEach(categoria => {

        const opcion = document.createElement("option");

        opcion.value = categoria;
        opcion.textContent = categoria;

        selectorCategoria.appendChild(opcion);

    });

    const selectorMetodo = document.getElementById(
        "metodoPagoEgreso"
    );

    METODOS_PAGO.forEach(metodo => {

        const opcion = document.createElement("option");

        opcion.value = metodo;
        opcion.textContent = metodo;

        selectorMetodo.appendChild(opcion);

    });

    // Evita el envío del formulario hasta conectar
    // la lógica de registro en el siguiente paso.
    document.getElementById("formularioEgreso")
        .addEventListener(
            "submit",
            procesarFormularioEgreso
        );

}


/**
 * Procesa el formulario de registro de egresos.
 * @param {Event} evento Evento de envío.
 */
function procesarFormularioEgreso(evento) {

    evento.preventDefault();

    const formulario = evento.currentTarget;

    const datos = {
        concepto: document.getElementById(
            "conceptoEgreso"
        ).value.trim(),

        categoria: document.getElementById(
            "categoriaEgreso"
        ).value,

        monto: Number(document.getElementById(
            "montoEgreso"
        ).value),

        fecha: document.getElementById(
            "fechaEgreso"
        ).value,

        metodoPago: document.getElementById(
            "metodoPagoEgreso"
        ).value,

        observaciones: document.getElementById(
            "observacionesEgreso"
        ).value.trim()
    };

    const resultado = registrarEgreso(datos);

    const mensaje = document.getElementById(
        "mensajeEgreso"
    );

    mensaje.className = resultado.exito
        ? "alert alert-success"
        : "alert alert-danger";

    mensaje.textContent = resultado.mensaje;

    if (!resultado.exito) {
        return;
    }

    formulario.reset();

    document.getElementById("fechaEgreso").value =
        new Date().toLocaleDateString("sv-SE");

    actualizarIndicadoresFinanzas();

}


/* ==========================================
   HISTORIAL DE MOVIMIENTOS FINANCIEROS
========================================== */

/**
 * Muestra el historial de movimientos financieros.
 */
function mostrarMovimientosFinanzas() {

    const contenedor = document.getElementById(
        "contenidoFinanzas"
    );

    contenedor.innerHTML = `

        <h2 class="section-title mb-3">

            <i class="bi bi-list-ul me-2"></i>
            Historial de movimientos

        </h2>

        <p class="text-muted">

            Consulta los ingresos y egresos
            registrados en el restaurante.

        </p>

        <div class="row g-3 mb-4">

            <div class="col-12 col-md-4">

                <label for="filtroTipoMovimiento"
                       class="form-label">

                    Tipo de movimiento

                </label>

                <select id="filtroTipoMovimiento"
                        class="form-select">

                    <option value="">Todos</option>
                    <option value="ingreso">Ingresos</option>
                    <option value="egreso">Egresos</option>

                </select>

            </div>

            <div class="col-12 col-md-4">

                <label for="filtroFechaDesde"
                       class="form-label">

                    Desde

                </label>

                <input type="date"
                       id="filtroFechaDesde"
                       class="form-control">

            </div>

            <div class="col-12 col-md-4">

                <label for="filtroFechaHasta"
                       class="form-label">

                    Hasta

                </label>

                <input type="date"
                       id="filtroFechaHasta"
                       class="form-control">

            </div>

        </div>

        <div id="mensajeFiltroMovimientos"
             class="alert alert-warning d-none"
             role="alert">
        </div>

        <div class="row g-3 mb-4">

            <div class="col-12 col-md-4">

                <div class="indicador-modulo">

                    <i class="bi bi-graph-up-arrow
                              text-success fs-3"></i>

                    <span>Total ingresos</span>

                    <strong id="totalIngresosMovimientos"
                            class="text-success fs-4">
                        $0
                    </strong>

                </div>

            </div>

            <div class="col-12 col-md-4">

                <div class="indicador-modulo">

                    <i class="bi bi-graph-down-arrow
                              text-danger fs-3"></i>

                    <span>Total egresos</span>

                    <strong id="totalEgresosMovimientos"
                            class="text-danger fs-4">
                        $0
                    </strong>

                </div>

            </div>

            <div class="col-12 col-md-4">

                <div class="indicador-modulo">

                    <i class="bi bi-wallet2 fs-3"></i>

                    <span>Saldo financiero</span>

                    <strong id="saldoMovimientos"
                            class="fs-4">
                        $0
                    </strong>

                </div>

            </div>

        </div>

        <div class="table-responsive">

            <table class="table align-middle">

                <thead>

                    <tr>
                        <th>Fecha</th>
                        <th>Concepto</th>
                        <th>Categoría</th>
                        <th>Tipo</th>
                        <th>Método de pago</th>
                        <th class="text-end">Monto</th>
                    </tr>

                </thead>

                <tbody id="tablaMovimientosFinanzas">
                </tbody>

            </table>

        </div>

        <small id="contadorMovimientosFinanzas"
               class="text-muted">
        </small>

    `;

    [
        "filtroTipoMovimiento",
        "filtroFechaDesde",
        "filtroFechaHasta"

    ].forEach(id => {

        document.getElementById(id)
            .addEventListener(
                "change",
                renderizarMovimientosFinanzas
            );

    });

    renderizarMovimientosFinanzas();

}


/**
 * Renderiza los movimientos y actualiza
 * los indicadores según los filtros.
 */
function renderizarMovimientosFinanzas() {

    const tipo = document.getElementById(
        "filtroTipoMovimiento"
    ).value;

    const desde = document.getElementById(
        "filtroFechaDesde"
    ).value;

    const hasta = document.getElementById(
        "filtroFechaHasta"
    ).value;

    const mensaje = document.getElementById(
        "mensajeFiltroMovimientos"
    );

    const rangoInvalido =
        desde && hasta && desde > hasta;

    mensaje.classList.toggle(
        "d-none",
        !rangoInvalido
    );

    mensaje.textContent = rangoInvalido
        ? "La fecha inicial no puede superar la fecha final."
        : "";

    const movimientos = rangoInvalido
        ? []
        : filtrarMovimientosFinanzas(
            tipo,
            desde,
            hasta
        );

    const resumen = calcularResumenMovimientos(
        movimientos
    );

    const formatoMoneda = new Intl.NumberFormat(
        "es-CL",
        {
            style: "currency",
            currency: "CLP"
        }
    );

    document.getElementById(
        "totalIngresosMovimientos"
    ).textContent = formatoMoneda.format(
        resumen.ingresos
    );

    document.getElementById(
        "totalEgresosMovimientos"
    ).textContent = formatoMoneda.format(
        resumen.egresos
    );

    const saldo = document.getElementById(
        "saldoMovimientos"
    );

    saldo.textContent = formatoMoneda.format(
        resumen.saldo
    );

    saldo.classList.toggle(
        "text-success",
        resumen.saldo >= 0
    );

    saldo.classList.toggle(
        "text-danger",
        resumen.saldo < 0
    );

    const tabla = document.getElementById(
        "tablaMovimientosFinanzas"
    );

    tabla.replaceChildren();

    if (movimientos.length === 0) {

        const fila = tabla.insertRow();

        const celda = fila.insertCell();

        celda.colSpan = 6;

        celda.className =
            "text-center text-muted py-4";

        celda.textContent =
            "No existen movimientos para los filtros seleccionados.";

    } else {

        movimientos.forEach(movimiento => {

            const fila = tabla.insertRow();

            const esIngreso =
                movimiento.tipo === "ingreso";

            const datos = [

                movimiento.fecha
                    .split("-")
                    .reverse()
                    .join("-"),

                movimiento.concepto,

                movimiento.categoria,

                esIngreso ? "Ingreso" : "Egreso",

                movimiento.metodoPago,

                formatoMoneda.format(
                    movimiento.monto
                )

            ];

            datos.forEach((dato, indice) => {

                const celda = fila.insertCell();

                celda.textContent = dato ?? "—";

                if (indice === 3) {

                    celda.className = esIngreso
                        ? "text-success fw-semibold"
                        : "text-danger fw-semibold";

                }

                if (indice === 5) {

                    celda.className = esIngreso
                        ? "text-end text-success fw-bold"
                        : "text-end text-danger fw-bold";

                }

            });

        });

    }

    document.getElementById(
        "contadorMovimientosFinanzas"
    ).textContent =
        `Mostrando ${movimientos.length} movimientos.`;

}


/* ==========================================
   BALANCE FINANCIERO
========================================== */

/**
 * Genera la interfaz del balance financiero.
 */
function mostrarBalanceFinanzas() {

    const contenedor = document.getElementById(
        "contenidoFinanzas"
    );

    const fechaActual = new Date()
        .toLocaleDateString("sv-SE");

    contenedor.innerHTML = `

        <h2 class="section-title mb-3">

            <i class="bi bi-bar-chart me-2"></i>

            Balance financiero

        </h2>

        <p class="text-muted">

            Consulta los resultados financieros
            diarios y mensuales del restaurante.

        </p>

        <div class="row g-3 mb-4">

            <div class="col-12 col-md-6">

                <label for="periodoBalance"
                       class="form-label">

                    Período de consulta

                </label>

                <select id="periodoBalance"
                        class="form-select">

                    <option value="diario">
                        Diario
                    </option>

                    <option value="mensual">
                        Mensual
                    </option>

                </select>

            </div>

            <div class="col-12 col-md-6">

                <label for="fechaBalance"
                       class="form-label">

                    Fecha seleccionada

                </label>

                <input type="date"
                       id="fechaBalance"
                       class="form-control"
                       value="${fechaActual}">

            </div>

        </div>

        <div class="row g-3 mb-4">

            <div class="col-12 col-md-6 col-xl-3">

                <div class="metric-card">

                    <i class="bi bi-graph-up-arrow
                              text-success fs-3"></i>

                    <p class="text-muted mt-2">
                        Total ingresos
                    </p>

                    <h3 id="balanceIngresos"
                        class="text-success">

                        $0

                    </h3>

                </div>

            </div>

            <div class="col-12 col-md-6 col-xl-3">

                <div class="metric-card">

                    <i class="bi bi-graph-down-arrow
                              text-danger fs-3"></i>

                    <p class="text-muted mt-2">
                        Total egresos
                    </p>

                    <h3 id="balanceEgresos"
                        class="text-danger">

                        $0

                    </h3>

                </div>

            </div>

            <div class="col-12 col-md-6 col-xl-3">

                <div class="metric-card">

                    <i class="bi bi-wallet2 fs-3"></i>

                    <p class="text-muted mt-2">
                        Resultado neto
                    </p>

                    <h3 id="balanceUtilidad">

                        $0

                    </h3>

                </div>

            </div>

            <div class="col-12 col-md-6 col-xl-3">

                <div class="metric-card">

                    <i class="bi bi-percent fs-3"></i>

                    <p class="text-muted mt-2">
                        Margen sobre ingresos
                    </p>

                    <h3 id="balanceMargen">

                        —

                    </h3>

                </div>

            </div>

        </div>

        <div class="alert alert-info">

            <i class="bi bi-info-circle me-2"></i>

            El resultado neto corresponde a la
            diferencia entre los ingresos y
            egresos registrados durante el
            período seleccionado.

        </div>

        <div class="border rounded p-4">

            <h5 class="section-title mb-4">

                Comparación financiera

            </h5>

            <p class="mb-2">Ingresos</p>

            <div class="progress mb-3"
                 style="height: 25px;">

                <div id="barraIngresos"
                     class="progress-bar bg-success"
                     role="progressbar"
                     aria-label="Ingresos"
                     style="width: 0%">

                </div>

            </div>

            <p class="mb-2">Egresos</p>

            <div class="progress mb-3"
                 style="height: 25px;">

                <div id="barraEgresos"
                     class="progress-bar bg-danger"
                     role="progressbar"
                     aria-label="Egresos"
                     style="width: 0%">

                </div>

            </div>

            <p class="mb-2">Resultado neto</p>

            <div class="progress"
                 style="height: 25px;">

                <div id="barraUtilidad"
                     class="progress-bar"
                     role="progressbar"
                     aria-label="Resultado neto"
                     style="width: 0%">

                </div>

            </div>

        </div>

        <p id="cantidadMovimientosBalance"
           class="text-muted mt-3 mb-0">

        </p>

    `;

    configurarControlesBalance();

    actualizarBalanceFinanzas();

}


/**
 * Actualiza los indicadores del balance financiero.
 */
function actualizarBalanceFinanzas() {

    const periodo = document.getElementById(
        "periodoBalance"
    ).value;

    const fecha = document.getElementById(
        "fechaBalance"
    ).value;

    if (!fecha) {

        return;

    }

    const balance = calcularBalanceFinanzas(
        periodo,
        fecha
    );

    const formatoMoneda = new Intl.NumberFormat(
        "es-CL",
        {
            style: "currency",
            currency: "CLP",
            maximumFractionDigits: 0
        }
    );

    document.getElementById(
        "balanceIngresos"
    ).textContent = formatoMoneda.format(
        balance.ingresos
    );

    document.getElementById(
        "balanceEgresos"
    ).textContent = formatoMoneda.format(
        balance.egresos
    );

    const utilidad = document.getElementById(
        "balanceUtilidad"
    );

    utilidad.textContent = formatoMoneda.format(
        balance.utilidad
    );

    utilidad.classList.toggle(
        "text-success",
        balance.utilidad >= 0
    );

    utilidad.classList.toggle(
        "text-danger",
        balance.utilidad < 0
    );

    document.getElementById(
        "balanceMargen"
    ).textContent = balance.margen === null
            ? "—"
            : balance.margen.toLocaleString(
                "es-CL",
                {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }
            ) + "%";

    document.getElementById(
        "cantidadMovimientosBalance"
    ).textContent =
        `Movimientos registrados: ${balance.cantidad}`;

    actualizarBarrasBalance(balance);

}


/**
 * Actualiza la comparación gráfica del balance.
 *
 * @param {Object} balance
 */
function actualizarBarrasBalance(balance) {

    const maximo = Math.max(
        balance.ingresos,
        balance.egresos,
        Math.abs(balance.utilidad),
        1
    );

    const barras = [

        {
            id: "barraIngresos",
            valor: balance.ingresos
        },

        {
            id: "barraEgresos",
            valor: balance.egresos
        },

        {
            id: "barraUtilidad",
            valor: balance.utilidad
        }

    ];

    const formatoMoneda = new Intl.NumberFormat(
        "es-CL",
        {
            style: "currency",
            currency: "CLP"
        }
    );

    barras.forEach(item => {

        const barra = document.getElementById(
            item.id
        );

        const porcentaje =
            Math.abs(item.valor) / maximo * 100;

        barra.style.width = `${porcentaje}%`;

        barra.setAttribute(
            "aria-valuenow",
            porcentaje.toFixed(2)
        );

        barra.setAttribute("aria-valuemin", "0");

        barra.setAttribute("aria-valuemax", "100");

        barra.setAttribute(
            "aria-valuetext",
            formatoMoneda.format(item.valor)
        );

        barra.textContent = item.valor !== 0
            ? formatoMoneda.format(item.valor)
            : "";

    });

    const barraUtilidad = document.getElementById(
        "barraUtilidad"
    );

    barraUtilidad.classList.toggle(
        "bg-success",
        balance.utilidad >= 0
    );

    barraUtilidad.classList.toggle(
        "bg-danger",
        balance.utilidad < 0
    );

}


/**
 * Configura los controles del balance financiero.
 */
function configurarControlesBalance() {

    const periodo = document.getElementById(
        "periodoBalance"
    );

    const fecha = document.getElementById(
        "fechaBalance"
    );

    periodo.addEventListener("change", () => {

        const fechaActual = new Date()
            .toLocaleDateString("sv-SE");

        if (periodo.value === "mensual") {

            fecha.type = "month";

            fecha.value = fechaActual.slice(0, 7);

        } else {

            fecha.type = "date";

            fecha.value = fechaActual;

        }

        actualizarBalanceFinanzas();

    });

    fecha.addEventListener(
        "change",
        actualizarBalanceFinanzas
    );

}
