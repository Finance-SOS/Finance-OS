const MAX_RAW_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB bruto antes de reprocessar via canvas
const ALLOWED_RASTER_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/avif',
]);

function hasValidRasterMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 3) return false;
  // PNG
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return true;
  }
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  // GIF
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return true;
  }
  // WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return true;
  }
  // AVIF
  if (
    bytes.length >= 12 &&
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
    return brand === 'avif' || brand === 'avis' || brand === 'mif1' || brand === 'msf1';
  }
  return false;
}

async function validateImageFileBeforeDecode(file: File): Promise<void> {
  if (!file || file.size <= 0) {
    throw new Error('Arquivo de imagem vazio ou inválido.');
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error('A imagem selecionada excede o limite de 10MB.');
  }
  if (file.type && !ALLOWED_RASTER_MIMES.has(file.type.toLowerCase())) {
    throw new Error('Formato não suportado. Envie uma imagem PNG, JPG, WEBP ou GIF.');
  }
  const headerBuf = await file.slice(0, 16).arrayBuffer();
  if (!hasValidRasterMagicBytes(new Uint8Array(headerBuf))) {
    throw new Error('O arquivo selecionado não possui assinatura binária de imagem válida.');
  }
}

/**
 * Valida magic bytes + tamanho e reprocessa a imagem pixel a pixel via Canvas (remove EXIF, GPS e payloads).
 */
export async function compressImage(file: File): Promise<string> {
  await validateImageFileBeforeDecode(file);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);

        // Recria a imagem como JPEG limpo (elimina EXIF e payloads polyglot)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        resolve(dataUrl);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

/**
 * Valida magic bytes + tamanho e recria o avatar em JPEG 256x256 sem metadados EXIF.
 */
export async function compressAvatarImage(file: File, size: number = 256): Promise<string> {
  await validateImageFileBeforeDecode(file);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Canvas context not available'));
        }

        // Central square crop
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        // JPEG format with 0.82 quality produces super crisp yet ~20KB file without EXIF
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

