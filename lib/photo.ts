'use client';

export interface Photo { data: string; width: number; height: number; url: string }
export interface Hotspot { label: string; x: number; y: number }

/** Any image the browser can open → upright JPEG, long edge at most 1568px. Also strips location data. */
export async function preparePhoto(file: File): Promise<Photo> {
  if (!file.type.startsWith('image/')) throw new Error(`${file.name} is not an image.`);
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error(`This browser cannot open ${file.name}. Save it as JPG or PNG and try again.`);
  });
  const scale = Math.min(1, 1568 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  if (Math.min(canvas.width, canvas.height) < 200) throw new Error(`${file.name} is too small to read. Use a larger photo.`);
  const url = canvas.toDataURL('image/jpeg', 0.86);
  return { url, data: url.slice(url.indexOf(',') + 1), width: canvas.width, height: canvas.height };
}
