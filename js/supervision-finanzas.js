"use strict";

/* ==========================================
   SUPERVISIÓN FINANCIERA
   Restaurante Siglo XXI
========================================== */

/**
 * Genera la interfaz de supervisión financiera
 * del perfil administrador.
 *
 * @param {HTMLElement} contenedor
 */
function mostrarSupervisionFinanzas(contenedor) {

    const fechaActual = new Date()
        .toLocaleDateString("sv-SE");

    contenedor.innerHTML = `

        <div class="content-card">

            <h2 class="section-title mb-3">
                <i class="bi bi-bar-chart me-2"></i>
                Supervisión financiera
            </h2>

            <p class="text-muted">
                Supervisa los ingresos, egresos y
                resultados financieros del restaurante.
            </p>

            <div class="row g-3 mb-4">

                <div class="col-12 col-md-6">

                    <label for="periodoSupervisionFinanzas"
                           class="form-label">
                        Período de consulta
                    </label>

                    <select id="periodoSupervisionFinanzas"
                            class="form-select">

                        <option value="diario">
                            Diario
                        </option>

                        <option value="mensual">
                            Mensual
                        </option>

                    </select>

                </div>

                <div class="col-12 col-md-6">

                    <label for="fechaSupervisionFinanzas"
                           class="form-label">
                        Fecha seleccionada
                    </label>

                    <input type="date"
                           id="fechaSupervisionFinanzas"
                           class="form-control"
                           value="${fechaActual}">

                </div>

            </div>

            <div class="row g-3 mb-4">

                <div class="col-6 col-xl-3">
                    <div class="metric-card h-100">

                        <i class="bi bi-graph-up-arrow
                                  text-success fs-3"></i>

                        <p class="text-muted mt-3 mb-2">
                            Total ingresos
                        </p>

                        <h3 id="supervisionTotalIngresos"
                            class="text-success">
                            $0
                        </h3>

                    </div>
                </div>

                <div class="col-6 col-xl-3">
                    <div class="metric-card h-100">

                        <i class="bi bi-graph-down-arrow
                                  text-danger fs-3"></i>

                        <p class="text-muted mt-3 mb-2">
                            Total egresos
                        </p>

                        <h3 id="supervisionTotalEgresos"
                            class="text-danger">
                            $0
                        </h3>

                    </div>
                </div>

                <div class="col-6 col-xl-3">
                    <div class="metric-card h-100">

                        <i class="bi bi-wallet2 fs-3"></i>

                        <p class="text-muted mt-3 mb-2">
                            Resultado neto
                        </p>

                        <h3 id="supervisionResultadoNeto">
                            $0
                        </h3>

                    </div>
                </div>

                <div class="col-6 col-xl-3">
                    <div class="metric-card h-100">

                        <i class="bi bi-percent fs-3"></i>

                        <p class="text-muted mt-3 mb-2">
                            Margen sobre ingresos
                        </p>

                        <h3 id="supervisionMargen">
                            —
                        </h3>

                    </div>
                </div>

            </div>

            <div class="alert alert-info">

                <i class="bi bi-info-circle me-2"></i>

                Esta sección permite consultar los
                resultados financieros sin modificar
                los movimientos registrados.

            </div>

            <h5 class="section-title mt-4 mb-3">
                Historial de movimientos
            </h5>

            <div class="table-responsive">

                <table class="table align-middle">

                    <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Concepto</th>
                            <th>Categoría</th>
                            <th>Tipo</th>
                            <th>Método de pago</th>
                            <th class="text-end">Monto</th>
                        </tr>
                    </thead>

                    <tbody id="tablaSupervisionFinanzas">

                        <tr>
                            <td colspan="6"
                                class="text-center text-muted py-4">
                                Cargando movimientos...
                            </td>
                        </tr>

                    </tbody>

                </table>

            </div>

            <p id="contadorSupervisionFinanzas"
               class="text-muted mb-0">

                Mostrando 0 movimientos.

            </p>

        </div>

    `;

    configurarFiltrosSupervisionFinanzas();

    actualizarIndicadoresSupervisionFinanzas();

    renderizarTablaSupervisionFinanzas();

}

/**
 * Actualiza los indicadores de supervisión financiera
 * según el período y la fecha seleccionados.
 */
