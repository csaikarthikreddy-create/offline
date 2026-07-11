"use client";

import { useEffect, useRef, useState } from "react";

/** The one tactile moment: scratch the foil, reveal the address.
 *  Canvas overlay erased with destination-out; auto-clears past 45%. */
export default function ScratchCard({
  fetchAddress,
}: {
  fetchAddress: () => Promise<string | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [cleared, setCleared] = useState(false);
  const scratching = useRef(false);
  const started = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#fafafa";
    ctx.font = "700 13px var(--font-mono), monospace";
    ctx.textAlign = "center";
    ctx.fillText("scratch for the address", width / 2, height / 2 + 4);
  }, []);

  const clearedRatio = () => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    for (let i = 3; i < data.length; i += 4 * 16) if (data[i] === 0) transparent++;
    return transparent / (data.length / (4 * 16));
  };

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || cleared) return;
    if (!started.current) {
      started.current = true;
      fetchAddress().then(setAddress);
    }
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d")!;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(clientX - rect.left, clientY - rect.top, 22, 0, Math.PI * 2);
    ctx.fill();
    if (clearedRatio() > 0.45) setCleared(true);
  };

  return (
    <div className="relative h-20 w-full select-none border-2 border-ink">
      <div className="absolute inset-0 flex items-center justify-center bg-paper px-3 text-center">
        <span className="font-mono text-sm">
          {address ?? "…"}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none"
        style={{ opacity: cleared ? 0 : 1, transition: "opacity 400ms ease-out" }}
        onPointerDown={(e) => {
          scratching.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          scratchAt(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => scratching.current && scratchAt(e.clientX, e.clientY)}
        onPointerUp={() => (scratching.current = false)}
        aria-label="scratch to reveal the address"
      />
    </div>
  );
}
