const helper = require("../helper.js");
const KundenDao = require("./kundenDao.js");

class KontaktanfragenDao {
    constructor(dbConnection) {
        this._conn = dbConnection;
    }

    getConnection() {
        return this._conn;
    }

    //------------------------------------------------------
    // Ersetzt kunde_id durch komplettes Kunden-Objekt
    _aufloesen(eintrag) {
        const kundenDao = new KundenDao(this._conn);

        eintrag.kunde = kundenDao.loadById(eintrag.kunde_id);
        delete eintrag.kunde_id;

        return eintrag;
    }

    //------------------------------------------------------
    loadById(id) {
        var sql = 'SELECT * FROM kontaktanfragen WHERE id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(id);

        if (helper.isUndefined(result))
            throw new Error('Kontaktanfrage nicht gefunden mit ID=' + id);

        return this._aufloesen(result);
    }

    //------------------------------------------------------
    loadAll() {
        var sql = 'SELECT * FROM kontaktanfragen ORDER BY erstellt_am DESC, id DESC';
        var statement = this._conn.prepare(sql);
        var result = statement.all();

        if (helper.isArrayEmpty(result))
            return [];

        for (var i = 0; i < result.length; i++)
            result[i] = this._aufloesen(result[i]);

        return result;
    }

    //------------------------------------------------------
    // Alle Kontaktanfragen eines Kunden
    loadByKunde(kundeId) {
        var sql = 'SELECT * FROM kontaktanfragen WHERE kunde_id=? ORDER BY erstellt_am DESC, id DESC';
        var statement = this._conn.prepare(sql);
        var result = statement.all(kundeId);

        if (helper.isArrayEmpty(result))
            return [];

        for (var i = 0; i < result.length; i++)
            result[i] = this._aufloesen(result[i]);

        return result;
    }

    //------------------------------------------------------
    exists(id) {
        var sql = 'SELECT COUNT(id) AS cnt FROM kontaktanfragen WHERE id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(id);

        if (result.cnt == 1)
            return true;

        return false;
    }

    //------------------------------------------------------
    // erstellt_am wird von Datenbank gesetzt (DEFAULT CURRENT_TIMESTAMP)
    create(kundeId = null, nachricht = '') {
        var kundenDao = new KundenDao(this._conn);
        if (!kundenDao.exists(kundeId))
            throw new Error('Kunde mit ID=' + kundeId + ' existiert nicht.');

        var sql = 'INSERT INTO kontaktanfragen (kunde_id, nachricht) VALUES (?,?)';
        var statement = this._conn.prepare(sql);
        var params = [kundeId, nachricht];
        var result = statement.run(params);

        if (result.changes != 1)
            throw new Error('Kontaktanfrage konnte nicht angelegt werden. Daten: ' + params);

        return this.loadById(result.lastInsertRowid);
    }

    //------------------------------------------------------
    // erstellt_am bleibt beim Ändern unverändert
    update(id, kundeId = null, nachricht = '') {
        var kundenDao = new KundenDao(this._conn);
        if (!kundenDao.exists(kundeId))
            throw new Error('Kunde mit ID=' + kundeId + ' existiert nicht.');

        var sql = 'UPDATE kontaktanfragen SET kunde_id=?, nachricht=? WHERE id=?';
        var statement = this._conn.prepare(sql);
        var params = [kundeId, nachricht, id];
        var result = statement.run(params);

        if (result.changes != 1)
            throw new Error('Kontaktanfrage konnte nicht geändert werden. Gibt es die Kontaktanfrage mit der ID=' + id + ' ?');

        return this.loadById(id);
    }

    //------------------------------------------------------
    delete(id) {
        try {
            var sql = 'DELETE FROM kontaktanfragen WHERE id=?';
            var statement = this._conn.prepare(sql);
            var result = statement.run(id);

            if (result.changes != 1)
                throw new Error('Kontaktanfrage konnte nicht gelöscht werden. Gibt es die Kontaktanfrage mit der ID=' + id + ' ?');

            return true;
        } catch (ex) {
            throw new Error('Kontaktanfrage mit ID=' + id + ' konnte nicht gelöscht werden. Error: ' + ex.message);
        }
    }

    //------------------------------------------------------
    toString() {
        console.log('KontaktanfragenDao [_conn=' + this._conn + ']');
    }
}

module.exports = KontaktanfragenDao;