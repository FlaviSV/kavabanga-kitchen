# Контракты
POST /api/{action}, JSON, X-Kitchen = 1. Ответ JSON с данными, ok или error. HTTP 401 при истекшей сессии, 403 при запрете, 400/409 для невалидного запроса или конфликта. Файлы выдаются бинарно. GET /media/{id} сверяет доступ к соответствующей задаче. Точные схемы полей в обработчиках Zod, примеры вызовов в test.js.
 
|Доступ|Действия|
|---|---|
|Вход|login (login, password), telegram (data с исходной строкой initData)|
|Сотрудник|state, logout, clock (start), start (id), finish (id, result, note), invoice (task, kg, lines, note), upload (task, kind, data в base64)|
|Руководитель|staff, catalog, order, archive, pay, shift, unshift, correct, generate, task, approve, revise, cancel, move, iiko, upload по oid|
|Руководитель, гости|guest, card, search, birthdays, settings, adjust, quote, export, preview, import|
|Закрыто|redeem|
 
Платёж pay принимает id заказа, сумму amount, способ method, необязательную дату paid, ожидаемый остаток rest и UUID event. На повторах передавать тот же UUID. Подтверждение импорта требует preview от сервера, исходные data и map, решения choices по строкам и confirm=true. Выгрузка export с log=true возвращает операции. Изменения календаря загружаются через state. Перед масштабированием нужны пагинация и отчёты по диапазонам на сервере.
