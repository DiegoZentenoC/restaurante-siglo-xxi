
/**
 * Restaurante Siglo XXI
 * Datos demostrativos del sistema.
 *
 * Inicializa registros de prueba sin sobrescribir
 * la información existente.
 *
 * Los datos comerciales son ficticios.
 */

"use strict";

/* ========================================
   PRODUCTOS DEMOSTRATIVOS
======================================== */

const PRODUCTOS_DEMO = [
    {
        id: 1,
        nombre: "Lomo a lo pobre",
        descripcion: "Carne de vacuno acompañada de papas fritas, cebolla caramelizada y huevos fritos.",
        categoria: "Platos de fondo",
        precio: 12990,
        tiempoPreparacion: 25
    },
    {
        id: 2,
        nombre: "Pastel de choclo",
        descripcion: "Preparación tradicional chilena con pastelera de choclo, pino de carne y pollo.",
        categoria: "Platos de fondo",
        precio: 9990,
        tiempoPreparacion: 20
    },
    {
        id: 3,
        nombre: "Empanada de pino",
        descripcion: "Empanada horneada rellena de carne, cebolla, huevo y aceituna.",
        categoria: "Entradas",
        precio: 3490,
        tiempoPreparacion: 10
    },
    {
        id: 4,
        nombre: "Ensalada chilena",
        descripcion: "Tomate fresco con cebolla y cilantro.",
        categoria: "Ensaladas",
        precio: 3990,
        tiempoPreparacion: 5
    },
    {
        id: 5,
        nombre: "Leche asada",
        descripcion: "Postre tradicional elaborado con leche, huevos, azúcar y caramelo.",
        categoria: "Postres",
        precio: 3990,
        tiempoPreparacion: 5
    },
    {
        id: 6,
        nombre: "Jugo natural",
        descripcion: "Jugo preparado con fruta natural de temporada.",
        categoria: "Bebidas",
        precio: 2990,
        tiempoPreparacion: 5
    }
].map(producto => ({
    ...producto,
    imagen: "",
    disponible: true,
    fechaCreacion: new Date().toISOString()
}));

/* ========================================
   MESAS DEMOSTRATIVAS
======================================== */

const MESAS_DEMO = [
    [1, 4, "Salón principal", "disponible"],
    [2, 4, "Salón principal", "ocupada"],
    [3, 2, "Terraza", "disponible"],
    [4, 6, "Salón principal", "disponible"],
    [5, 4, "Terraza", "ocupada"],
    [6, 2, "Terraza", "disponible"],
    [7, 6, "Segundo piso", "fuera-servicio"],
    [8, 4, "Segundo piso", "disponible"]
].map((mesa, indice) => ({
    id: indice + 1,
    numero: mesa[0],
    capacidad: mesa[1],
    ubicacion: mesa[2],
    estado: mesa[3],
    fechaCreacion: new Date().toISOString()
}));

/* ========================================
   PROVEEDORES DEMOSTRATIVOS
======================================== */

const PROVEEDORES_DEMO = [
    {
        id: 1,
        rut: "76.000.001-9",
        razonSocial: "Distribuidora del Valle",
        categoria: "Frutas y verduras",
        contacto: "María González",
        telefono: "+56 9 0000 0001",
        correo: "ventas@valle.example",
        direccion: "Avenida Ejemplo 101, Maipú",
        activo: true
    },
    {
        id: 2,
        rut: "76.000.002-7",
        razonSocial: "Carnes del Sur",
        categoria: "Carnes y pescados",
        contacto: "Carlos Muñoz",
        telefono: "+56 9 0000 0002",
        correo: "ventas@carnes.example",
        direccion: "Avenida Ejemplo 102, Santiago",
        activo: true
    },
    {
        id: 3,
        rut: "76.000.003-5",
        razonSocial: "Abastecimientos Central",
        categoria: "Abarrotes",
        contacto: "Pedro Soto",
        telefono: "+56 9 0000 0003",
        correo: "ventas@central.example",
        direccion: "Avenida Ejemplo 103, Cerrillos",
        activo: true
    },
    {
        id: 4,
        rut: "76.000.004-3",
        razonSocial: "Lácteos del Campo",
        categoria: "Lácteos y huevos",
        contacto: "Ana Torres",
        telefono: "+56 9 0000 0004",
        correo: "ventas@lacteos.example",
        direccion: "Avenida Ejemplo 104, Pudahuel",
        activo: true
    },
    {
        id: 5,
        rut: "76.000.005-1",
        razonSocial: "Bebidas Pacífico",
        categoria: "Bebidas",
        contacto: "Luis Rojas",
        telefono: "+56 9 0000 0005",
        correo: "ventas@pacifico.example",
        direccion: "Avenida Ejemplo 105, Estación Central",
        activo: true
    },
    {
        id: 6,
        rut: "76.000.006-K",
        razonSocial: "Higiene Integral",
        categoria: "Limpieza e higiene",
        contacto: "Paula Díaz",
        telefono: "+56 9 0000 0006",
        correo: "ventas@higiene.example",
        direccion: "Avenida Ejemplo 106, Maipú",
        activo: false
    }
].map(proveedor => ({
    ...proveedor,
    fechaCreacion: new Date().toISOString()
}));

/* ========================================
   INICIALIZACIÓN DE DATOS DEMOSTRATIVOS
======================================== */

/**
 * Inicializa un conjunto de datos una sola vez.
 *
 * Conserva los registros existentes y evita
 * restaurar automáticamente registros eliminados.
 *
 * @param {string} clave
 * @param {Array} registros
 * @param {string} claveContador
 * @returns {boolean}
 */

function inicializarModuloDemo(
    clave,
    registros,
    claveContador
) {
    const claveInicializacion =
        `${clave}_demoInicializado`;

    if (
        obtenerDatos(
            claveInicializacion,
            false
        ) === true
    ) {
        return true;
    }

    let existentes = obtenerDatos(clave);

    if (!Array.isArray(existentes)) {
        return false;
    }

    if (existentes.length === 0) {

        if (!guardarDatos(clave, registros)) {
            return false;
        }

        existentes = registros;
    }

    const mayorId = existentes.reduce(
        (maximo, registro) =>
            Math.max(maximo, registro.id),
        0
    );

    const ultimoId = Number(
        obtenerDatos(claveContador, 0)
    ) || 0;

    if (
        !guardarDatos(
            claveContador,
            Math.max(mayorId, ultimoId)
        )
    ) {
        return false;
    }

    return guardarDatos(
        claveInicializacion,
        true
    );
}

/**
 * Inicializa los módulos demostrativos.
 *
 * @returns {boolean}
 */

function inicializarDatosDemo() {

    const productos = inicializarModuloDemo(
        STORAGE_KEYS.PRODUCTOS,
        PRODUCTOS_DEMO,
        "sigloXXI_ultimoIdProducto"
    );

    const mesas = inicializarModuloDemo(
        STORAGE_KEYS.MESAS,
        MESAS_DEMO,
        "sigloXXI_ultimoIdMesa"
    );

    const proveedores = inicializarModuloDemo(
        STORAGE_KEYS.PROVEEDORES,
        PROVEEDORES_DEMO,
        "sigloXXI_ultimoIdProveedor"
    );

    return productos && mesas && proveedores;
}

/* ========================================
   EJECUCIÓN INICIAL
======================================== */

if (!inicializarDatosDemo()) {

    console.error(
        "No fue posible inicializar todos los datos demostrativos."
    );

}
