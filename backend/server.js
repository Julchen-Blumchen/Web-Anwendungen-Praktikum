
const fs = require("node:fs");
const express = require("express");
const Database = require("better-sqlite3");

const {
  PORT,
  DATENBANK_PFAD
} = require("./config");

const corsFreigabe =
  require("./middleware/cors");

const {
  nichtGefunden,
  fehlerAntwort
} = require("./middleware/fehler");

const registriereServices =
  require("./services");

function starteServer() {
  // Prüfen, ob die vorhandene Datenbankdatei existiert.
  if (
    !fs.existsSync(DATENBANK_PFAD)
    || !fs.statSync(DATENBANK_PFAD).isFile()
  ) {
    throw new Error(
      "Die vorhandene SQLite-Datei fehlt unter "
      + DATENBANK_PFAD
      + ". Bitte Datenbank in backend/db kopieren."
    );
  }

  // Eigenständigen Express-Server erstellen.
  const app = express();

  app.disable("x-powered-by");
  //Datenbank öffnen und für alle Services verfügbar machen.
  console.log("Datenbank verbinden");
  app.locals.dbConnection = new Database(DATENBANK_PFAD, {verbose: console.log});
  app.locals.dbConnection.pragma("foreign_keys = ON");
  
  // Eingehende Anfragen protokollieren.
  app.use((req, res, next) => {
    console.log(
      "[Backend]",
      req.method,
      req.path
    );

    next();
  });

  // Zugriff vom Frontend auf Port 3000 erlauben.
  app.use(corsFreigabe);

  // JSON-Anfragen verarbeiten.
  app.use(
    express.json({
      limit: "100kb"
    })
  );

  // Julias Service-Router einbinden.
  const anzahl = registriereServices(app);

  // Technische Fehlerbehandlung.
  app.use(nichtGefunden);
  app.use(fehlerAntwort);

  // Backend auf Port 8000 starten.
  const server = app.listen(PORT, () => {
    console.log(
      `EventHub-Backend: http://localhost:${PORT}`
    );

    console.log(
      `${anzahl} Service-Router eingebunden.`
    );

    console.log(
      "Datenbankdatei vorhanden:",
      DATENBANK_PFAD
    );

    console.log(
      "SQLite-Zugriff und REST-Endpunkte liegen in den Services."
    );
  });

  server.on("error", fehler => {
    console.error(
      "[Backend] Server konnte nicht gestartet werden:",
      fehler.message
    );

    process.exitCode = 1;
  });
}

try {
  starteServer();
} catch (fehler) {
  console.error(
    "[Backend] Start abgebrochen:",
    fehler.message
  );

  process.exitCode = 1;
}
