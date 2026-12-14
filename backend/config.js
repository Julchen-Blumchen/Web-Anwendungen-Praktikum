
const path = require("node:path");

module.exports = Object.freeze({
  // Port für den eigenständigen Backend-Server
  PORT: 8000,

  // Erlaubte Adresse unseres Frontend-Servers
  FRONTEND_ORIGIN: "http://localhost:3000",

  // Speicherort der vorhandenen SQLite-Datenbank
  DATENBANK_PFAD: path.join(
    __dirname,
    "db",
    "eventhub.db"
  )
});
