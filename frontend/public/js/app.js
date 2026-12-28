import { API_BASIS } from "./config.js";

const euroFormat = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR"
});

const datumFormat = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "long",
  year: "numeric"
});

function formatiereDatum(wert) {
  // Lokale Mitternacht verhindert eine Verschiebung auf den Vortag.
  return datumFormat.format(new Date(wert + "T00:00:00"));
}

// Alle Servicepfade beziehen sich auf die Backend-Adresse aus config.js.
async function ladeJSON(adresse) {
  let antwort;

  try {
    antwort = await fetch(API_BASIS + adresse);
  } catch {
    throw new Error(
      "Der Server ist nicht erreichbar. Bitte prüfe, ob er läuft."
    );
  }

  if (!antwort.ok) {
    const fehler = await antwort.json().catch(() => null);

    throw new Error(
      fehler?.nachricht || "Die Daten konnten nicht geladen werden."
    );
  }

  return antwort.json();
}

// Startseite und Detailseite teilen dieses Modul. Nur die Startseite hat Filter.
const bundeslandFeld = document.getElementById("bundesland");
const kategorieFeld = document.getElementById("kategorie");
const eventGrid = document.querySelector(".event-grid");
const filterStatus = document.getElementById("filter-status");
const hinweis = document.getElementById("keine-events");
let letzteAnfrage = 0;

// Für jedes Event wird eine eigene Kopie der HTML-Vorlage befüllt.
function erstelleKarte(event) {
  const kartenVorlage = document.getElementById("event-karten-vorlage")
    .content.querySelector(".event-card");
  const karte = kartenVorlage.cloneNode(true);

  const bild = karte.querySelector(".event-image");
  bild.src = event.bild;
  bild.alt = event.alt_bild;

  const datum = karte.querySelector(".event-date");
  datum.dateTime = event.datum;
  datum.textContent = formatiereDatum(event.datum);

  karte.querySelector("h2").textContent = event.name;
  karte.querySelector(".event-city").textContent = event.ort.stadt;

  karte.querySelector(".event-price").textContent =
    euroFormat.format(event.preis_cent / 100);

  const details = karte.querySelector(".details-button");
  details.href = "event.html?id=" + encodeURIComponent(event.id);
  details.setAttribute("aria-label", "Details zu " + event.name);

  return karte;
}

async function ladeEvents() {
  const anfrage = ++letzteAnfrage;
  const bundeslandId = bundeslandFeld.value;
  const kategorieId = kategorieFeld.value;
  let pfad = "/events/alle";

  if (bundeslandId) {
    pfad = "/events/nachBundesland/" + encodeURIComponent(bundeslandId);
  } else if (kategorieId) {
    pfad = "/events/nachKategorie/" + encodeURIComponent(kategorieId);
  }

  eventGrid.replaceChildren();
  eventGrid.setAttribute("aria-busy", "true");

  hinweis.textContent = "Events werden geladen …";
  hinweis.hidden = false;

  filterStatus.textContent = "Events werden geladen.";

  try {
    let events = await ladeJSON(pfad);

    // Bei schnellem Filterwechsel zählt nur die neueste Anfrage.
    if (anfrage !== letzteAnfrage) return;

    if (!Array.isArray(events)) {
      throw new Error("Ungültige Serverantwort.");
    }
    // Der Service bietet nur Einzelfilter. Bei einer Doppelauswahl
    // prüfen wir die Kategorie in den Events des gewählten Bundeslands.
    if (bundeslandId && kategorieId) {
      events = events.filter(event => String(event.kategorie.id) === kategorieId);
    }

    for (const event of events) {
      eventGrid.append(erstelleKarte(event));
    }

    filterStatus.textContent = `${events.length} Events gefunden.`;

    hinweis.textContent =
      "Für diese Kombination aus Bundesland und Kategorie gibt es aktuell keine Events.";

    hinweis.hidden = events.length > 0;
  } catch (fehler) {
    if (anfrage !== letzteAnfrage) return;

    console.error("Events konnten nicht geladen werden", fehler);
    eventGrid.replaceChildren();

    hinweis.textContent =
      "Die Events konnten nicht geladen werden. Bitte prüfe, ob der Server läuft, und versuche es erneut.";

    hinweis.hidden = false;
    filterStatus.textContent = hinweis.textContent;
  } finally {
    if (anfrage === letzteAnfrage) {
      eventGrid.setAttribute("aria-busy", "false");
    }
  }
}

