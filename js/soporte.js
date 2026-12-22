"use strict";

/* ==========================================
   MÓDULO DE AYUDA Y SOPORTE
   Restaurante Siglo XXI
========================================== */

const PERFILES_SOPORTE = Object.freeze({

    administrador: "Administrador",
    cliente: "Cliente",
    bodega: "Encargado de bodega",
    cocina: "Encargado de cocina",
    finanzas: "Encargado de finanzas",
    visitante: "Visitante"

});

/**
 * Representa a un visitante sin sesión iniciada.
 */
const VISITANTE_SOPORTE = Object.freeze({

    id: null,
    nombre: "Visitante",
    rol: "visitante"

});

/**
 * Obtiene el usuario autenticado o el visitante.
 */
function obtenerUsuarioSoporte() {

    const sesion = obtenerSesion();

    if (
        sesion &&
        sesion.rol !== "visitante" &&
        Object.hasOwn(PERFILES_SOPORTE, sesion.rol)
    ) {

        return sesion;

    }

    return VISITANTE_SOPORTE;

}

/**
 * Configura la información del usuario.
 */
function configurarUsuarioSoporte(sesion) {

    document.getElementById(
        "perfilSoporte"
    ).textContent = PERFILES_SOPORTE[sesion.rol];

    document.getElementById(
        "nombreSoporte"
    ).value = sesion.nombre;

}

/**
 * Configura la navegación según el perfil.
 */
function configurarNavegacionSoporte(sesion) {

    const boton = document.getElementById(
        "btnVolverPanel"
    );

    if (sesion.rol === "visitante") {

        boton.textContent = "Volver al inicio";

    }

    boton.addEventListener("click", () => {

        if (sesion.rol === "visitante") {

            window.location.href = "index.html";

            return;

        }

        redirigirPorPerfil(sesion.rol);

    });

}

/**
 * Inicializa el módulo de ayuda y soporte.
 */
function inicializarSoporte() {

    const sesion = obtenerUsuarioSoporte();

    configurarUsuarioSoporte(sesion);

    configurarNavegacionSoporte(sesion);

    mostrarGuiaSoporte(sesion.rol);

    mostrarPreguntasFrecuentes();

    configurarFormularioSoporte(sesion);

}

document.addEventListener(
    "DOMContentLoaded",
    inicializarSoporte
);

/* ==========================================
   GUÍAS DE USUARIO POR PERFIL
========================================== */

const GUIAS_SOPORTE = Object.freeze({

    visitante: [
        {
            titulo: "Iniciar sesión",
            descripcion: "Ingresa tu usuario y contraseña para acceder al sistema."
        },
        {
            titulo: "Problemas de acceso",
            descripcion: "Verifica tus credenciales o consulta con el administrador."
        },
        {
            titulo: "Solicitar soporte",
            descripcion: "Completa el formulario indicando el problema que presentas."
        }
    ],

    administrador: [

        {
            titulo: "Gestión de usuarios",
            descripcion: "Registra, modifica y elimina usuarios, asignando los perfiles correspondientes."
        },
        {
            titulo: "Gestión de productos",
            descripcion: "Administra los productos de la carta, sus precios, categorías y disponibilidad."
        },
        {
            titulo: "Gestión de mesas",
            descripcion: "Administra las mesas, su capacidad, ubicación y estado."
        },
        {
            titulo: "Proveedores y órdenes de compra",
            descripcion: "Gestiona proveedores y supervisa las órdenes de abastecimiento."
        },
        {
            titulo: "Supervisión administrativa",
            descripcion: "Consulta los pedidos, las existencias del inventario y los resultados financieros."
        }

    ],

    cliente: [

        {
            titulo: "Consultar la carta digital",
            descripcion: "Explora los productos disponibles, sus precios y descripciones."
        },
        {
            titulo: "Realizar un pedido",
            descripcion: "Selecciona los productos, revisa el carrito y confirma tu pedido."
        },
        {
            titulo: "Seguimiento del pedido",
            descripcion: "Consulta el estado de preparación de los productos solicitados."
        }

    ],

    bodega: [

        {
            titulo: "Gestión de inventario",
            descripcion: "Consulta y administra las existencias de los insumos del restaurante."
        },
        {
            titulo: "Gestión de recetas",
            descripcion: "Define los ingredientes y cantidades necesarios para preparar cada producto."
        },
        {
            titulo: "Reposición de insumos",
            descripcion: "Identifica los insumos agotados o con stock bajo y consulta las necesidades de abastecimiento."
        }

    ],

    cocina: [

        {
            titulo: "Consultar pedidos",
            descripcion: "Visualiza los pedidos recibidos y su prioridad de atención."
        },
        {
            titulo: "Iniciar preparación",
            descripcion: "Actualiza el estado del pedido cuando comience su preparación."
        },
        {
            titulo: "Finalizar preparación",
            descripcion: "Marca los pedidos como listos para informar que pueden ser entregados."
        }

    ],

    finanzas: [

        {
            titulo: "Registrar pagos",
            descripcion: "Registra los pagos correspondientes a los pedidos del restaurante."
        },
        {
            titulo: "Registrar egresos",
            descripcion: "Incorpora los gastos asociados al funcionamiento del establecimiento."
        },
        {
            titulo: "Consultar movimientos",
            descripcion: "Revisa los ingresos y egresos registrados mediante los filtros disponibles."
        },
        {
            titulo: "Balance financiero",
            descripcion: "Consulta los resultados diarios y mensuales del restaurante."
        }

    ]

});

