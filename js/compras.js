
/**
 * Restaurante Siglo XXI
 * Módulo de órdenes de compra.
 *
 * Gestiona el abastecimiento y la relación
 * entre proveedores e inventario.
 */

"use strict";

/* ========================================
   CONSTANTES DE ÓRDENES DE COMPRA
======================================== */

const IVA_COMPRAS = 0.19;

const ESTADOS_COMPRAS = Object.freeze({
    PENDIENTE: "pendiente",
    ENVIADA: "enviada",
    RECEPCIONADA: "recepcionada",
    CANCELADA: "cancelada"
});

const NOMBRES_ESTADOS_COMPRAS = Object.freeze({
    pendiente: "Pendiente",
    enviada: "Enviada",
    recepcionada: "Recepcionada",
    cancelada: "Cancelada"
});

/* ========================================
   CONSULTAS DE ÓRDENES DE COMPRA
======================================== */

/**
 * Obtiene todas las órdenes registradas.
 *
 * @returns {Array}
 */

function listarCompras() {
    return obtenerDatos(STORAGE_KEYS.COMPRAS);
}

/**
 * Busca una orden por su identificador.
 *
 * @param {number} id
 * @returns {Object|null}
 */

function buscarCompraPorId(id) {
    return listarCompras().find(
        compra => compra.id === Number(id)
    ) || null;
}

/**
 * Obtiene los proveedores disponibles
 * para nuevas órdenes de compra.
 *
 * @returns {Array}
 */

function obtenerProveedoresParaCompras() {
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
 * Formatea el número de una orden.
 *
 * @param {number} id
 * @returns {string}
 */

function formatearNumeroCompra(id) {
    return `OC-${String(id).padStart(4, "0")}`;
}

/**
 * Genera un identificador consecutivo.
 *
 * Conserva la numeración histórica.
 *
 * @returns {number}
 */

function generarIdCompra() {
    const clave = "sigloXXI_ultimoIdCompra";

    const ultimoId = Number(
        obtenerDatos(clave, 0)
    ) || 0;

    const mayorId = listarCompras().reduce(
        (maximo, compra) =>
            Math.max(maximo, compra.id),
        0
    );

    const nuevoId =
        Math.max(ultimoId, mayorId) + 1;

    if (!Number.isSafeInteger(nuevoId)) {
        throw new Error(
            "Identificador de compra inválido."
        );
    }

    if (!guardarDatos(clave, nuevoId)) {
        throw new Error(
            "No fue posible generar la orden."
        );
    }

    return nuevoId;
}

/* ========================================
   CÁLCULO DE MONTOS
======================================== */

/**
 * Calcula el subtotal de un insumo.
 *
 * @param {number} cantidad
 * @param {number} precioUnitario
 * @returns {number}
 */

function calcularSubtotalDetalleCompra(
    cantidad,
    precioUnitario
) {
    const unidades = Number(cantidad);

    const precio = Number(precioUnitario);

    if (
        !Number.isFinite(unidades) ||
        !Number.isFinite(precio) ||
        unidades <= 0 ||
        precio <= 0 ||
        !Number.isInteger(precio)
    ) {
        return 0;
    }

    return Math.round(unidades * precio);
}

/**
 * Calcula los montos de una orden.
 *
 * @param {Array} detalles
 * @returns {Object}
 */

function calcularTotalesCompra(detalles) {
    const subtotal = detalles.reduce(
        (total, detalle) =>

            total +
            calcularSubtotalDetalleCompra(
                detalle.cantidad,
                detalle.precioUnitario
            ),

        0
    );

    const iva = Math.round(
        subtotal * IVA_COMPRAS
    );

    return {
        subtotal,
        iva,
        total: subtotal + iva
    };
}

/* ========================================
   FILTROS DE ÓRDENES DE COMPRA
======================================== */

/**
 * Filtra las órdenes registradas.
 *
 * @param {string} busqueda
 * @param {string} proveedorId
 * @param {string} estado
 * @returns {Array}
 */

function filtrarCompras(
    busqueda = "",
    proveedorId = "",
    estado = ""
) {
    const termino = busqueda
        .trim()
        .toLowerCase();

    return listarCompras()
        .filter(compra => {

            const proveedor =
                buscarProveedorPorId(
                    compra.proveedorId
                );

            const nombreProveedor =
                proveedor?.razonSocial ||
                compra.nombreProveedor ||
                "";

            const coincideBusqueda =
                compra.numero
                    .toLowerCase()
                    .includes(termino) ||

                nombreProveedor
                    .toLowerCase()
                    .includes(termino);

            const coincideProveedor =
                proveedorId === "" ||

                compra.proveedorId ===
                Number(proveedorId);

            const coincideEstado =
                estado === "" ||

                compra.estado === estado;

            return (
                coincideBusqueda &&
                coincideProveedor &&
                coincideEstado
            );
        })
        .sort((a, b) => b.id - a.id);
}

/* ========================================
   INDICADORES DE COMPRAS
======================================== */

/**
 * Obtiene los indicadores generales.
 *
 * @returns {Object}
 */

function obtenerIndicadoresCompras() {
    const compras = listarCompras();

    return {
        total: compras.length,

        pendientes: compras.filter(
            compra =>
                compra.estado ===
                ESTADOS_COMPRAS.PENDIENTE
        ).length,

        enviadas: compras.filter(
            compra =>
                compra.estado ===
                ESTADOS_COMPRAS.ENVIADA
        ).length,

        recepcionadas: compras.filter(
            compra =>
                compra.estado ===
                ESTADOS_COMPRAS.RECEPCIONADA
        ).length,

        canceladas: compras.filter(
            compra =>
                compra.estado ===
                ESTADOS_COMPRAS.CANCELADA
        ).length,

        montoRecepcionado: compras
            .filter(
                compra =>
                    compra.estado ===
                    ESTADOS_COMPRAS.RECEPCIONADA
            )
            .reduce(
                (total, compra) =>
                    total + compra.total,
                0
            )
    };
}


/* ========================================
   VALIDACIÓN DE ÓRDENES DE COMPRA
======================================== */

/**
 * Comprueba que una fecha sea válida.
 *
 * @param {string} fecha
 * @returns {boolean}
 */

function validarFechaCompra(fecha) {
    if (
        typeof fecha !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fecha)
    ) {
        return false;
    }

    const valor = new Date(
        `${fecha}T00:00:00Z`
    );

    return (
        !Number.isNaN(valor.getTime()) &&
        valor.toISOString().slice(0, 10) === fecha
    );
}

/**
 * Valida los datos de una orden de compra.
 *
 * @param {Object} datos
 * @returns {Object}
 */

function validarDatosCompra(datos) {

    const proveedor = buscarProveedorPorId(
        datos.proveedorId
    );

    if (!proveedor || !proveedor.activo) {
        return {
            exito: false,
            mensaje: "Selecciona un proveedor activo."
        };
    }

    if (!validarFechaCompra(datos.fechaEmision)) {
        return {
            exito: false,
            mensaje: "La fecha de emisión no es válida."
        };
    }

    if (
        !validarFechaCompra(
            datos.fechaEstimadaRecepcion
        )
    ) {
        return {
            exito: false,
            mensaje: "La fecha estimada de recepción no es válida."
        };
    }

    if (
        datos.fechaEstimadaRecepcion <
        datos.fechaEmision
    ) {
        return {
            exito: false,
            mensaje: "La recepción no puede ser anterior a la emisión."
        };
    }

    if (
        !Array.isArray(datos.detalles) ||
        datos.detalles.length === 0
    ) {
        return {
            exito: false,
            mensaje: "Agrega al menos un insumo."
        };
    }

    const insumosRegistrados = new Set();

    for (const detalle of datos.detalles) {

        const insumo = buscarInsumoPorId(
            detalle.insumoId
        );

        if (!insumo || !insumo.activo) {
            return {
                exito: false,
                mensaje: "Uno de los insumos no está disponible."
            };
        }

        if (insumosRegistrados.has(insumo.id)) {
            return {
                exito: false,
                mensaje: `El insumo ${insumo.nombre} está duplicado.`
            };
        }

        insumosRegistrados.add(insumo.id);

        const cantidad = Number(
            detalle.cantidad
        );

        const precio = Number(
            detalle.precioUnitario
        );

        if (
            !Number.isFinite(cantidad) ||
            cantidad <= 0 ||
            cantidad > 100000 ||
            Math.abs(
                cantidad * 1000 -
                Math.round(cantidad * 1000)
            ) > 0.000001
        ) {
            return {
                exito: false,
                mensaje: `Cantidad inválida para ${insumo.nombre}.`
            };
        }

        if (
            insumo.unidad === "un" &&
            !Number.isInteger(cantidad)
        ) {
            return {
                exito: false,
                mensaje: `${insumo.nombre} requiere cantidades enteras.`
            };
        }

        if (
            !Number.isInteger(precio) ||
            precio <= 0 ||
            precio > 10000000
        ) {
            return {
                exito: false,
                mensaje: `Precio inválido para ${insumo.nombre}.`
            };
        }

        if (
            calcularSubtotalDetalleCompra(
                cantidad,
                precio
            ) <= 0
        ) {
            return {
                exito: false,
                mensaje: "El subtotal debe ser mayor que cero."
            };
        }
    }

    const observaciones = String(
        datos.observaciones ?? ""
    ).trim();

    if (observaciones.length > 500) {
        return {
            exito: false,
            mensaje: "Las observaciones no pueden superar los 500 caracteres."
        };
    }

    const totales = calcularTotalesCompra(
        datos.detalles
    );

    if (!Number.isSafeInteger(totales.total)) {
        return {
            exito: false,
            mensaje: "El monto de la orden supera el límite permitido."
        };
    }

    return {
        exito: true,
        mensaje: "Datos válidos."
    };
}


