const helper = require("../helper.js");
const BundeslaenderDao = require("./bundeslaenderDao.js");

class OrteDao {
    constructor(dbConnection) {
        this._conn = dbConnection;
    }

    getConnection() {
        return this._conn;
    }

    //funktionen
    //------------------------------------------------------
    //ersetzt bundesland_id durch ein komplettes Bundesland Objekt
    _aufloesen(eintrag){
        const bundeslaenderDao = new BundeslaenderDao(this._conn);

        eintrag.bundesland = bundeslaenderDao.loadById(eintrag.bundesland_id);
        delete eintrag.bundesland_id;

        return eintrag;
    }

    //------------------------------------------------------
    loadById(id) {
        var sql = 'SELECT * FROM orte WHERE id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(id);
        
        if (helper.isUndefined(result))
            throw new Error('Ort nicht gefunden mit ID= ' + id);

        return this._aufloesen(result);
    }

    //------------------------------------------------------
    loadAll() {
        var sql = 'SELECT * FROM orte';
        var statement = this._conn.prepare(sql);
        var result = statement.all();

        if (helper.isArrayEmpty(result))
            return [];

        for (var i = 0; i < result.length; i++)
            result[i] = this._aufloesen(result[i]);
        
        return result;
    }

    //------------------------------------------------------
    //Alle Orte eines Bundeslands
    loadByBundesland(bundeslandId){
        var sql = 'SELECT * FROM orte WHERE bundesland_id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.all(bundeslandId);

        if (helper.isArrayEmpty(result))
            return [];

        for (var i = 0; i < result.length; i++)
            result[i] = this._aufloesen(result[i]);

        return result;
    }

    //------------------------------------------------------
    exists(id) {
        var sql = 'SELECT COUNT(id) AS cnt FROM orte WHERE id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(id);

        if (result.cnt == 1)
            return true;

        return false;
    }

    //------------------------------------------------------
    create(name = '', stadt = '', bundeslandId = null) {
        //prüfen ob Bundesland existiert
        try{
            var bundeslaenderDao = new BundeslaenderDao(this._conn);
            if (!bundeslaenderDao.exists(bundeslandId))
                throw new Error('Bundesland mit ID=' + bundeslandId + ' existiert nicht.');

            var sql = 'INSERT INTO orte (name, stadt, bundesland_id) VALUES (?,?,?)';
            var statement = this._conn.prepare(sql);
            var params = [name, stadt, bundeslandId];
            var result = statement.run(params);

            if (result.changes != 1)
                throw new Error('Ort konnte nicht angelegt werden. Daten: ' + params);

            return this.loadById(result.lastInsertRowid);
        
        } catch (ex){
            if (ex.message.includes('UNIQUE'))
                throw new Error('Ein Ort "' + name + '" in "' + stadt + '" existiert bereits');
            throw ex;
        }
    }

    //------------------------------------------------------
    update(id, name = '', stadt = '', bundeslandId = null) {
        try {
            var bundeslaenderDao = new BundeslaenderDao(this._conn);
            if (!bundeslaenderDao.exists(bundeslandId))
                throw new Error('Bundesland mit ID=' + bundeslandId + ' existiert nicht.');
        
            var sql = 'UPDATE orte SET name=?, stadt=?, bundeslandId=? WHERE id=?';
            var statement = this._conn.prepare(sql);
            var params = [name, stadt, bundeslandId, id];
            var result = statement.run(params);

            if (result.changes != 1)
                throw new Error('Ort konnte nicht geändert werden. Gibt es den Ort mit der ID=' + id + ' ?');

            return this.loadById(id);
        } catch (ex) {
            if (ex.message.includes('UNIQUE'))
                throw new Error('Ein Ort "' + name + '" in "' + stadt + '" existiert bereits');
            throw ex;
        }
    }

    //------------------------------------------------------
    delete(id) {
        try {
            var sql = 'DELETE FROM orte WHERE id=?';
            var statement = this._conn.prepare(sql);
            var result = statement.run(id);

            if (result.changes != 1)
                throw new Error('Ort konnte nicht gelöscht werden. Gibt es einen Ort mit der ID=' + id + ' ?');

            return true;
        } catch (ex) {
            if (ex.message.includes('FOREIGN KEY'))
                throw new Error('Ort mit ID=' + id + ' kann nicht gelöscht werden, da Events diesem Ort zugeordnet sind.');
            throw new Error('Ort mit ID=' + id + ' konnte nicht gelöscht werden. Error: ' + ex.message);
        }
    }

    //------------------------------------------------------
    toString() {
        console.log('OrteDao [_conn=' + this._conn + ']');
    }
}

module.exports = OrteDao;
