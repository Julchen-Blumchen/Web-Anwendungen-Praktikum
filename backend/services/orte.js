const helper = require("../helper.js");
const OrteDao = require("../dao/orteDao.js");
const express = require("express");
var serviceRouter = express.Router();

console.log("-Service: Orte");

//prüfen und bereinigen der Ortdaten aus dem Request
// Probleme in errorMsgs schreiben und bereinigte Daten zurückgeben
function pruefeOrtdaten(body, errorMsgs){
    var daten = { name:null, stadt:null, bundeslandId:null };

    if (helper.isUndefined(body.name) || String(body.name).trim() === '')
        errorMsgs.push('Name fehlt');
    else
        daten.name = String(body.name).trim();

    if (helper.isUndefined(body.stadt) || String(body.stadt).trim() === '')
        errorMsgs.push('Stadt fehlt');
    else
        daten.stadt = String(body.stadt).trim();

    if (helper.isUndefined(body.bundesland) || helper.isNull(body.bundesland)){
        errorMsgs.push('Bundesland fehlt');
    } else if (helper.isUndefined(body.bundesland.id) || !helper.isNumeric(body.bundesland.id)){
            errorMsgs.push('Bundesland gesetzt, aber ID fehlt oder ist keine Zahl');
    } else {
        //ID kommt in eigene Variable, request.body bleibt unverändert
        daten.bundeslandId = body.bundesland.id;
    }

    return daten;
}

//Gib einen Eintrag anhand der ID
serviceRouter.get("/orte/gib/:id", function (request, response) {
    console.log("Service Orte: Client requested einen Eintrag, ID=" + request.params.id);

    const orteDao = new OrteDao(request.app.locals.dbConnection);
    try {
        var obj = orteDao.loadById(request.params.id);
        console.log("Service Orte: Eintrag geladen");
        response.status(200).json(obj);
    } catch (ex) {
        console.error("Service Orte: Fehler beim Laden des Eintrags. Exception aufgetreten: " + ex.message);
        response.status(400).json({ fehler: true, nachricht: ex.message });
    }
});

//Gib alle Einträge
serviceRouter.get("/orte/alle", function (request, response) {
    console.log("Service Orte: Client requested alle Einträge");

    const orteDao = new OrteDao(request.app.locals.dbConnection);
    try {
        var arr = orteDao.loadAll();
        console.log('Service Orte: Einträge geladen, Anzahl=' + arr.length);
         response.status(200).json(arr);
    } catch (ex) {
        console.error('Service Orte: Fehler beim Laden aller Einträge. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Gib alle Orte eines Bundeslands (Für Filter Pfad für Startseite index)
serviceRouter.get('/orte/nachBundesland/:bundeslandId', function(request, response){
    console.log('Service Orte: Client requested alle Orte von Bundesland-ID=' + request.params.bundeslandId);

    const orteDao = new OrteDao(request.app.locals.dbConnection);
    try{
        var arr = orteDao.loadByBundesland(request.params.bundeslandId);
        console.log('Service Orte: Einträge geladen, Anzahl=' + arr.length);
        response.status(200).json(arr);
    } catch (ex){
        console.error('Service Orte: Fehler beim laden nach Bundesland. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Prüfe, ob Eintrag mit der angegebenen ID existiert
serviceRouter.get('/orte/existiert/:id', function(request, response) {
    console.log('Service Orte: Client requested Prüfung für ID=' + request.params.id);

    const orteDao = new OrteDao(request.app.locals.dbConnection);
    try{
        var exists = orteDao.exists(request.params.id);
        console.log('Service Orte: Prüfung, ob Eintrag existiert mit ID=' + request.params.id + ', Ergebnis=' + exists);
        response.status(200).json({ 'ID': request.params.id, 'existiert': exists });
    } catch (ex) {
        console.error('Service Kunden: Fehler beim Prüfen der Einträge. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Post-Request für einen neuen Eintrag
serviceRouter.post('/orte', function(request, response) {
    console.log('Service Orte: Client requested Neuer Eintrag');
    var errorMsgs = [];
    var daten = pruefeOrtdaten(request.body, errorMsgs);

    if (errorMsgs.length > 0) {
        console.log('Service Orte: Eintrag nicht möglich, Daten fehlen oder sind ungültig');
        response.status(400).json({ 'fehler': true, 'nachricht': 'Eintrag nicht möglich. ' + helper.concatArray(errorMsgs) });
        return;
    }

    const orteDao = new OrteDao(request.app.locals.dbConnection);
    try {
        var obj = orteDao.create(daten.name, daten.stadt, daten.bundeslandId);
        console.log('Service Orte: Neuer Eintrag erstellt');
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Orte: Fehler beim Erstellen des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Eintrag ändern
serviceRouter.put('/orte', function(request, response) {
    console.log('Service Orte: Client requested Update eines bestehenden Eintrags');
    
    var errorMsgs = [];
    if (helper.isUndefined(request.body.id))
        errorMsgs.push('ID fehlt');
    var daten = pruefeOrtdaten(request.body, errorMsgs);

    if (errorMsgs.length > 0) {
        console.log('Service Orte: Funktion nicht möglich, Daten fehlen oder sind ungültig');
        response.status(400).json({ 'fehler': true, 'nachricht': 'Funktion nicht möglich. Fehlende Daten: ' + helper.concatArray(errorMsgs) });
        return;
    }

    const orteDao = new OrteDao(request.app.locals.dbConnection);
    try {
        var obj = orteDao.update(request.body.id, daten.name, daten.stadt, daten.bundeslandId);
        console.log('Service Orte: Eintrag geändert, ID=' + request.body.id);
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Orte: Fehler beim Ändern des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Eintrag löschen
serviceRouter.delete('/orte/:id', function(request, response) {
    console.log('Service Orte: Client requested Löschung eines Eintrags, ID=' + request.params.id);
    const orteDao = new OrteDao(request.app.locals.dbConnection);
    try {
        var obj = orteDao.loadById(request.params.id);
        orteDao.delete(request.params.id);
        console.log('Service Orte: Eintrag gelöscht, ID=' + request.params.id);
        response.status(200).json({ 'gelöscht': true, 'eintrag': obj });
    } catch (ex) {
        console.error('Service Orte: Fehler beim Löschen des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

module.exports = serviceRouter;
    





