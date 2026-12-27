
const fs = require("node:fs");
const path = require("node:path");

// Service-Dateien
// Namen bei der gemeinsamen Integration abgleichen.
const serviceDateien = [
  "events.js",
  "kategorie.js",
  "bundeslaender.js",
  "orte.js",
  "kunden.js",
  "buchungen.js",
  "kontaktanfragen.js"
];

module.exports = function registriereServices(app) {
  var anzahl = 0;

  for (const datei of serviceDateien){
    const pfad = path.join(__dirname, datei);

    //noch nicht existierende Services nur melden, aber nicht abbrechen
    if (!fs.existsSync(pfad)) {
      console.log("[Backend] Service noch nicht vorhanden: " + datei);
      continue;
    }

    const serviceRouter = require(pfad);

    //prüfen, ob wirklich ein Express Router exportiert wird
    if (typeof serviceRouter !== "function" || !Array.isArray(serviceRouter.stack)) {
      throw new Error(datei + " muss einen Express.Router direkt exportieren.");
    }

    app.use("/api", serviceRouter);
    console.log("[Backend] Service eingebunden: " + datei);
    anzahl++;
  }

  return anzahl;
};
