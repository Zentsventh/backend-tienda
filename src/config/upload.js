const multer = require("multer");
const path = require("path");

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    const extensiones = [".jpg", ".jpeg", ".png", ".webp"];
    const extension = path.extname(file.originalname).toLowerCase();

    if (
        extensiones.includes(extension) &&
        ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)
    ) {
        cb(null, true);
    } else {
        cb(new Error("Formato de imagen no permitido"));
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

module.exports = upload;
