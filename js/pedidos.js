
/**
 * Restaurante Siglo XXI
 * Gestión centralizada de pedidos.
 */

"use strict";

const ESTADOS_PEDIDOS = Object.freeze({

    PENDIENTE: "pendiente",

    PREPARACION: "en-preparacion",

    LISTO: "listo",

    ENTREGADO: "entregado",

    PAGADO: "pagado",

    CANCELADO: "cancelado"

});

const NOMBRES_ESTADOS_PEDIDOS = Object.freeze({

    pendiente: "Pendiente",

    "en-preparacion": "En preparación",

    listo: "Listo para entregar",

    entregado: "Entregado",

    pagado: "Pagado",

    cancelado: "Cancelado"

});

/**
 * Obtiene los pedidos almacenados.
 */

function listarPedidos() {

    return obtenerDatos(STORAGE_KEYS.PEDIDOS);

}

/**
 * Busca un pedido por su identificador.
 */

function buscarPedidoPorId(id) {

    return listarPedidos().find(
        pedido => Number(pedido.id) === Number(id)
    );

}

/**
 * Genera el número visible del pedido.
 */

function formatearNumeroPedido(id) {

    return `PED-${String(id).padStart(4, "0")}`;

}

/**
 * Obtiene los pedidos asociados a un cliente.
 */

function listarPedidosCliente(clienteId) {

    return listarPedidos()
        .filter(pedido =>
            Number(pedido.clienteId) === Number(clienteId)
        )
        .sort((a, b) => b.id - a.id);

}

/**
 * Registra un pedido y actualiza la mesa.
 */

function crearPedido(mesaId, carrito) {

    const sesion = obtenerSesion();

    if (!sesion || sesion.rol !== ROLES.CLIENTE) {

        return {
            exito: false,
            mensaje: "No tienes permisos para realizar pedidos."
        };

    }

    const mesas = obtenerDatos(STORAGE_KEYS.MESAS);

    const mesa = mesas.find(
        elemento => Number(elemento.id) === Number(mesaId)
    );

    if (!mesa || mesa.estado !== "disponible") {

        return {
            exito: false,
            mensaje: "Selecciona una mesa disponible."
        };

    }

    if (!Array.isArray(carrito) || carrito.length === 0) {

        return {
            exito: false,
            mensaje: "El carrito está vacío."
        };

    }

    const productos = obtenerDatos(
        STORAGE_KEYS.PRODUCTOS
    );

    const detalles = [];

    for (const elemento of carrito) {

        const producto = productos.find(
            registro =>
                Number(registro.id) === Number(elemento.productoId)
        );

        const cantidad = Number(elemento.cantidad);

        if (
            !producto ||
            !producto.disponible ||
            !Number.isInteger(cantidad) ||
            cantidad < 1 ||
            cantidad > 99 ||
            !Number.isFinite(Number(producto.precio)) ||
            Number(producto.precio) <= 0
        ) {

            return {
                exito: false,
                mensaje: "Revisa los productos y cantidades del pedido."
            };

        }

        const precio = Number(producto.precio);

        detalles.push({

            productoId: producto.id,

            nombre: producto.nombre,

            cantidad,

            precioUnitario: precio,

            subtotal: precio * cantidad,

            tiempoPreparacion:
                Number(producto.tiempoPreparacion) || 0

        });

    }

    const pedidos = listarPedidos();

    const id = generarId(pedidos);

    const pedido = {

        id,

        numero: formatearNumeroPedido(id),

        clienteId: sesion.id,

        nombreCliente: sesion.nombre,

        mesaId: mesa.id,

        numeroMesa: mesa.numero,

        detalles,

        total: detalles.reduce(
            (suma, detalle) => suma + detalle.subtotal,
            0
        ),

        estado: ESTADOS_PEDIDOS.PENDIENTE,

        fechaCreacion: new Date().toISOString(),

        fechaModificacion: new Date().toISOString()

    };

    const mesasActualizadas = mesas.map(elemento => {

        if (Number(elemento.id) === Number(mesa.id)) {

            return {

                ...elemento,

                estado: "ocupada",

                fechaModificacion: new Date().toISOString()

            };

        }

        return elemento;

    });

    if (!guardarDatos(
        STORAGE_KEYS.PEDIDOS,
        [...pedidos, pedido]
    )) {

        return {
            exito: false,
            mensaje: "No fue posible registrar el pedido."
        };

    }

    if (!guardarDatos(
        STORAGE_KEYS.MESAS,
        mesasActualizadas
    )) {

        const restaurado = guardarDatos(
            STORAGE_KEYS.PEDIDOS,
            pedidos
        );

        return {
            exito: false,
            mensaje: restaurado
                ? "No fue posible actualizar la mesa."
                : "Error de almacenamiento. Revisa los pedidos registrados."
        };

    }

    return {

        exito: true,

        mensaje: `Pedido ${pedido.numero} registrado correctamente.`,

        pedido

    };
}


/* ========================================
   ACTUALIZACIÓN DE ESTADOS DE PEDIDOS
======================================== */

/**
 * Actualiza el estado de un pedido,
 * validando los permisos y las transiciones.
 *
 * @param {number} id Identificador del pedido.
 * @param {string} nuevoEstado Estado solicitado.
 * @returns {Object} Resultado de la operación.
 */
function cambiarEstadoPedido(id, nuevoEstado) {

    const sesion = obtenerSesion();

    if (!sesion || sesion.rol !== ROLES.COCINA) {

        return {
            exito: false,
            mensaje: "No tienes permisos para realizar esta acción."
        };

    }

    const pedidos = listarPedidos();

    const pedido = pedidos.find(
        item => Number(item.id) === Number(id)
    );

    if (!pedido) {

        return {
            exito: false,
            mensaje: "El pedido no existe."
        };

    }

    const transiciones = {

        pendiente: ["en-preparacion"],

        "en-preparacion": ["listo"]

    };

    const estadosPermitidos =
        transiciones[pedido.estado] || [];

    if (!estadosPermitidos.includes(nuevoEstado)) {

        return {
            exito: false,
            mensaje: "El cambio de estado no está permitido."
        };

    }

    pedido.estado = nuevoEstado;

    pedido.fechaModificacion =
        new Date().toISOString();

    if (nuevoEstado === "en-preparacion") {

        pedido.fechaInicioPreparacion =
            new Date().toISOString();

    }

    if (nuevoEstado === "listo") {

        pedido.fechaPreparacionFinalizada =
            new Date().toISOString();

    }

    if (!guardarDatos(STORAGE_KEYS.PEDIDOS, pedidos)) {

        return {
            exito: false,
            mensaje: "No fue posible actualizar el pedido."
        };

    }

    return {
        exito: true,
        mensaje: `Pedido ${pedido.numero} actualizado correctamente.`,
        pedido: pedido
    };

}