function actualizarIndicadoresSupervisionFinanzas() {

    const periodo = document.getElementById(
        "periodoSupervisionFinanzas"
    ).value;

    const fecha = document.getElementById(
        "fechaSupervisionFinanzas"
    ).value;

    if (!fecha) {
        return;
    }

    const balance = calcularBalanceFinanzas(
        periodo,
        periodo === "mensual"
            ? fecha.slice(0, 7)
            : fecha
    );

    actualizarTexto(
        "supervisionTotalIngresos",
        formatearPrecio(balance.ingresos)
    );

    actualizarTexto(
        "supervisionTotalEgresos",
        formatearPrecio(balance.egresos)
    );

    actualizarTexto(
        "supervisionResultadoNeto",
        formatearPrecio(balance.utilidad)
    );

    const resultado = document.getElementById(
        "supervisionResultadoNeto"
    );

    resultado.classList.remove(
        "text-success",
        "text-danger"
    );

    if (balance.utilidad > 0) {

        resultado.classList.add("text-success");

    } else if (balance.utilidad < 0) {

        resultado.classList.add("text-danger");

    }

    const margen = balance.margen === null
        ? "—"
        : balance.margen.toLocaleString("es-CL", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }) + "%";

    actualizarTexto(
        "supervisionMargen",
        margen
    );

}

/**
 * Renderiza los movimientos financieros correspondientes
 * al período seleccionado por el administrador.
 */
function renderizarTablaSupervisionFinanzas() {

    const periodo = document.getElementById(
        "periodoSupervisionFinanzas"
    ).value;

    const fecha = document.getElementById(
        "fechaSupervisionFinanzas"
    ).value;

    const tabla = document.getElementById(
        "tablaSupervisionFinanzas"
    );

    const movimientos = fecha
        ? filtrarMovimientosFinanzas().filter(movimiento => {

            return periodo === "mensual"
                ? movimiento.fecha.slice(0, 7) === fecha.slice(0, 7)
                : movimiento.fecha === fecha;

        })
        : [];

    tabla.replaceChildren();

    if (movimientos.length === 0) {

        const fila = document.createElement("tr");

        const celda = document.createElement("td");

        celda.colSpan = 6;

        celda.className = "text-center text-muted py-4";

        celda.textContent =
            "No existen movimientos para el período seleccionado.";

        fila.appendChild(celda);

        tabla.appendChild(fila);

    } else {

        const fragmento = document.createDocumentFragment();

        movimientos.forEach(movimiento => {

            const fila = document.createElement("tr");

            const esIngreso = movimiento.tipo === "ingreso";

            const color = esIngreso
                ? "text-success"
                : "text-danger";

            const valores = [

                movimiento.fecha.split("-").reverse().join("-"),

                movimiento.concepto,

                movimiento.categoria,

                esIngreso ? "Ingreso" : "Egreso",

                movimiento.metodoPago,

                formatearPrecio(movimiento.monto)

            ];

            valores.forEach((valor, indice) => {

                const celda = document.createElement("td");

                celda.textContent = valor ?? "—";

                if (indice === 3) {

                    celda.className = `${color} fw-semibold`;

                }

                if (indice === 5) {

                    celda.className =
                        `text-end ${color} fw-semibold`;

                }

                fila.appendChild(celda);

            });

            fragmento.appendChild(fila);

        });

        tabla.appendChild(fragmento);

    }

    actualizarTexto(
        "contadorSupervisionFinanzas",
        `Mostrando ${movimientos.length} movimiento(s).`
    );

}

/**
 * Actualiza todos los componentes de la
 * supervisión financiera.
 */
function actualizarVistaSupervisionFinanzas() {

    actualizarIndicadoresSupervisionFinanzas();

    renderizarTablaSupervisionFinanzas();

}

/**
 * Configura los eventos de los filtros financieros.
 */
function configurarFiltrosSupervisionFinanzas() {

    const periodo = document.getElementById(
        "periodoSupervisionFinanzas"
    );

    const fecha = document.getElementById(
        "fechaSupervisionFinanzas"
    );

    periodo.addEventListener("change", () => {

        const fechaAnterior = fecha.value ||
            new Date().toLocaleDateString("sv-SE");

        if (periodo.value === "mensual") {

            fecha.type = "month";

            fecha.value = fechaAnterior.slice(0, 7);

        } else {

            fecha.type = "date";

            fecha.value = fechaAnterior.length === 7
                ? fechaAnterior + "-01"
                : fechaAnterior;

        }

        actualizarVistaSupervisionFinanzas();

    });

    fecha.required = true;

    fecha.addEventListener("change", () => {

        if (!fecha.value) {

            const hoy = new Date()
                .toLocaleDateString("sv-SE");

            fecha.value = periodo.value === "mensual"
                ? hoy.slice(0, 7)
                : hoy;

        }

        actualizarVistaSupervisionFinanzas();

    });

}