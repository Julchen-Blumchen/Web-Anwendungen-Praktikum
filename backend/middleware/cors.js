
const {
  FRONTEND_ORIGIN
} = require("../config");

const erlaubteMethoden = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS"
];

const erlaubteHeader = [
  "content-type",
  "accept"
];

module.exports = function corsFreigabe(req, res, next) {
  const origin = req.headers.origin;

  res.vary("Origin");

  // Ohne Origin bleiben direkte Terminal-Anfragen möglich.
  if (origin && origin !== FRONTEND_ORIGIN) {
    return res.status(403).json({
      fehler: "Diese Frontend-Origin ist nicht erlaubt."
    });
  }

  if (origin === FRONTEND_ORIGIN) {
    res.setHeader(
      "Access-Control-Allow-Origin",
      FRONTEND_ORIGIN
    );
  }

  // Voranfrage des Browsers vor bestimmten REST-Anfragen.
  if (req.method === "OPTIONS") {
    const methode =
      req.headers["access-control-request-method"];

    const header = String(
      req.headers["access-control-request-headers"] || ""
    )
      .split(",")
      .map(wert => wert.trim().toLowerCase())
      .filter(Boolean);

    if (
      (methode && !erlaubteMethoden.includes(methode))
      || header.some(
        wert => !erlaubteHeader.includes(wert)
      )
    ) {
      return res.status(403).json({
        fehler: "Diese CORS-Anfrage ist nicht erlaubt."
      });
    }

    res.setHeader(
      "Access-Control-Allow-Methods",
      erlaubteMethoden.join(", ")
    );

    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, Accept"
    );

    return res.sendStatus(204);
  }

  next();
};
