const fs = require("fs/promises");
const path = require("path");
const db = require("../config/database");
const subirImagen = require("./subirImagen");

function cloudinaryActivo() {
    return Boolean(
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
    );
}

async function asegurarColumnasCloudinary() {
    const [columnas] = await db.query("SHOW COLUMNS FROM productos");
    const nombres = new Set(columnas.map((col) => col.Field));

    if (!nombres.has("imagen_url")) {
        await db.query("ALTER TABLE productos ADD COLUMN imagen_url TEXT NULL");
    }
    if (!nombres.has("imagen_public_id")) {
        await db.query(
            "ALTER TABLE productos ADD COLUMN imagen_public_id VARCHAR(255) NULL"
        );
    }
}

async function sincronizarImagenesIniciales() {
    if (!cloudinaryActivo()) {
        return;
    }

    const [pendientes] = await db.query(
        `SELECT id, imagen
         FROM productos
         WHERE (imagen_url IS NULL OR imagen_url = '')
           AND imagen IS NOT NULL
           AND imagen <> ''`
    );

    if (pendientes.length === 0) {
        return;
    }

    const uploadsDir = path.join(__dirname, "../../uploads");

    for (const prod of pendientes) {
        const rutaLocal = path.join(uploadsDir, path.basename(prod.imagen));
        try {
            const buffer = await fs.readFile(rutaLocal);
            const { imagen_url, imagen_public_id } = await subirImagen(buffer);
            await db.query(
                `UPDATE productos
                 SET imagen_url = ?, imagen_public_id = ?
                 WHERE id = ?`,
                [imagen_url, imagen_public_id, prod.id]
            );
            console.log(`Imagen subida a Cloudinary para producto #${prod.id}`);
        } catch (err) {
            console.warn(
                `No se pudo sincronizar imagen para producto #${prod.id}:`,
                err.message
            );
        }
    }
}

async function inicializarDb() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS categorias (
            id INT NOT NULL AUTO_INCREMENT,
            nombre VARCHAR(100) NOT NULL,
            estado BOOLEAN DEFAULT TRUE,
            PRIMARY KEY (id),
            UNIQUE KEY uq_categorias_nombre (nombre)
        ) ENGINE=InnoDB
    `);

    await db.query(`
        CREATE TABLE IF NOT EXISTS productos (
            id INT NOT NULL AUTO_INCREMENT,
            nombre VARCHAR(150) NOT NULL,
            precio DECIMAL(10, 2) NOT NULL,
            categoria_id INT NOT NULL,
            imagen VARCHAR(255) DEFAULT NULL,
            imagen_url TEXT NULL,
            imagen_public_id VARCHAR(255) NULL,
            estado BOOLEAN DEFAULT TRUE,
            PRIMARY KEY (id),
            KEY fk_producto_categoria (categoria_id),
            CONSTRAINT fk_producto_categoria
                FOREIGN KEY (categoria_id) REFERENCES categorias (id),
            CONSTRAINT chk_productos_precio CHECK (precio >= 0)
        ) ENGINE=InnoDB
    `);

    await asegurarColumnasCloudinary();

    await db.query(`
        CREATE TABLE IF NOT EXISTS carritos (
            id INT NOT NULL AUTO_INCREMENT,
            estado ENUM('activo', 'comprado', 'cancelado') DEFAULT 'activo',
            fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id)
        ) ENGINE=InnoDB
    `);

    await db.query(`
        CREATE TABLE IF NOT EXISTS detalle_carrito (
            id INT NOT NULL AUTO_INCREMENT,
            carrito_id INT NOT NULL,
            producto_id INT NOT NULL,
            cantidad INT NOT NULL DEFAULT 1,
            precio_unitario DECIMAL(10, 2) NOT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_detalle_carrito_producto (carrito_id, producto_id),
            KEY fk_detalle_producto (producto_id),
            CONSTRAINT fk_detalle_carrito
                FOREIGN KEY (carrito_id) REFERENCES carritos (id) ON DELETE CASCADE,
            CONSTRAINT fk_detalle_producto
                FOREIGN KEY (producto_id) REFERENCES productos (id),
            CONSTRAINT chk_cantidad CHECK (cantidad > 0)
        ) ENGINE=InnoDB
    `);

    await db.query(`
        CREATE TABLE IF NOT EXISTS compras (
            id INT NOT NULL AUTO_INCREMENT,
            carrito_id INT NOT NULL,
            total DECIMAL(10, 2) NOT NULL,
            estado ENUM('confirmada') NOT NULL DEFAULT 'confirmada',
            fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY uq_compras_carrito (carrito_id),
            CONSTRAINT fk_compras_carrito
                FOREIGN KEY (carrito_id) REFERENCES carritos (id)
        ) ENGINE=InnoDB
    `);

    await db.query(`
        CREATE TABLE IF NOT EXISTS detalle_compra (
            id INT NOT NULL AUTO_INCREMENT,
            compra_id INT NOT NULL,
            producto_id INT NOT NULL,
            nombre_producto VARCHAR(150) NOT NULL,
            cantidad INT NOT NULL,
            precio_unitario DECIMAL(10, 2) NOT NULL,
            PRIMARY KEY (id),
            KEY idx_detalle_compra_compra (compra_id),
            CONSTRAINT fk_detalle_compra_compra
                FOREIGN KEY (compra_id) REFERENCES compras (id) ON DELETE CASCADE,
            CONSTRAINT fk_detalle_compra_producto
                FOREIGN KEY (producto_id) REFERENCES productos (id)
        ) ENGINE=InnoDB
    `);

    await db.query(`
        INSERT IGNORE INTO categorias (id, nombre) VALUES
            (1, 'Electrónica'),
            (2, 'Ropa'),
            (3, 'Accesorios'),
            (4, 'Hogar'),
            (5, 'Cuidado personal')
    `);

    await db.query(`
        INSERT IGNORE INTO productos (id, nombre, precio, categoria_id, imagen) VALUES
            (1, 'Audífonos Bluetooth', 89.90, 1, 'audifono01.jpg'),
            (2, 'Reloj deportivo', 119.90, 1, 'reloj01.jpg'),
            (3, 'Mochila urbana', 69.90, 3, 'mochila01.jpg'),
            (4, 'Zapatillas deportivas', 149.90, 2, 'zapatilla01.jpg'),
            (5, 'Polo básico', 35.00, 2, 'polo01.jpg'),
            (6, 'Taza de cerámica', 19.90, 4, 'taza01.jpg'),
            (7, 'Lámpara de escritorio', 49.90, 4, 'lampara01.jpg'),
            (8, 'Perfume personal', 79.90, 5, 'perfume01.jpg')
    `);

    console.log("Base de datos MySQL verificada y lista.");
    await sincronizarImagenesIniciales();
}

if (require.main === module) {
    inicializarDb()
        .then(() => {
            console.log("Inicialización completada.");
            process.exit(0);
        })
        .catch((err) => {
            console.error("Error al inicializar la base de datos:", err);
            process.exit(1);
        });
}

module.exports = inicializarDb;
