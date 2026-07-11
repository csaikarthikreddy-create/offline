import { faceSeed } from "@/lib/faces";
import FaceStamp from "./FaceStamp";
import Polaroid from "./Polaroid";

/** A person's face in the crowd or on a card: polaroid selfie if earned,
 *  otherwise the deterministic happy doodle (never blank). */
export default function UserAvatar({
  userId,
  hasAvatar,
  label,
  soft = false,
  checkedIn = false,
  caption = "",
  size = 30,
}: {
  userId: string;
  hasAvatar: boolean;
  label: string;
  soft?: boolean;
  checkedIn?: boolean;
  caption?: string;
  size?: number;
}) {
  if (hasAvatar) {
    const polaroidSize = size <= 28 ? "xs" : size <= 40 ? "sm" : "md";
    return (
      <Polaroid
        src={`/api/avatar/${userId}`}
        caption={caption || label.replace(/^@/, "")}
        size={polaroidSize}
        alt={label}
        flat
      />
    );
  }

  return (
    <FaceStamp
      guestNumber={faceSeed(userId)}
      soft={soft}
      checkedIn={checkedIn}
      label={label}
      size={size}
    />
  );
}
