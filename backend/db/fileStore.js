const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');

const ensureDir = () => {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
};

const filePath = (collection) => path.join(DATA_DIR, `${collection}.json`);

const readCollection = (collection) => {
  ensureDir();
  const file = filePath(collection);
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, '[]', 'utf8');
    return [];
  }
  try {
    const raw = fs.readFileSync(file, 'utf8') || '[]';
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeCollection = (collection, rows) => {
  ensureDir();
  fs.writeFileSync(filePath(collection), JSON.stringify(rows, null, 2), 'utf8');
};

const createId = () => crypto.randomBytes(12).toString('hex');

const idsEqual = (a, b) => {
  if (a == null || b == null) return false;
  return String(a) === String(b);
};

const matchesFilter = (doc, filter = {}) => {
  const keys = Object.keys(filter || {});
  if (!keys.length) return true;
  return keys.every((key) => {
    const expected = filter[key];
    const actual = doc[key];
    if (expected && typeof expected === 'object' && !Array.isArray(expected) && !(expected instanceof Date)) {
      return false;
    }
    return idsEqual(actual, expected) || actual === expected;
  });
};

const applySelect = (doc, select) => {
  if (!select || !doc) return doc;
  const clone = { ...doc };
  const fields = String(select).trim().split(/\s+/).filter(Boolean);
  const isExclusion = fields.every((f) => f.startsWith('-'));

  if (isExclusion) {
    fields.forEach((f) => {
      delete clone[f.slice(1)];
    });
    return clone;
  }

  const picked = { _id: clone._id };
  fields.forEach((f) => {
    if (Object.prototype.hasOwnProperty.call(clone, f)) {
      picked[f] = clone[f];
    }
  });
  return picked;
};

const modelRegistry = {};

const getModel = (name) => modelRegistry[name];

const resolvePopulate = async (value, options) => {
  if (!options) return value;

  const configs = Array.isArray(options) ? options : [options];
  let current = value;

  for (const config of configs) {
    if (typeof config === 'string') {
      current = await populatePath(current, { path: config });
    } else {
      current = await populatePath(current, config);
    }
  }

  return current;
};

const populatePath = async (docs, config) => {
  const list = Array.isArray(docs) ? docs : [docs];
  const pathName = config.path;
  const select = config.select;
  const nested = config.populate;
  const refModelName = config.model || inferRefModel(pathName);
  const RefModel = getModel(refModelName);

  if (!RefModel || !pathName) {
    return Array.isArray(docs) ? list : list[0];
  }

  const allRef = readCollection(RefModel.collectionName);

  const populated = list.map((doc) => {
    if (!doc) return doc;
    const clone = { ...doc };
    const raw = clone[pathName];

    if (Array.isArray(raw)) {
      clone[pathName] = raw.map((id) => {
        const found = allRef.find((row) => idsEqual(row._id, id));
        return found ? applySelect({ ...found }, select) : null;
      }).filter(Boolean);
    } else if (raw != null) {
      const found = allRef.find((row) => idsEqual(row._id, raw));
      clone[pathName] = found ? applySelect({ ...found }, select) : null;
    }

    return clone;
  });

  if (nested) {
    for (let i = 0; i < populated.length; i += 1) {
      const item = populated[i];
      if (!item || item[pathName] == null) continue;

      if (Array.isArray(item[pathName])) {
        item[pathName] = await Promise.all(
          item[pathName].map(async (child) => {
            const nestedResult = await resolvePopulate(child, nested);
            return nestedResult;
          })
        );
      } else {
        item[pathName] = await resolvePopulate(item[pathName], nested);
      }
    }
  }

  return Array.isArray(docs) ? populated : populated[0];
};

const inferRefModel = (pathName) => {
  const map = {
    resident: 'User',
    hostResident: 'User',
    registeredBy: 'User',
    recipient: 'User',
    occupants: 'User',
    assignedRoom: 'Room',
    room: 'Room'
  };
  return map[pathName] || null;
};

class Query {
  constructor(model, filter = {}) {
    this.model = model;
    this.filter = filter || {};
    this._populate = [];
    this._sort = null;
    this._select = null;
    this._lean = false;
    this._limit = null;
  }

  populate(pathOrConfig, select) {
    if (typeof pathOrConfig === 'string') {
      this._populate.push({ path: pathOrConfig, select });
    } else if (Array.isArray(pathOrConfig)) {
      pathOrConfig.forEach((item) => this._populate.push(item));
    } else if (pathOrConfig) {
      this._populate.push(pathOrConfig);
    }
    return this;
  }

  sort(spec) {
    this._sort = spec;
    return this;
  }

  select(fields) {
    this._select = fields;
    return this;
  }

  lean() {
    this._lean = true;
    return this;
  }

  limit(n) {
    this._limit = n;
    return this;
  }

  async exec() {
    let rows = readCollection(this.model.collectionName).filter((doc) => matchesFilter(doc, this.filter));

    if (this._sort) {
      const entries = Object.entries(this._sort);
      rows.sort((a, b) => {
        for (const [key, dir] of entries) {
          const av = a[key];
          const bv = b[key];
          if (av === bv) continue;
          if (av == null) return 1;
          if (bv == null) return -1;
          const cmp = av > bv ? 1 : -1;
          return dir < 0 ? -cmp : cmp;
        }
        return 0;
      });
    }

    if (this._limit != null) {
      rows = rows.slice(0, this._limit);
    }

    if (this._populate.length) {
      rows = await resolvePopulate(rows, this._populate);
    }

    if (this._select) {
      rows = rows.map((row) => applySelect(row, this._select));
    }

    if (this._lean) {
      return rows.map((row) => ({ ...row }));
    }

    return rows.map((row) => this.model.hydrate(row));
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

const createModel = (name, defaults = {}) => {
  const collectionName = name.toLowerCase() + 's';

  class Document {
    constructor(data = {}, isNew = true) {
      Object.assign(this, JSON.parse(JSON.stringify(data)));
      this.$isNew = isNew;
      if (!this._id) this._id = createId();
      if (!this.createdAt) this.createdAt = new Date().toISOString();
      this.updatedAt = new Date().toISOString();
    }

    async save() {
      const rows = readCollection(collectionName);
      const idx = rows.findIndex((row) => idsEqual(row._id, this._id));
      this.updatedAt = new Date().toISOString();
      const plain = this.toObject();

      if (idx >= 0) {
        rows[idx] = plain;
      } else {
        if (!plain.createdAt) plain.createdAt = new Date().toISOString();
        rows.push(plain);
      }

      writeCollection(collectionName, rows);
      this.$isNew = false;
      return this;
    }

    toObject() {
      const obj = {};
      Object.keys(this).forEach((key) => {
        if (key.startsWith('$')) return;
        if (typeof this[key] === 'function') return;
        obj[key] = this[key];
      });
      return JSON.parse(JSON.stringify(obj));
    }

    toJSON() {
      return this.toObject();
    }
  }

  const withDefaults = (data = {}) => ({
    ...JSON.parse(JSON.stringify(defaults)),
    ...data
  });

  const Model = function Model(data) {
    return new Document(withDefaults(data), true);
  };

  Model.modelName = name;
  Model.collectionName = collectionName;

  Model.hydrate = (data) => new Document(data, false);

  Model.create = async (data) => {
    const doc = new Document(withDefaults(data), true);
    await doc.save();
    return doc;
  };

  Model.insertMany = async (items = []) => {
    const created = [];
    for (const item of items) {
      created.push(await Model.create(item));
    }
    return created;
  };

  Model.find = (filter = {}) => new Query(Model, filter);

  Model.findOne = (filter = {}) => {
    const query = new Query(Model, filter);
    const originalExec = query.exec.bind(query);
    query.exec = async () => {
      const rows = await originalExec();
      return rows[0] || null;
    };
    return query;
  };

  Model.findById = (id) => Model.findOne({ _id: id });

  Model.findByIdAndDelete = async (id) => {
    const rows = readCollection(collectionName);
    const idx = rows.findIndex((row) => idsEqual(row._id, id));
    if (idx < 0) return null;
    const [removed] = rows.splice(idx, 1);
    writeCollection(collectionName, rows);
    return Model.hydrate(removed);
  };

  Model.deleteMany = async (filter = {}) => {
    const rows = readCollection(collectionName);
    const remaining = rows.filter((row) => !matchesFilter(row, filter));
    const deletedCount = rows.length - remaining.length;
    writeCollection(collectionName, remaining);
    return { deletedCount };
  };

  Model.countDocuments = async (filter = {}) => {
    return readCollection(collectionName).filter((doc) => matchesFilter(doc, filter)).length;
  };

  modelRegistry[name] = Model;
  return Model;
};

module.exports = {
  createModel,
  getModel,
  DATA_DIR,
  readCollection,
  writeCollection,
  createId,
  idsEqual
};