/**
 * Renderiza las instrucciones correspondientes
 * al perfil del usuario autenticado.
 *
 * @param {string} rol
 */
function mostrarGuiaSoporte(rol) {

    const contenedor = document.getElementById(
        "contenidoGuiaSoporte"
    );

    const instrucciones = GUIAS_SOPORTE[rol] || [];

    contenedor.replaceChildren();

    instrucciones.forEach((instruccion, indice) => {

        const elemento = document.createElement("div");

        elemento.className =
            "d-flex align-items-start gap-3 border-bottom py-3";

        const numero = document.createElement("span");

        numero.className =
            "badge rounded-pill text-bg-secondary";

        numero.textContent = indice + 1;

        const contenido = document.createElement("div");

        const titulo = document.createElement("h6");

        titulo.className = "fw-semibold mb-1";

        titulo.textContent = instruccion.titulo;

        const descripcion = document.createElement("p");

        descripcion.className = "text-muted mb-0";

        descripcion.textContent = instruccion.descripcion;

        contenido.append(titulo, descripcion);

        elemento.append(numero, contenido);

        contenedor.appendChild(elemento);

    });

}

/* ==========================================
   PREGUNTAS FRECUENTES
========================================== */

const PREGUNTAS_FRECUENTES = Object.freeze([

    {
        pregunta: "¿Qué hago si olvidé mi contraseña?",
        respuesta: "Solicita al administrador del sistema que actualice tu contraseña mediante el módulo de gestión de usuarios."
    },
    {
        pregunta: "¿Por qué no puedo acceder a determinadas funciones?",
        respuesta: "Cada perfil dispone de funciones específicas según sus responsabilidades. Si necesitas permisos adicionales, consulta con el administrador."
    },
    {
        pregunta: "¿Cómo puedo cambiar mi contraseña?",
        respuesta: "En esta versión del sistema, las modificaciones de contraseña son realizadas por el administrador."
    },
    {
        pregunta: "¿Qué hago si una función no responde?",
        respuesta: "Actualiza la página y verifica si el problema continúa. Si persiste, registra una solicitud de soporte indicando la función afectada."
    },
    {
        pregunta: "¿Dónde se almacena la información?",
        respuesta: "Esta versión académica utiliza el almacenamiento local del navegador. Los registros no se sincronizan con otros dispositivos."
    },
    {
        pregunta: "¿Cómo puedo proteger mi cuenta?",
        respuesta: "No compartas tus credenciales, evita ingresar información sensible y cierra tu sesión cuando termines de utilizar el sistema."
    },
    {
        pregunta: "¿Cómo puedo solicitar ayuda?",
        respuesta: "Completa el formulario de soporte indicando el tipo de consulta, asunto y descripción del problema. Las solicitudes son simuladas y no se envían a un servicio externo."
    }

]);

/**
 * Genera las preguntas frecuentes mediante
 * el componente Accordion de Bootstrap.
 */
function mostrarPreguntasFrecuentes() {

    const contenedor = document.getElementById(
        "preguntasFrecuentes"
    );

    contenedor.replaceChildren();

    PREGUNTAS_FRECUENTES.forEach((item, indice) => {

        const idPregunta = `preguntaSoporte${indice}`;

        const idRespuesta = `respuestaSoporte${indice}`;

        const elemento = document.createElement("div");

        elemento.className = "accordion-item";

        const encabezado = document.createElement("h3");

        encabezado.className = "accordion-header";

        encabezado.id = idPregunta;

        const boton = document.createElement("button");

        boton.className = "accordion-button collapsed";

        boton.type = "button";

        boton.setAttribute("data-bs-toggle", "collapse");

        boton.setAttribute(
            "data-bs-target",
            `#${idRespuesta}`
        );

        boton.setAttribute("aria-expanded", "false");

        boton.setAttribute("aria-controls", idRespuesta);

        boton.textContent = item.pregunta;

        const respuesta = document.createElement("div");

        respuesta.id = idRespuesta;

        respuesta.className = "accordion-collapse collapse";

        respuesta.setAttribute(
            "aria-labelledby",
            idPregunta
        );

        respuesta.setAttribute(
            "data-bs-parent",
            "#preguntasFrecuentes"
        );

        const contenido = document.createElement("div");

        contenido.className = "accordion-body";

        contenido.textContent = item.respuesta;

        encabezado.appendChild(boton);

        respuesta.appendChild(contenido);

        elemento.append(encabezado, respuesta);

        contenedor.appendChild(elemento);

    });

}

