const helper = require('../helper.js');
const KontaktanfragenDao = require('../dao/kontaktanfragenDao.js');
const express = require('express');
var serviceRouter = express.Router();

console.log('-Service: Kontaktanfragen');

const MAX_LAENGE_NACHRICHT = 2000;

// Ist der Wert eine ganze Zahl (auch als Text, z.B. "5")?
function istGanzzahl(val) {
    if (helper.isUndefined(val) || helper.isNull(val) || String(val).trim() === '')
        return false;
    return Number.isInteger(Number(String(val)));
}

// Daten aus Request prüfen und bereinigen
function pruefeKontaktdaten(body, errorMsgs) {
    var daten = { kundeId: null, nachricht: null };

    if (helper.isUndefined(body.kunde) || helper.isNull(body.kunde)) {
        errorMsgs.push('Kunde fehlt');
    } else if (!istGanzzahl(body.kunde.id)) {
        errorMsgs.push('Kunde gesetzt, aber ID fehlt oder ist keine Zahl');
    } else {
        daten.kundeId = Number(body.kunde.id);
    }

    if (helper.isUndefined(body.nachricht) || String(body.nachricht).trim() === '') {
        errorMsgs.push('Nachricht fehlt');
    } else {
        daten.nachricht = String(body.nachricht).trim();
        if (daten.nachricht.length > MAX_LAENGE_NACHRICHT)
            errorMsgs.push('Nachricht ist zu lang (maximal ' + MAX_LAENGE_NACHRICHT + ' Zeichen)');
    }

    return daten;
}

//Gib einen Eintrag anhand der ID
serviceRouter.get('/kontaktanfragen/gib/:id', function(request, response) {
    console.log('Service Kontaktanfragen: Client requested einen Eintrag, ID=' + request.params.id);

    const kontaktanfragenDao = new KontaktanfragenDao(request.app.locals.dbConnection);
    try {
        var obj = kontaktanfragenDao.loadById(request.params.id);
        console.log('Service Kontaktanfragen: Eintrag geladen');
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Kontaktanfragen: Fehler beim Laden des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Gib alle Einträge
serviceRouter.get('/kontaktanfragen/alle', function(request, response) {
    console.log('Service Kontaktanfragen: Client requested alle Einträge');

    const kontaktanfragenDao = new KontaktanfragenDao(request.app.locals.dbConnection);
    try {
        var arr = kontaktanfragenDao.loadAll();
        console.log('Service Kontaktanfragen: Einträge geladen, Anzahl=' + arr.length);
        response.status(200).json(arr);
    } catch (ex) {
        console.error('Service Kontaktanfragen: Fehler beim Laden aller Einträge. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Gib alle Kontaktanfragen eines Kunden
serviceRouter.get('/kontaktanfragen/nachKunde/:kundeId', function(request, response) {
    console.log('Service Kontaktanfragen: Client requested alle Einträge von Kunde-ID=' + request.params.kundeId);

    const kontaktanfragenDao = new KontaktanfragenDao(request.app.locals.dbConnection);
    try {
        var arr = kontaktanfragenDao.loadByKunde(request.params.kundeId);
        console.log('Service Kontaktanfragen: Einträge geladen, Anzahl=' + arr.length);
        response.status(200).json(arr);
    } catch (ex) {
        console.error('Service Kontaktanfragen: Fehler beim Laden nach Kunde. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Prüfe ob ein Eintrag mit angegebener ID existiert
serviceRouter.get('/kontaktanfragen/existiert/:id', function(request, response) {
    console.log('Service Kontaktanfragen: Client requested Prüfung für ID=' + request.params.id);

    const kontaktanfragenDao = new KontaktanfragenDao(request.app.locals.dbConnection);
    try {
        var exists = kontaktanfragenDao.exists(request.params.id);
        console.log('Service Kontaktanfragen: Prüfung, ob Eintrag existiert mit ID=' + request.params.id + ', Ergebnis=' + exists);
        response.status(200).json({ 'id': request.params.id, 'existiert': exists });
    } catch (ex) {
        console.error('Service Kontaktanfragen: Fehler bei der Prüfung. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Post-Request für einen neuen Eintrag
serviceRouter.post('/kontaktanfragen', function(request, response) {
    console.log('Service Kontaktanfragen: Client requested neuen Eintrag');

    var errorMsgs = [];
    var daten = pruefeKontaktdaten(request.body, errorMsgs);

    if (errorMsgs.length > 0) {
        console.log('Service Kontaktanfragen: Eintrag nicht möglich, Daten fehlen oder sind ungültig');
        response.status(400).json({ 'fehler': true, 'nachricht': 'Eintrag nicht möglich. ' + helper.concatArray(errorMsgs) });
        return;
    }

    const kontaktanfragenDao = new KontaktanfragenDao(request.app.locals.dbConnection);
    try {
        var obj = kontaktanfragenDao.create(daten.kundeId, daten.nachricht);
        console.log('Service Kontaktanfragen: Neuer Eintrag erstellt');
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Kontaktanfragen: Fehler beim Erstellen des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Eintrag ändern
serviceRouter.put('/kontaktanfragen', function(request, response) {
    console.log('Service Kontaktanfragen: Client requested Update eines bestehenden Eintrags');

    var errorMsgs = [];
    if (helper.isUndefined(request.body.id))
        errorMsgs.push('ID fehlt');
    var daten = pruefeKontaktdaten(request.body, errorMsgs);

    if (errorMsgs.length > 0) {
        console.log('Service Kontaktanfragen: Update nicht möglich, Daten fehlen oder sind ungültig');
        response.status(400).json({ 'fehler': true, 'nachricht': 'Funktion nicht möglich. ' + helper.concatArray(errorMsgs) });
        return;
    }

    const kontaktanfragenDao = new KontaktanfragenDao(request.app.locals.dbConnection);
    try {
        var obj = kontaktanfragenDao.update(request.body.id, daten.kundeId, daten.nachricht);
        console.log('Service Kontaktanfragen: Eintrag geändert, ID=' + request.body.id);
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Kontaktanfragen: Fehler beim Ändern des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Eintrag löschen
serviceRouter.delete('/kontaktanfragen/:id', function(request, response) {
    console.log('Service Kontaktanfragen: Client requested Löschung eines Eintrags, ID=' + request.params.id);

    const kontaktanfragenDao = new KontaktanfragenDao(request.app.locals.dbConnection);
    try {
        var obj = kontaktanfragenDao.loadById(request.params.id);
        kontaktanfragenDao.delete(request.params.id);
        console.log('Service Kontaktanfragen: Eintrag gelöscht, ID=' + request.params.id);
        response.status(200).json({ 'gelöscht': true, 'eintrag': obj });
    } catch (ex) {
        console.error('Service Kontaktanfragen: Fehler beim Löschen des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

module.exports = serviceRouter;