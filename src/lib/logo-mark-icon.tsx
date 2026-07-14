/** Signal bars + pink strike — shared by app/icon and app/apple-icon. */

export function LogoMarkIcon({ scale = 1 }: { scale?: number }) {
  const s = scale;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        position: "relative",
        width: 24 * s,
        height: 22 * s,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: 3 * s,
          height: 20 * s,
        }}
      >
        <div
          style={{ width: 4 * s, height: 8 * s, background: "#0a0a0a" }}
        />
        <div
          style={{ width: 4 * s, height: 13 * s, background: "#0a0a0a" }}
        />
        <div
          style={{
            width: 4 * s,
            height: 20 * s,
            border: `${Math.max(1, 1.5 * s)}px solid #0a0a0a`,
            boxSizing: "border-box",
          }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          width: 28 * s,
          height: Math.max(2, 2.5 * s),
          background: "#ff2d92",
          transform: "rotate(-45deg)",
          top: 7 * s,
          left: -2 * s,
        }}
      />
    </div>
  );
}
