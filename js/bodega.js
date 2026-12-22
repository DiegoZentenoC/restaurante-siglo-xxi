
/**
 * Restaurante Siglo XXI
 * Panel de gestión de bodega.
 */

"use strict";

const SECCIONES_BODEGA = Object.freeze({

    inicio: "Panel de bodega",

    inventario: "Gestión de inventario",

    recetas: "Gestión de recetas",

    sugerencias: "Sugerencias de compra"

});

/**
 * Formatea montos en pesos chilenos.
 */

function formatearMontoBodega(monto) {

    return new Intl.NumberFormat("es-CL", {

        style: "currency",

        currency: "CLP",

        maximumFractionDigits: 0

    }).format(monto);
}

/**
 * Construye el panel principal de bodega.
 */

function mostrarInicioBodega(contenedor) {

    const indicadores =
        obtenerIndicadoresInventario();

    const recetas = obtenerDatos(
        STORAGE_KEYS.RECETAS
    );

    const sugerencias =
        obtenerInsumosStockBajo();

    contenedor.innerHTML = `

        <section class="welcome-banner mb-4">

            <h3>Bienvenido al panel de bodega</h3>

            <p class="mb-0">

                Controla las existencias, recetas
                y necesidades de abastecimiento
                del restaurante.

            </p>

        </section>

        <div class="row g-3 mb-4">

            <div class="col-sm-6 col-xl-3">

                <div class="indicador-modulo h-100">

                    <i class="bi bi-box-seam fs-3"></i>

                    <span>Insumos registrados</span>

                    <strong class="fs-3">
                        ${indicadores.total}
                    </strong>

                </div>

            </div>

            <div class="col-sm-6 col-xl-3">

                <div class="indicador-modulo h-100">

                    <i class="bi bi-exclamation-triangle
                        text-warning fs-3"></i>

                    <span>Requieren reposición</span>

                    <strong class="fs-3 text-warning">
                        ${sugerencias.length}
                    </strong>

                </div>

            </div>

            <div class="col-sm-6 col-xl-3">

                <div class="indicador-modulo h-100">

                    <i class="bi bi-journal-text
                        text-success fs-3"></i>

                    <span>Recetas registradas</span>

                    <strong class="fs-3 text-success">
                        ${recetas.length}
                    </strong>

                </div>

            </div>

            <div class="col-sm-6 col-xl-3">

                <div class="indicador-modulo h-100">

                    <i class="bi bi-wallet2
                        text-success fs-3"></i>

                    <span>Valor del inventario</span>

                    <strong class="fs-3 text-success">

                        ${formatearMontoBodega(
        indicadores.valorInventario
    )}

                    </strong>

                </div>

            </div>

        </div>

        <section class="content-card">

            <h5 class="section-title mb-4">
                Accesos rápidos
            </h5>

            <div class="row g-3">

                <div class="col-md-4">

                    <button
                        class="btn btn-outline-secondary
                        w-100 p-4"
                        data-seccion="inventario">

                        <i class="bi bi-box-seam
                            fs-2 d-block mb-2"></i>

                        Gestionar inventario

                    </button>

                </div>

                <div class="col-md-4">

                    <button
                        class="btn btn-outline-secondary
                        w-100 p-4"
                        data-seccion="recetas">

                        <i class="bi bi-journal-text
                            fs-2 d-block mb-2"></i>

                        Consultar recetas

                    </button>

                </div>

                <div class="col-md-4">

                    <button
                        class="btn btn-outline-secondary
                        w-100 p-4"
                        data-seccion="sugerencias">

                        <i class="bi bi-cart
                            fs-2 d-block mb-2"></i>

                        Calcular compras

                    </button>

                </div>

            </div>

        </section>

    `;
}

/**
 * Gestiona la navegación del perfil.
 */

