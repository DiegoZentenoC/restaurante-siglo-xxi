
/**
 * Restaurante Siglo XXI
 * Carta digital y carrito del cliente.
 */

"use strict";

let carritoCliente = [];

/**
 * Formatea precios en pesos chilenos.
 */

function formatearPrecioCliente(precio) {

    return new Intl.NumberFormat("es-CL", {

        style: "currency",

        currency: "CLP",

        maximumFractionDigits: 0

    }).format(precio);
}

/**
 * Obtiene los productos disponibles.
 */

function obtenerCartaCliente() {

    return obtenerDatos(STORAGE_KEYS.PRODUCTOS)
        .filter(producto => producto.disponible === true);
}

/**
 * Carga las mesas disponibles.
 */

function cargarMesasCliente() {

    const selector = document.getElementById(
        "mesaCliente"
    );

    const mesas = obtenerDatos(STORAGE_KEYS.MESAS)
        .filter(mesa => mesa.estado === "disponible")
        .sort((a, b) => a.numero - b.numero);

    selector.replaceChildren(
        new Option("Seleccionar mesa", "")
    );

    mesas.forEach(mesa => {

        const numero = String(mesa.numero)
            .padStart(2, "0");

        selector.add(

            new Option(

                `Mesa ${numero} - ${mesa.ubicacion}`,

                mesa.id

            )

        );

    });
}

/**
 * Carga las categorías de la carta.
 */

function cargarCategoriasCarta() {

    const selector = document.getElementById(
        "categoriaCarta"
    );

    const categorias = [...new Set(

        obtenerCartaCliente().map(
            producto => producto.categoria
        )

    )].sort();

    categorias.forEach(categoria => {

        selector.add(
            new Option(categoria, categoria)
        );

    });
}

/**
 * Selecciona un icono según la categoría.
 */

function obtenerIconoCarta(categoria) {

    const iconos = {

        "Entradas": "bi-egg-fried",

        "Platos de fondo": "bi-fork-knife",

        "Ensaladas": "bi-flower1",

        "Postres": "bi-cake2",

        "Bebidas": "bi-cup-straw",

        "Cafetería": "bi-cup-hot"

    };

    return iconos[categoria] || "bi-fork-knife";
}

/**
 * Construye las tarjetas de productos.
 */

function renderizarCartaCliente() {

    const listado = document.getElementById(
        "listadoCarta"
    );

    const busqueda = document.getElementById(
        "buscarCarta"
    ).value.toLowerCase().trim();

    const categoria = document.getElementById(
        "categoriaCarta"
    ).value;

    const productos = obtenerCartaCliente()
        .filter(producto => {

            const coincide =
                producto.nombre.toLowerCase()
                    .includes(busqueda) ||

                producto.descripcion.toLowerCase()
                    .includes(busqueda);

            return coincide &&
                (!categoria || producto.categoria === categoria);

        });

    listado.replaceChildren();

    productos.forEach(producto => {

        const columna = document.createElement("div");

        columna.className =
            "col-sm-6 col-lg-4";

        columna.innerHTML = `

            <article class="tarjeta-carta h-100">

                <div class="imagen-carta"></div>

                <div class="p-3 d-flex flex-column flex-grow-1">

                    <small class="categoria-producto"></small>

                    <h5 class="nombre-producto mt-2"></h5>

                    <p class="descripcion-producto text-muted"></p>

                    <small class="tiempo-producto text-muted mb-3"></small>

                    <div class="mt-auto">

                        <h5 class="precio-producto text-success mb-3"></h5>

                        <button type="button"
                            class="btn btn-principal w-100 agregar-producto">

                            <i class="bi bi-plus-circle me-1"></i>
                            Agregar al pedido

                        </button>

                    </div>

                </div>

            </article>

        `;

        const imagen = columna.querySelector(
            ".imagen-carta"
        );

        const icono = document.createElement("i");

        icono.className =
            `bi ${obtenerIconoCarta(producto.categoria)}`;

        imagen.appendChild(icono);

        if (
            producto.imagen &&
            /^img\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i
                .test(producto.imagen)
        ) {

            const foto = document.createElement("img");

            foto.alt = producto.nombre;

            foto.addEventListener("load", () => {

                icono.hidden = true;

            });

            foto.addEventListener("error", () => {

                foto.remove();

                icono.hidden = false;

            });

            imagen.appendChild(foto);

            foto.src = producto.imagen;

        }

        columna.querySelector(
            ".categoria-producto"
        ).textContent = producto.categoria;

        columna.querySelector(
            ".nombre-producto"
        ).textContent = producto.nombre;

        columna.querySelector(
            ".descripcion-producto"
        ).textContent = producto.descripcion;

        columna.querySelector(
            ".tiempo-producto"
        ).textContent =
            `Preparación estimada: ${producto.tiempoPreparacion} min`;

        columna.querySelector(
            ".precio-producto"
        ).textContent =
            formatearPrecioCliente(producto.precio);

        columna.querySelector(
            ".agregar-producto"
        ).addEventListener("click", () => {

            agregarProductoCarrito(producto.id);

        });

        listado.appendChild(columna);

    });

    if (productos.length === 0) {

        listado.innerHTML = `

            <div class="col-12">

                <div class="content-card text-center">

                    No se encontraron productos disponibles.

                </div>

            </div>

        `;

    }
}

