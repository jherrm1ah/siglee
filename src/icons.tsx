const P = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const S = (size: number, children: React.ReactNode) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
);
export const IHome = ({ s = 20 }) => S(s, <path {...P} d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />);
export const IRecords = ({ s = 20 }) => S(s, <><path {...P} d="M6 3h9l4 4v14H6z" /><path {...P} d="M9 12h6M9 16h6M14 3v5h5" /></>);
export const ICompass = ({ s = 20 }) => S(s, <><circle {...P} cx="12" cy="12" r="9" /><path {...P} d="M15.5 8.5l-2 5-5 2 2-5z" /></>);
export const ICheck = ({ s = 20 }) => S(s, <path {...P} d="M5 12.5l4.5 4.5L19 7.5" />);
export const IBack = ({ s = 20 }) => S(s, <path {...P} d="M15 5l-7 7 7 7" />);
export const IChevron = ({ s = 16 }) => S(s, <path {...P} d="M9 5l7 7-7 7" />);
export const IShield = ({ s = 18 }) => S(s, <><path {...P} d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" /><path {...P} d="M9 12l2 2 4-4" /></>);
export const IUpload = ({ s = 18 }) => S(s, <path {...P} d="M12 16V4M7 9l5-5 5 5M5 20h14" />);
export const ICamera = ({ s = 18 }) => S(s, <><path {...P} d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle {...P} cx="12" cy="13" r="3.5" /></>);
export const IClose = ({ s = 18 }) => S(s, <path {...P} d="M6 6l12 12M18 6L6 18" />);
export const IArrowDown = ({ s = 18 }) => S(s, <path {...P} d="M12 5v14M6 13l6 6 6-6" />);
export const IGlobe = ({ s = 16 }) => S(s, <><circle {...P} cx="12" cy="12" r="9" /><path {...P} d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>);
export const ISpark = ({ s = 16 }) => S(s, <path {...P} d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />);
