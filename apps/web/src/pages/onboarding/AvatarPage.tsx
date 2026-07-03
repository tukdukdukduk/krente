import type { AuthSession } from "@centralee/shared";
import { FormEvent, useRef, useState, useCallback } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import Cropper from "react-easy-crop";
import imageCompression from "browser-image-compression";
import { AuthLayout } from "../../components/AuthLayout";
import { useAuth } from "../../auth/AuthProvider";
import { apiGet, apiPost } from "../../lib/apiClient";
import { firebaseAuth } from "../../lib/firebase";

import { shouldRedirectOnboarding } from "../../routes/onboardingOrder";

export function AvatarPage() {
  const navigate = useNavigate();
  const { refreshSession, session } = useAuth();

  if (session && shouldRedirectOnboarding("/onboarding/avatar", session.nextRoute)) {
    return <Navigate to={session.nextRoute!} replace />;
  }
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  
  // Crop state
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<{width: number; height: number; x: number; y: number} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onCropComplete = useCallback((_croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.addEventListener("load", () => setImageSrc(reader.result?.toString() || null));
      reader.readAsDataURL(file);
    }
  }

  // Create cropped image blob from canvas
  async function getCroppedImg(imageSrc: string, pixelCrop: {width: number; height: number; x: number; y: number}): Promise<Blob> {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.addEventListener("load", () => resolve(img));
      img.addEventListener("error", (error) => reject(error));
      img.src = imageSrc;
    });

    const canvas = document.createElement("canvas");
    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      throw new Error("No 2d context");
    }

    ctx.drawImage(
      image,
      pixelCrop.x,
      pixelCrop.y,
      pixelCrop.width,
      pixelCrop.height,
      0,
      0,
      pixelCrop.width,
      pixelCrop.height
    );

    return new Promise((resolve, reject) => {
      canvas.toBlob((file) => {
        if (file) resolve(file);
        else reject(new Error("Canvas toBlob failed"));
      }, "image/jpeg", 1);
    });
  }

  async function complete(avatarUrl?: string) {
    const currentToken = await firebaseAuth.currentUser?.getIdToken();
    if (!currentToken) return;

    setIsSubmitting(true);
    setError("");

    try {
      const finalAvatar = avatarUrl || session?.profile?.avatarUrl || firebaseAuth.currentUser?.photoURL || undefined;
      const sessionRes = await apiPost<AuthSession>("/v1/auth/onboarding/complete", { avatarUrl: finalAvatar }, currentToken);
      await refreshSession(true);
      navigate(sessionRes.nextRoute, { replace: true });
    } catch (e) {
      setIsSubmitting(false);
      setError(e instanceof Error ? e.message : "Failed to complete onboarding.");
    }
  }

  async function handleCropSave() {
    if (!imageSrc || !croppedAreaPixels) return;
    setIsSubmitting(true);
    
    try {
      // 1. Crop Image via Canvas
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);

      // 2. Compress Image (< 500kb)
      const compressedFile = await imageCompression(new File([croppedBlob], "avatar.jpg", { type: "image/jpeg" }), {
        maxSizeMB: 0.5,
        maxWidthOrHeight: 800,
        useWebWorker: true
      });

      // 3. Get ImageKit Signature from backend
      const currentToken = await firebaseAuth.currentUser?.getIdToken();
      if (!currentToken) return;
      
      const authData = await apiGet<{token: string, expire: number, signature: string}>("/v1/auth/imagekit-auth", currentToken);

      // 4. Upload to ImageKit
      const formData = new FormData();
      formData.append("file", compressedFile);
      formData.append("publicKey", "public_gpe47GZnKTuqDj4ngDUSQtE5AfI=");
      formData.append("signature", authData.signature);
      formData.append("expire", authData.expire.toString());
      formData.append("token", authData.token);
      formData.append("fileName", `avatar_${session?.user?.uid || "user"}.jpg`);
      formData.append("folder", "/avatars");

      const uploadRes = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
        method: "POST",
        body: formData
      });

      if (!uploadRes.ok) {
        throw new Error("Failed to upload image.");
      }

      const uploadData = await uploadRes.json();
      
      // 5. Complete Onboarding with new avatarUrl
      await complete(uploadData.url);
      
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "An error occurred while saving the image.");
      setIsSubmitting(false);
      setImageSrc(null); // Close cropper
    }
  }

  return (
    <AuthLayout 
      heroImage="/emails/welcome-hero.png" 
      quote={<>Put a face to the name.<br/>Make it yours.</>}
      onBack={() => navigate("/onboarding/username")}
    >
      <div className="w-full space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-2">Step 4 of 4</p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Upload a profile picture</h1>
        </div>

        <div className="flex flex-col items-center justify-center pt-8 pb-4">
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
          />
          <button 
            type="button" 
            onClick={() => fileInputRef.current?.click()}
            className="group relative flex h-32 w-32 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-neutral-300 bg-neutral-50 transition-colors hover:border-accent hover:bg-accent/5"
          >
            <div className="absolute inset-0 bg-black/40 opacity-0 transition-opacity group-hover:opacity-100 flex items-center justify-center z-10">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path><path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
            </div>
            {session?.profile?.avatarUrl || firebaseAuth.currentUser?.photoURL ? (
              <img src={session?.profile?.avatarUrl || firebaseAuth.currentUser?.photoURL || ""} alt="Avatar" className="h-full w-full object-cover" />
            ) : (
              <svg className="h-8 w-8 text-neutral-400 group-hover:text-accent transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            )}
          </button>
          <p className="mt-4 text-sm text-neutral-500">Square images work best.</p>
        </div>

        <button 
          className="flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-70 disabled:cursor-not-allowed" 
          type="button"
          onClick={() => complete()}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <svg className="h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" fill="currentColor" />
              </svg>
              {session?.profile?.avatarUrl || firebaseAuth.currentUser?.photoURL ? "Continuing..." : "Skipping..."}
            </>
          ) : (session?.profile?.avatarUrl || firebaseAuth.currentUser?.photoURL) ? "Continue →" : "Skip for now"}
        </button>
        {error ? <p className="text-sm text-neutral-600 text-center">{error}</p> : null}

        {/* Cropper Modal */}
        {imageSrc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4">
            <div className="relative flex h-full max-h-[600px] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-paper">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h3 className="font-semibold">Crop your picture</h3>
                <button 
                  type="button" 
                  onClick={() => setImageSrc(null)}
                  className="text-neutral-500 hover:text-ink transition-colors"
                >
                  Cancel
                </button>
              </div>
              <div className="relative flex-1 bg-black">
                <Cropper
                  image={imageSrc}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  onCropChange={setCrop}
                  onCropComplete={onCropComplete}
                  onZoomChange={setZoom}
                  cropShape="round"
                  showGrid={false}
                />
              </div>
              <div className="p-5 flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-neutral-500">Zoom</span>
                  <input
                    type="range"
                    value={zoom}
                    min={1}
                    max={3}
                    step={0.1}
                    aria-labelledby="Zoom"
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full accent-accent"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCropSave}
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? "Uploading..." : "Save Picture"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}
