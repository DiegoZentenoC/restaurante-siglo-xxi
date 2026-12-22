
/**
 * Restaurante Siglo XXI
 * Módulo de autenticación y control de acceso.
 *
 * Autenticación demostrativa del prototipo.
 * No sustituye la autenticación desde un servidor.
 */

"use strict";

// Rutas asociadas a cada perfil.

const RUTAS_PERFILES = Object.freeze({
    [ROLES.ADMINISTRADOR]: "administrador.html",
    [ROLES.CLIENTE]: "cliente.html",
    [ROLES.BODEGA]: "bodega.html",
    [ROLES.FINANZAS]: "finanzas.html",
    [ROLES.COCINA]: "cocina.html"
});

/**
 * Valida las credenciales de un usuario activo.
 *
 * @param {string} usuario
 * @param {string} contrasena
 * @returns {Object|null}
 */

function autenticarUsuario(usuario, contrasena) {
    const usuarios = obtenerDatos(STORAGE_KEYS.USUARIOS);

    return usuarios.find(registro =>
        registro.usuario.toLowerCase() === usuario.toLowerCase() &&
        registro.contrasena === contrasena &&
        registro.activo === true
    ) || null;
}

/**
 * Crea una sesión temporal sin almacenar la contraseña.
 *
 * @param {Object} usuario
 * @returns {boolean}
 */

function crearSesion(usuario) {
    const sesion = {
        id: usuario.id,
        nombre: usuario.nombre,
        usuario: usuario.usuario,
        rol: usuario.rol,
        fechaInicio: new Date().toISOString()
    };

    try {
        sessionStorage.setItem(
            STORAGE_KEYS.SESION,
            JSON.stringify(sesion)
        );

        return true;

    } catch (error) {
        console.error("Error al crear la sesión:", error);
        return false;
    }
}

/**
 * Recupera y valida la sesión actual.
 *
 * @returns {Object|null}
 */

function obtenerSesion() {
    try {
        const datos = sessionStorage.getItem(STORAGE_KEYS.SESION);

        if (!datos) {
            return null;
        }

        const sesion = JSON.parse(datos);
        const usuarios = obtenerDatos(STORAGE_KEYS.USUARIOS);

        const usuario = usuarios.find(registro =>
            registro.id === sesion.id &&
            registro.activo === true &&
            registro.rol === sesion.rol
        );

        if (!usuario) {
            sessionStorage.removeItem(STORAGE_KEYS.SESION);
            return null;
        }

        return {
            id: usuario.id,
            nombre: usuario.nombre,
            usuario: usuario.usuario,
            rol: usuario.rol,
            fechaInicio: sesion.fechaInicio
        };

    } catch (error) {
        console.error("Error al recuperar la sesión:", error);
        return null;
    }
}

/**
 * Finaliza la sesión y regresa al inicio.
 */

function cerrarSesion() {
    sessionStorage.removeItem(STORAGE_KEYS.SESION);
    window.location.replace("index.html");
}

/**
 * Redirige al usuario según su perfil.
 *
 * @param {string} rol
 */

function redirigirPorPerfil(rol) {
    const ruta = RUTAS_PERFILES[rol];

    if (ruta) {
        window.location.replace(ruta);
    } else {
        cerrarSesion();
    }
}

/**
 * Verifica el acceso a un módulo determinado.
 *
 * @param {string} rolRequerido
 * @returns {Object|null}
 */

function protegerRuta(rolRequerido) {
    const sesion = obtenerSesion();

    if (!sesion) {
        window.location.replace("index.html");
        return null;
    }

    if (sesion.rol !== rolRequerido) {
        redirigirPorPerfil(sesion.rol);
        return null;
    }

    return sesion;
}

/**
 * Presenta mensajes de retroalimentación.
 *
 * @param {string} mensaje
 * @param {string} tipo
 */

function mostrarMensajeLogin(mensaje, tipo = "danger") {
    const alerta = document.getElementById("mensajeLogin");

    if (!alerta) {
        return;
    }

    alerta.className = `alert alert-${tipo}`;
    alerta.textContent = mensaje;
}

/**
 * Alterna la visibilidad de la contraseña.
 */

function configurarVisibilidadContrasena() {
    const boton = document.getElementById("mostrarContrasena");
    const campo = document.getElementById("contrasena");

    if (!boton || !campo) {
        return;
    }

    boton.addEventListener("click", () => {
        const esVisible = campo.type === "text";

        campo.type = esVisible ? "password" : "text";

        const icono = boton.querySelector("i");

        if (icono) {
            icono.className = esVisible
                ? "bi bi-eye"
                : "bi bi-eye-slash";
        }

        boton.setAttribute(
            "aria-label",
            esVisible
                ? "Mostrar contraseña"
                : "Ocultar contraseña"
        );
    });
}

/**
 * Procesa el formulario de inicio de sesión.
 *
 * @param {Event} evento
 */

function procesarLogin(evento) {
    evento.preventDefault();

    const usuario = document
        .getElementById("usuario")
        .value.trim();

    const contrasena = document
        .getElementById("contrasena")
        .value;

    if (!usuario || !contrasena) {
        mostrarMensajeLogin(
            "Debes completar todos los campos."
        );

        return;
    }

    const usuarioAutenticado = autenticarUsuario(
        usuario,
        contrasena
    );

    if (!usuarioAutenticado) {
        mostrarMensajeLogin(
            "Credenciales incorrectas o usuario no disponible."
        );

        return;
    }

    if (!crearSesion(usuarioAutenticado)) {
        mostrarMensajeLogin(
            "No fue posible iniciar la sesión."
        );

        return;
    }

    redirigirPorPerfil(usuarioAutenticado.rol);
}

/**
 * Inicializa los eventos de la pantalla de acceso.
 */

function inicializarAutenticacion() {
    const formulario = document.getElementById("loginForm");

    if (!formulario) {
        return;
    }

    const sesion = obtenerSesion();

    if (sesion) {
        redirigirPorPerfil(sesion.rol);
        return;
    }

    configurarVisibilidadContrasena();

    formulario.addEventListener("submit", procesarLogin);
}

document.addEventListener(
    "DOMContentLoaded",
    inicializarAutenticacion
);
