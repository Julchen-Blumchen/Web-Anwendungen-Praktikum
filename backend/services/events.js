const helper = require('../helper.js');
const EventsDao = require('../dao/eventsDao.js');
const express = require('express');
var serviceRouter = express.Router();

console.log('-Service: Events');

// Ist Wert eine ganze Zahl (auch als Text, z.B. "5")?
function istGanzzahl(val) {
    if (helper.isUndefined(val) || helper.isNull(val) || String(val).trim() === '')
        return false;
    return Number.isInteger(Number(String(val)));
}

// Datum im Format JJJJ-MM-TT und wirklich vorhanden prüfen
function istGueltigesDatum(val) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(val))
        return false;
    return helper.parseSQLDateTimeString(val) !== null;
}

// Daten aus Request prüfen und bereinigen
// Probleme in errorMsgs schreiben und bereinigte Daten zurückgeben
function pruefeEventdaten(body, errorMsgs) {
    var daten = {
        name: null, beschreibung: null, datum: null, ortId: null, preisCent: null,
        mwstProzent: 19, plaetzeGesamt: null, bild: null, altBild: null, kategorieId: null
    };

    if (helper.isUndefined(body.name) || String(body.name).trim() === '')
        errorMsgs.push('Name fehlt');
    else
        daten.name = String(body.name).trim();

    if (helper.isUndefined(body.beschreibung) || String(body.beschreibung).trim() === '')
        errorMsgs.push('Beschreibung fehlt');
    else
        daten.beschreibung = String(body.beschreibung).trim();

    if (helper.isUndefined(body.datum) || String(body.datum).trim() === '') {
        errorMsgs.push('Datum fehlt');
    } else {
        daten.datum = String(body.datum).trim();
        if (!istGueltigesDatum(daten.datum))
            errorMsgs.push('Datum "' + daten.datum + '" ist ungültig, erwartet wird das Format JJJJ-MM-TT, z.B. 2026-08-15');
    }

    if (helper.isUndefined(body.ort) || helper.isNull(body.ort)) {
        errorMsgs.push('Ort fehlt');
    } else if (!istGanzzahl(body.ort.id)) {
        errorMsgs.push('Ort gesetzt, aber ID fehlt oder ist keine Zahl');
    } else {
        daten.ortId = Number(body.ort.id);
    }

    if (helper.isUndefined(body.kategorie) || helper.isNull(body.kategorie)) {
        errorMsgs.push('Kategorie fehlt');
    } else if (!istGanzzahl(body.kategorie.id)) {
        errorMsgs.push('Kategorie gesetzt, aber ID fehlt oder ist keine Zahl');
    } else {
        daten.kategorieId = Number(body.kategorie.id);
    }

    if (helper.isUndefined(body.preis_cent)) {
        errorMsgs.push('preis_cent fehlt');
    } else if (!istGanzzahl(body.preis_cent) || Number(body.preis_cent) < 0) {
        errorMsgs.push('preis_cent muss eine ganze Zahl >= 0 sein (Cent, z.B. 5990)');
    } else {
        daten.preisCent = Number(body.preis_cent);
    }

    // mwst_prozent angeben optional --> default = 19
    if (!helper.isUndefined(body.mwst_prozent) && !helper.isNull(body.mwst_prozent) && String(body.mwst_prozent).trim() !== '') {
        if (!istGanzzahl(body.mwst_prozent) || Number(body.mwst_prozent) < 0 || Number(body.mwst_prozent) > 100)
            errorMsgs.push('mwst_prozent muss eine ganze Zahl zwischen 0 und 100 sein');
        else
            daten.mwstProzent = Number(body.mwst_prozent);
    }

    if (helper.isUndefined(body.plaetze_gesamt)) {
        errorMsgs.push('plaetze_gesamt fehlt');
    } else if (!istGanzzahl(body.plaetze_gesamt) || Number(body.plaetze_gesamt) < 0) {
        errorMsgs.push('plaetze_gesamt muss eine ganze Zahl >= 0 sein');
    } else {
        daten.plaetzeGesamt = Number(body.plaetze_gesamt);
    }

    if (helper.isUndefined(body.bild) || String(body.bild).trim() === '')
        errorMsgs.push('Bild fehlt');
    else
        daten.bild = String(body.bild).trim();

    if (helper.isUndefined(body.alt_bild) || String(body.alt_bild).trim() === '')
        errorMsgs.push('alt_bild fehlt');
    else
        daten.altBild = String(body.alt_bild).trim();

    return daten;
}

