const helper = require('../helper.js');
const BundeslaenderDao = require('../dao/bundeslaenderDao.js');
const express = require('express');
var serviceRouter = express.Router();

console.log('-Service: Bundeslaender');

//Gib einen Eintrag anhand der ID
serviceRouter.get('/bundeslaender/gib/:id', function(request, response) {
    console.log('Service Bundeslaender: Client requested einen Eintrag, ID=' + request.params.id);

    const bundeslaenderDao = new BundeslaenderDao(request.app.locals.dbConnection);
    try{
        var obj = bundeslaenderDao.loadById(request.params.id);
        console.log('Service Bundeslaender: Record loaded');
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Bundeslaender: Fehler beim Laden des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Gib alle Einträge
serviceRouter.get('/bundeslaender/alle', function(request, response) {
    console.log('Service Bundeslaender: Client requested alle Eintraege');

    const bundeslaenderDao = new BundeslaenderDao(request.app.locals.dbConnection);
    try{
        var arr = bundeslaenderDao.loadAll();
        console.log('Service Bundeslaender: Einträge geladen, Anzahl=' + arr.length);
        response.status(200).json(arr);
    } catch (ex) {
        console.error('Service Bundeslaender: Fehler beim Laden aller Einträge. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Prüfe ob ein Eintrag mit der angegebenen ID existiert
serviceRouter.get('/bundeslaender/existiert/:id', function(request, response) {
    console.log('Service Bundeslaender: Client requested Prüfung für ID=' + request.params.id);

    const bundeslaenderDao = new BundeslaenderDao(request.app.locals.dbConnection);
    try{
        var exists = bundeslaenderDao.exists(request.params.id);
        console.log('Service Bundeslaender: Prüfung, ob Eintrag existiert mit ID=' + request.params.id + ', Ergebnis=' + exists);
        response.status(200).json({ 'ID': request.params.id, 'existiert': exists });
    } catch (ex) {
        console.error('Service Bundeslaender: Fehler beim Prüfen der Einträge. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Post-Request für einen neuen Eintrag
serviceRouter.post('/bundeslaender', function(request, response) {
    console.log('Service Bundeslaender: Client requested Neuer Eintrag');
    var errorMsgs = [];
    if (helper.isUndefined(request.body.name) || String(request.body.name).trim() === '')
        errorMsgs.push('Name fehlt');

    if (errorMsgs.length > 0) {
        console.log('Service Bundeslaender: Eintrag nicht möglich, Daten fehlen');
        response.status(400).json({ 'fehler': true, 'nachricht': 'Eintrag nicht möglich. Fehlende Daten: ' + helper.concatArray(errorMsgs) });
        return;
    }

    const bundeslaenderDao = new BundeslaenderDao(request.app.locals.dbConnection);
    try {
        var obj = bundeslaenderDao.create(String(request.body.name).trim());
        console.log('Service Bundeslaender: Neuer Eintrag erstellt');
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Bundeslaender: Fehler beim Erstellen des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Eintrag ändern
serviceRouter.put('/bundeslaender', function(request, response) {
    console.log('Service Bundeslaender: Client requested Update eines bestehenden Eintrags');
    
    var errorMsgs = [];
    if (helper.isUndefined(request.body.id))
        errorMsgs.push('ID fehlt');
    if (helper.isUndefined(request.body.name) || String(request.body.name).trim() === '')
        errorMsgs.push('Name fehlt');

    if (errorMsgs.length > 0) {
        console.log('Service Bundeslaender: Funktion nicht möglich, Daten fehlen');
        response.status(400).json({ 'fehler': true, 'nachricht': 'Funktion nicht möglich. Fehlende Daten: ' + helper.concatArray(errorMsgs) });
        return;
    }

    const bundeslaenderDao = new BundeslaenderDao(request.app.locals.dbConnection);
    try {
        var obj = bundeslaenderDao.update(request.body.id, String(request.body.name).trim());
        console.log('Service Bundeslaender: Eintrag geändert, ID=' + request.body.id);
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Bundeslaender: Fehler beim Ändern des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Eintrag löschen
serviceRouter.delete('/bundeslaender/:id', function(request, response) {
    console.log('Service Bundeslaender: Client requested Löschung eines Eintrags, ID=' + request.params.id);
    const bundeslaenderDao = new BundeslaenderDao(request.app.locals.dbConnection);
    try {
        var obj = bundeslaenderDao.loadById(request.params.id);
        bundeslaenderDao.delete(request.params.id);
        console.log('Service Bundeslaender: Eintrag gelöscht, ID=' + request.params.id);
        response.status(200).json({ 'gelöscht': true, 'eintrag': obj });
    } catch (ex) {
        console.error('Service Bundeslaender: Fehler beim Löschen des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

module.exports = serviceRouter;
