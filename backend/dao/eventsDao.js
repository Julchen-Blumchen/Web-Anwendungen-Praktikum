const helper = require("../helper.js");
const OrteDao = require("./orteDao.js");
const KategorieDao = require("./kategorieDao.js");

class EventsDao {
    constructor(dbConnection) {
        this._conn = dbConnection;
    }

    getConnection() {
        return this._conn;
    }

    //------------------------------------------------------
    // Ersetzt ort_id und kategorie_id durch komplette Objekte
    _aufloesen(eintrag) {
        const orteDao = new OrteDao(this._conn);
        const kategorieDao = new KategorieDao(this._conn);

        eintrag.ort = orteDao.loadById(eintrag.ort_id);
        delete eintrag.ort_id;

        eintrag.kategorie = kategorieDao.loadById(eintrag.kategorie_id);
        delete eintrag.kategorie_id;

        return eintrag;
    }

    //------------------------------------------------------
    _aufloesenListe(liste) {
        if (helper.isArrayEmpty(liste))
            return [];

        for (var i = 0; i < liste.length; i++)
            liste[i] = this._aufloesen(liste[i]);

        return liste;
    }

    //------------------------------------------------------
    loadById(id) {
        var sql = 'SELECT * FROM events WHERE id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(id);

        if (helper.isUndefined(result))
            throw new Error('Event nicht gefunden mit ID=' + id);

        return this._aufloesen(result);
    }

    //------------------------------------------------------
    loadAll() {
        var sql = 'SELECT * FROM events ORDER BY datum, id';
        var statement = this._conn.prepare(sql);
        var result = statement.all();

        return this._aufloesenListe(result);
    }

    //------------------------------------------------------
    loadByKategorie(kategorieId) {
        var sql = 'SELECT * FROM events WHERE kategorie_id=? ORDER BY datum, id';
        var statement = this._conn.prepare(sql);
        var result = statement.all(kategorieId);

        return this._aufloesenListe(result);
    }

    //------------------------------------------------------
    loadByOrt(ortId) {
        var sql = 'SELECT * FROM events WHERE ort_id=? ORDER BY datum, id';
        var statement = this._conn.prepare(sql);
        var result = statement.all(ortId);

        return this._aufloesenListe(result);
    }

    //------------------------------------------------------
    // Events mit Ort in einem best. Bundesland
    loadByBundesland(bundeslandId) {
        var sql = 'SELECT e.* FROM events e JOIN orte o ON e.ort_id = o.id WHERE o.bundesland_id=? ORDER BY e.datum, e.id';
        var statement = this._conn.prepare(sql);
        var result = statement.all(bundeslandId);

        return this._aufloesenListe(result);
    }

    //------------------------------------------------------
    // Plätze gesamt, gebucht und frei
    // ignoreBuchungId: eine eigene Buchung beim Ändern nicht mitzählen
    freiePlaetze(eventId, ignoreBuchungId = 0) {
        var sql = 'SELECT plaetze_gesamt FROM events WHERE id=?';
        var statement = this._conn.prepare(sql);
        var event = statement.get(eventId);

        if (helper.isUndefined(event))
            throw new Error('Event nicht gefunden mit ID=' + eventId);

        sql = 'SELECT COALESCE(SUM(anzahl), 0) AS gebucht FROM buchungen WHERE event_id=? AND id<>?';
        statement = this._conn.prepare(sql);
        var summe = statement.get(eventId, ignoreBuchungId);

        return {
            'event_id': Number(eventId),
            'plaetze_gesamt': event.plaetze_gesamt,
            'gebucht': summe.gebucht,
            'frei': event.plaetze_gesamt - summe.gebucht
        };
    }

    //------------------------------------------------------
    exists(id) {
        var sql = 'SELECT COUNT(id) AS cnt FROM events WHERE id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(id);

        if (result.cnt == 1)
            return true;

        return false;
    }