//Gib einen Eintrag anhand der ID
serviceRouter.get('/events/gib/:id', function(request, response) {
    console.log('Service Events: Client requested einen Eintrag, ID=' + request.params.id);

    const eventsDao = new EventsDao(request.app.locals.dbConnection);
    try {
        var obj = eventsDao.loadById(request.params.id);
        console.log('Service Events: Eintrag geladen');
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Events: Fehler beim Laden des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Gib alle Einträge
serviceRouter.get('/events/alle', function(request, response) {
    console.log('Service Events: Client requested alle Einträge');

    const eventsDao = new EventsDao(request.app.locals.dbConnection);
    try {
        var arr = eventsDao.loadAll();
        console.log('Service Events: Einträge geladen, Anzahl=' + arr.length);
        response.status(200).json(arr);
    } catch (ex) {
        console.error('Service Events: Fehler beim Laden aller Einträge. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Gib alle Events einer Kategorie
serviceRouter.get('/events/nachKategorie/:kategorieId', function(request, response) {
    console.log('Service Events: Client requested alle Events der Kategorie-ID=' + request.params.kategorieId);

    const eventsDao = new EventsDao(request.app.locals.dbConnection);
    try {
        var arr = eventsDao.loadByKategorie(request.params.kategorieId);
        console.log('Service Events: Einträge geladen, Anzahl=' + arr.length);
        response.status(200).json(arr);
    } catch (ex) {
        console.error('Service Events: Fehler beim Laden nach Kategorie. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Gib alle Events an einem Ort
serviceRouter.get('/events/nachOrt/:ortId', function(request, response) {
    console.log('Service Events: Client requested alle Events des Ort-ID=' + request.params.ortId);

    const eventsDao = new EventsDao(request.app.locals.dbConnection);
    try {
        var arr = eventsDao.loadByOrt(request.params.ortId);
        console.log('Service Events: Einträge geladen, Anzahl=' + arr.length);
        response.status(200).json(arr);
    } catch (ex) {
        console.error('Service Events: Fehler beim Laden nach Ort. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Gib alle Events in einem Bundesland
serviceRouter.get('/events/nachBundesland/:bundeslandId', function(request, response) {
    console.log('Service Events: Client requested alle Events des Bundesland-ID=' + request.params.bundeslandId);

    const eventsDao = new EventsDao(request.app.locals.dbConnection);
    try {
        var arr = eventsDao.loadByBundesland(request.params.bundeslandId);
        console.log('Service Events: Einträge geladen, Anzahl=' + arr.length);
        response.status(200).json(arr);
    } catch (ex) {
        console.error('Service Events: Fehler beim Laden nach Bundesland. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Gib die freien Plätze eines Events
serviceRouter.get('/events/freiePlaetze/:id', function(request, response) {
    console.log('Service Events: Client requested freie Plätze, Event-ID=' + request.params.id);

    const eventsDao = new EventsDao(request.app.locals.dbConnection);
    try {
        var obj = eventsDao.freiePlaetze(request.params.id);
        console.log('Service Events: Freie Plätze berechnet, frei=' + obj.frei);
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Events: Fehler bei den freien Plätzen. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Prüfe ob ein Eintrag mit angegebener ID existiert
serviceRouter.get('/events/existiert/:id', function(request, response) {
    console.log('Service Events: Client requested Prüfung für ID=' + request.params.id);

    const eventsDao = new EventsDao(request.app.locals.dbConnection);
    try {
        var exists = eventsDao.exists(request.params.id);
        console.log('Service Events: Prüfung, ob Eintrag existiert mit ID=' + request.params.id + ', Ergebnis=' + exists);
        response.status(200).json({ 'id': request.params.id, 'existiert': exists });
    } catch (ex) {
        console.error('Service Events: Fehler bei der Prüfung. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Post-Request für einen neuen Eintrag
serviceRouter.post('/events', function(request, response) {
    console.log('Service Events: Client requested neuen Eintrag');

    var errorMsgs = [];
    var daten = pruefeEventdaten(request.body, errorMsgs);

    if (errorMsgs.length > 0) {
        console.log('Service Events: Eintrag nicht möglich, Daten fehlen oder sind ungültig');
        response.status(400).json({ 'fehler': true, 'nachricht': 'Eintrag nicht möglich. ' + helper.concatArray(errorMsgs) });
        return;
    }

    const eventsDao = new EventsDao(request.app.locals.dbConnection);
    try {
        var obj = eventsDao.create(daten.name, daten.beschreibung, daten.datum, daten.ortId, daten.preisCent, daten.mwstProzent, daten.plaetzeGesamt, daten.bild, daten.altBild, daten.kategorieId);
        console.log('Service Events: Neuer Eintrag erstellt');
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Events: Fehler beim Erstellen des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Eintrag ändern
serviceRouter.put('/events', function(request, response) {
    console.log('Service Events: Client requested Update eines bestehenden Eintrags');

    var errorMsgs = [];
    if (helper.isUndefined(request.body.id))
        errorMsgs.push('ID fehlt');
    var daten = pruefeEventdaten(request.body, errorMsgs);

    if (errorMsgs.length > 0) {
        console.log('Service Events: Update nicht möglich, Daten fehlen oder sind ungültig');
        response.status(400).json({ 'fehler': true, 'nachricht': 'Funktion nicht möglich. ' + helper.concatArray(errorMsgs) });
        return;
    }

    const eventsDao = new EventsDao(request.app.locals.dbConnection);
    try {
        var obj = eventsDao.update(request.body.id, daten.name, daten.beschreibung, daten.datum, daten.ortId, daten.preisCent, daten.mwstProzent, daten.plaetzeGesamt, daten.bild, daten.altBild, daten.kategorieId);
        console.log('Service Events: Eintrag geändert, ID=' + request.body.id);
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Events: Fehler beim Ändern des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Eintrag löschen
serviceRouter.delete('/events/:id', function(request, response) {
    console.log('Service Events: Client requested Löschung eines Eintrags, ID=' + request.params.id);

    const eventsDao = new EventsDao(request.app.locals.dbConnection);
    try {
        var obj = eventsDao.loadById(request.params.id);
        eventsDao.delete(request.params.id);
        console.log('Service Events: Eintrag gelöscht, ID=' + request.params.id);
        response.status(200).json({ 'gelöscht': true, 'eintrag': obj });
    } catch (ex) {
        console.error('Service Events: Fehler beim Löschen des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

module.exports = serviceRouter;