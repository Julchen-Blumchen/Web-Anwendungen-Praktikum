
const fs = require("node:fs");
const path = require("node:path");

// Erwartete Service-Dateien von Julia.
// Namen bei der gemeinsamen Integration abgleichen.
const serviceDateien = [
  "eventsService.js",
  "kategorieService.js",
  "bundeslaenderService.js",
  "orteService.js",
  "kundenService.js",
  "buchungenService.js",
  "kontaktanfragenService.js"
];

module.exports = function registriereServices(app) {

  // Prüfen, ob alle benötigten Dateien vorhanden sind.
  const fehlend = serviceDateien.filter(datei =>
    !fs.existsSync(
      path.join(__dirname, datei)
    )
  );

  if (fehlend.length) {
    throw new Error(
      "Julias Service-Dateien fehlen: "
      + fehlend.join(", ")
      + ". Backend wird nicht gestartet."
    );
  }

  // Service-Dateien laden und Exporte überprüfen.
  const router = serviceDateien.map(datei => {
    const serviceRouter = require(
      path.join(__dirname, datei)
    );

    if (
      typeof serviceRouter !== "function"
      || !Array.isArray(serviceRouter.stack)
      || serviceRouter.stack.length === 0
    ) {
      throw new Error(
        datei
        + " muss einen eingerichteten Express.Router"
        + " direkt exportieren."
      );
    }

    return {
      datei,
      serviceRouter
    };
  });

  // Router in den Backend-Server einbinden.
  for (const { datei, serviceRouter } of router) {
    app.use("/api", serviceRouter);

    console.log(
      "[Backend] Service eingebunden:",
      datei
    );
  }

  return router.length;
};
