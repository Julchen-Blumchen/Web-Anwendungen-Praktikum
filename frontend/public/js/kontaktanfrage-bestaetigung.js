// Die Bestätigung gehört zu diesem Verlaufseintrag. Beim Neuladen
// bleibt sie erhalten, ein direkter Aufruf meldet keinen erfundenen Erfolg.
function liesAnfragenummer() {
  if (history.state?.anfragenummer) return history.state.anfragenummer;

  let nummer;
  try {
    nummer = sessionStorage.getItem("eventhub.kontakt");
    sessionStorage.removeItem("eventhub.kontakt");
    if (nummer) history.replaceState({ anfragenummer: nummer }, "");
  } catch {
    // Die Seite bleibt auch ohne verfügbaren Browserspeicher benutzbar.
  }
  return nummer;
}

const nummer = liesAnfragenummer();
if (/^[1-9]\d*$/.test(nummer)) {
  const bereich = document.getElementById("kontakt-bestaetigung");
  document.title = "Anfrage eingegangen – EventHub";
  bereich.querySelector("h2").textContent = "Vielen Dank für deine Nachricht!";
  bereich.querySelector("p").textContent =
    "Deine Anfrage Nr. " + nummer + " ist bei uns eingegangen. Wir melden uns per E-Mail bei dir.";
  const link = bereich.querySelector("a");
  link.href = "index.html";
  link.textContent = "Zur Startseite →";
}
