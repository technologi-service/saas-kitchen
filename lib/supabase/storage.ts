"use server";

import { createAdminClient } from "./server";

/**
 * Sube un archivo a Supabase Storage usando el cliente admin (service role).
 * Usa upsert:true para sobreescribir archivos existentes.
 * Devuelve la URL pública del archivo.
 */
export async function uploadFileToStorage(
  bucket: string,
  path: string,
  file: File
): Promise<string> {
  const admin = createAdminClient();

  const { error } = await admin.storage
    .from(bucket)
    .upload(path, file, { upsert: true, contentType: file.type });

  if (error) throw new Error(`Error al subir archivo: ${error.message}`);

  const { data } = admin.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
