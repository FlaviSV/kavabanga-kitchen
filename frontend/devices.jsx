import * as React from "react";
import { Sheet } from "./sheet.jsx";
var cookStorageKey =
    `kitchen_cook_session_` + location.host.replace(/[^A-Za-z0-9_]/g, `_`),
  telegramApp = () => {
    let e = window.Telegram?.WebApp;
    return e?.platform && e.platform !== `unknown` ? e : null;
  },
  remember = () => {
    let e = telegramApp();
    return e?.isVersionAtLeast(`9.0`) ? e.SecureStorage : null;
  };
async function savedCookKey() {
  let e = remember();
  return e
    ? new Promise((t) => {
        let n = setTimeout(() => t(null), 1500);
        try {
          e.getItem(cookStorageKey, (e, r) => {
            (clearTimeout(n), t(e ? null : r));
          });
        } catch {
          (clearTimeout(n), t(null));
        }
      })
    : null;
}
function saveCookKey(e) {
  let t = remember();
  if (t)
    try {
      e ? t.setItem(cookStorageKey, e) : t.removeItem(cookStorageKey);
    } catch {}
}
function Shortcut({ close: e }) {
  let t = telegramApp(),
    [n, r] = React.useState(
      t?.isVersionAtLeast(`8.0`) ? `unknown` : `unsupported`,
    );
  return (
    React.useEffect(() => {
      if (!t?.isVersionAtLeast(`8.0`)) return;
      let e = true,
        n = () => r(`added`);
      t.onEvent(`homeScreenAdded`, n);
      try {
        t.checkHomeScreenStatus((t) => {
          e && r(t);
        });
      } catch {
        r(`unsupported`);
      }
      return () => {
        ((e = false), t.offEvent(`homeScreenAdded`, n));
      };
    }, [t]),
    (
      <Sheet title={`Kitchen на главном экране`} close={e}>
        {n === `added` && <p>{`Ярлык Kitchen уже добавлен.`}</p>}
        {n !== `added` && n !== `unsupported` && (
          <button
            type={`button`}
            onClick={() => {
              try {
                t.addToHomeScreen();
              } catch {
                r(`unsupported`);
              }
            }}
          >{`Добавить ярлык Telegram`}</button>
        )}
        <h3>{`Через Safari на iPhone`}</h3>
        {t && (
          <button
            className={`light`}
            type={`button`}
            onClick={() => t.openLink(location.origin)}
          >{`Открыть сайт в браузере`}</button>
        )}
        <ol>
          <li>{`Откройте Kitchen в Safari.`}</li>
          <li>{`Нажмите «Поделиться» → «На экран „Домой“».`}</li>
          <li>{`Если есть пункт «Открывать как веб-приложение», включите его и нажмите «Добавить».`}</li>
        </ol>
      </Sheet>
    )
  );
}
export { remember, savedCookKey, saveCookKey, Shortcut };