/* ========================================
   PREPARACIÓN DE DETALLES
======================================== */

/**
 * Normaliza los detalles de una compra.
 *
 * @param {Array} detalles
 * @returns {Array}
 */

function prepararDetallesCompra(detalles) {

    return detalles.map(detalle => {

        const insumo = buscarInsumoPorId(
            detalle.insumoId
        );

        const cantidad = Number(
            detalle.cantidad
        );

        const precioUnitario = Number(
            detalle.precioUnitario
        );

        return {

            insumoId: insumo.id,

            codigoInsumo: insumo.codigo,

            nombreInsumo: insumo.nombre,

            unidad: insumo.unidad,

            cantidad,

            precioUnitario,

            subtotal:
                calcularSubtotalDetalleCompra(
                    cantidad,
                    precioUnitario
                )
        };
    });
}


/* ========================================
   REGISTRO DE ÓRDENES DE COMPRA
======================================== */

/**
 * Registra una nueva orden de compra.
 *
 * @param {Object} datos
 * @returns {Object}
 */

function crearCompra(datos) {

    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para registrar compras."
        };
    }

    const validacion = validarDatosCompra(datos);

    if (!validacion.exito) {
        return validacion;
    }

    const sesion = obtenerSesion();

    const proveedor = buscarProveedorPorId(
        datos.proveedorId
    );

    const detalles = prepararDetallesCompra(
        datos.detalles
    );

    const totales = calcularTotalesCompra(
        detalles
    );

    let id;

    try {
        id = generarIdCompra();

    } catch (error) {
        return {
            exito: false,
            mensaje: error.message
        };
    }

    const compra = {

        id,

        numero: formatearNumeroCompra(id),

        proveedorId: proveedor.id,

        nombreProveedor: proveedor.razonSocial,

        usuarioId: sesion.id,

        nombreUsuario: sesion.nombre,

        fechaEmision: datos.fechaEmision,

        fechaEstimadaRecepcion:
            datos.fechaEstimadaRecepcion,

        estado: ESTADOS_COMPRAS.PENDIENTE,

        observaciones: String(
            datos.observaciones ?? ""
        ).trim(),

        detalles,

        subtotal: totales.subtotal,

        iva: totales.iva,

        total: totales.total,

        fechaRecepcion: null,

        fechaCreacion:
            new Date().toISOString(),

        fechaModificacion: null
    };

    const compras = listarCompras();

    compras.push(compra);

    if (
        !guardarDatos(
            STORAGE_KEYS.COMPRAS,
            compras
        )
    ) {
        return {
            exito: false,
            mensaje: "No fue posible guardar la orden de compra."
        };
    }

    return {
        exito: true,
        mensaje: `Orden ${compra.numero} registrada correctamente.`,
        compra
    };
}


/* ========================================
   MODIFICACIÓN DE ÓRDENES DE COMPRA
======================================== */

/**
 * Actualiza una orden pendiente.
 *
 * @param {number} id
 * @param {Object} datos
 * @returns {Object}
 */

function actualizarCompra(id, datos) {

    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para modificar compras."
        };
    }

    const compras = listarCompras();

    const indice = compras.findIndex(
        compra => compra.id === Number(id)
    );

    if (indice === -1) {
        return {
            exito: false,
            mensaje: "La orden de compra no existe."
        };
    }

    const compra = compras[indice];

    if (
        compra.estado !==
        ESTADOS_COMPRAS.PENDIENTE
    ) {
        return {
            exito: false,
            mensaje: "Solo se pueden modificar órdenes pendientes."
        };
    }

    const validacion = validarDatosCompra(datos);

    if (!validacion.exito) {
        return validacion;
    }

    const proveedor = buscarProveedorPorId(
        datos.proveedorId
    );

    const detalles = prepararDetallesCompra(
        datos.detalles
    );

    const totales = calcularTotalesCompra(
        detalles
    );

    compras[indice] = {

        ...compra,

        proveedorId: proveedor.id,

        nombreProveedor: proveedor.razonSocial,

        fechaEmision: datos.fechaEmision,

        fechaEstimadaRecepcion:
            datos.fechaEstimadaRecepcion,

        observaciones: String(
            datos.observaciones ?? ""
        ).trim(),

        detalles,

        subtotal: totales.subtotal,

        iva: totales.iva,

        total: totales.total,

        fechaModificacion:
            new Date().toISOString()
    };

    if (
        !guardarDatos(
            STORAGE_KEYS.COMPRAS,
            compras
        )
    ) {
        return {
            exito: false,
            mensaje: "No fue posible actualizar la orden."
        };
    }

    return {
        exito: true,
        mensaje: `Orden ${compra.numero} actualizada correctamente.`,
        compra: compras[indice]
    };
}


/* ========================================
   CAMBIOS DE ESTADO DE COMPRAS
======================================== */

/**
 * Cambia el estado de una orden de compra.
 *
 * @param {number} id
 * @param {string} nuevoEstado
 * @returns {Object}
 */

function cambiarEstadoCompra(id, nuevoEstado) {

    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para realizar esta operación."
        };
    }

    const compras = listarCompras();

    const indice = compras.findIndex(
        compra => compra.id === Number(id)
    );

    if (indice === -1) {
        return {
            exito: false,
            mensaje: "La orden de compra no existe."
        };
    }

    const compra = compras[indice];

    const transicionesPermitidas = {

        pendiente: ["enviada", "cancelada"],

        enviada: ["cancelada"],

        recepcionada: [],

        cancelada: []
    };

    const estadosPermitidos =
        transicionesPermitidas[compra.estado] || [];

    if (!estadosPermitidos.includes(nuevoEstado)) {
        return {
            exito: false,
            mensaje: "El cambio de estado no está permitido."
        };
    }

    if (nuevoEstado === ESTADOS_COMPRAS.ENVIADA) {

        const proveedor = buscarProveedorPorId(
            compra.proveedorId
        );

        if (!proveedor || !proveedor.activo) {
            return {
                exito: false,
                mensaje: "El proveedor no se encuentra activo."
            };
        }
    }

    const fecha = new Date().toISOString();

    compras[indice] = {

        ...compra,

        estado: nuevoEstado,

        fechaModificacion: fecha,

        ...(nuevoEstado === ESTADOS_COMPRAS.ENVIADA
            ? { fechaEnvio: fecha }
            : { fechaCancelacion: fecha })
    };

    if (
        !guardarDatos(
            STORAGE_KEYS.COMPRAS,
            compras
        )
    ) {
        return {
            exito: false,
            mensaje: "No fue posible actualizar el estado."
        };
    }

    return {
        exito: true,
        mensaje: `Orden ${compra.numero}: ${NOMBRES_ESTADOS_COMPRAS[nuevoEstado]}.`,
        compra: compras[indice]
    };
}

