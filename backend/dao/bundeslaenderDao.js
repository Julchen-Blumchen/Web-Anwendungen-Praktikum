const helper = require("../helper.js");

class BundeslaenderDao {
    constructor(dbConnection) {
        this._conn = dbConnection;
    }


//funktionen
//------------------------------------------------------
    getConnection(){
        return this._conn;
    }
//------------------------------------------------------
    loadById(id) {
        var sql = 'SELECT * FROM bundeslaender WHERE id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(id);

        if (helper.isUndefined(result))
            throw new Error('Bundesland nicht gefunden mit ID= ' + id);
        
        return result;
    }

//------------------------------------------------------
    loadAll() {
        var sql = 'SELECT * FROM bundeslaender';
        var statement = this._conn.prepare(sql);
        var result = statement.all();

        if (helper.isArrayEmpty(result))
            return [];

        return result;
    }

//------------------------------------------------------
    exists(id) {
        var sql = 'SELECT COUNT(id) AS cnt FROM bundeslaender WHERE id=?';
        var statement = this._conn.prepare(sql);
        var result = statement.get(id);

        if (result.cnt == 1)
            return true;

        return false;
    }

//------------------------------------------------------
    create(name = '') {
        try {
            var sql = 'INSERT INTO bundeslaender (name) VALUES (?)';
            var statement = this._conn.prepare(sql);
            var params = [name];
            var result = statement.run(params);
            if (result.changes != 1)
                throw new Error('Bundesland konnte nicht angelegt werden. Daten: ' + params);

            return this.loadById(result.lastInsertRowid);
        } catch (ex) {
            if (ex.message.includes('UNIQUE'))
                throw new Error('Bundesland ' + name + ' existiert bereits.');
            throw ex;
        }
    }

    //------------------------------------------------------
    update(id, name = '') {
        try {
            var sql = 'UPDATE bundeslaender SET name=? WHERE id=?';
            var statement = this._conn.prepare(sql);
            var params = [name, id];
            var result = statement.run(params);

            if (result.changes != 1)
                throw new Error('Bundesland konnte nicht geändert werden. Gibt es das Bundesland mit der ID=' + id + ' ?');
            
            return this.loadById(id);

        } catch (ex) {
            if (ex.message.includes('UNIQUE'))
                throw new Error('Bundesland ' + name + ' existiert bereits.');
            throw ex;
        }
    }

    //------------------------------------------------------
    delete(id) {
        try {
            var sql = 'DELETE FROM bundeslaender WHERE id=?';
            var statement = this._conn.prepare(sql);
            var result = statement.run(id);

            if (result.changes != 1)
                throw new Error('Bundesland konnte nicht gelöscht werden. Gibt es das Bundesland mit der ID=' + id + ' ?');
            return true;

        } catch (ex) {
            if (ex.message.includes('FOREIGN KEY'))
                throw new Error('Bundesland mit ID=' + id + ' kann nicht gelöscht werden, da noch Orte darauf verweisen.');
            throw new Error('Bundesland mit ID=' + id + ' konnte nicht gelöscht werden. Error: ' + ex.message);
        }
    }

    //------------------------------------------------------
    toString() {
        console.log('BundeslaenderDao [_conn=' + this._conn + ']');
    }
}

module.exports = BundeslaenderDao;
