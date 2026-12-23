import * as React from "react";
import { ChevronRight, Send, ArrowRight } from "lucide-react";
import { TelegramImport, OrderEditor } from "./order-editor.jsx";
import { Sheet } from "./sheet.jsx";
function Builder(props) {
  let [step, setStep] = React.useState(0),
    [importing, setImporting] = React.useState(false),
    container = React.useRef(null),
    { o, d: data, day: day, create: create } = props,
    steps = [`Изделия`, `Клиент`, `Выдача`, `Оплата`];
  function changeStep(e) {
    (setStep(e), window.scrollTo(0, 0));
  }
  function invalid(e) {
    let t = container.current.querySelector(`form :invalid`);
    if (t && t === e.target) {
      e.preventDefault();
      let n = t.closest(`details`);
      (n && (n.open = true),
        changeStep(
          (function (e) {
            let t = container.current.querySelector(`form`);
            return t.children[0].contains(e)
              ? +!t.children[0].children[0].contains(e)
              : t.children[1].contains(e)
                ? 2
                : 3;
          })(t),
        ),
        requestAnimationFrame(() => {
          (t.focus(), t.reportValidity());
        }));
    }
  }
  return (
    <div
      ref={container}
      className={`builder step` + step}
      onInvalidCapture={(e) => {
        e.target.getClientRects().length || invalid(e);
      }}
    >
      <div className={`steps`}>
        {steps.map((e, n) => (
          <button
            key={e}
            aria-current={step === n ? `step` : void 0}
            onClick={() => changeStep(n)}
          >
            {e}
          </button>
        ))}
      </div>
      {step === 0 && !o.id && !o.draft && !o.imported && (
        <button className={`import`} onClick={() => setImporting(!importing)}>
          <Send size={16} />
          {`Из Telegram`}
          <ChevronRight size={16} />
        </button>
      )}
      {importing && (
        <Sheet title={`Текст из Telegram`} close={() => setImporting(false)}>
          <TelegramImport
            expanded={true}
            catalog={data.catalog}
            day={day}
            open={(e) => {
              confirm(`Заменить поля формы данными из сообщения?`) &&
                create({
                  imported: e,
                });
            }}
          />
        </Sheet>
      )}
      <OrderEditor {...props} />
      {step < 3 && (
        <button className={`next`} onClick={() => changeStep(step + 1)}>
          {`Далее · `}
          {steps[step + 1]}
          <ArrowRight size={18} />
        </button>
      )}
    </div>
  );
}
export { Builder };
