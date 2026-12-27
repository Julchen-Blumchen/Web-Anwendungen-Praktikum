const helper = require('../helper.js');
const BuchungenDao = require('../dao/buchungenDao.js');
const express = require('express');
var serviceRouter = express.Router();

console.log('-Service: Buchungen');

//Zahlungsmethoden die von Datenbank erlaubt sind (Achtung CHECK beachten und ggf. anpassen)
const ERLAUBTE_ZAHLUNGSMETHODEN = ['PayPal', 'Kreditkarte', 'Überweisung'];
const MIN_ANZAHL = 1;
const MAX_ANZAHL = 10;

// Ist der Wert eine ganze Zahl (auch als Text, z.B. "5")?
function istGanzzahl(val) {
    if (helper.isUndefined(val) || helper.isNull(val) || String(val).trim() === '')
        return false;
    return Number.isInteger(Number(String(val)));
}

// Prüft und bereinigt die Buchungsdaten aus dem Request.
function pruefeBuchungsdaten(body, errorMsgs) {
    var daten = { eventId: null, kundeId: null, anzahl: null, zahlungsmethode: null };

    if (helper.isUndefined(body.event) || helper.isNull(body.event)) {
        errorMsgs.push('Event fehlt');
    } else if (!istGanzzahl(body.event.id)) {
        errorMsgs.push('Event gesetzt, aber ID fehlt oder ist keine Zahl');
    } else {
        daten.eventId = Number(body.event.id);
    }

    if (helper.isUndefined(body.kunde) || helper.isNull(body.kunde)) {
        errorMsgs.push('Kunde fehlt');
    } else if (!istGanzzahl(body.kunde.id)) {
        errorMsgs.push('Kunde gesetzt, aber ID fehlt oder ist keine Zahl');
    } else {
        daten.kundeId = Number(body.kunde.id);
    }

    if (helper.isUndefined(body.anzahl)) {
        errorMsgs.push('Anzahl fehlt');
    } else if (!istGanzzahl(body.anzahl) || Number(body.anzahl) < MIN_ANZAHL || Number(body.anzahl) > MAX_ANZAHL) {
        errorMsgs.push('Anzahl muss eine ganze Zahl zwischen ' + MIN_ANZAHL + ' und ' + MAX_ANZAHL + ' sein');
    } else {
        daten.anzahl = Number(body.anzahl);
    }

    if (helper.isUndefined(body.zahlungsmethode) || String(body.zahlungsmethode).trim() === '') {
        errorMsgs.push('Zahlungsmethode fehlt');
    } else {
        daten.zahlungsmethode = String(body.zahlungsmethode).trim();
        if (!ERLAUBTE_ZAHLUNGSMETHODEN.includes(daten.zahlungsmethode))
            errorMsgs.push('Zahlungsmethode "' + daten.zahlungsmethode + '" ist nicht erlaubt. Erlaubt sind: ' + helper.concatArray(ERLAUBTE_ZAHLUNGSMETHODEN));
    }

    return daten;
}

