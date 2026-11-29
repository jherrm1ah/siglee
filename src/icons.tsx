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
export const ITrend = ({ s = 18 }) => S(s, <><path {...P} d="M3 17l6-6 4 4 8-8" /><path {...P} d="M15 7h6v6" /></>);
export const IMargin = ({ s = 18 }) => S(s, <><path {...P} d="M19 5L5 19" /><circle {...P} cx="7" cy="7" r="2.5" /><circle {...P} cx="17" cy="17" r="2.5" /></>);
export const IClock = ({ s = 18 }) => S(s, <><circle {...P} cx="12" cy="12" r="9" /><path {...P} d="M12 7v5l3 2" /></>);
export const IBox = ({ s = 18 }) => S(s, <><path {...P} d="M3 8l9-5 9 5v8l-9 5-9-5z" /><path {...P} d="M3 8l9 5 9-5M12 13v8" /></>);
export const ICopy = ({ s = 18 }) => S(s, <><rect {...P} x="8" y="8" width="12" height="12" rx="2" /><path {...P} d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>);
export const ICalendar = ({ s = 18 }) => S(s, <><rect {...P} x="3" y="5" width="18" height="16" rx="2" /><path {...P} d="M3 10h18M8 3v4M16 3v4" /></>);
export const IDevice = ({ s = 16 }) => S(s, <><rect {...P} x="3" y="5" width="18" height="12" rx="2" /><path {...P} d="M8 21h8M12 17v4" /></>);
export const ICloud = ({ s = 16 }) => S(s, <path {...P} d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 10a4 4 0 0 1-1 8z" />);
export const IStore = ({ s = 18 }) => S(s, <><path {...P} d="M4 9l1.5-5h13L20 9" /><path {...P} d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" /><path {...P} d="M5 11v9h14v-9" /></>);
export const IChevronDown = ({ s = 14 }) => S(s, <path {...P} d="M6 9l6 6 6-6" />);
export const IFlat = ({ s = 18 }) => S(s, <path {...P} d="M4 12h16M15 7l5 5-5 5" />);
export const IMail = ({ s = 18 }) => S(s, <><rect {...P} x="3" y="5" width="18" height="14" rx="2.5" /><path {...P} d="M4 7l8 6 8-6" /></>);
export const IBulb = ({ s = 20 }) => S(s, <><path {...P} d="M9 18h6M10 21.5h4" /><path {...P} d="M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.5.4.8 1 .8 1.6V16h6v-.1c0-.6.3-1.2.8-1.6A6.5 6.5 0 0 0 12 2.5z" /></>);
export const IChat = ({ s = 20 }) => S(s, <path {...P} d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-5 4z" />);
export const IShops = ({ s = 20 }) => S(s, <><path {...P} d="M3.5 10.5V20h17v-9.5" /><path {...P} d="M2.5 10.5L5 4h14l2.5 6.5c0 1.4-1.2 2.5-2.6 2.5s-2.6-1.1-2.6-2.5c0 1.4-1.2 2.5-2.6 2.5S12 11.9 12 10.5c0 1.4-1.2 2.5-2.6 2.5S6.8 11.9 6.8 10.5c0 1.4-1.2 2.5-2.6 2.5S2.5 11.9 2.5 10.5z" /><path {...P} d="M9.5 20v-4.5h5V20" /></>);
