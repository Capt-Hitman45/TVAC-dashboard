import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";

const InfoTooltip = ({ text }) => {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const iconRef = useRef(null);

  useEffect(() => {
    if (visible && iconRef.current) {
      const rect = iconRef.current.getBoundingClientRect();

      setCoords({
        top: rect.top,
        left: rect.left + rect.width / 2
      });
    }
  }, [visible]); // 🔥 recalculate when visible

  return (
    <>
      <span
        ref={iconRef}
        className="cursor-pointer text-cyan-400 font-bold ml-2 select-none"
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
      >
        ⓘ
      </span>

      {createPortal(
        <div
          className={`fixed z-[999999]
          transition-opacity transition-transform
          duration-800 ease-in-out
          ${visible
              ? "opacity-100 translate-y-0 scale-100"
              : "opacity-0 translate-y-3 scale-95 pointer-events-none"
            }`}
          style={{
            top: coords.top,
            left: coords.left,
            transform: visible
              ? "translate(-50%, calc(-100% - 12px))"
              : "translate(-50%, calc(-100% - 12px))"
          }}
        >
          <div
            className="max-w-sm px-5 py-4 text-sm text-white font-semibold
            bg-gray-900 border border-gray-400
            rounded-xl shadow-[0_0_25px_rgba(34,211,238,0.3)]
            backdrop-blur-md"
          >
            {text}
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default InfoTooltip;