//Gib einen Eintrag anhand der ID (inkl. Gesamtpreis und MwSt. für die Bestätigung)
serviceRouter.get('/buchungen/gib/:id', function(request, response) {
    console.log('Service Buchungen: Client requested einen Eintrag, ID=' + request.params.id);

    const buchungenDao = new BuchungenDao(request.app.locals.dbConnection);
    try {
        var obj = buchungenDao.loadById(request.params.id);
        console.log('Service Buchungen: Eintrag geladen');
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Buchungen: Fehler beim Laden des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Gib alle Einträge
serviceRouter.get('/buchungen/alle', function(request, response) {
    console.log('Service Buchungen: Client requested alle Einträge');

    const buchungenDao = new BuchungenDao(request.app.locals.dbConnection);
    try {
        var arr = buchungenDao.loadAll();
        console.log('Service Buchungen: Einträge geladen, Anzahl=' + arr.length);
        response.status(200).json(arr);
    } catch (ex) {
        console.error('Service Buchungen: Fehler beim Laden aller Einträge. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Gib alle Buchungen eines Kunden
serviceRouter.get('/buchungen/nachKunde/:kundeId', function(request, response) {
    console.log('Service Buchungen: Client requested alle Buchungen von Kunde-ID=' + request.params.kundeId);

    const buchungenDao = new BuchungenDao(request.app.locals.dbConnection);
    try {
        var arr = buchungenDao.loadByKunde(request.params.kundeId);
        console.log('Service Buchungen: Einträge geladen, Anzahl=' + arr.length);
        response.status(200).json(arr);
    } catch (ex) {
        console.error('Service Buchungen: Fehler beim Laden nach Kunde. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Gib alle Buchungen eines Events
serviceRouter.get('/buchungen/nachEvent/:eventId', function(request, response) {
    console.log('Service Buchungen: Client requested alle Buchungen von Event-ID=' + request.params.eventId);

    const buchungenDao = new BuchungenDao(request.app.locals.dbConnection);
    try {
        var arr = buchungenDao.loadByEvent(request.params.eventId);
        console.log('Service Buchungen: Einträge geladen, Anzahl=' + arr.length);
        response.status(200).json(arr);
    } catch (ex) {
        console.error('Service Buchungen: Fehler beim Laden nach Event. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Prüfe ob ein Eintrag mit angegebener ID existiert
serviceRouter.get('/buchungen/existiert/:id', function(request, response) {
    console.log('Service Buchungen: Client requested Prüfung für ID=' + request.params.id);

    const buchungenDao = new BuchungenDao(request.app.locals.dbConnection);
    try {
        var exists = buchungenDao.exists(request.params.id);
        console.log('Service Buchungen: Prüfung, ob Eintrag existiert mit ID=' + request.params.id + ', Ergebnis=' + exists);
        response.status(200).json({ 'id': request.params.id, 'existiert': exists });
    } catch (ex) {
        console.error('Service Buchungen: Fehler bei der Prüfung. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Post-Request für einen neuen Eintrag / Buchung
serviceRouter.post('/buchungen', function(request, response) {
    console.log('Service Buchungen: Client requested neue Buchung');

    var errorMsgs = [];
    var daten = pruefeBuchungsdaten(request.body, errorMsgs);

    if (errorMsgs.length > 0) {
        console.log('Service Buchungen: Buchung nicht möglich, Daten fehlen oder sind ungültig');
        response.status(400).json({ 'fehler': true, 'nachricht': 'Buchung nicht möglich. ' + helper.concatArray(errorMsgs) });
        return;
    }

    const buchungenDao = new BuchungenDao(request.app.locals.dbConnection);
    try {
        var obj = buchungenDao.create(daten.eventId, daten.kundeId, daten.anzahl, daten.zahlungsmethode);
        console.log('Service Buchungen: Neue Buchung erstellt, ID=' + obj.id);
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Buchungen: Fehler beim Erstellen der Buchung. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Eintrag ändern
serviceRouter.put('/buchungen', function(request, response) {
    console.log('Service Buchungen: Client requested Update einer bestehenden Buchung');

    var errorMsgs = [];
    if (helper.isUndefined(request.body.id))
        errorMsgs.push('ID fehlt');
    var daten = pruefeBuchungsdaten(request.body, errorMsgs);

    if (errorMsgs.length > 0) {
        console.log('Service Buchungen: Update nicht möglich, Daten fehlen oder sind ungültig');
        response.status(400).json({ 'fehler': true, 'nachricht': 'Funktion nicht möglich. ' + helper.concatArray(errorMsgs) });
        return;
    }

    const buchungenDao = new BuchungenDao(request.app.locals.dbConnection);
    try {
        var obj = buchungenDao.update(request.body.id, daten.eventId, daten.kundeId, daten.anzahl, daten.zahlungsmethode);
        console.log('Service Buchungen: Buchung geändert, ID=' + request.body.id);
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Buchungen: Fehler beim Ändern der Buchung. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Eintrag löschen
serviceRouter.delete('/buchungen/:id', function(request, response) {
    console.log('Service Buchungen: Client requested Löschung einer Buchung, ID=' + request.params.id);

    const buchungenDao = new BuchungenDao(request.app.locals.dbConnection);
    try {
        var obj = buchungenDao.loadById(request.params.id);
        buchungenDao.delete(request.params.id);
        console.log('Service Buchungen: Buchung gelöscht, ID=' + request.params.id);
        response.status(200).json({ 'gelöscht': true, 'eintrag': obj });
    } catch (ex) {
        console.error('Service Buchungen: Fehler beim Löschen der Buchung. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

module.exports = serviceRouter;