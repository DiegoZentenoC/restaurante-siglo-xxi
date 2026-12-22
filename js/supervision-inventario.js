"use strict";

/* =========================================
   SUPERVISIÓN ADMINISTRATIVA DE INVENTARIO
   ========================================= */

/**
 * Genera la interfaz de supervisión de inventario.
 * @param {HTMLElement} contenedor
 */
function mostrarSupervisionInventario(contenedor) {

    contenedor.innerHTML = `

        <div class="content-card">

            <h2 class="section-title mb-3">
                <i class="bi bi-box-seam me-2"></i>
                Supervisión de inventario
            </h2>

            <p class="text-muted">
                Consulta las existencias y supervisa
                el abastecimiento del restaurante.
            </p>

            <div class="row g-3 mb-4">

                <div class="col-6 col-xl">

                    <div class="indicador-modulo">

                        <span class="text-muted">
                            Total insumos
                        </span>

                        <strong class="fs-3"
                            id="supervisionTotalInsumos">
                            0
                        </strong>

                    </div>

                </div>

                <div class="col-6 col-xl">

                    <div class="indicador-modulo">

                        <span class="text-muted">
                            Stock disponible
                        </span>

                        <strong class="fs-3 text-success"
                            id="supervisionStockDisponible">
                            0
                        </strong>

                    </div>

                </div>

                <div class="col-6 col-xl">

                    <div class="indicador-modulo">

                        <span class="text-muted">
                            Stock bajo
                        </span>

                        <strong class="fs-3 text-warning"
                            id="supervisionStockBajo">
                            0
                        </strong>

                    </div>

                </div>

                <div class="col-6 col-xl">

                    <div class="indicador-modulo">

                        <span class="text-muted">
                            Agotados
                        </span>

                        <strong class="fs-3 text-danger"
                            id="supervisionStockAgotado">
                            0
                        </strong>

                    </div>

                </div>

                <div class="col-12 col-xl">

                    <div class="indicador-modulo">

                        <span class="text-muted">
                            Valor del inventario
                        </span>

                        <strong class="fs-3 text-success"
                            id="supervisionValorInventario">
                            $0
                        </strong>

                    </div>

                </div>

            </div>

            <div class="row g-3 mb-4">

                <div class="col-12 col-lg-4">

                    <label for="buscarInsumoSupervision"
                        class="form-label">
                        Buscar insumo
                    </label>

                    <input type="search"
                        class="form-control"
                        id="buscarInsumoSupervision"
                        placeholder="Código o nombre del insumo">

                </div>

                <div class="col-6 col-lg-3">

                    <label for="categoriaInsumoSupervision"
                        class="form-label">
                        Categoría
                    </label>

                    <select class="form-select"
                        id="categoriaInsumoSupervision">

                        <option value="">
                            Todas las categorías
                        </option>

                    </select>

                </div>

                <div class="col-6 col-lg-3">

                    <label for="estadoInsumoSupervision"
                        class="form-label">
                        Estado de stock
                    </label>

                    <select class="form-select"
                        id="estadoInsumoSupervision">

                        <option value="">Todos</option>

                        <option value="disponible">
                            Disponible
                        </option>

                        <option value="bajo">
                            Stock bajo
                        </option>

                        <option value="agotado">
                            Agotado
                        </option>

                    </select>

                </div>

                <div class="col-12 col-lg-2 d-flex align-items-end">

                    <button type="button"
                        class="btn btn-outline-secondary w-100"
                        id="btnActualizarSupervisionInventario">

                        <i class="bi bi-arrow-clockwise me-2"></i>
                        Actualizar

                    </button>

                </div>

            </div>

            <div class="table-responsive">

                <table class="table align-middle">

                    <thead>

                        <tr>
                            <th>Código</th>
                            <th>Insumo</th>
                            <th>Categoría</th>
                            <th>Unidad</th>
                            <th>Stock actual</th>
                            <th>Stock mínimo</th>
                            <th>Costo unitario</th>
                            <th>Estado</th>
                        </tr>

                    </thead>

                    <tbody id="tablaSupervisionInventario">

                        <tr>

                            <td colspan="8"
                                class="text-center text-muted py-4">

                                Cargando inventario...

                            </td>

                        </tr>

                    </tbody>

                </table>

            </div>

            <p class="text-muted mb-0"
                id="contadorSupervisionInventario">

                Mostrando 0 insumos.

            </p>

        </div>

    `;

    cargarCategoriasSupervisionInventario();

    configurarFiltrosSupervisionInventario();

    actualizarVistaSupervisionInventario();

}

/**
 * Calcula el valor total de las existencias activas.
 * @returns {number}
 */
function calcularValorSupervisionInventario() {

    return listarInsumos()
        .filter(insumo => insumo.activo)
        .reduce((total, insumo) => {

            return total +
                (Number(insumo.stock) *
                 Number(insumo.costoUnitario));

        }, 0);

}

/**
 * Actualiza los indicadores administrativos
 * de supervisión de inventario.
 */
function actualizarIndicadoresSupervisionInventario() {

    const indicadores = obtenerIndicadoresInventario();

    actualizarTexto(
        "supervisionTotalInsumos",
        indicadores.total
    );

    actualizarTexto(
        "supervisionStockDisponible",
        indicadores.disponibles
    );

    actualizarTexto(
        "supervisionStockBajo",
        indicadores.stockBajo
    );

    actualizarTexto(
        "supervisionStockAgotado",
        indicadores.agotados
    );

    actualizarTexto(
        "supervisionValorInventario",
        formatearPrecio(
            calcularValorSupervisionInventario()
        )
    );

}

/**
 * Determina el estado de abastecimiento de un insumo.
 * @param {Object} insumo
 * @returns {string}
 */