function cargarSeccionBodega(seccion) {

    if (!Object.hasOwn(SECCIONES_BODEGA, seccion)) {

        return;
    }

    const contenedor = document.getElementById(
        "contenidoPrincipal"
    );

    document.getElementById(
        "tituloPagina"
    ).textContent = SECCIONES_BODEGA[seccion];

    document.querySelectorAll(
        ".sidebar-link[data-seccion]"
    ).forEach(boton => {

        const activo =
            boton.dataset.seccion === seccion;

        boton.classList.toggle("active", activo);

        if (activo) {

            boton.setAttribute("aria-current", "page");

        } else {

            boton.removeAttribute("aria-current");

        }

    });

    switch (seccion) {

        case "inicio":

            mostrarInicioBodega(contenedor);
            break;

        case "inventario":

            mostrarInventarioBodega(contenedor);
            break;

        case "recetas":

            mostrarRecetasBodega(contenedor);
            break;

        case "sugerencias":

            mostrarSugerenciasBodega(contenedor);
            break;

        default:


            contenedor.innerHTML = `

                <section class="content-card">

                    <h5>${SECCIONES_BODEGA[seccion]}</h5>

                    <p class="text-muted">

                        Módulo en preparación.

                    </p>

                    <button class="btn btn-principal"
                        data-seccion="inicio">

                        Volver al inicio

                    </button>

                </section>

            `;

    }
}

/**
 * Inicializa el perfil de bodega.
 */

function inicializarBodega() {

    const sesion = protegerRuta(ROLES.BODEGA);

    if (!sesion) {

        return;
    }

    document.getElementById(
        "nombreUsuario"
    ).textContent = sesion.nombre;

    document.getElementById(
        "fechaActual"
    ).textContent = new Intl.DateTimeFormat(

        "es-CL",

        { dateStyle: "full" }

    ).format(new Date());

    document.addEventListener("click", evento => {

        const boton = evento.target.closest(
            "button[data-seccion]"
        );

        if (boton) {

            cargarSeccionBodega(
                boton.dataset.seccion
            );

        }

    });

    document.getElementById(
        "btnCerrarSesion"
    ).addEventListener("click", () => {

        if (confirm("¿Deseas cerrar sesión?")) {

            cerrarSesion();

        }

    });

    const sidebar = document.getElementById(
        "sidebar"
    );

    const principal = document.querySelector(
        ".dashboard-main"
    );

    document.getElementById(
        "btnMenu"
    ).addEventListener("click", () => {

        const oculto = sidebar.classList.toggle(
            "d-none"
        );

        principal.style.marginLeft =
            oculto ? "0" : "";

    });

    cargarSeccionBodega("inicio");
}

document.addEventListener(

    "DOMContentLoaded",

    inicializarBodega

);


/* ========================================
   GESTIÓN DE INVENTARIO
======================================== */

