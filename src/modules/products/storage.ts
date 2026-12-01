import { randomUUID } from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const bucketName = "imagenes";
const imageExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export class ProductImageError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ProductImageError";
  }
}

export async function uploadProductImage(file: File, productId: string) {
  if (file.size > 5 * 1024 * 1024) {
    throw new ProductImageError("La imagen no puede superar 5 MB.", 413);
  }
  const extension = imageExtensions[file.type];
  if (!extension) {
    throw new ProductImageError("La imagen debe ser JPG, PNG o WebP.", 415);
  }

  const path = `${productId}/${randomUUID()}.${extension}`;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.storage.from(bucketName).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false,
  });
  if (error) {
    console.error("Supabase product image upload failed:", error.message);
    const message = error.message.toLowerCase();
    if (message.includes("bucket not found") || message.includes("bucket does not exist")) {
      throw new ProductImageError(
        'No existe el bucket "imagenes". Ejecuta la migración database/002_module2.sql en Supabase.',
        503,
      );
    }
    if (message.includes("row-level security") || message.includes("permission denied")) {
      throw new ProductImageError(
        "Supabase Storage bloqueó la imagen. Ejecuta las migraciones SQL 001, 002 y 003 en Supabase.",
        503,
      );
    }
    throw new ProductImageError(`Supabase Storage rechazó la imagen: ${error.message}`, 502);
  }

  const { data } = supabase.storage.from(bucketName).getPublicUrl(path);
  return data.publicUrl;
}

export async function removeProductImage(imageUrl: string | null) {
  const path = getProductImagePath(imageUrl);
  if (!path) return true;

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.storage.from(bucketName).remove([path]);
    return !error;
  } catch {
    return false;
  }
}

function getProductImagePath(imageUrl: string | null) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!imageUrl || !supabaseUrl) return null;

  try {
    const image = new URL(imageUrl);
    const base = new URL(supabaseUrl);
    const prefix = `/storage/v1/object/public/${bucketName}/`;
    if (image.origin !== base.origin || !image.pathname.startsWith(prefix)) return null;
    return decodeURIComponent(image.pathname.slice(prefix.length));
  } catch {
    return null;
  }
}