/**
 * Agrega productos al carrito.
 */

function agregarProductoCarrito(id) {

    const producto = obtenerCartaCliente().find(
        elemento => Number(elemento.id) === Number(id)
    );

    if (!producto) {

        return;
    }

    const existente = carritoCliente.find(
        elemento => elemento.productoId === Number(id)
    );

    if (existente) {

        if (existente.cantidad >= 99) {

            return;
        }

        existente.cantidad++;

    } else {

        carritoCliente.push({

            productoId: Number(producto.id),

            nombre: producto.nombre,

            precioUnitario: Number(producto.precio),

            cantidad: 1

        });

    }

    actualizarCarritoCliente();
    document.getElementById(
        "btnConfirmarPedido"
    ).addEventListener("click", confirmarPedidoCliente);


    mostrarSeguimientoPedidosCliente();

    document.getElementById(
        "btnActualizarPedidos"
    ).addEventListener(
        "click",
        mostrarSeguimientoPedidosCliente
    );


    mostrarMensajeCliente(
        `${producto.nombre} agregado al pedido.`
    );
}

/**
 * Modifica la cantidad de un producto.
 */

function modificarCantidadCarrito(id, cambio) {

    const producto = carritoCliente.find(
        elemento => elemento.productoId === id
    );

    if (!producto) {

        return;
    }

    producto.cantidad = Math.min(
        99,
        producto.cantidad + cambio
    );

    carritoCliente = carritoCliente.filter(
        elemento => elemento.cantidad > 0
    );

    actualizarCarritoCliente();
}

/**
 * Calcula el total del carrito.
 */

function calcularTotalCarrito() {

    return carritoCliente.reduce(

        (total, producto) => total +
            producto.precioUnitario * producto.cantidad,

        0

    );
}

/**
 * Actualiza el contenido del carrito.
 */