function mostrarInventarioBodega(contenedor) {

    contenedor.innerHTML = `

        <section class="content-card">

            <h5 class="section-title">
                Gestión de inventario
            </h5>

            <p class="text-muted">

                Consulta y actualiza las existencias
                de los insumos del restaurante.

            </p>

            <div id="mensajeInventario"></div>

            <div class="row g-3 mb-4">

                <div class="col-md-6">

                    <label class="form-label">
                        Buscar insumo
                    </label>

                    <input type="search"
                        class="form-control"
                        id="buscarInsumo"
                        placeholder="Nombre o código">

                </div>

                <div class="col-md-6">

                    <label class="form-label">
                        Estado de stock
                    </label>

                    <select class="form-select"
                        id="filtroStock">

                        <option value="">
                            Todos los estados
                        </option>

                        <option value="disponible">
                            Disponible
                        </option>

                        <option value="bajo">
                            Stock bajo
                        </option>

                        <option value="agotado">
                            Agotado
                        </option>

                        <option value="inactivo">
                            Inactivo
                        </option>

                    </select>

                </div>

            </div>

            <div class="table-responsive">

                <table class="table align-middle">

                    <thead>

                        <tr>

                            <th>Código</th>
                            <th>Insumo</th>
                            <th>Categoría</th>
                            <th>Stock actual</th>
                            <th>Stock mínimo</th>
                            <th>Costo unitario</th>
                            <th>Estado</th>
                            <th>Acciones</th>

                        </tr>

                    </thead>

                    <tbody id="tablaInventarioBodega">
                    </tbody>

                </table>

            </div>

            <small class="text-muted"
                id="contadorInventario">
            </small>

        </section>

        <div class="modal fade"
            id="modalStockBodega"
            tabindex="-1"
            aria-labelledby="tituloModalStock"
            aria-hidden="true">

            <div class="modal-dialog modal-dialog-centered">

                <div class="modal-content">

                    <form id="formularioStock">

                        <div class="modal-header">

                            <h5 class="modal-title"
                                id="tituloModalStock">

                                Actualizar existencias

                            </h5>

                            <button type="button"
                                class="btn-close"
                                data-bs-dismiss="modal"
                                aria-label="Cerrar">
                            </button>

                        </div>

                        <div class="modal-body">

                            <input type="hidden"
                                id="idInsumoStock">

                            <h6 id="nombreInsumoStock"
                                class="mb-3">
                            </h6>

                            <div class="mb-3">

                                <label class="form-label">
                                    Stock actual
                                </label>

                                <input type="number"
                                    class="form-control"
                                    id="cantidadStock"
                                    min="0"
                                    step="0.001"
                                    required>

                            </div>

                            <div class="mb-3">

                                <label class="form-label">
                                    Stock mínimo
                                </label>

                                <input type="number"
                                    class="form-control"
                                    id="cantidadMinimaStock"
                                    min="0"
                                    step="0.001"
                                    required>

                            </div>

                            <div class="mb-3">

                                <label class="form-label">
                                    Costo unitario ($)
                                </label>

                                <input type="number"
                                    class="form-control"
                                    id="costoInsumoStock"
                                    min="0"
                                    step="1"
                                    required>

                            </div>

                        </div>

                        <div class="modal-footer">

                            <button type="button"
                                class="btn btn-outline-secondary"
                                data-bs-dismiss="modal">

                                Cancelar

                            </button>

                            <button type="submit"
                                class="btn btn-confirmar">

                                Guardar cambios

                            </button>

                        </div>

                    </form>

                </div>

            </div>

        </div>

    `;

    document.getElementById("buscarInsumo")
        .addEventListener("input", renderizarInventarioBodega);

    document.getElementById("filtroStock")
        .addEventListener("change", renderizarInventarioBodega);

    document.getElementById("formularioStock")
        .addEventListener("submit", guardarStockBodega);

    const modal = document.getElementById(
        "modalStockBodega"
    );

    modal.addEventListener("hide.bs.modal", () => {

        if (modal.contains(document.activeElement)) {

            document.activeElement.blur();

        }

    });

    modal.addEventListener("hidden.bs.modal", () => {

        bootstrap.Modal.getInstance(modal)?.dispose();

    });

    renderizarInventarioBodega();
}


/**
 * Muestra los insumos y sus estados.
 */

