import { useState } from "react";
import DefaultAvatarSvg from "./DefaultAvatarSvg";

function AvatarSelector({ avatars = [], selectedAvatarId, onSelect }) {
  const [failedAvatarIds, setFailedAvatarIds] = useState(new Set());

  return (
    <div className="dressing-room__avatar-selector">
      {avatars.map((avatar) => (
        <button
          key={avatar.id}
          type="button"
          className={`dressing-room__avatar-choice ${selectedAvatarId === avatar.id ? "is-active" : ""}`.trim()}
          onClick={() => onSelect?.(avatar.id)}
        >
          {avatar.image && !failedAvatarIds.has(avatar.id) ? (
            <img
              src={avatar.image}
              alt={avatar.label}
              onError={() => {
                console.warn("[DressingRoom] Avatar selector image failed to load:", avatar.image);
                setFailedAvatarIds((prev) => new Set([...prev, avatar.id]));
              }}
            />
          ) : (
            <DefaultAvatarSvg className="dressing-room__avatar-thumb" />
          )}
          <span>{avatar.label}</span>
        </button>
      ))}
    </div>
  );
}

export default AvatarSelector;
