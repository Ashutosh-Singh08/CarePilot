"use client";

import React from "react";

const FLIGHT_PATH =
  "M 105 295 C 135 255, 175 190, 165 145 C 155 100, 82 102, 76 155 C 70 208, 128 220, 178 202 C 228 184, 265 145, 285 95";

interface LoadingScreenProps {
  message?: string;
}

export function LoadingScreen({
  message = "Navigating your care journey...",
}: LoadingScreenProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden select-none"
      style={{ backgroundColor: "#F5EFE6" }}
      role="status"
      aria-live="polite"
      aria-label="Loading CarePilot"
    >
      {/* Subtle warm radial glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(255, 250, 242, 0.7) 0%, rgba(245, 239, 230, 0) 65%)",
        }}
      />

      <div className="relative flex flex-col items-center">
        {/* Flight path + Aeroplane stage */}
        <div className="relative h-[320px] w-[360px] scale-90 sm:scale-100">
          <svg
            viewBox="0 0 360 320"
            className="h-full w-full overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <mask id="carepilot-trail-mask">
                <path
                  d={FLIGHT_PATH}
                  pathLength={1000}
                  stroke="#ffffff"
                  strokeWidth={16}
                  strokeLinecap="round"
                  strokeDasharray={1000}
                  className="carepilot-trail-reveal"
                />
              </mask>
            </defs>

            {/* Faint guide dots */}
            <path
              d={FLIGHT_PATH}
              stroke="#C9B39B"
              strokeOpacity={0.35}
              strokeWidth={5}
              strokeLinecap="round"
              strokeDasharray="0.1 14"
            />

            {/* Animated brown dotted trail */}
            <path
              d={FLIGHT_PATH}
              stroke="#6B4423"
              strokeWidth={5.5}
              strokeLinecap="round"
              strokeDasharray="0.1 14"
              mask="url(#carepilot-trail-mask)"
            />
          </svg>

          {/* Flying brown aeroplane following the exact SVG path */}
          <div
            className="carepilot-plane pointer-events-none absolute left-0 top-0"
            style={{
              offsetPath: `path("${FLIGHT_PATH}")`,
              offsetRotate: "auto",
            }}
            aria-hidden="true"
          >
            <svg
              width="42"
              height="42"
              viewBox="0 0 48 48"
              fill="none"
              className="-translate-x-1/2 -translate-y-1/2 drop-shadow-sm"
            >
              {/* Aeroplane pointing right (+X) so offset-rotate: auto aligns nose with flight */}
              <path
                d="M44 24c0 1.4-3.8 2.8-9.2 3.2l-11.5.8L13.5 42H9.2l4.8-14-7.4-.5-3.4 4.2H.8l2-7.7-2-7.7h2.4l3.4 4.2 7.4-.5L9.2 6h4.3l9.8 14 11.5.8C40.2 21.2 44 22.6 44 24Z"
                fill="#4A2C1D"
              />
            </svg>
          </div>
        </div>

        {/* Brand & status */}
        <div className="mt-2 flex flex-col items-center text-center">
          <span
            className="text-xl font-bold tracking-tight"
            style={{ color: "#4A2C1D" }}
          >
            CarePilot
          </span>
          <p
            className="mt-1.5 text-sm font-medium tracking-wide"
            style={{ color: "#7C583A" }}
          >
            {message}
          </p>
        </div>
      </div>
    </div>
  );
}
