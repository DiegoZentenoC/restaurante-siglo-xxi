
/**
 * Restaurante Siglo XXI
 * Módulo de inventario.
 *
 * Catálogo de insumos y funciones compartidas
 * entre compras, bodega y recetas.
 */

"use strict";

/* ========================================
   CONSTANTES DEL INVENTARIO
======================================== */

const CATEGORIAS_INSUMOS = Object.freeze([
    "Carnes y pescados",
    "Frutas y verduras",
    "Abarrotes",
    "Lácteos y huevos",
    "Bebidas",
    "Panadería",
    "Limpieza e higiene",
    "Otros"
]);

const UNIDADES_INSUMOS = Object.freeze({
    KILOGRAMOS: "kg",
    LITROS: "L",
    UNIDADES: "un"
});

const NOMBRES_UNIDADES_INSUMOS = Object.freeze({
    kg: "Kilogramos",
    L: "Litros",
    un: "Unidades"
});

/* ========================================
   CATÁLOGO INICIAL DE INSUMOS
======================================== */

const CATALOGO_INSUMOS_INICIAL = Object.freeze([

    ["Carne de vacuno", "Carnes y pescados", "kg", 5, 8500],

    ["Pechuga de pollo", "Carnes y pescados", "kg", 5, 4200],

    ["Papas", "Frutas y verduras", "kg", 10, 1200],

    ["Cebolla", "Frutas y verduras", "kg", 5, 1000],

    ["Huevos", "Lácteos y huevos", "un", 30, 220],

    ["Choclo", "Frutas y verduras", "kg", 5, 2500],

    ["Harina", "Abarrotes", "kg", 5, 1100],

    ["Aceite", "Abarrotes", "L", 5, 2000],

    ["Leche", "Lácteos y huevos", "L", 5, 1000],

    ["Azúcar", "Abarrotes", "kg", 3, 1300],

    ["Tomate", "Frutas y verduras", "kg", 5, 1500],

    ["Cilantro", "Frutas y verduras", "kg", 0.5, 4000],

    ["Aceitunas", "Abarrotes", "kg", 1, 4500],

    ["Sal", "Abarrotes", "kg", 1, 600],

    ["Pimienta", "Abarrotes", "kg", 0.2, 12000],

    ["Comino", "Abarrotes", "kg", 0.2, 10000],

    ["Naranjas", "Frutas y verduras", "kg", 5, 1500],

    ["Limones", "Frutas y verduras", "kg", 3, 1400],

    ["Frutillas", "Frutas y verduras", "kg", 3, 3500],

    ["Agua potable", "Bebidas", "L", 10, 300],

    ["Mantequilla", "Lácteos y huevos", "kg", 2, 7000],

    ["Esencia de vainilla", "Abarrotes", "L", 0.1, 8000],

    ["Albahaca", "Frutas y verduras", "kg", 0.2, 5000],

    ["Ají de color", "Abarrotes", "kg", 0.2, 6000],

    ["Pasas", "Abarrotes", "kg", 1, 3500]

]);

/**
 * Inicializa el catálogo demostrativo una sola vez.
 *
 * No reemplaza registros existentes ni reinicia
 * las cantidades almacenadas.
 *
 * @returns {boolean}
 */

function inicializarCatalogoInsumos() {
    const claveInicializacion =
        "sigloXXI_catalogoInsumosInicializado";

    if (
        obtenerDatos(claveInicializacion, false)
    ) {
        return true;
    }

    const inventario = obtenerDatos(
        STORAGE_KEYS.INVENTARIO
    );

    // Conserva cualquier inventario existente.

    if (inventario.length > 0) {

        return guardarDatos(
            claveInicializacion,
            true
        );
    }

    const fechaCreacion =
        new Date().toISOString();

    const insumos = CATALOGO_INSUMOS_INICIAL.map(
        (datos, indice) => ({

            id: indice + 1,

            codigo:
                `INS-${String(indice + 1).padStart(3, "0")}`,

            nombre: datos[0],

            categoria: datos[1],

            unidad: datos[2],

            stock: 0,

            stockMinimo: datos[3],

            costoUnitario: datos[4],

            activo: true,

            fechaCreacion

        })
    );

    if (
        !guardarDatos(
            STORAGE_KEYS.INVENTARIO,
            insumos
        )
    ) {
        return false;
    }

    return guardarDatos(
        claveInicializacion,
        true
    );
}

/* ========================================
   CONSULTAS DE INVENTARIO
======================================== */

/**
 * Obtiene todos los insumos registrados.
 *
 * @returns {Array}
 */

function listarInsumos() {
    return obtenerDatos(
        STORAGE_KEYS.INVENTARIO
    );
}

/**
 * Busca un insumo por su identificador.
 *
 * @param {number} id
 * @returns {Object|null}
 */

function buscarInsumoPorId(id) {
    return listarInsumos().find(
        insumo => insumo.id === Number(id)
    ) || null;
}

/**
 * Obtiene los insumos habilitados.
 *
 * @returns {Array}
 */

function obtenerInsumosActivos() {
    return listarInsumos()
        .filter(insumo => insumo.activo)
        .sort((a, b) =>
            a.nombre.localeCompare(
                b.nombre,
                "es-CL"
            )
        );
}

/**
 * Obtiene el estado de stock de un insumo.
 *
 * @param {Object} insumo
 * @returns {string}
 */

function obtenerEstadoStock(insumo) {
    if (!insumo.activo) {
        return "inactivo";
    }

    if (insumo.stock <= 0) {
        return "agotado";
    }

    if (insumo.stock <= insumo.stockMinimo) {
        return "bajo";
    }

    return "disponible";
}

/**
 * Obtiene los insumos que requieren reposición.
 *
 * @returns {Array}
 */

function obtenerInsumosStockBajo() {
    return listarInsumos().filter(insumo =>

        insumo.activo &&

        insumo.stock <= insumo.stockMinimo

    );
}

/**
 * Formatea cantidades con hasta tres decimales.
 *
 * @param {number} cantidad
 * @returns {string}
 */

function formatearCantidadInsumo(cantidad) {
    return new Intl.NumberFormat("es-CL", {

        minimumFractionDigits: 0,

        maximumFractionDigits: 3

    }).format(cantidad);
}

/**
 * Calcula el valor referencial del inventario.
 *
 * @returns {number}
 */

function calcularValorInventario() {
    return Math.round(

        listarInsumos().reduce(
            (total, insumo) =>

                total +
                insumo.stock * insumo.costoUnitario,

            0
        )

    );
}

/**
 * Obtiene los indicadores generales del inventario.
 *
 * @returns {Object}
 */

function obtenerIndicadoresInventario() {
    const insumos = listarInsumos();

    return {

        total: insumos.length,

        activos: insumos.filter(
            insumo => insumo.activo
        ).length,

        agotados: insumos.filter(
            insumo =>
                obtenerEstadoStock(insumo) === "agotado"
        ).length,

        stockBajo: insumos.filter(
            insumo =>
                obtenerEstadoStock(insumo) === "bajo"
        ).length,

        disponibles: insumos.filter(
            insumo =>
                obtenerEstadoStock(insumo) === "disponible"
        ).length,

        valorInventario:
            calcularValorInventario()

    };
}

/* ========================================
   INICIALIZACIÓN
======================================== */

if (!inicializarCatalogoInsumos()) {

    console.error(
        "No fue posible inicializar el catálogo de insumos."
    );

}