function renderizarInventarioBodega() {

    const busqueda = document.getElementById(
        "buscarInsumo"
    ).value.toLowerCase().trim();

    const filtro = document.getElementById(
        "filtroStock"
    ).value;

    const insumos = listarInsumos().filter(insumo => {

        const coincide =
            insumo.nombre.toLowerCase().includes(busqueda) ||
            insumo.codigo.toLowerCase().includes(busqueda);

        const estado = obtenerEstadoStock(insumo);

        return coincide && (!filtro || estado === filtro);

    });

    const tabla = document.getElementById(
        "tablaInventarioBodega"
    );

    tabla.replaceChildren();

    const estados = {

        disponible: ["Disponible", "text-bg-success"],

        bajo: ["Stock bajo", "text-bg-warning"],

        agotado: ["Agotado", "text-bg-danger"],

        inactivo: ["Inactivo", "text-bg-secondary"]

    };

    insumos.forEach(insumo => {

        const fila = document.createElement("tr");

        const valores = [

            insumo.codigo,

            insumo.nombre,

            insumo.categoria,

            `${formatearCantidadInsumo(insumo.stock)} ${insumo.unidad}`,

            `${formatearCantidadInsumo(insumo.stockMinimo)} ${insumo.unidad}`,

            formatearMontoBodega(insumo.costoUnitario)

        ];

        valores.forEach(valor => {

            const celda = document.createElement("td");

            celda.textContent = valor;

            fila.appendChild(celda);

        });

        const estado = estados[
            obtenerEstadoStock(insumo)
        ];

        const celdaEstado = document.createElement("td");

        const indicador = document.createElement("span");

        indicador.className = `badge ${estado[1]}`;

        indicador.textContent = estado[0];

        celdaEstado.appendChild(indicador);

        fila.appendChild(celdaEstado);

        const celdaAccion = document.createElement("td");

        const boton = document.createElement("button");

        boton.type = "button";

        boton.className = "btn btn-sm btn-outline-primary";

        boton.title = "Actualizar existencias";

        boton.setAttribute(
            "aria-label",
            `Actualizar existencias de ${insumo.nombre}`
        );

        boton.innerHTML = '<i class="bi bi-pencil-square"></i>';

        boton.addEventListener("click", () => {

            abrirStockBodega(insumo.id);

        });

        celdaAccion.appendChild(boton);

        fila.appendChild(celdaAccion);

        tabla.appendChild(fila);

    });

    if (insumos.length === 0) {

        tabla.innerHTML = `

            <tr>

                <td colspan="8"
                    class="text-center text-muted py-4">

                    No se encontraron insumos.

                </td>

            </tr>

        `;

    }

    document.getElementById(
        "contadorInventario"
    ).textContent =

        `Mostrando ${insumos.length} de ${listarInsumos().length} insumos.`;
}


/**
 * Abre el formulario de actualización.
 */

function abrirStockBodega(id) {

    const insumo = buscarInsumoPorId(id);

    if (!insumo) {

        return;
    }

    document.getElementById(
        "idInsumoStock"
    ).value = insumo.id;

    document.getElementById(
        "nombreInsumoStock"
    ).textContent = `${insumo.nombre} (${insumo.unidad})`;

    document.getElementById(
        "cantidadStock"
    ).value = insumo.stock;

    document.getElementById(
        "cantidadMinimaStock"
    ).value = insumo.stockMinimo;

    document.getElementById(
        "costoInsumoStock"
    ).value = insumo.costoUnitario;

    bootstrap.Modal.getOrCreateInstance(

        document.getElementById("modalStockBodega")

    ).show();
}


/**
 * Guarda las existencias actualizadas.
 */

function guardarStockBodega(evento) {

    evento.preventDefault();

    const sesion = obtenerSesion();

    if (!sesion || sesion.rol !== ROLES.BODEGA) {

        return;
    }

    const id = Number(
        document.getElementById("idInsumoStock").value
    );

    const insumos = listarInsumos();

    const insumo = insumos.find(
        elemento => elemento.id === id
    );

    if (!insumo) {

        return;
    }

    const stock = document.getElementById(
        "cantidadStock"
    ).valueAsNumber;

    const minimo = document.getElementById(
        "cantidadMinimaStock"
    ).valueAsNumber;

    const costo = document.getElementById(
        "costoInsumoStock"
    ).valueAsNumber;

    if (![stock, minimo, costo].every(
        valor => Number.isFinite(valor) && valor >= 0
    )) {

        alert("Ingresa cantidades y costos válidos.");

        return;
    }

    insumo.stock = stock;

    insumo.stockMinimo = minimo;

    insumo.costoUnitario = costo;

    insumo.fechaModificacion = new Date().toISOString();

    if (!guardarDatos(STORAGE_KEYS.INVENTARIO, insumos)) {

        alert("No fue posible actualizar el inventario.");

        return;
    }

    bootstrap.Modal.getInstance(

        document.getElementById("modalStockBodega")

    )?.hide();

    renderizarInventarioBodega();

    const mensaje = document.getElementById(
        "mensajeInventario"
    );

    mensaje.className = "alert alert-success";

    mensaje.textContent =
        "Existencias actualizadas correctamente.";
}


