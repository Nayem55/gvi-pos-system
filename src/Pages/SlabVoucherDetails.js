import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Link } from "react-router-dom";
import { uploadSlabPhoto } from "../utils/uploadSlabPhoto";

const apiUrl = "http://175.29.181.245:2001";
const photoFields = [
  { field: "shop_image", label: "Shop photo" },
  { field: "product_image", label: "Product photo" },
];

function getPhotoToken(userId) {
  try {
    const session = JSON.parse(localStorage.getItem("slab-photo-session"));
    return session?.userId === userId ? session?.token : null;
  } catch {
    return null;
  }
}

const getPhotoUrl = (value) => {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

function VoucherCard({ voucher, savePhoto }) {
  const [savingField, setSavingField] = useState(null);
  const [photoMessage, setPhotoMessage] = useState("");
  const photos = photoFields.map(({ field, label }) => ({
    field, label, url: getPhotoUrl(voucher[field]),
  })).filter(({ url }) => savePhoto || url);
  const products = Array.isArray(voucher.products)
    ? voucher.products
    : voucher.product_name
      ? [{ product_name: voucher.product_name, quantity: voucher.quantity }]
      : [];

  const handlePhotoChange = async (field, label, file) => {
    if (savingField) return;
    setSavingField(field);
    setPhotoMessage("");
    try {
      await savePhoto(voucher._id, field, file);
      setPhotoMessage(file ? `${label} saved.` : `${label} removed.`);
    } catch (error) {
      setPhotoMessage(error.response?.data?.error?.message || error.message);
    } finally {
      setSavingField(null);
    }
  };

  const handlePhotoUpload = (event, field, label) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) handlePhotoChange(field, label, file);
  };

  const handlePhotoRemoval = (field, label) => {
    if (window.confirm(`Remove the ${label.toLowerCase()} from this voucher?`)) {
      handlePhotoChange(field, label, null);
    }
  };

  return (
    <article className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{voucher.shop_name || "Slab voucher"}</h2>
          <p className="mt-1 text-sm text-gray-600">Sale date {voucher.sale_date || "unavailable"}</p>
        </div>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
          {voucher.purchase_quantity ?? voucher.quantity ?? "—"} units
        </span>
      </div>
      <div className="grid gap-6 p-5 lg:grid-cols-2">
        <div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Owner", voucher.owner_name],
              ["Shop category", voucher.shop_category],
              ["Dealer outlet", voucher.outlet],
              ["Shop address", voucher.shop_address],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-gray-500">{label}</dt>
                <dd className="break-words font-medium text-gray-900">{value || "—"}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mb-2 mt-5 text-sm font-semibold text-gray-900">Products</h3>
          {products.length ? (
            <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 text-sm">
              {products.map((product, index) => (
                <li key={index} className="flex justify-between gap-4 px-3 py-2">
                  <span>{product.product_name || "Unnamed product"}</span>
                  <span className="font-medium tabular-nums">{product.quantity ?? "—"}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-gray-600">No products recorded.</p>}
        </div>
        <div>
          <h3 className="mb-2 text-sm font-semibold text-gray-900">Voucher photos</h3>
          {photos.length ? (
            <div className="grid grid-cols-2 gap-3">
              {photos.map(({ field, label, url }) => (
                <div key={field} className="min-w-0 space-y-2">
                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block overflow-hidden rounded-lg border border-gray-200 text-blue-700 hover:border-blue-500"
                    >
                      <img src={url} alt={label} loading="lazy" className="h-36 w-full bg-gray-50 object-contain" />
                      <span className="block px-3 py-2 text-sm font-medium">Open {label.toLowerCase()}</span>
                    </a>
                  ) : <p className="text-sm text-gray-600">No {label.toLowerCase()} attached.</p>}
                  {savePhoto && (
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-800">
                        {savingField === field ? "Saving…" : `${url ? "Replace" : "Add"} ${label.toLowerCase()}`}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={Boolean(savingField)}
                          onChange={(event) => handlePhotoUpload(event, field, label)}
                          className="mt-1 block w-full text-xs"
                        />
                      </label>
                      {url && (
                        <button
                          type="button"
                          disabled={Boolean(savingField)}
                          onClick={() => handlePhotoRemoval(field, label)}
                          className="rounded-md border border-red-200 px-2.5 py-1 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          Remove {label.toLowerCase()}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-gray-600">No photos attached to this voucher.</p>}
          {savePhoto && <p role="status" className="mt-2 text-sm text-gray-700">{photoMessage}</p>}
        </div>
      </div>
    </article>
  );
}

export default function SlabVoucherDetails({ ownerNumber, salesOfficerId, isJdot = false, onClose }) {
  const dialogRef = useRef(null);
  const [vouchers, setVouchers] = useState([]);
  const [status, setStatus] = useState("loading");
  const [request, setRequest] = useState(0);
  const isOwnVouchers = Boolean(salesOfficerId);
  const token = isOwnVouchers ? getPhotoToken(salesOfficerId) : null;
  const ownVouchersPath = isJdot ? "my-jdot-slab-vouchers" : "my-slab-vouchers";
  const customerPath = isJdot ? "jdot-customer-transactions" : "customer-transactions";
  const listPath = isOwnVouchers ? ownVouchersPath : customerPath;

  const savePhoto = async (voucherId, field, file) => {
    const url = file ? await uploadSlabPhoto(file) : null;
    const response = await fetch(`${apiUrl}/${ownVouchersPath}/${encodeURIComponent(voucherId)}/photos`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ [field]: url }),
    });
    const data = await response.json();
    if (response.status === 401) setStatus("sign-in");
    if (!response.ok) throw new Error(data.message || (file ? "Could not save the photo." : "Could not remove the photo."));
    setVouchers((current) => current.map((voucher) =>
      voucher._id === voucherId ? { ...voucher, [field]: data[field] } : voucher
    ));
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    const trigger = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (trigger instanceof HTMLElement && trigger.isConnected) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");

    async function loadVouchers() {
      try {
        const params = new URLSearchParams();
        if (ownerNumber) params.set("owner_number", ownerNumber);
        const response = await fetch(`${apiUrl}/${listPath}?${params}`, {
          signal: controller.signal,
          headers: isOwnVouchers && token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        if (isOwnVouchers && response.status === 404) {
          if (!controller.signal.aborted) setStatus("unavailable");
          return;
        }
        if (isOwnVouchers && response.status === 401) {
          if (!controller.signal.aborted) setStatus("sign-in");
          return;
        }
        if (!response.ok) throw new Error("Could not load vouchers");
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error("Invalid voucher response");
        if (controller.signal.aborted) return;
        data.sort((a, b) => String(b.sale_date ?? "").localeCompare(String(a.sale_date ?? "")));
        setVouchers(data);
        setStatus("ready");
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }

    loadVouchers();
    return () => controller.abort();
  }, [isOwnVouchers, listPath, ownerNumber, request, token]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="slab-voucher-details-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden bg-slate-50 p-0"
    >
      <div className="flex h-full flex-col">
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-200 bg-white px-4 py-4 md:px-8">
          <div>
            <h2 id="slab-voucher-details-title" className="text-xl font-bold text-gray-900">
              {isOwnVouchers
                ? (isJdot ? "My Submitted Jdot Vouchers" : "My Submitted Vouchers")
                : (isJdot ? "Jdot Slab Voucher Details" : "Slab Voucher Details")}
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              {ownerNumber && `Owner number ${ownerNumber}`}
              {status === "ready" && `${ownerNumber ? " · " : ""}${vouchers.length} ${vouchers.length === 1 ? "voucher" : "vouchers"}`}
            </p>
            {isOwnVouchers && <p className="mt-1 text-sm text-gray-600">Photos are saved as soon as the upload finishes.</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            <X size={18} aria-hidden="true" /> Close
          </button>
        </header>
        <div role="region" aria-label="Voucher list" tabIndex={0} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 md:p-8">
          {status === "loading" && <p role="status">Loading vouchers…</p>}
          {status === "sign-in" && (
            <p role="status" className="rounded-lg border bg-white p-5 text-gray-700">
              Your current session needs to be renewed to edit voucher photos.{" "}
              <Link
                to="/login"
                state={{ voucherPhotoReport: isJdot ? "/jdot-slab-report" : "/slab-report", ownerNumber }}
                className="font-medium text-blue-700 underline"
              >
                Sign in and return here
              </Link>
            </p>
          )}
          {status === "unavailable" && (
            <p role="status" className="rounded-lg border bg-white p-5 text-gray-700">
              Voucher photo editing isn’t available on this server yet.
            </p>
          )}
          {status === "error" && (
            <div className="rounded-lg border border-red-200 bg-white p-4">
              <p role="alert" className="text-red-700">Could not load vouchers. Please try again.</p>
              <button type="button" onClick={() => setRequest(value => value + 1)} className="mt-2 font-medium text-blue-700 hover:underline">
                Retry
              </button>
            </div>
          )}
          {status === "ready" && (
            vouchers.length ? (
              <div className="space-y-4">
                {vouchers.map((voucher, index) => (
                  <VoucherCard key={voucher._id || index} voucher={voucher} savePhoto={isOwnVouchers ? savePhoto : undefined} />
                ))}
              </div>
            ) : <p className="rounded-lg border bg-white p-5 text-gray-600">No submitted vouchers found.</p>
          )}
        </div>
      </div>
    </dialog>
  );
}