/* ==========================================
   GESTIÓN DE SOLICITUDES DE SOPORTE
========================================== */

const CATEGORIAS_SOPORTE = Object.freeze([

    "acceso",
    "funcionalidad",
    "consulta",
    "sugerencia",
    "otro"

]);

/**
 * Obtiene las solicitudes almacenadas.
 *
 * @returns {Array}
 */
function listarSolicitudesSoporte() {

    return obtenerDatos(STORAGE_KEYS.SOPORTE, []);

}

/**
 * Valida los datos de una solicitud.
 *
 * @param {Object} datos
 * @returns {string|null}
 */
function validarSolicitudSoporte(datos) {

    if (!CATEGORIAS_SOPORTE.includes(datos.categoria)) {

        return "Selecciona un tipo de consulta válido.";

    }

    if (datos.asunto.length < 5 ||
        datos.asunto.length > 100) {

        return "El asunto debe contener entre 5 y 100 caracteres.";

    }

    if (datos.descripcion.length < 10 ||
        datos.descripcion.length > 1000) {

        return "La descripción debe contener entre 10 y 1000 caracteres.";

    }

    return null;

}

/**
 * Registra una solicitud de soporte.
 *
 * @param {Object} datos
 * @returns {Object}
 */
function crearSolicitudSoporte(datos) {

    const sesion = obtenerUsuarioSoporte();

    const error = validarSolicitudSoporte(datos);

    if (error) {

        return {
            exito: false,
            mensaje: error
        };

    }

    const solicitudes = listarSolicitudesSoporte();

    const id = generarId(solicitudes);

    const numero = `SOP-${String(id).padStart(4, "0")}`;

    const solicitud = {

        id: id,
        numero: numero,
        usuarioId: sesion.id,
        nombreUsuario: sesion.nombre,
        perfil: sesion.rol,
        categoria: datos.categoria,
        asunto: datos.asunto,
        descripcion: datos.descripcion,
        estado: "pendiente",
        fechaCreacion: new Date().toISOString()

    };

    solicitudes.push(solicitud);

    if (!guardarDatos(STORAGE_KEYS.SOPORTE, solicitudes)) {

        return {
            exito: false,
            mensaje: "No fue posible guardar la solicitud."
        };

    }

    return {

        exito: true,

        mensaje: `Solicitud ${numero} registrada correctamente en el prototipo.`,

        solicitud: solicitud

    };

}

/* ==========================================
   INTERFAZ DEL FORMULARIO DE SOPORTE
========================================== */

/**
 * Presenta mensajes de confirmación o error.
 *
 * @param {string} mensaje
 * @param {boolean} exito
 */
function mostrarMensajeSoporte(mensaje, exito) {

    const contenedor = document.getElementById(
        "mensajeSoporte"
    );

    contenedor.className = exito
        ? "alert alert-success"
        : "alert alert-danger";

    contenedor.textContent = mensaje;

}

/**
 * Configura el formulario de solicitudes.
 *
 * @param {Object} sesion
 */
function configurarFormularioSoporte(sesion) {

    const formulario = document.getElementById(
        "formularioSoporte"
    );

    const boton = document.getElementById(
        "btnRegistrarSoporte"
    );

    boton.disabled = false;

    formulario.addEventListener("submit", (evento) => {

        evento.preventDefault();

        const datos = {

            categoria: document.getElementById(
                "categoriaSoporte"
            ).value,

            asunto: document.getElementById(
                "asuntoSoporte"
            ).value.trim(),

            descripcion: document.getElementById(
                "descripcionSoporte"
            ).value.trim()

        };

        const resultado = crearSolicitudSoporte(datos);

        mostrarMensajeSoporte(
            resultado.mensaje,
            resultado.exito
        );

        if (resultado.exito) {

            formulario.reset();

            configurarUsuarioSoporte(sesion);

        }

        document.getElementById(
            "mensajeSoporte"
        ).scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });

    });

}