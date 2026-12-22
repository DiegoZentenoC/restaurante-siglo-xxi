
/**
 * Restaurante Siglo XXI
 * Módulo de administración.
 *
 * Gestiona la navegación, los indicadores y los eventos
 * del panel administrativo.
 */

"use strict";

// Configuración de las secciones administrativas.

const SECCIONES_ADMIN = Object.freeze({
    inicio: "Panel de administración",
    usuarios: "Gestión de usuarios",
    productos: "Gestión de productos",
    mesas: "Gestión de mesas",
    proveedores: "Gestión de proveedores",
    compras: "Órdenes de compra",
    pedidos: "Supervisión de pedidos",
    inventario: "Supervisión de inventario",
    finanzas: "Supervisión de finanzas"
});

let contenidoInicio = "";

/**
 * Actualiza el contenido textual de un elemento.
 *
 * @param {string} id
 * @param {string|number} valor
 */

function actualizarTexto(id, valor) {
    const elemento = document.getElementById(id);

    if (elemento) {
        elemento.textContent = valor;
    }
}

/**
 * Presenta la información del usuario autenticado.
 *
 * @param {Object} sesion
 */

function mostrarUsuario(sesion) {
    actualizarTexto("nombreUsuario", sesion.nombre);
}

/**
 * Presenta la fecha actual en formato chileno.
 */

function mostrarFechaActual() {
    const fecha = new Intl.DateTimeFormat("es-CL", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    }).format(new Date());

    actualizarTexto("fechaActual", fecha);
}

/**
 * Calcula y actualiza los indicadores administrativos.
 */

function actualizarIndicadores() {
    const usuarios = obtenerDatos(STORAGE_KEYS.USUARIOS);
    const productos = obtenerDatos(STORAGE_KEYS.PRODUCTOS);
    const mesas = obtenerDatos(STORAGE_KEYS.MESAS);
    const pedidos = obtenerDatos(STORAGE_KEYS.PEDIDOS);

    const usuariosActivos = usuarios.filter(
        usuario => usuario.activo === true
    ).length;

    const pedidosPendientes = pedidos.filter(
        pedido => pedido.estado === "pendiente"
    ).length;

    actualizarTexto("totalUsuarios", usuariosActivos);
    actualizarTexto("totalProductos", productos.length);
    actualizarTexto("totalMesas", mesas.length);
    actualizarTexto("totalPedidos", pedidosPendientes);
}

/**
 * Actualiza la opción seleccionada del menú lateral.
 *
 * @param {string} seccion
 */

function actualizarMenuActivo(seccion) {
    const enlaces = document.querySelectorAll(
        ".sidebar-link[data-seccion]"
    );

    enlaces.forEach(enlace => {
        const activo = enlace.dataset.seccion === seccion;

        enlace.classList.toggle("active", activo);

        if (activo) {
            enlace.setAttribute("aria-current", "page");
        } else {
            enlace.removeAttribute("aria-current");
        }
    });
}

/**
 * Presenta una sección pendiente de implementación.
 *
 * @param {HTMLElement} contenedor
 * @param {string} titulo
 */

function mostrarSeccionPendiente(contenedor, titulo) {
    contenedor.replaceChildren();

    const tarjeta = document.createElement("section");
    tarjeta.className = "content-card";

    const encabezado = document.createElement("h2");
    encabezado.className = "section-title";
    encabezado.textContent = titulo;

    const descripcion = document.createElement("p");
    descripcion.className = "text-muted mb-4";
    descripcion.textContent =
        "Este módulo se encuentra en desarrollo.";

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "btn btn-principal px-4";
    boton.dataset.seccion = "inicio";
    boton.textContent = "Volver al panel principal";

    tarjeta.append(encabezado, descripcion, boton);
    contenedor.appendChild(tarjeta);
}

/**
 * Carga la sección administrativa seleccionada.
 *
 * @param {string} seccion
 */