/**
 * Marca una orden como enviada.
 *
 * @param {number} id
 * @returns {Object}
 */

function enviarCompra(id) {
    return cambiarEstadoCompra(
        id,
        ESTADOS_COMPRAS.ENVIADA
    );
}

/**
 * Cancela una orden de compra.
 *
 * @param {number} id
 * @returns {Object}
 */

function cancelarCompra(id) {
    return cambiarEstadoCompra(
        id,
        ESTADOS_COMPRAS.CANCELADA
    );
}

/* ========================================
   RECEPCIÓN DE MERCADERÍA
======================================== */

/**
 * Recepciona una orden y actualiza el inventario.
 *
 * @param {number} id
 * @returns {Object}
 */

function recepcionarCompra(id) {

    if (!tienePermisoAdministrativo()) {
        return {
            exito: false,
            mensaje: "No tienes permisos para recepcionar compras."
        };
    }

    const compras = listarCompras();

    const indice = compras.findIndex(
        compra => compra.id === Number(id)
    );

    if (indice === -1) {
        return {
            exito: false,
            mensaje: "La orden de compra no existe."
        };
    }

    const compra = compras[indice];

    if (compra.estado !== ESTADOS_COMPRAS.ENVIADA) {
        return {
            exito: false,
            mensaje: "Solo se pueden recepcionar órdenes enviadas."
        };
    }

    if (
        !Array.isArray(compra.detalles) ||
        compra.detalles.length === 0
    ) {
        return {
            exito: false,
            mensaje: "La orden no contiene insumos."
        };
    }

    const inventarioOriginal = listarInsumos();

    const inventarioActualizado =
        inventarioOriginal.map(insumo => ({
            ...insumo
        }));

    const fecha = new Date().toISOString();

    const insumosProcesados = new Set();

    for (const detalle of compra.detalles) {

        const insumo = inventarioActualizado.find(
            item => item.id === Number(detalle.insumoId)
        );

        if (!insumo || !insumo.activo) {
            return {
                exito: false,
                mensaje: `El insumo ${detalle.nombreInsumo} no está disponible.`
            };
        }

        if (insumosProcesados.has(insumo.id)) {
            return {
                exito: false,
                mensaje: "La orden contiene insumos duplicados."
            };
        }

        insumosProcesados.add(insumo.id);

        const cantidad = Number(detalle.cantidad);

        const precio = Number(detalle.precioUnitario);

        if (
            !Number.isFinite(cantidad) ||
            cantidad <= 0 ||
            !Number.isSafeInteger(precio) ||
            precio <= 0 ||
            !Number.isFinite(insumo.stock) ||
            insumo.stock < 0 ||
            insumo.unidad !== detalle.unidad ||
            (insumo.unidad === "un" &&
                !Number.isInteger(cantidad))
        ) {
            return {
                exito: false,
                mensaje: "La orden contiene datos de inventario inválidos."
            };
        }

        const nuevoStock =
            Math.round(
                (insumo.stock + cantidad) * 1000
            ) / 1000;

        if (
            !Number.isSafeInteger(
                Math.round(nuevoStock * 1000)
            )
        ) {
            return {
                exito: false,
                mensaje: "La cantidad supera el límite permitido."
            };
        }

        insumo.stock = nuevoStock;

        insumo.costoUnitario = precio;

        insumo.fechaModificacion = fecha;
    }

    const sesion = obtenerSesion();

    compras[indice] = {

        ...compra,

        estado: ESTADOS_COMPRAS.RECEPCIONADA,

        fechaRecepcion: fecha,

        usuarioRecepcionId: sesion.id,

        nombreUsuarioRecepcion: sesion.nombre,

        fechaModificacion: fecha
    };

    // Guardar el inventario actualizado.

    if (
        !guardarDatos(
            STORAGE_KEYS.INVENTARIO,
            inventarioActualizado
        )
    ) {
        return {
            exito: false,
            mensaje: "No fue posible actualizar el inventario."
        };
    }

    // Guardar el nuevo estado de la orden.

    if (
        !guardarDatos(
            STORAGE_KEYS.COMPRAS,
            compras
        )
    ) {

        // Intentar restaurar el inventario original.

        const restaurado = guardarDatos(
            STORAGE_KEYS.INVENTARIO,
            inventarioOriginal
        );

        if (!restaurado) {
            console.error(
                "Error crítico: revisar consistencia del inventario."
            );

            return {
                exito: false,
                mensaje: "Error de consistencia. Revisa el inventario antes de continuar."
            };
        }

        return {
            exito: false,
            mensaje: "No fue posible guardar la recepción. Se restauró el inventario."
        };
    }

    return {
        exito: true,
        mensaje: `Orden ${compra.numero} recepcionada. Inventario actualizado correctamente.`,
        compra: compras[indice]
    };
}


/* ========================================
   INTERFAZ GRÁFICA DE COMPRAS
======================================== */

/**
 * Construye la interfaz principal del módulo.
 *
 * @param {HTMLElement} contenedor
 */

function mostrarModuloCompras(contenedor) {

    contenedor.innerHTML = `

        <section class="content-card">

            <div class="d-flex flex-wrap
                        justify-content-between
                        align-items-center gap-3 mb-4">

                <div>

                    <h2 class="section-title mb-1">
                        Gestión de compras
                    </h2>

                    <p class="text-muted mb-0">
                        Administra las órdenes de compra
                        y el abastecimiento del restaurante.
                    </p>

                </div>

                <button
                    type="button"
                    class="btn btn-principal px-4"
                    id="btnNuevaCompra">

                    <i class="bi bi-plus-circle me-2"></i>
                    Nueva orden

                </button>

            </div>

            <div
                id="mensajeCompras"
                class="alert d-none"
                role="alert">
            </div>

            <!-- Indicadores generales -->

            <div class="row g-3 mb-4">

                <div class="col-6 col-md-4 col-xl-2">

                    <div class="indicador-modulo">

                        <i class="bi bi-clipboard-list
                                  text-secondary"></i>

                        <span>Total órdenes</span>

                        <strong id="indicadorTotalCompras">
                            0
                        </strong>

                    </div>

                </div>

                <div class="col-6 col-md-4 col-xl-2">

                    <div class="indicador-modulo">

                        <i class="bi bi-clock
                                  text-warning"></i>

                        <span>Pendientes</span>

                        <strong
                            class="text-warning"
                            id="indicadorComprasPendientes">
                            0
                        </strong>

                    </div>

                </div>

                <div class="col-6 col-md-4 col-xl-2">

                    <div class="indicador-modulo">

                        <i class="bi bi-truck
                                  text-primary"></i>

                        <span>Enviadas</span>

                        <strong
                            class="text-primary"
                            id="indicadorComprasEnviadas">
                            0
                        </strong>

                    </div>

                </div>

                <div class="col-6 col-md-4 col-xl-2">

                    <div class="indicador-modulo">

                        <i class="bi bi-check-circle
                                  text-success"></i>

                        <span>Recepcionadas</span>

                        <strong
                            class="text-success"
                            id="indicadorComprasRecepcionadas">
                            0
                        </strong>

                    </div>

                </div>

                <div class="col-6 col-md-4 col-xl-2">

                    <div class="indicador-modulo">

                        <i class="bi bi-x-circle
                                  text-danger"></i>

                        <span>Canceladas</span>

                        <strong
                            class="text-danger"
                            id="indicadorComprasCanceladas">
                            0
                        </strong>

                    </div>

                </div>

                <div class="col-6 col-md-4 col-xl-2">

                    <div class="indicador-modulo">

                        <i class="bi bi-wallet2
                                  text-success"></i>

                        <span>Monto recepcionado</span>

                        <strong
                            class="monto-indicador text-success"
                            id="indicadorMontoCompras">
                            $0
                        </strong>

                    </div>

                </div>

            </div>

            <!-- Filtros de búsqueda -->

            <div class="row g-3 mb-4">

                <div class="col-12 col-lg-6">

                    <label
                        for="buscarCompra"
                        class="form-label">

                        Buscar orden

                    </label>

                    <div class="input-group">

                        <span class="input-group-text">
                            <i class="bi bi-search"></i>
                        </span>

                        <input
                            type="search"
                            class="form-control"
                            id="buscarCompra"
                            placeholder="Número o proveedor">

                    </div>

                </div>

                <div class="col-12 col-md-6 col-lg-3">

                    <label
                        for="filtroEstadoCompra"
                        class="form-label">

                        Estado

                    </label>

                    <select
                        class="form-select"
                        id="filtroEstadoCompra">

                        <option value="">
                            Todos los estados
                        </option>

                        <option value="pendiente">
                            Pendiente
                        </option>

                        <option value="enviada">
                            Enviada
                        </option>

                        <option value="recepcionada">
                            Recepcionada
                        </option>

                        <option value="cancelada">
                            Cancelada
                        </option>

                    </select>

                </div>

                <div class="col-12 col-md-6 col-lg-3">

                    <label
                        for="filtroProveedorCompra"
                        class="form-label">

                        Proveedor

                    </label>

                    <select
                        class="form-select"
                        id="filtroProveedorCompra">

                        <option value="">
                            Todos los proveedores
                        </option>

                    </select>

                </div>

            </div>

            <!-- Listado de órdenes -->

            <div class="table-responsive">

                <table class="table align-middle table-hover">

                    <thead>

                        <tr>

                            <th scope="col">Orden</th>

                            <th scope="col">Proveedor</th>

                            <th scope="col">Emisión</th>

                            <th scope="col">
                                Recepción estimada
                            </th>

                            <th scope="col">Estado</th>

                            <th scope="col"
                                class="text-end">
                                Total
                            </th>

                            <th scope="col"
                                class="text-center">
                                Acciones
                            </th>

                        </tr>

                    </thead>

                    <tbody id="tablaCompras">

                        <tr>

                            <td colspan="7"
                                class="text-center
                                       text-muted py-4">

                                Cargando órdenes de compra...

                            </td>

                        </tr>

                    </tbody>

                </table>

            </div>

            <div
                id="contadorCompras"
                class="text-muted small"
                aria-live="polite">

                Mostrando 0 órdenes de compra.

            </div>


        </section>

    `;



    crearModalCompra(contenedor);

    crearModalDetalleCompra(contenedor);

    cargarFiltroProveedoresCompras();

    configurarFiltrosCompras();

    configurarAccionesCompras();

    document
        .getElementById("btnNuevaCompra")
        .addEventListener(
            "click",
            abrirModalNuevaCompra
        );

    actualizarVistaCompras();

}

