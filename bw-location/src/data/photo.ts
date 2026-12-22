import { adminUploadPhoto } from '../api';

const MAX_SIDE = 1600;

/** Réduit la photo dans le navigateur, puis l'envoie. Renvoie son adresse sur le site. */
export async function uploadPhoto(file: File): Promise<string> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Ce fichier n’est pas une photo lisible. Essayez en JPG, PNG ou WebP.');
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Votre navigateur ne peut pas préparer la photo.');
  // Fond de la couleur du catalogue pour les images transparentes
  ctx.fillStyle = '#111317';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return adminUploadPhoto(canvas.toDataURL('image/jpeg', 0.85).split(',')[1]);
}
