import React, { useEffect, useState } from "react";
import { SidePanel } from "./view-settings.jsx";

const storageKey =
  "kitchen_cook_session_" + location.host.replace(/[^A-Za-z0-9_]/g, "_");
const telegram = () => {
  const app = window.Telegram?.WebApp;
  return app?.platform && app.platform !== "unknown" ? app : null;
};
const secureStorage = () => {
  const app = telegram();
  return app?.isVersionAtLeast("9.0") ? app.SecureStorage : null;
};

export function hasDeviceStorage() {
  return Boolean(secureStorage());
}

export async function savedCookKey() {
  const storage = secureStorage();
  if (!storage) return null;
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 1500);
    try {
      storage.getItem(storageKey, (error, value) => {
        clearTimeout(timer);
        resolve(error ? null : value);
      });
    } catch {
      clearTimeout(timer);
      resolve(null);
    }
  });
}

export function storeCookKey(key) {
  const storage = secureStorage();
  if (!storage) return;
  try {
    if (key) storage.setItem(storageKey, key);
    else storage.removeItem(storageKey);
  } catch {
    // The persistent browser session still works if Telegram declines storage.
  }
}

export function HomeShortcut({ close }) {
  const app = telegram();
  const [status, setStatus] = useState(
    app?.isVersionAtLeast("8.0") ? "unknown" : "unsupported",
  );
  useEffect(() => {
    if (!app?.isVersionAtLeast("8.0")) return;
    let active = true;
    const added = () => setStatus("added");
    app.onEvent("homeScreenAdded", added);
    try {
      app.checkHomeScreenStatus((value) => {
        if (active) setStatus(value);
      });
    } catch {
      setStatus("unsupported");
    }
    return () => {
      active = false;
      app.offEvent("homeScreenAdded", added);
    };
  }, [app]);
  return (
    <SidePanel title="Kitchen на главном экране" close={close}>
      {status === "added" && <p>Ярлык Kitchen уже добавлен.</p>}
      {status !== "added" && status !== "unsupported" && (
        <button
          type="button"
          onClick={() => {
            try {
              app.addToHomeScreen();
            } catch {
              setStatus("unsupported");
            }
          }}
        >
          Добавить ярлык Telegram
        </button>
      )}
      <h3>Через Safari на iPhone</h3>
      {app && (
        <button
          className="light"
          type="button"
          onClick={() => app.openLink(location.origin)}
        >
          Открыть сайт в браузере
        </button>
      )}
      <ol>
        <li>Откройте Kitchen в Safari.</li>
        <li>Нажмите «Поделиться» → «На экран „Домой“».</li>
        <li>
          Если есть пункт «Открывать как веб-приложение», включите его и нажмите
          «Добавить».
        </li>
      </ol>
    </SidePanel>
  );
}