/* ========================================
   GESTIÓN DE RECETAS
======================================== */

function mostrarRecetasBodega(contenedor) {

    const productos = obtenerDatos(
        STORAGE_KEYS.PRODUCTOS
    );

    const insumos = listarInsumos();

    contenedor.innerHTML = `

        <section class="content-card">

            <h5 class="section-title">
                Gestión de recetas
            </h5>

            <p class="text-muted">
                Define los ingredientes y cantidades
                necesarias para preparar cada producto.
            </p>

            <div id="mensajeRecetas"></div>

            <form id="formularioReceta">

                <div class="mb-3">

                    <label class="form-label"
                        for="productoReceta">
                        Producto
                    </label>

                    <select class="form-select"
                        id="productoReceta" required>

                        <option value="">
                            Seleccionar producto
                        </option>

                    </select>

                </div>

                <h6 class="mb-3">
                    Ingredientes por porción
                </h6>

                <div id="ingredientesReceta"></div>

                <div class="d-flex flex-wrap gap-2 mt-3">

                    <button type="button"
                        class="btn btn-outline-secondary"
                        id="btnAgregarIngrediente">

                        <i class="bi bi-plus-circle me-1"></i>
                        Agregar ingrediente

                    </button>

                    <button type="submit"
                        class="btn btn-confirmar">

                        <i class="bi bi-save me-1"></i>
                        Guardar receta

                    </button>

                </div>

            </form>

        </section>

        <section class="content-card mt-4">

            <h5 class="section-title mb-3">
                Recetas registradas
            </h5>

            <div id="listadoRecetas"></div>

        </section>

    `;

    const selector = document.getElementById(
        "productoReceta"
    );

    productos.forEach(producto => {

        selector.add(
            new Option(producto.nombre, producto.id)
        );

    });

    document.getElementById(
        "btnAgregarIngrediente"
    ).addEventListener("click", () => {

        agregarIngredienteReceta();

    });

    selector.addEventListener("change", () => {

        const recetas = obtenerDatos(
            STORAGE_KEYS.RECETAS
        );

        const receta = recetas.find(
            elemento =>
                Number(elemento.productoId) ===
                Number(selector.value)
        );

        document.getElementById(
            "ingredientesReceta"
        ).replaceChildren();

        if (receta && receta.ingredientes.length) {

            receta.ingredientes.forEach(
                agregarIngredienteReceta
            );

        } else {

            agregarIngredienteReceta();

        }

    });

    document.getElementById(
        "formularioReceta"
    ).addEventListener("submit", guardarRecetaBodega);

    agregarIngredienteReceta();

    renderizarRecetasBodega();
}


/**
 * Agrega una fila de ingredientes.
 */

function agregarIngredienteReceta(ingrediente = null) {

    const fila = document.createElement("div");

    fila.className =
        "row g-2 align-items-end mb-3 fila-ingrediente";

    fila.innerHTML = `

        <div class="col-md-6">

            <label class="form-label">
                Insumo
            </label>

            <select class="form-select insumo-receta"
                required>

                <option value="">
                    Seleccionar insumo
                </option>

            </select>

        </div>

        <div class="col-md-4">

            <label class="form-label">
                Cantidad
            </label>

            <input type="number"
                class="form-control cantidad-receta"
                min="0.001"
                step="0.001"
                placeholder="0.000"
                required>

        </div>

        <div class="col-md-2">

            <button type="button"
                class="btn btn-outline-danger w-100
                eliminar-ingrediente">

                <i class="bi bi-trash"></i>

            </button>

        </div>

    `;

    const selector = fila.querySelector(
        ".insumo-receta"
    );

    listarInsumos().forEach(insumo => {

        selector.add(

            new Option(

                `${insumo.nombre} (${insumo.unidad})`,

                insumo.id

            )

        );

    });

    if (ingrediente) {

        selector.value = ingrediente.insumoId;

        fila.querySelector(
            ".cantidad-receta"
        ).value = ingrediente.cantidad;

    }

    fila.querySelector(
        ".eliminar-ingrediente"
    ).addEventListener("click", () => {

        fila.remove();

    });

    document.getElementById(
        "ingredientesReceta"
    ).appendChild(fila);
}


