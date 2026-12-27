const helper = require("../helper.js");
const KundenDao = require("../dao/kundenDao.js");
const express = require("express");
var serviceRouter = express.Router();

console.log("-Service: Kunden");

//Namen die von der Datenbank erlaubt sind (Achtung Check-Regel in der Tabelle beachten und ggf. anpassen)
const ERLAUBTE_ANREDEN = ['frau', 'herr', 'divers', 'keine-angabe'];

//prüfen und bereinigen der Kundendaten aus dem Request
// Probleme in errorMsgs schreiben und bereinigte Daten zurückgeben
function pruefeKundendaten(body, errorMsgs){
    var daten = {anrede: null, vorname: null, nachname: null, email: null};

    //Anrede ist optional, wenn die fehlt oder leer ist, soll mit NULL in DB gespeichert werden
    if (helper.isUndefined(body.anrede) || helper.isNull(body.anrede) || String(body.anrede).trim() === ''){
        daten.anrede = null;
    } else {
        daten.anrede = String(body.anrede).trim();
        if(!ERLAUBTE_ANREDEN.includes(daten.anrede))
            errorMsgs.push('Anrede "' + daten.anrede + '" ist nicht erlaubt. Erlaubt seitens Datenbank: ' + helper.concatArray(ERLAUBTE_ANREDEN));
    }

    if (helper.isUndefined(body.vorname) || String(body.vorname).trim() === '')
        errorMsgs.push('Vorname fehlt');
    else
        daten.vorname = String(body.vorname).trim();

    if (helper.isUndefined(body.nachname) || String(body.nachname).trim() === '')
        errorMsgs.push('Nachname fehlt');
    else
        daten.nachname = String(body.nachname).trim();

    if (helper.isUndefined(body.email) || String(body.email).trim() === ''){
        errorMsgs.push('E-Mail fehlt');
    } else {
        daten.email = String(body.email).trim();
        if (!helper.isEmail(daten.email))
            errorMsgs.push('E-Mail Adresse "' + daten.email + '" ist ungültig');
    }

    return daten;
}


//Gib einen Eintrag anhand der ID
serviceRouter.get("/kunden/gib/:id", function (request, response) {
    console.log("Service Kunden: Client requested einen Eintrag, ID=" + request.params.id);

    const kundenDao = new KundenDao(request.app.locals.dbConnection);
    try {
        var obj = kundenDao.loadById(request.params.id);
        console.log("Service Kunden: Eintrag geladen");
        response.status(200).json(obj);
    } catch (ex) {
        console.error("Service Kunden: Fehler beim Laden des Eintrags. Exception aufgetreten: " + ex.message);
        response.status(400).json({ fehler: true, nachricht: ex.message });
    }
});

//Gib alle Einträge
serviceRouter.get("/Kunden/alle", function (request, response) {
    console.log("Service Kunden: Client requested alle Einträge");

    const kundenDao = new KundenDao(request.app.locals.dbConnection);
    try {
        var arr = kundenDao.loadAll();
        console.log('Service Kunden: Einträge geladen, Anzahl=' + arr.length);
         response.status(200).json(arr);
    } catch (ex) {
        console.error('Service Kunden: Fehler beim Laden aller Einträge. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Gib Kunden anhand der Mail-Adresse
serviceRouter.get('/kunden/nachEmail/:email', function(request, response) {
    console.log('Service Kunden: Client requested Kunde mit E-Mail=' + request.params.email);

    const kundenDao = new KundenDao(request.app.locals.dbConnection);
    try{
        var obj = kundenDao.loadByEmail(request.params.email);
        console.log('Service Kunden: Eintrag geladen');
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Kunden: Fehler beim Lader nach E-Mail. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Prüfe, ob Eintrag mit der angegebenen ID existiert
serviceRouter.get('/kunden/existiert/:id', function(request, response) {
    console.log('Service Kunden: Client requested Prüfung für ID=' + request.params.id);

    const kundenDao = new KundenDao(request.app.locals.dbConnection);
    try{
        var exists = kundenDao.exists(request.params.id);
        console.log('Service Kunden: Prüfung, ob Eintrag existiert mit ID=' + request.params.id + ', Ergebnis=' + exists);
        response.status(200).json({ 'ID': request.params.id, 'existiert': exists });
    } catch (ex) {
        console.error('Service Kunden: Fehler beim Prüfen der Einträge. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Post-Request für einen neuen Eintrag
serviceRouter.post('/kunden', function(request, response) {
    console.log('Service Kunden: Client requested Neuer Eintrag');
    var errorMsgs = [];
    var daten = pruefeKundendaten(request.body, errorMsgs);

    if (errorMsgs.length > 0){
        console.log('Service Kunden: Eintrag nicht möglich. Daten fehlen oder sind ungültig');
        response.status(400).json({ 'fehler': true, 'nachricht': 'Eintrag nicht möglich. ' + helper.concatArray(errorMsgs) });
        return;
    }

    const kundenDao = new KundenDao(request.app.locals.dbConnection);
    try {
        var obj = kundenDao.create(daten.anrede, daten.vorname, daten.nachname, daten.email);
        console.log('Service Kunden: Neuer Eintrag erstellt');
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Kunden: Fehler beim Erstellen des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Eintrag ändern
serviceRouter.put('/kunden', function(request, response) {
    console.log('Service Kunden: Client requested Update eines bestehenden Eintrags');
    
    var errorMsgs = [];

    if (helper.isUndefined(request.body.id))
        errorMsgs.push('ID fehlt');
    var daten = pruefeKundendaten(request.body, errorMsgs);

    if (errorMsgs.length > 0) {
        console.log('Service Kunden: Funktion nicht möglich, Daten fehlen oder sind ungültig');
        response.status(400).json({ 'fehler': true, 'nachricht': 'Funktion nicht möglich ' + helper.concatArray(errorMsgs) });
        return;
    }

    const kundenDao = new KundenDao(request.app.locals.dbConnection);
    try {
        var obj = kundenDao.update(request.body.id, daten.anrede, daten.vorname, daten.nachname, daten.email);
        console.log('Service Kunden: Eintrag geändert, ID=' + request.body.id);
        response.status(200).json(obj);
    } catch (ex) {
        console.error('Service Kunden: Fehler beim Ändern des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

//Eintrag löschen
serviceRouter.delete('/kunden/:id', function(request, response) {
    console.log('Service Kunden: Client requested Löschung eines Eintrags, ID=' + request.params.id);
    const kundenDao = new KundenDao(request.app.locals.dbConnection);
    try {
        var obj = kundenDao.loadById(request.params.id);
        kundenDao.delete(request.params.id);
        console.log('Service Kunden: Eintrag gelöscht, ID=' + request.params.id);
        response.status(200).json({ 'gelöscht': true, 'eintrag': obj });
    } catch (ex) {
        console.error('Service Kunden: Fehler beim Löschen des Eintrags. Exception aufgetreten: ' + ex.message);
        response.status(400).json({ 'fehler': true, 'nachricht': ex.message });
    }
});

module.exports = serviceRouter;
    





