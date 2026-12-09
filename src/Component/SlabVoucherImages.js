import { useId } from "react";
import toast from "react-hot-toast";
import { uploadSlabPhoto } from "../utils/uploadSlabPhoto";

export default function SlabVoucherImages({
  imageUrl,
  setImageUrl,
  imageUrl1,
  setImageUrl1,
  isUploadingImage,
  setIsUploadingImage,
  isSubmitting,
}) {
  const fieldId = useId();
  const uploadImage = async (e, setUploadedImageUrl) => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = "";
    if (!file || isUploadingImage || isSubmitting) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    try {
      setIsUploadingImage(true);
      toast.loading("Processing image...", { id: "image-upload" });
      const url = await uploadSlabPhoto(file, (progressEvent) => {
        const message = progressEvent.total
          ? `Uploading: ${Math.round((progressEvent.loaded * 100) / progressEvent.total)}%`
          : "Uploading image...";
        toast.loading(message, { id: "image-upload" });
      });

      toast.success("Image uploaded successfully", { id: "image-upload" });
      setUploadedImageUrl(url);
    } catch (err) {
      console.error(err);
      const cloudinaryMessage = err.response?.data?.error?.message;
      toast.error(cloudinaryMessage || err.message || "Image upload failed", {
        id: "image-upload",
      });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleShopImageUpload = (e) => uploadImage(e, setImageUrl);
  const handleProductImageUpload = (e) => uploadImage(e, setImageUrl1);

  return (
    <div className="rounded-md bg-white p-3 shadow-md">
      <div className="mb-3">
        <h2 className="font-bold text-gray-800">Voucher Images</h2>
        <p className="text-xs text-gray-500">Upload at least one photo to submit. You can attach a shop photo, a product photo, or both.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[
          { label: "Shop Image", url: imageUrl, onChange: handleShopImageUpload, setUrl: setImageUrl },
          { label: "Product Image", url: imageUrl1, onChange: handleProductImageUpload, setUrl: setImageUrl1 },
        ].map((image, index) => (
          <div key={image.label} className="rounded-md border border-gray-200 p-3">
            <label htmlFor={fieldId + index} className="mb-2 block text-sm font-medium text-gray-700">
              {image.label} <span className="font-normal text-gray-400">({index + 1}/2)</span>
            </label>
            {image.url && (
              <div className="mb-2 flex items-start gap-2">
                <img
                  src={image.url}
                  alt={image.label}
                  className="h-20 w-20 rounded border object-cover"
                />
                <button
                  type="button"
                  onClick={() => image.setUrl("")}
                  disabled={isUploadingImage || isSubmitting}
                  className="text-xs font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            )}
            <input
              id={fieldId + index}
              type="file"
              accept="image/*"
              onChange={image.onChange}
              disabled={isUploadingImage || isSubmitting}
              className="block w-full text-xs text-gray-600 file:mr-2 file:rounded file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-medium file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