/**
 * Registra o actualiza una receta.
 */

function guardarRecetaBodega(evento) {

    evento.preventDefault();

    const sesion = obtenerSesion();

    if (!sesion || sesion.rol !== ROLES.BODEGA) {

        return;
    }

    const productoId = Number(

        document.getElementById(
            "productoReceta"
        ).value

    );

    const ingredientes = Array.from(

        document.querySelectorAll(".fila-ingrediente")

    ).map(fila => ({

        insumoId: Number(

            fila.querySelector(
                ".insumo-receta"
            ).value

        ),

        cantidad: fila.querySelector(
            ".cantidad-receta"
        ).valueAsNumber

    }));

    if (!productoId || ingredientes.length === 0) {

        alert("Selecciona un producto y sus ingredientes.");

        return;
    }

    if (ingredientes.some(ingrediente =>

        !buscarInsumoPorId(ingrediente.insumoId) ||

        !Number.isFinite(ingrediente.cantidad) ||

        ingrediente.cantidad <= 0

    )) {

        alert("Revisa las cantidades de los ingredientes.");

        return;
    }

    const ids = ingredientes.map(
        ingrediente => ingrediente.insumoId
    );

    if (new Set(ids).size !== ids.length) {

        alert("No puedes repetir ingredientes.");

        return;
    }

    const recetas = obtenerDatos(
        STORAGE_KEYS.RECETAS
    );

    const existente = recetas.find(
        receta => Number(receta.productoId) === productoId
    );

    if (existente) {

        existente.ingredientes = ingredientes;

        existente.fechaModificacion =
            new Date().toISOString();

    } else {

        recetas.push({

            id: generarId(recetas),

            productoId,

            ingredientes,

            fechaCreacion: new Date().toISOString()

        });

    }

    if (!guardarDatos(STORAGE_KEYS.RECETAS, recetas)) {

        alert("No fue posible guardar la receta.");

        return;
    }

    const mensaje = document.getElementById(
        "mensajeRecetas"
    );

    mensaje.className = "alert alert-success";

    mensaje.textContent =
        "Receta guardada correctamente.";

    document.getElementById(
        "formularioReceta"
    ).reset();

    document.getElementById(
        "ingredientesReceta"
    ).replaceChildren();

    agregarIngredienteReceta();

    renderizarRecetasBodega();
}


/**
 * Visualiza las recetas almacenadas.
 */

function renderizarRecetasBodega() {

    const listado = document.getElementById(
        "listadoRecetas"
    );

    const recetas = obtenerDatos(
        STORAGE_KEYS.RECETAS
    );

    const productos = obtenerDatos(
        STORAGE_KEYS.PRODUCTOS
    );

    listado.replaceChildren();

    if (recetas.length === 0) {

        listado.textContent =
            "Todavía no existen recetas registradas.";

        return;
    }

    recetas.forEach(receta => {

        const producto = productos.find(

            elemento => Number(elemento.id) ===
                Number(receta.productoId)

        );

        const tarjeta = document.createElement("div");

        tarjeta.className =
            "border rounded p-3 mb-3";

        const titulo = document.createElement("h6");

        titulo.textContent =
            producto?.nombre || "Producto no disponible";

        tarjeta.appendChild(titulo);

        const lista = document.createElement("ul");

        receta.ingredientes.forEach(ingrediente => {

            const insumo = buscarInsumoPorId(
                ingrediente.insumoId
            );

            const elemento = document.createElement("li");

            elemento.textContent =

                `${insumo?.nombre || "Insumo no disponible"}:
                ${formatearCantidadInsumo(ingrediente.cantidad)}
                ${insumo?.unidad || ""}`;

            lista.appendChild(elemento);

        });

        tarjeta.appendChild(lista);

        const boton = document.createElement("button");

        boton.className =
            "btn btn-sm btn-outline-primary";

        boton.textContent = "Editar receta";

        boton.addEventListener("click", () => {

            const selector = document.getElementById(
                "productoReceta"
            );

            selector.value = receta.productoId;

            selector.dispatchEvent(
                new Event("change")
            );

            selector.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

        });

        tarjeta.appendChild(boton);

        listado.appendChild(tarjeta);

    });
}


