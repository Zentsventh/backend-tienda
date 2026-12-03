const express = require("express");
const router = express.Router();

const upload = require("../config/upload");
const productoController = require("../controllers/productoController");

// Listar productos con sus imágenes de Cloudinary
router.get("/", productoController.listarProductos);

// Crear producto subiendo la imagen a Cloudinary
router.post("/", upload.single("imagen"), productoController.crearProducto);

module.exports = router;