/* ========================================
   INDICADORES DEL MÓDULO DE COMPRAS
======================================== */

/**
 * Actualiza los indicadores de la interfaz.
 */

function actualizarIndicadoresCompras() {

    const compras = listarCompras();

    const indicadores = obtenerIndicadoresCompras();

    const montoRecepcionado = compras
        .filter(compra =>
            compra.estado === ESTADOS_COMPRAS.RECEPCIONADA
        )
        .reduce(
            (total, compra) => total + Number(compra.total),
            0
        );

    actualizarTexto(
        "indicadorTotalCompras",
        indicadores.total
    );

    actualizarTexto(
        "indicadorComprasPendientes",
        indicadores.pendientes
    );

    actualizarTexto(
        "indicadorComprasEnviadas",
        indicadores.enviadas
    );

    actualizarTexto(
        "indicadorComprasRecepcionadas",
        indicadores.recepcionadas
    );

    actualizarTexto(
        "indicadorComprasCanceladas",
        indicadores.canceladas
    );

    actualizarTexto(
        "indicadorMontoCompras",
        formatearPrecio(montoRecepcionado)
    );
}


/* ========================================
   FILTROS DE ÓRDENES DE COMPRA
======================================== */

/**
 * Carga los proveedores en el filtro.
 */

function cargarFiltroProveedoresCompras() {

    const selector = document.getElementById(
        "filtroProveedorCompra"
    );

    const proveedores = new Map();

    listarProveedores().forEach(proveedor => {

        proveedores.set(
            proveedor.id,
            proveedor.razonSocial
        );

    });

    // Conservar proveedores del historial.

    listarCompras().forEach(compra => {

        if (!proveedores.has(compra.proveedorId)) {

            proveedores.set(
                compra.proveedorId,
                compra.nombreProveedor
            );

        }
    });

    const registros = Array.from(
        proveedores.entries()
    ).sort((a, b) =>
        a[1].localeCompare(b[1], "es")
    );

    registros.forEach(([id, nombre]) => {

        const opcion = document.createElement(
            "option"
        );

        opcion.value = id;

        opcion.textContent = nombre;

        selector.appendChild(opcion);

    });
}

/**
 * Obtiene las órdenes según los filtros activos.
 *
 * @returns {Array}
 */

function obtenerComprasFiltradas() {

    const busqueda = document
        .getElementById("buscarCompra")
        .value.trim().toLowerCase();

    const estado = document
        .getElementById("filtroEstadoCompra")
        .value;

    const proveedor = document
        .getElementById("filtroProveedorCompra")
        .value;

    return listarCompras()
        .filter(compra => {

            const coincideBusqueda =
                compra.numero.toLowerCase()
                    .includes(busqueda) ||
                compra.nombreProveedor.toLowerCase()
                    .includes(busqueda);

            const coincideEstado =
                !estado || compra.estado === estado;

            const coincideProveedor =
                !proveedor ||
                Number(compra.proveedorId) ===
                Number(proveedor);

            return (
                coincideBusqueda &&
                coincideEstado &&
                coincideProveedor
            );

        })
        .sort((a, b) => b.id - a.id);
}

/**
 * Configura los eventos de los filtros.
 */

function configurarFiltrosCompras() {

    document
        .getElementById("buscarCompra")
        .addEventListener(
            "input",
            renderizarTablaCompras
        );

    document
        .getElementById("filtroEstadoCompra")
        .addEventListener(
            "change",
            renderizarTablaCompras
        );

    document
        .getElementById("filtroProveedorCompra")
        .addEventListener(
            "change",
            renderizarTablaCompras
        );
}


/* ========================================
   REPRESENTACIÓN VISUAL DE ESTADOS
======================================== */

/**
 * Construye una etiqueta de estado.
 *
 * @param {string} estado
 * @returns {HTMLElement}
 */

function crearIndicadorEstadoCompra(estado) {

    const clases = {

        pendiente: "text-bg-warning",

        enviada: "text-bg-primary",

        recepcionada: "text-bg-success",

        cancelada: "text-bg-danger"
    };

    const etiqueta = document.createElement(
        "span"
    );

    etiqueta.className =
        `badge ${clases[estado] || "text-bg-secondary"}`;

    etiqueta.textContent =
        NOMBRES_ESTADOS_COMPRAS[estado] ||
        "Desconocido";

    return etiqueta;
}

/**
 * Formatea una fecha para su visualización.
 *
 * @param {string} fecha
 * @returns {string}
 */

function formatearFechaVistaCompra(fecha) {

    if (!fecha) {
        return "—";
    }

    const valor = new Date(
        `${fecha.slice(0, 10)}T00:00:00`
    );

    if (Number.isNaN(valor.getTime())) {
        return "—";
    }

    return new Intl.DateTimeFormat(
        "es-CL",
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        }
    ).format(valor);
}


/* ========================================
   ACCIONES DE ÓRDENES DE COMPRA
======================================== */

/**
 * Construye un botón de acción.
 *
 * @param {number} id
 * @param {string} accion
 * @param {string} icono
 * @param {string} titulo
 * @param {string} estilo
 * @returns {HTMLButtonElement}
 */

function crearBotonAccionCompra(
    id,
    accion,
    icono,
    titulo,
    estilo
) {

    const boton = document.createElement(
        "button"
    );

    boton.type = "button";

    boton.className =
        `btn btn-sm ${estilo}`;

    boton.dataset.id = id;

    boton.dataset.accionCompra = accion;

    boton.title = titulo;

    boton.setAttribute(
        "aria-label",
        titulo
    );

    const elementoIcono =
        document.createElement("i");

    elementoIcono.className =
        `bi ${icono}`;

    elementoIcono.setAttribute(
        "aria-hidden",
        "true"
    );

    boton.appendChild(elementoIcono);

    return boton;
}

/**
 * Genera las acciones disponibles.
 *
 * @param {Object} compra
 * @returns {HTMLElement}
 */

