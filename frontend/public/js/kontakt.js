import { API_BASIS } from "./config.js";

const formular = document.getElementById("kontakt-formular");
const senden = formular.querySelector("button");
const status = document.getElementById("kontakt-status");

// Der Kundenservice meldet eine unbekannte Adresse mit HTTP 400.
// Nur bei genau diesem Fehler darf ein neuer Datensatz entstehen.
async function findeOderErstelleKunde(daten) {
  const antwort = await fetch(API_BASIS + "/kunden/nachEmail/" + encodeURIComponent(daten.email), {
    cache: "no-store"
  });
  const kunde = await antwort.json();
  if (antwort.ok) return kunde;

  if (antwort.status === 400 && kunde.nachricht?.startsWith("Kein Kunde gefunden")) {
    return speichere("/kunden", daten);
  }
  throw new Error("Kundensuche fehlgeschlagen");
}

async function speichere(pfad, daten) {
  const antwort = await fetch(API_BASIS + pfad, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(daten)
  });
  if (!antwort.ok) throw new Error("Speichern fehlgeschlagen");
  return antwort.json();
}

function zeigeErfolg(id) {
  // Nur die Nummer wird an die nächste Seite übergeben, keine Formulardaten.
  try {
    sessionStorage.setItem("eventhub.kontakt", String(id));
    window.location.assign("kontaktanfrage-bestaetigung.html");
  } catch {
    // Auch bei blockiertem Browserspeicher wurde die Nachricht schon gespeichert.
    status.textContent = "Vielen Dank! Deine Anfrage Nr. " + id + " ist eingegangen.";
    senden.hidden = true;
  }
}

async function sendeAnfrage(event) {
  event.preventDefault();
  if (senden.disabled) return;

  const daten = new FormData(formular);
  const kunde = {
    anrede: daten.get("anrede"),
    vorname: daten.get("vorname").trim(),
    nachname: daten.get("nachname").trim(),
    email: daten.get("email").trim()
  };
  const nachricht = daten.get("nachricht").trim();
  if (!kunde.vorname || !kunde.nachname || !nachricht) {
    status.textContent = "Bitte gib Vorname, Nachname und eine Nachricht ein.";
    return;
  }

  senden.disabled = true;
  status.textContent = "Deine Anfrage wird gesendet …";
  try {
    // Bestehende Kundendaten bleiben unverändert. Die Anfrage benötigt nur die ID.
    const person = await findeOderErstelleKunde(kunde);
    if (!Number.isSafeInteger(person.id)) throw new Error("Kunden-ID fehlt");
    const anfrage = await speichere("/kontaktanfragen", {
      kunde: { id: person.id },
      nachricht
    });
    if (!Number.isSafeInteger(anfrage.id)) throw new Error("Anfragenummer fehlt");

    formular.reset();
    zeigeErfolg(anfrage.id);
  } catch {
    status.textContent = "Wir konnten den Eingang nicht bestätigen. Bitte prüfe deine Angaben und versuche es später erneut.";
    senden.disabled = false;
  }
}

function aktiviereFormular() {
  status.textContent = "";
  senden.hidden = false;
  senden.disabled = false;
}

formular.addEventListener("submit", sendeAnfrage);
aktiviereFormular();
// Beim Zurücknavigieren kann der Browser den deaktivierten Button wiederherstellen.
window.addEventListener("pageshow", function beiRueckkehr(event) {
  if (event.persisted) aktiviereFormular();
});
