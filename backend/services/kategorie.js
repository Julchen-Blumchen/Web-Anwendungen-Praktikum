const helper = require("../helper.js");
const KategorieDao = require("../dao/kategorieDao.js");
const express = require("express");
var serviceRouter = express.Router();

console.log("-Service: Kategorie");

//Namen die von der Datenbank erlaubt sind (Achtung Check-Regel in der Tabelle beachten und ggf. anpassen)
const ERLAUBTE_KATEGORIEN = ["Sport", "Konzert", "Festival", "Comedy", "Theater", "Party", "Kultur", "Familie", "Food", "Bildung", "Sonstiges"];

//Gib einen Eintrag anhand der ID
serviceRouter.get("/kategorie/gib/:id", function (request, response) {
    console.log("Service Kategorie: Client requested einen Eintrag, ID=" + request.params.id);

    const kategorieDao = new KategorieDao(request.app.locals.dbConnection);
    try {
        var obj = kategorieDao.loadById(request.params.id);
        console.log("Service Kategorie: Eintrag geladen");
        response.status(200).json(obj);
    } catch (ex) {
        console.error("Service Kategorie: Fehler beim Laden des Eintrags. Exception aufgetreten: " + ex.message);
        response.status(400).json({ fehler: true, nachricht: ex.message });
    }
});

//Gib alle Einträge
serviceRouter.get("/kategorie/alle", function (request, response) {
    console.log("Service Kategorie: Client requested alle Einträge");

    const kategorieDao = new KategorieDao(request.app.locals.dbConnection);
    try {
        var arr = kategorieDao.loadAll();
        console.log('Service Kategorie: Einträge geladen, Anzahl=' + arr.length);
         response.status(200).json(arr);
    } catch (ex) {
        console.error('Service Kategorie: Fehler beim Laden aller Einträge. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Prüfe, ob Eintrag mit der angegebenen ID existiert
serviceRouter.get('/kategorie/existiert/:id', function(request, response) {
    console.log('Service Kategorie: Client requested Prüfung für ID=' + request.params.id);

    const kategorieDao = new KategorieDao(request.app.locals.dbConnection);
    try{
        var exists = kategorieDao.exists(request.params.id);
        console.log('Service Kategorie: Prüfung, ob Eintrag existiert mit ID=' + request.params.id + ', Ergebnis=' + exists);
        response.status(200).json({ 'ID': request.params.id, 'existiert': exists });
    } catch (ex) {
        console.error('Service Kategorie: Fehler beim Prüfen der Einträge. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Post-Request für einen neuen Eintrag
serviceRouter.post('/kategorie', function(request, response) {
    console.log('Service Kategorie: Client requested Neuer Eintrag');
    var errorMsgs = [];
    var name = null;

    if (helper.isUndefined(request.body.name) || String(request.body.name).trim() === ''){
        errorMsgs.push('Name fehlt');
    } else {
        name = String(request.body.name).trim();
        if (!ERLAUBTE_KATEGORIEN.includes(name))
            errorMsgs.push('Name "' + name + '" ist nicht erlaubt. Erlaubt sind Seitens Datenbank: ' + helper.concatArray(ERLAUBTE_KATEGORIEN));
    }

    if (errorMsgs.length > 0) {
        console.log('Service Kategorie: Eintrag nicht möglich, Daten fehlen oder sind ungültig');
        response.status(400).json({ 'fehler': true, 'nachricht': 'Eintrag nicht möglich. ' + helper.concatArray(errorMsgs) });
        return;
    }

    const kategorieDao = new KategorieDao(request.app.locals.dbConnection);
    try {
        var obj = kategorieDao.create(name);
        console.log('Service Kategorie: Neuer Eintrag erstellt');
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Kategorie: Fehler beim Erstellen des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Eintrag ändern
serviceRouter.put('/kategorie', function(request, response) {
    console.log('Service Kategorie: Client requested Update eines bestehenden Eintrags');
    
    var errorMsgs = [];
    var name = null;

    if (helper.isUndefined(request.body.id))
        errorMsgs.push('ID fehlt');

    if (helper.isUndefined(request.body.name) || String(request.body.name).trim() === '') {
        errorMsgs.push('Name fehlt');
    } else {
        name = String(request.body.name).trim();
        if (!ERLAUBTE_KATEGORIEN.includes(name))
            errorMsgs.push('Name "' + name + '" ist nicht erlaubt. Erlaubt sind seitens Datenbank: ' + helper.concatArray(ERLAUBTE_KATEGORIEN));
    }

    if (errorMsgs.length > 0) {
        console.log('Service Kategorie: Funktion nicht möglich, Daten fehlen oder sind ungültig');
        response.status(400).json({ 'fehler': true, 'nachricht': 'Funktion nicht möglich. Fehlende Daten: ' + helper.concatArray(errorMsgs) });
        return;
    }

    const kategorieDao = new KategorieDao(request.app.locals.dbConnection);
    try {
        var obj = kategorieDao.update(request.body.id, name);
        console.log('Service Kategorie: Eintrag geändert, ID=' + request.body.id);
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Kategorie: Fehler beim Ändern des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Eintrag löschen
serviceRouter.delete('/kategorie/:id', function(request, response) {
    console.log('Service Kategorie: Client requested Löschung eines Eintrags, ID=' + request.params.id);
    const kategorieDao = new KategorieDao(request.app.locals.dbConnection);
    try {
        var obj = kategorieDao.loadById(request.params.id);
        kategorieDao.delete(request.params.id);
        console.log('Service Kategorie: Eintrag gelöscht, ID=' + request.params.id);
        response.status(200).json({ 'gelöscht': true, 'eintrag': obj });
    } catch (ex) {
        console.error('Service Kategorie: Fehler beim Löschen des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

module.exports = serviceRouter;
    