function crearAccionesCompra(compra) {

    const acciones = document.createElement(
        "div"
    );

    acciones.className = "table-actions";

    acciones.appendChild(
        crearBotonAccionCompra(
            compra.id,
            "ver",
            "bi-eye",
            "Ver detalle",
            "btn-outline-secondary"
        )
    );

    if (
        compra.estado ===
        ESTADOS_COMPRAS.PENDIENTE
    ) {

        acciones.append(

            crearBotonAccionCompra(
                compra.id,
                "editar",
                "bi-pencil-square",
                "Editar orden",
                "btn-outline-primary"
            ),

            crearBotonAccionCompra(
                compra.id,
                "enviar",
                "bi-send",
                "Enviar orden",
                "btn-outline-success"
            )

        );
    }

    if (
        compra.estado ===
        ESTADOS_COMPRAS.ENVIADA
    ) {

        acciones.appendChild(
            crearBotonAccionCompra(
                compra.id,
                "recepcionar",
                "bi-box-seam",
                "Recepcionar mercadería",
                "btn-outline-success"
            )
        );
    }

    if (
        compra.estado ===
        ESTADOS_COMPRAS.PENDIENTE ||
        compra.estado ===
        ESTADOS_COMPRAS.ENVIADA
    ) {

        acciones.appendChild(
            crearBotonAccionCompra(
                compra.id,
                "cancelar",
                "bi-x-circle",
                "Cancelar orden",
                "btn-outline-danger"
            )
        );
    }

    return acciones;
}


/* ========================================
   TABLA DE ÓRDENES DE COMPRA
======================================== */

/**
 * Construye una celda de la tabla.
 *
 * @param {*} contenido
 * @param {string} clase
 * @returns {HTMLTableCellElement}
 */

function crearCeldaCompra(
    contenido,
    clase = ""
) {

    const celda = document.createElement("td");

    if (clase) {
        celda.className = clase;
    }

    if (contenido instanceof Node) {

        celda.appendChild(contenido);

    } else {

        celda.textContent = contenido ?? "—";

    }

    return celda;
}

/**
 * Construye una fila de compra.
 *
 * @param {Object} compra
 * @returns {HTMLTableRowElement}
 */

function crearFilaCompra(compra) {

    const fila = document.createElement("tr");

    fila.append(

        crearCeldaCompra(
            compra.numero,
            "numero-compra"
        ),

        crearCeldaCompra(
            compra.nombreProveedor
        ),

        crearCeldaCompra(
            formatearFechaVistaCompra(
                compra.fechaEmision
            )
        ),

        crearCeldaCompra(
            formatearFechaVistaCompra(
                compra.fechaEstimadaRecepcion
            )
        ),

        crearCeldaCompra(
            crearIndicadorEstadoCompra(
                compra.estado
            )
        ),

        crearCeldaCompra(
            formatearPrecio(compra.total),
            "text-end total-compra"
        ),

        crearCeldaCompra(
            crearAccionesCompra(compra),
            "text-center"
        )

    );

    return fila;
}

/**
 * Muestra un mensaje cuando no existen resultados.
 *
 * @param {HTMLElement} tabla
 */

function mostrarTablaComprasVacia(tabla) {

    const fila = document.createElement("tr");

    const celda = document.createElement("td");

    celda.colSpan = 7;

    celda.className =
        "text-center text-muted py-5";

    const icono = document.createElement("i");

    icono.className =
        "bi bi-clipboard-x fs-2 d-block mb-2";

    const mensaje = document.createElement("p");

    mensaje.className = "mb-0";

    mensaje.textContent =
        "No se encontraron órdenes de compra.";

    celda.append(icono, mensaje);

    fila.appendChild(celda);

    tabla.appendChild(fila);
}

/**
 * Renderiza las órdenes según los filtros.
 */

function renderizarTablaCompras() {

    const tabla = document.getElementById(
        "tablaCompras"
    );

    const compras = obtenerComprasFiltradas();

    tabla.replaceChildren();

    if (compras.length === 0) {

        mostrarTablaComprasVacia(tabla);

    } else {

        const fragmento =
            document.createDocumentFragment();

        compras.forEach(compra => {

            fragmento.appendChild(
                crearFilaCompra(compra)
            );

        });

        tabla.appendChild(fragmento);
    }

    actualizarTexto(
        "contadorCompras",
        `Mostrando ${compras.length} de ${listarCompras().length} órdenes de compra.`
    );
}

/**
 * Actualiza la vista general del módulo.
 */

function actualizarVistaCompras() {

    actualizarIndicadoresCompras();

    renderizarTablaCompras();
}


/* ========================================
   FORMULARIO DE ÓRDENES DE COMPRA
======================================== */

/**
 * Construye el modal de registro y edición.
 *
 * @param {HTMLElement} contenedor
 */

function crearModalCompra(contenedor) {

    const plantilla = document.createElement("div");

    plantilla.innerHTML = `

        <div
            class="modal fade"
            id="modalCompra"
            tabindex="-1"
            aria-labelledby="tituloModalCompra"
            aria-hidden="true">

            <div class="modal-dialog modal-xl
                        modal-dialog-centered
                        modal-dialog-scrollable">

                <div class="modal-content">

                    <form id="formularioCompra" novalidate>

                        <div class="modal-header">

                            <h5
                                class="modal-title"
                                id="tituloModalCompra">

                                Nueva orden de compra

                            </h5>

                            <button
                                type="button"
                                class="btn-close"
                                data-bs-dismiss="modal"
                                aria-label="Cerrar">

                            </button>

                        </div>

                        <div class="modal-body">

                            <input
                                type="hidden"
                                id="idCompra">

                            <div
                                id="mensajeFormularioCompra"
                                class="alert alert-danger d-none"
                                role="alert">
                            </div>

                            <!-- Información general -->

                            <h6 class="section-title mb-3">

                                <i class="bi bi-info-circle me-2"></i>
                                Información general

                            </h6>

                            <div class="row g-3 mb-4">

                                <div class="col-12 col-lg-6">

                                    <label
                                        for="proveedorCompra"
                                        class="form-label">

                                        Proveedor *

                                    </label>

                                    <select
                                        class="form-select"
                                        id="proveedorCompra"
                                        required>

                                        <option value="">
                                            Selecciona un proveedor
                                        </option>

                                    </select>

                                    <div class="invalid-feedback">
                                        Selecciona un proveedor activo.
                                    </div>

                                </div>

                                <div class="col-6 col-lg-3">

                                    <label
                                        for="fechaEmisionCompra"
                                        class="form-label">

                                        Fecha de emisión *

                                    </label>

                                    <input
                                        type="date"
                                        class="form-control"
                                        id="fechaEmisionCompra"
                                        required>

                                    <div class="invalid-feedback">
                                        Ingresa una fecha válida.
                                    </div>

                                </div>

                                <div class="col-6 col-lg-3">

                                    <label
                                        for="fechaRecepcionCompra"
                                        class="form-label">

                                        Recepción estimada *

                                    </label>

                                    <input
                                        type="date"
                                        class="form-control"
                                        id="fechaRecepcionCompra"
                                        required>

                                    <div class="invalid-feedback">
                                        Ingresa una fecha válida.
                                    </div>

                                </div>

                            </div>

                            <hr>

                            <!-- Detalle de insumos -->

                            <div class="d-flex flex-wrap
                                        justify-content-between
                                        align-items-center
                                        gap-2 mb-3">

                                <h6 class="section-title mb-0">

                                    <i class="bi bi-box-seam me-2"></i>
                                    Detalle de insumos

                                </h6>

                                <button
                                    type="button"
                                    class="btn btn-outline-success"
                                    id="btnAgregarInsumoCompra">

                                    <i class="bi bi-plus-circle me-2"></i>
                                    Agregar insumo

                                </button>

                            </div>

                            <div class="table-responsive">

                                <table class="table align-middle
                                              tabla-detalle-compra">

                                    <thead>

                                        <tr>

                                            <th scope="col">
                                                Insumo *
                                            </th>

                                            <th scope="col">
                                                Unidad
                                            </th>

                                            <th scope="col">
                                                Cantidad *
                                            </th>

                                            <th scope="col">
                                                Precio neto *
                                            </th>

                                            <th scope="col"
                                                class="text-end">
                                                Subtotal
                                            </th>

                                            <th scope="col">
                                                Acción
                                            </th>

                                        </tr>

                                    </thead>

                                    <tbody id="detalleCompra">

                                    </tbody>

                                </table>

                            </div>

                            <p class="text-muted small">

                                Los precios unitarios deben
                                ingresarse sin IVA.

                            </p>

                            <!-- Resumen financiero -->

                            <div class="row justify-content-end mb-4">

                                <div class="col-12 col-lg-5">

                                    <div class="resumen-compra">

                                        <div class="d-flex
                                                    justify-content-between
                                                    mb-2">

                                            <span>Subtotal neto</span>

                                            <strong id="subtotalCompra">
                                                $0
                                            </strong>

                                        </div>

                                        <div class="d-flex
                                                    justify-content-between
                                                    mb-2">

                                            <span>IVA (19 %)</span>

                                            <strong id="ivaCompra">
                                                $0
                                            </strong>

                                        </div>

                                        <hr>

                                        <div class="d-flex
                                                    justify-content-between
                                                    align-items-center">

                                            <strong>Total</strong>

                                            <strong
                                                id="totalCompra"
                                                class="total-resumen-compra">

                                                $0

                                            </strong>

                                        </div>

                                    </div>

                                </div>

                            </div>

                            <!-- Observaciones -->

                            <div>

                                <label
                                    for="observacionesCompra"
                                    class="form-label">

                                    Observaciones

                                </label>

                                <textarea
                                    class="form-control"
                                    id="observacionesCompra"
                                    rows="3"
                                    maxlength="500"
                                    placeholder="Información adicional de la orden">
                                </textarea>

                                <div class="form-text">
                                    Máximo 500 caracteres.
                                </div>

                            </div>

                            <div class="form-text mt-3">
                                Los campos marcados con *
                                son obligatorios.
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
                                class="btn btn-confirmar px-4">

                                <i class="bi bi-save me-2"></i>
                                Guardar orden

                            </button>

                        </div>

                    </form>

                </div>

            </div>

        </div>

    `;

    const modal = plantilla.firstElementChild;

    contenedor.appendChild(modal);

    document
        .getElementById("formularioCompra")
        .addEventListener(
            "submit",
            procesarFormularioCompra
        );
    document
        .getElementById("btnAgregarInsumoCompra")
        .addEventListener("click", () => {

            agregarFilaInsumoCompra();

        });

    modal.addEventListener("shown.bs.modal", () => {

        document
            .getElementById("proveedorCompra")
            .focus();

    });

    modal.addEventListener("hide.bs.modal", () => {

        const elementoActivo = document.activeElement;

        if (modal.contains(elementoActivo)) {

            elementoActivo.blur();

        }

    });

    modal.addEventListener("hidden.bs.modal", () => {

        bootstrap.Modal
            .getInstance(modal)
            ?.dispose();

    });
}


