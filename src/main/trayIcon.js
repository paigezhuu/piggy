const fs = require('fs');
const path = require('path');
const { nativeImage } = require('electron');

function createTrayIcon() {
  const assetsDir = path.join(__dirname, 'assets');
  const buf1x = fs.readFileSync(path.join(assetsDir, 'tray-piggy.png'));
  const buf2x = fs.readFileSync(path.join(assetsDir, 'tray-piggy@2x.png'));

  const img = nativeImage.createEmpty();
  img.addRepresentation({ scaleFactor: 1, width: 19, height: 19, buffer: buf1x });
  img.addRepresentation({ scaleFactor: 2, width: 19, height: 19, buffer: buf2x });

  if (process.platform === 'darwin') {
    img.setTemplateImage(true);
  }
  return img;
}

module.exports = { createTrayIcon };
