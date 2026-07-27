import type { AuthSession } from "@centralee/shared";
import { useCallback, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import imageCompression from "browser-image-compression";
import Cropper from "react-easy-crop";
import { Image as ImageIcon } from "lucide-react";
import { useAuth } from "../../auth/AuthProvider";
import {
  AuthLayout,
  AuthSpinner,
  authPrimaryActionClassName,
  authStateTransitionClassName
} from "../../components/AuthLayout";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import { apiGet, apiPost } from "../../lib/apiClient";
import { firebaseAuth } from "../../lib/firebase";
import { shouldRedirectOnboarding } from "../../routes/onboardingOrder";

type CropArea = {
  width: number;
  height: number;
  x: number;
  y: number;
};

export function AvatarPage() {
  const navigate = useNavigate();
  const { refreshSession, session } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<CropArea | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const redirectTo = session && shouldRedirectOnboarding("/onboarding/avatar", session.nextRoute)
    ? session.nextRoute
    : null;

  const onCropComplete = useCallback((_croppedArea: CropArea, nextCroppedAreaPixels: CropArea) => {
    setCroppedAreaPixels(nextCroppedAreaPixels);
  }, []);

  if (redirectTo) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setImageSrc(reader.result?.toString() || null);
    });
    reader.readAsDataURL(file);
  }

  async function getCroppedImg(source: string, pixelCrop: CropArea): Promise<Blob> {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.addEventListener("load", () => resolve(element));
      element.addEventListener("error", (loadError) => reject(loadError));
      element.src = source;
    });

    const canvas = document.createElement("canvas");
    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image editor is unavailable in this browser.");

    context.drawImage(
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
        else reject(new Error("Could not prepare that image."));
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
      const nextSession = await apiPost<AuthSession>("/v1/auth/onboarding/complete", { avatarUrl: finalAvatar }, currentToken);
      await refreshSession(true);
      navigate(nextSession.nextRoute, { replace: true });
    } catch (requestError) {
      setIsSubmitting(false);
      setError(requestError instanceof Error ? requestError.message : "Failed to complete onboarding.");
    }
  }

  async function handleCropSave() {
    if (!imageSrc || !croppedAreaPixels) return;
    setIsSubmitting(true);
    setError("");

    try {
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);
      const compressedFile = await imageCompression(new File([croppedBlob], "avatar.jpg", { type: "image/jpeg" }), {
        maxSizeMB: 0.5,
        maxWidthOrHeight: 800,
        useWebWorker: true
      });

      const currentToken = await firebaseAuth.currentUser?.getIdToken();
      if (!currentToken) throw new Error("Your secure session expired. Please sign in again.");

      const authData = await apiGet<{ token: string; expire: number; signature: string }>("/v1/auth/imagekit-auth", currentToken);
      const formData = new FormData();
      formData.append("file", compressedFile);
      formData.append("publicKey", "public_gpe47GZnKTuqDj4ngDUSQtE5AfI=");
      formData.append("signature", authData.signature);
      formData.append("expire", authData.expire.toString());
      formData.append("token", authData.token);
      formData.append("fileName", `avatar_${session?.user?.uid || "user"}.jpg`);
      formData.append("folder", "/avatars");

      const uploadResponse = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
        method: "POST",
        body: formData
      });
      if (!uploadResponse.ok) throw new Error("Failed to upload image.");

      const uploadData = await uploadResponse.json();
      await complete(uploadData.url);
    } catch (requestError) {
      console.error(requestError);
      setError(requestError instanceof Error ? requestError.message : "An error occurred while saving the image.");
      setIsSubmitting(false);
      setImageSrc(null);
    }
  }

  const currentAvatar = session?.profile?.avatarUrl || firebaseAuth.currentUser?.photoURL || "";

  return (
    <AuthLayout
      heroImage="/emails/welcome-hero.png"
      onBack={() => navigate("/onboarding/username")}
      progress={{ current: 4, total: 4 }}
      quote={<>Put a face to the name.<br />Your workspace is ready after this.</>}
    >
      <section className={`${authStateTransitionClassName} w-full`}>
        <h1 className="text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em]">Add a profile picture</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">Clients will see this beside your workspace identity. You can also skip it and add one later.</p>

        <div className="mt-7 flex flex-col items-center rounded-xl bg-muted/45 px-5 py-7 text-center">
          <input
            accept="image/*"
            className="sr-only"
            id="avatar-file"
            onChange={handleFileChange}
            ref={fileInputRef}
            type="file"
          />
          <button
            aria-describedby="avatar-help"
            aria-haspopup="dialog"
            aria-label={currentAvatar ? "Change profile picture" : "Choose a profile picture"}
            className="group relative grid size-32 place-items-center overflow-hidden rounded-full border border-border bg-card text-muted-foreground transition-[border-color,transform] duration-200 hover:-translate-y-px hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/25 motion-reduce:transform-none motion-reduce:transition-none"
            onClick={() => fileInputRef.current?.click()}
            type="button"
          >
            {currentAvatar ? (
              <img alt="Your current profile" className="h-full w-full object-cover" src={currentAvatar} />
            ) : (
              <ImageIcon aria-hidden="true" className="h-8 w-8" strokeWidth={1.8} />
            )}
            <span className="absolute inset-x-0 bottom-0 bg-foreground/85 px-2 py-2 text-xs font-semibold text-background opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none">
              {currentAvatar ? "Change" : "Choose image"}
            </span>
          </button>
          <p className="mt-4 text-xs leading-5 text-muted-foreground" id="avatar-help">Use a square JPG or PNG. You can crop it before upload.</p>
        </div>

        <button className={`${authPrimaryActionClassName} mt-5`} disabled={isSubmitting} onClick={() => complete()} type="button">
          {isSubmitting ? <AuthSpinner /> : null}
          {isSubmitting ? (currentAvatar ? "Continuing…" : "Skipping…") : (currentAvatar ? "Continue" : "Skip for now")}
        </button>

        {error ? (
          <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive" role="alert" aria-live="assertive">{error}</p>
        ) : null}

        <Dialog open={Boolean(imageSrc)} onOpenChange={(open) => {
          if (!open && !isSubmitting) setImageSrc(null);
        }}>
          <DialogContent className="max-w-[calc(100%-1rem)] gap-0 overflow-hidden rounded-[14px] bg-card p-0 sm:max-w-2xl" showCloseButton={!isSubmitting}>
            <DialogHeader className="border-b border-border px-5 py-4 pr-14">
              <DialogTitle className="text-lg font-semibold tracking-[-0.02em]">Crop your picture</DialogTitle>
              <DialogDescription>Move and zoom until your face sits comfortably inside the frame.</DialogDescription>
            </DialogHeader>
            <div className="relative h-[min(52dvh,420px)] bg-foreground">
              {imageSrc ? (
                <Cropper
                  aspect={1}
                  crop={crop}
                  cropShape="round"
                  image={imageSrc}
                  onCropChange={setCrop}
                  onCropComplete={onCropComplete}
                  onZoomChange={setZoom}
                  showGrid={false}
                  zoom={zoom}
                />
              ) : null}
            </div>
            <div className="space-y-4 border-t border-border bg-card p-5">
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-foreground">
                  <label htmlFor="avatar-zoom">Zoom</label>
                  <span className="tabular-nums text-muted-foreground">{zoom.toFixed(1)}×</span>
                </div>
                <input
                  className="h-11 w-full cursor-pointer accent-primary"
                  id="avatar-zoom"
                  max={3}
                  min={1}
                  onChange={(event) => setZoom(Number(event.target.value))}
                  step={0.1}
                  type="range"
                  value={zoom}
                />
              </div>
              <button className={authPrimaryActionClassName} disabled={isSubmitting} onClick={handleCropSave} type="button">
                {isSubmitting ? <AuthSpinner /> : null}
                {isSubmitting ? "Uploading…" : "Save picture"}
              </button>
            </div>
          </DialogContent>
        </Dialog>
      </section>
    </AuthLayout>
  );
}