function actualizarCarritoCliente() {

    const detalle = document.getElementById(
        "detalleCarrito"
    );

    detalle.replaceChildren();

    carritoCliente.forEach(producto => {

        const fila = document.createElement("div");

        fila.className =
            "border-bottom pb-3 mb-3";

        fila.innerHTML = `

            <h6 class="nombre-carrito"></h6>

            <small class="precio-carrito text-muted"></small>

            <div class="d-flex align-items-center
                justify-content-between mt-2">

                <div class="d-flex align-items-center gap-2">

                    <button type="button"
                        class="btn btn-sm btn-outline-secondary disminuir"
                        aria-label="Disminuir cantidad">

                        <i class="bi bi-dash"></i>

                    </button>

                    <strong class="cantidad-carrito"></strong>

                    <button type="button"
                        class="btn btn-sm btn-outline-secondary aumentar"
                        aria-label="Aumentar cantidad">

                        <i class="bi bi-plus"></i>

                    </button>

                </div>

                <strong class="subtotal-carrito"></strong>

                <button type="button"
                    class="btn btn-sm btn-outline-danger eliminar"
                    aria-label="Eliminar producto">

                    <i class="bi bi-trash"></i>

                </button>

            </div>

        `;

        fila.querySelector(
            ".nombre-carrito"
        ).textContent = producto.nombre;

        fila.querySelector(
            ".precio-carrito"
        ).textContent =
            formatearPrecioCliente(producto.precioUnitario);

        fila.querySelector(
            ".cantidad-carrito"
        ).textContent = producto.cantidad;

        fila.querySelector(
            ".subtotal-carrito"
        ).textContent = formatearPrecioCliente(
            producto.precioUnitario * producto.cantidad
        );

        fila.querySelector(
            ".disminuir"
        ).addEventListener("click", () => {

            modificarCantidadCarrito(
                producto.productoId, -1
            );

        });

        fila.querySelector(
            ".aumentar"
        ).addEventListener("click", () => {

            modificarCantidadCarrito(
                producto.productoId, 1
            );

        });

        fila.querySelector(
            ".eliminar"
        ).addEventListener("click", () => {

            carritoCliente = carritoCliente.filter(
                elemento =>
                    elemento.productoId !== producto.productoId
            );

            actualizarCarritoCliente();

        });

        detalle.appendChild(fila);

    });

    if (carritoCliente.length === 0) {

        detalle.innerHTML = `

            <div class="text-center text-muted py-4">

                <i class="bi bi-cart3 fs-1 d-block mb-3"></i>

                Tu carrito está vacío.

            </div>

        `;

    }

    const cantidadTotal = carritoCliente.reduce(
        (total, producto) => total + producto.cantidad,
        0
    );

    document.getElementById(
        "contadorCarrito"
    ).textContent = cantidadTotal;

    document.getElementById(
        "totalCarrito"
    ).textContent = formatearPrecioCliente(
        calcularTotalCarrito()
    );
}

/**
 * Muestra mensajes al cliente.
 */

let temporizadorMensajeCliente;

function mostrarMensajeCliente(mensaje, tipo = "success") {

    const elemento = document.getElementById(
        "mensajeCliente"
    );

    elemento.className = `alert alert-${tipo}`;

    elemento.textContent = mensaje;

    clearTimeout(temporizadorMensajeCliente);

    temporizadorMensajeCliente = setTimeout(() => {

        elemento.className = "";

        elemento.textContent = "";

    }, 3000);
}

/**
 * Inicializa el perfil del cliente.
 */

function inicializarCliente() {

    const sesion = protegerRuta(ROLES.CLIENTE);

    if (!sesion) {

        return;
    }

    cargarMesasCliente();

    cargarCategoriasCarta();

    renderizarCartaCliente();

    actualizarCarritoCliente();

    document.getElementById(
        "btnConfirmarPedido"
    ).addEventListener("click", confirmarPedidoCliente);

    mostrarSeguimientoPedidosCliente();

    document.getElementById(
        "btnActualizarPedidos"
    ).addEventListener(
        "click",
        mostrarSeguimientoPedidosCliente
    );


    document.getElementById(
        "buscarCarta"
    ).addEventListener("input", renderizarCartaCliente);

    document.getElementById(
        "categoriaCarta"
    ).addEventListener("change", renderizarCartaCliente);

    document.getElementById(
        "btnVerCarrito"
    ).addEventListener("click", () => {

        bootstrap.Offcanvas.getOrCreateInstance(

            document.getElementById("panelCarrito")

        ).show();

    });

    document.getElementById(
        "btnCerrarSesion"
    ).addEventListener("click", () => {

        if (confirm("¿Deseas cerrar sesión?")) {

            cerrarSesion();

        }

    });
}

