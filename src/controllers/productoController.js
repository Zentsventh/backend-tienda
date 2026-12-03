const db = require("../config/database");
const subirImagen = require("../utils/subirImagen");

function cloudinaryConfigurado() {
    return Boolean(
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
    );
}


exports.listarProductos = async (_req, res) => {
    try {
        const [productos] = await db.query(
            `SELECT
                p.id,
                p.nombre,
                p.precio,
                c.nombre AS categoria,
                p.imagen,
                p.imagen_url
             FROM productos p
             INNER JOIN categorias c
                ON c.id = p.categoria_id
             WHERE p.estado = TRUE AND c.estado = TRUE
             ORDER BY p.id`
        );

        res.json(productos);

    } catch (error) {
        console.error("No se pudieron listar los productos.", error);
        res.status(500).json({
            error: error.message || "No se pudieron listar los productos"
        });
    }
};





exports.crearProducto = async (req, res) => {
    const body = req.body || {};
    const nombre = typeof body.nombre === "string"
        ? body.nombre.trim()
        : "";
    const precio = typeof body.precio === "string" && !body.precio.trim()
        ? Number.NaN
        : Number(body.precio);
    const categoriaId = Number(body.categoria_id);

    if (!nombre || nombre.length > 150) {
        return res.status(400).json({
            mensaje: "El nombre es obligatorio y no debe superar 150 caracteres"
        });
    }

    if (!Number.isFinite(precio) || precio < 0) {
        return res.status(400).json({
            mensaje: "El precio debe ser un número mayor o igual que cero"
        });
    }

    if (!Number.isSafeInteger(categoriaId) || categoriaId <= 0) {
        return res.status(400).json({
            mensaje: "La categoría debe ser un identificador entero positivo"
        });
    }

    if (!req.file) {
        return res.status(400).json({
            mensaje: "Debes adjuntar una imagen en el campo imagen"
        });
    }

    if (!cloudinaryConfigurado()) {
        return res.status(500).json({
            mensaje: "Faltan las credenciales de Cloudinary en las variables de entorno"
        });
    }

    try {
        const [categorias] = await db.query(
            "SELECT id FROM categorias WHERE id = ? AND estado = TRUE",
            [categoriaId]
        );

        if (categorias.length === 0) {
            return res.status(400).json({
                mensaje: "La categoría no existe o está inactiva"
            });
        }

        const { imagen_url, imagen_public_id } = await subirImagen(req.file.buffer);
        const nombreArchivo = req.file.originalname || imagen_public_id;

        const [resultado] = await db.query(
            `INSERT INTO productos (nombre, precio, categoria_id, imagen, imagen_url, imagen_public_id)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [nombre, precio, categoriaId, nombreArchivo, imagen_url, imagen_public_id]
        );

        res.status(201).json({
            mensaje: "Producto creado correctamente",
            producto_id: resultado.insertId,
            nombre,
            precio,
            categoria_id: categoriaId,
            imagen: nombreArchivo,
            imagen_url,
            imagen_public_id
        });
    } catch (error) {
        console.error("No se pudo crear el producto.", error);
        res.status(500).json({
            mensaje: "No se pudo guardar el producto"
        });
    }
};