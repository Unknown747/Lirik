import { requestUploadUrl } from "@workspace/api-client-react";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_BYTES = 5 * 1024 * 1024;

export async function uploadCoverFile(file: File): Promise<string> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Format gambar tidak didukung. Gunakan JPG, PNG, WEBP, atau GIF.");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("Ukuran gambar melebihi 5 MB.");
  }

  const { uploadURL, objectPath } = await requestUploadUrl({
    name: file.name,
    size: file.size,
    contentType: file.type,
  });

  const putRes = await fetch(uploadURL, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });

  if (!putRes.ok) {
    throw new Error(`Gagal mengunggah gambar (${putRes.status})`);
  }

  return `/api/storage${objectPath}`;
}