document.addEventListener(
    "DOMContentLoaded",
    inicializarCliente
);


/* ========================================
   CONFIRMACIÓN DE PEDIDOS
======================================== */

/**
 * Valida y registra el pedido del cliente.
 */

function confirmarPedidoCliente() {

    const mesaId = Number(
        document.getElementById("mesaCliente").value
    );

    if (!mesaId) {

        alert("Debes seleccionar una mesa.");

        return;
    }

    if (carritoCliente.length === 0) {

        alert("Debes agregar productos al pedido.");

        return;
    }

    const total = formatearPrecioCliente(
        calcularTotalCarrito()
    );

    if (!confirm(
        `¿Deseas confirmar tu pedido por ${total}?`
    )) {

        return;
    }

    const resultado = crearPedido(
        mesaId,
        carritoCliente
    );

    if (!resultado.exito) {

        alert(resultado.mensaje);

        cargarMesasCliente();

        return;
    }

    carritoCliente = [];

    actualizarCarritoCliente();

    cargarMesasCliente();

    mostrarSeguimientoPedidosCliente();

    bootstrap.Offcanvas.getInstance(

        document.getElementById("panelCarrito")

    )?.hide();

    mostrarMensajeCliente(

        `${resultado.mensaje} Tu pedido está pendiente de preparación.`

    );
}


/* ========================================
   SEGUIMIENTO DE PEDIDOS DEL CLIENTE
======================================== */

function mostrarSeguimientoPedidosCliente() {

    const sesion = obtenerSesion();

    if (!sesion || sesion.rol !== ROLES.CLIENTE) {
        return;
    }

    const contenedor = document.getElementById(
        "seguimientoPedidosCliente"
    );

    const pedidos = listarPedidosCliente(sesion.id);

    contenedor.replaceChildren();

    const colores = {

        pendiente: "warning",

        "en-preparacion": "primary",

        listo: "success",

        entregado: "info",

        pagado: "success",

        cancelado: "danger"

    };

    pedidos.forEach(pedido => {

        const tarjeta = document.createElement("article");

        tarjeta.className =
            "border rounded-3 p-3 mb-3 bg-white";

        tarjeta.innerHTML = `

            <div class="d-flex flex-wrap
                justify-content-between gap-2 mb-3">

                <h6 class="numero-pedido mb-0"></h6>

                <span class="estado-pedido badge"></span>

            </div>

            <p class="mesa-pedido text-muted mb-2"></p>

            <ul class="productos-pedido mb-3"></ul>

            <div class="d-flex justify-content-between">

                <strong>Total del pedido</strong>

                <strong class="total-pedido text-success"></strong>

            </div>

        `;

        tarjeta.querySelector(
            ".numero-pedido"
        ).textContent = pedido.numero;

        const estado = tarjeta.querySelector(
            ".estado-pedido"
        );

        estado.className =
            `badge text-bg-${colores[pedido.estado] || "secondary"}`;

        estado.textContent =
            NOMBRES_ESTADOS_PEDIDOS[pedido.estado] ||
            pedido.estado;

        tarjeta.querySelector(
            ".mesa-pedido"
        ).textContent =
            `Mesa ${String(pedido.numeroMesa).padStart(2, "0")}`;

        const lista = tarjeta.querySelector(
            ".productos-pedido"
        );

        pedido.detalles.forEach(detalle => {

            const elemento = document.createElement("li");

            elemento.textContent =
                `${detalle.cantidad} × ${detalle.nombre}`;

            lista.appendChild(elemento);

        });

        tarjeta.querySelector(
            ".total-pedido"
        ).textContent =
            formatearPrecioCliente(pedido.total);

        contenedor.appendChild(tarjeta);

    });

    if (pedidos.length === 0) {

        contenedor.innerHTML = `

            <div class="text-center text-muted py-3">

                <i class="bi bi-receipt fs-2 d-block mb-2"></i>

                Todavía no tienes pedidos registrados.

            </div>

        `;

    }
}
