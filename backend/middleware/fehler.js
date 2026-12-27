
function nichtGefunden(req, res) {
  res.status(404).json({
    fehler: "Dieser API-Endpunkt ist nicht vorhanden."
  });
}

function fehlerAntwort(fehler, req, res, next) {
  if (res.headersSent) {
    return next(fehler);
  }

  let status =
    Number.isInteger(fehler.status)
    && fehler.status >= 400
    && fehler.status <= 599
      ? fehler.status
      : 500;

  let nachricht =
    status < 500 && typeof fehler.message === "string"
      ? fehler.message
      : "Interner Serverfehler.";

  if (fehler.type === "entity.parse.failed") {
    status = 400;
    nachricht =
      "Der Anfrageinhalt ist kein gültiges JSON.";
  } else if (fehler.type === "entity.too.large") {
    status = 413;
    nachricht =
      "Die JSON-Anfrage ist zu groß.";
  }

  console.error(
    "[Backend]",
    req.method,
    req.path,
    status,
    fehler.message
  );

  res.status(status).json({
    fehler: nachricht
  });
}

module.exports = {
  nichtGefunden,
  fehlerAntwort
};