    //------------------------------------------------------
    // Prüft ob Ort und Kategorie existieren
    _pruefeVerweise(ortId, kategorieId) {
        var orteDao = new OrteDao(this._conn);
        var kategorieDao = new KategorieDao(this._conn);

        if (!orteDao.exists(ortId))
            throw new Error('Ort mit ID=' + ortId + ' existiert nicht.');
        if (!kategorieDao.exists(kategorieId))
            throw new Error('Kategorie mit ID=' + kategorieId + ' existiert nicht.');
    }

    //------------------------------------------------------
    create(name = '', beschreibung = '', datum = '', ortId = null, preisCent = 0, mwstProzent = 19, plaetzeGesamt = 0, bild = '', altBild = '', kategorieId = null) {
        try {
            this._pruefeVerweise(ortId, kategorieId);

            var sql = 'INSERT INTO events (name, beschreibung, datum, ort_id, preis_cent, mwst_prozent, plaetze_gesamt, bild, alt_bild, kategorie_id) VALUES (?,?,?,?,?,?,?,?,?,?)';
            var statement = this._conn.prepare(sql);
            var params = [name, beschreibung, datum, ortId, preisCent, mwstProzent, plaetzeGesamt, bild, altBild, kategorieId];
            var result = statement.run(params);

            if (result.changes != 1)
                throw new Error('Event konnte nicht angelegt werden. Daten: ' + params);

            return this.loadById(result.lastInsertRowid);
        } catch (ex) {
            if (ex.message.includes('CHECK'))
                throw new Error('Ungültige Werte: Preis und Plätze dürfen nicht negativ sein.');
            throw ex;
        }
    }

    //------------------------------------------------------
    update(id, name = '', beschreibung = '', datum = '', ortId = null, preisCent = 0, mwstProzent = 19, plaetzeGesamt = 0, bild = '', altBild = '', kategorieId = null) {
        try {
            this._pruefeVerweise(ortId, kategorieId);

            // Plätze dürfen nicht unter Zahl der schon gebuchten Tickets sinken!
            var plaetze = this.freiePlaetze(id);
            if (plaetzeGesamt < plaetze.gebucht)
                throw new Error('Plätze gesamt (' + plaetzeGesamt + ') dürfen nicht kleiner sein als die bereits gebuchten Tickets (' + plaetze.gebucht + ').');

            var sql = 'UPDATE events SET name=?, beschreibung=?, datum=?, ort_id=?, preis_cent=?, mwst_prozent=?, plaetze_gesamt=?, bild=?, alt_bild=?, kategorie_id=? WHERE id=?';
            var statement = this._conn.prepare(sql);
            var params = [name, beschreibung, datum, ortId, preisCent, mwstProzent, plaetzeGesamt, bild, altBild, kategorieId, id];
            var result = statement.run(params);

            if (result.changes != 1)
                throw new Error('Event konnte nicht geändert werden. Gibt es das Event mit der ID=' + id + ' ?');

            return this.loadById(id);
        } catch (ex) {
            if (ex.message.includes('CHECK'))
                throw new Error('Ungültige Werte: Preis und Plätze dürfen nicht negativ sein.');
            throw ex;
        }
    }

    //------------------------------------------------------
    delete(id) {
        try {
            var sql = 'DELETE FROM events WHERE id=?';
            var statement = this._conn.prepare(sql);
            var result = statement.run(id);

            if (result.changes != 1)
                throw new Error('Event konnte nicht gelöscht werden. Gibt es das Event mit der ID=' + id + ' ?');

            return true;
        } catch (ex) {
            if (ex.message.includes('FOREIGN KEY'))
                throw new Error('Event mit ID=' + id + ' kann nicht gelöscht werden, da noch Buchungen darauf verweisen.');
            throw new Error('Event mit ID=' + id + ' konnte nicht gelöscht werden. Error: ' + ex.message);
        }
    }

    //------------------------------------------------------
    toString() {
        console.log('EventsDao [_conn=' + this._conn + ']');
    }
}

module.exports = EventsDao;