const fs = require('fs');
const path = require('path');
const util = require('util');

const writeFileAsync = util.promisify(fs.writeFile);
const readFileAsync = util.promisify(fs.readFile);
const unlinkAsync = util.promisify(fs.unlink);

class FileManagerHybrid {
  constructor(baseDir = './data-hybrid') {
    this.baseDir = baseDir;
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
      console.log(`Создана директория: ${baseDir}`);
    }
  }

  // Гибридный метод: если есть callback — используем его, иначе возвращаем Promise
  createFile(filename, content, callback) {
    const filePath = path.join(this.baseDir, filename);
    
    if (callback) {
      // Стиль колбэков
      fs.writeFile(filePath, content, 'utf8', (err) => {
        if (err) return callback(err, null);
        callback(null, filePath);
      });
    } else {
      // Стиль промисов (async/await)
      return writeFileAsync(filePath, content, 'utf8')
        .then(() => filePath)
        .catch(err => { throw err; });
    }
  }

  readFile(filename, callback) {
    const filePath = path.join(this.baseDir, filename);
    
    if (callback) {
      fs.readFile(filePath, 'utf8', (err, data) => {
        if (err) return callback(err, null);
        callback(null, data);
      });
    } else {
      return readFileAsync(filePath, 'utf8');
    }
  }

  deleteFile(filename, callback) {
    const filePath = path.join(this.baseDir, filename);
    
    if (callback) {
      fs.unlink(filePath, (err) => {
        if (err) return callback(err);
        callback(null);
      });
    } else {
      return unlinkAsync(filePath);
    }
  }
}

module.exports = FileManagerHybrid;
