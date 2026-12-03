const express = require("express");
const cors = require("cors");
require("dotenv").config();

const path = require("path");

const carritoRoutes = require("./routes/carritoRoutes");
const productoRoutes = require("./routes/productoRoutes");
const inicializarDb = require("./utils/inicializarDb");

const app = express();

app.use(cors());
app.use(express.json());

// Ruta principal
app.get("/", (req, res) => {
    res.json({
        mensaje: "API REST - Tienda Virtual",
        estado: "Servidor funcionando"
    });
});

// Habilitar acceso público a las imágenes
app.use(
    "/uploads",
    express.static(path.join(__dirname, "../uploads"))
);

// Rutas del carrito y productos
app.use("/api/carritos", carritoRoutes);
app.use("/api/productos", productoRoutes);

app.use((err, _req, res, _next) => {
    if (err && err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
            mensaje: "La imagen supera el tamaño máximo permitido de 5 MB"
        });
    }

    if (err) {
        return res.status(400).json({
            mensaje: err.message || "Error al procesar la solicitud"
        });
    }

    return res.status(500).json({
        mensaje: "Error interno del servidor"
    });
});

const PORT = process.env.PORT || 3001;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Servidor iniciado en puerto ${PORT}`);
    inicializarDb().catch((error) => {
        console.error(
            "Aviso: No se pudo inicializar automáticamente la BD:",
            error.message
        );
    });
});
