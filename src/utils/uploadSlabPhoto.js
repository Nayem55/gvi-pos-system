import axios from "axios";

const compressImage = (file, maxWidth, maxHeight, quality) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not process the selected image"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("Could not compress the selected image"));
              return;
            }
            resolve(
              new File([blob], file.name, {
                type: "image/jpeg",
                lastModified: Date.now(),
              })
            );
          },
          "image/jpeg",
          quality
        );
      };
      img.onerror = () => reject(new Error("Could not read the selected image"));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error("Could not read the selected file"));
    reader.readAsDataURL(file);
  });
};

export async function uploadSlabPhoto(file, onUploadProgress) {
  if (!file.type.startsWith("image/")) throw new Error("Please select an image file");
  const compressedFile = await compressImage(file, 250, 250, 0.7);
  const formData = new FormData();
  formData.append("file", compressedFile);
  formData.append("upload_preset", "Warehouse");

  const response = await axios.post(
    "https://api.cloudinary.com/v1_1/dodxop7lz/image/upload",
    formData,
    { onUploadProgress },
  );
  if (!response.data?.secure_url) {
    throw new Error("Cloudinary did not return an image URL");
  }
  return response.data.secure_url;
}
