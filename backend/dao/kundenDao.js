const helper = require("../helper.js");

class KundenDao {
    constructor(dbConnection) {
        this._conn = dbConnection;
    }

    getConnection() {
        return this._conn;
    }

    //funktionen
    //------------------------------------------------------
    loadById(id) {
        var sql = 'SELECT * FROM kunden WHERE id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(id);
        
        if (helper.isUndefined(result))
            throw new Error('Kunde nicht gefunden mit ID= ' + id);

        return result;
    }

    //------------------------------------------------------
    loadAll() {
        var sql = 'SELECT * FROM kunden';
        var statement = this._conn.prepare(sql);
        var result = statement.all();

        if (helper.isArrayEmpty(result))
            return [];

        return result;
    }

    //------------------------------------------------------
    //Kunde anhand der Mail finden (groß-kleinschreibung egal, wegen COLLATE NOCASE)
    loadByEmail(email){
        var sql = 'SELECT * FROM kunden WHERE email=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(email);

        if (helper.isUndefined(result))
            throw new Error('Kein Kunde gefunden mit der E-Mail-Adresse ' + email);

        return result;
    }

    //------------------------------------------------------
    exists(id) {
        var sql = 'SELECT COUNT(id) AS cnt FROM kunden WHERE id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(id);

        if (result.cnt == 1)
            return true;

        return false;
    }

    //------------------------------------------------------
    create(anrede = null, vorname = '', nachname = '', email = '') {
        try {
            var sql = 'INSERT INTO kunden (anrede, vorname, nachname, email) VALUES (?,?,?,?)';
            var statement = this._conn.prepare(sql);
            var params = [anrede, vorname, nachname, email];
            var result = statement.run(params);

            if (result.changes != 1)
                throw new Error('Kunde konnte nicht angelegt werden. Daten: ' + params);

            return this.loadById(result.lastInsertRowid);

        } catch (ex) {
            if (ex.message.includes('UNIQUE'))
                throw new Error('Kunde mit der E-Mail Adresse "' + email + '" existiert bereits.');
            throw ex;
            }
    }

    //------------------------------------------------------
    update(id, anrede = null, vorname = '', nachname = '', email = '') {
        try {
            var sql = 'UPDATE kunden SET anrede=?, vorname=?, nachname=?, email=? WHERE id=?';
            var statement = this._conn.prepare(sql);
            var params = [anrede, vorname, nachname, email, id];
            var result = statement.run(params);

            if (result.changes != 1)
                throw new Error('Kunde konnte nicht geändert werden. Gibt es den Kunden mit der ID=' + id + ' ?');

            return this.loadById(id);
        } catch (ex) {
            if (ex.message.includes('UNIQUE'))
                throw new Error('Kunde mit der E-Mail Adresse "' + email + '" existiert bereits.');
            throw ex;
        }
    }

    //------------------------------------------------------
    delete(id) {
        try {
            var sql = 'DELETE FROM kunden WHERE id=?';
            var statement = this._conn.prepare(sql);
            var result = statement.run(id);

            if (result.changes != 1)
                throw new Error('Kunde konnte nicht gelöscht werden. Gibt es den Kunden mit der ID=' + id + ' ?');

            return true;
        } catch (ex) {
            if (ex.message.includes('FOREIGN KEY'))
                throw new Error('Kunde mit ID=' + id + ' kann nicht gelöscht werden, da noch Buchungen oder Kontaktanfragen diesem Kunden zugeordnet sind.');
            throw new Error('Kunde mit ID=' + id + ' konnte nicht gelöscht werden. Error: ' + ex.message);
        }
    }

    //------------------------------------------------------
    toString() {
        console.log('KundenDao [_conn=' + this._conn + ']');
    }
}

module.exports = KundenDao;