function obtenerEstadoStockSupervision(insumo) {

    if (!insumo.activo) {
        return "inactivo";
    }

    if (Number(insumo.stock) <= 0) {
        return "agotado";
    }

    if (Number(insumo.stock) <= Number(insumo.stockMinimo)) {
        return "bajo";
    }

    return "disponible";

}

/**
 * Genera una etiqueta visual para el estado de stock.
 * @param {Object} insumo
 * @returns {HTMLElement}
 */
function crearEstadoStockSupervision(insumo) {

    const estado = obtenerEstadoStockSupervision(insumo);

    const configuracion = {
        disponible: {
            texto: "Disponible",
            clase: "text-bg-success"
        },
        bajo: {
            texto: "Stock bajo",
            clase: "text-bg-warning"
        },
        agotado: {
            texto: "Agotado",
            clase: "text-bg-danger"
        },
        inactivo: {
            texto: "Inactivo",
            clase: "text-bg-secondary"
        }
    };

    const etiqueta = document.createElement("span");

    etiqueta.className =
        `badge ${configuracion[estado].clase}`;

    etiqueta.textContent =
        configuracion[estado].texto;

    return etiqueta;

}

/**
 * Genera una fila de supervisión de inventario.
 * @param {Object} insumo
 * @returns {HTMLTableRowElement}
 */
function crearFilaSupervisionInventario(insumo) {

    const fila = document.createElement("tr");

    const valores = [
        insumo.codigo,
        insumo.nombre,
        insumo.categoria,
        insumo.unidad,
        insumo.stock,
        insumo.stockMinimo,
        formatearPrecio(insumo.costoUnitario)
    ];

    valores.forEach(valor => {

        const celda = document.createElement("td");

        celda.textContent = valor;

        fila.appendChild(celda);

    });

    const celdaEstado = document.createElement("td");

    celdaEstado.appendChild(
        crearEstadoStockSupervision(insumo)
    );

    fila.appendChild(celdaEstado);

    return fila;

}

/**
 * Renderiza los insumos en la tabla administrativa.
 * @param {Array} insumos
 */
function renderizarTablaSupervisionInventario(
    insumos = listarInsumos()
) {

    const tabla = document.getElementById(
        "tablaSupervisionInventario"
    );

    tabla.replaceChildren();

    if (insumos.length === 0) {

        const fila = document.createElement("tr");

        const celda = document.createElement("td");

        celda.colSpan = 8;

        celda.className =
            "text-center text-muted py-4";

        celda.textContent =
            "No se encontraron insumos.";

        fila.appendChild(celda);

        tabla.appendChild(fila);

    } else {

        const fragmento =
            document.createDocumentFragment();

        insumos.forEach(insumo => {

            fragmento.appendChild(
                crearFilaSupervisionInventario(insumo)
            );

        });

        tabla.appendChild(fragmento);

    }

    actualizarTexto(
        "contadorSupervisionInventario",
        `Mostrando ${insumos.length} insumo(s).`
    );

}

/**
 * Carga las categorías existentes en el inventario.
 */
function cargarCategoriasSupervisionInventario() {

    const selector = document.getElementById(
        "categoriaInsumoSupervision"
    );

    const categoriaSeleccionada = selector.value;

    const categorias = [...new Set(
        listarInsumos().map(insumo => insumo.categoria)
    )].sort((a, b) => a.localeCompare(b, "es"));

    selector.replaceChildren(
        new Option("Todas las categorías", "")
    );

    categorias.forEach(categoria => {

        selector.add(
            new Option(categoria, categoria)
        );

    });

    if (categorias.includes(categoriaSeleccionada)) {

        selector.value = categoriaSeleccionada;

    }

}

/**
 * Obtiene los insumos según los filtros seleccionados.
 * @returns {Array}
 */
function filtrarSupervisionInventario() {

    const busqueda = document.getElementById(
        "buscarInsumoSupervision"
    ).value.trim().toLowerCase();

    const categoria = document.getElementById(
        "categoriaInsumoSupervision"
    ).value;

    const estado = document.getElementById(
        "estadoInsumoSupervision"
    ).value;

    return listarInsumos().filter(insumo => {

        const coincideBusqueda =
            insumo.codigo.toLowerCase().includes(busqueda) ||
            insumo.nombre.toLowerCase().includes(busqueda);

        const coincideCategoria =
            !categoria || insumo.categoria === categoria;

        const coincideEstado =
            !estado ||
            obtenerEstadoStockSupervision(insumo) === estado;

        return coincideBusqueda &&
            coincideCategoria &&
            coincideEstado;

    });

}

/**
 * Actualiza los indicadores y la tabla de inventario.
 */
function actualizarVistaSupervisionInventario() {

    actualizarIndicadoresSupervisionInventario();

    renderizarTablaSupervisionInventario(
        filtrarSupervisionInventario()
    );

}

/**
 * Configura los eventos de búsqueda y filtrado.
 */
function configurarFiltrosSupervisionInventario() {

    document.getElementById(
        "buscarInsumoSupervision"
    ).addEventListener(
        "input",
        actualizarVistaSupervisionInventario
    );

    document.getElementById(
        "categoriaInsumoSupervision"
    ).addEventListener(
        "change",
        actualizarVistaSupervisionInventario
    );

    document.getElementById(
        "estadoInsumoSupervision"
    ).addEventListener(
        "change",
        actualizarVistaSupervisionInventario
    );

    document.getElementById(
        "btnActualizarSupervisionInventario"
    ).addEventListener("click", () => {

        cargarCategoriasSupervisionInventario();

        actualizarVistaSupervisionInventario();

    });

}