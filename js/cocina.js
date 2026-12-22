
"use strict";

/* ========================================
   GESTIÓN DE PEDIDOS EN COCINA
======================================== */

/**
 * Obtiene los pedidos correspondientes
 * a los estados operativos de cocina.
 */
function obtenerPedidosCocina() {

    const estadosPermitidos = [
        "pendiente",
        "en-preparacion",
        "listo"
    ];

    return listarPedidos()
        .filter(pedido =>
            estadosPermitidos.includes(pedido.estado)
        )
        .sort((a, b) => a.id - b.id);

}

/**
 * Actualiza los indicadores del tablero.
 */
function actualizarIndicadoresCocina(pedidos) {

    const indicadores = {

        totalPendientesCocina: pedidos.filter(
            pedido => pedido.estado === "pendiente"
        ).length,

        totalPreparacionCocina: pedidos.filter(
            pedido => pedido.estado === "en-preparacion"
        ).length,

        totalListosCocina: pedidos.filter(
            pedido => pedido.estado === "listo"
        ).length

    };

    Object.entries(indicadores).forEach(([id, valor]) => {

        document.getElementById(id).textContent = valor;

    });

}

/**
 * Estima el tiempo de preparación considerando
 * que los productos pueden prepararse en paralelo.
 */
function calcularTiempoPedidoCocina(pedido) {

    const productos = obtenerDatos(
        STORAGE_KEYS.PRODUCTOS
    );

    const tiempos = pedido.detalles.map(detalle => {

        const producto = productos.find(
            item => Number(item.id) === Number(detalle.productoId)
        );

        return Number(producto?.tiempoPreparacion) || 0;

    });

    return Math.max(0, ...tiempos);

}

/**
 * Construye una tarjeta individual de pedido.
 */
function crearTarjetaPedidoCocina(pedido) {

    const tarjeta = document.createElement("article");

    tarjeta.className = "tarjeta-pedido-cocina";

    tarjeta.innerHTML = `

        <div class="d-flex justify-content-between
            align-items-center mb-2">

            <strong class="numero-pedido-cocina"></strong>

            <span class="mesa-pedido badge text-bg-secondary"></span>

        </div>

        <hr>

        <ul class="detalle-pedido-cocina"></ul>

        <div class="tiempo-pedido text-muted mb-3">

            <i class="bi bi-clock me-1"></i>

            <span></span>

        </div>

        <div class="acciones-pedido-cocina"></div>

    `;

    tarjeta.querySelector(
        ".numero-pedido-cocina"
    ).textContent = pedido.numero;

    tarjeta.querySelector(
        ".mesa-pedido"
    ).textContent =
        `Mesa ${String(pedido.numeroMesa).padStart(2, "0")}`;

    const lista = tarjeta.querySelector(
        ".detalle-pedido-cocina"
    );

    pedido.detalles.forEach(detalle => {

        const elemento = document.createElement("li");

        elemento.textContent =
            `${detalle.cantidad} × ${detalle.nombre}`;

        lista.appendChild(elemento);

    });

    const tiempo = calcularTiempoPedidoCocina(pedido);

    tarjeta.querySelector(
        ".tiempo-pedido span"
    ).textContent = tiempo > 0
        ? `${tiempo} minutos estimados`
        : "Tiempo no disponible";

    const acciones = tarjeta.querySelector(
        ".acciones-pedido-cocina"
    );

    if (pedido.estado === "pendiente") {

        acciones.innerHTML = `

            <button type="button"
                class="btn btn-principal w-100"
                data-accion-cocina="preparar">

                <i class="bi bi-fire me-1"></i>
                Iniciar preparación

            </button>

        `;

    } else if (pedido.estado === "en-preparacion") {

        acciones.innerHTML = `

            <button type="button"
                class="btn btn-confirmar w-100"
                data-accion-cocina="listo">

                <i class="bi bi-check-circle me-1"></i>
                Marcar como listo

            </button>

        `;

    } else if (pedido.estado === "listo") {

        acciones.innerHTML = `

            <div class="alert alert-success mb-0">

                <i class="bi bi-bell me-1"></i>
                Pedido listo para entregar.

            </div>

        `;

    }

    const boton = acciones.querySelector("button");

    if (boton) {

        boton.dataset.id = pedido.id;

    }

    return tarjeta;

}

