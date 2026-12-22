"use strict";

/* ==========================================
   FUNCIONES FINANCIERAS COMPARTIDAS
   Restaurante Siglo XXI
========================================== */

/**
 * Filtra los movimientos financieros por tipo
 * y rango de fechas.
 *
 * @param {string} tipo
 * @param {string} desde
 * @param {string} hasta
 * @returns {Array} Movimientos filtrados.
 */
function filtrarMovimientosFinanzas(
    tipo = "",
    desde = "",
    hasta = ""
) {

    const movimientos = obtenerDatos(
        STORAGE_KEYS.FINANZAS
    );

    return movimientos.filter(movimiento => {

        const coincideTipo =
            !tipo || movimiento.tipo === tipo;

        const coincideDesde =
            !desde || movimiento.fecha >= desde;

        const coincideHasta =
            !hasta || movimiento.fecha <= hasta;

        return coincideTipo &&
            coincideDesde &&
            coincideHasta;

    }).sort((a, b) => {

        return b.fecha.localeCompare(a.fecha) ||
            b.id - a.id;

    });

}

/**
 * Calcula los totales de los movimientos filtrados.
 *
 * @param {Array} movimientos
 * @returns {Object} Resumen financiero.
 */
function calcularResumenMovimientos(movimientos) {

    const ingresos = movimientos
        .filter(movimiento =>
            movimiento.tipo === "ingreso"
        )
        .reduce((total, movimiento) =>
            total + Number(movimiento.monto), 0
        );

    const egresos = movimientos
        .filter(movimiento =>
            movimiento.tipo === "egreso"
        )
        .reduce((total, movimiento) =>
            total + Number(movimiento.monto), 0
        );

    return {
        ingresos: ingresos,
        egresos: egresos,
        saldo: ingresos - egresos,
        cantidad: movimientos.length
    };

}

/**
 * Calcula el balance financiero diario o mensual.
 *
 * @param {string} periodo
 * @param {string} fecha
 * @returns {Object} Balance financiero.
 */
function calcularBalanceFinanzas(periodo, fecha) {

    if (!["diario", "mensual"].includes(periodo)) {

        throw new Error("Período no válido.");

    }

    const formatoValido = periodo === "diario"
        ? /^\d{4}-\d{2}-\d{2}$/
        : /^\d{4}-\d{2}$/;

    if (!formatoValido.test(fecha)) {

        throw new Error("Fecha no válida.");

    }

    const movimientos = obtenerDatos(
        STORAGE_KEYS.FINANZAS
    ).filter(movimiento => {

        if (periodo === "diario") {

            return movimiento.fecha === fecha;

        }

        return movimiento.fecha.slice(0, 7) === fecha;

    });

    const resumen = calcularResumenMovimientos(
        movimientos
    );

    const margen = resumen.ingresos > 0
        ? (resumen.saldo / resumen.ingresos) * 100
        : null;

    return {
        periodo: periodo,
        fecha: fecha,
        ingresos: resumen.ingresos,
        egresos: resumen.egresos,
        utilidad: resumen.saldo,
        margen: margen,
        cantidad: resumen.cantidad
    };

}