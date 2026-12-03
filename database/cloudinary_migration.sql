-- Script opcional si deseas actualizar las URLs manualmente desde la consola de Railway
-- (Nota: El backend ahora crea las tablas y sube las 8 imágenes automáticamente a tu Cloudinary
-- apenas configures CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en Render)

ALTER TABLE productos
    ADD COLUMN imagen_url TEXT NULL,
    ADD COLUMN imagen_public_id VARCHAR(255) NULL;

UPDATE productos SET imagen_url = 'https://res.cloudinary.com/bdxnckii/image/upload/v1794841448/audifono01.jpg', imagen_public_id = 'audifono01' WHERE id = 1;
UPDATE productos SET imagen_url = 'https://res.cloudinary.com/bdxnckii/image/upload/v1794841446/reloj01.jpg', imagen_public_id = 'reloj01' WHERE id = 2;
UPDATE productos SET imagen_url = 'https://res.cloudinary.com/bdxnckii/image/upload/v1794841461/mochila01.jpg', imagen_public_id = 'mochila01' WHERE id = 3;
UPDATE productos SET imagen_url = 'https://res.cloudinary.com/bdxnckii/image/upload/v1794841466/zapatilla01.jpg', imagen_public_id = 'zapatilla01' WHERE id = 4;
UPDATE productos SET imagen_url = 'https://res.cloudinary.com/bdxnckii/image/upload/v1794841454/polo01.jpg', imagen_public_id = 'polo01' WHERE id = 5;
UPDATE productos SET imagen_url = 'https://res.cloudinary.com/bdxnckii/image/upload/v1794841463/taza01.jpg', imagen_public_id = 'taza01' WHERE id = 6;
UPDATE productos SET imagen_url = 'https://res.cloudinary.com/bdxnckii/image/upload/v1794841456/lampara01.jpg', imagen_public_id = 'lampara01' WHERE id = 7;
UPDATE productos SET imagen_url = 'https://res.cloudinary.com/bdxnckii/image/upload/v1794841469/perfume01.jpg', imagen_public_id = 'perfume01' WHERE id = 8;