/**
 * Renderiza los pedidos de una columna.
 */
function renderizarColumnaCocina(id, pedidos, mensaje) {

    const contenedor = document.getElementById(id);

    contenedor.replaceChildren();

    if (pedidos.length === 0) {

        const aviso = document.createElement("p");

        aviso.className = "text-muted text-center py-4";

        aviso.textContent = mensaje;

        contenedor.appendChild(aviso);

        return;

    }

    pedidos.forEach(pedido => {

        contenedor.appendChild(
            crearTarjetaPedidoCocina(pedido)
        );

    });

}

/**
 * Actualiza el tablero completo.
 */
function actualizarTableroCocina() {

    const pedidos = obtenerPedidosCocina();

    actualizarIndicadoresCocina(pedidos);

    renderizarColumnaCocina(
        "pedidosPendientesCocina",
        pedidos.filter(
            pedido => pedido.estado === "pendiente"
        ),
        "No hay pedidos pendientes."
    );

    renderizarColumnaCocina(
        "pedidosPreparacionCocina",
        pedidos.filter(
            pedido => pedido.estado === "en-preparacion"
        ),
        "No hay pedidos en preparación."
    );

    renderizarColumnaCocina(
        "pedidosListosCocina",
        pedidos.filter(
            pedido => pedido.estado === "listo"
        ),
        "No hay pedidos listos para entregar."
    );

}

/* ========================================
   INICIALIZACIÓN DEL PERFIL
======================================== */

function inicializarCocina() {

    const sesion = protegerRuta(ROLES.COCINA);

    if (!sesion) {

        return;

    }

    document.getElementById(
        "nombreUsuario"
    ).textContent = sesion.nombre;

    document.getElementById(
        "btnActualizarCocina"
    ).addEventListener(
        "click",
        actualizarTableroCocina
    );

    document.getElementById(
        "btnCerrarSesion"
    ).addEventListener("click", () => {

        if (confirm("¿Deseas cerrar sesión?")) {

            cerrarSesion();

        }

    });

    configurarAccionesCocina();
    
    actualizarTableroCocina();

}

document.addEventListener(
    "DOMContentLoaded",
    inicializarCocina
);


/* ========================================
   ACCIONES DEL TABLERO DE COCINA
======================================== */

/**
 * Muestra mensajes de confirmación o error.
 */
function mostrarMensajeCocina(mensaje, tipo = "success") {

    const contenedor = document.getElementById(
        "mensajeCocina"
    );

    contenedor.className = `alert alert-${tipo} mb-3`;

    contenedor.textContent = mensaje;

}

/**
 * Gestiona las acciones de los pedidos.
 */
function configurarAccionesCocina() {

    document.addEventListener("click", evento => {

        const boton = evento.target.closest(
            "button[data-accion-cocina]"
        );

        if (!boton || boton.disabled) {

            return;

        }

        const id = Number(boton.dataset.id);

        const accion = boton.dataset.accionCocina;

        let nuevoEstado;

        if (accion === "preparar") {

            nuevoEstado = "en-preparacion";

        } else if (accion === "listo") {

            nuevoEstado = "listo";

        } else {

            return;

        }

        const resultado = cambiarEstadoPedido(
            id,
            nuevoEstado
        );

        if (!resultado.exito) {

            mostrarMensajeCocina(
                resultado.mensaje,
                "danger"
            );

            return;

        }

        actualizarTableroCocina();

        mostrarMensajeCocina(resultado.mensaje);

    });

}