/* ========================================
   SUGERENCIAS DE COMPRA
======================================== */

function mostrarSugerenciasBodega(contenedor) {

    const sugerencias = obtenerInsumosStockBajo()
        .map(insumo => ({

            ...insumo,

            cantidadSugerida: Math.max(
                0,
                insumo.stockMinimo - insumo.stock
            )

        }))
        .filter(insumo => insumo.cantidadSugerida > 0)
        .sort((a, b) => Number(a.stock > 0) - Number(b.stock > 0));

    const total = sugerencias.reduce(
        (suma, insumo) =>
            suma + insumo.cantidadSugerida * insumo.costoUnitario,
        0
    );

    contenedor.innerHTML = `

        <section class="content-card">

            <h5 class="section-title">
                Sugerencias de compra
            </h5>

            <p class="text-muted">
                Calcula las cantidades necesarias para
                alcanzar el stock mínimo de cada insumo.
            </p>

            <div class="row g-3 mb-4">

                <div class="col-md-6">

                    <div class="indicador-modulo">

                        <i class="bi bi-cart text-warning fs-3"></i>

                        <span>Insumos por reponer</span>

                        <strong class="fs-3 text-warning">
                            ${sugerencias.length}
                        </strong>

                    </div>

                </div>

                <div class="col-md-6">

                    <div class="indicador-modulo">

                        <i class="bi bi-wallet2 text-success fs-3"></i>

                        <span>Costo estimado conocido</span>

                        <strong class="fs-3 text-success">
                            ${formatearMontoBodega(total)}
                        </strong>

                    </div>

                </div>

            </div>

            <div class="alert alert-info">

                <i class="bi bi-info-circle me-2"></i>

                Cantidad sugerida = Stock mínimo - Stock actual.
                Los insumos sin costo registrado requieren cotización.

            </div>

            <div class="table-responsive">

                <table class="table align-middle">

                    <thead>

                        <tr>
                            <th>Insumo</th>
                            <th>Stock actual</th>
                            <th>Stock mínimo</th>
                            <th>Cantidad sugerida</th>
                            <th>Costo estimado</th>
                            <th>Prioridad</th>
                        </tr>

                    </thead>

                    <tbody id="tablaSugerenciasBodega">
                    </tbody>

                </table>

            </div>

        </section>

    `;

    const tabla = document.getElementById(
        "tablaSugerenciasBodega"
    );

    sugerencias.forEach(insumo => {

        const fila = document.createElement("tr");

        const valores = [

            insumo.nombre,

            `${formatearCantidadInsumo(insumo.stock)} ${insumo.unidad}`,

            `${formatearCantidadInsumo(insumo.stockMinimo)} ${insumo.unidad}`,

            `${formatearCantidadInsumo(insumo.cantidadSugerida)} ${insumo.unidad}`,

            insumo.costoUnitario > 0

                ? formatearMontoBodega(
                    insumo.cantidadSugerida * insumo.costoUnitario
                )

                : "Por cotizar"

        ];

        valores.forEach(valor => {

            const celda = document.createElement("td");

            celda.textContent = valor;

            fila.appendChild(celda);

        });

        const celda = document.createElement("td");

        const indicador = document.createElement("span");

        indicador.className = insumo.stock === 0

            ? "badge text-bg-danger"

            : "badge text-bg-warning";

        indicador.textContent = insumo.stock === 0

            ? "Alta"

            : "Media";

        celda.appendChild(indicador);

        fila.appendChild(celda);

        tabla.appendChild(fila);

    });

    if (sugerencias.length === 0) {

        tabla.innerHTML = `

            <tr>
                <td colspan="6"
                    class="text-center text-success py-4">

                    No existen insumos que requieran reposición.

                </td>
            </tr>

        `;

    }
}