function cargarSeccion(seccion) {
    if (!Object.hasOwn(SECCIONES_ADMIN, seccion)) {
        return;
    }

    const contenedor = document.getElementById(
        "contenidoPrincipal"
    );

    if (!contenedor) {
        return;
    }

    const titulo = SECCIONES_ADMIN[seccion];

    actualizarTexto("tituloPagina", titulo);
    actualizarMenuActivo(seccion);

    if (seccion === "inicio") {
        contenedor.innerHTML = contenidoInicio;
        actualizarIndicadores();

    } else if (seccion === "usuarios") {
        mostrarModuloUsuarios(contenedor);

    } else if (seccion === "productos") {
        mostrarModuloProductos(contenedor);

    } else if (seccion === "mesas") {
        mostrarModuloMesas(contenedor);


    } else if (seccion === "proveedores") {
        mostrarModuloProveedores(contenedor);

    } else if (seccion === "compras") {

        mostrarModuloCompras(contenedor);

    } else if (seccion === "pedidos") {

        mostrarSupervisionPedidos(contenedor);

    } else if (seccion === "inventario") {

        mostrarSupervisionInventario(contenedor);

    } else if (seccion === "finanzas") {

        mostrarSupervisionFinanzas(contenedor);

    } else {

        mostrarSeccionPendiente(contenedor, titulo);

    }


    cerrarMenuMovil();
}

/**
 * Actualiza el estado accesible del botón de navegación.
 */

function actualizarEstadoMenu() {
    const layout = document.querySelector(".dashboard-layout");
    const boton = document.getElementById("btnMenu");

    if (!layout || !boton) {
        return;
    }

    const esMovil = window.innerWidth <= 991;

    const expandido = esMovil
        ? layout.classList.contains("sidebar-open")
        : !layout.classList.contains("sidebar-collapsed");

    boton.setAttribute("aria-expanded", String(expandido));
}

/**
 * Cierra el menú lateral en dispositivos móviles.
 */

function cerrarMenuMovil() {
    const layout = document.querySelector(".dashboard-layout");

    if (layout && window.innerWidth <= 991) {
        layout.classList.remove("sidebar-open");
    }

    actualizarEstadoMenu();
}

/**
 * Configura la apertura y cierre del menú lateral.
 */

function configurarMenuLateral() {
    const boton = document.getElementById("btnMenu");
    const layout = document.querySelector(".dashboard-layout");

    if (!boton || !layout) {
        return;
    }

    boton.addEventListener("click", () => {
        if (window.innerWidth <= 991) {
            layout.classList.toggle("sidebar-open");
        } else {
            layout.classList.toggle("sidebar-collapsed");
        }

        actualizarEstadoMenu();
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth > 991) {
            layout.classList.remove("sidebar-open");
        }

        actualizarEstadoMenu();
    });

    document.addEventListener("keydown", evento => {
        if (evento.key === "Escape") {
            cerrarMenuMovil();
        }
    });

    actualizarEstadoMenu();
}

/**
 * Configura la navegación mediante delegación de eventos.
 */

function configurarNavegacion() {
    document.addEventListener("click", evento => {
        const boton = evento.target.closest(
            "button[data-seccion]"
        );

        if (boton) {
            cargarSeccion(boton.dataset.seccion);
        }
    });
}

/**
 * Configura el cierre de sesión.
 */

function configurarCierreSesion() {
    const boton = document.getElementById("btnCerrarSesion");

    if (!boton) {
        return;
    }

    boton.addEventListener("click", () => {
        const confirmar = window.confirm(
            "¿Estás seguro de que deseas cerrar sesión?"
        );

        if (confirmar) {
            cerrarSesion();
        }
    });
}

/**
 * Inicializa el módulo administrativo.
 */

function inicializarAdministrador() {
    const sesion = protegerRuta(ROLES.ADMINISTRADOR);

    if (!sesion) {
        return;
    }

    const contenedor = document.getElementById(
        "contenidoPrincipal"
    );

    if (!contenedor) {
        return;
    }

    contenidoInicio = contenedor.innerHTML;

    mostrarUsuario(sesion);
    mostrarFechaActual();
    configurarMenuLateral();
    configurarNavegacion();
    configurarCierreSesion();
    cargarSeccion("inicio");
}

document.addEventListener(
    "DOMContentLoaded",
    inicializarAdministrador
);
