export default function Icon({ name, size = 20 }) {
  const paths = {
    arrow: <><path d="M12 19V5" /><path d="m6 11 6-6 6 6" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    landmark: <><path d="M3 21h18M4 10h16M5 10v8m4-8v8m6-8v8m4-8v8M2 21V18h20v3M12 3 2 8v2h20V8L12 3Z" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    globe: <><circle cx="12" cy="12" r="10" /><path d="M2 12h20m-10-10a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" /></>,
    external: <><path d="M15 3h6v6m-11 5L21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></>,
    shieldLock: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><rect height="5" rx="1" width="7" x="8.5" y="10.5" /><path d="M10 10.5V9a2 2 0 0 1 4 0v1.5" /></>,
    fileCheck: <><path d="M14 2.5H7a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-12Z" /><path d="M14 2.5v5h5" /><path d="m9 14.5 2 2 4-4" /></>,
    devices: <><rect height="10" rx="1.5" width="14" x="2" y="4" /><path d="M1 18h12" /><rect height="12" rx="1.5" width="6" x="16.5" y="9" /><path d="M19 18.5h1" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15" /><path d="M10 11v6m4-6v6" /></>,
    lock: <><rect height="10" rx="2" width="14" x="5" y="11" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
    phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 8h.01M11 12h1v5h1" /></>,
    flame: <path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4 1-6 1-9Z" />,
    mic: <><rect height="11" rx="3" width="6" x="9" y="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
    device: <><rect height="20" rx="2.5" width="10" x="7" y="2" /><path d="M11 18h2" /></>,
    accessibility: <><circle cx="12" cy="4.5" fill="currentColor" r="1.8" /><path d="M5 8.5c2.3.8 4.6 1.2 7 1.2s4.7-.4 7-1.2M12 9.7V15m0 0-3 6m3-6 3 6" /></>,
    pause: <path d="M8 5v14M16 5v14" strokeWidth="3" />,
    play: <path d="M7 5v14l12-7Z" fill="currentColor" />,
    idcard: <><rect height="14" rx="2" width="18" x="3" y="5" /><circle cx="9" cy="12" r="2.5" /><path d="M14 10h4M14 14h3" /></>,
    document: <><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5M10 13h6M10 17h4" /></>,
    home: <><path d="M3 20h18M5 20V9l7-5 7 5v11" /><path d="M10 20v-6h4v6" /></>,
    car: <><path d="M5 16l1.5-5a2 2 0 0 1 2-1.5h7a2 2 0 0 1 2 1.5L19 16" /><rect height="4" rx="1" width="18" x="3" y="16" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    refresh: <><path d="M20 11a8 8 0 0 0-14.6-4.5L4 8" /><path d="M4 3v5h5" /><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16" /><path d="M20 21v-5h-5" /></>,
    alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></>,
    chat: <path d="M20 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2Z" />,
    chatSpark: <><path d="M20 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2Z" /><path d="M12 5.4l1.1 3 3 1.1-3 1.1-1.1 3-1.1-3-3-1.1 3-1.1Z" fill="currentColor" strokeWidth="1" /></>,
    receipt: <><path d="M6 2h12v20l-3-2-3 2-3-2-3 2Z" /><path d="M9 7h6M9 11h6M9 15h4" /></>,
    heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
    book: <><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Z" /><path d="M4 21V5M8 7h7" /></>,
    briefcase: <><rect height="13" rx="2" width="18" x="3" y="7" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /></>,
    train: <><rect height="14" rx="3" width="12" x="6" y="3" /><path d="M6 11h12M9 21l1.5-4M15 21l-1.5-4" /><circle cx="9.5" cy="14" fill="currentColor" r=".6" /><circle cx="14.5" cy="14" fill="currentColor" r=".6" /></>,
    wave: <><path d="M2 9c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0" /><path d="M2 15c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0" /></>,
    mountain: <><path d="m2 20 7-12 4 6 2-3 7 9Z" /><path d="m7.5 10.5 1.5 1.5 1.5-1.5" /></>,
    tree: <><path d="M12 3 6 11h3l-4 6h14l-4-6h3Z" /><path d="M12 17v4" /></>,
    boat: <><path d="M3 15h18l-3 4H6Z" /><path d="M12 15V4l6 9h-6" /><path d="M2 21c2 1 4 1 6 0s4-1 6 0 4 1 6 0" /></>,
    fort: <><path d="M3 21V8h3v2h2V8h3v2h2V8h3v2h2V8h3v13Z" /><path d="M10 21v-4a2 2 0 0 1 4 0v4" /></>,
    museum: <><path d="M3 9 12 4l9 5H3Z" /><path d="M5 9v9m4.7-9v9m4.6-9v9M19 9v9M3 21h18M4 18h16" /></>,
    dome: <><path d="M6 13a6 6 0 0 1 12 0" /><path d="M12 7V4M4 13h16v8H4ZM10 21v-4a2 2 0 0 1 4 0v4" /></>,
    memorial: <><path d="M12 2 8 20h8Z" /><path d="M4 22h16M12 9v6" /></>,
    map: <><path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2Z" /><path d="M9 4v14m6-12v14" /></>,
    list: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />,
    pin: <><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
    eyeOff: <><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.6 3.5M6.5 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" /></>,
    mail: <><rect height="16" rx="2" width="20" x="2" y="4" /><path d="m3 6 9 7 9-7" /></>,
    logIn: <><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><path d="m10 17 5-5-5-5M15 12H3" /></>,
    wrench: <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9Z" />,
    link: <><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7" /></>,
    route: <><circle cx="6" cy="19" r="2.5" /><circle cx="18" cy="5" r="2.5" /><path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5" /></>,
  }

  return (
    <svg
      aria-hidden="true"
      className="icon"
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
      width={size}
    >
      {paths[name] ?? paths.check}
    </svg>
  )
}
