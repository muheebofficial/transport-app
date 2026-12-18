import React from 'react';

interface TrustedPartner {
  id: string;
  name: string;
  category: string;
  renderLogo: () => React.ReactNode;
}

const TRUSTED_PARTNERS: TrustedPartner[] = [
  {
    id: 'gig-logistics',
    name: 'GIG Logistics',
    category: 'Parcel & Terminal Network',
    renderLogo: () => (
      <svg
        viewBox="0 0 180 38"
        className="h-7 w-auto text-white"
        role="img"
        aria-label="GIG Logistics"
      >
        <path
          d="M6 27L17 9h10L16 27H6zm14 0L31 9h7L27 27h-7z"
          fill="currentColor"
        />
        <text
          x="44"
          y="25"
          fill="currentColor"
          fontSize="16"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, sans-serif"
          letterSpacing="-0.03em"
        >
          GIGL
        </text>
        <text
          x="88"
          y="24"
          fill="currentColor"
          fillOpacity="0.72"
          fontSize="10"
          fontWeight="600"
          fontFamily="DM Sans, sans-serif"
          letterSpacing="0.08em"
        >
          LOGISTICS
        </text>
      </svg>
    ),
  },
  {
    id: 'abc-transport',
    name: 'ABC Transport',
    category: 'Interstate Coach Partner',
    renderLogo: () => (
      <svg
        viewBox="0 0 176 38"
        className="h-7 w-auto text-white"
        role="img"
        aria-label="ABC Transport"
      >
        <rect
          x="4"
          y="7"
          width="24"
          height="24"
          rx="5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
        />
        <path d="M10 23l6-10 6 10h-3l-3-5.2L13 23h-3z" fill="currentColor" />
        <text
          x="36"
          y="24"
          fill="currentColor"
          fontSize="15"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, sans-serif"
          letterSpacing="-0.02em"
        >
          ABC TRANSPORT
        </text>
      </svg>
    ),
  },
  {
    id: 'guo-transport',
    name: 'GUO Transport',
    category: 'Fleet Operations',
    renderLogo: () => (
      <svg
        viewBox="0 0 176 38"
        className="h-7 w-auto text-white"
        role="img"
        aria-label="GUO Transport"
      >
        <circle
          cx="17"
          cy="19"
          r="11"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
        />
        <path d="M12 19h10M17 14l5 5-5 5" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <text
          x="36"
          y="24"
          fill="currentColor"
          fontSize="15"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, sans-serif"
          letterSpacing="-0.02em"
        >
          GUO
        </text>
        <text
          x="74"
          y="24"
          fill="currentColor"
          fillOpacity="0.72"
          fontSize="11"
          fontWeight="600"
          fontFamily="DM Sans, sans-serif"
          letterSpacing="0.08em"
        >
          EXPRESS
        </text>
      </svg>
    ),
  },
  {
    id: 'dhl-express',
    name: 'DHL Express',
    category: 'Campus Baggage & Freight',
    renderLogo: () => (
      <svg
        viewBox="0 0 156 38"
        className="h-7 w-auto text-white"
        role="img"
        aria-label="DHL Express"
      >
        <path d="M4 15h14M4 20h10M4 25h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        <text
          x="24"
          y="25"
          fill="currentColor"
          fontSize="19"
          fontWeight="900"
          fontStyle="italic"
          fontFamily="Plus Jakarta Sans, sans-serif"
          letterSpacing="0.03em"
        >
          DHL
        </text>
        <path d="M74 15h18M74 20h14M74 25h18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'fedex-logistics',
    name: 'FedEx Logistics',
    category: 'Express Parcel Dispatch',
    renderLogo: () => (
      <svg
        viewBox="0 0 162 38"
        className="h-7 w-auto text-white"
        role="img"
        aria-label="FedEx Logistics"
      >
        <text
          x="6"
          y="25"
          fill="currentColor"
          fontSize="18"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, sans-serif"
          letterSpacing="-0.04em"
        >
          FedEx
        </text>
        <text
          x="68"
          y="24"
          fill="currentColor"
          fillOpacity="0.7"
          fontSize="10.5"
          fontWeight="600"
          fontFamily="DM Sans, sans-serif"
          letterSpacing="0.1em"
        >
          LOGISTICS
        </text>
      </svg>
    ),
  },
  {
    id: 'peace-mass-transit',
    name: 'Peace Mass Transit',
    category: 'National Highway Carrier',
    renderLogo: () => (
      <svg
        viewBox="0 0 176 38"
        className="h-7 w-auto text-white"
        role="img"
        aria-label="Peace Mass Transit"
      >
        <path
          d="M5 24c4-9 14-14 23-10"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="15" cy="23" r="3" fill="currentColor" />
        <text
          x="34"
          y="24"
          fill="currentColor"
          fontSize="14.5"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, sans-serif"
          letterSpacing="-0.01em"
        >
          PEACE TRANSIT
        </text>
      </svg>
    ),
  },
  {
    id: 'toyota-tsusho',
    name: 'Toyota Tsusho',
    category: 'Hiace Fleet Maintenance',
    renderLogo: () => (
      <svg
        viewBox="0 0 184 38"
        className="h-7 w-auto text-white"
        role="img"
        aria-label="Toyota Tsusho Fleet"
      >
        <ellipse
          cx="18"
          cy="19"
          rx="13"
          ry="8.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <ellipse
          cx="18"
          cy="19"
          rx="4.5"
          ry="8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <text
          x="38"
          y="24"
          fill="currentColor"
          fontSize="14"
          fontWeight="700"
          fontFamily="Plus Jakarta Sans, sans-serif"
          letterSpacing="0.02em"
        >
          TOYOTA FLEET
        </text>
      </svg>
    ),
  },
];

export const TrustedPartnersStrip: React.FC = () => {
  return (
    <section
      aria-label="Trusted transportation and logistics partners"
      className="bg-slate-950 border-y border-slate-800/80 py-10 overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-7">
          <p className="text-xs font-medium text-slate-400">
            Trusted Transportation, Coach &amp; Logistics Ecosystem Partners
          </p>
          <p className="text-xs text-slate-500">
            Connecting university terminals, express freight &amp; certified highway maintenance
          </p>
        </div>

        {/* Desktop single-row grid */}
        <div className="hidden lg:grid lg:grid-cols-7 gap-y-6 gap-x-6 items-center">
          {TRUSTED_PARTNERS.map((partner) => (
            <div
              key={partner.id}
              title={`${partner.name} — ${partner.category}`}
              className="flex items-center justify-start opacity-80 hover:opacity-100 transition-opacity duration-200"
            >
              {partner.renderLogo()}
            </div>
          ))}
        </div>
      </div>

      {/* Mobile & tablet endless scrolling marquee (prevents logo stacking) */}
      <div
        className="relative lg:hidden w-full overflow-hidden motion-reduce:overflow-x-auto motion-reduce:px-6"
        aria-label="Scrolling trusted transportation and logistics partner logos"
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 sm:w-16 bg-gradient-to-r from-slate-950 to-transparent motion-reduce:hidden" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 sm:w-16 bg-gradient-to-l from-slate-950 to-transparent motion-reduce:hidden" />

        <div className="animate-partners-marquee py-1">
          <div className="flex shrink-0 items-center gap-10 pr-10">
            {TRUSTED_PARTNERS.map((partner) => (
              <div
                key={`a-${partner.id}`}
                title={`${partner.name} — ${partner.category}`}
                className="shrink-0 flex items-center opacity-85 hover:opacity-100 transition-opacity duration-200"
              >
                {partner.renderLogo()}
              </div>
            ))}
          </div>
          <div
            className="flex shrink-0 items-center gap-10 pr-10 motion-reduce:hidden"
            aria-hidden="true"
          >
            {TRUSTED_PARTNERS.map((partner) => (
              <div
                key={`b-${partner.id}`}
                title={`${partner.name} — ${partner.category}`}
                className="shrink-0 flex items-center opacity-85 hover:opacity-100 transition-opacity duration-200"
              >
                {partner.renderLogo()}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
