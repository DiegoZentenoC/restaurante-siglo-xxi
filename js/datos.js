
/**
 * Restaurante Siglo XXI
 * Módulo de almacenamiento y datos iniciales.
 *
 * Persistencia mediante LocalStorage.
 * Los datos y credenciales son exclusivamente demostrativos.
 */

"use strict";

// Claves de almacenamiento del sistema.

const STORAGE_KEYS = Object.freeze({
    USUARIOS: "sigloXXI_usuarios",
    PRODUCTOS: "sigloXXI_productos",
    MESAS: "sigloXXI_mesas",
    PROVEEDORES: "sigloXXI_proveedores",
    INVENTARIO: "sigloXXI_inventario",
    RECETAS: "sigloXXI_recetas",
    PEDIDOS: "sigloXXI_pedidos",
    COMPRAS: "sigloXXI_compras",
    FINANZAS: "sigloXXI_finanzas",
    SOPORTE: "sigloXXI_soporte",
    SESION: "sigloXXI_sesion"
});

// Perfiles disponibles en el sistema.

const ROLES = Object.freeze({
    ADMINISTRADOR: "administrador",
    CLIENTE: "cliente",
    BODEGA: "bodega",
    FINANZAS: "finanzas",
    COCINA: "cocina"
});

// Usuarios demostrativos.

const USUARIOS_INICIALES = [
    {
        id: 1,
        nombre: "Administrador General",
        usuario: "admin",
        contrasena: "Admin123",
        rol: ROLES.ADMINISTRADOR,
        activo: true
    },
    {
        id: 2,
        nombre: "Cliente de Prueba",
        usuario: "cliente",
        contrasena: "Cliente123",
        rol: ROLES.CLIENTE,
        activo: true
    },
    {
        id: 3,
        nombre: "Encargado de Bodega",
        usuario: "bodega",
        contrasena: "Bodega123",
        rol: ROLES.BODEGA,
        activo: true
    },
    {
        id: 4,
        nombre: "Encargado de Finanzas",
        usuario: "finanzas",
        contrasena: "Finanzas123",
        rol: ROLES.FINANZAS,
        activo: true
    },
    {
        id: 5,
        nombre: "Encargado de Cocina",
        usuario: "cocina",
        contrasena: "Cocina123",
        rol: ROLES.COCINA,
        activo: true
    }
];

/**
 * Obtiene información desde LocalStorage.
 *
 * @param {string} clave
 * @param {*} valorPredeterminado
 * @returns {*}
 */

function obtenerDatos(clave, valorPredeterminado = []) {
    try {
        const datos = localStorage.getItem(clave);

        return datos === null
            ? valorPredeterminado
            : JSON.parse(datos);

    } catch (error) {
        console.error("Error al recuperar datos:", error);
        return valorPredeterminado;
    }
}

/**
 * Guarda información en LocalStorage.
 *
 * @param {string} clave
 * @param {*} datos
 * @returns {boolean}
 */

function guardarDatos(clave, datos) {
    try {
        localStorage.setItem(clave, JSON.stringify(datos));
        return true;

    } catch (error) {
        console.error("Error al guardar datos:", error);
        return false;
    }
}

/**
 * Genera un identificador numérico para un nuevo registro.
 *
 * @param {Array} registros
 * @returns {number}
 */

function generarId(registros) {
    return registros.reduce(
        (maximo, registro) => Math.max(maximo, registro.id),
        0
    ) + 1;
}

/**
 * Inicializa los datos sin sobrescribir registros existentes.
 */

function inicializarDatos() {
    const datosIniciales = {
        [STORAGE_KEYS.USUARIOS]: USUARIOS_INICIALES,
        [STORAGE_KEYS.PRODUCTOS]: [],
        [STORAGE_KEYS.MESAS]: [],
        [STORAGE_KEYS.PROVEEDORES]: [],
        [STORAGE_KEYS.INVENTARIO]: [],
        [STORAGE_KEYS.RECETAS]: [],
        [STORAGE_KEYS.PEDIDOS]: [],
        [STORAGE_KEYS.COMPRAS]: [],
        [STORAGE_KEYS.FINANZAS]: []
    };

    Object.entries(datosIniciales).forEach(([clave, datos]) => {
        if (localStorage.getItem(clave) === null) {
            guardarDatos(clave, datos);
        }
    });
}

// Inicialización del almacenamiento.

inicializarDatos();
