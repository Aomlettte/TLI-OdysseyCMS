"use client";

import { useRef, useState } from "react";

/**
 * DS file_upload, size compact (TLI Component Library 16567:87690): a dashed
 * dropzone holding a primary button S "เลือกไฟล์" with the UploadSimple icon
 * and a line saying what it takes. Click the button or drop files on the zone;
 * the zone switches to the drag_over colours while something is over it.
 */
export function FileUpload({
  onFiles,
  description = "หรือลากไฟล์มาวางตรงนี้ · รูป, วิดีโอ MP4/WebM, PDF",
  accept = "image/*,video/mp4,video/webm,application/pdf",
}: {
  onFiles: (files: FileList | null) => void | Promise<void>;
  description?: string;
  accept?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div
      className={`file-upload${over ? " drag-over" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        event.stopPropagation();
        setOver(false);
        void onFiles(event.dataTransfer.files);
      }}
    >
      <input
        ref={input}
        type="file"
        multiple
        accept={accept}
        hidden
        onChange={(event) => {
          void onFiles(event.target.files);
          // Reset, so picking the same file twice still fires a change.
          event.target.value = "";
        }}
      />
      <button type="button" className="primary file-upload-btn" onClick={() => input.current?.click()}>
        <span className="file-upload-icon" aria-hidden />
        เลือกไฟล์
      </button>
      <span className="file-upload-desc">{description}</span>
    </div>
  );
}
