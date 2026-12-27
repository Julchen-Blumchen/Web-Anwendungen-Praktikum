const helper = require("../helper.js");

class KategorieDao {
    constructor(dbConnection) {
        this._conn = dbConnection;
    }

    getConnection() {
        return this._conn;
    }

    //funktionen
    //------------------------------------------------------
    loadById(id) {
        var sql = 'SELECT * FROM kategorie WHERE id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(id);
        
        if (helper.isUndefined(result))
            throw new Error('Kategorie nicht gefunden mit ID= ' + id);

        return result;
    }

    //------------------------------------------------------
    loadAll() {
        var sql = 'SELECT * FROM kategorie';
        var statement = this._conn.prepare(sql);
        var result = statement.all();

        if (helper.isArrayEmpty(result))
            return [];

        return result;
    }

    //------------------------------------------------------
    exists(id) {
        var sql = 'SELECT COUNT(id) AS cnt FROM kategorie WHERE id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(id);

        if (result.cnt == 1)
            return true;

        return false;
    }

    //------------------------------------------------------
    //prüft, ob ein Eintrag mit dem angegebenen Namen existiert
    nameExists(name, ignoreId = 0) {
        var sql = 'SELECT COUNT(id) AS cnt FROM kategorie WHERE name=? AND id<>?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(name, ignoreId);

        return (result.cnt > 0);
    }

    //------------------------------------------------------
    create(name = '') {
        try {
            if (this.nameExists(name))
                throw new Error('Kategorie "' + name + '" existiert bereits.');

            var sql = 'INSERT INTO kategorie (name) VALUES (?)';
            var statement = this._conn.prepare(sql);
            var params = [name];
            var result = statement.run(params);

            if (result.changes != 1)
                throw new Error('Kategorie konnte nicht angelegt werden. Daten: ' + params);

            return this.loadById(result.lastInsertRowId);

        } catch (ex) {
            if (ex.message.includes('CHECK'))
                throw new Error('Kategorie "' + name + '" ist nicht erlaubt.');
            throw ex;
            }
    }

    //------------------------------------------------------
    update(id, name = '') {
        try {
            if (this.nameExists(name, id))
                throw new Error('Kategorie "' + name + '" existiert bereits.');

            var sql = 'UPDATE kategorie SET name=? WHERE id=?';
            var statement = this._conn.prepare(sql);
            var params = [name, id];
            var result = statement.run(params);

            if (result.changes != 1)
                throw new Error('Kategorie konnte nicht geändert werden. Daten: ' + params);

            return this.loadById(id);
        } catch (ex) {
            if (ex.message.includes('CHECK'))
                throw new Error('Kategorie "' + name + '" ist nicht erlaubt.');
            throw ex;
        }
    }

    //------------------------------------------------------
    delete(id) {
        try {
            var sql = 'DELETE FROM kategorie WHERE id=?';
            var statement = this._conn.prepare(sql);
            var result = statement.run(id);

            if (result.changes != 1)
                throw new Error('Kategorie konnte nicht gelöscht werden. Gibt es die Kategorie mit der ID=' + id + ' ?');

            return true;
        } catch (ex) {
            if (ex.message.includes('FOREIGN KEY'))
                throw new Error('Kategorie mit ID=' + id + ' kann nicht gelöscht werden, da noch Veranstaltungen dieser Kategorie zugeordnet sind.');
            throw new Error('Kategorie mit ID=' + id + ' konnte nicht gelöscht werden. Error: ' + ex.message);
        }
    }

    //------------------------------------------------------
    toString() {
        console.log('KategorieDao [_conn=' + this._conn + ']');
    }
}

module.exports = KategorieDao;
