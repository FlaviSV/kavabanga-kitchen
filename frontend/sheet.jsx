import * as React from "react";
import { X } from "lucide-react";
function Sheet({ title: e, close: t, children: n }) {
  let r = React.useRef(null);
  return (
    React.useEffect(() => {
      let e = r.current;
      return (e.showModal(), () => e.close());
    }, []),
    (
      <dialog
        className={`sidePanel`}
        ref={r}
        aria-label={e}
        onCancel={(e) => {
          (e.preventDefault(), t());
        }}
        onClick={(e) => {
          e.target === e.currentTarget && t();
        }}
      >
        <div className={`panelContent`}>
          <div className={`panelHeading`}>
            <h2>{e}</h2>
            <button
              type={`button`}
              className={`light iconButton`}
              aria-label={`Закрыть панель`}
              onClick={t}
            >
              <X />
            </button>
          </div>
          {n}
        </div>
      </dialog>
    )
  );
}
export { Sheet };
