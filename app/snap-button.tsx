"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "./icons";
import { shrinkPhotoInput } from "./shrink-photo";

/**
 * "Snap photo" button: opens the rear camera on phones (a file picker on desktops), shrinks the photo and
 * hands it to `onPhoto`, which puts it in the form's real file field with `putFiles`. Its own input has no
 * name, so it is never submitted.
 */
export function SnapButton({ onPhoto, label, disabled, onBusy }: {
  onPhoto: (files: FileList) => void;
  label: string;
  disabled?: boolean;
  onBusy: (busy: boolean) => void;
}) {
  const cameraRef = useRef<HTMLInputElement>(null);

  async function onSnap(e: React.ChangeEvent<HTMLInputElement>) {
    const cam = e.currentTarget;
    if (!cam.files?.length) return;
    onBusy(true);
    await shrinkPhotoInput(cam);
    // Copy into a fresh list: sharing cam.files would be emptied by the reset below.
    const dt = new DataTransfer();
    for (const f of cam.files) dt.items.add(f);
    onPhoto(dt.files);
    cam.value = "";
    onBusy(false);
  }

  return (
    <>
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden onChange={onSnap} />
      <Button type="button" variant="outline" className="mb-2 w-full" onClick={() => cameraRef.current?.click()} disabled={disabled}>
        <Icon name="camera" /> {label}
      </Button>
    </>
  );
}

/** Put snapped files into a file input. Non-bubbling change: FileField shows the name without re-running its onChange. */
export function putFiles(input: HTMLInputElement | null, files: FileList) {
  if (!input) return;
  input.files = files;
  input.dispatchEvent(new Event("change"));
}