/* ========================================
   LÓGICA DEL FORMULARIO DE COMPRAS
======================================== */

/**
 * Carga los proveedores activos en el formulario.
 */

function cargarProveedoresFormularioCompra() {

    const selector = document.getElementById(
        "proveedorCompra"
    );

    selector.replaceChildren();

    const opcionInicial = document.createElement(
        "option"
    );

    opcionInicial.value = "";

    opcionInicial.textContent =
        "Selecciona un proveedor";

    selector.appendChild(opcionInicial);

    const proveedores = obtenerProveedoresParaCompras();

    proveedores.forEach(proveedor => {

        const opcion = document.createElement(
            "option"
        );

        opcion.value = proveedor.id;

        opcion.textContent = proveedor.razonSocial;

        selector.appendChild(opcion);

    });
}

/**
 * Obtiene los insumos activos disponibles
 * para las órdenes de compra.
 *
 * @returns {Array}
 */

function obtenerInsumosFormularioCompra() {

    return listarInsumos()
        .filter(insumo => insumo.activo === true)
        .sort((a, b) =>
            a.nombre.localeCompare(b.nombre, "es")
        );
}

/**
 * Obtiene una fecha local en formato YYYY-MM-DD.
 *
 * @param {number} dias
 * @returns {string}
 */

