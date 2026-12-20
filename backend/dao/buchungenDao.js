const helper = require("../helper.js");
const EventsDao = require("./eventsDao.js");
const KundenDao = require("./kundenDao.js");

class BuchungenDao {
    constructor(dbConnection) {
        this._conn = dbConnection;
    }

    getConnection() {
        return this._conn;
    }

    //------------------------------------------------------
    // Ersetzt event_id und kunde_id durch die Objekte und
    // berechnet Gesamtpreis und MwSt. (wird NICHT gespeichert)
    _aufloesen(eintrag) {
        const eventsDao = new EventsDao(this._conn);
        const kundenDao = new KundenDao(this._conn);

        eintrag.event = eventsDao.loadById(eintrag.event_id);
        delete eintrag.event_id;

        eintrag.kunde = kundenDao.loadById(eintrag.kunde_id);
        delete eintrag.kunde_id;

        var gesamt = eintrag.event.preis_cent * eintrag.anzahl;
        var mwst = Math.round(gesamt * eintrag.event.mwst_prozent / (100 + eintrag.event.mwst_prozent));

        eintrag.gesamt_cent = gesamt;
        eintrag.mwst_cent = mwst;
        eintrag.netto_cent = gesamt - mwst;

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
        var sql = 'SELECT * FROM buchungen WHERE id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(id);

        if (helper.isUndefined(result))
            throw new Error('Buchung nicht gefunden mit ID=' + id);

        return this._aufloesen(result);
    }

    //------------------------------------------------------
    loadAll() {
        var sql = 'SELECT * FROM buchungen ORDER BY erstellt_am DESC, id DESC';
        var statement = this._conn.prepare(sql);
        var result = statement.all();

        return this._aufloesenListe(result);
    }

    //------------------------------------------------------
    loadByKunde(kundeId) {
        var sql = 'SELECT * FROM buchungen WHERE kunde_id=? ORDER BY erstellt_am DESC, id DESC';
        var statement = this._conn.prepare(sql);
        var result = statement.all(kundeId);

        return this._aufloesenListe(result);
    }

    //------------------------------------------------------
    loadByEvent(eventId) {
        var sql = 'SELECT * FROM buchungen WHERE event_id=? ORDER BY erstellt_am DESC, id DESC';
        var statement = this._conn.prepare(sql);
        var result = statement.all(eventId);

        return this._aufloesenListe(result);
    }

    //------------------------------------------------------
    exists(id) {
        var sql = 'SELECT COUNT(id) AS cnt FROM buchungen WHERE id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(id);

        if (result.cnt == 1)
            return true;

        return false;
    }

    //------------------------------------------------------
    // Prüft Event, Kunde und freie Plätze.
    // ignoreBuchungId: beim Ändern die eigene Buchung nicht mitzählen
    _pruefeBuchung(eventId, kundeId, anzahl, ignoreBuchungId = 0) {
        var eventsDao = new EventsDao(this._conn);
        var kundenDao = new KundenDao(this._conn);

        if (!eventsDao.exists(eventId))
            throw new Error('Event mit ID=' + eventId + ' existiert nicht.');
        if (!kundenDao.exists(kundeId))
            throw new Error('Kunde mit ID=' + kundeId + ' existiert nicht.');

        var plaetze = eventsDao.freiePlaetze(eventId, ignoreBuchungId);
        if (anzahl > plaetze.frei) {
            if (plaetze.frei <= 0)
                throw new Error('Das Event ist leider ausverkauft.');
            throw new Error('Nicht genug freie Plätze. Gewünscht: ' + anzahl + ', noch frei: ' + plaetze.frei + '.');
        }
    }

    //------------------------------------------------------
    // erstellt_am wird von der Datenbank gesetzt (DEFAULT CURRENT_TIMESTAMP)
    // Prüfung und Einfügen laufen direkt hintereinander (better-sqlite3 arbeitet synchron),
    // dadurch kann keine zweite Buchung dazwischen kommen.
    create(eventId = null, kundeId = null, anzahl = 1, zahlungsmethode = '') {
        try {
            this._pruefeBuchung(eventId, kundeId, anzahl);

            var sql = 'INSERT INTO buchungen (event_id, kunde_id, anzahl, zahlungsmethode) VALUES (?,?,?,?)';
            var statement = this._conn.prepare(sql);
            var params = [eventId, kundeId, anzahl, zahlungsmethode];
            var result = statement.run(params);

            if (result.changes != 1)
                throw new Error('Buchung konnte nicht angelegt werden. Daten: ' + params);

            return this.loadById(result.lastInsertRowid);
        } catch (ex) {
            if (ex.message.includes('CHECK'))
                throw new Error('Ungültige Werte: Anzahl muss zwischen 1 und 10 liegen, die Zahlungsmethode muss erlaubt sein.');
            throw ex;
        }
    }

    //------------------------------------------------------
    // erstellt_am bleibt beim Ändern unverändert
    update(id, eventId = null, kundeId = null, anzahl = 1, zahlungsmethode = '') {
        try {
            this._pruefeBuchung(eventId, kundeId, anzahl, id);

            var sql = 'UPDATE buchungen SET event_id=?, kunde_id=?, anzahl=?, zahlungsmethode=? WHERE id=?';
            var statement = this._conn.prepare(sql);
            var params = [eventId, kundeId, anzahl, zahlungsmethode, id];
            var result = statement.run(params);

            if (result.changes != 1)
                throw new Error('Buchung konnte nicht geändert werden. Gibt es die Buchung mit der ID=' + id + ' ?');

            return this.loadById(id);
        } catch (ex) {
            if (ex.message.includes('CHECK'))
                throw new Error('Ungültige Werte: Anzahl muss zwischen 1 und 10 liegen, die Zahlungsmethode muss erlaubt sein.');
            throw ex;
        }
    }

    //------------------------------------------------------
    delete(id) {
        try {
            var sql = 'DELETE FROM buchungen WHERE id=?';
            var statement = this._conn.prepare(sql);
            var result = statement.run(id);

            if (result.changes != 1)
                throw new Error('Buchung konnte nicht gelöscht werden. Gibt es die Buchung mit der ID=' + id + ' ?');

            return true;
        } catch (ex) {
            throw new Error('Buchung mit ID=' + id + ' konnte nicht gelöscht werden. Error: ' + ex.message);
        }
    }

    //------------------------------------------------------
    toString() {
        console.log('BuchungenDao [_conn=' + this._conn + ']');
    }
}

module.exports = BuchungenDao;