// Sichtbar ist der Name, für die Serviceanfrage brauchen wir die Datenbank-ID.
async function ladeFilter(feld, pfad, platzhalter, bezeichnung) {
  try {
    const daten = await ladeJSON(pfad);
    if (!Array.isArray(daten)) {
      throw new Error("Ungültige Serverantwort.");
    }

    const optionen = [new Option(platzhalter, "")];
    for (const eintrag of daten) {
      optionen.push(new Option(eintrag.name, String(eintrag.id)));
    }
    feld.replaceChildren(...optionen);
    feld.disabled = false;
  } catch (fehler) {
    console.error(bezeichnung + " konnten nicht geladen werden", fehler);
    feld.replaceChildren(new Option(bezeichnung + " nicht verfügbar", ""));
    const status = document.getElementById(feld.id + "-status");
    status.textContent = bezeichnung + " konnten nicht geladen werden. Bitte lade die Seite neu.";
    status.hidden = false;
  }
}

function wechsleBundesland() {
  const vorschau = document.getElementById("auswahl-vorschau");
  vorschau.textContent = bundeslandFeld.value ? bundeslandFeld.selectedOptions[0].text : "";
  ladeEvents();
}

function starteStartseite() {
  bundeslandFeld.addEventListener("change", wechsleBundesland);
  kategorieFeld.addEventListener("change", ladeEvents);

  ladeFilter(bundeslandFeld, "/bundeslaender/alle", "Alle Bundesländer", "Bundesländer");
  ladeFilter(kategorieFeld, "/kategorie/alle", "Alle Kategorien", "Kategorien");
  ladeEvents();
}

// Detailseite
const inhalt = document.getElementById("event-inhalt");
const detailStatus = document.getElementById("detail-status");

function zeigeFehler(nachricht) {
  inhalt.hidden = true;

  detailStatus.textContent = nachricht;
  detailStatus.setAttribute("role", "alert");
  detailStatus.hidden = false;

  document.title = "Event konnte nicht geladen werden – EventHub";
}
async function starteDetailseite() {
  const hauptinhalt = document.querySelector(".event-detail");

  // Die ID stammt aus dem Seitenlink. Der Service erhält sie als Pfadsegment.
  const parameter = new URLSearchParams(window.location.search);
  const ids = parameter.getAll("id");
  const id = ids[0] ?? "";

  if (ids.length === 0 || id === "") {
    zeigeFehler(
      "Es wurde keine Event-ID angegeben. Bitte wähle eine Veranstaltung in der Übersicht aus."
    );
    return;
  }

  if (
    ids.length !== 1
    || !/^[1-9]\d*$/.test(id)
    || !Number.isSafeInteger(Number(id))
  ) {
    zeigeFehler(
      "Die Event-ID ist ungültig. Bitte wähle eine Veranstaltung in der Übersicht aus."
    );
    return;
  }

  hauptinhalt.setAttribute("aria-busy", "true");

  try {
    const event = await ladeJSON(
      "/events/gib/" + encodeURIComponent(id)
    );

    if (!event || Number(event.id) !== Number(id)) {
      throw new Error(
        "Die Serverantwort enthält nicht die angeforderte Veranstaltung."
      );
    }

    document.getElementById("detail-name").textContent = event.name;

    const datum = document.getElementById("detail-datum");
    datum.dateTime = event.datum;
    datum.textContent = formatiereDatum(event.datum);

    document.getElementById("detail-ort").textContent =
      event.ort.name + ", " + event.ort.stadt;

    document.getElementById("detail-preis").textContent =
      euroFormat.format(event.preis_cent / 100) + " pro Ticket";

    document.getElementById("detail-text").textContent =
      event.beschreibung;

    const bild = document.getElementById("detail-bild");
    bild.src = event.bild;
    bild.alt = event.alt_bild;

    document.getElementById("detail-buchen").href =
      "buchung.html?id=" + encodeURIComponent(event.id);

    document.title = event.name + " – EventHub";

    inhalt.hidden = false;
    detailStatus.hidden = true;
  } catch (fehler) {
    zeigeFehler(
      fehler instanceof SyntaxError
        ? "Die Veranstaltungsdaten konnten nicht gelesen werden. Bitte versuche es erneut."
        : fehler.message
    );
  } finally {
    hauptinhalt.setAttribute("aria-busy", "false");
  }
}

// Module laufen erst, wenn das HTML vollständig eingelesen wurde.
if (bundeslandFeld) {
  starteStartseite();
} else if (inhalt) {
  starteDetailseite();
}
