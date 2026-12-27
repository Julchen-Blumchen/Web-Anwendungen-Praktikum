
const express = require("express");
const path = require("node:path");

const app = express();
const port = 3000;
const publicOrdner = path.join(__dirname, "public");

// Der Frontend-Server protokolliert eingehende Anfragen.
app.use((req, res, next) => {
  console.log("[Frontend]", req.method, req.path);
  next();
});

// Bildpfad für das Event "Museumnacht" korrigieren.
app.get("/images/Museumnacht.jpg", (req, res) => {
  res.sendFile("Museumnacht.jpeg", {
    root: path.join(publicOrdner, "images")
  });
});

// HTML, CSS, JavaScript und Bilder ausliefern.
app.use(express.static(publicOrdner));

// Frontend-Server starten.
app.listen(port, () => {
  console.log(`EventHub-Frontend: http://localhost:${port}`);
});