function obtenerFechaLocalCompra(dias = 0) {

    const fecha = new Date();

    fecha.setDate(fecha.getDate() + dias);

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
 * Restablece los campos del formulario.
 */

function limpiarFormularioCompra() {

    const formulario = document.getElementById(
        "formularioCompra"
    );

    formulario.reset();

    formulario.classList.remove("was-validated");

    document.getElementById("idCompra").value = "";

    document
        .getElementById("detalleCompra")
        .replaceChildren();

    const mensaje = document.getElementById(
        "mensajeFormularioCompra"
    );

    mensaje.textContent = "";

    mensaje.classList.add("d-none");

    actualizarTexto("subtotalCompra", "$0");

    actualizarTexto("ivaCompra", "$0");

    actualizarTexto("totalCompra", "$0");

    cargarProveedoresFormularioCompra();

    document.getElementById(
        "fechaEmisionCompra"
    ).value = obtenerFechaLocalCompra();

    document.getElementById(
        "fechaRecepcionCompra"
    ).value = obtenerFechaLocalCompra(2);
}

/**
 * Abre el formulario de una nueva orden.
 */

function abrirModalNuevaCompra() {

    limpiarFormularioCompra();

    agregarFilaInsumoCompra();

    actualizarTexto(
        "tituloModalCompra",
        "Nueva orden de compra"
    );

    const modal = document.getElementById(
        "modalCompra"
    );

    bootstrap.Modal
        .getOrCreateInstance(modal)
        .show();
}

/* ========================================
   DETALLE DINÁMICO DE ÓRDENES DE COMPRA
======================================== */

/**
 * Agrega una fila de insumo al formulario.
 *
 * @param {Object|null} detalle
 */

function agregarFilaInsumoCompra(detalle = null) {

    const tabla = document.getElementById(
        "detalleCompra"
    );

    const fila = document.createElement("tr");

    fila.innerHTML = `

        <td>
            <select
                class="form-select insumo-compra"
                aria-label="Seleccionar insumo"
                required>

                <option value="">
                    Selecciona un insumo
                </option>

            </select>
        </td>

        <td class="unidad-insumo-compra">
            —
        </td>

        <td>
            <input
                type="number"
                class="form-control cantidad-insumo-compra"
                aria-label="Cantidad"
                min="0.001"
                step="0.001"
                value="1"
                required>
        </td>

        <td>
            <input
                type="number"
                class="form-control precio-insumo-compra"
                aria-label="Precio unitario neto"
                min="1"
                step="1"
                required>
        </td>

        <td class="subtotal-detalle">
            $0
        </td>

        <td>
            <button
                type="button"
                class="btn btn-sm btn-outline-danger eliminar-insumo-compra"
                title="Quitar insumo"
                aria-label="Quitar insumo">

                <i class="bi bi-trash"></i>

            </button>
        </td>

    `;

    const selector = fila.querySelector(
        ".insumo-compra"
    );

    obtenerInsumosFormularioCompra()
        .forEach(insumo => {

            const opcion = document.createElement(
                "option"
            );

            opcion.value = insumo.id;

            opcion.textContent = insumo.nombre;

            selector.appendChild(opcion);

        });

    tabla.appendChild(fila);

    selector.addEventListener("change", () => {

        actualizarDatosFilaCompra(fila);

    });

    fila.querySelector(".cantidad-insumo-compra")
        .addEventListener(
            "input",
            calcularTotalesFormularioCompra
        );

    fila.querySelector(".precio-insumo-compra")
        .addEventListener(
            "input",
            calcularTotalesFormularioCompra
        );

    fila.querySelector(".eliminar-insumo-compra")
        .addEventListener("click", () => {

            fila.remove();

            calcularTotalesFormularioCompra();

        });

    if (detalle) {

        selector.value = detalle.insumoId;

        actualizarDatosFilaCompra(fila);

        fila.querySelector(
            ".cantidad-insumo-compra"
        ).value = detalle.cantidad;

        fila.querySelector(
            ".precio-insumo-compra"
        ).value = detalle.precioUnitario;

    }

    calcularTotalesFormularioCompra();
}


/**
 * Recupera los datos del insumo seleccionado.
 *
 * @param {HTMLTableRowElement} fila
 */

function actualizarDatosFilaCompra(fila) {

    const id = Number(
        fila.querySelector(".insumo-compra").value
    );

    const insumo = buscarInsumoPorId(id);

    const unidad = fila.querySelector(
        ".unidad-insumo-compra"
    );

    const precio = fila.querySelector(
        ".precio-insumo-compra"
    );

    if (!insumo) {

        unidad.textContent = "—";

        precio.value = "";

    } else {

        unidad.textContent = insumo.unidad;

        precio.value = insumo.costoUnitario;

    }

    calcularTotalesFormularioCompra();
}


/**
 * Calcula los montos del formulario de compra.
 */

function calcularTotalesFormularioCompra() {

    const filas = document.querySelectorAll(
        "#detalleCompra tr"
    );

    let subtotal = 0;

    filas.forEach(fila => {

        const insumoId = Number(
            fila.querySelector(
                ".insumo-compra"
            ).value
        );

        const cantidad = Number(
            fila.querySelector(
                ".cantidad-insumo-compra"
            ).value
        );

        const precio = Number(
            fila.querySelector(
                ".precio-insumo-compra"
            ).value
        );

        let subtotalDetalle = 0;

        if (
            insumoId > 0 &&
            Number.isFinite(cantidad) &&
            Number.isFinite(precio) &&
            cantidad > 0 &&
            precio > 0
        ) {

            subtotalDetalle =
                calcularSubtotalDetalleCompra(
                    cantidad,
                    precio
                );

        }

        fila.querySelector(
            ".subtotal-detalle"
        ).textContent = formatearPrecio(
            subtotalDetalle
        );

        subtotal += subtotalDetalle;

    });

    const iva = Math.round(subtotal * 0.19);

    const total = subtotal + iva;

    actualizarTexto(
        "subtotalCompra",
        formatearPrecio(subtotal)
    );

    actualizarTexto(
        "ivaCompra",
        formatearPrecio(iva)
    );

    actualizarTexto(
        "totalCompra",
        formatearPrecio(total)
    );
}


/**
 * Obtiene los insumos activos disponibles
 * para las órdenes de compra.
 *
 * @returns {Array}
 */

function obtenerInsumosFormularioCompra() {

    return listarInsumos()
        .filter(insumo => insumo.activo === true)
        .sort((a, b) =>
            a.nombre.localeCompare(b.nombre, "es")
        );
}


/* ========================================
   REGISTRO Y EDICIÓN DE ÓRDENES DE COMPRA
======================================== */

/**
 * Recupera los insumos ingresados en el formulario.
 *
 * @returns {Array}
 */

function obtenerDetallesFormularioCompra() {

    const filas = document.querySelectorAll(
        "#detalleCompra tr"
    );

    return Array.from(filas).map(fila => ({

        insumoId: Number(
            fila.querySelector(".insumo-compra").value
        ),

        cantidad: Number(
            fila.querySelector(".cantidad-insumo-compra").value
        ),

        precioUnitario: Number(
            fila.querySelector(".precio-insumo-compra").value
        )

    }));
}

/**
 * Recupera los datos generales de la orden.
 *
 * @returns {Object}
 */


function obtenerDatosFormularioCompra() {

    return {

        proveedorId: Number(
            document.getElementById("proveedorCompra").value
        ),

        fechaEmision: document
            .getElementById("fechaEmisionCompra").value,

        fechaEstimadaRecepcion: document
            .getElementById("fechaRecepcionCompra").value,

        observaciones: document
            .getElementById("observacionesCompra").value.trim(),

        detalles: obtenerDetallesFormularioCompra()

    };
}



/**
 * Muestra un mensaje de error dentro del formulario.
 *
 * @param {string} mensaje
 */

function mostrarErrorFormularioCompra(mensaje) {

    const alerta = document.getElementById(
        "mensajeFormularioCompra"
    );

    alerta.textContent = mensaje;

    alerta.classList.remove("d-none");
}

/**
 * Procesa el registro o actualización de una orden.
 *
 * @param {SubmitEvent} evento
 */

function procesarFormularioCompra(evento) {

    evento.preventDefault();

    const formulario = evento.currentTarget;

    const alerta = document.getElementById(
        "mensajeFormularioCompra"
    );

    alerta.classList.add("d-none");

    alerta.textContent = "";

    formulario.classList.add("was-validated");

    if (!formulario.checkValidity()) {

        mostrarErrorFormularioCompra(
            "Completa correctamente los campos obligatorios."
        );

        return;
    }

    const datos = obtenerDatosFormularioCompra();

    if (datos.detalles.length === 0) {

        mostrarErrorFormularioCompra(
            "Debes agregar al menos un insumo."
        );

        return;
    }

    const id = document.getElementById(
        "idCompra"
    ).value;

    const resultado = id
        ? actualizarCompra(Number(id), datos)
        : crearCompra(datos);

    if (!resultado.exito) {

        mostrarErrorFormularioCompra(
            resultado.mensaje
        );

        return;
    }

    const modal = document.getElementById(
        "modalCompra"
    );

    bootstrap.Modal
        .getInstance(modal)
        ?.hide();

    actualizarVistaCompras();

    actualizarIndicadores();

    mostrarMensajeCompras(resultado.mensaje);
}


/* ========================================
   EDICIÓN DE ÓRDENES DE COMPRA
======================================== */

/**
 * Abre el formulario de edición de una orden pendiente.
 *
 * @param {number} id
 */

function abrirModalEditarCompra(id) {

    const compra = buscarCompraPorId(id);

    if (!compra) {

        mostrarMensajeCompras(
            "La orden de compra no existe.",
            "danger"
        );

        return;
    }

    if (compra.estado !== ESTADOS_COMPRAS.PENDIENTE) {

        mostrarMensajeCompras(
            "Solo se pueden editar órdenes pendientes.",
            "danger"
        );

        return;
    }

    limpiarFormularioCompra();

    actualizarTexto(
        "tituloModalCompra",
        `Editar orden ${compra.numero}`
    );

    document.getElementById(
        "idCompra"
    ).value = compra.id;

    document.getElementById(
        "proveedorCompra"
    ).value = compra.proveedorId;

    document.getElementById(
        "fechaEmisionCompra"
    ).value = compra.fechaEmision;

    document.getElementById(
        "fechaRecepcionCompra"
    ).value = compra.fechaEstimadaRecepcion;

    document.getElementById(
        "observacionesCompra"
    ).value = compra.observaciones || "";

    compra.detalles.forEach(detalle => {

        agregarFilaInsumoCompra(detalle);

    });

    calcularTotalesFormularioCompra();

    const modal = document.getElementById(
        "modalCompra"
    );

    bootstrap.Modal
        .getOrCreateInstance(modal)
        .show();
}


/* ========================================
   MENSAJES DEL MÓDULO DE COMPRAS
======================================== */

/**
 * Muestra mensajes de confirmación o error.
 *
 * @param {string} mensaje
 * @param {string} tipo
 */

function mostrarMensajeCompras(mensaje, tipo = "success") {

    const alerta = document.getElementById(
        "mensajeCompras"
    );

    if (!alerta) {
        return;
    }

    alerta.className = `alert alert-${tipo} mb-3`;

    alerta.textContent = mensaje;
}


/* ========================================
   ACCIONES DEL MÓDULO DE COMPRAS
======================================== */

/**
 * Configura los eventos de las acciones
 * disponibles en la tabla de compras.
 */


/**
 * Gestiona las acciones de la tabla de compras.
 */

function configurarAccionesCompras() {

    const tabla = document.getElementById(
        "tablaCompras"
    );

    if (!tabla) {
        return;
    }

    tabla.addEventListener("click", evento => {

        const boton = evento.target.closest(
            "button[data-accion-compra]"
        );

        if (!boton || boton.disabled) {
            return;
        }

        const id = Number(boton.dataset.id);

        const accion = boton.dataset.accionCompra;

        let resultado;

        switch (accion) {

            case "editar":

                abrirModalEditarCompra(id);
                return;

            case "ver":

                abrirModalDetalleCompra(id);
                return;

            case "enviar":

                if (!confirm(
                    "¿Confirmas el envío de esta orden al proveedor?"
                )) {
                    return;
                }

                resultado = enviarCompra(id);
                break;

            case "recepcionar":

                if (!confirm(
                    "¿Confirmas la recepción de los insumos? Se actualizará el inventario."
                )) {
                    return;
                }

                resultado = recepcionarCompra(id);
                break;

            case "cancelar":

                if (!confirm(
                    "¿Estás seguro de cancelar esta orden?"
                )) {
                    return;
                }

                resultado = cancelarCompra(id);
                break;

            default:

                return;

        }

        if (!resultado.exito) {

            mostrarMensajeCompras(
                resultado.mensaje,
                "danger"
            );

            return;
        }

        actualizarVistaCompras();

        mostrarMensajeCompras(
            resultado.mensaje,
            "success"
        );

    });
}


/* ========================================
   VISUALIZACIÓN DE ÓRDENES DE COMPRA
======================================== */

/**
 * Construye el modal de consulta de órdenes.
 *
 * @param {HTMLElement} contenedor
 */

function crearModalDetalleCompra(contenedor) {

    const plantilla = document.createElement("div");

    plantilla.innerHTML = `

        <div
            class="modal fade"
            id="modalDetalleCompra"
            tabindex="-1"
            aria-labelledby="tituloDetalleCompra"
            aria-hidden="true">

            <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">

                <div class="modal-content">

                    <div class="modal-header">

                        <h5
                            class="modal-title"
                            id="tituloDetalleCompra">
                            Detalle de orden de compra
                        </h5>

                        <button
                            type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Cerrar">
                        </button>

                    </div>

                    <div class="modal-body">

                        <div class="d-flex justify-content-between align-items-center mb-4">

                            <h5
                                class="mb-0"
                                id="numeroDetalleCompra">
                            </h5>

                            <span id="estadoDetalleCompra"></span>

                        </div>

                        <h6 class="section-title mb-3">

                            <i class="bi bi-info-circle me-2"></i>
                            Información general

                        </h6>

                        <div class="row g-3 mb-4">

                            <div class="col-md-6">

                                <small class="text-muted">
                                    Proveedor
                                </small>

                                <div
                                    class="fw-semibold"
                                    id="proveedorDetalleCompra">
                                </div>

                            </div>

                            <div class="col-md-3">

                                <small class="text-muted">
                                    Fecha de emisión
                                </small>

                                <div
                                    class="fw-semibold"
                                    id="emisionDetalleCompra">
                                </div>

                            </div>

                            <div class="col-md-3">

                                <small class="text-muted">
                                    Recepción estimada
                                </small>

                                <div
                                    class="fw-semibold"
                                    id="recepcionDetalleCompra">
                                </div>

                            </div>

                        </div>

                        <hr>

                        <h6 class="section-title mb-3">

                            <i class="bi bi-box-seam me-2"></i>
                            Detalle de insumos

                        </h6>

                        <div class="table-responsive">

                            <table class="table align-middle">

                                <thead>

                                    <tr>
                                        <th>Insumo</th>
                                        <th>Unidad</th>
                                        <th>Cantidad</th>
                                        <th>Precio neto</th>
                                        <th>Subtotal</th>
                                    </tr>

                                </thead>

                                <tbody id="tablaDetalleCompra">
                                </tbody>

                            </table>

                        </div>

                        <div class="row justify-content-end mt-3">

                            <div class="col-md-5">

                                <div class="border rounded-3 p-3"
                                    style="background-color: var(--crema);">

                                    <div class="d-flex justify-content-between mb-2">

                                        <span>Subtotal neto</span>

                                        <strong id="subtotalDetalleCompra">
                                        </strong>

                                    </div>

                                    <div class="d-flex justify-content-between mb-2">

                                        <span>IVA (19 %)</span>

                                        <strong id="ivaDetalleCompra">
                                        </strong>

                                    </div>

                                    <hr>

                                    <div class="d-flex justify-content-between align-items-center">

                                        <strong>Total</strong>

                                        <strong
                                            class="fs-4 text-success"
                                            id="totalDetalleCompra">
                                        </strong>

                                    </div>

                                </div>

                            </div>

                        </div>

                        <hr>

                        <h6 class="section-title">

                            <i class="bi bi-chat-left-text me-2"></i>
                            Observaciones

                        </h6>

                        <p
                            class="text-muted mb-0"
                            id="observacionesDetalleCompra">
                        </p>

                    </div>

                    <div class="modal-footer">

                        <button
                            type="button"
                            class="btn btn-outline-secondary px-4"
                            data-bs-dismiss="modal">

                            Cerrar

                        </button>

                    </div>

                </div>

            </div>

        </div>

    `;

    const modal = plantilla.firstElementChild;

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
 * Recupera y muestra la información de una orden.
 *
 * @param {number} id
 */

function abrirModalDetalleCompra(id) {

    const compra = buscarCompraPorId(id);

    if (!compra) {

        mostrarMensajeCompras(
            "La orden de compra no existe.",
            "danger"
        );

        return;
    }

    actualizarTexto(
        "numeroDetalleCompra",
        compra.numero
    );

    actualizarTexto(
        "proveedorDetalleCompra",
        compra.nombreProveedor
    );

    actualizarTexto(
        "emisionDetalleCompra",
        compra.fechaEmision.split("-").reverse().join("-")
    );

    actualizarTexto(
        "recepcionDetalleCompra",
        compra.fechaEstimadaRecepcion.split("-").reverse().join("-")
    );

    const estados = {

        pendiente: ["Pendiente", "text-bg-warning"],
        enviada: ["Enviada", "text-bg-primary"],
        recepcionada: ["Recepcionada", "text-bg-success"],
        cancelada: ["Cancelada", "text-bg-danger"]

    };

    const estado = estados[compra.estado] ||
        ["Desconocido", "text-bg-secondary"];

    const indicador = document.getElementById(
        "estadoDetalleCompra"
    );

    indicador.className = `badge ${estado[1]}`;

    indicador.textContent = estado[0];

    renderizarDetalleCompra(compra.detalles);

    actualizarTexto(
        "subtotalDetalleCompra",
        formatearPrecio(compra.subtotal)
    );

    actualizarTexto(
        "ivaDetalleCompra",
        formatearPrecio(compra.iva)
    );

    actualizarTexto(
        "totalDetalleCompra",
        formatearPrecio(compra.total)
    );

    actualizarTexto(
        "observacionesDetalleCompra",
        compra.observaciones || "Sin observaciones."
    );

    const modal = document.getElementById(
        "modalDetalleCompra"
    );

    bootstrap.Modal
        .getOrCreateInstance(modal)
        .show();
}


/**
 * Renderiza los insumos asociados a una orden.
 *
 * @param {Array} detalles
 */

function renderizarDetalleCompra(detalles) {

    const tabla = document.getElementById(
        "tablaDetalleCompra"
    );

    tabla.replaceChildren();

    const fragmento = document.createDocumentFragment();

    detalles.forEach(detalle => {

        const insumo = buscarInsumoPorId(
            detalle.insumoId
        );

        const fila = document.createElement("tr");

        const valores = [

            detalle.nombreInsumo ||
            insumo?.nombre ||
            "Insumo no disponible",

            detalle.unidad ||
            insumo?.unidad ||
            "-",

            detalle.cantidad,

            formatearPrecio(
                detalle.precioUnitario
            ),

            formatearPrecio(
                detalle.subtotal ??
                calcularSubtotalDetalleCompra(
                    detalle.cantidad,
                    detalle.precioUnitario
                )
            )

        ];

        valores.forEach(valor => {

            const celda = document.createElement("td");

            celda.textContent = valor;

            fila.appendChild(celda);

        });

        fragmento.appendChild(fila);

    });

    tabla.appendChild(fragmento);
}


/**
 * Ejecuta la acción confirmada sobre una orden.
 */

function confirmarAccionCompra() {

    const id = Number(
        document.getElementById("idAccionCompra").value
    );

    const accion = document.getElementById(
        "tipoAccionCompra"
    ).value;

    let resultado;

    switch (accion) {

        case "enviar":

            resultado = enviarCompra(id);
            break;

        case "recepcionar":

            resultado = recepcionarCompra(id);
            break;

        case "cancelar":

            resultado = cancelarCompra(id);
            break;

        default:

            mostrarMensajeCompras(
                "Operación no válida.",
                "danger"
            );

            return;
    }

    const modal = document.getElementById(
        "modalAccionCompra"
    );

    bootstrap.Modal.getInstance(modal)?.hide();

    if (!resultado.exito) {

        mostrarMensajeCompras(
            resultado.mensaje,
            "danger"
        );

        return;
    }

    actualizarVistaCompras();

    mostrarMensajeCompras(
        resultado.mensaje,
        "success"
    );
}
